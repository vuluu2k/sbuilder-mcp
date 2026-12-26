import { BINDING_SOURCES, BOUND_SPECIALS } from '../../catalog/elements.generated.js';

/** The elements whose renderer reads a bound special — the ones that can show a record. */
const RECORD_ELEMENTS = Object.keys(BOUND_SPECIALS).sort().join(', ');

/**
 * One fix per KIND of finding, as a template.
 *
 * A page with twenty placeholders used to carry twenty copies of the same
 * sentence with a different id in each — ~270 chars a finding, measured. The
 * tool layer now sends each template once, under `fixes`, and every finding
 * keeps only what the template needs: its `nodeId`, and `key` where a key
 * matters. The domain layer still fills the template into `fix` so a caller
 * reading one finding in isolation (a test, a log) sees the whole sentence.
 */
export const FIX: Record<string, string> = {
  empty_page:
    'Add a section with sb_add (parent_id ROOT, type flex-section), or drop a designed one in with sb_template_use.',
  unknown_element:
    'Regenerate the catalog (npm run codegen against a current web_builder checkout). If the element was removed from the platform, delete the node with sb_remove.',
  empty_container: 'Add something inside it (sb_add with parent_id "<id>"), or remove it with sb_remove.',
  empty_text: 'Set it: sb_set id "<id>", namespace specials, keys { "<key>": … }.',
  missing_media: 'Set it: sb_set id "<id>", namespace specials, keys { "<key>": … }.',
  placeholder_content: 'Write the real copy: sb_set id "<id>", namespace specials, keys { "<key>": … }.',
  // Named apart from placeholder_content because the reader needs telling that
  // this surface EXISTS. An empty state is authored out of sight — it only shows
  // when the list is empty — so an agent that never saw it does not know there is
  // anything to write.
  demo_variant_options:
    'Clear the fallback: sb_set id "<id>", namespace config, keys { "attributes": [] }, base: true. ' +
    'Products WITH options still show their own (the binding wins); products without show no picker.',
  invisible_text:
    'Give it a colour that reads on its ground: sb_set id "<id>", namespace style, keys { "color": … } ' +
    '(or unset "color" so the theme decides). For a button, change its fill or its text — not both to the same.',
  placeholder_link:
    'Point it at a real destination: sb_event id "<id>" action "open_page" (a page id) or "go_to_url" ' +
    '{ "url": "/path" } — that writes the href too — or remove the button.',
  low_contrast:
    'Darken the type or lighten its ground until it reads at 4.5:1 for body copy (3:1 for large ' +
    'headings): sb_set id "<id>", namespace style, keys { "color": … } — a theme colour ' +
    '(var(--wb-color-heading) / var(--wb-color-text)) keeps it following the palette.',
  example_copy:
    'Write this shop\'s own words: sb_set id "<id>", namespace specials, keys { "<key>": … }. ' +
    'A figure, a delivery or return promise, or a customer quote must be TRUE for this shop — ' +
    'if you do not know it, remove the element (sb_remove) rather than guess.',
  link_colour:
    'Colour each link inline: sb_set id "<id>", namespace specials, keys { "textHtml": … } with ' +
    '<a href="…" style="color:inherit"> — or drop the inner link and give the button its own href.',
  default_font:
    'Wear the theme\'s font again: sb_set id "<id>", namespace style, base true, keys { "fontFamily": ' +
    '<the var(--wb-ts-…) the problem names> } — the element\'s seed today, so it follows the theme.',
  default_seed_copy:
    'Write it in the shop\'s own language and ink: sb_set id "<id>", namespace specials, ' +
    'keys { "<key>": … }. It is a seeded satellite (an empty state, an element\'s chrome), ' +
    'so it only appears when the list is empty or the control is idle — sb_outline lists it ' +
    'under its owner as satellite:"<config key>". Style it too: the seed ships #171717 ink ' +
    'and #d4d4d4 icons, which are the platform\'s, not the site\'s.',
  // The fix is a DIFFERENT ELEMENT, not a value: setting "<key>" here would put
  // one authored value on every row of the repeater.
  static_in_dataset:
    `Swap the element: sb_add one of ${RECORD_ELEMENTS} in the same parent, sb_bind it ` +
    '(field "specials.bound…", source matching the record), sb_move it into place, then ' +
    'sb_remove id "<id>". Setting "<key>" on this one would show the same value in every row.',
  unbound_dataset_element:
    'Bind it: sb_bind id "<id>", field "specials.<key>", and the source that names the record ' +
    'field you want (sb_bind refuses an unknown source and lists every valid one).',
  // The value the platform now seeds on these elements, so a repair matches what
  // a freshly created form would have.
  form_fields_flush:
    'Give the stack room: sb_set id "<id>", namespace style, base true, keys { "gap": "12px" } ' +
    '— the value the platform seeds on form / form-segment / form-step-nav. Raise it if the ' +
    'design wants more air; it must stay clear of config.fieldStackGap, which is the smaller ' +
    'label-to-control gap INSIDE one field.',
  unlinked_form:
    'Point it at a real form: sb_set id "<id>", namespace specials, keys ' +
    '{ "formId": "<a form id from sb_api_find \'list forms\'>" }.',
  handbuilt_menu:
    'Replace it with the real thing: sb_add a "menu" in place of the container "<id>", one ' +
    '"menu-item" per link, and delete the buttons with sb_remove. Add a "menu-drawer" (with a ' +
    '"hamburger-menu" trigger) for the phone, and "menu-dropdown" where a link has a sub-level. ' +
    'sb_traits_for "menu" has the controls.',
  // The child is NAMED, because "a child is missing" without which one sends
  // the reader back to diff two documents by hand.
  missing_node:
    'Take the dead reference out: sb_remove id "<child>" clears it when the node is merely ' +
    'orphaned. If the content is wanted, sb_add it under "<id>" instead. Until one or the ' +
    'other happens the platform refuses every save of this page, and a refused save is ' +
    'reported against whatever command came next rather than this one.',
  // THE FIX IS NOT "SET href INSTEAD OF THE EVENT" — it is to re-issue the event
  // through the tool that now projects both. Telling a caller to write the href
  // by hand would leave the two able to disagree again on the next edit, which
  // is the whole defect.
  dead_nav:
    'Re-issue the click through sb_event, which now writes specials.href alongside it: ' +
    'sb_event id "<id>", action "go_to_url", payload { "url": "<url>" }. A sole navigation ' +
    'click renders as an <a href> and from nothing else — the renderer emits no on:click ' +
    'for one — so the event without the href is a control that publishes and does nothing.',
  dead_menu_link:
    'Write the entries the renderer actually reads: sb_set id "<id>", namespace specials, keys ' +
    '{ "menuItems": [{ "id": "mi-1", "label": "Shop", "href": "/shop" }] }. Setting menuId alone ' +
    'publishes an empty nav — the Go renderer never reads it.',
  extra_repeater_child:
    'Keep one template: sb_remove the extra children of "<id>", or sb_move them out. Design the ' +
    'single remaining child — it is what every record is drawn with.',
  dead_binding_source: `Rebind with sb_bind using one of: ${BINDING_SOURCES.join(', ')}.`,
  // "<key>" here is documentation, not a placeholder: this template is never
  // filled with a key, so the reader sees the form a field must take.
  dead_binding_field: 'Rebind with sb_bind and a field of the form "specials.<key>".',
  duplicate_binding_field:
    'Keep one: sb_bind id "<id>" field "<key>" with the source you want — it replaces the binding on ' +
    'that field and drops the duplicates.',
  off_canvas:
    'Give it a width that can shrink — sb_set id "<id>", namespace style, keys { "maxWidth": "100%" } at this breakpoint.',
  wider_than_viewport:
    'Cap it at the screen: sb_set id "<id>", namespace style, keys { "maxWidth": "100%" }, ' +
    'breakpoint "mobile" (and each other width it overhangs at).',
  text_too_small:
    'Raise it for this breakpoint: sb_set id "<id>", namespace style, keys { "fontSize": "16px" }.',
  title_bar_stranded:
    'Put the action on the right edge: sb_set id "<id>", namespace style, keys ' +
    '{ "justifyContent": "space-between", "alignItems": "center" }, and sb_set id "<cell>", ' +
    'namespace style, keys { "flex": "0 0 auto", "width": "auto" }. On mobile give "<id>" ' +
    '{ "flexDirection": "column", "alignItems": "flex-start" }.',
  title_bar_offcenter:
    'Centre the pair on one line: sb_set id "<id>", namespace style, keys { "alignItems": "center" } at this breakpoint.',
  overlap:
    'Check the two for a fixed height or a negative margin at this breakpoint; sb_look with node_id on each shows which one is out of place.',
  // Both sticky findings name a node OTHER than the one at fault, because in
  // both cases the node carrying the defect is not the node to edit.
  sticky_blocked:
    'Clear the clip on the ancestor: sb_set id "<key>", namespace style, keys ' +
    '{ "overflowX": "visible", "overflowY": "visible" } — or move the pinned node outside it. ' +
    'Sticky resolves against its nearest SCROLLING ancestor, so a clipping one becomes that ' +
    'ancestor and the node pins inside a box that never scrolls.',
  order_goes_nowhere:
    'Send the shopper on: sb_event id "<id>", trigger "form:success", action "go_to_url", ' +
    'payload { "url": "/checkout/complete" }. That path resolves by page TYPE and serves a ' +
    'built-in receipt even with no completion page, so it is never a link to a 404. The form ' +
    'record\'s settings.afterSubmit { action: "redirect", pageId | url } also navigates now, ' +
    'but a pageId whose page is unpublished silently falls back to the message, and this ' +
    'check reads only the node\'s events — so prefer the event.',
  hover_dead:
    'Rewrite it with the same values: sb_set id "<id>", namespace style, state "hover", ' +
    'keys { … } — read them off the node first, because that one call both writes them where ' +
    'the renderer looks AND clears the slot nobody reads. Nothing else to do afterwards.',
  no_h1:
    'Make the page\'s main title an h1: sb_set id "<id>", namespace specials, keys ' +
    '{ "htmlTag": "h1" } — ONE per page, on the heading the page is about (the first one ' +
    'is named here; pick a different one if it is not the title). Every heading ships as h2.',
  invalid_action:
    'Re-issue it through sb_event (id "<id>", trigger "<key>"), which refuses an action the ' +
    'element does not offer and lists the ones it does — or sb_event action "none" to drop it. ' +
    'A purchase is a BINDING (sb_bind action "add_to_cart"), never a click action.',
  action_missing_target:
    'Give the action its target: sb_event id "<id>", action "<key>", payload ' +
    '{ "url": "/path" } for go_to_url / open_page (open_page needs the resolved url — no ' +
    'renderer resolves a page id), { "id": "<popup id>" } for popup.',
  no_data_context:
    'Give it a record: put it inside a list-dataset / dataset-block, pin one with sb_bind ' +
    '(target id), or move it to a page whose type supplies "<key>" (product, category, course, ' +
    'post, blog). A cartLine field goes inside a cart-order instead; a record field inside a ' +
    'list-dataset with datasetSource "record". Off those it renders its ' +
    'placeholder for ever.',
  look_no_card:
    'Put it in the card of a list-dataset with config.datasetSource "look" (sb_move); a piece number goes in the ' +
    'nested list of pieces, "buy the look" beside that list. sb_template_use "sb_look_carousel" places the whole block.',
  focus_panel_dead:
    'sb_set id "<id>", namespace config, keys { "focusPanelId": "<a direct child of the card>" } — ' +
    'the block with the title, pieces, price and buy button; leave the photo in the card.',
  card_source_unset:
    'sb_set id "<id>", namespace config, keys { "datasetSource": "<key>" } — the card re-derives its bindings from the list\'s entity.',
  record_list_unsourced:
    'Point it at a collection: sb_set id "<id>", namespace config, keys { "recordCollectionId": "<collection id>" } ' +
    '(the ids are on GET /api/sites/{siteId}/collections). Only PUBLISHED records render.',
  hardcoded_dataset:
    'Move the rows into a Collection (POST /api/sites/{siteId}/collections, its fields, then ' +
    'POST …/records/upsert keyed by externalId) and render them with a list-dataset whose ' +
    'datasetSource is "record" — one card template, rows edited as data. Logic the platform has ' +
    'no native control for yet (visitor filters, computed totals) may stay in code, reading ' +
    'GET /_wb/collections/{slug}/records instead of its own copy.',
  record_option_invalid:
    'Point it at a collection and its label column: sb_set id "<id>", namespace config, keys ' +
    '{ "optionSource": "record", "recordCollectionId": "col_…", "recordLabelField": "fld_…" } (base). A dependent ' +
    'select adds "recordParentNode": "<parent form-select id>" and "recordParentField": "<reference fld_… of this ' +
    'collection pointing at the parent\'s>". Values are record ids; prefill with specials.urlParam.',
  record_aggregate_invalid:
    'Fix config.recordAggregates on "<id>" (base): each { key, recordCollectionId (child), recordRelationField ' +
    '(its reference to this list\'s collection), op min|max|count, recordField (child number/integer; "" for count), ' +
    'where: [{ recordField, op: "gte", param, per? }], whenNone hide|show } — and keep the list\'s list-empty.',
  estimate_invalid:
    'Point its operands at THIS form\'s nodes: sb_set id "<id>", namespace specials, base, keys { "estimateTerms": ' +
    '[{kind:"record", node:<record form-select>, field:<fld_ price>}, {kind:"nights", start:<date>, end:<date>, unit:"đêm"}, ' +
    '{kind:"number", node:<form-number>, unit:"phòng"}], "estimateRules": [{kind:"dateRange", start, end, notPast:true}, ' +
    '{kind:"maxNights", start, end, max:30}, {kind:"capacity", node, field:<fld_ capacity>, per:<rooms>, count:<guests>}] }.',
  record_filter_invalid:
    'Aim it at ONE collection\'s record list(s) and a field: sb_set id "<id>", namespace specials, keys ' +
    '{ "filterSource": "record", "filterAxis": "fld_…", "filterTargets": ["<list id>"], "filterBehavior": "filter" } — ' +
    'axis types text/select/reference/url/date/boolean/integer/number. A sort select takes filterValues ' +
    '[{ "value": "fld_…_asc" | "fld_…_desc", "label": "…" }].',
  filter_no_rows:
    'Re-derive its rows: sb_set id "<id>", namespace specials, keys { "filterSource": "<its source>" } — a product ' +
    'sort gets the six orders, a catalogue source reads the facets, a price filter needs filterRanges. A sort aimed ' +
    'at a record list takes filterValues [{ "value": "fld_…_asc" | "fld_…_desc", "label": "…", "enabled": true }]; ' +
    'anything else, write specials.filterValues [{ "value": …, "label": …, "enabled": true }] yourself.',
  tag_filters_share_key:
    'Give each tag filter its own group: sb_set id "<id>", namespace specials, keys { "filterGroupKey": "cpu" } ' +
    '(a slug, ^[a-z0-9][a-z0-9_-]{0,31}$ — one per filter: "cpu", "vga", "ram"), and set "filterMatch": "any" so values ' +
    'OR inside the group. Groups AND with each other, so CPU X + VGA Y narrows to machines holding both.',
  record_relation_unset:
    'Link it to its parent row: sb_set id "<id>", namespace config, keys { "recordRelationField": "fld_…" } — ' +
    'the ID of a "reference" field in THIS list\'s collection that targets the enclosing list\'s collection ' +
    '(GET /api/sites/{siteId}/collections/{id}/fields, refCollectionId).',
  record_relation_orphan:
    'Move it inside a record list\'s item template (sb_move), or clear the link: sb_set id "<id>", ' +
    'namespace config, keys { "recordRelationField": "" }.',
  record_relation_no_empty:
    'Give it an empty state: sb_add a "list-empty" into id "<id>" (it becomes config.emptyStateId), ' +
    'e.g. a short "Chưa có dữ liệu" line.',
  href_params_invalid:
    'Rewrite them: sb_set id "<id>", namespace specials, keys { "href": "/<same-site path>", "hrefParams": ' +
    '[{ "name": "hotel", "source": "record.fld_…" }, { "name": "room", "source": "record.id" }] } — name ' +
    '^[a-z][a-z0-9_]{0,23}$, unique, not lang/s/t/lesson; source record.id | record.url | record.fld_<16 hex>; ≤ 8. ' +
    'Pass ids, never names, emails or phones — a query is visible in the address bar and logs.',
  href_params_unresolved:
    'Move it inside a record list\'s card (sb_move), use it on a record detail page, or drop them: sb_set id "<id>", ' +
    'namespace specials, keys { "hrefParams": [] }.',
  href_params_stranded:
    'Give it ONE click action — open_page or go_to_url (sb_event) — and no purchase binding, or drop them: ' +
    'sb_set id "<id>", namespace specials, keys { "hrefParams": [] }.',
  record_favorite_invalid:
    'A heart is a button inside a record list\'s card (or on a record page) with click toggle_record_favorite {}; a tab ' +
    'is a button with show_record_favorites { "targetId": "<record list id, not a relation list>", "view": ' +
    '"favorites" | "all", "showCount": true } (sb_event id "<id>"). Give the list a list-empty.',
  record_field_unset:
    'Name the field by its ID: sb_set id "<id>", namespace config, keys { "recordField": "fld_…", ' +
    '"recordFieldType": "<the field\'s type>" } — ids and types are on GET /api/sites/{siteId}/collections/{id}/fields. ' +
    'A text-dataset shows text/richtext/number/integer/boolean/date/select/url/reference (a number/integer ' +
    'prints as money with "recordFormat": "money"); a collection-media shows image; a CHILDLESS media-dataset shows gallery or image (recordFieldType "gallery" / "image").',
  unread_value:
    'Write a value the renderer reads: sb_traits_for "<type>" lists them; sb_set id "<id>" ' +
    'with one, at the same breakpoint it is stored at.',
  unknown_icon:
    'Write a real icon name: sb_set id "<id>", namespace <ns>, keys { "<key>": "<name>" } — the ' +
    'problem lists the nearest ones; sb_catalog_search query "icon:<word>" lists more.',
  // ADVICE, never a blocker: the snippet works. The cost is that nobody can edit
  // it in the inspector, it ignores the theme, and it is invisible to sb_review.
  custom_code_native:
    'Consider rebuilding it natively: sb_catalog_search "<key>" → sb_traits_for → sb_add, ' +
    'then sb_remove id "<id>". Keep custom-code for a script or embed no element covers.',
  stuck_no_host:
    'Pin something: sb_set id "<id>" (or the section it lives in), namespace style, keys ' +
    '{ "position": "sticky" } — sb_set seeds the offset and the layer order with it. Until ' +
    'then the platform compiles no rule for this state at all, so the override is stored, ' +
    'published and never painted. To drop it instead, remove the stuck slot.',
  hidden_desktop_dead:
    'To hide it at ≥1440px: sb_set id "<id>", namespace config, keys { "hidden": true } (lands at base). ' +
    'To show it: sb_set id "<id>", namespace config, unset ["hidden"]. Either call also clears the dead ' +
    'desktop slot.',
  // FORM DOCUMENT findings (`sb_page_open form_id`) — stored by the platform, answerable by nobody.
  form_options_empty:
    'Give it choices: sb_set id "<id>", namespace specials, keys { "options": ["…", "…"] } — ' +
    'each string is both what the visitor sees and the value posted. Or sb_remove it.',
  form_timeslot_dead:
    'Give it hours that make a slot: sb_set id "<id>", namespace specials, keys ' +
    '{ "start": "09:00", "end": "18:00", "step": 60 } — "HH:MM", start before end, step in ' +
    'minutes > 0 and no longer than the day.',
  form_booking_dates:
    'Keep one date (an appointment) or two (a stay: check-in then check-out) — sb_remove id ' +
    '"<id>", or ask for it as text. Booking rules (closedDates, min/maxStayNights, capacity) ' +
    'read only the first two date fields.',
  form_register_phone:
    'sb_set id "<id>", namespace specials, keys { "name": "phone", "mapTo": "customer.phone", "inputType": "tel" } ' +
    '— the palette\'s contact-phone row, the one name the sign-up reads.',
};

