---
name: sbuilder-mcp-tools
description: The tool-authoring contract for sbuilder-mcp — where a tool lives, how it answers, the dry_run default, credential routing, and the three places a new tool must be registered. Triggers when adding, changing, or reviewing an MCP tool in this repo, touching src/tools/** or src/server.ts (the catalog itself is sbuilder-codegen).
---

# Authoring a tool in `sbuilder-mcp`

## The gate

`npm run build && npm test && npm run smoke` — smoke must end `ALL GOOD`. Run it before
claiming anything works. `prepublishOnly` runs build + smoke, so a red smoke blocks release.

## Where a tool lives

One group per file under `src/tools/*.ts`, exporting `registerXTools(server, ctx)`.
`src/server.ts` calls each group. A tool never reaches past `ToolContext`
(`src/tools/context.ts`) into an adapter.

## The rules

1. **Answer through `text()`** from `src/mcp/response.ts` — or `image()`/`images()` when
   returning screenshots. Never hand-build a `content` array: the shape belongs in one place.
2. **`console.error` only.** stdout is the MCP channel; a `console.log` corrupts it for
   every client, and the symptom is a client that fails to parse rather than an error here.
3. **A writing tool takes `dry_run` and defaults it to `true`**, returning
   `{ dry_run: true, would_send: redact(...) }`. `redact()` keys off field NAMES, not value
   shapes — a token format can change, a field name is ours.
4. **Relative imports end in `.js`.** ESM / Node16. This applies inside `.ts` sources.
5. **Never hand-edit `src/catalog/*.generated.ts`.** Regenerate:
   `WB_REPO=/path/to/web_builder npm run codegen` (see `sbuilder-codegen`).
6. **Register with MCP annotations** — `readOnlyHint` for a read, `destructiveHint` where a
   write destroys.
7. **One `Example:` line in the description, a `.describe()` on every parameter, and the
   growth paid for elsewhere in tools/list** — the why, the measurement and the trust-score
   side are `sbuilder-trust-score`; `test/token-budget.test.ts` enforces all three.
7a. **Say a directive once per process through `ctx.notices.once(...)`**, never inline in
   every result — `test/token-budget.test.ts` is the scale, and a repeated notice is the
   shape that drifts.
8. **A local path or a URL in a tool argument is HOSTILE INPUT.** The agent can be
   prompt-injected by content it reads, so it can be talked into any path. A read
   exfiltrates (`{path:"~/.ssh/id_rsa", name:"x.png"}` once reached a public CDN URL);
   a write plants code (`.claude/settings.local.json`, `.mcp.json`; `wx` stops only an
   overwrite). Every path goes through `guardLocal` (`src/transport/localfile.ts`): an
   extension allowlist judged on the REAL file, and `confine` for anything that is not a
   plain media file. Every URL this machine fetches goes through `fetchPublic`
   (`src/transport/media.ts`), which checks each resolved address and each redirect hop, and
   pins the check into the socket's own `lookup` so DNS rebinding meets it too. Every URL
   CHROME opens is `requireWebUrl` in the tool (`file://` in a browser is a disk read
   `guardLocal` never sees) plus `guardedTab()` on the tab (`src/vision/egress.ts`): redirects,
   frames and scripts all dial through the checking proxy. `sb_look url:` and `sb_import` had
   neither until 2026-12-29, though `snapshot()` beside them did. And a URL COPIED FROM a
   stranger's page goes through `unsafeScheme` before it is stored: a button renders any href.
   Never take a file's type from a caller-supplied name. Never echo data a GET read into
   a dry-run preview: `redact()` only knows secret-looking KEY names. Found by a security
   review on 2026-10-10, after v0.82.0 shipped the hole.

9. **An object in an input schema that the tool hands on WHOLE is `.strict()`, and names
   every key the code behind it reads.** A plain `z.object` strips unknown keys in silence:
   `sb_add`'s spec lost `responsive` (which `addSubtree` applies) and an `events` list for
   months — the node saved, looked right on desktop and was wrong everywhere else. A key the
   code cannot apply is refused with a message naming the tool that does apply it, and a
   key routed elsewhere (base-only config) is routed AND said. Found on AURA, 2026-10-27.

## Credentials

`credentialFor(path)` in `src/transport/credential.ts` decides, by path prefix:
`/api/v1/…` → `SB_TOKEN` (`wbk_`), `/api/auth/…` → none, everything else → the session JWT.

This is **not** derivable from the OpenAPI document — it declares a single `BearerAuth`
scheme for both credentials. And it is not a soft preference: `/api/v1` answers
`401 api_key_required` to a session token. If you add a route family that breaks the
prefix rule, change that one function and its test, not the call site.

Read the session token as `ctx.session.token()` **per use**. Never capture it: it lives
~15 minutes and rotates, and a captured string replays an expired token silently.

## Under-described bodies

`describeOperation` reports three distinct verdicts, and they must stay distinct:

- a `$ref` resolves → `body_schema`
- a body is declared with no `$ref` (58 operations) → `body_warning`
- a write operation declares no body at all (60 operations) → `body_note`

The third is the dangerous one. It mixes genuine action endpoints with missing annotations
— `PUT /pages/{id}/source` takes an entire page document and is documented as taking
nothing. Reporting it as "no body" would have a model send an empty PUT and wipe a page.

## A writing tool publishes

Never call `doc.apply(patches)` from a tool. Go through `PageSession.applyAndPublish`, which
applies locally AND puts the batch on the live-edit wire when the agent has joined a room.
Skipping it fails invisibly: the document is right, the save is right, and only the humans
watching the editor see nothing happen.

The live client never answers `snapreq` and never publishes a `ckpt`. That is the yield
rule, and it is what keeps `src/live/session.ts` small. See `CLAUDE.md`'s yield rule.

## Registering

A new tool is not done until it appears in **three** places beyond its own file:
`src/server.ts`, `docs/tools.md` **and** `docs/tools.vi.md`, and the tool table in both
READMEs. Plus a test under `test/`.

Every raw-shape `inputSchema` is made `.strict()` at registration (`src/mcp/strict.ts`), so an
argument a tool does not declare is REFUSED by name, never dropped (TTG gap #82, 2026-10-30:
`sb_look` given `page_id` shot the session's deleted page and 404'd naming neither). A test
helper that spreads `site_id` into every call breaks on a tool without one — pass it to
`sb_page_open` only.

## One open document, one call at a time

`PageSession` holds ONE open document, so every tool that can reach it runs in arrival order
(`src/mcp/serial.ts`, TTG gap #30, 2026-10-29: `sb_outline` batched with `sb_page_open`
answered from the previous page). The slot is taken in the `tools/call` REQUEST handler, not in
the tool callback — the SDK validates arguments asynchronously first, and a schema with more
ticks let a later call enter its callback earlier. `SESSION_FREE` in `src/server.ts` names the
tools that never touch the document; a new tool is serialized unless listed there.
The serializer orders by ARRIVAL, and the CLIENT can deliver a batched pair out of order (TTG,
2026-10-30: `sb_review` reached the server before its `sb_page_open` and reviewed the previous
page). So `sb_review` names its `page` and refuses a `page_id` that is not the open one.
A call whose `extra.signal` aborted while queued is SKIPPED at the head (an `McpError`, which
the SDK discards unsent for an aborted request): running it performed a write nobody saw, and a
client that timed out and retried an `sb_add` stored the section twice (review of v0.98.5).

`currentCall` (`src/mcp/serial.ts`) is the running call's `{name, args}`, per call through
AsyncLocalStorage, for code far below a tool that records history (`UndoLog.record` labels each
entry with it). A free tool running in parallel never relabels a serialized one.

`sb_traits_for` says an element's hints, the animation vocabulary and its two notes ONCE per
process (`ctx.notices`, keys `hints:<type>` / `traits:<field>`; `sb_catalog_search detail:true`
spends `hints:<type>` too). A second list-dataset read is ~8 KB, scaled in token-budget.
