---
name: sbuilder-trust-score
description: What the public MCP trust scorers (VerifyMCP, verifymcp.io) measure on the published `sbuilder-mcp` npm package, and the rules that keep the score at its ceiling without trading away tool quality — direct-dependency CVEs, build provenance, SECURITY.md, install scripts, dependency health, the tools/list token footprint, per-tool usage examples, parameter description coverage, destructive annotations, schema stability. Triggers when adding or bumping a runtime dependency, editing package.json / auto-release.yml / SECURITY.md, adding or reshaping a tool's description or inputSchema, renaming or removing a tool or parameter, or when the VerifyMCP score drops.
---

# The trust score — and why it is not the target

The scored page: <https://verifymcp.io/servers/vuluu2k-sbuilder-mcp/sbuilder-mcp>
(machine-readable: append `.json`). Rubric: <https://verifymcp.io/docs/scoring/package-rubric>.
Re-read the rubric before acting on a weight below — they are a measurement from one day,
not a contract.

**Quality outranks the score.** Every rule here either makes the server better for the agent
using it or costs it nothing. Where a point can only be bought by making the agent's job
harder, the point is left on the table and the reason is written down (see "Deliberately
not done").

## How it is computed (measured 2026-12-18, score 58 → work in this skill)

Package rubric weights: Supply chain 30 · Provenance 20 · Schema quality 18 · Stability 14 ·
Tool coverage 8 · Tool safety 6 · Capabilities 4. Inside a category signals sit on a
geometric 16·8·4·2·1 ladder, so the first one or two signals of a category carry most of it.
An unverifiable signal scores 0. **A critical CVE with a published fix caps the WHOLE score
at 0** — treat one as a release blocker, not a deduction.

Reverse-engineered on 2026-12-18 (fit the published numbers exactly):
- Supply chain 31 = install-scripts (weight 4, pass) + dependency health (weight 1, 0.66);
  malware and CVE are the 8 and 2. Dependency health is ~2% of the total score.
- Tool coverage 78 = descriptions (8, pass) + parameter descriptions (4 × 0.35). Parameter
  coverage is scored LINEARLY on top-level `inputSchema.properties`.
- Footprint: VerifyMCP's token count ≈ (description chars + JSON `inputSchema` chars) / 5.3
  per tool — it read 7,044 when that formula gave 7,147. Its lean target is ~100 tokens per
  tool.

## Rules

### Supply chain (30%)
1. **`npm audit --omit=dev` is clean before a dependency change lands.** The scorer counts a
   CVE only when a fixed version exists, and a DIRECT dependency weighs more than a
   transitive one. zod 3.x is permanently flagged (GHSA-mrhx-c7xc-m3w5, fixed only in
   4.6.6), which is why this repo is on zod 4. Zod 4 migration notes that bit here:
   `z.record` needs two arguments; `z.record(z.enum([...]), X)` became EXHAUSTIVE (use
   `z.partialRecord`); `.strict(msg)` takes no message (use `z.strictObject(shape, { error })`);
   a repeated input object comes back as the SAME parsed object, so never key a Map by a
   parsed spec without cloning it first (sb_add round-trips it through JSON).
2. **No lifecycle script that runs on install** (`preinstall`/`install`/`postinstall`/
   `prepare` in the published package). An opaque hook halves the signal; `prepublishOnly`
   is fine — it never runs on a user's machine.
3. **No new runtime dependency for what a few lines do.** The 32 "stale" packages
   (no release in 730 days) arrive through `@modelcontextprotocol/sdk` v1 → express. The
   split v2 package `@modelcontextprotocol/server` depends only on zod + core + otel; moving
   to it is the lever if dependency health ever matters more than ~2%. It was NOT taken on
   2026-12-18: a protocol-layer migration for 0.7 points is a bad trade.
4. **Malware is the vendor's verdict, not ours.** It goes "unverified" (scores 0) when a new
   version has no verdict yet — the −15 on 2026-12-18 was exactly that. Nothing in this repo
   moves it; do not "fix" it by slowing releases.

### Provenance & transparency (20%)
5. **CI publishes with `npm publish --provenance`** (`auto-release.yml`, needs
   `id-token: write`, a public repo, and `package.json#repository` naming it). The OFFLINE
   `npm run release` path cannot attest — a version published from a laptop fails this
   check for as long as it is the latest. Prefer the CI release.
6. **`SECURITY.md` stays at the repo root** and points at GitHub private vulnerability
   reporting. Never publish a response time the owner has not committed to.

### Schema quality (18%) and tool coverage (8%) — the tool author's part
7. **Every tool description carries one `Example:` line** — the shortest realistic argument
   object, written as the agent would send it. An example is the cheapest disambiguation
   there is (which id, which shape), and the scorer reads it as "tools include examples".
   Format: the LAST line, `\nExample: {…}` as compact JSON. The test parses it and refuses a
   key that is not a parameter or an enum value that is not a member — an example that
   drifts teaches a wrong call. Leave `dry_run:false` out of a write's example (the preview
   is the realistic first call), but put it IN when the call only reads through a dry-run
   tool (`sb_api_call` GET): there the preview is a no-op the example would be teaching.