/** The template for `code`, with every `<name>` in `vars` substituted. */
export function fill(code: string, vars: Record<string, string>): string {
  // Loud, not empty: a finding with no fix is the shape review exists to prevent.
  if (!FIX[code]) throw new Error(`sbuilder: no fix template for finding code "${code}"`);
  let s = FIX[code];
  for (const [k, v] of Object.entries(vars)) s = s.split(`<${k}>`).join(v);
  return s;
}

/**
 * The shape a TOOL returns: findings without their `fix`, plus one template
 * per code present. Twenty placeholder findings cost one sentence, not twenty.
 */
export function compactFindings<T extends { code: string; fix: string }>(
  items: T[],
): { findings: Array<Omit<T, 'fix'>>; fixes: Record<string, string> } {
  const fixes: Record<string, string> = {};
  const findings = items.map((it) => {
    const { fix, ...rest } = it;
    void fix;
    if (FIX[it.code] && !fixes[it.code]) fixes[it.code] = FIX[it.code];
    return rest;
  });
  return { findings, fixes };
}

/**
 * A `problem` sentence every finding of its code repeats is said ONCE, under
 * `problems[code]` — the same move `fixes` made for the fix. Measured
 * 2026-11-24 on a real home page: twelve empty_container findings carried the
 * same sentence twelve times, seven handbuilt_menu ones a 300-char paragraph
 * each. A finding whose sentence DIFFERS from its code's first one keeps it
 * (it carries a count, a contrast, a key), so nothing a finding says is lost.
 */
