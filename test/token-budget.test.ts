import { describe, it, expect } from 'vitest';
import { connectedClient } from './harness.js';
import { fakePlatform, blank } from './helpers/platform.js';

const chars = (r: unknown) =>
  (r as { content: Array<{ type: string; text?: string }> }).content
    .filter((c) => c.type === 'text')
    .reduce((n, c) => n + (c.text?.length ?? 0), 0);

/**
 * Ceilings, measured over the real transport. Each number is the shape's cost
 * after the diet with headroom, not a target to grow into: tools/list was
 * 13,606 before, "list orders" 44,407, "hero" 7,195, list-dataset 74,190.
 */
describe('token budget — a diet without a scale comes back', () => {
  it('tools/list and instructions stay small, and the instructions are true', async () => {
    const { client, close } = await connectedClient();
    const { tools } = await client.listTools();
    // 13,606 before the diet. What sits above that is bought on purpose: annotations
    // (~1,000), the sb_bind source enum (~500), sb_set edits[] and sb_api_call pick /
    // max_items (~700) — each one saves more per session than it costs.
    //
    // 16,000 -> 17,000 buys `sb_event` (~700). It is the only way to put a click action on a
    // node — `NodeSpec` carries no events, `sb_set` writes style/config/specials, and
    // `createNode` always minted `events: []` — so without it `open_cart` could not be
    // authored and a site built from scratch had no way to open its own cart drawer, while
    // `sb_review` reported that gap and named a fix nothing could apply. A tool that closes
    // a hole a whole storefront falls through is worth 700 characters of every session.
    //
    // 17,000 -> 19,000 buys two tools, ~1,400 together, with headroom rather than
    // a ceiling the next doc edit trips over.
    //
    // `sb_store` (~850): a checkout is FOUR writes in a fixed order, written down
    // in exactly one place — the editor's `checkoutPage.ts` — and the order is not
    // guessable. The form must be PUT back whole or `Normalize()` turns it custom
    // and refuses the document; the page must be PUBLISHED because /checkout
    // resolves to the published page of the type. Miss one and the Checkout button
    // every cart drawer ships with answers 404, on a store that reviews clean.
    //
    // `sb_undo` (~550): the platform has no page history and no restore, so every
    // whole-document replace is one-way. A merchant clicking through the editor
    // has undo; an agent had nothing, and one call does more damage.
    //
    // `sb_import` (~400): reading a page from elsewhere is a translation, not a
    // clone, and the description has to say so — the platform HAS an escape
    // hatch that would clone it (`custom-code` embeds raw markup) and a caller
    // who reaches for that gets a page no inspector can edit.
    //
    // 20,500 -> 23,000 buys `sb_import_site` (~1,360, measured at 21,751).
    //
    // It is the most expensive tool here and the cost is its ARGUMENTS, not its
    // description: eleven of them, because it points at a stranger's site and
    // every bound is a decision the caller has to be able to make — how many
    // pages, how deep to follow links when there is no sitemap, which paths to
    // keep or drop, how many images to copy, and whether the entry URL lands on
    // this site's own home page. A crawl with those hard-coded imports the wrong
    // twelve pages of a forty-page shop and there is nothing the caller can do
    // about it but delete them.
    //
    // What it buys back is the gap this server had at the top of the funnel:
    // `sb_import` reads ONE page into the OPEN page, so "here is our site, put it
    // on Store Builder" was a loop the agent had to run by hand — discover the
    // pages, create each, open each, import each — and getting one step wrong
    // (creating over a taken slug, reading tokens off the blank page it just
    // made) fails silently in the ways this repo keeps a file about.
    //
    // 24,500 rather than 23,400. The previous ceiling said in as many words
    // that it had "room for one more" — `sb_theme` is that one, so the room is
    // spent and the same discipline applies again rather than a ceiling set
    // just above today's number. A palette write earns its bytes: it is the
    // layer every style preset resolves from, so one token repaints every page,
    // and the alternative an agent reaches for without it — a literal on each
    // node — detaches that node from the theme permanently.
    //
    // raised for the raw form of sb_api_call (method, path) — 24,647 measured on 2026-09-19.
    //
    // 26,147 -> 27,864: THREE `sb_store` actions, not one. The note that raised this
    // ceiling credited `overlay_attach` alone at "~200" and cited 26,364 — a number that
    // was right on the day and is wrong now, and an attribution that was never right,
    // which is what a ledger entry costs when it is estimated from the change in hand
    // rather than measured. Measured per commit, this branch: `menu` +247
    // (25,351 -> 25,598), `overlay_attach` +766 (-> 26,364, the one that crossed the old
    // 26,147 and forced the raise), `app` +437 (-> 26,801). **tools/list IS 26,801,
    // measured 2026-09-20.**
    //
    // The ceiling STAYS at 27,864 rather than being re-cut to today's number. 1,063
    // characters is about one more action's description — room the next one should find
    // rather than a raise it has to ask for — and this repo's own rule is that a ceiling
    // set just above today's measurement gets raised again without anybody looking.
    //
    // What the three buy. `menu`: a menu node drops holding its own placeholder rows and
    // nothing here ever wrote `specials.menuId`, so every page carried its own copy of
    // "Home / Categories / Contact / About us" and rewording the menu was one edit per
    // page. `overlay_attach`: a pop-up cannot reach a page through an ordinary save — the
    // platform derives the edge set from the COMPOSED document, so attaching one is its
    // own call and the caller must re-read afterwards or the next save takes it straight
    // back off, exactly as `editor/src/features/overlays/usePopupOverlay.ts` documents;
    // and a quick view is worse to guess, being a `list-dataset` pointed at a panel
    // through `config.quickviewId`, which the platform's own compose step reads from BASE
    // ONLY with no responsive merge, so a value written at any breakpoint composes
    // nothing and the panel never renders — silently, like every other base-only key this
    // repo has already paid for once. `app`: installing a built-in app is one call the
    // catalog already answers, and the pages it needs but does not create are not — a
    // `courses` install with no course pages is an app a shopper cannot reach.
    //
    // 27,864 -> 30,500, measured at 28,546. What the 682 over the old ceiling
    // buys, and the headroom is 1,954 — about two more actions, room the next
    // one should find rather than a raise it has to ask for.
    //
    // `sb_page_state` (~950, a whole tool): a page is THREE documents — the
    // draft the editor canvas shows, the published row the storefront serves,
    // and what this session holds — and nothing could say which was which. The
    // failure that costs most is "the live page has data and the canvas is
    // blank", which is not a cache: the editor's `hydrate` silently discards a
    // document whose root_node_id names no node and shows an empty ROOT, while
    // the Go renderer draws the same document without complaint, so a
    // screenshot and a review both pass. Its next save then stores that blank.
    // This tool simulates that gate, so the answer arrives before the save
    // that makes the loss permanent rather than after it.
    //
    // `sb_store` global_attach / global_detach (~330): putting an EXISTING
    // shared header on a page had no tool at all — `action:"chrome"` builds a
    // new master, which is the wrong answer for the ordinary case and puts two
    // headers on the site. Measured on a live storefront: seven of twenty-four
    // pages carried neither the header nor the footer while both masters
    // existed, and the only fix was hand-writing a reference node — the write
    // whose one plausible spelling (`globalId`, the COMPOSED stamp) decomposes
    // over the master and empties it for every page carrying it.
    //
    // `sb_publish verify` (~110): a 200 proves a row was stored, not that a
    // visitor is served it. The storefront answers `max-age=60`, so the two
    // legitimately differ for a minute — long enough for a caller to reload,
    // see the old page, and go looking for a bug that is not there.
    //
    // 30,500 -> 32,500 buys `sb_page_update` (+1,501, measured 31,995 against 30,494
    // before it). Page SEO and metadata had no tool: `settings` REPLACES WHOLESALE and
    // also holds membersOnly / courseGate, so a raw PATCH carrying only SEO un-gated a
    // members page. Most of the cost is the strict `seo` shape, and it is the point —
    // an unknown key would be stored and read by nothing.
    //
    // +1,200 buys `sb_translate` (measured 1,185 for the tool alone, after cutting a
    // 1,610 first draft: argument meanings live in its refusals and the review-gate
    // notice, said once). The editor's Multilingual flow needs a collector mirrored
    // from pageFill.ts, the FNV source fingerprint and a whole-settings merge to enable
    // a language; rebuilt by hand through sb_api_call, each fails silently.
    //
    // 33,700 -> 36,300 buys `sb_code` (1,121), `sb_page_version` (827) and
    // sb_page_update's template assignment (~330; measured 35,978 in all). Custom code is
    // a full-replace PUT that blanks `content` on a partial body, a page restore leaves an
    // open session editing a replaced tree, and which entities render through a template
    // page had no tool at all — the editor's three remaining page-level panels.
    //
    // 36,300 -> 36,900 buys sb_duplicate's paste onto another page / site (~620; measured
    // 36,638 with sb_catalog_search's `icon:` mode, +40). The editor's cross-page and
    // cross-site paste needs the clipboard reconcile — images copied, references that
    // cannot travel blanked — which a hand-built sb_api_call sequence gets wrong silently.
    //
    // 36,900 -> 37,350 buys three sb_api_call args, +447 measured (36,638 -> 37,085):
    // `if_match` (the shipping rules engine refuses every write without one, 428), `merge`
    // (seven PUTs replace wholesale — an omitted `enabled` switches a gateway off), and
    // `file` (the product import is multipart xlsx; JSON could not reach it).
    //
    // 37,350 -> 37,600 buys sb_add's spec carrying `responsive` (breakpoint-keyed, strict slots) and refusing
    // unknown keys (measured 37,513). The builder always applied it, but the zod schema
    // stripped `responsive` in silence: a header nav meant to hide on phones saved visible there,
    // and an `events` list vanished with no word.
    //
    // 37,600 -> 38,150 buys sb_theme `presets` + breakpoint keys in `text_styles` (a preset's
    // literal fontFamily outranked every text-style change; a base-only size left phones larger
    // than desktop), sb_publish's first_publish, and sb_api_call's dotted `pick` (measured
    // 37,513 -> 38,091).
    //
    // 38,150 -> 38,300 buys sb_media_upload `paths` (measured 38,208): a catalogue's photos
    // were 31 calls of one `path` each.
    //
    // 38,300 -> 38,600 buys sb_outline `chrome`, sb_undo `all` and sb_store form `node_id`
    // (measured 38,490; TTG gaps #52 #54 #58). `chrome` defaults the outline to ONE line per
    // shared header/footer/overlay, which takes ~70% off every routine outline — far more
    // than it costs here once.
    //
    // 38,600 -> 39,000 buys sb_code's file kinds (+256; measured 38,596 -> 38,852): four more
    // languages and placement `none`, each with a rule that 400s or serves nothing when
    // guessed (json/text take only `none`, scss/ts compile on write, a `none` file is a url).
    //
    // 39,000 -> 40,500 buys `sb_function` (+1,363; measured 38,852 -> 40,215): backend
    // functions are their own platform context (not code_files), eight actions over twelve
    // routes. A full-replace PUT whose omitted `enabled` reads as true, a test run that
    // spends the monthly quota, and secrets whose value must never be echoed — each wrong
    // silently through a hand-built sb_api_call sequence. The 17-field schema is most of it
    // (836); the description was cut 461 -> 349.
    //
    // 40,500 -> 42,500 buys `sb_collection` (+2,084; measured 40,216 -> 42,300): data tables are
    // nineteen actions over fifteen routes, and three of them lose data through a hand-built
    // sb_api_call — a record PUT with no `published` UNPUBLISHES the row, its `values` replace
    // the stored ones, and a CSV import must go as the raw body, not JSON. The schema is 1,734
    // of it; sort/filter were folded (`-key`, `{key: value}`) and record ids share `id`.
    //
    // 42,500 -> 42,800 buys sb_store `site_template`(`_remove`), `template_share` + `description`/`categories`/`org_id`
    // (+367; measured 42,300 -> 42,667): an agent writing the platform org's templates left each
    // one unnamed for its use and unfiled, so an operator had to describe and file it by hand
    // before listing it. The brief and the catalogue ride the dry run, not this list.
    //
    // 42,800 -> 43,400 buys `sb_components` (+618; measured 42,667 -> 43,285): a code-component
    // pin with a wrong name, version or prop saves a BLANK box with only a render warning to
    // say why, and the props schema it must match lives nowhere else an agent can read. The
    // placement rules ride its once-notice, not this list.
    //
    // 43,400 -> 44,200 buys `sb_login` + `sb_site_use` (+803; measured 43,285 -> 44,088): the
    // whole account through a browser approval instead of a password in six config files, and
    // moving between its sites. Without them the agent works one site per install, and an
    // account call (sites, members, org) needed SB_PASSWORD written to disk. Descriptions were
    // cut to one sentence each; the walkthrough rides the tools' answers, not this list.
    //
    // 44,200 -> 44,400 buys sb_add `menu_item_id` (+176; measured 44,088 -> 44,264): the editor's
    // "Edit dropdown" — a menu row turned into a mega panel — had no agent equivalent, because a
    // menu is no container and the panel only renders when its row names it. One optional string;
    // the rules (unknown row, row already converted) ride the refusals, not this list.
    //
    // 44,400 -> 44,800 buys sb_store `tracking` (+432; measured 44,264 -> 44,696): a store's
    // measurement in one call — every tracker with its `problem`, where visitors came from
    // (ChatGPT, Facebook…), installing whatever a pasted vendor snippet sets up and switching
    // one tracker. By hand it is four routes and a detect step an agent has to know exist. One
    // sentence in the description; the three params carry no descriptions (the answers explain).
    //
    // 44,800 -> 45,000 buys sb_store tracking `config` + `test` (+~190 incl. the provider enum's two
    // new providers; measured 44,888): setting a tracker's extra fields (Google Ads labels, test
    // event code, a server-events token) and pressing the platform's "Gửi thử" — the two things a
    // merchant's agent could not do at all. The status's `advice` rides the answer, not this list.
    //
    // 45,000 -> 42,500, measured 41,024 (from 44,888): `compactToolList` (mcp/strict.ts) drops the
    // SDK's per-tool `"$schema"` and `execution:{taskSupport:"forbidden"}` — the spec's default when
    // absent. Pure wire weight, no description lost; the two asserts below keep it from coming back.
    const wire = JSON.stringify(tools);
    expect(wire, 'tools/list re-grew a $schema stamp').not.toContain('"$schema"');
    expect(wire, 'tools/list re-grew a default execution block').not.toContain('"taskSupport":"forbidden"');
    //
    // 42,500 -> 43,000, measured 42,504 (from ~42,496 — 4 characters of room): the
    // platform's two tag page types are seeded (web_builder 2819884c2), so
    // sb_page_create's DERIVED list of seeded types grew by "product-tag, blog-tag"
    // (+23). sb_page_update's template-type list was cut to "any type with a {slug}
    // route" (-16) to pay for it; the headroom is restored, not spent.
    //
    // 43,000 -> 43,300, measured 43,258 incl. the "wear only after it saved" clause (first draft 45,819, cut to 43,530, then to this by
    // folding the sb_theme field docs into one description line): Global Styles (web_builder
    // 4d124e614) — sb_theme create_presets + preset_parts (free-form records validated in code
    // against the generated PRESET_PART_TABLE), saved components via sb_templates /
    // sb_template_use kind + parent_id and sb_store template_kind, one sb_set sentence on what
    // stylePreset clears. Detail lives in docs/tools.md.
    //
    // Ceiling unchanged at 43,300, measured 43,192 (from 43,258): Global Styles wave 2 (web_builder
    // 2cfb280a9) — sb_theme `preset_ops` (delete / rename / draft / move / duplicate / from_node,
    // one free-form array validated in code) paid for by moving the create_presets / preset_parts
    // shapes out of the description into the first read's `families_note` and docs/tools.md; and
    // sb_store `template_remove` (a saved component's delete) paid for by moving the "app" action's
    // courses-scaffold sentence to docs/tools.md. The family table, the grouped preset list and the
    // saved-component list ride answers.
    // Ceiling unchanged at 43,300, measured 43,192 (unchanged): Global Styles wave 3 (web_builder
    // 23003d930) — the config lane, the card-shape row gate, the look-edit re-run on the open
    // page and `handed_over` ride existing params and answers; no description grew.
    // STOP: this ceiling is not raised again for a new capability — the next one pays for its
    // tokens by cutting elsewhere in tools/list first.
    //
    // 43,300 -> 48,500, measured 48,114 (from 42,839). No capability: this buys the agent
    // a description on EVERY top-level parameter (102 of 295 -> 295 of 295) and one
    // `Example:` line per tool (0 -> 43) — sbuilder-trust-score rules 7-9, and the
    // cheapest disambiguation there is (which id, which shape, which default). Gross
    // ~8,000; paid down ~2,750 by cutting what the new parameter text now says
    // (sb_store 2,531 -> ~1,230 chars, sb_theme / sb_code / sb_function / sb_translate /
    // sb_page_version per-action recitals) and rationale that lives in docs/tools.md
    // (sb_page_state's hydrate mechanics, sb_live_join's credentials, sb_outline's "why
    // not raw"). Load-bearing warnings (cascades, 404s, the blank canvas, open_cart
    // opening nothing, chrome building a second header) all stayed. The four asserts
    // after this one keep the coverage from eroding and the estimate from creeping.
    expect(wire.length).toBeLessThan(48_500);
    for (const t of tools) {
      const props = (t.inputSchema.properties ?? {}) as Record<string, { description?: string; enum?: unknown[] }>;
      // ONE example, LAST, as compact JSON the tool would accept: every key a real
      // parameter, every enum value a real member. A drifted example teaches a wrong call.
      expect(t.description?.match(/\nExample: /g)?.length, `${t.name} has no single Example: line`).toBe(1);
      const ex = /\nExample: (\{.*\})$/.exec(t.description ?? '');
      expect(ex, `${t.name}: Example must close the description as {…}`).not.toBeNull();
      for (const [k, v] of Object.entries(JSON.parse(ex![1]) as Record<string, unknown>)) {
        expect(props[k], `${t.name} Example names unknown param ${k}`).toBeDefined();
        if (props[k].enum) expect(props[k].enum, `${t.name} Example ${k}`).toContain(v);
      }
      for (const [k, p] of Object.entries(props)) expect(p.description?.trim(), `${t.name}.${k} has no description`).toBeTruthy();
    }
    // VerifyMCP's footprint estimate (sbuilder-trust-score): (description + JSON inputSchema) / 5.3
    // per tool, summed. Measured 8,097 (from 7,147), 188 per tool.
    const estimate = tools.reduce((n, t) => n + ((t.description ?? '').length + JSON.stringify(t.inputSchema).length) / 5.3, 0);
    expect(estimate).toBeLessThan(8_250);
    for (const t of tools) expect(t.description, t.name).not.toMatch(/vanishes on publish/);
    const instructions = client.getInstructions() ?? '';
    expect(instructions.length).toBeGreaterThan(200);
    expect(instructions.length).toBeLessThan(1_000);
    expect(instructions).not.toMatch(/vanishes on publish/);
    await close();
  });

  it('search results are lists, not schemas', async () => {
    const { client, close } = await connectedClient();
    const find = await client.callTool({ name: 'sb_api_find', arguments: { query: 'list orders' } });
    expect(chars(find)).toBeLessThan(3_000);
    const catalog = await client.callTool({ name: 'sb_catalog_search', arguments: { query: 'hero' } });
    expect(chars(catalog)).toBeLessThan(2_500);
    const traits = await client.callTool({ name: 'sb_traits_for', arguments: { type: 'list-dataset' } });
    // 16,000 rather than 13,000, and this ceiling has now caught the SAME field
    // twice, which is the argument for keeping it rather than for freezing it.
    //
    //   - the first catch, at 12,396: a six-field animation object repeated on
    //     two thirds of the catalog. That was dilution, and it was compacted.
    //   - the second, at 14,347: the platform shipped 4 entrance effects → 46.
    //     That is not dilution — 643 bytes of type NAMES an agent cannot author
    //     an animation without, on one element per call. The prose around them
    //     was still fat and went from 1,842 to 1,347; the names stayed.
    //
    // So the rule the budget exists for held both times: it caught real growth
    // and real waste, and only the waste was removed. Raised WITH HEADROOM
    // (measured 13,852) rather than to just above today's number, because a
    // ceiling set at the measurement gets raised again without anybody looking.
    //   - the third, at 16,445 (from 15,946 — 54 characters of room): the
    //     platform's tag pages (web_builder 2819884c2). +477 is list-dataset's
    //     own ai.ts hint saying page_tag narrows a list to the routed tag and a
    //     tag is never a list source — the one rule that stops a whole-catalogue
    //     list under a tag's name; +22 is `page_tag` in two vocabularies. Nothing
    //     here is dilution, so the headroom is restored instead.
    //   - the fourth, at 17,045: two new per-breakpoint keys of the list, config.swipeRow (a
    //     grid as one swiped row) and config.showArrows. About 600 characters of ai.ts hints an
    //     agent has no other way to learn. One clause is waste since sb_set pins the base
    //     itself ("on an older list without it…"); it goes when web_builder's ai.ts next moves.
    //   - the fifth, at 20,334: the platform's looks (web_builder eea6c4c20). All of
    //     it is list-dataset's own ai.ts: what a look's card and its nested list of
    //     pieces may bind, and the "focus" layout (panel, dimming, loop), whose
    //     every miss is silent. The second read still says none of it again.
    expect(chars(traits)).toBeLessThan(21_000);
    // The SECOND read says the hints, the animation vocabulary and the two notes
    // once (TTG gap #52): ~15.8 KB first, measured 7,960 after.
    const again = await client.callTool({ name: 'sb_traits_for', arguments: { type: 'list-dataset' } });
    expect(chars(again)).toBeLessThan(8_500);
    await close();
  });

  it('a routine outline and node read carry no shared chrome or inert scene keys', async () => {
    const p = fakePlatform();
    const { call, close } = await p.connect();
    const d = blank() as unknown as { nodes: Record<string, unknown> & { ROOT: { data: { nodes: string[] } } } };
    // A shared header of 40 nodes ahead of one small section: the shape of every
    // real page, where ~70% of an outline used to be chrome (TTG gap #52).
    const header = Array.from({ length: 40 }, (_, i) => `hb${i}`);
    d.nodes.ROOT.data.nodes = ['h', 's'];
    d.nodes.h = { id: 'h', data: { type: 'flex-section', parent: 'ROOT', nodes: header }, specials: { globalId: 'g', globalKind: 'header' } };
    for (const id of header) d.nodes[id] = { id, data: { type: 'button', parent: 'h', nodes: [] }, specials: {} };
    d.nodes.s = { id: 's', data: { type: 'flex-section', parent: 'ROOT', nodes: [] }, specials: {}, config: { backgroundSceneSource: '', backgroundSceneEffect: 'gradient-mesh', backgroundSceneColor1: '#171717' } };
    p.pages.set('pg_1', { document: d, rev: 1 });
    await call('sb_page_open', { site_id: 's1', page_id: 'pg_1' });
    expect((await call('sb_outline', { depth: 3 })).text.length).toBeLessThan(250);
    expect(JSON.stringify((await call('sb_node_read', { id: 's' })).json.node)).not.toMatch(/backgroundScene/);
    await close();
  });

  it('sb_duplicate of a large subtree answers a capped copies map', async () => {
    // The old → [new, type] map grew with the subtree: ~60 chars a node, so a
    // 200-node section answered ~12 KB. Past 40 nodes, the top level and a count.
    const p = fakePlatform();
    const { call, close } = await p.connect();
    await call('sb_page_open', { site_id: 's1', page_id: 'pg_1' });
    const cards = Array.from({ length: 200 }, () => ({ type: 'text' }));
    const add = await call('sb_add', { parent_id: 'ROOT', dry_run: false, spec: { type: 'flex-section', children: [{ type: 'flex-block', children: cards }] } });
    const sec = Object.keys(add.json.added as Record<string, string>)[0];
    expect((await call('sb_duplicate', { id: sec, dry_run: false })).text.length).toBeLessThan(600);
    await close();
  });

  it('a call sheet carrying a body shape still fits in a few hundred tokens', async () => {
    const { client, close } = await connectedClient();
    // The heaviest one measured, and the reason there is a ceiling at all: a body
    // shape is a whole struct's worth of field names, types and trap notes, and
    // an unbounded one would put a domain model into the context of anybody who
    // asked what an endpoint takes. Median is 632; an order is the outlier at
    // 5,084, because an order genuinely is the platform's largest object and its
    // line items are expanded one level — the level that carries the price.
    const orders = await client.callTool({
      name: 'sb_api_find',
      arguments: { id: 'post:/api/sites/{siteId}/orders' },
    });
    //
    // Raised 5,500 → 6,500 when the shape reader stopped dropping every field
    // that carries a trailing `// comment`: the order gained `subtotalCents`,
    // `discountCents` and `totalCents` with the notes that say they are DERIVED
    // (measured 5,778). Real fields the struct always had, not dilution.
    //
    // Raised 6,500 → 9,500 at the 2026-10-08 regen (web_builder 748533085,
    // measured 7,968): `orders.Order` grew carrier shipping
    // (`shipToWardCode`, `shippingProvider`/`Service`/`EstimatedDelivery`/
    // `Breakdown`), the POS origin (`channel`, `locationId`, `shiftId`,
    // `cashierId`) and per-line `weightGrams`/`discountCents`. Platform
    // capability, not padding; headroom so the next honest field is not a
    // reflexive raise.
    expect(chars(orders)).toBeLessThan(9_500);
    // The one every storefront build calls, and the one that must stay cheap.
    //
    // The ceiling MOVED once, deliberately, and the reason is the shape of a
    // legitimate change: the platform grew product BUNDLES, so `products.Product`
    // gained `kind`, `bundlePricing`, `bundleValue` and a `bundleItems` array
    // expanded one level (productId, variantId, quantity, position) — 16 fields,
    // and the sheet went 2,446 → 2,946. That is capability an agent needs in
    // order to sell a combo, not padding.
    //
    // Raised to 3,500 rather than to 3,000: a ceiling set just above today's
    // measurement has to be raised again on the next honest field, which trains
    // a reader to raise it without looking. This one has room for a comparable
    // addition and still refuses a schema dump.
    //
    // AND IT WAS RAISED AGAIN ANYWAY, which is the ceiling working rather than
    // failing: the platform gave `products.Product` a `modelUrl` — the product's
    // 3D model, the catalogue half of the same background-scene feature that
    // arrived on `flex-section` — and the sheet landed on EXACTLY 3,500. One
    // honest field, caught by a bound that had 554 characters of room and spent
    // every one of them. 4,200 restores the headroom the paragraph above argues
    // for; it is not a target, and a growth that reaches it is again a question
    // about what the platform added rather than about this number.
    const products = await client.callTool({
      name: 'sb_api_find',
      arguments: { id: 'post:/api/sites/{siteId}/products' },
    });
    //
    // 4,200 → 8,500, and this one is not growth at all: the shape reader dropped
    // every field with a trailing `// comment`, which on `products.Product` was
    // `description`, `images`, `attributes`, the whole of `seo`, and — inside
    // `variants` — `priceCents`, `stock` and `compareAtCents`. The sheet an agent
    // used to create a product was missing the PRICE. Measured 7,398 once the
    // fields came back; the headroom is the paragraph above's argument again.
    //
    // 8,500 → 9,000, measured 8,603: the platform's product tags gave the list
    // a `tagId` filter ("Only products linked to this product tag") — one honest
    // query param, the sheet's first real growth since the fields came back.
    expect(chars(products)).toBeLessThan(9_000);
    await close();
  });
});
