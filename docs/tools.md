# Tools

Four tools reach 923 platform operations, and 346 of the 431 writes among them carry a body
shape read off the handler that decodes it. `sb_api_find` is an index, not a tool per
endpoint — see [why](../README.md#tools).

Every result is **compact JSON** — no indentation, because the reader is a model and the
whitespace was 15 % of every answer. A directive (`findings_notice`, `layout_notice`,
`note`, `boxes_format`) is said **once per process** and its field is simply absent after:
an instruction repeated on every call is skimmed by the third one. Every tool carries MCP
annotations — `readOnlyHint` on the twelve read tools, `destructiveHint` on `sb_remove`,
`sb_api_call` and `sb_publish` — so a client that honours them stops asking a person to
confirm a read.

Every tool description ends with ONE `Example:` line — the shortest realistic argument object,
as compact JSON — and every top-level parameter carries a few words naming what it is and any
default the schema cannot show (`dry_run` → "default true: preview only", `site_id` → "default:
current site", i.e. `SB_SITE` or the one `sb_site_use` chose). The why behind a tool lives on
this page rather than in every session's tools/list; `test/token-budget.test.ts` weighs both and
checks each example names only real parameters and enum values.

---

## `sb_connect`

Log in and report what this server can reach. **Call this first.**

| Arg | Type | Notes |
| --- | --- | --- |
| `email` | string? | Defaults to `SB_EMAIL` |
| `password` | string? | Defaults to `SB_PASSWORD` |

Returns `{ user, sites: [{id, name}], api_key: "present"|"missing", operations, note? }`.

A missing `SB_TOKEN` is **reported, not thrown**: the session half of the surface works
without one, and failing the whole connect would hide that from a caller who never touches
`/api/v1`. The password is never echoed.

## `sb_site_list`

List the sites this account can operate. No arguments.

## `sb_api_find`

Find operations by intent, then read one operation's call sheet. Two modes on one tool,
chosen by argument — pass `query` or `id`.

| Arg | Type | Notes |
| --- | --- | --- |
| `query` | string? | What you want to do, in words — **search** |
| `id` | string? | An id from a previous search — its **call sheet** |
| `tag` | string? | Narrow a search to one tag: `menus`, `products`, `theme`, … |
| `limit` | number? | Default 8, max 50 |

**Search** returns `{ matches, next }`, one line per match:
`{ id, method, path, summary, credential, params, body?, summary_shared? }`. `params` lists
the non-body parameter names with `?` prefixed on optional ones (`["siteID", "?limit"]`);
`body` is one word — `described`, `undescribed` or `none_declared` — and absent on a read.
`summary_shared` marks a summary the platform wrote for several routes at once: read the
path, not the sentence. No tags, no schemas: twelve matches with their schemas inlined were
measured at 44 KB, for a list the agent calls one item of. `next` says to pass an id back
for the call sheet.

**Call sheet** (`id`) returns the operation in full — typed `params`, `tags`, `credential` —
plus **one** body verdict:

| Field | Meaning |
| --- | --- |
| `body_shape` | The fields the handler actually decodes, read out of the platform's Go source: `{ fields: [{ name, type, note? }], readOnly?, goType, source: "go" }`. Covers 158 of 212 write operations |
| `body_schema` | Swagger resolved a `$ref` and no handler shape was found |
| `body_warning` | A body is declared but nothing describes its shape. Read the matching GET and modify a copy |
| `body_note` | Either a write declaring **no** body — sometimes true (`POST /orgs/{id}/leave` is a pure action), sometimes a missing annotation — or a READ whose declared body is a verbatim copy of a neighbouring write's, naming that donor |

Never more than one of the four, and `body_shape` outranks the rest. It outranks them
because the handler is the code that runs: `swagger.json` describes 46 of 212 write bodies,
and it attaches one doc comment's `@Param body` to **every** `@Router` line beneath it, so a
listing GET can claim a body it does not take. A decode site sits inside one
`case http.Method*`.

That same stacking copies the **prose** and the **parameters**, and the call sheet now
corrects both:

- `summary_covers` names the other routes a shared summary was written for. 302 of 524
  operations share a summary; most is an umbrella that is true of each member ("List,
  create, update or delete a course's lessons"), so only the 41 whose routes have different
  trailing path segments are flagged — one sentence can describe at most one of those. The
  costliest is money: `/payment-transactions/{id}/refund` only RECORDS a refund made
  elsewhere, while `/refund-via-gateway` asks the gateway to actually send it, and the
  document gives both the same sentence.
- A read that declares a body **byte-identical** to some write's is reported as a copy
  rather than having the schema inlined — measured at ~83 KB of body schema across 90 GET
  and DELETE call sheets, for bodies those routes cannot take.
- `params` lists each parameter **once** (29 operations repeated one), and includes every
  `{param}` the path declares — 30 operations named one in the path and in no `@Param`, so
  the sheet asked for less than the call needs.

`note` on a field is that field's own doc comment, trimmed to its first sentence plus any
sentence that shouts — which is where this platform keeps what decides a body.
`shipping.Method` says `freeOverCents` is *"ZERO MEANS 'never free', not 'always free'"*, and
a shape without that sentence produces a store that delivers everything for nothing.
`readOnly` lists the fields the platform owns, read off the editor's own `Omit<…>` input
types, so a create does not try to supply an `id`.

The distinction between the last two is still load-bearing: treating `body_note` as
"takes no body" would send an empty PUT and wipe a page.

Scoring is term hits weighted by field (tag 5, path 3, summary 2), ties broken by id. A term
hits the START of a word, never its middle — "list" inside "wishlist" once ranked
`wishlist-demand` first for "list categories" — while a prefix still finds the longer form. It is
deliberately not fuzzy — an empty list is cheap to recover from, a confidently wrong
operation is not.

### Filling a catalogue

The four operations that create or replace a whole product carry a `product_traps` note —
four facts a body shape cannot say. **Send `status: "active"`**: a product created without
one is stored as `draft`, which the storefront never lists and the checkout refuses, and the
write still answers 201. **Price lives on the variant**: `products.Product` has
no price column, so a product posted with no `variants[]` is a catalogue entry nobody can
buy. **A colliding slug is renamed, not refused** — the write still answers 200/201, so
re-running an import does not error, it doubles the catalogue in silence. **An image can be
ingested from a URL**: `POST /api/media/{siteId}/from-url` runs the same ingest the upload
door does, one hop instead of downloading and re-uploading it. A `name` in the body also names
the stored file, so it is visible in the public address; the extension comes from the fetched file.

### Making looks (shop the look)

A look is an outfit the merchant puts together: one photo with numbered pins, the products in it,
and one `discountPercent` for buying the whole set. The two calls that write one
(`POST …/looks` and `PUT …/looks/{id}`) carry a `look_traps` note. **Pins are tenths of a
percent**: `pinX` / `pinY` run 0..1000, so the middle of the photo is 500, and 50 is accepted and
lands at 5%. Send both, or neither for a piece the photo does not show. **`status: "published"`
needs an image and at least one item**, and only published looks reach a page. **A PUT replaces the
whole look**, so send every item back. Send `imageWidth` and `imageHeight` with the image, so the
photo holds its place while it loads.

Work in this order: products, then looks, then the page. A look names its products by id, and a
look list with no published look shows only its empty state. `sb_look_carousel` (see "Built-in
layouts") is the block that shows them.

### Selling event tickets

An event is **not** a product you create. The `tickets` app owns events, sessions and ticket
types, and **publishing** an event projects it into ONE server-owned product (`kind: "ticket"`,
one variant per session × ticket type) that the ordinary product page, cart and checkout sell.
Ids below are `sb_api_call` operation ids; every write takes `dry_run: false` to act. Steps 1–9
were run end to end on a local platform on 2026-10-11, and the product page rendered with both
axes and the price.

| # | Call | Minimal body | What it answers | Undo |
| --- | --- | --- | --- | --- |
| 1 | `sb_store action:"app" app_key:"tickets"` | — | Turns the app on; no pages are scaffolded. Before this, every `/events`, `/tickets` and `/gate` route answers a bare **404 "not found"** | `delete:/api/sites/{siteId}/builtin-apps/{key}` — it unpublishes every event first; nothing is deleted |
| 2 | `put:/api/sites/{siteId}/settings` with `merge: true` | `{"settings":{"timezone":"Asia/Ho_Chi_Minh"}}` | The store's IANA zone. Publish refuses without it. This PUT **replaces the whole settings document**, so never send it without `merge` | Yes |
| 3 | `post:/api/sites/{siteId}/events` | `{"name":"…","venueName":"…","venueAddress":"…"}` | `201 {event}` in `draft`. Optional: `summary`, `holdMinutes` (10–1440, default 30), `checkinOpensMin`, `checkinClosesMin` | `delete:/api/sites/{siteId}/events/{id}` until anything is sold |
| 4 | `post:/api/sites/{siteId}/events/{id}/sessions` | `{"label":"Tối 20/12","startsAt":"2026-12-20T19:00:00+07:00","endsAt":"2026-12-20T22:00:00+07:00"}` | `201 {session}`. Both instants are required, `endsAt` after `startsAt`, at most 14 days apart | `delete:…/sessions/{sid}` while unsold; after a sale, `post:…/sessions/{sid}/cancel` with a REQUIRED `mode` (`void_refund` or `keep`) |
| 5 | `post:/api/sites/{siteId}/events/{id}/types` | `{"name":"GA","priceCents":20000000,"defaultCapacity":200}` | `201 {type}`. `priceCents` and `defaultCapacity` are required. `perOrderMax` defaults to 10, `active` to true. Optional `saleStartsAt`/`saleEndsAt` | `delete:…/types/{tid}` while unsold; after a sale, `put:…/types/{tid}` `{"active":false}` closes sales |
| 6 | `put:/api/sites/{siteId}/events/{id}/offerings/{sid}/{tid}` (optional) | `{"capacity":50}` | One cell's capacity. Applied as a delta on stock; below sold + held, it is refused | Yes |
| 7 | `get:/api/sites/{siteId}/events/{id}` | — | `{event, sessions, types, cells}`. Read it: `cells` should hold one row per session × active type | — |
| 8 | `post:/api/sites/{siteId}/events/{id}/publish` | — | `{event}` with `status:"published"` and a `productId`. Idempotent | `post:…/unpublish` puts the product back to draft, and sold tickets stay valid. **`post:…/cancel` is final**: only a draft can be published, so a cancelled event never sells again |
| 9 | `get:/api/sites/{siteId}/products/{id}` with that `productId` | — | The product's `slug`. Its page is `/products/{slug}` | — |

Steps 4 and 5 can come in either order: a session gets a cell for every active type, and a
type gets one for every scheduled session. A session or type added **after** publish is
projected into the product immediately.

**Money is in hundredths for every currency, VND included.** `200.000 ₫` is
`"priceCents": 20000000`. Sending `200000` sells the ticket for 2.000 ₫, and nothing refuses it.

**Getting the event onto a page.** The ticket product is a normal product. Every product list
and card shows it, and a published page of type `product` (`sb_page_create`; its seed carries
`product-variants`) sells it at `/products/{slug}`. The picker shows two axes, **`Suất`** (the
session label, or its start time in the store's zone) and **`Loại vé`** (the type name). Both
axis names are fixed Vietnamese strings, whatever the store's language. You can change images,
description, SEO, tags and slug with `put:/api/sites/{siteId}/products/{id}` and `merge: true`.
Any change to the name, status, variants, prices, options or axes is refused with **409
`ticket_product_managed`**, and so is a stock count or a delete; edit those on the event.
`summary` is rewritten as `venue · first date` every time the event is re-projected, so an
edit to it does not last.

**How a buyer checks out.** The buyer picks a session and a type, adds to cart, and goes to
`/checkout` (`sb_store action:"checkout"`). The server checks every ticket line at order
creation and refuses with **422** plus a `code`, which the form island words in the page's
language. The checks run in this order:

| Code | Meaning |
| --- | --- |
| `event_not_on_sale` | Event not published, session cancelled or already ended, or type inactive |
| `ticket_sale_not_open` / `ticket_sale_closed` | Outside `saleStartsAt`/`saleEndsAt` (`details.opensAt`) |
| `ticket_per_order_limit` | More than `perOrderMax` of one type (`details.max`) |
| `ticket_email_required` | No valid email. The order form needs a box mapped to `customer.email`. The generated checkout form has one, optional by default, and the page makes it required once a ticket is in the cart |
| `free_ticket_mixed_cart` | A 0 ₫ ticket in a cart with 0 ₫ non-ticket lines |
| `ticket_requires_prepay` | A cash-class payment method. Only `bank_transfer`, `card`, `vnpay`, `momo`, `payos`, `zalopay`, `stripe`, `paypal` and `sepay` count as prepaid, and anything else, COD included, is refused. A cart that is all free tickets needs no payment method |
| `ticket_signing_disabled` | The platform's signing secret is unset. Only the operator can fix this |

An unpaid ticket order holds its seats for `holdMinutes`, then is **cancelled automatically**.
Money that arrives after that issues no tickets; the order waits in
`get:/api/sites/{siteId}/tickets/late-payments` for a person to decide. When the order turns
`paid` (gateway webhook, or the merchant marking it paid: `put:/api/sites/{siteId}/orders/{id}`
with `body:{payment:"paid"}` and **`merge:true`** — the PUT replaces the whole order, so without
it the lines and customer are erased; with an API key, `patch:/api/v1/orders/{id}`
`{payment:"paid"}` touches only that field), one ticket is issued per unit and
the buyer receives an email with a QR code and a link to `/_wb/t/<token>`. A cart of free
tickets is paid at creation. Signed-in buyers see their tickets through the `my-tickets`
element on an account page; its rows appear on the published page only. Guests use
`/_wb/t/lookup`. Attendees are listed at `get:/api/sites/{siteId}/tickets/issued` with
**`query:{eventId}` — required in practice**: without it the list is always empty, though the
spec marks it optional. Measured 2026-10-11: marking a 2-unit order paid issued 2 tickets and
sent the order, payment and ticket emails.

**Management refusals** (`code` on the error): `invalid_event_request` (400, a field
out of range or an action on the wrong status), `timezone_required` (409, step 2 missing),
`event_incomplete` (409, `details.missing`: `sessions` | `types`), `event_has_sales`,
`session_has_tickets` (`details.count`), `ticket_type_has_tickets`, `ticket_type_name_taken`,
`capacity_below_sold` (`details.sold`, `details.held`), `session_has_admissions`, and
`event_changed` (a stale `expectedUpdatedAt`).

**Credentials.** The routes are site-scoped, so a session works. An API key works only with
`tickets.read`/`tickets.write` granted by name; scanning at the door is a separate
`gate.read`/`gate.write`. Editors and viewers have neither.

The `event` form template (`sb_store action:"form"`) is a `contact` form. It collects names and
sells nothing: no seats, no payment, no QR.

**Ranking (TTG gap #81).** A verb in the query names a method (`list`/`get` → GET, `create`/`add` →
POST, `update` → PUT/PATCH, `delete`/`remove` → DELETE), and the resource the path IS (its first
segment past `/api/sites/{siteId}` or `/api/v1`) outranks a route that merely ends in the same
word — so "list products" answers `GET …/products` before `…/product-categories/{id}/products`.

**Named string types (TTG gap #72).** A field typed by a Go string type whose package reasons about
its members (a bool predicate such as `StorefrontVisible`) prints its declared constants as a union
and the predicate in `note`: an article's `status` is `"draft" | "published" | "archived"` with
`StorefrontVisible() is true only for "published"`, and `bodyType` is `"richtext" | "page"` with
`BodyTypeRenders() is true only for "richtext"` — a `page` body is stored and never rendered. A type
with constants and no predicate (`site.Role`, `Permission`) stays a name: its constants are a subset.

## `sb_api_call`

Execute one operation found by `sb_api_find`.

| Arg | Type | Notes |
| --- | --- | --- |
| `id` | string? | Operation id from `sb_api_find`. Omit it to call by `method` + `path` |
| `method` | string? | With `path`, when `id` is absent: `GET`, `HEAD`, `POST`, `PUT`, `PATCH` or `DELETE` |
| `path` | string? | A bare platform path starting with `/`, e.g. `/api/sites/{siteId}/published`; `{siteId}` defaults to `SB_SITE` |
| `path_params` | object? | Every `{name}` in the path; missing one is refused, values are URL-encoded |
| `query` | object? | Query string; `undefined` values are dropped |
| `body` | any? | Request body |
| `dry_run` | boolean? | **Defaults to `true`** — sends nothing, returns a redacted preview |
| `pick` | string[]? | Fields to keep on each item of a list answer — bare or under its envelope key (`{ products: […], total }`) — or on the one object of a write answer (`{ product: {…} }`). A dotted path keeps part of a nested object or of every element of a nested list: `variants.id`, `product.id` |
| `max_items` | number? | Cap on a list answer's items, applied after the platform's own paging |
| `item_offset` | integer? | Skip this many items within the returned list (default 0); positive offsets require GET/HEAD |
| `if_match` | string \| number? | Sent as `If-Match: "<version>"`. Omitted on the shipping-config PATCH or a shipping-config version restore, it is read from `GET …/shipping-config` first |
| `site_id` | string? | Fills `{siteId}` like every other tool's `site_id` (falls back to `SB_SITE`); an explicit `path_params.siteId` wins |
| `merge` | boolean? | PUT only: deep-merge `body` over the record the PUT replaces (objects merge, arrays replace) |
| `file` | `{path, field?}`? | A local file. On a non-GET, sent as multipart under `field` (default `file`), with `body`'s scalar fields as form fields; on a GET, the answer's bytes are saved to `path` |

Credentials are chosen from the path, never from the argument: `/api/v1/…` uses `SB_TOKEN`,
everything else uses the session. A missing `SB_TOKEN` is reported by name rather than
letting the platform answer `401 api_key_required`, which reads like a permissions problem.

**A route the catalog does not carry is still callable.** The catalog is a closed list read
off one swagger document, and the platform serves routes it does not describe — 20 the
platform never annotated, one registered directly on the router (`/api/permissions`), and
anything newer than the last regen. `method` + `path`
reaches them under exactly the same rules: the credential follows the path prefix, `dry_run`
defaults to `true`, `{siteId}` defaults to `SB_SITE`, and `pick` / `max_items` /
`item_offset` apply. A `method` + `path` naming a route the catalog already holds is
answered as the catalogued operation instead, shape and undo included, and is not wrapped.
That fold-back is segment-wise, so a path carrying literal ids
(`/api/sites/abc123/menus/m1`) folds back as well as one spelling the parameters — the
literals become the values the catalogued route names. A route spelling more of itself
wins (`…/pages/locate-nodes` over `…/pages/{pageId}`), and two equally specific siblings
fold to nothing and stay raw rather than being guessed between.
What a raw call does NOT have is said once per process — as `directive` on a dry run, as
`note` on a send: no call sheet, no body shape, no body warnings and no `sb_undo`. The answer is wrapped as
`{ uncatalogued: true, data }` so it cannot be mistaken for a catalogued one. A path that
is not a bare platform path is refused, because the base URL is this install's `SB_API` and
a path carrying a host would send the credential elsewhere. A path carrying a query string
or a fragment is refused too — the query belongs in `query`, not in `path`. When
`sb_api_find` matches nothing, its answer lists the router-only route under
`outside_catalog`.

A failed call carries the platform's one error shape, `{ error, code }`, and — when the
platform sends them — `details` and `fields`. A `validation` error names the offending
field in its message, so a 400 says *which* field rather than that one exists.

**Shaping.** A product list is fifty objects of 2 KB for the ids and titles the agent wanted.
The platform's list answers (`{ <name>: [...], total }`, or a bare array) are shaped for the
reader: `pick` keeps the named fields on every item, `max_items` cuts the list, and a list
still over **60,000 characters** is cut to fit. Every cut is said — `truncated: { shown, of,
hint }` names how many came back, how many there were, and how to narrow the call (`pick`,
`max_items`, or the operation's own `limit`/`offset` query). A non-list answer is never cut:
there is no honest place to stop inside one object.

Cuts also report `offset` and, when more items can be read, `next_item_offset`. Pass the
latter as `item_offset` with the same GET and query to read the next slice, including on
endpoints without server pagination. This re-fetches the list, not a cached snapshot:
concurrent changes can shift rows. Prefer the API's own pagination when available; this
parameter cannot fetch records beyond the API's current page. Never repeat a mutation to
page its response; positive offsets on writes are refused. If one row alone exceeds the
budget, narrow `pick` first; no non-advancing continuation is returned.

A list-wide `pick` matching no fields keeps original fields and reports `shaping_note`,
while still applying pagination and the size cap rather than returning a list of `{}`.

Three quieter rules, each of which exists because the alternative loses data silently. An
answer with **no single list** — two arrays, say — is returned untouched with a
`shaping_note`, rather than shaped into something the platform never sent; a `pick` that
matches nothing does the same, because `{}` reads as "the platform answered nothing". If the
platform's own answer already carries a `truncated` field, this one lands under `_truncated`
instead of overwriting it. And when the non-list part of an answer alone exceeds the cap,
no additional size cut is made — dropping items would not help — and the note says why.

**A PUT replaces the whole record — `merge` keeps what you did not mention.** `PUT
/settings`, `/orders/{id}`, `/payment-gateways/{provider}`, `/discounts/{id}`,
`/customers/{id}`, `/articles/{id}` and `/loyalty` decode the body into a fresh record, so a
partial body ERASES: a gateway PUT without `enabled` switches the gateway off, and a settings PUT
without the other keys stores only what you sent. Every PUT with a body shape and a matching GET
reads the record first (that read is also what `sb_undo` restores). With `merge: true` the body is
deep-merged over it — objects key by key, arrays replaced whole — and sent in the shape the PUT
takes (`{settings: …}` for settings, the bare record elsewhere; the fields are the call sheet's).
The result carries `merge: {changed}`, the leaf paths that moved. Without `merge`, a PUT whose
body leaves out fields the record holds carries `replace_warning`, naming them — on the dry run
"would be erased; pass merge:true", on a send "were erased; sb_undo puts them back". A body key the
handler's Go struct has no field for is named under `unknown_keys` (dry run and send alike, any
method with a body shape): `encoding/json` drops it without a word, so `price` for `feeCents` on
a shipping method stored a fee of 0. Matched case-insensitively, as Go does. A dry-run PUT
therefore performs that one GET; it never writes and records nothing to undo. Its preview shows
YOUR body and `merge.changed`, never the merged record, because a merge folds in what the GET
answered and `redact()` hides only secret-looking key names. `null` in the body sets the field
to null, which clears it in Go's fresh struct, and it does not fall back to the stored value.
Server-owned fields (`id`, `siteId`, `createdAt`, `updatedAt`, `number`, the shape's read-only
list) are never reported as erased. A settings body that is exactly `{settings: {locale}}`
reports nothing either: the platform merges that one shape. `merge` refuses a key outside the
envelope the PUT takes (`{locale}` for `{settings: {locale}}`), because the merge would report a
change the server ignores.

**Shipping on the rules engine: `If-Match`.** `PATCH /api/sites/{siteId}/shipping-config`
and `POST …/shipping-config/versions/{id}/restore` refuse a write without
`If-Match: "<version>"` (428 `if_match_required`); a stale one is 409 `config_conflict`. With no
`if_match`, the send reads `GET …/shipping-config` and sends its `config.version` — the editor
does the same (`features/shipping/config.ts`) — and the answer says so as
`if_match: {sent, read_from}`; the new version is the answer's own `config.version`. A dry run
reads nothing and shows where the version will come from. When the rates were authored in the
rates editor (`GET …/shipping-config` → `config.source: "stored"`), every v1 writer
(`shipping-methods`, `shipping-zones` POST/PUT/DELETE) answers 409 `shipping_config_moved`; that
error names the shipping-config route as the fix. A site whose rates are still derived keeps its
v1 writes working.

The recipe: `GET …/shipping-config` (the methods, rules, zones and version) → `PATCH` it —
PRESENCE-AWARE, so an omitted key keeps its stored value; `methods[]` entries without an `id`
are created, a method's `rules` replace its set, `deleteMethods`/`deleteZones` remove, and
`confirm: {freeship, zoneInUse}` acknowledges those two refusals → `POST …/shipping-config/preview`
with `{ask: {provinceCode, wardCode, subtotalCents, weightGrams, qty, categoryIds, payment}, draft?}` to
price a test order (`payment` is `"cod"` or `"prepaid"`; an ask or order with none chosen counts as
COD, as does a form with no payment question; `draft` is a PATCH body applied in memory only) → `POST …/check` (`{draft?}`)
for coverage gaps, accidental free shipping and dead or duplicate rules. Undo is
`GET …/versions` → `POST …/versions/{id}/restore`, which lands as a NEW version.

**Method free-over threshold and COD surcharge.** A method in the `PATCH` body carries
`freeOverCents` (an order whose goods subtotal reaches it ships free; it applies AFTER the winning
rule is chosen, never on an unsupported/contact outcome, and `0` = off) and the COD surcharge
`codFeeCents` (fixed, ≥ 0) + `codFeeBps` (percent of the goods subtotal in basis points,
0–10000 = 100%; anything outside is 400) — charged on COD orders only, also on an order whose
shipping is free, and never on an unsupported/contact outcome.

**`free-ship-bar` threshold source.** `specials.thresholdSource` is `'shipping'` (the default for
NEW bars: the threshold is the lowest positive `freeOverCents` among the site's enabled methods,
read LIVE at view time from `GET /_wb/checkout/free-shipping`, so a shipping-settings change
needs no republish; the bar stays hidden until the answer is positive) or `'manual'` (uses
`thresholdCents`). A bar without the key is `'manual'`; nothing migrates existing bars.

**Multipart: `file`.** `POST /api/sites/{siteId}/products/import` takes an xlsx or csv under the
form field `file` and cannot read JSON. Filling a catalogue: `GET …/products/import-template` with
`file: {path}` saves the workbook (sample rows and a column guide; columns are matched by header
name, a `Slug` or `Name` column is required, consecutive rows sharing a slug are one product's
variants) → fill it → `POST …/products/import` with `file: {path}`. It upserts by slug, then by
SKU, and answers `{result: {created, updated, errors: [{row, message}], stockRecounted,
costIgnored}}` with HTTP 200 even when rows failed — read `errors`, which names each worksheet
row as Excel numbers it. **A file not shaped like the template:** scalar `body` keys go out as
form fields beside `file` — `mapping` (a JSON STRING `{"<file header>": "<template column>" |
"option:<axis>"}`), `dryRun: true` (the SERVER writes nothing and answers `{result: {headers,
sample, groups, wouldCreate, wouldUpdate, preview, ignored, errors, missing}}` — `missing` names
required columns the mapping still lacks), `offset` + `limit` (a window of product groups,
`limit` 1–100, so a big file goes in chunks a re-run can repeat) and `currency` (ISO code; with
a mapping it decides whether `2.500` is thousands). With `mapping`, `offset` or `limit` the answer
also carries `groups`, `rows: [{row, id, action, error}]` and `ignored` headers, and a product
with no slug gets one from its name so a repeated chunk updates instead of duplicating. The
tool's own dry run (`dry_run`, not `dryRun`) sends nothing and reports the file's size. A download never
replaces an existing file: name a new path. `file` opens only for a catalogue spreadsheet:
an upload must be `.xlsx`, `.xls` or `.csv` and a download `.xlsx`, `.csv` or `.pdf`, judged on
the REAL file with symlinks resolved. Both must sit under the working directory or the OS temp
directory (never the working directory when it is your home directory), and never in a dot-file
or dot-folder. An agent can be talked into naming any path, so `.claude/`, `.mcp.json` and
`~/Downloads/passwords.csv` stay out of reach. `sb_media_upload`'s `path` takes media types only,
judged on the real file, never on `name`. A `.pdf` comes only from those two directories. When the
platform cannot fetch a `url` itself, this machine fetches it, so only public http(s) addresses
are allowed: no loopback, private ranges, link-local or cloud metadata. Every address the host
resolves to is checked, and a redirect is followed hop by hop with each hop checked again. `if_match` takes a version (`7` or `"7"`), and
anything else is refused before sending.

---

# Page tools

Nine more tools that design the page itself. `sb_page_open` must come first — the rest act
on the one open document.

A `pick` naming a field no returned record carries is said: `shaping_note: "not on these records:
categoryIds"` (TTG gap #81), instead of records that quietly lack it.

## `sb_page_open`

| Arg | Type | Notes |
| --- | --- | --- |
| `site_id` | string? | Defaults to `SB_SITE` |
| `page_id` | string? | One of `page_id` / `form_id` |
| `form_id` | string? | Open a form's field document instead |

**Calls on the open document run in arrival order.** A client that batches `sb_page_open` with
`sb_outline` / `sb_node_read` / `sb_set` gets the reads answered from the page it just opened,
not the one open before — every tool that can reach the open document waits its turn, from the
moment its request arrives. The catalog (`sb_catalog_search`, `sb_traits_for`, `sb_templates`),
`sb_page_list`, the media library and the tools that never touch a page stay parallel.
A call the client cancels (or times out) while it waits its turn never runs — otherwise a
retried `sb_add` would store its section twice.

Every tool that takes a `site_id` treats it as optional and falls back to
`SB_SITE` — a key belongs to one site, so the install already knows it. An explicit
argument always wins.

Loads the page's **draft** document and returns its outline. What comes back is *composed*:
global sections, site overlays and app blocks have been merged onto ROOT. Findings ride
along in the same shape `sb_review` returns them — see below.

**`form_id` opens a FORM's field document** (`GET/PUT /api/sites/{siteId}/forms/{id}/document`)
in the same session, so `sb_outline`, `sb_add`, `sb_set`, `sb_remove`, `sb_review` and
`sb_undo` edit its fields, defaults and dependent-field rules. Rules are `specials.formRules`
on the form root: a JSON array of `{ id, name?, join: and|or, conditions: [{ field, op, value }],
targets: [{ field, action }] }`, `op` one of is, isNot, filled, empty, contains, notContains,
`action` one of hidden, shown, optional, required — the vocabulary is generated from the
platform. `field` is the field's `specials.name` (its node id only when it has no name).
`sb_set` warns (`form_rule`) on invalid JSON, an unknown join/op/action, a field the form does
not have, and a rule that targets its own condition field — the platform drops such a rule
silently, one rule at a time. A form document has no live room, preview or `sb_look`; edits
save to the form, and the page that places it shows them once republished.

On a form document, `sb_add` with no `index` puts a new field above the send button or step bar,
as the editor does. On a form split into steps the platform reads only the `form-segment`s, so a
field added (or moved) onto the form root beside them is refused, naming the segment to use. A save that would leave two answering fields with the same `specials.name`
(trimmed, case-sensitive; empty means the node id) or the same `mapTo` is refused before it
reaches the platform, which would refuse it with 409 anyway; a dry run reports `would_refuse`.
`sb_add`/`sb_set` warn (`form_field`) about a choice field with no options, a time slot whose
hours make no slot, a third date field on a booking-type form, a phone field on a
register-type form not named `phone` (the sign-up stores the phone only from the control
named exactly `phone` — the palette's contact-phone row; a `tel` box whose name or label reads
as a re-entry — `confirm…`, `xac_nhan…`, "Nhập lại…" — is not taken for the phone when another
phone-like field exists; the ONLY phone-like box is the phone, whatever it is called), and a new field with no
`specials.name`; `sb_review` reports the first four as `form_options_empty`,
`form_timeslot_dead`, `form_booking_dates` and `form_register_phone`.

**SATELLITES ARE ON THE MAP.** Eight element types own nodes that hang off `config[<key>]`
instead of `data.nodes` — a variant option's box, the quantity stepper's buttons, a
repeater's empty state — and they carry the element's entire look. They are listed under
their owner with `satellite: "<the config key>"`, before its real children, and are NOT
counted in `children`: that number still means `data.nodes.length`, which is what every
index-taking call is written against. Style them with `sb_set` like any other node; they
take `state` too, so hover and the selected option are yours.

**`blank_page_repair`** comes back when the stored document names its root under `rootId`
(what an app block and a section template call the same idea) instead of `root_node_id`. The
page renderer finds no root, walks nothing and publishes a page that answers 200 with an
empty `<body>` — found on a live storefront's order-complete page, where the shopper who had
just paid saw a blank screen. The document is adopted rather than refused, so the next save
writes the canonical key and the page comes back.

**`compose_warnings`** comes back when the platform reports something it could not
compose. `globalMissing` is the destructive one: the server could not find the
master and DELETED the reference from the tree you were just handed, so the page
opens with the section already gone and saving makes that permanent. The others
(`globalStale`, `overlayStale`, `appBlockMissing`, `appBlockEdited`, `formMissing`)
say what was refused or reduced. The response has always carried these; nothing
read them until now.

## `sb_outline`

`depth` (1–10, default 1). One line per node: `id`, `type`, `name`, `children`, plus `band`
(`header`/`middle`/`footer`), `global: true` for a shared master, `overlay: true` for a
site overlay, and `app: true` for the root of a composed app block — nothing under it is
editable. **Never the raw document** — a real page is hundreds of KB.

A shared header/footer or an overlay is **one line** (no `kids`, marked `collapsed: true`) unless
`chrome: true` — they are the same on every page and were ~70% of a routine outline. A `custom`
global is middle-band content and stays expanded. An `accordion-content` /
`tab-content` row shows its `label`, so four FAQ rows are not four identical lines. A mega
`menu-panel` shows `menu_item` (the id of the row whose dropdown it is) and that row's `label`.

## `sb_node_read`

`id`. One node in full. Attaches a `warning` when the node is a shared global. While
`config.backgroundSceneSource` is empty (no scene) the 13 seeded `backgroundScene*` keys are
left out of the answer — they are inert, and were ~40% of a section's read. The node itself is
untouched.

**Many nodes at once.** The move after a look is "raise this heading, widen that card,
recolour the button" — pass them as `edits` and it is one batch of patches, one save and
one live frame instead of one of each per node. Every edit is checked before any patch is
emitted, so a bad id in the fourth edit refuses the whole batch. The result is then
`{ set: [{ id, keys, unset?, absent? }], rev, warnings? }` with `warnings` keyed by node id.
`unset` lists the keys that were really there and are now removed; `absent` the ones named
that the slot did not hold (usually the wrong slot — a breakpoint versus base). A single-node
call carries the same two fields beside `set`.

## `sb_catalog_search`

| Arg | Type | Notes |
| --- | --- | --- |
| `query` | string | What the element should do |
| `limit` | number? | Default 8, max 60 |
| `detail` | boolean? | Add `useWhen`, `avoidWhen`, `contentTips` to every match |

Searches the platform's own AI hints across all 126 elements. Each match is
`{ type, label, category, description }`, plus `isContainer: true` / `isRootOnly: true`
only when true — four fields to **choose** by. The hints themselves, written by the platform
team for exactly this purpose, come with `sb_traits_for` for the element chosen, or on every
match with `detail: true`; ten matches' worth of hints was 7 KB for a choice made from the
description.

Omitting `query` browses every type, grouped as the editor's palette groups them — the only
way to meet an element you would not have thought to search for.

Results are ranked in tiers: exact type, then exact label (ignoring case and diacritics), then
a type that starts with the query, then whole words in the type, the label,
`semantics`/`useWhen`, the description, and last the element's own config/specials keys and
the values their vocabularies allow — so `pagination`, `load_more` and `sort` find the element
that does them. A bare substring is the weakest signal. Vietnamese queries also match each element's
Vietnamese default copy (`đ` folds to `d`), and a query naming a form template ("booking",
"đặt lịch", "ngày nhận phòng") returns `{ template, form_type, title, use }` beside the
elements, where `use` is the `sb_store` call that seeds it.

A query starting `icon:` searches the 3,227 RemixIcon names instead and answers
`{ icons: [...] }` (`limit` defaults to 30): `icon:cart` → `ShoppingCartFill`, … Matching is on
the name's stem, case- and separator-blind, exact first, then prefix, then substring.
`sb_traits_for` lists the keys that hold one as `icon_keys` (`button` → `specials.icon`).

## `sb_traits_for`

`type`, `control?`. Without `control`: the element's AI hints, its inspector as tab → group
→ control names, every control with a declared write target in full, its seeded defaults
and its containment rules — the shape is under [Designing like a person](#sb_traits_for--the-inspector-not-a-summary).
With `control`: that one control in full.

Also returns, each only when non-empty: `base_only` (this element's config keys the renderer
reads from base only; `sb_set` routes them there whatever breakpoint you name),
`preconditions` (settings that do nothing unless a neighbouring key holds a given value, with
what renders otherwise), `events` (click/form actions per trigger) and `binding_events` (the
list that replaces it once the node carries a purchase binding), and `bindable` (exactly the
specials `sb_bind` accepts, including generated binding fields such as `boundProductId`). A declared control that writes a base-only key is marked
`responsive: false`.

Said **once per process**: the element's hints (also spent by `sb_catalog_search` with
`detail: true`), `animation` / `animation_values`, `undeclared_note` and `style_is_open_css`
read `"said earlier in this session"` on later calls — list-dataset went from ~15.8 KB to
~8 KB on a second read.

With `control`, a control the platform does not declare but which is NAMED AFTER a config key
the element seeds or has a vocabulary for answers that key: `media-dataset` `layout` →
`writes: [{ target: "config", writeKey: "layout" }]`, its `values`, `fallback`, and
`responsive: false`. It used to answer `writes: null`.

**Narrowed to one control, the answer keeps what the full one knows (TTG gap #73).** A control's
allowed `values` ride with it (`control:"articleSourceType"` → `category | page_category | slot`).
An UNDECLARED control is not assumed to be CSS: `likely_keys` lists the element's own seeded keys
sharing its words — `popup_trigger` → `config.triggerType`, `config.triggerDelay`,
`config.triggerFreq`. Two such answers worth knowing outright:

- **A pop-up's trigger** is `config.triggerType` — `delay` (after `triggerDelay` seconds), `scroll`,
  or `guest` — and `config.triggerFreq` `once` | `always`. An empty `triggerType` never opens it.
- **A section's background picture** is open CSS on the section: `style.backgroundImage`
  (`url(…)`, a gradient, or both comma-separated — a gradient first is the overlay that keeps
  type readable), with `backgroundSize: "cover"` and `backgroundPosition`. A picture ground makes
  `sb_template_use` read nothing off that band and `sb_review` judge no contrast on it; `sb_look`
  says text over it is not contrast-checked.

## `sb_add`

| Arg | Type | Notes |
| --- | --- | --- |
| `parent_id` | string | |
| `spec` | object | `{ type, name?, style?, config?, specials?, responsive?, children? }` — **nested**; `responsive` is `{ desktop|laptop|tablet|mobile: { style?, config? } }` (a base-only config key is moved to base, as `sb_set` does). Any other key is refused — a click is `sb_event`, data `sb_bind`, a hover `sb_set` with `state` |
| `index` | number? | Defaults to append — except onto ROOT of a page wearing a shared footer, where it defaults to the end of the MIDDLE band (appended after the footer, the band-order check refused the save) |
| `menu_item_id` | string? | Mega menu only: with a `menu` parent and `spec.type: "menu-panel"`, the `specials.menuItems` row id whose dropdown the panel becomes. Refused for any other parent/child pair |
| `dry_run` | boolean? | Defaults to true |
| `force` | boolean? | Override a soft guard; the message is returned as `forced[]` instead of thrown. Hard guards ignore it — see "What every write checks" |

**A menu row becomes a MEGA PANEL** the way the editor's "Edit dropdown" does it:
`sb_add { parent_id: <menu>, menu_item_id: <row id>, spec: { type: "menu-panel", children? } }`
appends the panel to the menu's children and writes that row's `panelId` (rows match by `id` at
any depth) in the same save. The row's own links stay in the snapshot. A menu is otherwise no
container, so a `menu-panel` without `menu_item_id` — or nested in a spec under a new menu — is
refused naming the argument; an unknown row id is refused listing the real ones; a row whose
`panelId` already names a live panel is refused (add into that panel, or `sb_remove` it first). A
`panelId` naming nothing reads as no panel, as both renderers read it. `sb_remove` on the panel
clears the row's `panelId` in the same save, and `sb_store action:"menu"` keeps every row's
`panelId` across a re-bind. `sb_move` of the panel is refused (its row would point at a node the
menu no longer holds — `sb_remove` it instead), and so is a same-page `sb_duplicate` (the copy would
be named by no row — give another row its own panel). Added correctly, it carries no `inert` note.

Pass `children` to build a whole section in one call. Refuses a root-only element inside a
section, a child a parent's whitelist excludes, and any add into a non-container.

**The answer maps ids to types.** `added: { "<id>": "<type>", … }` holds the spec's nodes (and
any seeded content children) in build order; `satellites: { "<id>": "<type>" }` holds what hangs
off an owner's config — an empty state and the heading/text inside it, an accordion's item skin —
so a satellite's id is never mistaken for one of your children. It used to be one flat id list.

**Seeded copy speaks the site's language.** An empty state minted here ("No products yet",
"This item is unavailable", …) is rewritten through the same `SEED_COPY_VI` table
`sb_page_create` uses when the site's `settings.locale` is `vi` — or unread, the same default.
The settings are read only when the add minted such copy.

**A `media-dataset` inside a card is one picture.** Added childless under a `dataset-block`
(a list's card) or a `cart-item` with no `config.layout` of its own, it is seeded
`layout: "single"` — what the editor's card and cart-line presets do. The default `bottom`
draws the feature plus a thumbnail strip under every card.

`inert` names an element that renders while wired to nothing; a placement hint
(`accordion-content`, `menu-drawer`, a satellite) is silent when its parent — `parent_id` for the
spec root, the enclosing spec node for a child — is the host it renders under. `base_only`
(here and on `sb_set`) explains once and lists every config key it moved to base.

**A SATELLITE is added the same way.** When `spec.type` is a satellite the parent declares —
`icon` → `cart-count` (the basket badge), `tab` → `tab-item`, … — it is attached as the editor's
`addDetachedNode` does: `data.parent` is the host, it is NOT in the host's children, and the
host's base `config[<key>]` points at it (`cartCountId` for the badge). `index` is ignored; a
host that already has a live one refuses. `sb_remove` on a satellite clears that key too.
A satellite the editor births as a subtree (a list's `list-empty`: glyph, headline, body) arrives
with that seed unless you pass children — top-level or NESTED in a spec, where it takes the place
of the one the owner would have minted.


A created element arrives with the BINDINGS its type needs: a `text-dataset` already reads
`product.title`, a `pricing-dataset` its six price keys, a `list-dataset` its repeater target.
The editor derives them at drop time and nothing in the element's defaults carried them, so
every dataset element this server minted used to save, publish and render its placeholder
forever. A record tile's binding comes from its `recordField` — see "Record lists" below.

**The kinds are the factory's own, and an unknown one REFUSES.** Every `case '<kind>':` in the
platform's `datasetBindings.ts` (plus `BINDING_KIND`) is enumerated at codegen, so `tags`,
`rating`, `rating_count` and the course kinds (`level`, `lessons`, `students`, `duration`,
`instructorTitle`, `instructorBio`) each bind their own field. A hand list once missed `tags`, and
`{datasetSource:"product", kind:"tags"}` fell back to the first product row — `product.title` —
so a spec-tags line showed the product name. On an element whose rows differ by kind
(`text-dataset`, `pricing-dataset`) a kind the catalog does not know is now refused with the
list of known ones; an element with no kind axis still falls back by source. `summary` on a
product `text-dataset` binds `product.summary` — the one-line short description, plain text,
the line a product CARD wants (web_builder 69a6becbb; before it the kind fell through to the
title). `description` stays the rich-text body.

**A price display is a `prices` parent over two leaves**, the shape the editor's picker drops and
the product page seed uses: a bare `pricing-dataset` arrives holding a `kind:"price"` and a
`kind:"compare_price"` leaf, each with its own typography — so the struck compare price is styled
on its own leaf. The element's meta says `isContainer:false` (an author cannot DROP into it), and
`sb_add` / `sb_move` make exactly one exception: a `price` / `compare_price` leaf under a `prices`
parent. A node added at another kind arrives bare.

**A FILTER arrives with the ROWS it renders.** The Go renderer reads only
`specials.filterValues`; the editor's filter dialog writes those rows on save from
`GET /api/sites/{siteId}/filter-facets`, so a `filter-checkbox` / `filter-radio` / `filter-tag` /
`filter-color` / `select` added here used to render nothing. When one is added with
`filterValueMode` `all` (the default) and no `filterValues`, they are materialized the way the
dialog does: `category` in tree order with `depth` and `slug`, `brand`, `tag`, and `attribute`
(needs `specials.filterAxis` = the option axis name); `availability` is the fixed pair
`in_stock` / `out_of_stock` labelled in the site's language (vi "Còn hàng"/"Hết hàng", en "In
stock"/"Out of stock"); `price` derives a row per `specials.filterRanges` entry
(`[{ fromCents, toCents|null }]`, minor units) with the value `<fromCents>-<toCents>` (open end
`<fromCents>-`, the grammar the storefront filters on) and a label in the site's currency.
`filterExcluded` rows are written disabled, `filterColors` painted on. The answer lists
`filters: [{ id, source, rows }]`, or `{ id, source, note }` when nothing could be derived — a
price filter without ranges, an attribute filter without an axis, a failed facets read (which
never fails the add). `sort` and the blog/course sources are not derived. `sb_set` re-derives
the rows when `filterSource`, `filterAxis` or `filterRanges` changes (unless the same call
writes `filterValues`); its dry run reports the counts, not the rows.

## `sb_set`

| Arg | Type | Notes |
| --- | --- | --- |
| `id` | string | |
| `namespace` | `style` \| `config` \| `specials` | |
| `keys` | object | Optional when `unset` carries the work |
| `unset` | string[]? | Keys to REMOVE from the same slot — the only way to undo a write. `null` is not the same: it is a stored value, so the override still counts as present |
| `breakpoint` | `desktop` \| `laptop` \| `tablet` \| `mobile` | Defaults to `desktop` |
| `base` | boolean? | Write at base instead of per breakpoint |
| `edits` | array? | Many nodes in one call: `[{ id, namespace, keys?, breakpoint?, base?, state?, unset? }]` (`keys` optional when `unset` is given); the single-node fields above are then ignored |
| `dry_run` | boolean? | Defaults to true |
| `force` | boolean? | Override a soft guard; the message is returned as `forced[]` instead of thrown. Hard guards ignore it — see "What every write checks" |

**Base and breakpoints.** `sb_set` writes per breakpoint by default, because a design should respond. Base is legitimate too — the cascade resolves a key *current slot → wider → base → narrower*, so base is the fallback layer, and it is where every element's own defaults are seeded. Use base for a value that genuinely should not vary.

`specials` is always base: content is not a quantity.

A dry run returns the `patches` and, the first time in a process, a `note` restating the
base-and-breakpoint rule above. A real write returns the keys set and the new `rev`, with
`shared` the first time in a process it edits nodes inside a given shared global section or
site overlay — one sentence per master, naming it and how many of its nodes the call edited.


**A dataset element follows its data.** Writing `config.kind` or `config.datasetSource` also
re-derives that element's bindings, because the bindings ARE a function of those two keys.
Leaving them alone made a text-dataset switched from a product title to a collection title
keep reading `product.title`, which off a product page resolves to nothing: it rendered empty
and said nothing. A pair the generated table does not know leaves the bindings untouched
rather than clearing them — a wrong binding is bad, and no binding is worse.

**`globalId`, `appBlockId` and `appBlockHash` are refused.** They are the stamps the SERVER
writes when it composes a shared subtree onto a page; a document REFERENCES one with
`globalRef` / `appBlockRef`. Author the composed stamp and the next save decomposes your node
over the master, emptying it for every page that carries it. That is not hypothetical: it
took four pages blank in one run. Both `sb_add` and `sb_set` refuse it and name the right key.

- **A theme variable is not a detachment (TTG gap #78).** `color: "var(--wb-color-primary)"` follows
  every palette change, so the preset-detach note fires only for a literal.
- **`config.animation: {active:false}` is complete (TTG gap #70)** — how an animation is switched
  off at one breakpoint. No "active:true is missing" warning.
- **A pop-up is not site-wide (TTG gap #74).** The shared-master note says a cart drawer edit lands on
  every page; a pop-up edit lands on the pages the pop-up is attached to
  (`GET /api/sites/{siteId}/overlays/{id}/pages`, or all of them when `allPages`).

## Global Styles: looks, parts and saved components

A **look** is a style preset in the site theme. `sb_theme create_presets` adds one, `presets`
patches its own declarations, `preset_parts` patches its parts in place (keys you do not
name are kept), and `preset_ops` deletes, renames, drafts, moves, duplicates and saves a node's
look as a new one (below). The `seededStarters` ledger is never edited by this server; it is sent back as read.

**Every family is in every theme you read.** The platform adds each missing STARTER look to the
theme on read (web_builder 2cfb280a9, `sitetheme` read-time composition) and records it in
`seededStarters` — on the API, on publish and here — without writing anything. So a site the
editor has not opened since a family shipped still lists that family's starters, a starter its
author deleted stays deleted, and this server never seeds one itself. A write sends the read
document back whole, composed starters included, which is what the editor's next save stores
anyway.

```json
{ "create_presets": [{ "id": "tab-pill", "name": "Pill", "kind": "tab",
    "parts": { "button": { "base": { "borderRadius": "999px" },
                           "states": { "active": { "backgroundColor": "#171717" } } } },
    "seed": { "config": { "tabPosition": "left" } } }], "dry_run": false }
```

**Kinds** are `PRESET_KINDS`. These part kinds carry `parts`:

| kind | parts (states) | denied key families |
| --- | --- | --- |
| tab | button (hover, active) | — |
| accordion | header (hover, active), body | body: `display` |
| menu | item (hover, active), sub | sub: `display`, `position`, `top/right/bottom/left`, `inset`, `z-index` |
| list | item (hover), icon | — |
| content-list | item (hover), arrow (hover), dot (active) | — |
| countdown | box, digit, label | — |
| carousel | arrow (hover), dot (active) | arrow: `background`, `color`, `--*`; dot: `background`, `--*` |
| form | submit (hover), next (hover), back (hover) | all: `display` |
| filter | option (hover, active), box (hover, active), track, range, handle | option: `color`, `border`, `--*`; box: `background`, `border`, `outline`, `--*`; track: `height`, `background`, `--*`; range: `background`; handle: `width`, `height`, `border`, `background` |
| price | compare, percent | compare: `color`, `display`, `--*`; percent: `display` |
| variants | option (hover, active), label | option: `opacity`, `display`, `cursor` |
| quantity | button (hover) | button: `--*` |

A family denies itself and every longhand (`border` denies `borderTopColor`). The platform
SAVES an unknown part, a missing state or a denied key and paints nothing, so `sb_theme`
refuses all three before writing. A part kind created without `parts` is fine: the editor fills
each part from its skin seed when the site is opened. **Seed:** only `tab` takes one,
`config.tabPosition` (`top`, `bottom`, `left`, `right`). It is copied onto a tab once, when
dropped.

**The families**, with the names Global Styles shows (vi / en). The first `sb_theme` read in a
session lists every family as data (`families`: its elements, the style keys its controls
write, its parts and its seed key).

| kind | Global Styles | worn by | what the look holds |
| --- | --- | --- | --- |
| badge | Huy hiệu / Badges | `sale-badge`, `cart-count` | text, background, corners, border, shadow, margin |
| card | Thẻ / Cards | `dataset-block` (the Product card) | background, corners, border, shadow, padding, margin |
| overlay | Khung nổi / Overlays | `popup`, `cart-drawer`, `dropdown-panel`, `menu-drawer` (the hamburger menu's drawer) | background, corners, border, shadow, padding, margin |
| price | Giá / Prices | `pricing-dataset`, `flash-sale-price` | text, box; parts `compare` (Giá gốc / Compare-at price), `percent` (Phần trăm giảm / Discount %, flash sale only) |
| variants | Biến thể / Variant pickers | `product-variants` | box; parts `option` (the buttons / swatches, hover + active) and `label` |
| quantity | Số lượng / Quantity selectors | `quantity-dataset` | box; part `button` (the +/− steppers, hover) |
| rating | Sao đánh giá / Star ratings | `rating-stars` | Màu sao / Star colour, Màu nền / Empty star; corners, border, shadow, padding, margin |
| progress | Thanh tiến trình / Progress bars | `free-ship-bar`, `flash-sale-progress` | Màu nền / Track color, Màu lấp đầy / Fill color (both bars), Bo góc thanh / Bar corner (free-shipping bar only); background, corners, border, shadow, padding, margin, font |
| player | Trình phát video / Video players | `video`, `youtube`, `vimeo` | corners, border, shadow, margin |

Đếm ngược / Countdowns also offer Màu ô / Box color, Bo góc ô / Box corner and Màu số / Digit
color, and Bộ lọc / Filters offer Màu chọn / Selected (the accent of all five filter shapes). The
`filter-accent` starter paints with the palette's primary, not a scheme role, so the white tick
stays visible in a Dark section.

They are OPT-IN: a node follows one of these looks only once one is picked, so every existing
node keeps its look. **Size is not a look**: no family holds width, height or min/max; they
stay on the node. A look picked on an element that is not its family's seed owner (the cart
count, the cart drawer, a dropdown panel, the flash-sale price) paints the look's values, not
that element's own. The compare-at COLOUR stays each price's `config.compareColor`.

**Config looks.** A star colour, a bar's track / fill / corner, a countdown's boxes and a
filter's accent are the node's CONFIG. The look holds the host variable the renderer reads when
that config key is absent (`CONFIG_LOOK_VARS` in the catalog: `starColor` →
`--wb-star-color`, `barRadius` → `--wb-fsb-radius` in px…). Wearing it takes the node's
seed-equal config value off, leaving puts the seed back, and an author's own value stays and
wins. One progress look dresses both bars, so a colour is written in both spellings
(`--wb-fsb-track` and `--fsp-track`); `from_node` on either bar does the same.

**Limits.** A menu look reaches 4 submenu levels. A filter's box size, radius and border and a
countdown's gap and digit size stay node config (size is not a look). `filter` is one kind for five shapes. Box parts do nothing on a tag or
slider filter, option parts do nothing on a slider, and track/range/handle apply to a slider
only. Carousel arrow and dot colours are host variables, so a bare carousel nested in a styled
one inherits them.

**Wearing a look** is `sb_set` `specials.stylePreset`. `sb_set` applies the look the same way
the editor does, in the same save. These values would hide it, so they are cleared:

- a form's skin values equal to the fallback (base and every breakpoint), when the form wore
  no look before;
- a form's own button values equal to the button seed (same document only);
- a tab, accordion or menu skin's seed-equal values for the keys the part offers;
- a menu's own `gap` (seeded 16px, 8px on mobile), on each layer where the preset itself
  holds a `gap`. A layer the preset says nothing about keeps the node's gap, so a menu preset
  created without a gap leaves the menu's 16px and 8px in place;
- the same for every key a badge, card, overlay, price, variants or quantity element seeds on
  itself (a badge's pill, a card's padding, a pop-up's corners, a stepper's border): the node's
  seed-equal value leaves on each layer where the look holds that key, under ANY spelling of it
  (`borderRadius` or the four corner longhands, `border` or its parts);
- a star rating's, a progress bar's, a countdown's or a filter's seed-equal config colour (and
  corner) on each layer where the look holds its variable. When a narrower layer keeps the
  author's own value, the base becomes a `null` pin (never `""`);
- a variant picker's option and label skins and a quantity stepper's button skin, like a tab's;
- on the price the picker drops (a `prices` container holding a price and a compare-at leaf,
  in the price tiles and the Product card), the text the picker wrote on the leaves and the
  container's `0px` — only for the keys the worn look holds. A look worn on the container
  also takes that text off its two leaves (they inherit it); a leaf leaving its own look
  under a container that wears one keeps its text off. A price outside that shape (one made
  bare, on a grid, in a cart line) has nothing taken off. A look edited later through
  `sb_theme` reaches the open page's prices (below);
- values the retired Form look and Menu look cards wrote: a form's skin values, its choice,
  time-slot and payment controls, its buttons' style and hover, and a menu link skin's rest,
  hover and active values, and a menu's base `gap` while its link skin still wears that same
  look. Only the base layer is read this way. A value you set by hand to exactly a retired
  look's value is cleared too.

The seed and retired-look values are cleared **only when the site's stored theme (GET theme)
holds the preset**. A preset the server does not hold yet is worn in name only: nothing paints
and `preset_apply` says so. Create the preset first, then set it again. `preset_apply` also
lists the skin keys that keep an author value and still outrank the part.

**Leaving a look** is `sb_set` with `unset:["stylePreset"]` (or `stylePreset:""`). The same
save puts the seeds back, so the node is not left undressed:

- each button of the form gets every seed value its base layer lacks;
- a tab, accordion or menu skin gets its seed back in each layer that lacks it (base, a
  breakpoint, hover, active), when the look it leaves had that part;
- a menu gets its seed `gap` back on each layer where the look it leaves held one, and so does
  every seeded key of the newer families, config colours included (a picker-made price gets
  its leaf text back). The Product card the picker drops gets its `0px` back, on desktop only.
  A card outside that shape gets the seed padding (24/20/16px): a hand-built card with no price,
  or a Product card whose empty state, gallery, column or price was removed.

Only missing values are written: every seed key a button lacks on its base layer, an empty
`""` pin included, and each skin or gap layer that holds nothing. A retired look's value does
not come back, and neither does a fallback-equal form skin value that was cleared when the form first wore a
look. The seeds also go back when a node is set to a preset the stored theme does not hold,
because the published page shows no look there. `preset_apply.restored` counts these writes
and `cleared` counts the removals. A dry run lists every one of them in `patches`.

When the theme cannot be read, leaving a look still puts the button seeds back, but a skin's
seeds are not put back unless the look is a starter, and `preset_apply` says so. A preset the
stored theme holds under another family (a `tab` look on a form) is refused and nothing is
written.

**A menu look carries the gap.** `sb_theme create_presets` gives a new `menu` preset both gap
layers (`base.gap` 16px and `responsive.mobile.gap` 8px) when the call leaves them out, as the
editor's Add does. Clearing either one through `presets` (`gap:""`) writes that seed back
instead of an empty value. Any other key set to `""` in `presets` or `preset_parts` leaves the look,
as in Global Styles.

**An edit reaches the open page.** A `presets` / `preset_parts` patch or a `preset_ops` delete
re-runs the hand-over on every node of the OPEN page that wears the look. The writes land in the
same call, after the theme saves; a dry run lists them. Only keys whose held status changed are
written. A key the look gains takes seed-equal values off. A key it loses, or a deleted look,
puts the seed back. An author value typed equal to the seed is not stripped again by an edit of
another key, and part skins are not touched. `handed_over` names the changed nodes per look.
A wearer inside an app block is skipped and listed under `not_handed_over`, because a block's
interior follows its app; the theme edit still lands. If the page save fails after the theme
saved, the error names the wearers that were not handed over: wear the look again on each with
`sb_set stylePreset`, which hands everything over again. For a deleted look the error names the
seed values instead: pick another look of the family, or write those values back with `sb_set`.
Wearers on other pages take the change when the look is picked again there, or edited with that
page open.

**A published page ships only the looks it wears.** The storefront compiles the preset rules for
the `wb-sp-…` classes in the served HTML plus every `stylePreset` the page document names. It
falls back to the full sheet when code it cannot read runs (a code component, a `<script src>`,
custom code naming `wb-sp-`). So a `wb-sp-…` class your own script adds at runtime gets its
rule only when one of those holds.

**Form look inheritance.** A form PLACEMENT on a page (a `form` node with `formId`) normally
carries **no** `stylePreset`. It follows the look set on the form document's root, and
`"none"` or an unset value on a placement means "follow the form". A preset set on a placement
cannot clear seed values inside the form document.

**`preset_ops`** — an array run IN ORDER (a later op sees an earlier one's result), dry run by
default like every write here, all refused together if any one is wrong:

| op | takes | does |
| --- | --- | --- |
| `delete` | `id` | Removes the look. Names the open page's nodes wearing it; their handed-over seeds go back in the same call (`handed_over`). A wearer on another page keeps the id and paints its own values (`sb_set stylePreset ""` there puts its seeds back). Says so when the look is an element's default. |
| `rename` | `id`, `name` | |
| `draft` | `id`, `draft` (true/false) | A draft is hidden from pickers and still paints where worn. |
| `move` | `id`, ONE of `before` / `after` (another look's id) | The order pickers list looks in. |
| `duplicate` | `id`, `new_id`, `name` | A deep copy (base, responsive, hover, parts, seed), placed after the original. |
| `from_node` | `node_id` (on the OPEN page), `id`, `name` | Saves that node's look as a new look of its family, as the editor's "Save as style" does: its own style keys the family offers (and their breakpoint layers), its base hover, a star rating's / progress bar's / countdown's / filter's config colours (into the look's variables, a bar's in both spellings) and, for a tab / accordion / menu / variant picker / stepper, its skin's values as the look's parts, all move OFF the node, which then wears the new look — so nothing on the page changes (except on a form placement, below). A form's look is its field skin: its skin values (base and breakpoint layers, `inherit` where a wider layer set one) become `--wb-field-*` vars, fallback-equal ones are nulled and its buttons' seeds come off, as in the editor; on a placement (`specials.formId`) the saved look is worn by the placement and overrides the form card's look, exactly as in the editor. Refused, naming why: an element with no family, and a node that already wears a look of its family the theme holds (the editor offers "Save as style" only on a node with no look) — `duplicate` that look instead. |

An unknown id is refused; an id already taken is refused naming both. The theme is saved
first and the node writes of a `from_node` after it, in the open page's save — two writes, not
one: if the page save fails the new look exists and the node is unchanged, and the answer says
so (re-run `sb_set stylePreset` or delete the look).

**Saved components** are section templates with `kind:"block"`. `sb_templates` lists them
under `components` (the platform's list with no `?kind` answers sections only, so they are asked
for separately), and `sb_templates kind:"block"` lists only them.
`sb_store action:"template_save" template_kind:"block"` saves any node, not only a page section,
and `template_id` overwrites one (sections and components alike). `sb_template_use kind:"block"
parent_id:<container>` inserts one as the container's last child. `sb_store
action:"template_remove" template_id` deletes one (dry run by default): it finds the id in both
lists, refuses another site's or the organization's template, and deletes a SECTION template
only with `template_kind:"section"` — so a mistyped id never takes a section from the library.
Pages that placed it keep their copy. `site_template_remove` withdraws the whole SITE from its
organization's templates, never one component. A block never leaves its
site: share or instantiate answers `400 block_not_shareable`, and a PATCH naming `kind` answers
`400 kind_immutable`.

## `sb_move` / `sb_remove`

| Arg | Type | Notes |
| --- | --- | --- |
| `force` | boolean? | Override a soft guard; the message is returned as `forced[]` instead of thrown. Hard guards ignore it — see "What every write checks" |

`sb_move` takes `id`, `parent_id`, `index`. `sb_remove` takes `id` and deletes the whole
subtree. Both refuse to touch a **site overlay** — it is composed onto ROOT on read and
stripped on write, so editing it here would do nothing on save — and anything **inside an
app block**, for the same reason. `sb_move` refuses a move into the node's own descendant,
which would detach that subtree with nothing to report it, and a move *into* an app block.

## What every write checks before it saves

Five platform rules, encoded and tested rather than documented:

1. **Band order** — ROOT's children must read `[header][middle][footer]`. The platform
   refuses *every* save otherwise (`ErrBandOrder`).
2. **Overlays** are excluded from every ROOT-level rule, exactly as the platform excludes
   them before its own check.
3. **Globals** are shared masters (overlays too); `sb_set` says once per master per process
   that edits change every page and publishing cascades.
4. **The responsive mandate** — see `sb_set` above.
5. **App blocks** — see next.

### App blocks

A marketplace app contributes a whole subtree to a page. The document stores **one
reference node**, stamped `specials.appBlockRef`; on read the platform materialises the
app's markup under it and stamps the block root `appBlockId`; on save `DecomposeAppBlocks`
(`server/internal/page/globalservice.go:56`, after overlays, before `Decompose`) reduces
the subtree back to that one reference. So an edit inside a composed block is stored
nowhere and reported nowhere — the local document is right, the save succeeds, and the
change is gone.

Every write therefore refuses a node **inside** a block, naming the block root and saying
the edit would be lost: `sb_set`, `sb_bind`, `sb_remove` and `sb_duplicate` on a strict
descendant, and `sb_add` or `sb_move` with any node of the block — root included — as the
destination. The root itself may be set, moved or removed, because it *is* the reference
and its `specials.appBlockValues` is where the merchant's settings live. The outline flags
it `app: true`, and `sb_review` skips the interior: its placeholder text is the app's, not
this page's to fix.

Plus tree integrity: no dangling child ids, no parent pointer disagreeing with a child
list, no node unreachable from ROOT.

### `force`, and which guards yield to it

A guard here is one of two kinds. A **soft** guard asserts what a renderer does — "this key
compiles to nothing", "this element takes no such child", "this repeater renders only its
first child" — against the catalog's copy of the platform, which can be older than the
deployment you are writing to. Its refusal ends with `Pass force:true to write anyway.`, and
with `force:true` the write goes through and the message comes back as `forced: [...]`, in
the dry run too. Soft: the app-block interior and parent checks, `childAllows` and root-only,
the second template under `list-dataset`, and the stuck / stuck-after / reveal / hover-config
/ hover-host checks.

A **hard** guard protects an invariant the platform itself enforces or a write with no way
back, and `force` never reaches it: band order (the platform refuses the save), a composed
stamp (`globalId` / `appBlockId` empties the master on every page), removing or duplicating
ROOT, an unknown element type, the overlay root (stripped on write, so the forced write would
be a no-op reported as done), a node moved into its own subtree, and `specials` with a state.
A hard refusal carries no `force` hint, which is how you tell them apart without trying.

---

### Checks that warn, and dry runs that tell the truth

`sb_add` and `sb_set` results carry `checks: [{ code, id?, key, problem, fix }]` — `sb_add`
checks every node of the nested spec. Codes: `unknown_key` (a config/specials key the element
is not known to read — still written, because 412 of 577 inspector controls declare no write
target and a refusal would block real keys), `unknown_value`, `unknown_icon` (a name outside
the icon manifest written to a key an icon picker writes — it publishes the default star or no
icon; the fix lists up to five nearest names), `animation`, `dead_key`,
`precondition`, `unsupported_setting`, `text_markup` (HTML tags in a plain `specials.text`
on an element with a `textHtml` twin — it renders escaped, tags showing), `rich_dropped` (a
tag or attribute in `specials.textHtml` the editor's inline rich-text schema cannot produce —
`<p>`, `<div>`, `<h2>`, a `class`, an `href` to `javascript:`/`data:` (entity-encoded too — `&#106;avascript:` is read as the platform decodes it), an HTML comment — names each one: the platform's render gate drops the WHOLE
value and shows the escaped plain `text`; break lines with `<br>`), `cascade_tail` (a
style key — or one state's style key — written only at `laptop`/`tablet`/`mobile` that neither
base nor any WIDER breakpoint declares, judged on the node as it will be (sb_add: the spec plus the
element's defaults; sb_set: the stored node after the write) — the cascade falls
back up and carries it to every wider width; `sb_set pin_wider:true` writes a safe base value
in the same save and lists it under `pinned`: the element's own default, else `none` for
`maxWidth`/`maxHeight` and `auto` for `width`/`height` only where the element's stylesheet sets
no such property itself — and never where the node's style preset sets the key at any breakpoint
(a pin is an ID rule and would override it); any other key stays a warning saying why), `seed_override` (a
base `flexDirection` that the element's OWN seed flips at a narrower width the spec leaves
unsaid — `flex-block` seeds `mobile.flexDirection: "column"`, as the editor does, so a row
stacks at 390; say `responsive.mobile.style.flexDirection` to keep it), `hidden_band`
(`config.hidden: true` at base or desktop while `laptop`/`tablet`/`mobile` do not hide it —
`hidden` never cascades, so base hides the node at ≥1440px only; to hide it everywhere write
`hidden: true` at base AND each narrower breakpoint, one `sb_set` with `edits[]`; a band an
ANCESTOR already hides there does not count as showing it — for `sb_add`, `parent_id`'s chain
and the spec's own outer nodes; for `sb_set`, the chain as the whole `edits[]` leaves it). A desktop
`config.hidden` is written at BASE, the only place desktop reads it —
`responsive.desktop.config.hidden` is read by nothing; a desktop or base write or `unset` of
`hidden` also removes that dead slot, which `sb_review` reports as `hidden_desktop_dead`. `unknown_key` also
fires on an icon PICKER's control name written as a key — `config.icon` on an `icon` renders
the default star; the fix names `specials.name`. Each note is said once per process; a dry run shows it
without spending it, so the real write shows it again.

Dry runs of `sb_add`, `sb_set`, `sb_move`, `sb_remove`, `sb_duplicate`, `sb_bind`, `sb_event` and `sb_template_use` run the
same save validation as the real write and return `would_refuse: "<reason>"` when the real
call would be refused (a section above a global header, say). Nothing is applied locally or
sent, and a `sb_template_use` dry run reads its target without opening it — the open page is
unchanged.

`sb_bind` refuses a field outside the specials the element renders bindings into, listing the
allowed ones. `sb_event` refuses `go_to_url` / `open_page` without `payload.url` (an
`open_page` carrying only a page id renders no link) and `popup` without `payload.id`, the
pop-up's overlay id, naming the expected payload. `force: true` overrides both.

# Live editing and sight

## `sb_live_join`

`site_id`. Joins the editor's live-edit room as a visible peer. From then on every
`sb_add` / `sb_set` / `sb_move` / `sb_remove` / `sb_bind` **also goes out as a live op**, so
anyone with the editor open watches the page assemble, and the agent's cursor moves to the
node it is changing — whenever a real measurement from `sb_look` exists. Presence with an
invented coordinate would be theatre, so absent a measurement the cursor simply does not
move.

A save whose every change went out as ops, all acked by the server, names this seat in
`X-WB-Live-Peer`, so an editor tab with unsaved edits takes it in without its conflict banner.
Every other write — `sb_api_call`, `sb_page_repair`, store flows, restores, and any save with a
change the room did not receive — sends no header, and the tab shows the banner.

**An API key opens the room.** `realtime.go:44` gives a `wbk_` bearer the same door as a
session, decided from the token's own shape and gated on `member.read` through the key's
DELEGATED principal — so the key joins only if the member who minted it may, and only on the
site the key belongs to. (This used to require `SB_EMAIL` / `SB_PASSWORD`; that was true
before agent keys landed, and the old check turned away a setup that works.)

**The avatar on the canvas is the KEY, not a person.** The platform returns `key.ID` and
`key.Name` rather than the minter's name, deliberately: an avatar borrowing a human's name
would tell everyone in the room that a person is editing when a machine is. So whoever has
the editor open sees the label the merchant chose for the key moving around the page, and
knows what it is.

A rejected socket auth still fires `onopen`, so a bad credential cannot be detected from the
socket alone — which is why `sb_live_join` checks for one up front and names what is missing.

**The yield rule.** This client is never the authority on the document. It does not answer
a snapshot request for anyone, and it publishes no convergence checkpoint of its own. On any
evidence of divergence — a gap in the server's `seq`, a checkpoint arriving at its own seq,
a rejected save — it discards its copy and re-pulls from the server. The next write is then
reapplied ONCE onto the fresh tree, unless the other side changed a node it touches or local
edits were unsaved — then it **fails loudly** so the caller re-reads and reapplies. Safe to
run beside a human; the human wins every disagreement.

**Every page write is announced, whichever door it used.** A whole-document replace — a raw
`sb_api_call` `PUT …/pages/{id}/source`, `sb_page_repair`, an `sb_store` flow — is diffed
against the page as stored and published as node-level ops for THAT page, whenever someone in
the room is on it (two extra reads, only then). Shared sections and overlays need nothing:
the platform announces their saves itself. A root RENAME is the exception: `root_node_id` is
not something the room syncs, so an open editor must reload to see it. A replace of the page
THIS session has open marks its copy stale, so the next edit re-pulls first instead of saving
the old copy back over the write — with or without a live room, and so does a
`POST …/pages/{id}/versions/{v}/restore` or `…/history/{h}/restore`. On a platform that reports a
draft `rev`, every save sends it back as `baseRev`: a save over a draft somebody else stored since
is refused `409 source_stale`, and the room's `{t:"source", pageId, rev}` frame for a save this
session did not make marks the copy stale. Either way the write is re-pulled and reapplied once
when the other save touched none of its nodes, and refused loudly when it did.

## `sb_look`

| Arg | Type | Notes |
| --- | --- | --- |
| `widths` | number[]? | Defaults to 1440 / 768 / 390 |
| `with_boxes` | boolean? | Defaults to true |
| `box_depth` | number? | Boxes for nodes down to this depth in the tree. Default 2, max 8 |
| `node_id` | string? | Frame just this element instead of the whole page |
| `url` | string? | Shoot this address instead of the draft preview. `http(s)` only, and only a public address unless `SB_API` itself is local |
| `format` | `"jpeg"` \| `"png"`? | `jpeg` (default) is smaller and faster; `png` for pixel-exact colour |

**It photographs the SETTLED page.** Every animation is stopped before the shutter opens,
because a still picture wants what a visitor ends up looking at — and without that a band
carrying a reveal-on-scroll entrance (`trigger: "view"`) comes back BLANK. Its progress is
tied to where the element sits in the scrollport, and the lazy-image walk scrolls and then
returns to the top, so the band is back at `opacity: 0` at the moment of the shot. Measured:
one band of four came out empty on a page that was entirely correct. A script of your own
that screenshots a page must do the same. Transitions are switched off too, so an overlay
opened for the shot (the cart drawer's `transform .25s`) is measured where it ends, not
mid-slide. One known gap, for custom-code pages only: a reveal chained to ANOTHER element's
`transitionend` stays at its start, because with transitions off the browser fires
`transitioncancel` instead. The platform's own runtime never listens for `transitionend`.

**The tab reaches public addresses only**, draft preview included, because a script in a page can
walk the tab to `localhost`. The exception is a platform that itself runs on a private address.

**Saves first**, then mints a signed preview link and renders the page through the
platform's own Go renderer — so the picture is of the *stored draft*, never of unsaved local
edits. Returns one image per width plus `boxes`: an array of `[id, type, x, y, w, h]`
tuples in CSS px at `widths[0]`, for nodes down to `box_depth` in the open document — the
default 2 is the bands and their direct children, which is what a layout judgement needs;
ROOT is always kept. With `node_id` the depth counts from that node and only its subtree
comes back. A one-line `boxes_format` legend comes with the first look in a
process. Every rendered node (its `id` attribute) is still measured and kept in the session for the presence
cursor and the layout checks; two hundred pretty-printed objects were 27 KB a look.
`with_boxes: false` drops them. Findings ride along as with `sb_review`, and layout defects
as `layout` — see the end of this document. Nodes inside a site OVERLAY are measured but not
reported: a cart drawer is parked outside the viewport until a shopper opens it, so every
node in it reads as off-canvas — two dozen findings on a page that is correct, none of them
fixable from that page.

**An overlay is recognised by WHAT ITS RENDERER DOES, not only by its composition stamp,
and that distinction was paid for.** The skip used to be built from `isOverlay` — "does this
node carry `overlayId` and sit under ROOT" — which is the right question for trap 1 and the
wrong one here: `cart-drawer` hides and translates ITSELF (`render/nodes/cart-drawer/css.go`),
so a drawer authored straight into a page document parks off-screen with no stamp at all.
MEASURED on a live storefront: every page carried exactly that, so the skip came out EMPTY
and `sb_look` reported THIRTEEN off-canvas findings per page at every width, on pages that
were correct — the "list nobody reads" the skip exists to prevent. With the render-side test
the same pages report ONE finding, a real overlap in the shared header that had been buried
under the noise. The same blind spot made `sb_look node_id:<anything in the drawer>` fail
outright: nothing was opened, the clip landed outside the image, and Playwright answered
"Clipped area is either empty or outside the resulting image". `overlayRoot` in `core/tree`
is deliberately NOT widened to match — it answers the composition question every write guard
asks, and widening it would make `refuseOverlay` start refusing writes to a drawer the page
genuinely owns.

The shot WALKS the page before it fires, so lazy images below the fold are loaded rather
than photographed as empty boxes. Measured on a real storefront: four of the page's images
unloaded before the walk, none after.

Needs **system Google Chrome**: `playwright-core` bundles no browser, so nothing is
downloaded on install. If Chrome is missing the tool says so by name rather than returning a
blank image — an agent that judges a page it never saw is worse than one that stops.
Chrome is launched on the first look and stays open for the life of the process, and the
widths are captured in parallel, each in its own tab — a three-width look is roughly a
second instead of three. Images come back as JPEG at quality 80 unless `format: "png"` is
asked for; the format changes bytes and latency only, since the client prices an image by
its pixel size, not its byte size. A Chrome that stops answering is replaced, not waited on:
a launch gets 30s, opening a tab or reading the page 15s, and a miss relaunches once — a
launch that answers after its deadline is closed when it arrives, never left running.


**The draft preview DOES thread store data — judge a list page from it.** `ServePreview`
runs `RenderDraft` → `gather` → `assemble`, the same path as a published page, and the
platform's own comment says the result is "byte-identical to what publishing this source
would serve" (`storefront.go:1260`). A home page previews its real products at their real
prices.

What the preview cannot do is resolve ONE RECORD from the address: entity routing lives in
`ServeHost`, not `ServePreview`, so an **entity template** — the product or category detail
page — previews with nothing bound. The title is blank, the price reads zero, and a variant
picker shows the element's seed options ("Color / Size", "Red / S") instead of the product's
own. That is the preview, not the page. Pass the PUBLISHED storefront address as `url` to
judge a template; the result echoes it back as `shot`. `url` is also the way out when the
minted preview origin is unreachable, which a dev host with `STOREFRONT_BASE_DOMAIN` set and
no TLS is.

The page is waited for with `load` plus a bounded settle, never `networkidle` alone: a
storefront keeps connections open (the cart island polls, a visitor's session endpoint answers
401 forever), so waiting for a quiet moment that never comes made the only page where store
data renders impossible to photograph.

**Contrast, measured (TTG gap #65).** For heading, text, button and text-dataset boxes the shot
records the computed ink and the ground it reads on — every translucent background up to the first
opaque one, composited over white — and `layout` reports `low_contrast` under 3:1 (the WCAG floor
even for large text). Text over a background image, video, canvas or picture is not judged, and
`contrast_note` says so once.

**`url` of another page (TTG gap #80).** When none of the open page's own sections rendered at
`url`, the open page's review findings are left out (`findings_note` says why) and only the
measured layout is returned.

## `sb_event`

| Arg | Type | Notes |
| --- | --- | --- |
| `id` | string | |
| `action` | string | An action this element allows, or `"none"` to clear |
| `trigger` | string? | Defaults to `click` |
| `payload` | object? | |
| `dry_run` | boolean? | Defaults to true |
| `force` | boolean? | Override a soft guard; the message is returned as `forced[]` instead of thrown. Hard guards ignore it — see "What every write checks" |

The only way to put a click action on a node. `NodeSpec` carries no `events`, `sb_set` writes
style / config / specials, and `createNode` always minted `events: []` — so `open_cart` could
not be authored at all, and a site built from scratch had no way to open its own cart drawer
while `sb_review` reported that gap and named a fix nothing could apply.

The action is checked against the element's own allow-list, and a wrong one is refused with
the list. WHICH list is live depends on the node: a purchase-bound control gets
`bindingEvents` instead — an unbound button navigates, a bound one hands off to the cart or
the checkout, and the two sets are mutually exclusive because "add this product, then go to
an arbitrary URL" is not a thing the cart runtime can express.

**A purchase is not an event.** `add_to_cart` and `buy_now` appear in no element's allow-list;
the button meta says why in as many words. The intent is the BINDING — `sb_bind` with
`action` — and the event is what happens alongside it. Asking for one here is refused and
pointed at `sb_bind`.

One action per trigger, replaced in place: a second `click` on one node is two answers to one
question.

The allow-list is generated, so `sb_traits_for <type>` → `events` is the vocabulary. The cart
family on `button` / `icon`: `open_cart` / `close_cart`, `cart_remove` / `cart_increment` /
`cart_decrement` (one line, inside a `cart-item`), and `clear_cart` — empties the WHOLE cart,
click only, no payload, no confirmation; a "Remove all" control above the cart page's lines or
in the drawer footer, outside the list.

**EVERY WRITE CARRIES THE `<a href>` PROJECTION WITH IT, because `node.events` is never read
by a renderer.** A SOLE navigation click renders as `specials.href` and from nothing else:
`nodes.EventAttrs` skips it outright —

```go
if ev.Name == "click" && clicks == 1 && purchaseItem == "" &&
    (ev.Action == "go_to_url" || ev.Action == "open_page") {
    continue // the <a href> form; see above
}
```

— on the stated assumption that the href is already there, because "a call beside an anchor
would navigate twice". The editor upholds that by writing the event and its href in one undo
step (`projectHref`); this tool did not, so `sb_event action:"go_to_url"` produced a node
with neither an anchor nor an `on:click`. A control that renders, saves, publishes, and does
nothing when a shopper clicks it — silent at every step, because `sb_review` reads the tree
and the tree is correct while `sb_look` photographs the page and the page looks right.

Measured on a live storefront: three home-page images carrying
`click: go_to_url {"url":"/bo-suu-tap"}` published as bare `<img>` tags, beside a button that
carried the href and published as `<a href="/bo-suu-tap">`.

So `href` and `target` now move with the click list, and follow the editor's rule exactly:
projected only for a SOLE `go_to_url`/`open_page` click on a node with no purchase binding,
cleared otherwise. `go_to_checkout` is never projected — a checkout hop is not a plain link.
An `open_page` whose payload carries no resolved `url` projects nothing rather than inventing
one, since neither renderer can resolve a page id. `sb_review` reports a node that got here
by another road as `dead_nav`.

---

**`open_page` takes a bare page id (TTG gap #76):** `payload: {pageId: "pg_…"}` is resolved from
the page list into the editor's `{linkType: "page", id, label, url}`, and the href is projected as
for any navigation.

## `sb_bind`

| Arg | Type | Notes |
| --- | --- | --- |
| `id` | string | |
| `source` | string | One of 77 keys the renderers provide — `product.title`, `product.price`, `category.title`, `course.title`, `site.*`, … The schema names four; a wrong one is refused with the full list, which keeps the tool list small |
| `field` | string | Always `specials.<key>` |
| `dry_run` | boolean? | Defaults to true |
| `action` | `"add_to_cart"` \| `"buy_now"`? | Makes the node a PURCHASE control instead of a field |
| `force` | boolean? | Override a soft guard; the message is returned as `forced[]` instead of thrown. Hard guards ignore it — see "What every write checks" |

Both arguments are validated against generated vocabulary, because both failures are
**silent**: an unknown `source` resolves to nothing and renders as the element's own
placeholder (indistinguishable from "still loading"), and a `field` outside `specials` is
stored, saved, published, and ignored forever — `applyBindings` reads the namespace off the
field and skips anything else.

A field has one source: binding a field the node already binds **replaces** that binding in
place, keeping its id, instead of adding a second one for the runtime to choose between, and
drops any later binding on that field. When the field held more than one, the result carries
`collapsed` (the sources it held, in order): the renderer skips a source the context lacks, so
an earlier binding under a present-only one (`product.summary`, `product.tags`, a rating,
`record.*`) was a fallback, and rebinding replaced the whole chain.

A **record** source (a merchant Collection's field) is the one no list holds, because it names
the field by ID: `record.fld_<16 hex>`, or `record.html.fld_<16 hex>` for a richtext field, plus
`record.id` — the row's own record id — and `record.ref.<reference fld_>.<target fld_>` (or
`record.money.ref.…`), a field of the record a reference names. Any other `record.*` is refused (a field KEY binds nothing),
and so is `record.<fid>` into `specials.boundHtml` — that sink takes only the sanitised
`record.html.<fid>` (`schema/src/rawSinkBindings.ts`). Before writing, `sb_bind` reads the fields
of every collection the node's row can see (`GET …/collections/{id}/fields`) and refuses a field
id that is not one of them (naming the ones that are), a `gallery` field spelled `record.<fid>` (it binds only as `record.gallery.<fid>`), the wrong spelling for a richtext field, and a node in no record-list row. `force: true`
overrides; a 401/403/404 from that read is reported as the platform said it. You rarely need
`sb_bind` for one: a record tile derives its binding from its config, below.

## Record lists (Collections)

A `list-dataset` with `config.datasetSource: "record"` repeats a merchant Collection's
**published** records (sorted and filtered server-side, `quantity` rows, at most 50). Build one:

1. Create the data with `sb_api_call`: `POST /api/sites/{siteId}/collections` `{ name, slug }` →
   `POST …/collections/{id}/fields` `{ key, label, type, required, options, refCollectionId }`
   (`text`, `richtext`, `number`, `integer`, `boolean`, `image`, `gallery`, `url`, `date`,
   `select`, `reference`) → records. Import with
   `POST …/collections/{id}/records/upsert` `{ records: [{ externalId, values, published? }] }`:
   keyed by `externalId`, so a second run writes nothing, and a `reference` value may name its
   parent as `{ "externalId": "<key>" }` — seed parents first. A draft record never renders.
   **Money is an `integer` of whole currency units** (`1850000` = 1.850.000 ₫) — unlike a
   product's `priceCents`. A PUT carries the `rev` it read; a stale one is
   `409 stale_record`. A DELETE something still points at is `409 in_use`.
2. Read the field IDs back: `GET …/collections/{id}/fields` — each has `id: "fld_…"`.
3. `sb_add` the list with its card:

```json
{ "type": "list-dataset",
  "config": { "datasetSource": "record", "recordCollectionId": "<collection id>" },
  "children": [{ "type": "dataset-block", "children": [
    { "type": "collection-media", "config": { "datasetSource": "record", "recordField": "fld_…" } },
    { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "fld_…", "recordFieldType": "text" } }
  ]}]}
```

A tile names its field by **ID, never key** (`config.recordField`), and a text tile names the
field's type too (`config.recordFieldType`): `richtext` binds `record.html.<fid>` into
`specials.boundHtml`, everything else `record.<fid>` into `specials.boundText`; a
`collection-media` binds an image field into `specials.boundImage`. The bindings are DERIVED from
that config — on `sb_add`, and again on every `sb_set` of `recordField`, `recordFieldType` or
`datasetSource` — exactly as the platform's `datasetBindings` does. Sort and filter with
`recordSortField` / `recordSortDesc` / `recordFilterField` / `recordFilterValue` (field IDs too).
All the `record*` keys are **base-only**: the renderer reads them off base config, so `sb_set`
routes them there whatever breakpoint you name.

**Relation lists** — rooms of THIS hotel. A record list inside another record list's
`dataset-block`, with `config.recordRelationField` = the ID of a `reference` field in its OWN
collection that targets the outer collection, shows only the rows pointing at the enclosing row.
Its tiles may also bind the PARENT row's fields (a room card can show the hotel name). It is
never paged, and a parent with no children takes its empty state — keep the `list-empty` that
`sb_add` seeds.

```json
{ "type": "list-dataset",
  "config": { "datasetSource": "record", "recordCollectionId": "<hotels>" },
  "children": [{ "type": "dataset-block", "children": [
    { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "<hotels.name fld>", "recordFieldType": "text" } },
    { "type": "list-dataset",
      "config": { "datasetSource": "record", "recordCollectionId": "<room-types>", "recordRelationField": "<room-types.hotel fld>" },
      "children": [{ "type": "dataset-block", "children": [
        { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "<room-types.name fld>", "recordFieldType": "text" } },
        { "type": "text-dataset", "config": { "datasetSource": "record", "recordField": "<room-types.nightly_price_vnd fld>", "recordFieldType": "integer", "recordFormat": "money" } }
      ]}]}
  ]}]}
```

A record edit needs NO page publish: pages holding a record list are assembled live, so the
change shows within the storefront's ~60 s page cache and the page document never moves.
`sb_page_state` lists the page's record lists under `data` for that reason.

**Money on a record tile.** A text tile on a `number` / `integer` field with
`config.recordFormat: "money"` (base-only) binds `record.money.<fid>` and prints the value in the
site's currency — `1850000` → `1.850.000 ₫`. The stored integer is WHOLE units; never pre-multiply
it. `sb_set` re-derives the binding when `recordFormat` moves; on any other field type the key is
ignored. It is always the site's BASE currency (the storefront currency switcher does not convert it).

**Visitor filter / sort / search on a record list.** The storefront filter controls drive a
record list through the same URL contract as product shelves. A `filter-checkbox` / `-radio` /
`-tag` / `-color` or `select` with specials `{ filterSource: "record", filterAxis: "<fld id>",
filterTargets: ["<record list id>"], filterBehavior: "filter" }` filters on that field (text,
select, url, date: equality; reference: the record id; boolean: `true`/`false`; integer/number:
`4`, `4..5`, `..2000000`), server-side over the whole table — total and paging follow the filtered
set. A `select` with `filterSource: "sort"` aimed at a record list takes `filterValues`
`[{ value: "<fld id>_asc" | "<fld id>_desc", label }]`. A `search-input` in filter mode narrows the
record lists on the page by their text/select fields. URL: `?f.record.<fld>~<list>=a,b&s.<list>=<fld>_desc&p.<list>=2`.
Give such a list an empty state. Not supported: filtering a parent by its children (rooms →
hotels), the slider (price-only), event mode.

**Record detail pages.** A page of type `record` is the detail template of the collection(s)
attached to it: `PUT /api/sites/{siteId}/page-links/recordCollection/{collectionId}` `{ pageId }`
(session), then publish the page. Each PUBLISHED record is served at **`/records/<recordId>`**
(always the record id — never `externalId` or a name; draft, deleted, other-site or unattached →
404). On that page `record.*` binds OUTSIDE any list, and a relation list placed on it takes the
page record as its parent ("rooms of THIS hotel"). Cards link to it by binding a button's
`specials.href` to `record.url` — emitted only when the row's collection has a published detail
page; `sb_bind` refuses it otherwise. The SEO head comes only from fields the page binds
(first bound text field = `<title>`). A relation list whose parent has no children renders no
cards — keep its empty state.

**Form options from a collection.** A `form-select` / `-radio` / `-checkbox` with base config
`{ optionSource: "record", recordCollectionId, recordLabelField }` lists that collection's
published records (value = record id, text = the label column, ≤ 200). A dependent select adds
`recordParentNode` (the parent form-select's node id) and `recordParentField` (a reference field
of its own collection pointing at the parent's): "Hạng phòng" narrows to the chosen hotel's rooms.
The server refuses an answer that is not a published record of that collection, or a room of
another hotel (`400 fields.<name> = "not_an_option"`). `specials.urlParam` preselects from a link
(`?hotel=rec_…&room=rec_…`) — only record ids, never contact data. All option keys are base-only.

**Aggregates over a relation (start price, capacity, budget).** A record list's base
`config.recordAggregates` (≤ 4) folds a child collection per row: `{ key, recordCollectionId
(child), recordRelationField (the child's reference to this list's collection), op:
"min"|"max"|"count", recordField (child number/integer; "" for count), where: [{ recordField,
op: "gte", param, per? }], whenNone: "hide"|"show" }`. AURA's start price is `min` of
`nightly_price_vnd` where `capacity_per_room × rooms ≥ guests`. A tile shows it with
`recordField: "agg.<key>"` (+ `recordFormat: "money"` → `record.money.agg.<key>`). Visitors set the
params with a `select` / `filter-radio` of `filterSource: "record"`, `filterAxis: "param.guests"` (ONE
value); a budget is `filterAxis: "agg.startPrice"` with values like `..3000000`; sort rows are
`agg.startPrice_asc|_desc`. URL: `?f.record.param.guests~<list>=3&f.record.agg.startPrice~<list>=..3000000&s.<list>=agg.startPrice_asc`.
Budget, sort and paging run server-side over the whole table. This is capacity by data, never
availability. A malformed definition publishes the list EMPTY; with `whenNone: "hide"` keep the
list's empty state.

**Booking estimate on a form.** Element `form-estimate` shows a live line (price × nights ×
rooms) from base specials `estimateTerms` — exactly one `{kind:"record", node:<record
form-select>, field:<fld_ price>}`, plus `{kind:"nights", start, end, unit}` and `{kind:"number",
node, unit}` — and `estimateRules` (`dateRange {start,end,notPast}`, `maxNights {start,end,max}`,
`capacity {node, field, per, count}`). Node ids are the FORM document's own. The server recomputes
the total from the published record and ignores any client total; the 200 answer carries
`estimate: {line, unitCents, totalCents}`; refusals are `estimate_date_past`,
`estimate_date_order`, `estimate_too_many_nights`, `estimate_over_capacity`.

**Tags fields (multi-select).** Field type `tags` needs `options` (1..100, unique, no comma); a
value is a JSON array of options or one comma-separated string (`"Hồ bơi, Bữa sáng"`), stored in
`options` order; a CSV cell is `", "`-joined; a tile prints it joined. A field's `type` is immutable,
so migrating AURA's comma-joined `amenities` text means a NEW `amenity_tags` field plus an upsert of
the old text as is. Amenities filter: a `filter-checkbox` with `filterSource: "record"`,
`filterAxis: "<amenity_tags fld_…>"`, `filterValues` = the options, and `filterMatch: "all"` for
"has every ticked amenity" (only a tags axis honours `all`). URL:
`?f.record.<fld>~<list>=H%E1%BB%93%20b%C6%A1i,B%E1%BB%AFa%20s%C3%A1ng&fm.record.<fld>~<list>=all`.

**A referenced record's field.** A tile shows a field of the record one of its row's `reference`
fields names, one hop: `config.recordField: "ref.<reference fld_>.<target fld_>"` (base),
`recordFieldType` = the TARGET's type (text select url date number integer boolean tags), optional
`recordFormat: "money"` on a number → `record.ref.<a>.<b>` / `record.money.ref.<a>.<b>` into
`specials.boundText`. AURA's hotel card shows its destination's name with `recordField:
"ref.<hotels.destination fld>.<destinations.name fld>"`. `sb_bind` reads both collections and
refuses a first id that is not a reference of the row's collection or a second that is not a field
of its `refCollectionId`. A draft target binds nothing — the tile keeps its text.

**Record link parameters.** On any element that renders `specials.href`, base `specials.hrefParams:
[{ name, source }]` appends the row's values to a same-site path: `name` `^[a-z][a-z0-9_]{0,23}$`,
unique, not `lang`/`s`/`t`/`lesson`; `source` exactly `record.id`, `record.url` or
`record.fld_<16 hex>`; ≤ 8. AURA's room card button, in the hotel page's rooms relation list:
`sb_event` `go_to_url {url:"/yeu-cau-dat-phong"}` (which writes `href`), then `sb_set` specials
`{ "hrefParams": [{"name":"hotel","source":"record.<rooms.hotel fld>"},{"name":"room","source":"record.id"}] }`
→ `/yeu-cau-dat-phong?hotel=rec_…&room=rec_…`, which the booking form's record selects
(`specials.urlParam` `hotel` / `room`) preselect. Params apply only under ONE Open page / Go to URL
click (or an href with no events) on a node with no purchase binding. Pass ids — a query is visible
in the address bar and logs.
A `name` may instead be a record-list FILTER KEY (web_builder v1.0.175) `f.record.fld_<16 hex>`,
optionally `~<list node id>` — what that list's filter control writes. AURA's destination card:
`href:"/"`, `{"name":"f.record.<hotels.destination fld>~<hotel list node>","source":"record.id"}` →
`/?f.record.fld_…~li_…=rec_…`, the home hotel list server-rendered narrowed to that city; aim it
(`~<node>`) or the filter select does not show the value selected. A node id inside the name is
never rewritten on page duplicate.

**Visitor favorites.** Per browser and per collection, never an account feature. A heart is a
`button` inside the record list's card (or on a record page) with click `toggle_record_favorite {}`
and `specials.icon: "heart"` plus a short label; not an `icon`. A tab bar is two buttons with
`show_record_favorites { targetId: "<record list id — not a relation list>", view: "favorites",
showCount: true }` and `{ targetId, view: "all" }`; give the list an empty state. To look at it as
a visitor: `?f.record.id~<list>=rec_a,rec_b` (≤ 50 ids) or `?f.record.id~<list>=none`. A LINK from any
page (a header menu row) opens the visitor's own saved records with `?f.record.id~<list>=saved`
(web_builder v1.0.177): the server renders the empty state and the runtime swaps in the stored ids
(one replace, `#hash` kept) — e.g. `/?f.record.id~li_875d61c3=saved#aura-results`. Without JS it
stays the empty state.

**A record gallery** (web_builder v1.0.177, contract §7.9): a CHILDLESS `media-dataset` with config
`{ datasetSource: "record", recordField: "<gallery fld>", recordFieldType: "gallery", layout: "bottom" }`
shows the record's photos as the product gallery does (big image + thumbnail strip). Its binding
`record.gallery.<fid>` → `specials.boundImages` derives from that config (`recordFieldType: "image"`
binds `record.<fid>`, one photo). A gallery never binds as `record.<fid>` or through `ref.`.

What the platform does NOT do yet (web_builder `docs/integrations/dynamic-data-contract.md` §9),
so no tool here claims it: no selected-record popup; a nested room
list does not apply a parent's aggregate conditions; estimate unit words are not translated;
submissions show the record id, not its name.

`sb_review` reports a record list naming no collection (`record_list_unsourced`), a tile naming
no field ID (`record_field_unset`), a `record.*` binding outside a record list
(`no_data_context`), a nested record list with no `recordRelationField` (`record_relation_unset`
— every parent would show the same rows), a relation key with no record row above it or not a
field id (`record_relation_orphan`), and a relation list with no empty state
(`record_relation_no_empty`); link parameters the renderer drops (`href_params_invalid` — the
grammar, a duplicate, an href that is not a same-site path), that nothing resolves
(`href_params_unresolved` — no record row, not a record page) or that are not applied
(`href_params_stranded` — a chain, another action, a purchase binding); and a heart outside any
record row or a favorites tab aimed at anything but a non-relation record list
(`record_favorite_invalid`). It does NOT check that a tile's field ID exists in the collection
— that needs a fetch per collection on every review; `sb_bind` does that check at write time.


## The purchase binding

`action` writes the one binding a shop cannot take an order without. A purchase control is
not an ordinary binding and could not be authored as one: the renderer decides what a
button *is* by reading `target.action` and nothing else
(`server/render/nodes/helpers.go:1166`), `sb_set` writes only style / config / specials, and
this tool's plain path writes no `target` at all. So a store built entirely through these
tools had no Add-to-cart button, while `sb_review` reported the missing purchase action and
named no fix that worked.

Pass `product.id` as the `source` and `specials.boundProductId` as the `field` — the shape
the editor writes. The binding takes the reserved id `bind-product-action`, so a second call
re-points the same control rather than leaving two purchase bindings on one button. `buy_now`
is stored as `dynamic_checkout`, which is the document's own vocabulary for it; the picker's
word and the stored word differ deliberately, and hand-mapping either is how they drift.

---

# Designing like a person

## `sb_traits_for` — the inspector, not a summary

Returns the element's inspector as a person navigates it — **tabs → groups → control
names** — and, for each control the platform declares, what it writes:

```
{ type, hints: { useWhen, avoidWhen, contentTips },
  inspector: [{ tab, groups: [{ group, controls: ["font_size", …] } | { group, same_as: "<an earlier group>" }] }],
  declared: { font_size: { label, writes, defaults? }, … },
  defaults, translatable?, config_values?, specials_values?, isContainer, isRootOnly,
  childAllows, undeclared_note, style_is_open_css }
```

A group whose controls repeat an EARLIER group's exactly (more than three) comes back as
`{ group, same_as }` — read that group's `controls`. Only `list-dataset` has such groups today
(its per-source layout groups); it keeps the result under the token budget.

`translatable` names which of this element's specials a translation may rewrite, and which of
the ones it carries must NEVER be — translating those does not degrade the page, it BREAKS the
render (`name` is a lucide icon id, `src` a URL, `filterSource` a registry id the renderer
switches on). An EMPTY `specials` list is the complete answer, not an omission: an icon's only
string is an icon id. Any `/translations` operation's call sheet carries the entity half.

Each field-skin panel (`field_skin`, `pay_card_skin`, `pay_state_skin`, `radio_skin` …) is
listed under `declared` with the config keys it writes — one knob table each, read at codegen
from the editor's `FieldSkinRows` widgets.

`sb_set` also warns when a FIELD-SKIN key lands on a form node that renders none of it — the
FORM dresses every field it holds with the input vocabulary, while a payment card, choice group,
timeslot or file field carries its own, and a knob on the wrong one is stored and read by
nothing. The warning names the node that would render it.

`sb_set` also warns when the KEY itself is read by nothing. The vocabularies below answer
"this value means something other than you think"; this answers "no value means anything". An
element seeds the key, `sb_node_read` returns it with a plausible value, and a write to it
stores, saves, publishes and renders exactly as before, with no error at any step. The
inspector draws no row for such a key, so only an agent can reach it. Generated by scanning
every identifier the platform ships — 384 seeded keys against 76,235 identifiers in 3,966
files, one of them dead (`config.splitDirection` on `image-comparison`). A key read ONLY by
the editor is correct and is never reported. The note names the seed site, because the fix is
upstream and no spelling of the key works.

`config_values` names the LEGAL VALUES of the few config keys where guessing wrong is silent.
Every trait in the platform's registry declares schema type `string`, so a control's
vocabulary lives in the Vue picker — unreadable to an agent — and `EffectiveCollectionType`
is a NORMALISER, not a validator: the platform's own test pins `"bestseller"` → `all_products`,
so a repeater set to a plausible word repeats the whole catalogue under your heading with no
error anywhere. Generated from the Go, so it carries the fallback and the aliases (`category`
is a working spelling of `collection`). It attaches to the ELEMENT, not to a control, because
the keys that need it most — `collectionType` among them — are precisely the UNDECLARED ones.

`specials_values` is the same answer for the `specials` namespace, split out because that is
the namespace you write to. Every entry in both names its own `writeKey`, and reading it is not
optional: the entry is keyed by the CONTROL wherever the editor's picker is the source, and a
control's name is NOT its key — `divider_orientation` writes `config.orientation`, and eleven of
the thirteen joined controls are like it. Two entries also carry a flag worth knowing: `open`
means the renderer hands anything unlisted straight through (`mediaImageRatio` really does take
a verbatim `4 / 5`, so the listed values are the ones with SPECIAL meaning rather than the only
legal ones), and a MISSING `fallback` means the source did not say — the editor's picker proves
what an author may choose and is silent on what the renderer does with anything else.

**Scoped to the element, and that is not a detail.** `config.layout` means one set of words on
`media-dataset` and another on `list-dataset`; `specials.source` is written by `breadcrumb_source`
(`auto|manual`) and by `qr_source` (`text|page`); three renderers read `config.placement` with
three different case sets. A table keyed by the write key alone hands one element another's
vocabulary, which is the same silent wrong answer the table exists to prevent. Nothing is
published unless its source PROVES the list complete — a Go `switch` whose `default:` arm catches
everything the cases do not, or the editor picker's own option list. An equality comparison
proves neither, so those keys are absent rather than half-answered: a partial list would call a
working value invalid, and an agent that believed it would "fix" a page that was already right.

`hints` are the platform's own AI hints for the element, here because this is the call an
agent makes once it has chosen one. `declared` holds only the controls with a declared write
target — 118 of the 435 in the platform's trait registry. The rest come back **named only**,
and `undeclared_note` gives the reason once: their binding is built inside a Vue widget and
is not machine-readable. (It used to be repeated under each of them; `list-dataset` alone was
74 KB.) For those, read a node that already uses the control (`sb_node_read`), set the CSS
property directly, or pass `control` to read one control in full — that mode is unchanged.

**`style` is open CSS.** Any camelCase key becomes a CSS property, so you can set anything
CSS expresses whether or not a control exists for it. `config` and `specials` are **not**
open — they are per-element, and the element's `defaults` name the keys it really uses.

## `sb_duplicate`

| Arg | Type | Notes |
| --- | --- | --- |
| `force` | boolean? | Override a soft guard; the message is returned as `forced[]` instead of thrown. Hard guards ignore it — see "What every write checks" |

`id`. Copies the node and everything under it under **fresh ids**, inserted right after the
original — the move a designer makes constantly. Styling comes with it, which is the point.
Refuses ROOT, site overlays, and a subtree that contains an app block — the copy would carry
the block's stamps and the save would reduce it back to a reference with a warning this
client does not surface.

The answer is `{ duplicated, into, copies, rev }`, where `copies` maps EVERY source id to its
copy and type — `{ "<oldId>": ["<newId>", "<type>"] }`, satellites included — so the copied
row's answer text is one lookup away instead of a whole `sb_outline`. Past 40 copied nodes the
map is capped: `copies` holds the copy and its direct children, `copied` the full count, and
`copies_truncated: true` says a deeper `sb_outline` reads the rest.

**A copied section's own pointers follow the copy.** A setting or an event that names another node
inside the copied section now names that node's copy: a look list's `focusPanelId`, an event's
`targetId`, a filter's targets, a menu row's `panelId`. They used to keep naming the original, so
the copy drove the original. A pointer to a node outside the section is kept as it was.

**Onto another page — the editor's copy/paste.** `to_page_id` puts the copy on that page
instead (`parent_id`, `index` optional; the default is ROOT, before a global footer), and
`to_site_id` on another site. The parent gets the same checks `sb_add` gives one. A dry run
READS the target and runs the save check without opening it. A real run opens the target, so
**the session's open page becomes the target**. A cross-site copy first goes through
`POST /api/sites/{target}/clipboard/reconcile`, as the editor's cross-site paste does: images
are copied into the target's library, and product, menu, code-file and page references that
cannot travel are blanked. Both come back as `copiedAssets` and `droppedRefs`. The dry run
never calls the reconcile, because the reconcile copies the images as it answers. The real run makes
every check against a read of the target BEFORE the reconcile and before switching pages, so a
refused paste leaves no orphaned images and keeps the session on its page. A cross-site paste
needs a session login: an API key opens one site only, so it is refused up front.

`to_page_id` answers the same `copies` map (old → [new, type]) as a same-page duplicate (TTG gap #77).

## `sb_templates` / `sb_template_use`

`sb_templates` lists the store's saved section templates as
`{ sectionTemplates: [{ id, name, description, categoryIds, source, listed, updatedAt }], total }`
— the fields the next call needs, not the template's whole document. `sb_template_use` adds
one to the open page as the editor does: inserted at the end of the page's middle band (above a
footer), under fresh ids, through the session — so no re-open is needed — answering `section`
(the new root id) and `nodes`. A `source: "site"` template is placed straight from its listed
`document`. Any other (an organisation sibling's, the platform's) first goes through
`POST …/section-templates/{id}/instantiate`, which copies its images into this site's library and
returns the copy; references that could not travel come back as `dropped_refs`. A dry run makes
no POST — instantiate's media copy is a side effect — and previews the insert from the listed
document, with `would_refuse` when the save would be refused.

### Built-in layouts

`sb_templates` lists the site's own section templates first and a set of BUILT-IN layouts
second, under `built_in`. A template a merchant designed is this site's answer; these are
defaults for a page that has none — measured on a live site, the platform's own library held
**two**, which is why an agent asked for "a hero" was inventing one from flex-blocks every time.

`sb_template_use` takes either id. A server-side template arrives exactly as designed. A built-in is **composed here**, against the target page's own tokens — the same
heading ink, button fill and section padding the page already uses. On a page that has none yet
it falls back to the SITE'S THEME, carried as `var(--wb-color-…)` rather than the hex those
resolve to: a literal on a node outranks the style preset beneath it permanently, so a band
that baked today's colour in would stop following the theme the moment it changed.

**A picture slot takes a REAL image, from the site's own library.** `sb_template_use` reads the
library and hands the pattern what the merchant already owns, preferring a landscape where the
layout wants one and never repeating a photo the page is already showing. It is the only honest
source: keyword stock is not one (this repo's own build got a cat statue for "kids,clothing"),
and a grey box reads as unfinished because it is. A site with an empty library gets a sentence
naming `sb_media_upload` instead of a placeholder.

The patterns are built as capture trees through the same mapper an import goes through, so each
one inherits its answers to rules 0, 1 and 3 — the page's tokens, a stack breakpoint on every
row, and a column that is as tall as its content once the row stacks.

**Four of the first eleven are STORE-shaped**, closing a gap this repo's own first seven left open one
level up: a store builder shipped hero/feature/stats/CTA/gallery/FAQ layouts and not one of them
was a shop. `sb_product_shelf` and `sb_category_strip` are a real `list-dataset` repeater bound
to the catalogue — never static tiles wearing product photos, which is a shop where every price
is a literal and nothing is buyable. Both name only `config.datasetSource` (and, where an
element has a kind axis, `config.kind`); `createNode`'s own `bindingsForConfig` derives every
binding at add time, so the pattern cannot drift from the platform's own factory the way a
hand-copied binding has twice in this repo's history. Each card's picture is the editor's own
tile: a product's is a childless `media-dataset` at `layout:"single"` (one square image, no
thumbnail strip), a category's is `collection-media`, bound to `category.image`. `sb_brand_wall` is a picture-slot pattern
like `sb_gallery` (real logos from the library, or a sentence naming `sb_media_upload`), framed
with `contain` rather than a wall's median-ratio crop — a transparent logo forced into a
photograph's crop loses its own shape. `sb_trust_band` is icon-plus-line reassurances (delivery,
warranty, returns, payment), naming exact platform icon ids rather than guessing them the way an
import's fuzzy lookup has to.

A fifth store-shaped band — a newsletter signup — was judged and rejected. The platform's `form`
element on a page is a bare reference to a SEPARATE form document (`specials.formId`); building
one honestly means the multi-step write `sb_store action:"form"` already owns (create → PUT back
whole → save the field document), not a `NodeSpec` a pattern can compose offline. Shipping a
`form` node with no `formId`, or an input with a button that submits nowhere, is exactly the
class of convincing-but-inert element this repo's `INERT_ON_ADD` table exists to stop adding.

**`sb_look_carousel` sells whole outfits.** It is the editor's own look list block, captured when
the catalog is generated and copied in under a heading, with its text in the page's heading
colour. The photo with its pins stands in the middle and the looks on each side are faded. A panel
beside it (below it on tablet and mobile) lists the pieces, each with its size choice and its own
add-to-cart button, then the total and one "Buy the look" button for the set. It shows the site's
PUBLISHED looks and needs three or more to go round. The answer says so in `needs`, in the dry run
and in the real run, because the block is placed even when the site has no look yet.

**What a built-in reads, and what it answers (TTG gaps #64, #71, #77).** The page's tokens skip any
band on an inverted ground — a dark colour, a theme var, and now a PICTURE (`backgroundImage`, a
gradient, a scene or a video): a hero's white h1 on a photo is not the page's ink. A band's PRESET
paint counts too (the site theme resolves `container-section`). The content width is a page-level
section's DIRECT flex-block on a light ground — the widest one — never a nested column. On a `vi`
site (or an unread locale) the empty states it mints are Vietnamese (`SEED_COPY_VI`). The answer
carries `ids` (`{id: type}`) and `satellites`, like `sb_add`, and `links` counts buttons still
pointing at `"#"`. `sb_product_shelf`'s "Xem tất cả" goes to `/search` — an empty query is the
whole catalogue.

## `sb_page_repair`

| Arg | Type | Notes |
| --- | --- | --- |
| `site_id` | string? | Defaults to `SB_SITE` |
| `page_id` | string? | Omit to check every page on the site |
| `dry_run` | boolean? | Default `true` — lists what would change |

**A PAGE'S ROOT IS `ROOT`, AND OLDER BUILDS OF THIS SERVER DID NOT KEEP IT.** Seeds from
`sb_page_create` and `sb_store action:"checkout"` renamed it (`sppro_1`, `plabo_1`,
`rt_<hex>`). The storefront renders either; an editor built before web_builder `7322af49a`
paints the canvas white and may autosave the page blank. This renames the root to `ROOT`
in the DRAFT — the node count and child order are unchanged. A published page is listed
under `republish`; an editor tab open on a repaired page (seen in the live room) is named
under `editors_open`, because a tab loaded before the repair puts the old root back on its
next autosave.

Every write of a page document now does the same rename on the way out, and `sb_page_open`
flags a minted root as `minted_root`, so this tool is for pages nobody is editing.

## `sb_page_list` / `sb_page_create` / `sb_publish`

The page lifecycle, first-class rather than through `sb_api_call`. `sb_page_list` returns
`{ pages: [{ id, name, slug, path, isHomepage, type, status, updatedAt, publishedAt }], total }`
— a page's settings blob stays behind. A created page arrives empty and `sb_page_open`
seeds its ROOT.

The three list tools project by whitelist. The OpenAPI document does not describe list
responses, so the field names were read off the Go structs' json tags; an item that is not
an object comes back untouched, so a platform shape change degrades to yesterday's
behaviour rather than to an empty list.

`sb_page_create` takes `name` plus `type`, `slug`, `is_homepage` and `settings`. **TYPE IS
THE ROUTE** for several kinds: `checkout`, `product`, `category`, `post` and `course` resolve
by type rather than by slug, so `/checkout` and `/products/{slug}` answer 404 until a page of
that type is PUBLISHED. Omitted, it is read off the name — "Giới thiệu", "Liên hệ", a policy or an FAQ become `about`, `contact`, `policy`, `faq` (own icon, own slug, opened as their layout) — else `page`. A type the platform does not know is REFUSED with the list: it would store it as `page` silently (`type:"home"` made a plain page at `/home`; a homepage is `is_homepage:true`). Without this argument an agent can build a
shop it can never let anyone buy from — which is the first gap `sb_review` reports.

**A STORE PAGE ARRIVES BUILT.** `product`, `category`, `search`, `blog`, `post`, `complete` and
`account` open with the document the editor gives a merchant (`account`: a heading plus
`account-info`, `order-history` and `address-book`, from the editor's `accountPageSeed.ts`), generated by calling the palette's own
cards rather than by copying them — a product page carries the whole buy box (gallery, title,
price, variant picker, description, quantity stepper, Add to cart, Buy it now) already bound,
with the `add_to_cart` BINDING that is the hardest part to guess. Pass `seed:false` for a blank
page. `locale` defaults to the SITE's `settings.locale` (then `vi`); for a Vietnamese site the
seed's English copy — "Add To Cart", "Buy It Now", the empty states — is written in Vietnamese
(`SEED_COPY_VI`), and `locale` with `headline` pick the completion page's thank-you line, read
from the platform's own i18n. The
seed is a second write: if it fails, the page exists and is blank, and the result says so
rather than failing the create.

**AN EMPTY ENTITY TEMPLATE ANSWERS 500 AT EVERY ENTITY URL.** A published `brand`, `course`,
`product`, `category`, `blog` or `post` page with an empty document makes every one of its URLs
answer 500 "entity render failed" (`storefront/entityroute.go` refuses an empty body rather than
serve a blank 200). Measured on a brand page: empty → 500 at `/brands/acme`, one heading → 200.
The editor ships no seed for `brand` or `course`, so those open empty — as does any type created
with `seed:false` or whose seed write failed — and the result then carries a `next` naming what to
add. **The brand page recipe:** a heading bound to `brand.title` and a text bound to
`brand.description` (`sb_bind`, field `specials.text`), plus the products of the brand the URL names: `sb_template_use template_id:"sb_product_shelf"`,
then `sb_set` its `list-dataset` `config.collectionType: "page_brand"` (the brand twin of
`page_collection`; a bare `list-dataset` has no card and renders nothing). Measured: `/brands/acme`
and `/brands/khac` each listed only their own product. `brand.image` (the logo) and `brand.url` are bindable too. Build it, THEN
publish: publishing it empty clears `sb_review`'s `brandPage` gap onto a URL family that 500s.

**Tag pages** (`product-tag` at `/product-tags/{slug}`, `blog-tag` at `/blog-tags/{slug}`) are the
same shape, and the platform DOES seed them: a title bound to `productTag.title` / `blogTag.title`
plus a shelf already narrowed to the tag the URL names — a product `list-dataset` with
`config.collectionType: "page_tag"`, an article `list-dataset` with `config.articleSourceType:
"page_tag"`. Off those templates the same lists show the whole catalogue / the whole blog.
`{productTag,blogTag}.{title,description,image,url}` are bindable. **A tag is a SINGLE-ITEM
source**: `config.datasetSource: "productTag"` / `"blogTag"` on a `list-dataset` is refused
(`sb_add` and `sb_set`) — no list feed backs it and the Go renderer would list the whole
catalogue under the tag's name. The server refuses it too (web_builder v1.0.354): any page,
global-section, version, restore (version/history) or overlay (cart/popup) save carrying one answers 400 `dataset_source_not_repeatable` with
`details.nodeId` / `details.datasetSource`, and nothing is written. Changing a tag's or brand's
slug 301s the old address. Storefront `?f.brand` / `?f.tag` / attribute / `?f.record.*` values match the stored value whether either side is NFC or NFD (v1.0.356). The records themselves are `GET/POST /api/sites/{siteId}/product-tags`
and `…/article-tags` (`{tags, total}`; 409 `duplicate_slug` / `duplicate_tag`, 400 on a blank
name); `GET …/blog-tags` is still the distinct-name suggestion list. Like `brand`, tag kinds are
not menu link kinds.

**The new page WEARS THE SITE'S CHROME.** A page created through the editor carries the site's
header and footer; one created here carried neither, so an agent building a site produced pages
with no navigation and no footer on a site that has both — and nothing reported it, because
`sb_review` reads the page and the page is fine while `siteChrome` asks whether the SITE has
globals and it does. The header and footer are read off the HOME PAGE rather than picked by
name or by order: a site can hold several of each (the store measured here holds four headers),
and the home page is the site's own answer to which one is its chrome. The reference goes in
first and last, which is the band order every save is checked against. `chrome: false` opts
out, and a site with no home page to read is left alone rather than guessed at.

`sb_publish` **cascades**: a page sharing a global section with others republishes them too,
because a header edited once must not go live on one page and stay stale on the rest.

**A cascaded page goes live from the version it LAST published, never from its draft** — the
platform's `publishSourceFor`, by design, so a shared edit cannot drag somebody's unfinished
page live. Its row keeps the OLD `fromVersionId`, and it bumps the page's `publishedAt` (which
the page list denormalises from that row), so afterwards the timestamps say the page is clean
while its draft still waits. The result names those pages as `cascaded` and keeps any whose
draft was ahead under `unpublished_drafts` — in that call and every later `sb_publish` of the
same process, until the page is published by name (`publish_drafts: true` does it).
`sb_page_state` reads the same memory, so such a page reports `drift.state: "draft_ahead"` there
too. A remembered page that is no longer in the site's page list (deleted) is forgotten rather
than sent: one unknown id makes the platform refuse the whole publish. The memory keeps the
`publishedAt` the cascade wrote, and holds only while the page still carries it — published
through the editor or `sb_api_call`, or unpublished, the page is forgotten and the timestamps
answer again.

The dry run COMPUTES the cascade list itself from the same inputs (`would_cascade`, below); the rule is said ONCE per
process as `cascade_note`, and the real publish names the pages under `cascaded`.
The dry run also carries the platform's own pre-publish check (`GET /api/sites/{id}/publish/preview`) as `problems` (`{code, pageId?, nodeId?, detail}`) and `problems_total`; on a 404 (an older platform) or any other error it adds `problems_note` instead and changes nothing else.

**It reports WHICH REVISION went live** — `id` (the published row), `publishedAt`, and
`fromVersionId` (the draft version it was compiled from). Those three answer the question a
caller has immediately after publishing and previously had no way to ask; the row's
`document`, `html` and `css` are still dropped, because publish cascades and returning them
pours every republished page's markup into the reader.

**It lists the OTHER pages whose draft is ahead of live** as `unpublished_drafts`
(`pageId`, `name`, `slug`) — dry run and real run alike — and `publish_drafts: true` puts them
in the same publish. The platform has no "draft differs from published" field: this is
`updatedAt` (bumped by every draft save) past `publishedAt`, the comparison `sb_page_state`
makes, so a metadata-only edit counts too. A page that was NEVER published (no `publishedAt` —
the product, category, search or account page `sb_page_create` just made) has no live copy to be
ahead of, so it is listed apart as `first_publish`, and `publish_drafts: true` publishes it too. Except where going live unbuilt does harm: a never-published ENTITY TEMPLATE (a `{slug}` route —
product, category, brand …) answers 500 at every URL of its type while empty, and an `error` /
`maintain` page replaces what the whole site serves, so those are listed as `first_publish_held`
(with their `type`) and published only by naming their own `page_id`.

**`verify: true` then fetches the live page and says whether the origin is serving it.** A
200 proves the platform stored a row, not that a visitor is being served it: the storefront
answers `cache-control: public, max-age=60`, so the two legitimately differ for up to a
minute. A caller who publishes, reloads, sees the old page and concludes the publish failed
then "fixes" something that was never broken. The check fetches the page's own address
(taken from its preview link, so a custom domain is handled) with a cache-busting parameter
and `Cache-Control: no-cache`, and asks whether the served markup carries the node ids this
publish put in it — every element the renderer draws carries `id="<node id>"`, so the
top-level band ids fingerprint the document without diffing bytes the served page does not
contain anyway. It reports `serving`, any `missing` bands, the `etag`, and `max_age`, which
is how long somebody else's copy may still differ. A check that could not RUN is reported
apart from a page that is not serving: the publish already succeeded by then.

**A shop's address may be a path.** On the shared host it is `https://shops.example/<slug>`, so
`verify` joins the page onto everything before `/_wb/preview`, path included. There it also leaves
out bands that host never renders (`custom-code`, `code-component`, app blocks).

**The cascade, before it happens (TTG gap #66).** The dry run computes what the platform's
`cascadeTargets` would add: the globals the published page shows, each master's `rev`, and every
live page's stamped `globalRev` / `overlayRev`. `would_cascade` lists `{pageId, name, because}`;
`shared_unpublished` lists the masters saved after the live pages showing them; and
`shared_warning` LEADS the answer. It matters because a global section has NO publish of its own —
its saved state goes live with any page carrying it, someone else's unreviewed edit included. App
blocks moving with an install are not modelled.

**Entity templates (TTG gap #68).** `blog` is the `/blog-categories/{slug}` template, not a listing,
so it is judged for neither `pageSeo` nor `unreachablePage`. `sb_page_create` answers `route` for
every `{slug}` type, and `verify` fetches one REAL record's address (the first published/active
article, category, product …), never the template's own slug, which answers an unbound 200. The
page's own title on a product, category, blog or post seed carries `clampTitle: false` (web_builder
`d297788bc`); a card title inside a list keeps the two-line clamp.

## `sb_page_update`

A page's METADATA — what the editor's page-rename and PageSeoDialog edit — through
`PATCH /api/sites/{siteId}/pages/{pageId}` (session-scoped). Takes `page_id` plus any of
`name`, `slug` (the server slugifies and uniquifies it; `slug_became` reports a change),
`is_homepage` (moves the star and clears the slug), `sort_order`, `members_only`, and `seo`:
`title`, `description`, `keywords`, `canonical`, `ogTitle`, `ogDesc`, `ogImage`,
`twitterCard` (`""`, `summary`, `summary_large_image`), `noIndex`, `noFollow`, `metaTags`
(`[{attr: name|property|http-equiv, key, content, disabled}]`) and `jsonld` (raw
`application/ld+json` blocks, each must parse). An unknown `seo` key is REFUSED — it would be
stored and read by nothing.

**`settings` REPLACES WHOLESALE on the platform** and holds more than SEO — `membersOnly`,
`courseGate`, `courseLesson`, keys nobody here knows. So the tool GETs the page and sends the
old blob back with only the named keys moved, as the editor does; a raw PATCH carrying only
SEO un-gates a members page. A call that changes nothing is refused. The dry run (the
default) returns the redacted request plus `changes`, a `field: [before, after]` diff.
`type` is not taken: retyping a page is `sb_page_create` territory. Settings are published
verbatim, so the storefront shows the change after `sb_publish`.

**Template pages** (`product`, `category`, `post`, `blog`, `course`, `brand`, `product-tag`, `blog-tag`) — the editor's
PageAssignPanel. `default_template: true` makes this page its type's default (`PUT
…/pages/{id}/default-template`); `render_for: [ids]` moves those entities onto this page and
`render_default: [ids]` returns them to the type default (`POST …/page-links/bulk`, link type
taken from the page's type — the server refuses a mismatch). A non-template page is refused.
The bulk answers (`assigned`, `moved`, `unchanged`, `skipped`) come back as `links`.

## `sb_page_version`

A page's PLATFORM recovery points — the editor's Versions dialog and history popover.
`sb_undo` covers what this process wrote; these cover everyone's. `action:"list"` returns
named versions and autosave history (20 each); `"save"` `{label}` snapshots the current DRAFT
(server side, so never an unsaved local copy); `"restore"` `{version_id | history_id}`
replaces the draft (dry run by default). If the restored page is the one open, the session
re-reads it, because the next write would otherwise land on a tree the server has replaced.
A restore changes the draft only: publish afterwards.

## `sb_code`

The site's CUSTOM CODE files (`/api/sites/{siteId}/code-files`), which is where tracking
pixels, analytics tags, chat widgets and site-wide CSS go. Each file is injected at `head`,
`body_start` or `body_end` of every page, or of one page when created with `page_id`. This is
not the `custom-code` element, which renders inside the page body.
`action:"list"` (`page_id` lists that page's files plus the site-wide ones), `"set"` (no `id`
creates, enabled by default; with `id` it merges the named fields over the stored row, because
**the platform's PUT is a full replace and a partial body blanks `content`**) and `"remove"`.
Writes are dry runs by default. The update and the remove carry the read row's `updatedAt` as
`expectedUpdatedAt`, so a file someone else changed in between answers 409
`code_file_changed` instead of being overwritten or deleted — re-run the call, which re-reads.

Languages: `html`, `css`, `javascript`, `scss`, `typescript`, `json`, `text`. On create an
omitted `language` comes from the name's extension, by the Code Dock's own table (`.scss` →
scss, `.ts`/`.tsx` → typescript, `.json`/`.webmanifest` → json, `.txt`/`.md`/`.svg`/`.xml`/`.csv`
→ text); a name with no extension ("Analytics tag") stays `javascript`, and an extension the
table does not know ("Pixel v2.1", "zalo.me") is REFUSED before any request — pass `language`
explicitly. An explicit `language` always wins. An omitted `placement` comes from the language: css/scss → `head`, json/text →
`none`, the rest → `body_end`.

- **scss and typescript are compiled on write.** A failed build is still stored — the source
  plus `compileError` — so the row carries `compile_error`, and a `set` whose build failed
  LEADS with `compile_error` instead of reading as a clean success. It says which case applies,
  read from the answer: the site keeps the previous build (one existed and the language did
  not change), or nothing is served or injected until a build succeeds.
- **json and text are never injected and take only `placement:"none"`**; anything else is
  refused before a request (the platform answers 400). Any language may sit at `none`.
- **An enabled, site-wide `none` file is served** at `/_wb/code/<name>` on the store host
  (sandboxed, `nosniff`; scss/ts serve their compiled output, and nothing until one build has
  succeeded). Such rows carry that `url`; a page-scoped or disabled one is not served.

Injected at serve time, so a write is live on the next request with no publish. css is
wrapped in `<style>` and javascript in `<script>` unless the content already opens with that
tag; other leading markup would be wrapped again and render as text, so it is refused with
`language:"html"` named as the fix (not at placement `none`, which is served raw — but moving
such a file out of `none` is judged again). scss and
typescript output is ALWAYS wrapped and their source is compiled at every placement, so any
content opening with `<` is refused — a `.tsx` opening `<script>` would compile to
`React.createElement("script")` and throw on every page. Write plain SCSS/TypeScript, or use
`language:"html"`. Content is capped at 512 KiB, and a write
while another save on the site is still compiling answers 503 `code_files_busy` — retry.

## `sb_components`

The site's CODE COMPONENTS (`/api/sites/{siteId}/code-components`): its own React (Preact)
components, written in the site repo as `components/<Name>.tsx` and uploaded with
`sb site push` — this server never writes one. Read-only: each component's `name`, `latest`
version and its `props` schema (`{ <prop>: { kind, default?, options? } }`); with `name`,
every version of that component with its schema, newest first. Versions are immutable and numbered by the platform.

A code component answers a gap no native element covers — interactivity (a calculator, a
quiz, a configurator) or markup no element produces — the same way `custom-code` does; native
elements come first. It is placed as a `code-component` node:

```json
{ "type": "code-component",
  "specials": { "component": "Faq", "version": 3, "props": { "question": "…", "open": false } },
  "style": { "--gap-size": "16px" } }
```

`sb_add` and `sb_set` CHECK the pin before writing, dry run included, on the node as it will
be stored (an omitted `version` on `sb_add` is the element's default, 1; `sb_set` checks the
whole batch per node, `unset` included). The component and the version must exist, and every
key of `props` must be a content prop of THAT version with a value of its kind, by the
platform's own rules (`SanitizeProps`): `text`, `richtext`, `enum` → a string of at most
64 KiB (`enum` one of its `options`); `link`, `image` → an http(s) or site-relative URL of at
most 2048 bytes; `boolean`; a finite `number`. A `null` value means "use the default" and
`props: null` means none. The platform handles a bad pin quietly in two ways, which is why
these refuse it: an unknown component or version, or a wrong value, stores the node BLANK and
still saves; a prop the version does not declare, or a `css` prop, is DROPPED in silence. So
an unknown prop is refused naming the props the version takes, and a `css` prop — a style key
`--<name>`, per breakpoint — is refused in `props` with that fix. `specials.html`,
`specials.clientUrl` and `specials.hydrateProps` are rendered by the platform on every save:
a supplied value is dropped and the result says so (`derived`). The save's
`codeComponentRender` warnings come back verbatim as `render_warnings`
(`{code, nodeId, name, reason}`).

## `sb_function`

The site's BACKEND FUNCTIONS (`/api/sites/{siteId}/functions…`, web_builder v1.0.201): author
TypeScript or JavaScript served at `/_wb/fn/<slug>` on the store host, run in a sandbox with the
site's sealed secrets (`ctx.env`), its collections and `fetch`. A slug starting with `_` is a
MODULE — importable by the site's other functions, with no route. This is the platform's own
context, not a code file, so it is not `sb_code`.

Owner and admin only: the `functions` RBAC domain is closed below admin for READ as well as
write. An agent key (`SB_TOKEN`) needs the `functions.read` / `functions.write` scopes AND a
minter who is owner or admin. Functions are switched on platform-wide by a platform admin
(Admin → Settings → Backend functions, off by default; `WB_FUNCTIONS=0` is only an emergency
brake). While they are off, every action answers one message saying so (`functions_disabled` 404 on these
routes, `resource_unavailable` 503 on `/api/v1`).

- `list` — every function and module: id, slug, language, enabled, size, `route`
  (`/_wb/fn/<slug>`, not for a module), `module: true`, and `compile_error` when the last build
  failed. No source.
- `get` {`id`} — one function, with its `content` and `updatedAt`.
- `set` — no `id` creates {`slug`, `content`, `language`? (`typescript` default), `enabled`?
  (true)}. With `id` it reads the row and sends it back WHOLE with only the named fields moved
  plus `expectedUpdatedAt`, because **the PUT is a full replace** (an omitted `enabled` reads
  as true); a row someone else wrote in between answers 409 `function_changed` — re-run. A slug
  the platform's pattern refuses (`^_?[a-z0-9][a-z0-9-]{0,62}$`) is refused before any request.
  The compiled bundle is server-owned and never sent. **A failed build is stored, not
  refused**, so the answer LEADS with `compile_error`: a new function serves nothing until a
  build succeeds; an updated one keeps serving its previous build.
- `remove` {`id`} deletes a function (its run log goes with it, and its importers then carry
  a compile error); {`key`} deletes a secret.
- `test` {`id`, `method`? (GET), `path`? (after `/_wb/fn/<slug>`), `query`? (no `?`),
  `headers`?, `cookies`? (only `fn_` names reach the function), `body`?} runs it from the
  editor surface and answers `outcome`, `status`, `headers`, `setCookies` (as data — never
  set on this origin), the first 64 KiB of `body`, `console`, `error` and `durationMs`. **It
  runs for real** — fetches, collection writes and secrets are live — and **counts toward the
  site's monthly allowance**; that is said once per process. Runs are subject to that allowance
  (the plan's, a platform-wide free allowance, or an admin override); a site whose allowance is
  0 answers `function_not_in_plan`, reported as "no function runs left in its monthly allowance".
- `logs` {`id`?, `limit`? (1-200, default 50)} — the newest runs from the site's 200-row ring;
  no request or response body is kept.
- `usage` — this UTC month's runs against the site's monthly allowance (`limit: 0` = no runs).
- `secret` — no `key` lists the KEYS (`[{key, updatedAt}]`); {`key`, `value`} sets one (keys
  `^[A-Z_][A-Z0-9_]{0,63}$`, values up to 8 KiB, 50 per site). **The value is write-only**:
  it goes on the wire and nowhere else — not in a dry-run preview, not in a result. A `key`
  with no `value` is refused rather than read as a delete; use `remove`.

`set`, `remove`, `test` and a secret write are dry runs by default.

## `sb_collection`

The site's DATA TABLES — the editor's Collections (`/api/sites/{siteId}/collections…`). It uses
the editor surface, not `/api/v1/collections`: the public surface reaches records only, with no
table or field writes. Either credential works; an agent key needs the `collections.read` /
`collections.write` scopes. Limits: 50 tables per site, 30 fields per table, 5,000 records per
table (409 `limit`). `collection` is a table's id (`col_…`) or slug.

- Tables: `list`; `create` {`name`, `slug`? (from the name), `public_read`?}; `update`
  {`collection`, `name`?, `slug`?, `public_read`?} keeps whatever is not given; `delete`
  {`collection`} — the preview counts the records that go with it. A table a page binds, a form
  writes into or another table's reference field points at is refused (409 `in_use`, naming them).
- Fields: `fields` {`collection`}; `field_add` {`key`, `type`, `name`? (the label; defaults to
  the key), `required`?, `options`? (select/tags), `ref`? (reference: the target table)};
  `field_update` {`field` (id or key), …} — **the PUT replaces the whole field**, so the stored
  properties go back with the change; `type` and a reference's target cannot change, and a new
  `key` renames the value in every record; `field_delete` drops the value from every record;
  `field_order` {`ids`: every field id or key}. Types: text, richtext, number, integer, boolean,
  image, gallery, url, date, select, tags, reference. Keys follow `^[a-z][a-z0-9_]{0,39}$` and are
  refused before any request; select/tags need 1-100 unique options (a tags option cannot hold a
  comma).
- Records: `records` {`collection`, `sort`? (a field key, `-key` for descending), `filter`?
  (`{key: value}`, one field), `published`? (true = published only), `external_id`?, `offset`?,
  `limit`? (default 50, max 200)}; `get` {`id`}; `add` {`collection`, `values`, `published`?
  (true), `external_id`?}; `edit` {`id`, `values`?, `published`?, `external_id`?} reads the row,
  merges `values` (a `null` clears that key) and sends it back WHOLE with its `rev`. **A record
  PUT with no `published` unpublishes the row**, so the stored flag always goes back; a row saved
  in between answers 409 `stale_record` — re-run. `remove` {`id`} (refused while other records
  link to it); `move` {`id`, `delta`: -1 or 1}; `order` {`collection`, `ids`: every record id}.
- CSV: `export` {`collection`} answers the CSV text (inline up to 200,000 characters, then
  `truncated` — page with `records`); `import` {`collection`, `csv`: a header row of field keys}
  APPENDS rows (max 5 MB), sent as the raw body; a bad cell refuses the whole file with
  `invalid_rows` naming row and field. `upsert` {`collection`, `records`: up to 500
  `{external_id, values, published?}`} creates or replaces by external id, so running it twice
  creates nothing the second time; it answers `created` / `updated` / `unchanged`. A reference
  value in an upsert may be `{"externalId": "…"}`.

Every write, delete and import is a dry run by default.

## `sb_form`

A site's forms as RECORDS (`/api/sites/{siteId}/forms…`): the list, a new one, its settings and
its responses. The FIELDS of an existing form are edited with the page tools (`sb_page_open
form_id`, then `sb_add` / `sb_set`); a form from one of the platform's templates (contact,
booking, login…) is `sb_store action:"form"`. Either credential works; an agent key needs
`forms.read` / `forms.write`, and a 403 says which one is missing instead of answering an empty
list.

- `list`: `[{id, name, type, submissions?, unread?}]`.
- `create` {`name`? ("Form"), `fields`? `[{type, label, required?, placeholder?, options?, requiredText?, invalidText?, minChecked?, maxChecked?, acceptedDates?, minDate?, maxDate?, maxFileMB?}]`}:
  POSTs the form, then PUTs its field document — the form root, each field built from the
  element's catalog defaults (the same `addSubtree` `sb_add` uses) with a posted `name` taken from
  its label (`Dịch vụ` → `dich_vu`, made unique), and a submit button. With no `fields` it is a
  blank form that still has a document, so `sb_page_open form_id` can open it. `type` is one of
  form-text, form-number, form-select, form-radio, form-checkbox, form-date, form-calendar,
  form-file, form-timeslot (the `form-` prefix is optional); anything else, `options` on a
  non-choice field or a placeholder a field does not have is refused before any request. Rule keys: `requiredText` / `invalidText` (the shopper-facing refusal sentences; form-timeslot takes `requiredText` only), `minChecked` / `maxChecked` (form-checkbox, whole numbers, 0 = no bound), `acceptedDates` (`past`|`future`) / `minDate` / `maxDate` (form-date, `YYYY-MM-DD`, inclusive), `maxFileMB` (form-file, 1-25); a key on the wrong type, a bad value or min above max is refused the same way. If the
  document PUT fails, the new form is deleted again and the error returned (if that delete fails
  too, the error says so — delete the form by hand). The answer carries
  the form id and the `sb_page_open form_id` / `sb_add {type:"form", specials:{formId}}` next steps.
- `settings` {`form_id`, `settings`}: reads the form, merges the given keys ONE LEVEL deep over
  the stored settings (`{notify:{recipients:[…]}}` keeps `notify.enabled`), and PUTs the whole
  record back — every key not named goes back unchanged. Typical keys: `notify` {`enabled`,
  `recipients`}, `afterSubmit` {`action`: message|redirect, `message`, `pageId` | `url`},
  `collectionId` (save responses into a data table), `submitLabel`. A key the platform's
  Settings shape does not declare is named under `settings_unknown` (the decoder drops it). A
  recipient not yet on the site's notify-addresses ledger is POSTed there AFTER the settings PUT
  lands (each POST mails a verification link); every recipient that has not clicked its
  verification link is listed under `waiting_verification` — **it receives no mail until it
  does**. When `notify` is given and the merged `notify.enabled` is not true, `notify_disabled`
  says no mail is sent until notify is enabled. The dry-run preview shows only the keys given,
  never the stored settings.
- `submissions` {`form_id`, `limit`? (20; the platform clamps), `offset`?, `status`?, `q`?,
  `from`? / `to`? (a date or RFC 3339 time — anything else is refused, because the platform
  drops an unparseable one silently; a date-only `from` is the start of that day, a date-only
  `to` the end of it), `field` + `value`?, `unread`?}: `{submissions: [{id, at,
  status, unread?, values: {name: answer}, files?}], total, next_offset?}`. Responses are visitor
  data: nothing is logged.

`create` and `settings` are dry runs by default; `list` and `submissions` never write.

## `sb_translate`

The editor's **Multilingual** panel as one tool, over the session-scoped
`/api/sites/{siteId}/translations` routes. One `action`:

- `status` {`locale`?}: the site default, enabled `locales`, `auto_approve`, whether a machine
  translator is configured (`auto_translate.available`, plus `budget_remaining` when capped),
  and `progress` counts for `locale`.
- `locales` {`add`?, `remove`?}: enable or disable languages in `settings.locales`. The PUT
  replaces the WHOLE settings document, so the tool GETs it and sends it back with only
  `locales` moved. The default (`defaultLocale` → `locale` → head of `locales` → `vi`, the
  platform's `sitelang.DefaultOf`) is always first and can never be removed.
- `page` {`page_id`, `locale`, `offset`?}: every translatable string on the page, collected
  exactly as `editor/src/features/translations/pageFill.ts` does — from the COMPOSED source
  (globals and overlays included), per the generated registry (`TRANSLATABLE_FIELDS`:
  `html`, `list` by base text or by item id with nested `items`, `when` gated on a sibling;
  `TRANSLATABLE_CONFIG` as `config.<key>`), non-blank only. Joined with the stored values and
  source hashes into `missing | done | outdated` (a row with no stored hash is never outdated).
  `counts` covers the page; `rows` is 60 at a time, work first, `next_offset` for more.
- `write` {`page_id`, `locale`, `entries: [{entity_id, field, value}]`, `source`?}: node rows
  only. Every row is checked against the collector — a key the registry does not allow on that
  element (`htmlTag`, `src`, an icon `name`), a list item id that does not exist, an empty
  source or a `when` that is off refuses the WHOLE call, as the route is all-or-nothing. Each row
  carries `sourceHash` (FNV-1a 32-bit hex of the node's current text). `source` defaults to
  `machine`.
- `auto` {`page_id`, `locale`, `from`?}: machine-fill the page through `POST …/translations/auto`
  in batches of 40, `html` fields dropped (a human's job), `from` defaulting to the site
  default. The route fills only what is missing, so running again continues. Refused when no
  translator is configured.
- `review` {`locale`, `entries`? | `all: true`}: approve rows through `…/review/bulk`.

**The review gate:** only `source: "human"` rows are served to shoppers. Machine rows wait
until reviewed, or until `settings.translations.autoApprove`. Said once per process. A
`locale` not in `settings.locales` is stored but served by no storefront —
`locale_not_enabled` says so. A MARKET — a language whose `settings.localeInfo` entry borrows
another enabled language's words (`en-au` reading `en`, at its own currency) — is refused by
`write` and `auto`, naming the language to translate instead: its own rows are never served.
Every write defaults to `dry_run: true`.

## Working with the other MCP servers

These tools answer three of the five questions a site raises. The other two need a design
source and a browser you can drive, and reaching for the wrong server costs either a browser
launch inside an edit loop or an hour proving something one call would have settled.

| Server | Answers | Reach for it |
| --- | --- | --- |
| **Figma MCP** | what the design SAYS — the token, its name, its variants, its hover value | tokens IN, before the first section |
| **Google Stitch MCP** | a design system already decided — palette, type, radius, light/dark | tokens IN, when there is no Figma file |
| **`sb_look`** | what the page looks like now, three widths, ~900ms warm | after every edit. This is the loop |
| **Chrome DevTools MCP** | WHY it looks like that — computed style, the linked stylesheet, console, network, Lighthouse | the tree is right and the page is wrong |
| **Playwright MCP** | what happens when somebody USES it — click, scroll, fill, submit | anything a screenshot cannot show without being told |

**tokens in → build → look → diagnose → prove.** Do not put a browser server inside the edit
loop: `sb_look` is ~900ms warm because it pools its browser for the process lifetime, while
DevTools and Playwright attach or launch per session.

Six questions only a browser server can settle, all of them real to this platform:

1. **Does the sticky header actually stick?** A screenshot is one scroll position. Open the
   published page, scroll, and read `classList` for `wb-stuck` — the class the platform's own
   island toggles, and the entire contract behind the `stuck` state. If it never appears,
   every stuck override on the page is stored and never painted. `sb_look` says so once, in
   `stuck_note`, on any page that pins something.
2. **"The style did not apply."** It almost always did: the page's CSS is a LINKED stylesheet
   (`static-*.css`, `desktop-*.css`), so grepping the HTML proves nothing. Ask the browser
   what it computed — `getComputedStyle(el)` — never the markup what it said.
3. **Does the cart drawer open when a shopper clicks?** `sb_look` photographs it by adding the
   platform's own `is-open` class itself, which says nothing about the trigger. Click the real
   control instead; an untriggerable drawer is a store nobody can buy from.
4. **Does the checkout take an order?** `sb_store` builds it and `sb_review` reports the gaps;
   neither submits anything. Fill the form and check the shopper lands on `/checkout/complete`
   — against a **sandbox** gateway, never live credentials.
5. **What does an entity template look like with a real record?** Entity routing lives in
   `ServeHost`, not `ServePreview`, so a product or category TEMPLATE previews bound to
   nothing. Use the published `/products/{slug}`.
6. **Is it fast, and does it hold still?** Lighthouse on the published storefront. CLS is the
   one that matters here — the renderer writes intrinsic `width`/`height` on every `<img>` to
   keep it at zero, so a frame whose `aspect-ratio` fights those attributes shows up as
   layout shift and not in a still screenshot.

Two things not to do: run DevTools MCP and Playwright MCP against the same page at once (they
are two browsers, not one view of one), and point either at the draft preview when the
question is about data or routing. Check each server is exposed in THIS session before
planning around it — an MCP server can be configured project-scoped, and an unauthenticated
Figma exposes only `authenticate`.

---

## Hover, and other states

`sb_set` takes `state` — `hover` is the one the inspector offers. A state has **two homes**,
and the platform names both (`schema/src/node.ts`, mirrored by `render/style/cascade.go`'s
`MergeStateNs`):

| Call | Written to | Use it for |
| --- | --- | --- |
| `state:"hover"` + `breakpoint:"mobile"` | `responsive.mobile.states.hover.style` | a state that differs on one screen size |
| `state:"hover"` + `base:true` | `states.hover.style` | the usual case — a state that does not vary |

Base is not a degenerate case to route away from: it is where every element seeds its own
`meta.defaults.states` (`tab-item`'s hover, `quantity-button`'s hover), and `MergeStateNs`
reads it first, letting breakpoint slots overlay it exactly as it does the plain namespace.

`specials` takes no state and says so rather than dropping it — content and identity do not
vary by hover.

---


### Hover has TWO homes, and `states.hover` is not always the one

The platform grew a universal hover state alongside the pinned one, and the obvious reading —
"hover is `states.hover` now" — is wrong for the twelve element types that declare a Hover
variant of their own: the universal compiler deliberately stands aside for all of them.
`sb_set` writes each one where its meta says its hover lives, and says so when that is not the
state slot.

| Call | Lands in | Rendered as |
| --- | --- | --- |
| `state:"hover"` on most elements | `states.hover` | `@media (hover:hover){#self:hover{…}}` |
| `state:"hover"` on a `button` | `config.stateHover` — flat, **base-only** | the button's own `:hover` rule |
| `state:"hover"` on a filter, `text-dataset`, or a satellite (`tab-item`, `quantity-button`…) | `states.hover` | that element's own skin, or its OWNER's |
| `state:"parentHover"` — universal on every element | `states.parentHover` | `@media (hover:hover){#parent:hover #self{…}}` |

**The card effect every storefront ships** is rows one and four together: hover the card, and
the image zooms while a quick-add button appears.

```
sb_set ds_card style base:true state:"hover"       { boxShadow: "0 8px 24px #0002", transform: "translateY(-3px)" }
sb_set img_1   style base:true state:"parentHover" { transform: "scale(1.05)" }
sb_set btn_add config                              { revealOnHover: true }
sb_set btn_add style base:true state:"hover"       { backgroundColor: "<darker accent>" }   # → config.stateHover
```

**`parentHover` hangs off an ANCESTOR BOX — by default the nearest one, and `sb_set` tells you
which.** `specials.hoverHostDepth` (base-only, 1-based, nearest-first) picks a wider one: the
moment somebody groups a few things inside a card, the nearest box becomes the group and
"hover the whole card" needs depth 2. A depth past the end of the chain CLAMPS to the
outermost box rather than going dead, and the result says when it did. Three structural cases
give it nothing to key off — `sb_set` refuses each by name rather than storing a rule that never matches: a SATELLITE
(it hangs off its owner's config and renders no element to name), a direct child of ROOT (the
pointer is inside the page whenever it is inside the window), and an orphan.

**`config.revealOnHover`** hides an element until the box around it is hovered — compiled to
opacity + visibility + pointer-events, never `display`, so it can transition and never resizes
the card under the pointer. It needs the same host and is refused without one: the platform
emits neither half, and the element would simply stay visible.

**Every hover rule sits behind `@media (hover:hover)`.** On a touch screen `:hover` latches, so
a device with no pointer matches neither half of a reveal and the element is simply visible.
Never put anything a shopper must reach behind hover alone.

`hidden: true` is the one config key a hover state translates (to `display: none`), and only
`true` — the same contract the stuck state has.

One element is known broken upstream: `product-image-list` declares `storage: 'node'`, so its
hover belongs in `states.hover`, and measured on 2026-09-09 nothing compiles it. `sb_set`
writes it where the meta says and warns.

---
### Pinning, and the `stuck` state

`position: sticky` changes nothing observable when it engages — CSS has no `:stuck` — so the
platform toggles one class (`wb-stuck`) on the pinned element from a runtime island and
compiles every rule written for the pinned look against it. That makes `stuck` **the one
state with a precondition**, and three separate silent failures around it:

| What you write | What happens without the guard |
| --- | --- |
| `state:"stuck"` on a node with nothing pinned | The renderer emits no rule at all (`render/css.go` compiles stuck CSS only under a stuck host). Stored, saved, published, never painted. `sb_set` refuses it and names the node to pin |
| `position: "sticky"` alone | Half-works. Measured in Chromium by the platform: a pinned section with no `z-index` is painted OVER by any `position: relative` element in a later section the moment it scrolls past. `sb_set` seeds `top: 0px` and `zIndex: 10` with it, exactly as the inspector does, and never over an answer you gave |
| A sticky node under an ancestor that clips | Sticky resolves against its nearest **scrolling** ancestor, so `overflow: hidden\|auto\|scroll\|clip\|overlay` above it becomes that ancestor and the node pins inside a box that never scrolls. `sb_set` warns naming the ancestor — in the dry run too — and `sb_review` reports it as `sticky_blocked` |

A **descendant** styles itself through the host: the rule compiles to `#host.wb-stuck #self`,
so a pinned header can shrink its logo and hide its tagline without either child knowing what
pinned it. Pin the section, then write `stuck` on the children.

```
sb_set hd_1 style base:true { position: "sticky" }      # seeds top:0px, zIndex:10
sb_set hd_1 style base:true state:"stuck" { boxShadow: "0 2px 8px #0002" }
sb_set logo style base:true state:"stuck" { height: "24px" }
sb_set tag  config      state:"stuck" { hidden: true }   # the ONE config key a state translates
```

`hidden` is the only config key the stuck state turns into a declaration (`display: none`),
and only `true`: `false` would need `display: revert`, which rolls past the element's own CSS
to the UA default. To stop hiding something, remove the override. `fixed` counts as pinned
too — "the moment the page has scrolled past where it would have been" is the same design —
but it is not seeded, because it arrives as a deliberate placement. `config.stuckAfter` (px of
page scroll, per breakpoint) overrides when the island decides the element is stuck — it is
the closest thing here to "restyle after N pixels of scroll", and `sb_set` refuses it on a
node that cannot pin, and refuses a value no scroll position can satisfy, because the
renderer emits the threshold for neither and falls back to the automatic answer without
saying so.

---

# Installing (`sbuilder-mcp install`)

```bash
npx -y sbuilder-mcp install --token wbk_… --api https://your-host
```

Writes this server into every agent client on the machine — Claude Code, Claude Desktop,
Cursor, Windsurf, VS Code, Codex. `--client cursor,codex` names them; `--dry-run` rehearses.

| Behaviour | Why |
| --- | --- |
| **Merges** into the existing file | Those files hold other people's servers. A whole-file write is the difference between installing one and deleting somebody's setup — and they would find out the next time they reached for a tool that had quietly gone. |
| Copies what it replaces to `<file>.sbuilder-backup` | The undo, named in the output. A config writer that changes a file without saying where the old one went leaves you with nothing to reach for. |
| **Refuses** a file it cannot parse | A config with a trailing comma is far likelier than one worth discarding, and it is the very thing you need to fix it. |
| Idempotent | A second identical run writes nothing and leaves no backup behind. |
| One broken client never stops the others | A bad Cursor config is no reason to leave Claude Code unconfigured. The report says which is which. |
| Writes the **key** alone when you have one | A key opens everything the agent does day to day. Putting an account password into six config files to buy a few account-level calls is a bad trade to make on someone's behalf. |

## `sb_review` — what a visitor would see

Distinct from whether the page saves: a perfectly storable document can publish as an empty
box. Returns `{ page, findings, fixes, findings_notice? }`, in document order. `page` is the page
it reviewed; pass `page_id` to refuse any other — a client can deliver a batched `sb_page_open`
AFTER the review, which then reviews the previous page.

**Free address.** A shop that lives only on the shared host does not render `custom-code`,
`code-component` or app blocks. `sb_review` lists them under `free_address` with the fix (add an
own domain, or use native elements); `sb_add` says it once per process, and so does `sb_function`,
because `/_wb/fn/*` answers only on an own domain. The tools know it from the open page's preview
link having a path, and stay silent when there is no page open or the link cannot be minted.

**The platform reviews it too.** Beside its own checks, `sb_review` sends the open document to
`POST /api/sites/{siteId}/ai/review` (platform v1.0.522; report-only, nothing is written) and
merges what it finds into the same lists, deduped by code + node id. Every finding carries
`source`: `local`, `server` or `both`. A key without `pages.write` (403), a platform without the
endpoint (404) or a failed call leaves the review local-only and says so in ONE line,
`server_review` — the local findings are always listed:

| Code | The defect |
| --- | --- |
| `empty_page` | Nothing on it — publishes blank. Also a page holding ONLY the shared header and footer: the body between them is blank (an unseeded `contact` or `error` page) |
| `missing_node` | A parent naming a child the document does not hold. The renderer walks to a hole, and the platform refuses every save until it is gone — reported here rather than thrown, because a review runs on a document that is already damaged and that is exactly when a caller needs one |
| `dead_nav` | A sole navigation click with no `specials.href`. A renderer reads `node.events` NEVER: `EventAttrs` emits no `on:click` for one, assuming the href made it an anchor. So the control renders, publishes, and does nothing when a shopper clicks it |
| `empty_container` | A section holding nothing — an empty band |
| `placeholder_content` | Still the copy the element ships with ("Enter your text here"). Not `form-link`, whose seed is real copy |
| `empty_text` / `missing_media` | An element left blank — empty space, or a broken image. Copy in `textHtml` counts (the renderer prefers it), and so does a `form-link`'s `linkText` |
| `static_in_dataset` | An element inside a repeater that renders only what the document authors — the same picture on every product card, or a product name typed into the card's heading. Not raised for an icon-only control, a generic label ("Thêm vào giỏ", "Xem nhanh") or a control whose click is about the record (quick view, wishlist, a purchase binding, a bound link) |
| `unbound_dataset_element` | A dataset element with no binding at all — it waits for a bound special nothing writes |
| `dead_binding_source` | A source the renderer never provides — shows the placeholder forever. A `record.*` source counts only as `record.fld_<16 hex>` / `record.html.fld_<16 hex>` / `record.money.fld_<16 hex>` / `record.(money.)agg.<key>` / `record.(money.)ref.<fld>.<fld>` / `record.id` / `record.url`, and only the html form into `specials.boundHtml` |
| `card_source_unset` | A `dataset-block` naming no `config.datasetSource` inside a non-product list — it binds `product.url`, which never resolves there, so the published card is not clickable. Fix: set the list's source on the card (`sb_add` now does this itself) |
| `record_list_unsourced` | A `list-dataset` with `datasetSource: "record"` and no `config.recordCollectionId` — no rows are fetched, a visitor sees only the empty state |
| `look_no_card` | A part of a look with no look to read. The NEAREST list above it decides, because each list hands its cards its own row: a `look.*` binding, a list of pieces (`collectionType: "look_items"`) or a "Buy the look" button belongs in the card of a look list (`datasetSource: "look"`), and a piece number inside the list of pieces. It shows nothing, or the click buys nothing |
| `focus_panel_dead` | A `focus` list whose `config.focusPanelId` lifts nothing out, because the id is not a DIRECT child of the list's card. The panel stays inside every card |
| `hardcoded_dataset` | A `custom-code` script carrying ≥4 flat records with one key set (`const DATA = {hotels:[…]}`) — a data table kept in code; move it to a Collection + record list (maintenance) |
| `record_option_invalid` | A choice field with `optionSource: "record"` naming no collection, a label that is not a field ID, or a parent that is not a record-sourced `form-select` — it shows only its placeholder or never narrows |
| `record_aggregate_invalid` | `config.recordAggregates` malformed (the list publishes EMPTY), or a `whenNone: "hide"` aggregate on a list with no empty state |
| `estimate_invalid` | A `form-estimate` with ≠ 1 record term, or a term/rule naming a node that is not a field of the right type in this form — no total, or a skipped stay rule |
| `tag_filters_share_key` | Two tag filters (not `event`) with DIFFERENT values aimed at the same list write the same URL key — `f.tag`, or one `f.tag.<filterGroupKey>` — so their values share ONE match mode: OR returns products with a value from either, AND empties the shelf on two values of one. Give each its own `specials.filterGroupKey` (`cpu`, `vga`, `ram`): values OR within a group, groups AND |
| `filter_no_rows` | A filter or sort control (not record, not the `auto` mode, not a price filter with `filterRanges`) with no enabled `filterValues` — a select opens onto an empty panel, a filter renders nothing. A `select` with no `filterSource` counts as a sort. `sb_add` now seeds a sort select's six product orders; re-set `filterSource` to re-derive |
| `record_filter_invalid` | A filter/sort control aimed at a record list whose axis is not a field ID, whose targets are not record lists of one collection (or include a relation list), whose behaviour is not `filter`, or whose sort values are not `<fieldId>_asc|desc` — it narrows nothing or empties the list |
| `record_relation_unset` | A record list nested in another record list's row with no `config.recordRelationField` — every parent shows the same rows |
| `record_relation_orphan` | `config.recordRelationField` set on a list with no record-list row above it, or not a `fld_…` ID — it only ever shows its empty state |
| `record_relation_no_empty` | A relation list with no `config.emptyStateId` — a parent with no children renders placeholder cards |
| `record_field_unset` | A record tile (`text-dataset` / `collection-media` with `datasetSource: "record"`) whose `config.recordField` is empty or not a `fld_…` ID (or `agg.<key>` / `ref.<fld>.<fld>`) — a field KEY binds nothing; it renders its placeholder on every row |
| `href_params_invalid` | `specials.hrefParams` entries the renderer drops — a name outside `^[a-z][a-z0-9_]{0,23}$` (and not a filter key `f.record.fld_…[~<node>]`) or reserved (`lang` `s` `t` `lesson`), a duplicate, a source other than `record.id` / `record.url` / `record.fld_…`, more than 8 — or an `href` that is not a same-site path, which never gets params |
| `href_params_unresolved` | `hrefParams` on a node in no record-list row and not on a record page — nothing supplies a value |
| `href_params_stranded` | `hrefParams` the renderer does not apply: the click is not ONE Open page / Go to URL action, or the node is purchase-bound |
| `record_favorite_invalid` | A `toggle_record_favorite` heart outside any record row / record page, or a `show_record_favorites` tab whose `targetId` is not a non-relation record list or whose `view` is not `favorites` / `all` — it does nothing |
| `dead_binding_field` | A binding field outside `specials` — stored, published, and ignored |
| `duplicate_binding_field` | Two or more bindings write the same field and an earlier one can never render. The renderer applies them in order, skips a source the context lacks, and the last source the context resolves wins — so only a binding under a later ALWAYS-present source of the same context is dead; the problem names it and the source that shadows it. A chain whose later source is present-only (`product.summary`, `product.tags`, a rating, `product.id`, `product.variations`, the site's contact/address/social/policy fields and `site.money`/`site.timezone` — not `site.name` or `site.currency`, which are always there — `record.*`; `PRESENT_ONLY_SOURCES`, read off the platform's `binding.ts` and cross-checked against `scope.go`) or from another context is a fallback and is silent. `sb_bind` on that field replaces the binding and drops the duplicates |
| `unknown_element` | A type the catalog does not know; run `npm run codegen` |
| `unlinked_form` | A `form` naming no form — composes nothing and publishes an EMPTY BOX. The platform stays deliberately quiet about this one |
| `link_colour` | An `<a>` in a BUTTON's `specials.textHtml` with no inline `color` (`background-color` / `border-color` do not count): a button styles no `<a>`, so it renders the browser's default blue `rgb(0,0,238)`. A `text` or `heading` is never flagged — since platform v1.0.187 their links inherit the text colour, underlined, so no inline colour is needed there. Fix: `<a href="…" style="color:inherit">`, or drop the inner link and give the button its own `href`. `sb_add` / `sb_set` warn the same as `link_colour` |
| `default_font` | A node still holding the OLD literal seed font `"Inter"` — elements now seed `var(--wb-ts-<slug>-family, Inter)` (platform v1.0.187), so a bare `"Inter"` equal to that var's fallback is a node created before the change — while the site theme's `<slug>` text style is another family; it renders in a typeface nothing else uses. A `var(--wb-ts-…)` is never flagged, nor a literal on an element that seeds no font. `sb_review` only, only on a site theme (the starter is Inter), and silent when any breakpoint sets its own `fontFamily`. Fix: set `fontFamily` at base to the element's seed var the problem names |
| `default_seed_copy` | A seeded satellite still carrying the PLATFORM's own English copy — a repeater's empty state saying "No products yet" in `#171717` ink. Only ever visible when the list is empty, which is why nobody writes it. Also, from `sb_review` only (it reads the site's locale): a store seed's English line ("Add To Cart") on a Vietnamese site, naming the Vietnamese |
| `example_copy` | A built-in layout's example copy never replaced — "Tiêu đề chính", "Lợi ích một", the picture-slot sentence addressed to the agent, and invented CLAIMS ("1.000+", "4,9/5", a testimonial signed by a stranger). Derived by building every pattern, minus a short list of labels usable as they stand ("Mua ngay", "Xem tất cả"). `sb_template_use` says how many it just placed (`copy`) |
| `invisible_text` | Text or a button whose LITERAL colour has under 1.5:1 contrast with the nearest literal fill under it — present in the HTML, unreadable on the page. Silent when either side is a theme var |
| `demo_variant_options` | A `product-variants` still carrying its seeded Color Red/Green/Blue, Size S/M/L. That authored config is the platform's fallback for a product with no option axes, so every simple product offered options that do not exist. Clearing it (`config.attributes: []`) leaves products WITH options showing their own — measured |
| `form_fields_flush` | A `form` / `form-segment` / `form-step-nav` stacking its fields with no `gap`, so each label reads as belonging to the control above it. Distinct from `config.fieldStackGap`, the smaller label-to-control gap INSIDE one field |
| `dead_menu_link` | A menu entry with no `href` — the renderer reads `specials.menuItems` and never `menuId` |
| `extra_repeater_child` | A repeater holding more than the one child it clones per record; the rest never appear |
| `sticky_blocked` | A pinned node under an ancestor that clips its overflow. Sticky resolves against its nearest SCROLLING ancestor, so that one becomes it and the node pins inside a box that never scrolls. It does not move, and nothing reports it. `key` names the ancestor to fix, not the node |
| `order_goes_nowhere` | A page that totals a cart and carries a form, with nothing on `form:success` to send the shopper anywhere. The order is created and the page stays put, every total now reading 0 because the cart was just emptied — a completed order that looks like a failed one. The form record's own `afterSubmit: { action: "redirect", pageId | url }` does navigate (the platform stamps it as `sentRedirect` and follows it after the `form:success` chain), but a `pageId` whose page is unpublished silently falls back to the message, and this check reads only the node's events — so the `form:success` event is the fix it recognises. Only an `order` form counts when the site's form list says what the form is, and the cart drawer's own total (an overlay on every page) never does — so a login page is not a checkout |
| `hover_dead` | A hover stored in `states.hover` on an element that keeps its hover somewhere else — a `button` keeps it in the flat `config.stateHover` map its own renderer compiles. Stored, published, painted by nobody. Every site this server built before it learned the difference carries these |
| `hidden_desktop_dead` | `responsive.desktop.config.hidden` is present — where `sb_set` wrote a desktop `hidden` before 0.98.6. Nothing reads it (`render/css.go` hiddenAt reads base for desktop), so the node shows at ≥1440px unless base `config.hidden` is set. Fix: `sb_set` `hidden: true` (lands at base) or `unset: ["hidden"]`; either clears the dead slot |
| `stuck_no_host` | A `stuck` override on a node with nothing pinned above it. `render/css.go` emits stuck CSS only under a stuck host, so the styling is stored, saved, published and never painted. Usually a host that was un-pinned later, or an import |
| `no_h1` | The page has headings and none is an `h1`. Every `heading` ships as h2 (`specials.htmlTag`), and `text` / `text-dataset` take the same key, so a page built here — and every page the platform seeds — has no main title for a search engine or a screen reader. Nothing on the canvas shows the tag. Named on the page's OWN first heading — a shared header's brand line is skipped, by either stamp (`globalRef`/`globalId`); put the h1 on the one the page is about, once. Never in a form document — the page embedding the form owns the h1 |
| `invalid_action` | A stored event whose action the element does not offer on that trigger (a purchase-bound button offers only `bindingEvents`). Stored, never fires |
| `action_missing_target` | `go_to_url` / `open_page` with no `payload.url` (no renderer resolves a page id), or `popup` with no `payload.id`. The click does nothing |
| `no_data_context` | A record-bound element (`product.*`, `category.*`, `article.*`, `course.*`) outside any repeater and any pin, on a page type that supplies no such record. It renders its placeholder for ever. Inside `cart-order` > `cart-item` a node bound to `product.title`/`image`/`price` (or the row's `quantity-dataset`) is supplied — those are the keys each cart line drives; any other `product.*` there (`product.description`, or `product.priceCents` alone, which no row directive carries) still fires. A `record.*` binding is supplied only when its NEAREST `list-dataset` has `datasetSource: "record"`, on any page type (`key: "record"`) |
| `unread_value` | A stored config/specials value outside the renderer's vocabulary, at base or any breakpoint. It publishes as the fallback with no error |
| `unknown_icon` | A stored icon key (`icon` `specials.name`, `button` `specials.icon`, `list-dataset` `config.listNavIcon`, …) holding a name the icon manifest lacks. It publishes the default star or no icon; the problem names the nearest real ones |
| `custom_code_native` | **`severity: "maintenance"`** — a `custom-code` block that is mostly markup a native element covers (form, heading, image, button, link list, YouTube/Vimeo/Maps iframe). Advice only: it works, but cannot be edited in the inspector, ignores the theme and is invisible to `sb_review`. Third-party scripts and unknown embeds are never flagged |

Findings carry `severity` only when it is not an error: `maintenance` (works, but hard to edit
or drifts) or `permission` (blocked by credentials or scope). Maintenance findings come back
separately under `advice`, sharing the `fixes` map, and never withhold the clean verdict:
`sb_review` reports `findings: []` and its verdict when everything left is advice.
`custom_code_native` never flags a third-party form posting to another host (a Mailchimp or
Klaviyo embed) — a native form cannot post there.

The two dataset codes exist because the obvious advice is wrong inside a repeater. An
`image` in a product card renders `specials.src`, so setting it puts ONE picture on every
card and the product's own photo can never appear; the fix is a different element —
`collection-media`, `text-dataset`, `pricing-dataset` and the rest, read out of the Go
renderers at codegen time as the elements whose renderer reads a `bound…` special. A bound
element with an empty authored value is finished, not unfinished, and is not reported.

Each finding is `{ code, nodeId, type, problem, key? }` — `key` where the fix names a
specials key. **`fixes` is a legend**: one template per code present, with `<id>` and
`<key>` to substitute, so twenty placeholders cost one sentence rather than twenty copies
of it with a different id in each (measured at ~270 chars a finding). `findings_notice` is
the directive that says these are defects rather than suggestions — the sibling
`webcake-landing-mcp` records in its own source that without one, models read warnings as
advisory noise and save anyway. It comes with the first non-empty result in a process and is
absent after. An empty review is `{ findings: [], verdict }`.

The last three are render rules a perfectly storable document can break. `form`
seeds `formId: ""` and forms compose on the RENDER path only, so an unlinked form
looks identical on the canvas and is the DEFAULT outcome of `sb_add`; `menu` seeds
one entry whose `href` is `""`, so a freshly added menu publishes a nav that leads
nowhere; and `list-dataset` clones `Data.Nodes[0]` alone. `sb_add` and `sb_move`
now REFUSE a second child into a repeater (a reorder within it is still fine), so
`extra_repeater_child` only appears for documents this server did not write. The
list of first-child-only elements is generated from the renderers, because
`dataset-block` is a dataset container too and renders all of its children.

Findings ride along with `sb_page_open` and `sb_look` in exactly this shape. Overlays and
the inside of app blocks are skipped: their placeholders are not this page's to fix.

`node_id` frames one element — a designer does not judge a card by looking at the whole
page, and a full-page shot of a long storefront makes one card a few pixels tall. The clip
comes from the same measurement pass the boxes do, so what is framed is exactly what
`sb_set` addresses. A node that is not on the rendered page, or that renders with no size,
is **refused by name** rather than answered with the wrong picture.


**And the site's language, once per site per process**, under `site_language`: when the page's
copy is Vietnamese (letters only Vietnamese writes — ă ơ ư đ and the dot-below / hook-above
tones, never French â ê ô) and the site's `locale` is not `vi`. `<html lang>` is served
from the locale, so the page is read aloud and indexed in the wrong language, and nothing on the
page shows it. The fix it names is `sb_theme locale:"vi"`. The reverse (English copy on a `vi`
site) is never warned: one page of product and brand names is not evidence of a wrong locale.

**And whether the site has looks to show**, under `looks`, only when the page holds a look list. It
speaks when the site has no published look (visitors see the empty state), and when a `focus` list
has one or two (it needs three for a neighbour on each side and to go round). It is silent with
three or more, with one or two in any other layout, and when the looks cannot be read. It is not a
finding, so it can stand beside a clean verdict.

**And what stands between this store and a paid order**, under `store_gaps`, with a
`store_notice` said once per process. These are the platform's OWN readiness rules, and they
live only in the editor (`editor/src/editor/storeReadiness.ts`) — no API exposes them, so an
agent that never opens the editor is blind to every one. A four-page storefront built
entirely through these tools reviewed clean, published and rendered correctly; the editor's
publish panel then listed five gaps.

| `id` | What it means |
| --- | --- |
| `checkoutPage` | No PUBLISHED page of the `checkout` type. /checkout routes by type, so the cart's Checkout button 404s |
| `payment` | No live gateway — nothing but cash on delivery, and an online order dead-ends |
| `productPage` | No published `product` page, so every link out of a product card 404s |
| `shipping` | No delivery option: the checkout's select is empty and every order ships free |
| `categoryImages` | Product categories with no `image` while the open page (or a shared section) shows a `collection-media` tile — it drew `<img src="">`, a broken-image icon, until web_builder PR #118 (74ca59dd2); now the grey placeholder — still not the category. Fix: upload, then PUT the category back with `image` (`merge:true`) |
| `productImages` | Active products with no `images`: every card, cart line and product page shows the platform's grey placeholder (`render/nodes/image/html.go`, no src → `ImagePlaceholder`). Fix: `sb_media_upload`, then PUT the product back with `images: [url, …]` — first is the primary |
| `cartTrigger` | Nothing opens the cart on its own; a shopper who closes the drawer cannot get back |
| `mergedAuthPage` | A page other than `/account` carries two or more different ACCOUNT forms (login, register, forgot …). Silent on the `account` page: the platform sends both jobs there — a members-only page redirects to `/account`, and a form-link to the login/register page type with no such page lands there. Fix: one page per form (`sb_store action:"form"` with `page_name`), or move them into a `tab` on `/account` |
| `siteChrome` | Two or more pages and NO global section, so each page carries its own header and footer. Changing the menu is one edit per page, the copies drift, and a visitor meets a slightly different site on every click. Asked of every site, not only a store — it is the one question here that is not about money |
| `siteFooter` | Two or more pages, shared chrome exists, and none of it is a `footer` — every page ends at its last section, with no policy links, contact or copyright line. The footer is an opt-in flag on the chrome flow, so this is the default shape of a site built here. Fix: `sb_store action:"chrome" footer:true` |
| `homepage` | No PUBLISHED page carries `isHomepage`, so "/" answers 404 while every page on the site is reachable by slug. `draft: true` when the home page exists unpublished. Fix: `PATCH /api/v1/pages/{id}` with `isHomepage: true` (it moves the star and clears the slug), or `sb_page_create` with `is_homepage: true`, which adopts the one the site has. Silent when the list did not carry the flag |
| `unreachablePage` | A published content page that no menu item (by page id or url, any depth) and no `href` in the shared header/footer, on the open page, or in the body of any other published page points at — a `menu` node's own snapshot rows included; the other pages' documents are read only when a candidate exists. The address works and the sitemap lists it; no visitor arrives but by search. Never the home page, a draft other than the OPEN page (judged before its first publish), an entity template, or a page with `settings.noIndex: true` — the sitemap leaves those out (`page/sitemap/sitemap.go`), so an unlinked one is a deliberate landing page. Fix: append `{ label, link: { type: "page", pageId } }` to the site menu (`GET`/`PUT /api/sites/{siteId}/menus`), or link it from the footer; a page kept out on purpose: `sb_page_update seo {noIndex: true}`. Silent when the menus or the shared sections were not read |
| `cartDrawer` | Something opens the cart but the site has no cart drawer, so it opens nothing. Fix: `sb_store action:"cart"` |
| `cartDrawerLanguage` | The cart drawer still carries ANOTHER locale's seed words (exact match against the editor's per-locale seeds, e.g. "Your cart" / "Checkout" on a `vi` site) — a store made before the drawer was seeded in the site's language. Text the merchant edited never matches. Asked of every site. Fix: open a page of the site, then `sb_store action:"cart" relocalize:true dry_run:false` |
| `cartDrawerThumbnail` | The cart drawer's line thumbnail is a GALLERY (feature image plus thumbs strip) in a 64px line — a drawer seeded before the platform fixed its seed. Asked of every site. Fix: open a page of the site, then `sb_store action:"cart" relocalize:true dry_run:false` |
| `cartCount` | Something opens the cart but nothing shows what is in it. `cart-count` is opt-in because `open_cart` is an ACTION any element can carry, so a site built with these tools never gets one: a shopper adds an item, sees a toast fade, and then no evidence anywhere that their basket is not empty |
| `pageSeo` | Published content pages — and the OPEN page while still a draft, so the review before a first publish catches it — (`page`, `about`, `contact`, `policy`, `faq`, `blog`) whose `settings` carry no `title` or `description`. Each serves the SITE NAME as its `<title>` and no meta description, so a search result cannot tell them apart. Entity templates get theirs merged from the entity; error/maintain have no address. Fix: `sb_page_update` with `seo: {title, description}` — it reads the page and merges, because `settings` replaces wholesale on the platform. Silent when the page list did not carry `settings` |
| `articleTemplate` / `blogCategoryPage` / `coursePage` / `brandPage` | The site has articles, blog categories, courses or product brands (counted from their own lists; brands from `GET /product-brands`) and no PUBLISHED page of type `post` / `blog` / `course` / `brand`. `/blog/{slug}`, `/blog-categories/{slug}`, `/courses/{slug}` and `/brands/{slug}` each resolve through that type's template (`storefront/entityroute.go`), so every such link 404s. `draft: true` when the page exists unpublished. For `course` and `brand`, which `sb_page_create` opens empty, the fix says to publish it WITH content — an empty entity template answers 500 at every one of its URLs. Silent when the count is zero or unread. Blog TAGS have no storefront route, so nothing is asked of them |
| `categoryScope` | The open page is the shared `category` template and every product repeater on it is pinned to ONE named collection (`collectionType: "collection"`), so every `/collections/{slug}` shows that one. Since the platform scopes a category template itself, `all_products` / `page_collection` follow the URL and a shared template is correct — no page per category is needed |

Each gap carries `draft: true` when the page EXISTS but is unpublished, because "publish the
one you made" and "create one" are different jobs. Ordered most-blocking first.

Five extra GETs pay for this (pages, payment-gateways, shipping-methods, global-sections, menus) and
none of them can fail the review: a fetch that fails leaves that rule **silent** rather than
reporting a gap the store may not have. A warning that fires on a correct store is one the
reader learns to ignore.

**Contrast against the theme (TTG gap #65).** With the SITE theme read, `invisible_text` (< 1.5:1)
and `low_contrast` (< 3:1) resolve a band's PRESET ground and a node's preset ink, inheriting up
the tree, so white type on `container-section`'s ground is reported. One side must be authored on
a node — theme against theme is the theme's design — and a picture ground is left to `sb_look`.

**`placeholder_link` (TTG gap #71):** a `specials.href` of `"#"` goes nowhere.

**Shared masters (TTG gap #69).** A finding inside a global section carries `global: true` and is
said ONCE per process, not on every page and every call. `hidden_desktop_dead` is `maintenance`
when the dead value already matches what renders.

## `sb_media_list` / `sb_media_upload`

**`paths: string[]` uploads several local files in one call** — stocking a catalogue was 31
calls of one `path` each. Each file is its own upload through the same local-file guard as
`path`, so a refused or failed file lands in `failed: [{ path, why }]` beside the ones that
went in, and the batch carries on. The answer is compact — `uploaded: [{ name, url, width,
height }]` — and `dry_run` still defaults to `true` (`would_upload` lists the paths).

**It can also SEARCH for one.** `query` returns real photographs, each with the description its
photographer wrote — "Cute child wearing a black t-shirt and hat standing near a doorway" — and
`pick: <id>` uploads the one you chose into this site's library. It never uploads an unread
result: rule 7 records what a keyword glued into a URL returns (`loremflickr` answered
"kids,clothing" with a cat statue), and the fault was never stock photography but that nobody
looked. `orientation` asks the search for the SHAPE, which is far cheaper than cropping
afterwards.

**`pick` also takes SEVERAL — `pick: [8633662, 35993723, …]` — and that is how a site this
server just built gets its pictures.** A new site's library is empty, so every picture slot in
every layout pattern is a sentence until somebody fills it; one search answers with eight
photographs and `sb_gallery` wants six of them, which at one pick per call was twelve round
trips for one band. Taking several does not weaken rule 7: what that rule protects is that
somebody LOOKED, and reading eight descriptions and choosing six is the same act of choosing as
reading eight and choosing one. No `pick` still uploads nothing.

It is **not atomic and does not pretend to be** — each photo is its own upload, so the answer
carries `uploaded` and, when anything went wrong, `failed` with the pick and the reason. A
partial *pick* is different and is refused whole: naming an id the search did not return uploads
nothing at all, because delivering half a set leaves the caller to work out which slots they can
still fill. One pick keeps the single-photo answer it has always had.

**The provider key is the PLATFORM'S, not this server's.** The search is
`GET /api/sites/{siteId}/images/search`, a rotated pool of Pexels keys behind the credential this
server already holds — so no second secret in every install, no quota shared with another
product, and one place for an operator to add a key (`PEXELS_API_KEYS` on the server). Pexels
because its licence is free for commercial use with attribution appreciated rather than required,
so a storefront can carry a photograph without printing a credit line nobody asked for; the
photographer comes back anyway.

An operator turns it on by adding a key in the admin Settings area (**Pexels keys**) or by
setting `PEXELS_API_KEYS` on the server. Several keys are walked round-robin — that provider
rate-limits per key, so each one added is another share of the limit — and a key it refuses sits
out for five minutes and comes back.

**When the platform cannot search, this client does not try to.** There is no fallback provider
here on purpose: one would put the very key the platform exists to hold back into every install.
The answer is an instruction instead — find a photograph by your own means and pass its URL, and
the platform fetches it server-side exactly as it would have.

`sb_media_upload` is the **only** way to add an image. The endpoint takes multipart
(`file:formData/file`), and `sb_api_call` JSON-encodes every body — so reaching it that way
sent JSON to a multipart handler and got a rejection nothing could act on. A page with no
images is not a designed page, so this was the gap between laying a page out and finishing
one.

Takes a local `path` or a `url` to fetch. Returns the asset with its URL and the exact
`sb_set` call that puts it on a node. `sb_media_list` first — reuse what the store already
has before adding another copy.

Errors say which side failed: an unreachable `url` is `source_unreachable`, not a blamed
upload.

### Layout defects, measured on the render

`sb_look` also reports what only exists once the browser has laid the page out — things
reading the document cannot find:

| Code | Measured |
| --- | --- |
| `off_canvas` | Content past the viewport; on a phone it also drags a horizontal scrollbar across the page. A `visibility:hidden` box still lays out, so a CLOSED absolute dropdown panel or reveal-on-hover child that overhangs is reported here too ("Hidden, yet still laid out"). A card waiting in a track that scrolls sideways (a carousel) is not reported, as long as the track itself is on the screen and scrolling it can show the card whole; what an `overflow:hidden` box cuts off still is, because nobody can scroll to it |
| `wider_than_viewport` | A `fixed`/`sticky`/`absolute` box overhanging the viewport by more than 1px, with its width against the viewport's — a 400px fixed panel on a 390px phone. The platform's static CSS caps the cart and menu drawers at `max-width:100%` (v1.0.187), so an open drawer at the viewport's width is silent; one still reported carries its own `maxWidth` that outranks the cap. The fix is `maxWidth: "100%"` at mobile. A hidden box (`visibility` not `visible`) inside a `fixed` layer is never judged, so a closed drawer parked off-screen is silent; a hidden box elsewhere still widens the page and is `off_canvas`. `aria-hidden` hides nothing from the eye and is not read. A box waiting in a sideways-scrolling track is skipped, as for `off_canvas` |
| `text_too_small` | Body text rendering under 12px, only where text actually shows |
| `overlap` | Two elements on top of each other — nesting, a pixel of rounding, and a box inside a `fixed`/`sticky`/`absolute` layer against one outside it (a floating CTA over whatever is under the viewport corner) are not counted; two boxes inside the same layer still are. A card in a sideways-scrolling track counts only for the part the track shows |
| `title_bar_stranded` | A heading with one action beside it, the action well short of the row's right edge — side-by-side only; a row or heading that declares `center` is skipped |
| `title_bar_offcenter` | The same pair, the action's centre off the heading block's |

Each carries the **widths** it happens at, because that is most of the diagnosis: fine at
1440 and broken at 390 is a responsive failure, not a broken element. They arrive as
`layout`, with `layout_fixes` as the legend and `layout_notice` — measured, not read off the
document; fix at the breakpoint named — the first time in a process. None of the three is
present when nothing was measured, or when `node_id` frames one element — except a `node_id`
inside an overlay (the cart drawer, a menu drawer, a pop-up): `sb_look` opens it, and that
overlay's own subtree is measured open.

It does not judge taste. Whether a hero reads well is not measurable, and pretending
otherwise would spend the agent's attention on what it cannot know.

**A site's own font.** `sb_media_upload` takes a `.woff2`, `.woff`, `.ttf` or `.otf` file
(the platform accepts fonts by extension). Wire it the way the editor's font settings do:
1. `sb_api_call` `POST /api/sites/{siteId}/fonts` `{name, source:"upload"}` creates the family.
2. `PUT …/fonts/{groupId}/files` `{weight, url, format, sizeBytes}` fills one slot. `weight` is a
   slot key: `thin`, `light`, `regular`, `medium`, `semibold`, `bold`, `extrabold`, `black`, each
   also as `<key>_italic`. `format` is one of `woff2`, `woff`, `truetype`, `opentype`.
3. Use the family by its NAME: site settings `fontFamily` or a theme text style. The renderer
   looks for an uploaded group of that name before it falls back to Google Fonts.

## `sb_import`

Read a page from any public URL and add its structure and content to the **open page**, as
real elements dressed in **this page's** tokens.

**Public `http(s)` addresses only**, here and in `sb_import_site`. `file://`, `localhost` and
private networks are refused, and so is a page that redirects to one. A link whose scheme is not
`http`, `https`, `mailto` or `tel` (`javascript:` above all) is dropped: the button arrives
without it.

| Arg | Type | Notes |
| --- | --- | --- |
| `url` | string | The page to read |
| `site_id` | string? | Falls back to `SB_SITE` |
| `max_sections` | number? | Default 24 |
| `max_images` | number? | Default 24 — every image is an upload |
| `max_nodes` | number? | No cap by default — bounds the whole import if given |
| `upload_images` | boolean? | Copy images into this site's media library, default **true** |
| `dry_run` | boolean? | Defaults to **true** — returns what was found |

**No node cap by default.** The old ceilings — 300 here, 400 inside `capture()` itself — were
truncating ordinary dense pages, not guarding against pathological ones: a 2,400-product shop
home measured **19% coverage capped, 100% uncapped**, at 2,095 captured nodes (2,680 built
specs, ~420 KB, 2.4s). The walk is over a finite DOM, so an absent ceiling cannot run away; a
caller who wants one still gets it by passing `max_nodes` — omitting it is the only way to ask
for none. **More nodes is not simply better, though.** A shop's product grid arriving as
hundreds of static tiles is content that cannot sell anything — no price, no stock, nothing
bound to the catalogue — and belongs in a repeater bound to the catalogue instead
(`list-dataset` / `dataset-block`), not as literal nodes. Look at a dense import before
publishing it; that judgement is now the caller's, not a ceiling's.

**Layout is kept where the source actually declared one.** A container that lays its
children out — `display:flex` or `grid` — with two or more of them becomes a real row, and
the row carries a **mobile stack** because nothing catches a too-narrow column for you: the
columns shrink, no box overflows, and `measure` stays silent while a photo becomes a sliver.
A `<div>` that merely wraps is flattened, because it is not a design decision. A row is
capped at **12 columns** — past that the container is the page's own content column and the
browser is wrapping it, not arranging things side by side — and a CSS grid always arrives
wrapping, since `flexWrap` reads `nowrap` on one only because the property does not apply.

**The source's own header and footer never come over**, and "page-level" is the spec's
question rather than a depth one: a `<header>`/`<footer>` belongs to its nearest sectioning
ancestor, so one with none above it is the page's however deeply wrapped. A footer is also
recognised by a class or id starting with `footer` — plenty of real sites mark it that way and
not with the tag — but a header is not, because `header` in a class name is as often a hero.
Anything the page marks `aria-hidden="true"` is skipped: that is the author's own mark for
decoration and for duplicates.

**An `<svg>` becomes an `icon` only when this platform has one by that name.** The name is read
the way the page writes it — a `<use href="#ri-search-line">`, an `aria-label`, a `<title>`, or
an icon set's own class (`ri-`, `fa-`, `lucide-`, `bi-`) — normalised, and LOOKED UP against the
3,227 RemixIcon names the platform ships. Anything that does not land is skipped, because a
wrong icon is worse than none: "Acme Store" resolving to a shop glyph where a wordmark was is
indistinguishable from a right answer. Its colour is never set, so an imported icon keeps
following the theme.

**Consecutive `<details>` become ONE accordion**, each `<summary>` its item's label — and every
one is opened before anything is measured, since a collapsed `<details>` measures as zero and
an FAQ would otherwise arrive as questions with no answers.

**A code block is taken whole.** Every syntax highlighter wraps each token in its own
`<span>`, so walking into one turns a twenty-line config into forty separate text blocks.
Whitespace collapses like any other text: this platform has no code element to preserve it
in, so the honest result is one paragraph you can restyle.

**A pinned section stays pinned.** It is the one thing the importer reads off computed style
rather than off the tree, because it is a layout DECISION — a sticky category bar or a fixed
buy bar is there to stay in view, and a copy that scrolls away is not the same section. It
arrives with the offset and the layer order alongside `position`, the same three keys
`sb_set` seeds, so it does not land underneath the section after it. `absolute` and
`relative` are deliberately not carried: they describe where a box sits inside a layout this
import is not copying.

**A translation, not a clone, and that is the whole design.** The platform HAS an escape
hatch that would clone a page — `custom-code` embeds raw markup verbatim — and reaching for
it produces a Store Builder page no inspector can edit, with no responsive cascade, bound to
nothing, carrying somebody else's CSS and scripts. Visually closest, structurally a dead end.

So six kinds of thing cross the boundary — section, heading, text, image, button, list — and
each arrives as the element that renders it. What is NOT copied: the source's colours,
fonts, spacing and layout.

**The tokens come off the page you have open**, which is rule 0 of the design skill done
literally: the first heading's ink and weight, the first body line's colour and size, the
first NON-transparent button's fill and radius (a transparent one is a nav link, and taking
its "fill" would give every imported button none), the first section's padding and the first
block's max-width. An empty target page yields no tokens and every element falls back to its
own defaults — inventing a palette for it is the invention rule 0 exists to prevent.

**The PLATFORM fetches the image when it can.** `sb_media_upload` and every image an import
copies now ask `POST /api/media/{siteId}/from-url` first: the bytes make one hop instead of
two, and the content type is decided by the origin's own answer rather than reconstructed here.
A deployment without that route falls through to downloading the file and posting it multipart,
unchanged. A REFUSED ADDRESS IS TERMINAL — the platform will not fetch anything off the public
internet (loopback, private ranges, the cloud metadata endpoint), and this server will not
fetch it on the platform's behalf either, because that would walk around the check rather than
satisfy it.

**Images are copied, not hotlinked.** Each source is uploaded into this site's media library
and the node points at the copy; a source whose upload fails keeps its original URL, because
a visible image beats an empty frame. Pass `upload_images: false` to skip.

**What arrives lands INSIDE the middle band** — before the first global footer, after the
header. Appending to ROOT is the obvious thing and it breaks trap 3 on every page that has a
global footer: the platform refuses the whole save, and the caller is told about a band rule
they did not knowingly break.

A page that builds itself with scripts after load, or one behind a login, reads as thin or
empty — the result says what was skipped and why.

**`coverage` is the half `skipped` cannot tell you.** SETTLING IS NOT FAILING: a page read
while it is still building comes back small, correct-looking and with an EMPTY `skipped`, no
error anywhere. So every result — the dry run, the real run, and each page of
`sb_import_site` — carries the per cent of the page's own text that survived. The denominator
leaves out every text the walk DECLINED, not only page chrome — an `aria-hidden` block, an
element it judges hidden, a form control — because a decline is not a loss: the walk considered
it and chose not to take it, the same as chrome, and counting either against the result would
make a nav-heavy or decoration-heavy site read as a failed import when it is a correct one. It
also leaves out text the walk can NEVER take at all, whether or not anything ever visits it — a
`<nav>`'s links, a `<select>`'s option text, a `<textarea>`'s content — because those tags are
unconditionally excluded regardless of where they sit on the page, including a bare top-level
`<nav>` that is neither page chrome nor inside any section this server would ever capture. What
still counts against it is the walk FAILING to reach real content — a node budget exhausted
partway down the page — so a low number is worth a retry before it is worth an investigation;
it is also sometimes the honest answer, and then it exonerates the importer — a category page
holding nothing but breadcrumbs really is that empty. 100 for a page with no text to measure
against, because an empty page is not a failed import.

### Measuring an import

`SB_FIDELITY=1 npm run fidelity` reads the fixtures in `test/fidelity/fixtures.json`, builds
each page into a scratch page on the site `SB_SITE` names, photographs the source and the
build at each width, and writes `test/fidelity/baseline.json`.

Three numbers, because they fail independently: `visual` is the per cent of pixels that
differ (lower is better), `content` is `coverage` (higher is better), `structure` is the
distance between the source's tree and the built one (lower is better). A blank page scores
perfectly on two of the three, which is why there are three.

It writes to a LIVE site and refuses to run without the flag. Scratch pages are named
`zz-fidelity-*` and deleted by the id the create returned, in a `finally`.

**Only the MOVEMENT of `visual` and `structure` is meaningful — never read the absolute
number.** Both carry a permanent floor: the scratch page is created with a bare
`{name, slug, type}` body, which attaches no global header or footer (that comes from
`sb_page_create`'s own `siteChrome` logic, bypassed here), so the source's screenshot carries
chrome the build never gets a chance to match; and `toSpecs` wraps every capture in a section,
so the built tree is structurally deeper than the captured one by construction. Neither floor
is a bug to chase.

`visual` has a second, LESS stable source of noise on top of that floor: `diffImages` divides
by `width × max(sourceHeight, builtHeight)`, so the reported percentage is a function of the
SOURCE page's own total height. A taller promo band, a carousel on a different slide, a lazy
image that resolved a moment later than last time — any of those changes the denominator and
moves `visual` with nothing in the importer having changed.

`visual`'s own noise floor is still unmeasured — it needs the site-write permission this
environment refuses — but the offline half (`content` and `structure`) has been run many times
on an unchanged tree, minutes apart. Four of five fixtures come back byte-identical every time.
The fifth, `modelcontextprotocol.io/` (it builds itself with scripts), is NOT one outlier among
stable runs: it alternates between exactly two states — `content 76 / structure 9.6` and
`content 87 / structure 11.9` — because `capture`'s settle window catches it at a different
point some fraction of the time. `structure` is untouched by `coverage`'s own fixes and has
stayed at exactly these two values across every change made to how `content` is measured
(the whitespace-units fix, then the declined-content fix below); only `content` moves, and by a
DIFFERENT amount for each state, because the two DOM states differ in how much of their gap was
decline-shaped and not only in how much was genuinely missing. The `structure` gap between the
two states (2.3) is BIGGER than `scoreboard.ts`'s 1.5-point tolerance, so two ordinary runs
compared against each other will sometimes report a phantom move on this one fixture with
nothing in the importer having changed. Do not raise the tolerance to cover it — one page's
bimodal noise is not a sample to set a global threshold from, and the likelier fix is a more
deterministic settle for a page that is still building itself, not a wider scoreboard.

**`SB_FIDELITY_OFFLINE=1 npm run fidelity` scores `content` and `structure` with no site at
all.** Both come off `capture()` alone — `content` is `coverage` directly, `structure` is
`shapeDistance` between the source's tree and `toSpecs`' own output — so neither needs a page
created, saved, screenshotted or deleted. `visual` needs a rendered build to diff against, and
building one is exactly the write this repo's own permission layer refuses in some
environments; offline mode is what still answers the other two there. Each row's `visual` is
**absent, not zero** — a zero would read as a perfect pixel match nothing measured — and every
row carries `mode: 'offline'` so a later `full` run is never misread as a regression on a
metric the offline run never touched. Neither `SB_SITE` nor `SB_TOKEN` is required in this
mode, because nothing it does touches a site. The committed `test/fidelity/baseline.json` is
currently offline-only, because the full run's site-writing create is refused at the
permission layer in the environment that produced it.

`structure` itself changed underneath this: `shapeOf` (`src/domains/site/shape.ts`) now
treats a single-child node as transparent — the child takes its place, adding no depth and no
fanout entry of its own — because `toSpecs` always inserts exactly one such wrapper
(`flex-block`) between a section and its children, and that constant of the mapper's own
construction used to dominate the score of a small page: `example.com` measured a `structure`
distance of 40 against its own correctly-built copy, purely from that one wrapper. The same
rule collapses a whole chain of such wrappers, and it does not hide a genuine loss — a
container that actually disappears (rather than one that merely wrapped a single child) still
has more than one child of its own and is never transparent.

**Removing the node cap moved the baseline, and that move was the point.** `ttgshop.vn/` went
19% → 100% on `content` when the default stopped truncating it at 400 nodes, and `structure`
moved with it (0 → 0.4) — a different node count is a different tree, not just a different
count, so a `structure` move on THIS fixture from THIS change is expected rather than a
regression to chase. The other four fixtures were unaffected: `quy-dinh-bao-hanh` was already
at 100% under the old cap (its content never reached 400 nodes), and `modelcontextprotocol.io/`,
`rust-lang.org/` and `example.com/` are all comfortably under it too — their small movement
(or none) is the pre-existing run-to-run noise this section already documents, not this change.

## `sb_import_site`

Read a **whole site** from one URL and give each page it finds its own **draft page** here.
`sb_import` reads one page into the page you have open; this one finds out what the pages
ARE, creates one for each, and fills it.

| Arg | Type | Notes |
| --- | --- | --- |
| `url` | string | Any page of the site |
| `site_id` | string? | Falls back to `SB_SITE` |
| `max_pages` | number? | Default 12 |
| `depth` | number? | No sitemap: how far to follow links, default 1 |
| `include` | string[]? | Path substrings to keep — **outranks** the plumbing filter |
| `exclude` | string[]? | Path substrings to drop |
| `max_images` | number? | Default 24, across the **whole** import |
| `max_nodes` | number? | Per page — no cap by default, same as `sb_import`'s |
| `upload_images` | boolean? | Default **true** |
| `homepage` | boolean? | The entry URL lands on this site's own home page, default **true** |
| `theme` | boolean? | Patch this site's theme from the entry's colours, default **true** — SITE-WIDE |
| `dry_run` | boolean? | Defaults to **true** — returns the page list and creates nothing |

**One page per page.** A URL is folded onto the address the page itself declares in
`<link rel="canonical">`; a translation is folded onto its counterpart, but only when both are
found, so a site that serves everything under one locale keeps all of it; `/blog/page/2` is
dropped, since this platform renders its own pagination; and the site's `robots.txt` is
honoured, longest match winning, except for the entry URL the caller named.

**The publisher's own list first, a crawl second.** `robots.txt` is read for a `Sitemap:`
line before `/sitemap.xml` is guessed, because plenty of real sitemaps are somewhere else —
a shop platform names `/sitemap_products_1.xml`, a CMS a dated path. A sitemap is one fetch,
no browser, and it lists pages nothing links to. Only when there is none (or it lists a
single page, which is what a half-configured generator emits) does the link crawl run, one
browser navigation per page, bounded by `depth` and by the page budget. There is no knob to
force the crawl: a caller who wants fewer pages than the sitemap offers wants `include` or
`max_pages`, not a slower way to find the same list. A crawled page that would not open is
listed in the dry run as `links_unread` (`{url, why}`) — its links were never followed, so a
thin plan says why. While importing, a Chrome that wedges is replaced ONCE mid-run and the
page re-read; if the fresh one wedges too, every remaining page fails at once with that
reason instead of after a deadline each.

**Order is part of the answer.** A sitemap can list five thousand URLs and the cap takes a
dozen; taking the first dozen in file order gives a site made of whatever the generator
emitted first, which on a shop is twelve product pages and no home page. Shallowest first —
the root, then `/about`, then `/blog/a-post` — is the site's own outline.

**Repeated prefixes are reported, because they are not pages here.** Forty URLs under
`/products/` are ONE bound template plus a catalogue on this platform: `/products/{slug}`
resolves to the published page of type `product`. Imported as static pages they produce a
shop where every price is a literal and nothing is buyable. The result names the prefix and
its count before anything is created; `exclude` leaves them out.

**A sitemap INDEX names its own children's KIND, and that is read rather than thrown away.**
A shop's `sitemap.xml` is almost always an index whose children are named by what they hold —
`sitemap_product.xml`, `sitemap_category.xml`, `sitemap_brand.xml` (ttgshop.vn's own shape),
or `product-sitemap.xml` (Yoast), `sitemap_products_1.xml` (Shopify) — and the path-prefix
report above is blind to exactly the case that matters most: a shop whose product URLs sit at
the site's ROOT with no shared prefix at all. Every URL out of a child sitemap named for a
RECORD kind — `product`, `category`, `collection`, `brand`, `tag` — is **excluded from the
plan by default**, the same reason as the prefix rule: one bound template plus real records
here, never N static pages. The result reports each kind and its count (`entity_pages`, next
to any prefix groups); `include` still brings a specific one in. A child named for a PAGE
kind — `page`, `article`, `post`, `blog` — is kept as an ordinary candidate, unaffected. A
sitemap that never names its own kinds (`sitemap1.xml`, `sitemap2.xml`, one flat `sitemap.xml`)
plans exactly as it always has — this only fires when the site's own sitemap says so.

**A shared header carries the menu.** The pages that were created become one global `header`
section — edit it once and every page changes — built from THOSE pages and never from the
source's own nav, which points at the site this was copied from and half of it at pages the cap
left out. Each page then carries a reference to it, first among ROOT's children, which is the
shape the platform's own decompose writes. Skipped when the site already has a header, because
a second one is two headers rather than a menu; `nav: false` turns it off. Under two pages it
does not fire — a menu to one page is a link to itself.

**Links between the imported pages point HERE, not back at the source.** A captured link keeps
the source's absolute URL, so before this a site arrived with twelve pages and not one way to
reach any of them — every click left for the site it was copied from. Only targets that were
actually imported are rewritten: a same-origin link the page cap left out keeps its original
URL and is counted under `links.still_off_site`, because an off-site link that works beats a
local one that 404s, and the count is what says to raise `max_pages`.

**A form is reported, not rebuilt.** Its fields are a `mapTo` vocabulary the server validates,
and `sb_store action:"form"` owns that — so `forms_found` names what the page carried and the
note names the tool. A contact page that silently arrives with no way to contact anybody is
the failure worth avoiding.

**The preview says where each page will LAND**, not just what was found: which one merges
into this site's existing home page, and which slug is already taken (that page is skipped,
because the platform renames a collision and answers 200). Reading this site's own pages
needs a credential and asking what is on a stranger's website does not, so a dry run that
cannot read the site reports `landing_unknown` rather than guessing.

**One page failing does not end the run.** A site import cannot be atomic — each page is its
own create and its own save — so the honest shape is per-page outcomes: `built` lists what
landed, `failed` lists each URL with the reason. A page whose slug is already taken is left
alone rather than created, because the platform RENAMES a colliding slug and answers 200,
which on a second run would silently double the site.

**The tokens come off this site, once.** `sb_import` reads them off the open page; here most
targets do not exist yet and the rest are blank, so reading per page would give the first
page element defaults and every later page the defaults of the blank page before it. The
open page if there is one, this site's home page otherwise.

**The source's own colours and type scale move into the TARGET site's theme, not onto the
nodes.** Read once, off the entry page's own capture — the same one already fetched to build
that page's content, so nothing is fetched twice — as five colour roles
(heading/text/primary/muted/background) and a heading/text type scale, and patched onto
`PUT /api/sites/{siteId}/theme`. It patches NAMED fields and never replaces the document — a
role the source did not express is left alone, never zeroed, because an empty-looking write
against this replace-only endpoint is the shape that once cost a live site its whole palette.
Reported as `theme.changed` (`what` / `from` / `to`, `sb_theme`'s own shape) or `theme.failed`;
a theme write that does not take is a reported line, never a reason to fail the import — the
same rule an image upload failure follows by keeping the node's original URL.

**Once that write actually lands, the imported nodes carry NO literal colour of their own —
they wear the theme's presets instead**, the same layer `sb_node_read` already flattens for
you, which is what keeps an imported page RE-THEMABLE: a later `sb_theme` edit repaints it
along with everything else, rather than leaving it stranded on the day it was imported. This
is a real fix, not the original design: a literal on a node outranks the preset beneath it
PERMANENTLY, and this tool used to patch the theme AND stamp the same observation as a literal
on every heading, text and button in the same run — so the write above was invisible on the
very pages it was written for. `headingColor`/`textColor`/`buttonBg`/`buttonColor` are what a
default preset resolves through the theme; `headingWeight`/`textSize`/`buttonRadius` and the
section's own `padding`/`maxWidth` are NOT — no preset carries a weight or a body-text size,
and the theme has no shape or spacing token at all — so those keep being stamped either way.
When `theme:false` was passed, or the entry expressed no readable colour or text style, or the
write failed, there is nothing for a preset to resolve through, and every field this site's own
tokens carry — colour included — is stamped as a literal, same as `sb_import`.

**It is SITE-WIDE, and `theme:false` opts out.** This write reaches every page the site
already has, not only the ones this import creates — a caller porting a competitor's
structure onto a merchant's already-branded site needs to say so before anything is built, not
discover it after. Because the actual colours can only be read off a real browser capture of
the entry page, and the dry run must stay a cheap, offline-safe preview (a sitemap-discovered
plan launches no browser at all), the dry run cannot show the values it would set — it says
`theme_note` instead, naming that a patch is coming and that `theme:false` skips it. The
real values only appear once building starts, as `theme.changed`.

**The limit worth saying plainly:** `content` and `structure`
scoring cannot see a colour at all, so neither can show this helped; only `visual` scoring
could, and no online run of it has been possible in this environment. What would settle it is
a `visual` comparison, on a live network, of an imported page against its source before and
after this patch.

**Images are uploaded once for the whole import.** A logo, a payment strip and a footer badge
appear on every page of a real site; uploading each per page would fill the merchant's
library with twelve copies of each.

**Nothing is published, and three things the import cannot do for you.** The source's header
and footer are skipped on purpose — this site has its own as globals, and a second menu
pointing at somebody else's site is worse than none. No menu links the new pages together.
And nothing has been seen at 390px. `sb_look` each page at the three widths, then
`sb_publish`.

**A SET OF PANELS WITH A BUTTON ROW BECOMES A `tab`, and the labels decide it.** The platform
synthesizes a tab's whole button row from each `tab-content` child's `specials.label`
(`render/nodes/tab/html.go`), so a tab without labels is a stack of panels wearing a control
nobody can use. That makes "can the labels be read" both the right question and the right
DISCRIMINATOR — the panel-set stamp also lands on a product grid that happens to hide one card,
and a label row is exactly what that grid has not got.

Three pairings, strongest first, because a wrong label is worse than none — it puts one
collection's name over another's products: **ARIA** (`[role=tab][aria-controls]`) says it
outright; a **shared `data-*` value** (`<button data-id="7">` beside `<div data-id="7">`) is how
most hand-rolled tab scripts wire themselves and survives reordering; **position**, only from a
row holding exactly as many clickable items as there are panels. Every panel must come out with
a label or it is not a tab — the panels are still captured, flattened, and the skip says
`panel-set-without-labels`.

Measured on ttgshop.vn: 93 panel sets, none of them labelled, because that site's tab buttons
are empty in the DOM and filled by script. Deriving a label from the `data-url` slug was
available and refused: a Vietnamese slug comes back stripped of its diacritics, which is the
invented-copy defect `default_seed_copy` reports on everybody else's seeds.

### The entrance animation, and the ways it fails silently

`config.animation` is offered by most of the element library and was describable by nothing.
Every way of getting it wrong renders NOTHING — no keyframes, no rule, no error — through save,
publish and render. `sb_traits_for` carries the answer on every element that offers the control
(`animation_values` lists all 46 types with what each key accepts), and `sb_set` warns on each
miss:

- **It is an OBJECT, not the string the control's name invites:**
  `{ active: true, type, easing, intensity, trigger, delay, duration, repeat, alternate, range }`.
  The renderer reads it as `map[string]interface{}`, so a bare `"fade_in"` is the zero value.
- **`active: true` is REQUIRED, and a stored `type` is deliberately not consent.** The panel
  keeps `type` when the switch goes off so switching back restores the choice — treating a
  stored type as consent would animate a node the author had explicitly turned off.
- **The type is UNDERSCORED** — `fade_in`, `slide_up`, `slide_down`, `zoom_in`. `fade-in` is
  what every other web tool spells it and the platform's own table comments on the trap.
- **It is written PER BREAKPOINT, like any other config.** It used to be base-only and this
  page said so: the compiler read the object with no responsive merge, so `sb_set` routed the
  write to base. Adding an intensity ended that — a distance is a quantity, and a quantity
  belongs per breakpoint — so the key left the platform's migration ledger and the routing
  stopped. What you gain is the thing merchants ask for most: **an animation that is off on
  mobile.**
- **`alternate` with a FINITE `repeat` is dropped, and the reason is worth knowing.** An even
  iteration count finishes on the `from` keyframe, and every entrance keyframe starts at
  `opacity: 0` — so the node would publish INVISIBLE, playing correctly on the canvas and never
  appearing for a visitor. It is honoured only alongside `repeat: "infinite"`.
- **An absent `intensity` is not `medium`.** It keeps the 0.5s duration fallback rather than
  the one the intensity implies (soft 0.4 / medium 0.6 / strong 0.9).

`easing` is the mild case and is reported differently: an unrecognised value falls back to
`ease`, so the animation still runs, wearing a curve nobody chose. Same for an unknown
`intensity` — no variables are emitted and the keyframes use their own built-in distances. The
renderer emits its own `prefers-reduced-motion` rule per animated node, so you do not have to.

**Reveal-on-scroll is `trigger: "view"`.** This page said for months that it had no answer at
all — that these were entrance animations fired at first paint, and a section that fades in as
the visitor reaches it could not be authored here by any tool. It can:
`animation-timeline: view()` ships in all four engines now, so the trigger compiles to an
`@supports` override on top of the plain rule — no JavaScript, no island, and the engines
without it keep animating at first paint, so nobody gets nothing. `range` is the completion
point as a percentage of the element's entry, clamped 1-100, default 60.

What still has no answer is a FIXED-DURATION play-once on entry: a view timeline scrubs with
the scroll, and the platform will add that as a third trigger value rather than redefine this
one.

### Apps, and the one string that made their blocks unusable

Every app route is in the catalog and `GET /api/sites/{siteId}/apps/blocks` returns the palette
rows an installed app contributes — but the one thing needed to PLACE one exists only in Go.
`page/appblocks.go` spells it: `specials.appBlockRef` is `"<installId>/<blockKey>"`, and both
halves come back on every block row. An agent had the list, the route, and no way to turn a row
into a node. `sb_api_find` now carries it on any `/apps` or `/builtin-apps` call sheet — placing
one is `sb_add`, which already takes the specials it needs, so no tool was added.

The sheet carries the two traps with it. **Never author `appBlockId` or `appBlockHash`**: those
are the stamps the SERVER writes when it composes, and writing one makes the next save decompose
your node over the app. And **an edit inside a composed block is stored nowhere and reported
nowhere** — the save reduces the subtree back to the reference, so a block is configured through
its own props and slots, never by editing what it rendered.

**A built-in app this server CAN install; a marketplace app it cannot.**
`POST /api/sites/{siteId}/builtin-apps/{key}` takes one of eight keys — mail, multilingual,
agent, chat, booking, loyalty, payments, courses — and that parameter's own description is the
only place the installable set exists on the wire, because `GET /builtin-apps` answers what is
*installed*. It named two of the eight until the platform's annotation was fixed. A marketplace
app installs through an OAuth consent screen a person has to approve, so the honest answer there
is to ask the merchant and then read `/apps/blocks` again.

**`action: "chrome"` gives every page ONE shared header.** `sb_review` reports `siteChrome` on
any site with two pages and no global section — each page carries its own header, changing the
menu is that many edits, the copies drift apart, and a visitor meets a slightly different site on
every click. It is the most basic thing a website has that a generated one does not.

The flow that fixes it already existed and was reachable by nobody outside ONE tool:
`sb_import_site` builds exactly this from the pages it just made. A site built any other way —
patterns, `sb_add`, a store seeded by `sb_store` — had to reproduce it by hand: create the
master, know that its `document` is page-shaped but rooted at the SECTION, then give every page a
ROOT child carrying `globalRef` + `globalKind`, FIRST, because a header after middle content is a
band-order refusal on the next save.

It first creates a SITE MENU (`POST /api/sites/{siteId}/menus`, reused by name on a re-run —
unless every row of the menu of that name is `type:"none"`, like the four placeholders `sb_menu`
seeds — judged on the stored link types, never on a lookup that may have failed; that one's rows are replaced with the real ones (`would:"fill"` in the dry run,
beside its current `rows`), while a menu with any working link is left exactly as the merchant made it)
whose rows are REFERENCES — home and the content pages as `{type:"page", pageId}`, each stocked
category as `{type:"productCategory", entityId}` with its sub-categories or first products as
children — and builds the header on it: a `menu` element bound to it (hover, dropdown) hidden on
mobile, a `hamburger-menu` shown only on mobile holding a `menu-drawer` with a ✕ (`close_menu`) and
a vertical collapse menu bound to the same site menu, an account icon to `/account` and a cart icon
carrying `open_cart` with a `cart-count` satellite, in a `section-wide` band — and, when the site
has no cart drawer, creates it exactly as `action:"cart"` does (under `cart`; the dry run shows `{would:"create", kind:"cart", nodes}` rather than the seed document),
because `open_cart` otherwise opens nothing. No colour is written;
every node wears its theme preset. Pass `footer: true` for a shared footer instead — link columns,
each a vertical `menu` bound to its own site menu — which goes in LAST for the same band-order reason.

Skipped when the site already shares one of that kind, because a second header is two headers
rather than a menu, and below two pages, because a menu to one page is a link to itself. It is
**not atomic and does not pretend to be**: one page that will not take the header does not undo
the header — the master exists, the others carry it, and the refusal is reported per page.

## `sb_theme`

**The one design decision that reaches every page.** A style preset compiles to a class rule
*beneath* a node's own values, so every node that has not been given a literal follows the
site's colour tokens and text styles. Changing one token here is the cheapest way to restyle a
whole site — and it was the one lever the tools pushed you away from: `sb_node_read` reported
what a node paints, and nothing could write the layer underneath it.

Call it with nothing to READ what the site actually has, keyed the way a preset resolves —
by token id (`heading`, `primary`) and by text-style slug. A site that has never saved a theme
answers with the STARTER and says so, because handing back the starter's `#111827` for a site
whose heading token is rose is a confident wrong colour. `presets` lists every look grouped by
family (`kind`), each as `id`, `name`, `draft` when hidden and `parts` it holds. The first read
in a session adds `families` (see Global Styles above) and the shapes `create_presets`,
`preset_parts` and `preset_ops` take — the description no longer carries them.

`colors` and `text_styles` PATCH the saved document: **what you do not name is kept**. That is
not politeness, it is the only safe way to spell a patch on this endpoint. The write is a
WHOLE-DOCUMENT REPLACE and there is no theme history on either surface — no versions, no
restore — so a body missing `colors` used to store happily and take the palette, the text
styles and all 58 presets with it. (The platform now refuses a document that is not
recognisably a theme at all, which closes the worst of it and does not make a partial write
safe.) There is deliberately no argument here that can express "drop everything else".

A token id or style slug the site does not have is **refused**, with the real ones named: every
preset resolves through those ids, so an invented one would be stored and read by nothing.

**Breakpoints.** Inside a text style (or a preset) a key named `mobile`, `tablet` or `laptop`
holding an object writes that breakpoint's override — `{ "heading-3": { "fontSize": "20px",
"mobile": { "fontSize": "18px" } } }`. A plain string value writes `base`. The starter keeps
responsive overrides (heading-3 mobile `24px`), so a base-only change can leave the phone size
LARGER than the desktop one; the answer lists each such case under `responsive_larger`
(`{ style, breakpoint, fontSize, base }`).

**`presets`** patches an element style preset — `{ "<presetId>": { <declarations>, mobile?: {…} } }`
— merged into the read document like everything else, an unknown id refused with the real ones
named, every change reported `from`→`to` as `presets.<id>[.<bp>].<prop>`. It exists because a
preset can pin its own literal: on a site theme saved before platform v1.0.187, `heading-default`,
`text-default`, `text-dataset-default` and `button-default` carry `fontFamily: "Inter"` (and
`heading-default` its own `fontSize`), which OUTRANK the text style. (The starter now wears
`var(--wb-ts-<slug>-family, Inter)`, so a newer site pins nothing.) So when `text_styles` changes a `fontFamily`,
the answer names every preset still carrying a different literal family under
`presets_pin_font` (`{ preset, fontFamily }`) — patch them in the same call to make them follow.

`locale` sets the site's LANGUAGE — `settings.locale`, what `<html lang>` is served from, so
the voice a screen reader picks and the language a search engine indexes. It keeps every other
setting (read, change, send the whole document back) and tries that whole body with every
credential it holds (the key, then the session) before falling back to the locale-only body the
platform merges for a narrower credential; the settings read falls back to the session too. A 403
on every door is reported as one, naming each credential that was refused. With `colors` or
`text_styles` in the same call, the locale is written LAST — after every check and after the
theme PUT — so a refused token, an empty theme or a failed theme write leaves the locale as it
was. Dry run by default: `{ dry_run, locale: { from, to } }`.

Republish afterwards. A theme is compiled into each page's stylesheet, so a saved page keeps
the old palette until it is published again.

## `sb_store`

Run a store flow that must happen in a **fixed order**.

| Arg | Type | Notes |
| --- | --- | --- |
| `action` | `"checkout"` \| `"form"` \| `"chrome"` \| `"menu"` \| `"overlay_attach"` \| `"cart"` \| `"app"` | The flow to run |
| `site_id` | string? | Falls back to `SB_SITE` |
| `language` | `"vi"` \| `"en"`? | `checkout` — copy language, default `vi`. `chrome` — the language the footer menus are named in, default `vi`. `app` — which language names the scaffold pages |
| `page_name` | string? | `checkout` — overrides the editor's own page name. `form` — make a page and place the form on it |
| `headline` | string? | `checkout` — overrides the page's headline. `form` — the heading above the placed form |
| `template` | enum? | `form` — which of the platform's 17 templates to seed |
| `name` | string? | `form` — the form's name in the merchant's list. `overlay_attach` with no `overlay_id` — the new overlay's name. `chrome` — the site name the header shows (default: the site record's, which an API key cannot read) |
| `footer` | boolean? | `chrome` — build a shared **footer** instead of a header |
| `node_id` | string? | `menu` — the menu node on the open page. `form` — a node of the open page to place the new form in |
| `menu_id` | string? | `menu` — an existing menu; omit to use the site's first, or create one |
| `kind` | `"popup"` \| `"quickview"`? | `overlay_attach` — which kind of overlay to attach |
| `overlay_id` | string? | `overlay_attach` — an existing overlay; omit to create one from the platform's seed |
| `list_id` | string? | `overlay_attach` + `kind:"quickview"` — the `list-dataset` node whose quick view this sets |
| `app_key` | enum? | `app` — which built-in app to install |
| `relocalize` | boolean? | `cart` — rewrite an EXISTING drawer's seed words that are in another language to the site locale's seed; a real run needs a page of the site open |
| `dry_run` | boolean? | Defaults to **true** |

### `action: "form"`

Seeds any of the platform's OWN form templates: `login`, `register`, `forgot`, `reset`,
`verify`, `contact`, `subscribe`, `booking`, `feedback`, `event`, `quote`, `apply`,
`address`, `consult`, `stay`, `order`, `checkout`.

The editor ships all seventeen and this server carried ONE, so a store built with these
tools could have a checkout and nothing else — no contact form, no newsletter, and none of
the five auth forms, even though `forms.Type` declares them and `customerauth` serves them.
Hand-authoring one means writing a field document whose `mapTo` values are a vocabulary the
server validates, which is exactly the guess this catalog exists to remove.

Three writes, the same ones the checkout makes minus the page: create, **PUT the form back
WHOLE** (name and type must ride along or `Normalize()` renames it "Form" and turns it
`custom`, after which the document is refused), then save the field document with fresh node
ids. If a later write fails the form is deleted again — a form nobody can see is the orphan
the obvious retry duplicates.

**`settings`** — the form record's settings, merged over the template's ONE level deep and
sent in the PUT-whole step: `settings.booking` merges key by key, but a deeper object
(`booking.dayRules`) replaces the template's rather than merging into it. Booking rules go under `booking`: `maxPerSlot`, `slotCapacity`,
`maxPerDay`, `maxPerCustomer`, `minNoticeDays`, `maxAdvanceDays`, `closedDates` (`YYYY-MM-DD`),
`minStayNights`, `maxStayNights`, `dayRules`, `depositProductId`, `depositPercent`,
`serviceProducts`, `allowRepeatBooking`, `customerMail`, `reminderDaysBefore`,
`depositHoldMinutes`. The dry run shows the merged settings. A key the platform's generated
Settings shape does not declare is listed under `settings_unknown` — the platform drops it
silently. A `booking`/`stay` template needs the Booking app: the platform refuses with
`booking_app_required`, so run `sb_store action:"app" app_key:"booking"` first.

By default it makes **no page**. Where a login form belongs is a design decision, and
`/account` is the one page that is not a free choice: `membersOnlyRedirectTarget` sends every
gated visitor there. Place the form yourself with `sb_add` and point `specials.formId` at the
id this returns.

**Or pass `node_id`** to place it on the OPEN page, inside that node: the `form` node pointing
at the new form is added in the same call and reported as `placed: { id, parent }`. The
placement is checked before the form is created — with `sb_add`'s placement (`ROOT` means the end
of the middle band, ahead of a shared footer) and the save's own verdict, so a bad node, an open
page on another site, or a placement the save would refuse creates nothing; `page_name` and
`node_id` together are refused.

**Or pass `page_name`** — and `headline` with it — to have that page made and the form placed
on it in the same call: a new page — of type `login`, `register` or `contact` for those templates, else `page` — carrying a section, the headline if one was
given, and a `form` node already pointing at the form just created. It is a deliberate SECOND
write and must not undo the first. The form EXISTS the moment its three calls land, so a
refused page create leaves the form in place and reports `page_failed` rather than deleting a
form the caller asked for — that is the state they had before this argument existed, and it
is still placeable by hand. The page then wears the header and footer the site's home page
wears — the same attach `sb_page_create` does, reported as `page.chrome`. Publish the page
afterwards.

### `action: "checkout"`

`sb_review` names its readiness gaps. Most are one call each — a delivery option, a
gateway, a product, a page of the right type — because the call sheet says what those calls
take. The checkout is the one that is not, because it is four writes whose order is the
whole contract, written down only in `editor/src/features/pages/checkoutPage.ts`:

1. `POST /forms` — create the order form.
2. `PUT /forms/{id}` — put it back **whole**, with the cart as its source. Name and type
   ride along, or `Normalize()` renames it "Form" and turns it `custom`, after which step 3
   is refused as *"mappings do not fit this form type"*.
3. `PUT /forms/{id}/document` — save the field document with this store's **real** payment
   methods and delivery options. The option string **is** the value: the server matches a
   payment answer against the ids of the gateways the store has switched on, and resolves a
   delivery answer to a fee by the method's name. A template's hand-typed label collects an
   answer worth nothing.
4. `POST /pages` of TYPE `checkout`, then `POST /publish` — `/checkout` resolves to the
   **published** page of the type, so a draft is the same as no page.

Miss any one and the Checkout button every cart drawer ships with answers 404.

**Dry run** (the default) returns the ordered `plan`, the `payment_methods` and
`delivery_options` the form will carry, and a warning when either list is empty — an empty
delivery select stops the order dead.

**Executing** returns `form_id`, `page_id`, `slug` and `published`. Two assertions ride
along, because both failures are silent:

- **Publish skips a page it has nothing to publish for and still answers 200**
  (`service.go:650`, a bare `continue`), so the page coming back is the only proof. Without
  it a checkout that 404s reports success.
- **If any step after the create fails the form is deleted again.** A form no page binds
  shows in the merchant's list as an empty "Form", and the obvious retry makes a second one.
  The editor shipped that bug first; its recovery is copied rather than reinvented.

Both documents are **generated** from the editor's own `formTemplates.ts` and
`checkoutPageSeed.ts` by `npm run codegen`, not hand-copied — a copy of the platform's seed
rots the next time the platform edits it, and the first person to notice is a shopper.

### `action: "checkout_sync"`

An order form keeps the payment and delivery options it was **saved** with — nothing reads the
store's methods at render time. So a shipping method added (or a gateway switched on) after the
checkout was made never reaches the shopper, and an empty delivery select means no order can be
placed. `checkout_sync` re-reads the store, rewrites every `order` form's `payment_method` and
`shipping_method` options (a method the form already has keeps its own label), and republishes
every `checkout` page. **Dry run** returns each form with `changed` and `would_republish`;
**live** returns `republished`. A second run reports `changed: false`.

### `action: "chrome"`

Give every page **one** shared header — or, with `footer: true`, one shared footer.

`sb_review` reports this as `siteChrome`. Two pages and no global section means every page
carries its own header: changing the menu is one edit per page, the copies drift, and a
visitor meets a slightly different site on every click. It is the most basic thing a website
has that a generated one does not — and it was reachable by exactly ONE tool.
`sb_import_site` builds it from the pages it just made; a site built any other way
(patterns, `sb_add`, a store seeded by `sb_store`) had to reproduce it by hand.

By hand means: create the master, know that its `document` is page-SHAPED but rooted at the
**section** rather than at ROOT, then give every page a ROOT child carrying
`specials.globalRef` + `globalKind` — **first**, because a header after middle content is a
band-order refusal on the next save (trap 3). A footer goes last, for the same reason.

**The navigation is a real menu, never a row of buttons.** A row of buttons is what the
previous version built, and `sb_review` itself reported it as `handbuilt_menu`: no drawer on a
phone and no site menu to edit once. Now the flow creates the site menu first — rows that
reference a page, a category or a product by id, never by address, so a re-slugged page keeps its
row — then resolves them through the same code `action:"menu"` uses and builds the header as the
editor's own Navigation card composes it: the desktop `menu` (`expandType:"hover"`,
`submenuStyle:"dropdown"`) hidden on mobile, and a `hamburger-menu` hidden everywhere else,
holding a `menu-drawer` with a ✕ carrying `close_menu` over a vertical `menu`
(`submenuStyle:"collapse"`). `config.hidden` does not cascade, so each width says its own. The
cart is the icon itself carrying `open_cart`, badged by a `cart-count` satellite; the account
icon goes to `/account`. The bar OPENS WITH THE SITE NAME — a heading inside a box whose sole
click goes to `/`, because a heading declares no click actions — repeated at the top of the
drawer, and the icon group starts with a `search-input` (`searchBehavior:"navigate"`,
`searchDisplay:"expand"`, placeholder in `language`). The name is `name`, else the site record's;
an API key cannot read the record (`api_key_scope`), so a key-only header with no name answers
`brand_missing`. Categories come in the merchant's `position` order, then by name, and a
category's or product's row is its whole name — only a PAGE title is shortened ("About | Brand"
→ "About"). The band wears `section-wide`, because the default `container-section`
caps it at 1440px. A footer's link columns are each a vertical `menu` on its own site menu.

**Skipped rather than done twice.** A site that already shares a section of that kind
answers `skipped` — a second header is two headers, not a menu — and so does a site with
fewer than two pages or stocked categories to link, because a menu to one place is a link to itself. Both are checked
before the dry run, so a dry run reports them too.

**Not atomic, and it must not pretend to be.** One page that will not take the reference
does not undo the master: it is reported under `failed` with its slug and the reason, while
the pages that took it are listed under `carried`.

**Dry run** (the default) returns `would_create`, the site `menus` it would create or reuse
(with their rows), the header's `tree`, and the `onto` slugs. **Executing** returns the
master's id as `created`, the `menus` (created or reused), `carried`, any `failed`, and the reminder that a global section
reaches a visitor only through a page that has been **published** since — a saved page keeps
the old chrome.

### `action: "menu"`

Bind a `menu` node on the open page to the site's menu, and resolve its links.

A menu element drops onto the canvas holding its own seeded `specials.menuItems` — Home /
Categories / Contact / About us, every `href` empty — the same placeholder every fresh drop
carries, editor or agent. Nothing turned that into a real menu: the site's menu is a
SEPARATE record (`GET/POST /api/sites/{siteId}/menus`), and nothing this server shipped ever
wrote `specials.menuId` or replaced the seed with the site's own rows. A page built entirely
with these tools therefore shipped a menu naming four pages the site does not have, with no
way to change the wording once.

**The renderer reads `specials.menuItems` and never `menuId`**, so the snapshot on the node
**is** the menu as far as the page is concerned. Binding without re-resolving leaves the node
pointing at a real menu and still rendering dead links — which is why this is one flow and
not two arguments.

The editor closes this the moment a menu node lands (`editor/src/features/menus/sync.ts`,
`ensureMenuBinding` → `syncBoundMenuNode`), and this mirrors it write for write:

1. **Bind** — use `menu_id`, or the site's first menu, or create "Main menu" seeded from the
   node's own current rows, so binding never changes what is already on canvas.
2. **Read** the bound menu's items fresh (`GET /menus/{id}`).
3. **Resolve** each row's reference to the address the storefront actually serves: `page` off
   the page list, `productCategory` → `/collections/{slug}`, `article` → `/blog/{slug}`,
   `blogCategory` → `/blog-categories/{slug}`, and `product` → `/products/{slug}` batched by
   id, because a shop's catalogue is unbounded while a category tree is not. `course`,
   `brand`, `productTag` and `blogTag` have storefront addresses but are NOT menu link kinds — `menus.LinkType.Valid()`
   refuses them, so link those through a `url` row. Only the kinds
   the rows actually reference are fetched. **A listing that cannot be reached degrades that
   kind to an empty `href` rather than aborting the sync** — the editor's own resolver
   swallows its failures the same way.
4. **Write** the resolved snapshot as `specials.menuItems`, carrying each row's `panelId`
   across. A row's local mega-panel is not something the site-level menu knows about, so a
   plain re-sync would silently strip it.

Steps 1 and 4 land in the **same save**: a node bound but not yet snapshotted is a state
nobody should be able to observe.

A `node_id` whose element does not seed `specials.menuItems` is refused by type, naming it,
before anything is read.

**Dry run** returns the ordered `plan`, the `menu` it would use or create, the `items` it
would write, `unresolved` (rows that named a page or an entity and came back with no address
— a dangling reference to go fix) and `unlinked` (rows never pointed at anything, which is
what every fresh seed row is). **Executing** returns `node`, `menu_id`, `created`, the item
count and those same two.

### `action: "cart"`

Give the site its cart drawer when it has none. `open_cart` opens the site's ONE overlay of
kind `cart`, and only the editor's "Edit cart" ever created one — so a site built with these
tools carried cart icons that opened nothing. The drawer is the editor's own
`cartDrawerSeed()` (header with ✕, one bound cart line, total, Checkout, Continue shopping)
under fresh ids. A site that already has one is left alone. When a page on the site is open it
is saved first and re-read after, so the drawer shows in the session (`node_id`). The platform
composes it onto every page; publish the pages for shoppers to see it. `sb_review` reports the
missing drawer as `cartDrawer`.

The drawer is seeded in the site's language (`settings.locale`, primary subtag). The result
carries `language` — the seed used — and, when that is English only because there was nothing
better, `language_note` saying why (locale unset, a locale with no seed, or settings unreadable).

**`relocalize: true`** fixes an EXISTING drawer instead. It rewrites only `text` / `label` /
`emptyText` strings that EXACTLY equal another locale's seed word to the site locale's word
(the seeds are paired node by node, so "Checkout" becomes "Thanh toán"), keeping every node id
and style; text the merchant edited is left alone. The result lists `changes`
(`node_id`, `key`, `from`, `to`) and `language`. It writes through the OPEN PAGE's save —
the overlays API has no document write (`PATCH /overlays/{id}` ignores one) — so a real run
needs a page of the site open. `sb_review` reports the drawer as `cartDrawerLanguage`. The same pass
turns a line thumbnail seeded as a gallery (no `layout`, or `bottom`) into a single image and lists
it under `thumbnails`; `sb_review` reports that one as `cartDrawerThumbnail`.

### `action: "overlay_attach"`

Put a pop-up on the open page (`kind: "popup"`), or point a `list-dataset` at a quick-view
panel (`kind: "quickview"` plus `list_id`). With no `overlay_id` the overlay is created first,
from the platform's own seed — `CreateOverlayInput.document` is required, and an empty pop-up
is a white rectangle nobody can dismiss.

**THE PAGE MUST BE RE-READ AFTER THE ATTACH, and that is the whole reason this is a tool.** A
pop-up reaches a page through an edge (`page_overlay_refs`) that an ordinary page save cannot
write: the save DERIVES the edge set from the COMPOSED document, and the pop-up is not in
that document until something else puts it there. Attachment is its own call to break that
circle — and until the composer has put the panel into the document this session holds, **the
next save derives an edge set without it and takes the attachment straight back off**, with a
200 at every step.

So, for a pop-up:

1. **Save** the page as it stands — the edge cannot attach to an unsaved draft, and the
   re-read must hand back the author's own work rather than an older one.
2. **Create** the pop-up, if the caller named none.
3. **Attach** — `POST /overlays/{id}/pages/{pageId}`, the edge itself.
4. **Re-read** the page.
5. Find the composed node, stamped `specials.overlayId`, and return its id.

A quick view reaches a page through the LIST's own config instead, and must never have an
edge: an edge would make compose append the panel to ROOT, putting a `position: static` copy
of it below the footer of every page that uses it. So the dance is shorter — create the panel
if needed, write `config.quickviewId` on the list and save in the same call, then re-read so
the composer merges the master in.

**That config key is written at BASE, unconditionally.** `nodeQuickviewChoice`
(`server/internal/page/quickview.go`) decodes the node's raw `config` map with no responsive
merge, both when deciding which masters to fetch and when composing them in, so a choice
written into a breakpoint slot is invisible to compose and the panel never merges — in every
environment, always. `BASE_ONLY_CONFIG` does not name the key; that is a gap in the
platform's ledger, not a fact about the key.

**Already attached is a no-op**, the way the editor's own check is. A pop-up already composed
onto this page — or a list that already names this overlay AND already shows the composed
panel — returns `already_attached` and writes nothing. Writing again would not be wrong, only
wasted: it churns the shared master's revision fence for an attachment that already exists.

`kind: "quickview"` refuses a `list_id` that is not a `list-dataset`, naming what it is.

**Dry run** returns the ordered `plan` (through `redact()`) and `would_create` when there is
no `overlay_id`. **Executing** returns `kind`, `overlay_id`, whether it was `created`, and
`node_id` — the composed node on this page, which is what a later `sb_set` styles. A write
that lands with no panel coming back on the re-read raises rather than reporting success.

### `action: "app"`

Install one of the platform's built-in apps — `mail`, `multilingual`, `agent`, `chat`,
`booking`, `loyalty`, `payments`, `courses` — and create the pages it needs that installing
it does not.

`POST /api/sites/{siteId}/builtin-apps/{key}` turns an app ON and stops there. It is one fact
("this store turned Courses on"), not a page builder — so a caller who installs `courses`,
writes a curriculum and publishes gets a **404 for the course's own address**, because
`/courses/{slug}` resolves through the `course` page type's DEFAULT TEMPLATE and nothing
anywhere names the page that was supposed to be built first.

`scaffoldAppPages` (`editor/src/features/builtinapps/pageScaffold.ts`) is the platform's own
answer, run right after a successful install, and `APP_SCAFFOLDS` is this server's generated
copy of what it builds. **Today only `courses` ships a scaffold** — four pages: the `course`
template, `/courses`, `/learn` and `/my-courses`. Every other key installs with nothing
further to build, and the result says so.

### `action: "global_attach"` / `action: "global_detach"`

Put an EXISTING shared section on the open page, or take it off. `global_id` names the
master; omitted on attach, the refusal lists the site's own.

**`action:"chrome"` is the wrong tool for this and puts two headers on the site.** That one
CREATES a master from the pages a site already has, which is right for a site that shares
nothing. The ordinary case is a site whose header exists and whose newest page does not
carry it — measured on a live storefront, seven of twenty-four pages carried neither the
header nor the footer while both masters existed — and until this action there was no tool
for it at all.

**The stamp is never the caller's to write.** A page REFERENCES a master with
`specials.globalRef` + `globalKind`; the server composes the master onto the page on read
and stamps the result `specials.globalId`. Authoring the composed stamp makes the next save
DECOMPOSE that node over the master and empty it for every page carrying it — four pages
went blank here before `sb_add` and `sb_set` learned to refuse it, and hand-writing the
reference was the only way to attach one. So the reference is written by the code that knows
which stamp is which, and the caller never meets a stamp.

The position is not a choice either: a header goes in FIRST and a footer LAST, because
compose turns the reference into a real band and ROOT's children must read
`[header*][middle*][footer*]` or the platform refuses every save. A header appended at the
end is a `band_order` refusal reported against a caller who never knowingly touched a band.

**AND THE PLATFORM RECORDS THE EDGE FROM THE COMPOSED STAMP ALONE, so attaching takes two
saves.** `Decompose` (`server/internal/page/decompose.go:312`) builds its `GlobalWrite` list
from nodes carrying `globalId`; a node carrying `globalRef` — the STORED form, and the only
one a client may write — takes the `if !stamped { continue }` branch and produces no write.
`SaveDraftComposed` then calls `SetPageRefs(siteID, pageID, refIDs)` with a list that does
not include it, and `SetPageRefs` REPLACES the page's whole ref set.

So planting a reference and saving once leaves the page composing the section correctly on
every read — Compose resolves `globalRef` fine — while `page_global_refs` never hears about
it. What that costs is `usageCount` and `GET /global-sections/{id}/pages`, which is the list
the DELETE dialog shows: a master reported as used by seventeen pages, deleted, and the
eighteenth goes blank. MEASURED: attaching the shared header to a page left `usageCount` at
17 and the page absent from the referencing list; re-reading and storing the composed
document back moved it to 18 and the page appeared.

`PageSession.recompose` is that round trip, and `action:"chrome"` and `sb_page_create`'s own
chrome attach now make it too — without it every page they touch wears the site's chrome and
none of them is counted as doing so. It refuses to run on a read that came back EMPTY, for
the reason `save()` does: a read that failed open must not become a write that empties the
page.

Both actions report `pages_referencing` read from the platform AFTER the write, so the
answer is the site's own rather than a second opinion computed here. Detaching leaves the
master alone — it is its own record, and what sits in the page document is a composition the
server performed on read.

---

### `action: "global_promote"` / `action: "template_save"`

The editor's "Set as Global" and "Save as template", for a section (`node_id`, a direct
child of ROOT that is not an overlay) already on the open page.

`global_promote` stores the section and everything under it, satellites included, as a NEW
master (`global_kind`: `header`, `footer` or `custom`, default `custom`; `name` optional).
In the same patch batch it swaps the section on the page for a `globalRef` to that master,
so no save ever holds the page without the section. A header moves first and a footer last
(the band rule); `custom` keeps its position. The page is then saved a second time, for the
same reason attach saves twice. A second header or footer is refused and pointed at
`global_attach`. Put the new master on other pages with `global_attach`.

`template_save` stores the section as a section template in the site's own library
(`name` required, not listed in the platform gallery). The page is untouched, and
`sb_template_use` places a copy. With `template_id` it instead REWRITES that template's
content. This is the editor's template edit mode, reached with the full toolset: place the
template with `sb_template_use`, edit it on the page, then save it back. The write is fenced on
the template's `rev`, so an edit somebody saved in between is refused. Only the site's own
templates can be rewritten. Pages that placed the template earlier keep their own copy.

**Both refuse a subtree carrying any `globalId`, `globalRef`, `overlayId` or app-block
stamp.** A stamp copied into a stored document is how pages go blank: the next save
decomposes over the original.

## `sb_page_state`

| Arg | Type | Notes |
| --- | --- | --- |
| `site_id` | string? | Defaults to `SB_SITE` |
| `page_id` | string? | Defaults to the open page |

**A page is THREE documents, and every silent failure here is one of them being asked about
while another answers:**

| | reads |
| --- | --- |
| the editor CANVAS | the DRAFT — `GET /pages/{id}/source` |
| the STOREFRONT | the PUBLISHED row, compiled at publish time |
| this session | its own copy, read once and edited since |

"The live page has data and the canvas is blank" is the shape this exists for, and **it is
not a cache**. The draft was emptied while the published row kept the good copy. This repo
has the measured incident: a product template of 24 nodes read back bare and stored bare;
the published copy untouched, so all 19 product pages went on rendering; invisible until a
person opened the editor.

**The canvas verdict SIMULATES the editor's own gate** rather than describing it, because
the rule is three lines and nothing else can answer it (`editor/src/stores/node.ts`,
`hydrate`):

```ts
const nodes = doc?.nodes ?? {};
const rootId = doc?.root_node_id ?? '';
if (!rootId || !nodes[rootId]) { this.seedRoot(opts?.pageId); return; }
```

A document failing it is SILENTLY REPLACED by an empty ROOT — blank canvas, nothing in the
log — and the editor's next save stores that blank. The Go renderer has no such gate, which
is exactly how the two copies come apart. Read against the RAW document, never a `PageDoc`:
`PageDoc.from` repairs a `rootId` alias in memory, and the editor reads the stored bytes.

Three verdicts, and the fixes differ:

(And one warning on a canvas that is NOT blank: a root that is not `ROOT` — `sppro_1`,
`rt_<hex>` from older seeds — passes this gate, while an editor built before web_builder
`7322af49a` paints it white and may autosave it blank. `canvas.minted_root` names it and
`canvas.warning` points at `sb_page_repair`.)

- **the `rootId` alias** — repairable in one save, and named separately because the reader
  otherwise has no idea why a document full of nodes is about to vanish. It is the shape
  `editor/src/element/completionPage.ts:91` shipped before `8e40bbab`.
- **a root naming nothing** — the dangerous one, and the advice inverts: do NOT open this in
  the editor, because that save is what makes the loss permanent. Recover from a version.
- **no nodes at all** — normal for a page just created.

`drift` compares the draft's `updatedAt` against the live row's `publishedAt`, with a second
of slack because publish writes its row after reading the draft. A live row LATER than the draft
is `in_step` — every ordinary publish leaves exactly that, and this used to read `published_ahead`
and blame a cascade (TTG gap #75). A cascade that left a draft behind is reported from
`sb_publish`'s memory as `draft_ahead`, never inferred from the timestamps.

`recovery` LISTS the real recovery points rather than describing them, projected to
id / label / when because one version of a two-node page measured 1,690 bytes and a listing
of twenty realistic ones is 1.4 MB. The platform keeps autosave checkpoints, but since
web_builder `e3b2ee056` one author's saves within 5 minutes of the newest checkpoint FOLD into
that one row (it holds the latest document) — so fifteen quick saves list as ONE checkpoint, and
the moment before a risky whole-document PUT is only kept if you snapshot it (`sb_page_version`
`"save"`). A restore changes the DRAFT only, and the platform writes a `__pre_restore` version
of its own first, so a restore is itself undoable.

**A deleted page** answers its source read and save with 404; every page tool now says
`page <id> not found on site <site> (deleted, or not this site/key) — sb_page_open another page`
— a 404 is also a wrong site id or a key scoped to another site — instead of
the bare `source not found`.

`data` appears only when the page holds record lists: `record_lists` names each one's `{id,
collection, relation?}`. THE DATA IS NOT IN THE DOCUMENT — a record edit moves neither the draft
nor `drift` and needs no page publish; the storefront shows a `published: true` record within
~60 s. Rolling data back is the collection's own business (CSV export / re-upsert), not a page
version.

`editor_note` names the draft's timestamp and what it means: an editor tab opened before it
holds an older copy, because the editor loads the draft once and does not re-read it — so a
save made here is invisible there until the tab is reloaded, and that tab's next save would
store its older copy over this one.

**A page with no slug is matched by TYPE, and that is the one that fixes the 404.**
`isPresent`, copied from the editor: a page with a non-empty `slug` is already there if the
site has that SLUG, whatever its type; a page with an EMPTY slug is a TEMPLATE — reached by
an entity URL rather than by an address of its own — so it is already there if the site has
ANY page of that TYPE, because a second one would just sit there unreachable behind the
first. The list is re-checked as it grows, or two scaffold pages could both find "no page of
this type yet" true against the same stale list and both get created.

**`slug` is sent only when it is non-empty.** Sending `''` asks the server to claim the empty
slug, which is not what an empty slug means here.

**One page's failure never aborts the rest.** The app is installed by the time page creation
runs, so throwing on one page would report a failed install that actually succeeded. A refused
create is reported under `failed` with its reason, the others still run, and the whole call is
safe to repeat: a second install is a no-op and a page already there is skipped.

The scaffold pages are named in `language`, default `vi`.

**Dry run** reads the page list — the one call it makes — so the plan can say which pages are
already there rather than guess, and returns the ordered `plan` plus `present`. **Executing**
returns `installed`, `created`, `present` and any `failed`.

## `sb_undo`

Puts back what a write replaced: a page or form-document edit made through this server
(`sb_add`, `sb_set`, `sb_remove`, `sb_duplicate`, `sb_move`, `sb_bind`, `sb_event`,
`sb_template_use`, …) or a PUT through `sb_api_call`. Every page save records the document it
replaced, unless the save changed nothing; a dry run records nothing. A page is restored
through the normal save path, so an open editor sees it live and the draft revision guard
applies, and it is **refused** if anyone else saved the page since this process last did. An
undo records what it replaced, so right after one, `index: 1` is its redo; step further back by
choosing a higher index. Entries live in this process only, capped at 20; the platform's own
`GET …/pages/{pageId}/history` survives a restart.

| Arg | Type | Notes |
| --- | --- | --- |
| `index` | number? | 1 is the most recent write. Omit to **list** what is undoable |
| `all` | boolean? | List every page's entries, not only the open page's |
| `dry_run` | boolean? | Defaults to **true** |

Each listed entry carries `tool` and a `summary` of what it was asked — `"sb_remove ac_1"`,
`"sb_add flex-section under ROOT"`, `"sb_set bt_1, bt_2"` (ids and types, never values) — beside
the operation, path and time. The list is the OPEN page's saves plus every non-page write;
another page's saves are counted as `other_pages` and shown with `all: true`. Indexes are the
same either way.

Every whole-document replace this server can make is one-way: `PUT /settings` is not a patch
and a partial body erases the store's configuration; `PUT .../forms/{id}/document` replaces a
checkout's fields; `PUT .../pages/{id}/source` replaces a page. A merchant clicking through
the editor has undo. An agent had nothing, and one call does more damage.

**FOR A PAGE THIS IS THE SECOND ANSWER, NOT THE ONLY ONE — and this page said otherwise for
three phases.** It read "the platform has no page history, no versions and no restore", which
was true of the OpenAPI document and false of the platform: `saveDraftRaw` keeps autosave
checkpoints (one author's saves within 5 min fold into one row), `SaveVersion` mints a labelled snapshot, and both restore.
They carried no `@Router` line, so they reached a browser and reached nothing else — now
annotated and on the call sheet (`sb_page_version`). Reach for them first when a
page is what was wrecked: they are the platform's own and survive everything, while the log
below lives in this process and dies with it. A RESTORE CHANGES THE DRAFT, so publish
afterwards. A page DELETE is still one-way.

**A PUT therefore reads before it writes.** A PUT is a replace by definition, so what it is
about to destroy is exactly what the matching GET returns — one extra round trip on a write,
never on a read and never on a dry run. It is silent on failure: an undo that could not be
prepared must not stop the write the caller asked for, and a PUT that creates has nothing to
read.

Restoring goes back through the **same operation**, carrying only the fields that
operation's handler decodes — not the whole GET response, which holds identity and derived
columns the platform owns. Envelopes are not uniform, so those field names are looked for at
the top level first and inside a single-key envelope only if none are there:
`{ document: … }` **is** the body `PUT .../document` wants, while `{ source: … }` holds
`document` and `schemaVersion` one level down. An envelope it does not recognise records
nothing rather than guessing.

An entry is **dropped once it is put back**, so undo is a step backwards rather than a loop
between two states.

**In process, not on disk**, and capped at 20. This server only ever holds the document and
the screenshots; a snapshot directory is a new kind of thing to own, with a retention
question and a privacy question attached. The window that matters is the one where undo is
reached for — the agent discovers the damage in the session that caused it.

The listing says the open page's source path once (`page_saves`); its rows carry `index`, `at`,
`tool` and `summary` only (TTG gap #77). A `sb_template_use` row names the template, a cross-page
`sb_duplicate` the target page.