export function shareProblems<T extends { code: string; problem?: string }>(
  items: T[],
): { findings: Array<T | Omit<T, 'problem'>>; problems: Record<string, string> } {
  const first: Record<string, string> = {};
  const seen: Record<string, number> = {};
  for (const it of items) {
    if (typeof it.problem !== 'string') continue;
    first[it.code] ??= it.problem;
    if (it.problem === first[it.code]) seen[it.code] = (seen[it.code] ?? 0) + 1;
  }
  const problems: Record<string, string> = {};
  for (const [code, n] of Object.entries(seen)) if (n > 1) problems[code] = first[code];
  const findings = items.map((it) => {
    if (problems[it.code] === undefined || it.problem !== problems[it.code]) return it;
    const { problem, ...rest } = it;
    void problem;
    return rest;
  });
  return { findings, problems };
}

/**
 * What a COMPOSE WARNING means for the document now in hand.
 *
 * These ride on `GET .../source` beside the page. The client typed the field and
 * read it nowhere, which mattered most for the one that is destructive:
 * `globalMissing` means the server could not find the master and DELETED the
 * reference node from the tree it handed back (`compose.go:118,127`), so the
 * page opens with the section already gone and the next save stores that loss
 * permanently — with no error at any step.
 */
export const COMPOSE_WARNINGS: Record<string, string> = {
  globalMissing:
    'The shared section is GONE from the tree you just opened — the server could not find its ' +
    'master and removed the reference. Saving from here makes that permanent. Re-add the section, ' +
    'or restore the master, before you save.',
  globalStale:
    'A shared section was edited elsewhere while this copy was held; the master write was refused.',
  overlayStale:
    'The overlay master was edited elsewhere while this copy was held; that write was refused. ' +
    'The page edits in the same request were kept.',
  appBlockMissing: 'An app block on this page no longer resolves; its subtree composed as nothing.',
  appBlockEdited:
    'An edit inside an app block was reduced back to its reference on save, and is stored nowhere.',
  formMissing:
    'A form placement names a form that no longer exists, so it publishes as an EMPTY BOX rather ' +
    'than an error.',
};

export interface ComposeWarning {
  code: string;
  id?: string;
  name?: string;
  effect: string;
}

/**
 * Turn the server's warnings into something a reader can act on.
 *
 * The two id fields are separate on the wire on purpose — they name rows in
 * different tables, and one field holding "an id of whichever kind the code
 * implies" is the shape that makes a client resolve it against the wrong store.
 * An unknown code is passed through rather than dropped: a warning this build
 * has never heard of is still the platform telling the caller something.
 */
export function composeWarnings(raw: unknown[] | undefined): ComposeWarning[] {
  if (!raw?.length) return [];
  const out: ComposeWarning[] = [];
  for (const w of raw) {
    if (!w || typeof w !== 'object') continue;
    const { code, globalId, overlayId, name } = w as Record<string, unknown>;
    if (typeof code !== 'string' || !code) continue;
    const id = typeof overlayId === 'string' && overlayId ? overlayId : globalId;
    out.push({
      code,
      ...(typeof id === 'string' && id ? { id } : {}),
      ...(typeof name === 'string' && name ? { name } : {}),
      effect: COMPOSE_WARNINGS[code] ?? 'The platform reported this about the page it composed.',
    });
  }
  return out;
}