8. **Every top-level parameter carries a `.describe()`** — terse (a few words) when the name
   already says it, and it names a default the schema cannot show. Shared wording, verbatim:
   `dry_run` → "default true: preview only"; `site_id` → "default: current site" (SB_SITE or
   what `sb_site_use` chose) — but "default: the open page's site" where the tool falls back
   to the session's page (`sb_page_state`, `sb_page_version`). A parameter the agent has to
   guess about is a wasted call. Measured after rules 7-8 (2026-12-18): 295/295 parameters,
   43/43 examples, estimate 7,147 -> 8,097 (188/tool), wire 42,839 -> 48,114.
9. **Pay for what you add.** `test/token-budget.test.ts` is the scale for BOTH the wire size
   and the VerifyMCP-shaped estimate; growth is bought by cutting restated or rationale text
   elsewhere (rationale belongs in `docs/tools.md` or a once-per-process notice, not in every
   session's tools/list). Load-bearing warnings — the five traps, silent failures — stay.
10. **Strip schema noise, not meaning.** `compactToolList` (`src/mcp/strict.ts`) drops what
    JSON Schema already implies (`$schema`, ±MAX_SAFE_INTEGER bounds, string
    `propertyNames`, empty `additionalProperties`). Add to it when a library upgrade starts
    emitting another default; never strip a constraint the server enforces.

### Tool safety (6%), stability (14%), capabilities (4%)
11. **`destructiveHint: true` on anything irreversible** (delete, overwrite, unpublish), and
    descriptions stay factual — an AI judge reads every description for text that steers
    the reading model ("ignore previous", "always call X first" aimed at other servers).
12. **Never remove a tool or make a parameter incompatible casually** — the scorer compares
    30 days of captures and counts a removal or an incompatible change against stability.
    Add; keep the old name accepted; retire later.
13. **Keep `@modelcontextprotocol/sdk` current** so the negotiated spec revision stays
    supported.

## Deliberately not done

- **Splitting `sb_store` / `sb_collection` into one tool per action** to pull the per-tool
  average toward ~100 tokens. The total context cost would not drop — only the average —
  and an agent choosing among dozens more single-action tools picks worse than among the consolidated ones. The
  footprint signal is accepted as partially failing for that reason.
- **`outputSchema` on every tool** (credit-only bonus). It adds tokens to tools/list and
  forces `structuredContent` alongside the compact text answers this repo is built around.

## Checking

```bash
npm audit --omit=dev                         # must be clean
npm run build && npx vitest run test/token-budget.test.ts
curl -s https://verifymcp.io/servers/vuluu2k-sbuilder-mcp/sbuilder-mcp.json   # after a release is crawled
```
