# Changelog

**English** · [Tiếng Việt](./CHANGELOG.vi.md)

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.154.0] - 2026-12-31

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.603, where `sb_api_find` now lists an optional `refuseCode` field for uploading media from a URL, which asks the platform not to store a picture that is mostly a QR code.

## [0.153.0] - 2026-12-31

### Internal
- The bundled platform catalog is regenerated from web_builder v1.0.586, adding order response fields for gift card, delivery and tax amounts, with no change to what any tool returns.

## [0.152.0] - 2026-12-30

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.576, where `sb_api_find` now lists the required query parameters for reading a student's lesson notes (`courseId`, `lessonId`) and course questions (`courseId`), and describes reading and writing as separate operations.

## [0.151.0] - 2026-12-29

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.574, where asking the editor's AI assistant through `sb_api_call` no longer takes a `copyRights` flag.

## [0.150.1] - 2026-12-29

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.570, where creating or updating a webhook also needs the read permission for its events.

## [0.150.0] - 2026-12-29

### Added
- `sb_add` and `sb_set` can now set the card width of a swiped row on a `list-dataset` element with `config.itemWidth` (80 to 1200 px, per breakpoint, never wider than 85% of the row).
- `sb_add` and `sb_set` can now add previous and next buttons under a swiped row on a `list-dataset` element with `config.swipeArrows`, per breakpoint and off unless set.

### Changed
- `sb_outline` now accepts a `depth` of up to 10 tree levels instead of 6.
- The bundled platform catalog is regenerated from web_builder v1.0.569.

## [0.149.2] - 2026-12-29

### Fixed
- `sb_look` now stops draft preview screenshots from opening private-network addresses, including ones reached by a script in a custom-code block, unless `SB_API` itself resolves to a private address.

## [0.149.1] - 2026-12-29

### Changed
- `sb_look` with `url` and `sb_import` now accept only full `http` or `https` addresses.
- `sb_import` and `sb_import_site` now open only public addresses, including through redirects, frames and scripts, even when `SB_API` is local.
- `sb_look` with `url` now opens private-network addresses only when `SB_API` is local, including through redirects, frames and scripts.

### Fixed
- `sb_import_site` now applies the public-address check to `robots.txt` and sitemap requests and their redirects.
- `sb_import` and `sb_import_site` now drop button links with unsafe schemes such as `javascript:`, keeping the button without a link.
- `sb_import` and `sb_import_site` now keep a map or SoundCloud embed only when its address really points to that service.
- `sb_import` and `sb_import_site` no longer import Chrome's own error page as the site's content.
- `sb_media_upload` with `url` now decodes a file that the server sends gzip-compressed.

## [0.149.0] - 2026-12-29

### Added
- `sb_template_use` can now place `sb_look_carousel`, a "shop the look" block that shows the site's published looks, and its answer says in `needs` what the block requires.
- `sb_add` and `sb_set` can now build lookbook pages with the `look-image` element, `look` data sources, a "buy the look" action and the `focus` layout on `list-dataset`.
- `sb_api_find` now lists the looks operations and adds `look_traps` notes to the calls that create or replace a look.
- `sb_review` now reports look parts that have no look to read and a `focus_panel_dead` panel, and says under `looks` when the site has too few published looks for the page.
- `sb_review`, `sb_add` and `sb_function` now warn when a shop with only a free shared-host address does not run custom code, app blocks or functions.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.568.

### Fixed
- `sb_publish` with `verify` now checks path-form shop addresses at the correct URL and leaves out bands that a free address never renders.
- `sb_duplicate` now points references between copied nodes, such as an event's `targetId` or a menu row's `panelId`, at the copies instead of the originals.
- `sb_look` no longer reports cards waiting in a sideways-scrolling carousel as overflowing or overlapping, and holds the carousel still for the screenshot.
- `sb_translate` now includes `countFormat` text, which it previously skipped.

## [0.148.0] - 2026-12-28

### Added
- `sb_add` and `sb_set` can now use `config.offset` (0 to 24, one value for all breakpoints) on a `list-dataset` element to skip its first items, except on a paged grid.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.565.

### Fixed
- `sb_add` and `sb_set` now warn when rich text such as `specials.textHtml` ends in an unclosed tag, which makes the platform drop the whole formatted value.

## [0.147.0] - 2026-12-28

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.563.
- New `voucher-list` and `my-vouchers` elements now start with `config.columns` set to 1 on mobile.

## [0.146.0] - 2026-12-28

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.562.
- New `free-ship-bar`, `voucher-list`, `my-vouchers`, `my-tickets` and `countdown` elements now start with a `fontSize` of 14px instead of 13px.
- The heading inside a new `popover` element now starts with a `fontSize` of 16px instead of 15px.

### Fixed
- `sb_set` with `pin_wider` now pins an empty base value instead of a `maxWidth` of `none` on `address-book`, `order-history` and `points-card` elements, so their own `maxWidth` styling stays in effect.

## [0.145.0] - 2026-12-28

### Added
- `sb_add` and `sb_set` can now use `config.swipeRow` on a `list-dataset` element to show a grid as one sideways-swiped row per breakpoint.
- A `list-dataset` element in slide layout now accepts `config.showArrows`, which hides its arrows and can differ per breakpoint.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.559, and new lists, including those in seeded pages and app blocks, now start with `swipeRow` set to false.

### Fixed
- `sb_set` now pins `swipeRow` to false at base when you set it on a narrower breakpoint of an older list without a base value, so a phone-only swiped row does not reach the desktop.
- `sb_add` and `sb_set` now apply the desktop `showArrows` of a `list-dataset` element at base, where the published page reads it.
- `sb_set` with `pin_wider` no longer writes a `maxWidth` of `none` at base over the own styling of `list-dataset` and `text-dataset` elements, and warns instead.

## [0.144.0] - 2026-12-27

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.558, and its `carousel` guidance now says that `showArrows` and `showDots` can differ per breakpoint.

### Fixed
- `sb_add` and `sb_set` now apply a `carousel` element's desktop `showArrows` and `showDots` at base, where the published page reads them, while tablet and mobile values stay per breakpoint.

## [0.143.0] - 2026-12-27

### Added
- `sb_api_find` and `sb_api_call` now cover the AI page review route, which checks a page document for defects a visitor would see.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.556, and it now carries 1062 operations.
- The request shapes for site updates and AI messages now include `slugFromName`, `copyRights` and `chained`.
- The product page that `sb_page_create` seeds and the quick view that `sb_store` creates now cap their main product block at `maxWidth` 100%.
- The tools documentation now explains that a `name` sent to the media from-url route also names the stored file in its public address.

## [0.142.0] - 2026-12-23

### Added
- `sb_review` now also sends the open page document to the platform review and merges both results without duplicates, tagging each finding with a `source` of `local`, `server` or `both`, and falls back to local checks with a `server_review` note when the platform review is unavailable.

## [0.141.2] - 2026-12-18

### Added
- `sb_api_find` and `sb_api_call` now cover the detached AI run routes, including stopping a run and replaying or following its events.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.488, and it now carries 1060 or more operations.

### Fixed
- The API catalog is emitted in chunks so the TypeScript compiler can type it past 1060 operations.

## [0.141.1] - 2026-12-18

### Internal
- Documents how to recover a release that fails with an E404 on the npm publish step, which means the npm access token is no longer valid.

## [0.141.0] - 2026-12-18

### Added
- `sb_api_find` and `sb_api_call` now cover the Pancake POS and CRM sync apps, including the webhook URL, rotate and received-events routes.
- `sb_api_find` and `sb_api_call` now cover the AI voice routes (voice list, speak, transcribe, and the admin voice settings) and the `referenceShots` screenshot provider option.

### Changed
- Every tool description now ends with one usage `Example:` line and every top-level parameter is described.
- The bundled platform catalog is regenerated from web_builder v1.0.485, for 1059 operations.
- The runtime is upgraded to zod 4 and the latest MCP SDK, which clears a known dependency advisory.

### Fixed
- `sb_add` no longer lets two placed nodes share an id when a spec repeats a child.

## [0.140.0] - 2026-12-13

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.461, so `sb_api_find` and `sb_api_call` now cover the PayPal plan checkout, PayPal capture and billing methods routes.
- Plan checkout requests now document the optional `method` and `currency` arguments, so plans can be paid and priced in a currency other than the base.

## [0.139.0] - 2026-12-10

- feat: catalog for Builder AI wave D (analysis reports)

## [0.138.0] - 2026-12-10

- feat: catalog for Builder AI wave C (product import mapping)

## [0.137.0] - 2026-12-09

- feat(catalog): described article/role bodies from web_builder v1.0.437; inline enum refs on call sheets

## [0.136.0] - 2026-12-09

- feat(catalog): AI conversation notes route (web_builder v1.0.436)

## [0.135.0] - 2026-12-09

- feat(catalog): admin ai-models reference screenshot settings (web_builder v1.0.434)

## [0.134.0] - 2026-12-09

- feat(catalog): sync web_builder v1.0.433 — site-build credits and admin AI pricing

## [0.133.1] - 2026-12-09

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.432, so the request shape reachable through `sb_api_find` and `sb_api_call` now includes the `claimCheck` option, which drops shop claims the prompt never typed during platform-paid site builds.
- The carousel `showNav` guidance now explains that the setting is per breakpoint, so arrows can be hidden on phones only while swipe and dots remain.

## [0.133.0] - 2026-12-09

- feat(catalog): sync with web_builder v1.0.432

## [0.132.0] - 2026-12-04

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.427, so button and icon elements now offer the `close_popup` event, and `sb_event` still refuses it outside a pop-up.

## [0.131.0] - 2026-12-03

### Added
- `sb_api_find` and `sb_api_call` can now reach the theme-usage read, which reports where a theme colour token or look (style preset) is used, for 1035 operations in total.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.417, so the return-requests operation reachable through `sb_api_find` and `sb_api_call` is split into a list read and a separate merchant-files-a-return write.

## [0.130.0] - 2026-12-02

### Added
- The `sb_publish` dry run now asks the platform's publish preview and returns `problems` and `problems_total` listing what would break, such as missing pages, slug conflicts, links or menu items to unpublished pages, empty images and empty SEO, while an older platform adds only `problems_note`.
- `sb_api_find` and `sb_api_call` can now reach the `/publish/preview` and `/publish/check` operations, for 1034 operations in total.

## [0.129.0] - 2026-12-02

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.411, so the AI-models settings operation reachable through `sb_api_find` and `sb_api_call` now accepts an `escalate` boolean that re-runs a failed Edit-model turn once on Build, and a PUT that omits it keeps the stored value.

## [0.128.0] - 2026-12-02

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.403, so the `q` search on the page-list operation reachable through `sb_api_find` and `sb_api_call` now matches name or slug ignoring case and accents, and `q=/` matches every page.

## [0.127.0] - 2026-12-01

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.401, so the page-list operation reachable through `sb_api_find` and `sb_api_call` now accepts `q` to find a page by name or slug (case- and accent-insensitive), `limit` (up to 200) and `offset`.

## [0.126.0] - 2026-12-01

### Added
- The free-ship-bar element gains a `thresholdSource` setting that defaults to `shipping`, so its threshold follows the lowest free-over amount among the enabled shipping methods, while `manual` keeps the fixed `thresholdCents` value.
- `sb_api_find` and `sb_api_call` can now reach `GET /_wb/checkout/free-shipping`, which returns the site's free-shipping threshold, for 1032 operations in total.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.396, so the free-ship-bar guidance now describes the live shipping-driven threshold instead of warning that the bar cannot read it.

## [0.125.1] - 2026-12-01

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.394, so the shipping-config shapes reachable through `sb_api_find` and `sb_api_call` now carry the method free-over threshold (`freeOverCents`) and the COD surcharge (`codFeeCents`, `codFeeBps`).

## [0.125.0] - 2026-12-01

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.393, adding the page snapshot route (`GET /api/sites/{siteId}/pages/{pageId}/snapshot`) so `sb_api_find` and `sb_api_call` can reach it, for 1031 operations in total.

## [0.124.0] - 2026-11-30

### Added
- `sb_set` with `stylePreset` now applies looks to stars, progress bars, countdowns, filters and video players, and to the menu drawer overlay.
- `sb_theme` `preset_ops` with `from_node` now captures a node's config looks, and an empty string in `presets` or `preset_parts` removes a key.

### Changed
- `sb_theme` now hands a look patch or delete over to the wearers on the open page, saving the page once after the theme write, with `dry_run` on by default and wearers inside app blocks listed as `not_handed_over`.
- The bundled platform catalog is regenerated from web_builder, adding the new look families to the theme preset tables.

## [0.123.0] - 2026-11-30

### Added
- `sb_set` with `stylePreset` now applies every look family at full strength (badge, card, overlay, price, variants and quantity, with their parts), making the editor's exact writes for the host-seed hand-over, row seeds, inherited text and restore on leave.
- `sb_theme` reads looks grouped by family and accepts `preset_ops` (delete, rename, draft, move, duplicate and from_node) that run all-or-nothing with a dry run by default, where delete names the nodes wearing the look and from_node turns a node's look, forms included, into a new look.
- `sb_templates` lists saved components, and `sb_store` with `template_remove` deletes one with a dry run by default.

### Changed
- `sb_store` with `template_save` can now overwrite an existing saved component.
- `sb_theme` now waits for pending page writes before it runs.
- The bundled platform catalog is regenerated from web_builder, adding the six new look families to the theme preset tables.

### Fixed
- Deleting a look on a site with no stored theme now stays deleted, because the starter theme records its seeded starters.

## [0.122.3] - 2026-11-30

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.388, so `sb_api_find` describes the `private` flag on the assistant routes as keeping the thread for the asker only, never listed to others.

## [0.122.2] - 2026-11-30

### Changed
- The bundled platform catalog is regenerated from web_builder, so a Data list element is described as listing every row of a data collection (`datasetSource` `record`, `bind.record`) and is found by "data list" or "records" searches.

## [0.122.1] - 2026-11-30

### Added
- The bundled platform catalog is regenerated from web_builder v1.0.386, so `sb_api_find` documents the inventory adjust request body (`productId` plus `setStock` or `deltaStock`, with optional `locationId`, `variantId`, `reason` and `note`).

## [0.122.0] - 2026-11-30

### Added
- A menu preset now holds the gap between items, so `sb_set` with `stylePreset` hands the node's seed gap over per lane where the preset holds the key, keeps an author-set gap, and seeds a new menu preset with both lanes.
- The bundled platform catalog is regenerated from web_builder v1.0.384, extending the theme preset tables.

### Changed
- `sb_set` with `stylePreset` now strips the values an old built-in form or menu look left on the node, so applying a preset visibly changes it.
- `sb_theme` and `sb_set` refuse a held preset of another family before anything is written.

### Fixed
- Clearing a preset with `sb_set` (unset, `""` or `null`) now puts the node's seeds back, so leaving a look restores it.

## [0.121.1] - 2026-11-30

### Added
- The bundled platform catalog is regenerated from web_builder v1.0.382, so `sb_api_find` documents the `readData` request field on both assistant routes (the thread has read shop data: no `read_url`).

## [0.121.0] - 2026-11-30

### Added
- `sb_theme` gains the `create_presets` and `preset_parts` actions, which refuse an unknown part, a state the part lacks, a denied key family or a bad seed before anything is written.
- The bundled platform catalog is regenerated from web_builder, adding nine new preset kinds together with their part, deny and seed tables.
- The template tools save and reuse components through `kind: block`.

### Changed
- `sb_set` with `stylePreset` now adds the editor's own clearing writes (form fallback pins, form button seeds, tab, accordion and menu skins) to the same save, only when the site's stored theme holds the preset, and reports them in `preset_apply`.
- The retired form and menu look groups are removed from the catalog.

## [0.120.0] - 2026-11-29

### Added
- The bundled platform catalog is regenerated from web_builder v1.0.374, so `sb_api_find` documents the `codex` query parameter on the agent-bridge status operation, which waits briefly past an agent started without `--codex` for another that has it on a Codex site.

## [0.119.0] - 2026-11-28

### Added
- The bundled platform catalog is regenerated from web_builder v1.0.370, so `sb_api_find` documents the editor-agent request fields `reach` (offer `find_api`/`call_api` on a stream), `screen` (the route name the asker is on) and `private` (store nothing; the client keeps the thread).

## [0.118.0] - 2026-11-28

### Added
- The bundled platform catalog is regenerated from web_builder v1.0.368, so `sb_api_find` lists plan term discounts (`GET /api/plans/terms`, `GET` and `PUT /api/admin/plans/terms`) and the plan checkout quote (`GET /api/sites/{id}/plan-checkout/quote`), which prices a term with its gross amount, credit from the current plan and amount to pay.

### Changed
- The plan checkout operation now describes and documents a `months` term length in its request body, so a plan is bought for a term instead of a bare `planId`.

## [0.117.2] - 2026-11-27

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.362, so every route has its own summary and `sb_api_find` no longer flags any operation as sharing one.

### Fixed
- `sb_api_find` no longer shows the `/complete` request body on `POST /pos/sales/{orderId}/cancel`.

## [0.117.1] - 2026-11-27

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.359, so 27 operations regain their own summary and responses.

### Fixed
- `sb_api_find` no longer shows the shared summary on the refund route, and the domain action and refund routes regain their request bodies.

## [0.117.0] - 2026-11-27

### Added
- Product-tag (`/product-tags/{slug}`) and blog-tag (`/blog-tags/{slug}`) pages open as pages like a brand, including seeded store pages for both tag types.
- `sb_page_update` sets `render_for` and `default_template` on product-tag and blog-tag pages.

### Changed
- `sb_add` and `sb_set` refuse `productTag` and `blogTag` as a list-dataset `datasetSource`, because tags are single-item sources.
- `sb_review` treats a tag page as supplying its own tag and reports a tag binding elsewhere as `no_data_context`.
- `sb_publish` verification reads the product-tag and article-tag paths.
- The blank tag page note names `page_tag` narrowing.
- The bundled platform catalog is regenerated from web_builder v1.0.353.

## [0.116.0] - 2026-11-26

### Added
- `sb_form` accepts `requiredText` on `form-timeslot` fields, while `invalidText` is still refused there.

### Changed
- `sb_store` `action: "form"` and the checkout seed insert the English form template on an English site, while any other or unset locale keeps the existing text.
- The bundled platform catalog is regenerated from web_builder v1.0.344.

## [0.115.0] - 2026-11-26

### Added
- `sb_form` `action: "create"` accepts per-field limits and custom error messages: `requiredText` and `invalidText` (except on `form-timeslot`), `minChecked` and `maxChecked` for checkbox, `acceptedDates`, `minDate` and `maxDate` for date, and `maxFileMB` (1-25) for file, refusing wrong-type keys and bad values before any request.

### Changed
- The bundled platform catalog is regenerated from web_builder v1.0.342.

## [0.114.0] - 2026-11-25

### Added
- `sb_form` lists a site's forms, creates a blank or custom form from a field list in one call, merges form settings with notify-address reporting, and reads submissions paged and filtered, with writes defaulting to `dry_run: true`.

### Changed
- `sb_page_open`'s "no field document yet" error now also points at `sb_form` `action: "create"`.

## [0.113.2] - 2026-11-25

### Fixed
- `sb_duplicate` reconciles a cross-site paste with the account session instead of an API key, so a key for the target site no longer borrows its creator's standing on the source site.

## [0.113.1] - 2026-11-24

### Changed
- `sb_site_list` returns a much smaller result by dropping the repeated `effectivePermissions` of an owner's sites, timestamps, redirect settings and screenshots, while a non-owner keeps its permissions and a true template, maintenance or building flag stays.
- `sb_page_list` says the page-type table and its notes once per process, and keeps `pages` and `usually_also` on every call.
- Review findings state a problem sentence shared by every finding of the same code once under `problems[code]` instead of repeating it on each finding.
- The `tools/list` response is smaller because the per-tool `$schema` and default `execution` stamps are no longer sent.

### Fixed
- `sb_review` no longer reports a picture layer (an empty absolute block that paints its own photo or fill) as `empty_container`, so its fix no longer suggests removing the banner photo.
- `sb_review` no longer reports copy placed over an absolute picture child as `invisible_text` against the section's background.

## [0.113.0] - 2026-11-23

### Added
- `sb_store` `action: "tracking"` with `provider` and `config` writes a tracker's extra fields (Google Ads labels, a test event code, a server-events token), where `""` clears a field and the token is masked in a plan and never returned.
- `sb_store` `action: "tracking"` with `provider` and `test` sends the platform's test event.
- `sb_store` `action: "tracking"` status relays the platform's integrations health advice, and reports it as unavailable on an older platform instead of failing.
- The element catalog adds the text-dataset kind `sku` and the `product.sku` binding source, regenerated against web_builder baea13efb.
- The API catalog adds the ChatGPT Ads CAPI key, the TikTok test code and submit clicks, regenerated against web_builder fa1afd866.

## [0.112.3] - 2026-11-21

### Changed
- `sb_set` now defaults `pin_wider` to on (pass `pin_wider: false` to opt out), so a style key written at a narrow breakpoint no longer leaks to wider ones.

### Fixed
- `sb_set` pins an empty value for a wider breakpoint when no safe value exists (a preset or the element's own stylesheet sets the key, or a colour has no neutral), so neither the preset nor the element CSS is overridden.

## [0.112.2] - 2026-11-21

### Added
- `sb_store` `action: "tracking"` lists Google Ads (`google_ads`) and Microsoft Clarity (`microsoft_clarity`) trackers alongside the existing providers.
- `sb_store` `action: "tracking"` reports `serverEvents` (`status`, `error`, `at`) for a Meta or TikTok tracker that has a stored token, without ever returning the token.
- The element catalog adds the carousel `config.navPosition` key, regenerated against web_builder 7ca95442e.

## [0.112.1] - 2026-11-21

### Added
- The API catalog adds `GET /api/sites/{siteId}/forms/submissions/channels`, so `sb_api_find` and `sb_api_call` can count form submissions and orders by traffic channel (ChatGPT, Facebook, Google) over a `from`/`to` window.

### Changed
- The forms submissions endpoint in the API catalog accepts an `orderId` query parameter that returns only the response which produced that order, and the catalog is regenerated against web_builder 72a54e8.

## [0.112.0] - 2026-11-20

### Added
- `sb_store` adds `action: "tracking"`, which with no arguments lists every tracker (GA4, GTM, Meta/TikTok Pixel, ChatGPT Ads) with its ID, enabled state and problems, plus where visitors came from over the last 30 days.
- `sb_store` `action: "tracking"` accepts a pasted `text` snippet, recognises the provider, cleans the ID, and updates the existing tracker or creates a new one, defaulting to `dry_run`.
- `sb_store` `action: "tracking"` accepts `provider` and `enabled` to switch a single tracker on or off, and one provider's failure does not block the others.

## [0.111.5] - 2026-11-20

### Changed
- The element catalog is regenerated against web_builder v1.0.302, and the collection list guidance now says `collectionListType` `page_collections` lists a leaf collection's siblings (the parent's children).

## [0.111.4] - 2026-11-20

### Added
- The API catalog adds `POST /api/sites/{siteId}/integrations/detect`, so `sb_api_find` and `sb_api_call` can recognise the trackers in a pasted snippet, URL or bare id through its `text` body field.

### Changed
- The API catalog is regenerated against web_builder v1.0.301, and the integrations provider list now includes `openai_pixel` for ChatGPT Ads.

## [0.111.3] - 2026-11-20

### Added
- The element catalog adds `compareColor` for the struck compare price, which can be set per breakpoint on a price parent or on the `compare_price` child.
- The element catalog adds `valueColor` and `valueWeight` to style the chosen variant value apart from its label name.

### Changed
- The element catalog is regenerated against web_builder v1.0.299, and cart-line variant labels now count as live binding sources.
- The icon guidance now describes `config.iconSize` as the per-breakpoint glyph size in px, and the `icon` element's `iconSize` is recognised as a live key.

## [0.111.2] - 2026-11-20

### Changed
- The API catalog is regenerated against web_builder v1.0.293, so `sb_api_find` and `sb_api_call` now describe the body of POST and PUT `/api/sites/{siteId}/integrations`, including valid providers, `config.measurementId`, `containerId` and `pixelId`, pasted snippets, `?dryRun=true` validation, and the `invalid_tracking_id` error.

## [0.111.1] - 2026-11-20

### Added
- The `product-variants` element gains `maxVisible` to collapse extra colour or image values into a "+N" cell, `preselect` to choose a first value, and `pickAfter` with `pickAddedId` to show the added-to-cart pop-up instead of the cart drawer after a pick.

### Changed
- The element catalog is regenerated against web_builder v1.0.292.

## [0.111.0] - 2026-11-20

### Added
- `sb_set` takes `pin_wider` to write a base value in the same save and list it under `pinned`, so a mobile-only value no longer reaches desktop.
- The element catalog adds a colour-swatch mode, cart-line variant and `show_added`, `toggle_visibility`, breadcrumb `homeDisplay` and `separatorType`, and list-dataset navigation, growing to 620 controls and 97 binding sources.

### Changed
- The responsive cascade-tail warning now counts every wider breakpoint slot and state layer, and names each width the value reaches.
- The `unknown_key` problem names the catalog build it was judged against and advises updating sbuilder-mcp when the key is newer.
- The element catalog is regenerated against web_builder v1.0.291.

### Fixed
- `sb_review` no longer reports `static_in_dataset` for icon-only buttons, generic labels, or record-action controls in a product card.
- `sb_review` flags a hard-coded heading only inside a real repeater such as `list-dataset`, not in a single-record dataset block.

## [0.110.2] - 2026-11-19

### Added
- The `text-dataset` element gains a result-count mode (`datasetSource` `list`, `kind` `count`) that prints a `countFormat` such as "24 sản phẩm" from the page's product list.

### Changed
- The element catalog is regenerated against web_builder v1.0.285, and the `hoverSwapImage` guidance now spells out the gallery requirement.

## [0.110.1] - 2026-11-19

### Added
- `sb_add` takes `menu_item_id` to turn a menu row into a mega panel, and `sb_outline` tags the panel with its row id and label.
- The `sale-badge` element gains a `tag` mode that binds product tags, and `product-variants` gains a `showAttributes` option.
- The API catalog grows to 1009 operations, adding `POST /api/v1/code-components/preview` and `GET /api/v1/pages/{id}/preview`.

### Changed
- `sb_remove` of a mega panel clears its menu row's `panelId` in the same save.

### Fixed
- `sb_move` of a menu's mega panel and a same-page `sb_duplicate` of one are refused with a pointer to `sb_remove` or `menu_item_id`, instead of leaving a row that points at nothing.
- A mega panel added under its menu with `menu_item_id` no longer warns that it never renders.

## [0.110.0] - 2026-11-19

### Added
- `install` runs as a single guided command, `npx -y sbuilder-mcp@latest install`, that signs in through the browser by default, lets you pick a store by number, and installs into every agent in three steps.
- Running `npx sbuilder-mcp` with no arguments in a terminal prints the command to run instead of sitting silent.
- The installer speaks Vietnamese when the machine language is Vietnamese or `--lang vi` is passed.

### Changed
- `install` targets the live platform (`https://api.sbuilder.io.vn`) by default, so `--api` is only needed for a local platform.
- Client configs written by a login-style install pin `sbuilder-mcp@latest`, so a stale npx cache cannot run a version that cannot read the login session.

## [0.109.1] - 2026-11-19

### Fixed
- `sb_site_use` is no longer marked read-only, so clients that auto-approve read-only tools now ask before it changes the site every later write lands on.

## [0.109.0] - 2026-11-19

### Added
- `sb_login` signs in with a platform account through the browser device-code flow from inside the chat, returning the code on the first call, waiting for approval on the next, and signing the machine out with `action:"logout"`.
- `sb_site_use` switches the default site among the account's sites, and the new `--site` option picks the starting site.
- `install --login` runs the device-code login in the terminal and writes the client config without any key or password, skipping the browser when already signed in.

### Changed
- The login session is stored in `~/.config/sb/credentials.json`, shared with `sb login` under the same lock and re-read-before-rotate protocol, so one approval signs in the CLI and every agent window.
- A site API key is used only on its own site while the account session covers every other site.

### Fixed
- `/api/v1` calls, including the `/api/v1/media` upload retry, are refused after switching away from the key's site instead of silently writing to the key's store while reporting success.
- The browser opened for login only accepts http and https URLs and is launched without a shell.

## [0.108.0] - 2026-11-19

### Added
- `sb_components` lists a site's code components read-only, with each component's latest version and every version's `propsSchema`, and works with either a site API key or a session.
- `sb_add` and `sb_set` place and configure the `code-component` element, checking the pinned component, version and props against that version's `propsSchema` before writing, including on `dry_run`.
- `sb_add` and `sb_set` report server-derived keys such as `html`, `clientUrl` and `hydrateProps` under `derived` and return the platform's `codeComponentRender` save warning in `render_warnings`.
- The API catalog covers the `code-component` element and the code-components routes, so `sb_traits_for`, `sb_add` and `sb_api_find` recognise them.

### Changed
- `sb_set` re-checks the code component pin on `unset` and merges all edits to one node in a batch into a single check on the final state.
- The server instructions mention code components next to custom code for gaps that no native element covers.

### Fixed
- `sb_add` and `sb_set` reject code component link, image, text, richtext and enum prop values that the platform would sanitize away, such as non-http(s) links, oversized values or invalid UTF-8.

## [0.107.1] - 2026-11-18

### Fixed
- `sb_store` `site_template` works with only a site API key, reading the template's eligibility and assigned categories from the site's own template route instead of the session-only category list.
- `sb_store` `site_template` falls back to the shared category list when the server does not report `fileable`, so it no longer wrongly says the site is not in the platform organization.

## [0.107.0] - 2026-11-18

### Added
- `sb_store` `site_template` with `dry_run: false` captures a 1440×1080 screenshot of the published home page and uploads it as the template's gallery preview image, so templates built by an agent no longer appear without one.
- `sb_store` `site_template` refuses to upload a preview when the home page is a 404 or blank, and reports a failed capture as a note while keeping the template marking.
- `sb_store` `site_template` dry run returns `already_template.categories` with the categories currently assigned to a site that is already a template.

### Changed
- Screenshot capture for template previews routes every browser request through a local egress proxy that resolves DNS itself and connects only to public unicast addresses, so a custom domain or authored page cannot reach loopback, private or metadata addresses; it allows https only, blocks service workers, and is skipped only when the API base is itself local.

## [0.106.0] - 2026-11-18

### Added
- `sb_store` `site_template` offers the whole site as its organization's template with a `name`, `description` and gallery `categories`, attaching the site to `org_id` first when it has no organization.
- `sb_store` `site_template` refuses categories for an organization other than the platform organization before writing anything, and refuses `dry_run: false` without a `name`.
- `sb_store` `site_template_remove` withdraws a site that was offered as a template.
- `sb_store` `template_share` sends a saved section template to the organization's review.
- `sb_store` `template_save` accepts `description` and `categories` (slugs or ids), and its dry run returns `categories_available` with a prompt to name, describe and file the template under one or two categories.

### Changed
- `sb_store` `template_save` with `template_id` now updates the template's name, description and categories as well as its content, and reports that the content was saved when only the metadata update fails.
- `sb_templates` lists `share` and `shareNote` for each template.

## [0.105.0] - 2026-11-13

### Added
- `sb_collection` manages a site's data tables end to end: create, update and delete tables; list, add, update, delete and reorder typed fields; list, read, add, edit, delete, move and reorder records; CSV export and import; and upsert by external id. Writes, deletes and imports default to `dry_run`.
- `sb_collection` `edit` reads the record and sends it back whole with its `rev`, so an edit never unpublishes the row or drops values it did not name, and a row saved in between is reported rather than overwritten.
- `sb_collection` rejects field keys the platform would refuse before sending anything, and names the pages, forms or tables that still use a table or record it cannot delete.

### Changed
- `sb_translate` refuses `write` and `auto` for a market locale (one that borrows another language's words at its own currency) and names the language to translate instead.
- `sb_function` says functions are switched on by a platform admin rather than by `WB_FUNCTIONS`, and describes runs as subject to the site's monthly allowance rather than a plan feature.
- The generated catalog is regenerated against web_builder v1.0.237 and now covers 969 operations; the page element lists the background video and 3D background settings.

## [0.104.0] - 2026-10-30

### Added
- `sb_function` creates, test-runs, lists, reads, removes and reads logs and usage of backend functions, and manages their secrets, with writes defaulting to `dry_run` and secret values never shown in previews or results.
- `sb_function` rejects invalid slugs and keys locally, puts `compile_error` first when a build fails, and says so plainly when the platform has functions disabled or the plan has no runs.

### Changed
- `sb_api_call` redacts secret values on function secret routes, vendor admin keys and customer password fields, and redacts the whole body when it normalises an error.
- The generated catalog is regenerated against web_builder v1.0.201 and now covers 949 operations.

## [0.103.0] - 2026-10-30

### Added
- `sb_code` accepts a `language` of html, css, javascript, scss, typescript, json or text, infers it from the file extension when omitted, and refuses unknown extensions until `language` is passed.
- `sb_code` accepts `placement` set to `none`, which is the only placement json and text files take.
- `sb_code` returns a `compile_error` when a scss or typescript build fails, stating whether the previous build is still served or nothing is served.
- `sb_code` returns a `url` of the form `/_wb/code/<name>` for site-wide, enabled files with `placement` set to `none`.

### Changed
- `sb_code` sends `expectedUpdatedAt` on updates and deletes, and a `code_file_changed` conflict tells the caller to re-run.
- `sb_code` rejects scss and typescript sources that start with a wrapper tag, and re-validates css and javascript served verbatim when they move out of `none`.
- The generated catalog is regenerated against web_builder v1.0.199 and now covers 923 operations.

## [0.102.1] - 2026-10-30

### Fixed
- `sb_review` no longer reports `tag_filters_share_key` for tag filters that carry the same values, such as a desktop sidebar and its mobile accordion copy sharing one key on purpose.

## [0.102.0] - 2026-10-30

### Added
- `sb_review` reports a `tag_filters_share_key` finding when two or more tag filters that target the same list write the same `f.tag` URL key, and suggests giving each its own `filterGroupKey` with `filterMatch` set to `any`.

### Changed
- The generated catalog is regenerated against web_builder v1.0.194.

## [0.101.4] - 2026-10-30

### Added
- `sb_review` accepts an optional `page_id` and refuses with an error when it is not the open page, and its result names the reviewed page in `page`.

### Fixed
- `sb_review` scores a button with its own `transparent` background against the real surface behind it instead of the preset's fill, so it no longer reports false low-contrast findings.

## [0.101.3] - 2026-10-29

### Added
- `sb_review` reports a `filter_no_rows` finding for a filter or sort element with no enabled rows, except price filters with ranges or auto mode.

### Fixed
- `sb_add` seeds a sort select with the six product orders (newest, oldest, price, name) in the site language instead of publishing an empty panel, unless it targets a record list.

## [0.101.2] - 2026-10-29

### Fixed
- Every tool refuses an undeclared argument with an error naming the key instead of silently ignoring it, so `sb_look` no longer screenshots the wrong page when given `page_id` and reporting a 404.

## [0.101.1] - 2026-10-29

### Changed
- `sb_set` writes `clampTitle` to the base config at the default breakpoint, so turning off title clamping reaches the published page without `base: true`.

## [0.101.0] - 2026-10-29

### Added
- `sb_publish` with `dry_run` previews the pages a publish will cascade to as `would_cascade`, and lists unpublished shared masters as `shared_unpublished` with a `shared_warning` at the top of the result.
- `sb_look` measurements report `low_contrast` for text under 3:1 contrast against the nearest opaque background, and skip text over images.
- `sb_template_use` returns an `ids` map of `{id: type}` and its satellites, as `sb_add` does, and carries `template_id` in its summary.
- `sb_page_create` returns the `route` of the new page.
- `sb_review` reports `placeholder_link` for links whose `href` is `#`.
- `sb_event` with `open_page` accepts a bare `pageId` and builds the `{linkType, id, label, url}` link from the page list.

### Changed
- `sb_duplicate` to another page returns the same `copies` map as a duplicate on the open page.
- `sb_undo` lists entries more compactly, without repeating `operationId`, `path` and `fields` for the open page.
- `sb_template_use` and `overlay_attach` write seed text in Vietnamese on Vietnamese sites.
- `sb_api_find` ranks the resource at the start of the path higher and prefers the shorter path on a tie, so "list products" finds the right operation, and `pick` names a field that no record carries.
- `sb_traits_for` keeps the allowed values when it narrows a control, and suggests config keys such as `triggerType`, `Delay` and `Freq` for `popup_trigger` instead of pointing at CSS.
- `sb_review` reports a finding inside a global section with `global: true` and says it once per process, so a shared header no longer repeats under FIX THESE.
- `sb_review` reads preset backgrounds and treats image, scene and video backgrounds as dark, and `sb_import` reads band width from the section's own container.
- `sb_api_find` and `sb_traits_for` read named string types as unions of their values, such as `ArticleStatus` and `ProductStatus`, with their predicates.
- The catalog is regenerated from the latest platform, so a page's own title is no longer clamped to two lines and "View all" on a product shelf links to `/search`.

### Fixed
- Blog pages are treated as the `/blog-categories/{slug}` entity template, so `sb_review` no longer misreports their SEO or reachability, and `sb_publish` verifies a real entity address.
- `sb_publish` no longer blames the cascade when live runs ahead of the draft after an ordinary publish.
- `sb_look` with the `url` of another page no longer carries over the findings of the open page.
- `sb_review` no longer reports a dead desktop cell whose value equals base as an error when the render shows maintenance.
- Theme variable values such as `var(--wb-…)` are no longer flagged as detached from the theme.
- An edit inside a pop-up states that it applies only to the pages the pop-up is attached to, and no longer reads as site-wide.
- Disabling an animation with `{active:false}` no longer triggers a warning.
- The cascade preview in `sb_publish` no longer leaves an unhandled rejection when credentials are missing.

## [0.100.6] - 2026-10-29

### Added
- `sb_traits_for` and `sb_set` expose page-level controls on ROOT: `font_family`, `bg_color`, `bg_image`, `padding` and `class_css`.
- `sb_import_site` reports `links_unread` for pages whose links could not be read.

### Changed
- The catalog is regenerated from the latest platform, so the starter theme text styles no longer carry a `fontFamily` of "Inter".

### Fixed
- A theme text style with no font family now resolves to `inherit`, so elements take the page or site font instead of "Inter", and `default_font` no longer crashes or warns when a theme names no family.
- `sb_look` and `sb_import` no longer leak a Chrome that finishes launching after its deadline, and every page evaluation, settle and tab close now has a time limit.
- `sb_import` and `sb_import_site` replace a Chrome that hangs mid-capture once and re-read that page, and report the remaining pages as errors straight away if it hangs again.

## [0.100.5] - 2026-10-29

### Changed
- `sb_bind` returns `collapsed` with the replaced sources and a one-time note when it replaces a field's chain of several bindings with one.

### Fixed
- `sb_look` measurements report `off_canvas` for a hidden absolute box, such as a closed dropdown panel, that still widens the page, and skip only hidden boxes inside a fixed layer, such as a closed drawer.
- `sb_look` no longer treats `aria-hidden` boxes as hidden, and hidden boxes still count for width but not for overlap or small text.
- `sb_look` turns off CSS transitions before measuring, so an overlay opened just before measuring is measured at its final position.
- `sb_review` reports `duplicate_binding_field` only when a binding is shadowed by a source that is always present, because a binding before a present-only source such as `product.summary`, `rating` or `record.*` is a fallback.

## [0.100.4] - 2026-10-29

### Fixed
- `sb_look` and `sb_import` no longer wait indefinitely on a hung Chrome: launching a browser or opening a tab times out after 15 seconds, and the stalled Chrome is replaced and retried once before an error is reported.
- Closing the browser after `sb_look` or `sb_import` waits at most 3 seconds and then kills the Chrome process group, so a busy machine no longer adds 10–24 seconds after the result is ready.

## [0.100.3] - 2026-10-29

### Changed
- Element seeds, the starter theme presets and the `sb_store` overlay seeds now use `var(--wb-ts-<slug>-family, Inter)` instead of a hard-coded "Inter", following platform v1.0.187.
- The cart drawer seed now sets `maxWidth: "100%"`, including in the cart overlay seeds.

### Fixed
- `sb_review` reports `link_colour` only for buttons, because links in text and heading elements now inherit the text colour and are underlined.
- `sb_review` reports `default_font` for nodes that still hold the old seeded "Inter" fallback, compared with the font family of the element's own text style, and never for `var()` values.

## [0.100.2] - 2026-10-29

### Changed
- `sb_look` with a `node_id` inside an overlay such as the cart drawer now measures the overlay's subtree in its open state.

### Fixed
- `sb_look` reports `wider_than_viewport` for fixed, sticky or absolute boxes that overflow the viewport by more than 1px, so a 400px cart drawer on a 390px phone is no longer missed.
- `sb_review` reports `duplicate_binding_field` when two bindings target the same field, naming the binding that is displayed.
- `sb_bind` on a field with duplicate bindings replaces the first one and drops the later duplicates.

## [0.100.1] - 2026-10-29

### Changed
- `sb_outline` collapses only shared headers, footers and overlays, not global custom sections, and a collapsed line carries `collapsed: true`.
- `sb_duplicate` lists at most 40 nodes in `copies`, and past that it returns the top-level copy plus `copied` and `copies_truncated`.
- `sb_publish` shows `cascade_note` once per process, on its first appearance in a dry run or a real publish.
- The error for a missing page source now reads "page <id> not found on site <site> (deleted, or not this site/key)".

### Fixed
- `sb_store` with `action: "form"` and `node_id` places the form the same way as `sb_add` and checks that the position can be saved first, so a refused position no longer leaves a stray form behind.
- `sb_review` no longer reports `default_font` when `responsive[bp].style.fontFamily` is already set.
- `sb_review` no longer counts `background-color` or `border-color` as `color` for `link_colour`.

## [0.100.0] - 2026-10-29

### Added
- Buttons and icons accept the `clear_cart` click action, which empties the whole cart, and `sb_event` offers it on buttons.
- `product` gains a translatable `summary` field.

### Changed
- `sb_add` and `sb_set` seed a text dataset with `kind: "summary"` bound to `product.summary` instead of `product.title`.
- The catalog now lists `product.summary` among the binding sources.

## [0.99.0] - 2026-10-29

### Added
- `sb_outline` collapses shared headers, footers and overlays into one line each, and `chrome: true` expands them.
- `sb_add` returns `added` and `satellites` as `{id: type}`, and `sb_duplicate` returns `copies` as `{old: [new, type]}`.
- `sb_outline` shows the label of accordion and tab items.
- `sb_store` with `action: "form"` and `node_id` places the form into that node on the open page.
- `sb_set` reports the keys it removed (`unset`) and the keys that were not present (`absent`), and `edits[].keys` is optional when `unset` is given.
- `sb_review` and `sb_set` warn about `link_colour` when an `<a>` in `textHtml` has no `color`, because the browser paints it blue.
- `sb_review` reports `default_font` when a node keeps an element's hard-coded font on a site whose theme sets a different text font.
- `sb_undo` entries carry the tool name and a summary, and by default list only the open page, with `all: true` to list every page.
- `sb_traits_for` with `control: "layout"` names the key, its values and the fallback instead of returning `writes: null`.

### Changed
- `sb_add` translates the seed copy of new elements, such as the "No products yet" empty state, when the site locale is `vi` or unknown, as `sb_page_create` does.
- A media dataset without children inside a dataset block or cart item is seeded with `layout: "single"`, matching the editor's card preset.
- `sb_review` checks `pageSeo` and `unreachablePage` on the open page while it is still a draft.
- `sb_traits_for` states hints, animation and notes once per process, and `sb_node_read` omits `backgroundScene*` when there is no scene.
- `sb_api_find` matches on word starts, so "list" no longer returns "wishlist".
- The `sb_publish` dry run states the cascade rule, since the platform has no preview.
- The `sb_page_state` recovery note says that autosave merges once every 5 minutes per author.

### Fixed
- A page with `settings.noIndex` is no longer reported as `unreachablePage`, and the finding explains how to remove it with `seo.noIndex`.
- A deleted page now fails with "page … no longer exists — sb_page_open another" instead of a bare 404.

## [0.98.9] - 2026-10-29

### Fixed
- `sb_set` and `sb_add` no longer fail with "Cannot read properties of undefined (reading 'responsive')", even with `dry_run`, when a hidden node's `data.parent` points at a node that no longer exists.
- `sb_set` evaluates `hidden_band` against the parent chain after applying all `edits[]`, so a batch that hides a parent in narrow bands and the child at base no longer warns, and a batch that unhides the parent does.
- A phone field that looks like a confirmation field (such as "SĐT nhận mã xác nhận" or `confirmed_phone`) is treated as a re-entry field only when the form has another phone field, so a form's only phone field is reported as the phone field.

## [0.98.8] - 2026-10-29

### Added
- `sb_review` reports `hidden_desktop_dead` for a node with a dead `responsive.desktop.config.hidden` slot and says how to fix it.

### Changed
- The catalog regenerates so that `POST /_wb/account/register` accepts `phone`, `form` and `answers`, where `form` and `answers` only let the platform check the form's rules and are not stored.

### Fixed
- `sb_set` removes the dead desktop `hidden` slot when it writes or unsets `hidden` at desktop or base.
- `sb_add` and `sb_set` no longer report `hidden_band` as visible in a band where a parent node is already hidden.
- A phone re-entry field that the builder generates is no longer treated as the phone field of a register form.
- `sb_publish`, `sb_page_state` and the next `sb_publish` use the remembered cascade state only while the page's `publishedAt` is still the one the cascade recorded, so a page published through the editor or `sb_api_call`, or unpublished, is no longer treated as cascaded.

## [0.98.7] - 2026-10-29

### Fixed
- `sb_publish` drops remembered cascade page ids that no longer exist in the page list instead of sending them, so an unknown id no longer makes the platform refuse the whole batch.
- `sb_page_state` reports `draft_ahead` for a page whose draft is hidden by the cascade, matching `unpublished_drafts`.
- A queued request that is cancelled before it reaches the front of the line no longer runs, so `sb_add` no longer saves a section twice.

## [0.98.6] - 2026-10-29

### Added
- `sb_add` and `sb_set` report a `hidden_band` check, once per process, when a node is hidden at base, because that hides it only at 1440px and wider, and name the per-breakpoint writes that hide it at every width.
- `sb_add`, `sb_set` and `sb_review` report `form_register_phone` for a register form whose phone field is not named `phone`.

### Fixed
- `sb_set` and `sb_add` write `config.hidden` set at desktop to base, because the renderer reads only base for desktop and never read the desktop slot it was written to.

## [0.98.5] - 2026-10-29

### Added
- `sb_look` boxes carry a `layer` field, and a box inside a fixed, sticky or absolute layer is compared for overlap only with boxes in the same layer.
- `sb_traits_for` lists the skin tables such as `pay_card_skin` that the catalog generates for field controls.

### Changed
- Every tool that touches the open document runs in the order its requests arrive, so concurrent calls no longer interleave.
- `sb_page_open` is now required before the read commands that work on the open page, which wait for it.

### Fixed
- `sb_publish` reports pages it republished only through the cascade under `cascaded` and keeps their drafts in `unpublished_drafts` until they are published by name, because the cascade no longer hides a draft that is not live.
- `sb_set` and `sb_add` no longer treat icon-picker control names as config keys, and report `unknown_key` for `config.icon` on an icon element with a pointer to `specials.name`.
- `seed_override` for `mobile.flexDirection: column` on a flex-block flips a row stored at base, and the importer's packed-row note names the mobile row.
- `sb_review` no longer flags the merged sign-in and sign-up page on `/account` as a duplicate auth page.

## [0.98.4] - 2026-10-29

### Fixed
- `sb_review` and `sb_add` report `rich_dropped` for `specials.textHtml` links whose `href` hides `javascript:` or `data:` behind numeric or named character references, and no longer flag malformed references such as `javascript&colonalert(1)`.
- `sb_review` and `sb_add` no longer report `rich_dropped` for a `<!` sequence inside a quoted attribute value or for attributes on a closing tag, and treat `</` followed by a non-letter as a comment.
- `sb_review` no longer treats `product.priceCents` as filled by a cart line, because each cart line renders a placeholder value for it.

## [0.98.3] - 2026-10-28

### Fixed
- `sb_review` reports `no_data_context` for a cart-item only when it sits outside a cart-order or binds keys a cart line does not fill, because a cart line supplies just `product.title`, `product.image`, `product.price` and `product.priceCents`.
- `sb_review` no longer reports `no_data_context` for pricing or media seed keys inside a cart line that also binds a key the line fills.
- `sb_review` and `sb_add` report `rich_dropped` for `specials.textHtml` containing `javascript:` or non-image `data:` URLs, entity-encoded colons, comments and doctypes, and tags hidden behind `>` inside quoted attribute values.

## [0.98.2] - 2026-10-28

### Added
- `sb_review` and `sb_add` report `rich_dropped` when `specials.textHtml` contains tags or attributes outside the platform's inline allowlist, because the platform drops the whole value and renders plain escaped `text`.

### Changed
- `sb_add` and `sb_set` explain `base_only` once and list the affected keys instead of repeating the explanation per key.

### Fixed
- `sb_review` no longer reports `no_data_context` for `product.*` bindings inside a cart-item, because each cart line supplies its own product keys.
- `sb_add` no longer shows position-dependent inert hints (accordion-content, menu-drawer, satellite) when the parent is already the owning node.

## [0.98.1] - 2026-10-28

### Fixed
- `sb_set` can re-source an element whose stored `kind` is an empty string, because an empty `kind` now reads as the element's default kind instead of an unknown one.

## [0.98.0] - 2026-10-28

### Added
- `sb_theme` patches style `presets` and per-breakpoint `text_styles` (mobile, tablet, laptop), and reports `presets_pin_font` and `responsive_larger` when a change leaves presets or breakpoint overrides inconsistent.
- `sb_media_upload` accepts `paths` to upload many local files in one call, reporting failures per path while the batch continues.
- `sb_api_call` `pick` accepts dotted paths such as `variants.id` and `product.id`, and works on lists and single-object write answers alike.
- `sb_add` materializes a filter's option rows into `specials.filterValues`, and `sb_set` re-derives them when the filter is re-sourced.
- `sb_page_create` with `type` `account` opens with a heading, account-info, order-history and address-book.
- `sb_review` and `sb_add` report `text_markup` when HTML tags sit in plain `specials.text`, and `cascade_tail` per node when a narrow-breakpoint style key reaches desktop.

### Changed
- `sb_publish` with `publish_drafts` includes never-published pages, listed as `first_publish`.
- `sb_bind` replaces an existing binding on the same field and keeps its id instead of adding a second one.
- `sb_set` reports a global section or overlay once per master per process, with the node count, instead of once per node.
- `sb_store` site chrome gives the header the site name linked to `/` and a search box, and answers `brand_missing` when an API key cannot read the site name.
- Category and product menu rows keep their whole names, and categories are ordered by position, then name.
- `sb_product_shelf` builds a pricing-dataset parent with price and compare-price leaves.
- Default bindings use every binding kind the platform factory defines, such as `tags`, and an unknown kind is refused with the list of known kinds.
- The API catalog is regenerated against the latest web_builder.

### Fixed
- `sb_add` of a filter no longer renders empty, because its option rows are now written.
- `sb_set` no longer reports `textHtml` as `unknown_key`.
- `sb_review` no longer reports `empty_text` for text held in `<key>Html` or a form-link's `linkText`, no longer treats a form-link seed as `placeholder_content`, and no longer reports `no_h1` inside a form document.

## [0.97.0] - 2026-10-28

### Added
- `sb_event` can give a non-product list card a real click through the new `open_page` and `go_to_url` events and an Action group declared on dataset-block.

### Changed
- The API catalog is synced with web_builder v1.0.178, including the editor's "convert to action" prompt for a card that holds only `specials.href`.

## [0.96.0] - 2026-10-27

### Added
- `sb_bind` accepts `record.gallery.<fid>` to bind a record's gallery field into `specials.boundImages` of a childless media-dataset, and refuses it in any other sink.
- `sb_review` reports `card_source_unset` for a repeater card that names no `datasetSource` inside a non-product list, with the `sb_set` fix.
- `sb_review` reports `record_field_unset` for a record media-dataset that has children, a non-plain field or a `recordFieldType` other than gallery or image.

### Changed
- `sb_add` derives the image binding of a record media-dataset from `recordFieldType`, using `record.gallery.<fid>` for a gallery and `record.<fid>` for an image.
- The API catalog is synced with web_builder v1.0.177, including the favorites `saved` link value that opens the saved list.

## [0.95.4] - 2026-10-27

### Fixed
- `sb_add` makes a card built inside a record or category list inherit the list's non-product `datasetSource`, so the card binds its own entity and publishes its card link instead of binding `product.url`.
- `sb_add` binds brand and review lists and cards to their own entity instead of repeating products, because the default bindings catalog now reads its sources from the platform's dataset entities.
- `sb_review` no longer reports checkout, payment, shipping and catalogue gaps for a site whose lists run over `record` and which has no products.

## [0.95.3] - 2026-10-27

### Fixed
- `sb_add` keeps per-breakpoint `responsive` styles and config (desktop, laptop, tablet, mobile) instead of silently dropping them, routes a base-only config key to base and reports it as `base_only`, and refuses keys it cannot apply, such as `events` and `states`, with a message pointing to `sb_event`, `sb_bind` or `sb_set`.

## [0.95.2] - 2026-10-27

### Fixed
- `sb_page_open` reviews a record detail page with its page type, so record-bound tiles and the page's own relation list are no longer reported as `no_data_context` or `record_relation_orphan`.

## [0.95.1] - 2026-10-27

### Fixed
- `sb_review` no longer reports `empty_container` for the empty `dropdown-trigger` and `dropdown-panel` of a `select` or a `selectMode: "select"` dropdown, because the host fills them, while empty zones of a panel-mode dropdown are still reported.

## [0.95.0] - 2026-10-27

### Changed
- `sb_review` accepts a record-list filter key of the form `f.record.fld_<16 hex>[~<node>]` as an `hrefParams` name, so a card in one record list can link to another list narrowed to its record, and reserved names apply only to plain names.
- The API catalog is synced with web_builder v1.0.175.

## [0.94.0] - 2026-10-27

### Added
- `sb_bind` accepts `record.ref.<a>.<b>` and `record.money.ref.<a>.<b>` to bind a field of the record a reference names, reading the referenced collection's fields to check the target, and a text-dataset tile with `recordField: "ref.<a>.<b>"` derives its binding the way the platform does.
- `sb_review` reports `href_params_invalid`, `href_params_unresolved` and `href_params_stranded` for link parameters (`hrefParams`) that are malformed, have no record to read from, or sit on a button without exactly one click action.
- `sb_review` reports `record_favorite_invalid` for a favorites heart or tab that is wired wrongly, and `show_record_favorites` requires a `targetId`.
- Buttons gain the `toggle_record_favorite` and `show_record_favorites` actions, and the element catalog gains the `tags` field type.

### Changed
- `hrefParams` is treated as an untranslated key, and `filterMatch: "all"` is valid on record sources.
- The API catalog is synced with web_builder v1.0.174.

## [0.93.0] - 2026-10-26

### Added
- `sb_bind` accepts `record.agg.<key>` and `record.money.agg.<key>`, and a text-dataset tile with `recordField: "agg.<key>"` derives its binding the way the platform does.
- `sb_review` reports `record_aggregate_invalid` for `recordAggregates` that are malformed, which would publish an empty list, or that use `whenNone: "hide"` without an empty state.
- `sb_review` reports `estimate_invalid` for a form-estimate that does not have exactly one record term, or whose term or rule points at a node of the wrong type.
- The element catalog gains `form-estimate` and the base-only `recordAggregates` key.

### Changed
- `sb_review` accepts `agg.<key>` and `param.<name>` axes in `record_filter_invalid` when the target list defines them, rejects a param with more than one value, and accepts sort values of `agg.<key>_asc|desc`.
- `sb_review` reports `record_field_unset` for a tile bound to `agg.<key>` that its list does not define.
- The API catalog is synced with web_builder v1.0.173 and now covers 124 elements and 95 binding sources.

## [0.92.0] - 2026-10-26

### Added
- `sb_bind` accepts `record.url` and, on a page of type `record`, reads the collection linked through page-links so `record.*` bindings work outside any list, refusing `record.url` while the collection has no detail page.
- `sb_review` reports `record_option_invalid` for form-select, radio and checkbox controls with `optionSource: "record"` that lack a collection, use a label that is not an ID field, or have a parent that is not a record-sourced form-select.
- Form controls accept `optionSource: "record"` to take their options from a collection, and form-select supports `specials.urlParam` prefill such as `?hotel=rec_…&room=rec_…`.

### Changed
- `sb_review` no longer reports `no_data_context` or `record_relation_orphan` for nodes outside a list on a record page.
- `sb_set` no longer writes `optionSource`, `recordLabelField`, `recordParentField` or `recordParentNode` per breakpoint, because they are now base-only config keys.
- The API catalog is synced with web_builder v1.0.172 and gains the `record` page type, served at `/records/<id>`.

## [0.91.0] - 2026-10-23

### Added
- `sb_bind` accepts `record.money.<fid>` for number and integer Collections fields, showing the stored whole-unit value as money in the site's base currency (1850000 renders as 1.850.000 ₫).
- `sb_review` reports `record_filter_invalid` for filter and sort controls aimed at a record list whose axis is not an ID field, whose target is not a collection record list or is a relation list, whose behaviour is not `filter`, or whose sort value is not `<fieldId>_asc|desc`.
- Filter controls accept `filterSource: "record"` to filter and sort record lists through the `?f.record.<fld>~<list>=…&s.<list>=<fld>_desc&p.<list>=2` URL contract.

### Changed
- `sb_set` re-derives a text record tile's binding when `recordFormat`, `recordField` or `recordFieldType` changes, so choosing `recordFormat: "money"` switches it to `record.money.<fid>`.
- The API catalog is synced with web_builder v1.0.171, and `recordFormat` is now a base-only config key.

## [0.90.0] - 2026-10-22

### Added
- `sb_review` reports `record_relation_unset`, `record_relation_orphan` and `record_relation_no_empty` for relation lists, and `hardcoded_dataset` for custom-code scripts that embed a data table.
- `sb_page_state` returns `data.record_lists`, so editing a record changes no draft and the page needs no publish.
- The Collections call sheet documents `rev` and `stale_record`, whole-unit integer money (unlike `priceCents`), upsert by `externalId`, `in_use`, pagination and the 60-second cache.
- The API catalog is refreshed to 919 operations, and `/api/plans` and `/api/locales` are now part of it.

### Changed
- `sb_bind` accepts `record.id` and builds relation lists.
- `sb_bind` reads the real fields of every collection visible to the row, including the parent row of a relation list, before writing, and refuses a field ID that does not exist, a gallery field, a wrong richtext form, or a node outside every record row.
- `sb_bind` reports 401, 403 and 404 responses from the field lookup verbatim, and `force` overrides its refusals like any other soft guard.
- Request shapes show Go string types that have a validator as a union of their allowed values, such as `"text" | … | "gallery"`, instead of the type name.

## [0.89.0] - 2026-10-14

### Added
- `sb_add` builds a record list from a Collections collection, using a `list-dataset` with `datasetSource: "record"` and `recordCollectionId`, whose text and media tiles show one field each through `recordField` and `recordFieldType`.
- `sb_bind` accepts `record.<fid>` and `record.html.<fid>` as binding sources for a Collections field.
- `sb_review` reports `record_list_unsourced`, `record_field_unset` and `no_data_context` for record lists that are missing a collection or a field, and for `record.*` bindings used outside a record list.
- The API catalog is refreshed to 892 operations, adding collections, fields, records with CSV import and export, `/api/v1/collections`, forms that save into data tables, GrabFood and MISA.

### Changed
- `sb_set` re-derives an element's bindings when `recordField` or `recordFieldType` changes, and the `record*` config keys are written to base only.
- `sb_bind` refuses a `record.*` source that names no field ID, `record.<fid>` into `specials.boundHtml`, and `record.html.<fid>` into `specials.boundText`.
- `sb_traits_for` returns `{group, same_as}` for a control group that repeats an earlier one, which keeps the result within the token budget.

## [0.88.1] - 2026-10-12

### Added
- The API catalog is refreshed to 853 operations, including device sign-in for the CLI; the device approval operation cannot be called with a session.

### Fixed
- Every tool call keeps working after the access token expires, because a rejected session token is refreshed once and the call is retried once; API keys are never refreshed.
- Concurrent rejections share a single token refresh, and signing out or back in during a refresh is no longer overwritten.
- `sb_media_upload` and `sb_live_join` reconnects refresh the token before it expires, so uploads and live sessions survive past the token lifetime.

## [0.88.0] - 2026-10-12

### Added
- `sb_review` reports `default_seed_copy` for pages built earlier that still carry the English seed copy, such as "Add To Cart", on a Vietnamese site, with the Vietnamese wording to use instead.

### Changed
- `sb_page_create` writes the store page seeds in Vietnamese for a Vietnamese site, taking the locale from the site's settings when none is passed.
- `sb_page_create` uses English thank-you copy on the completed-order page of an `en-US` site.
- `sb_review` words its `categoryImages` note to say that a collection tile without an image now shows a placeholder instead of a broken image.

## [0.87.0] - 2026-10-12

### Added
- `sb_review` reports `example_copy` for text, labels and alt text that still carry a built-in layout's example copy, such as "Tiêu đề chính", invented figures, promises and customer quotes.
- `sb_review` reports `invisible_text` for text whose colour matches its background.
- `sb_review` reports `demo_variant_options` for a variant picker that shows fallback options instead of the product's own.
- `sb_review` reports `empty_page` for a page that has only a header and footer.
- `sb_review` flags product categories without an image as a `categoryImages` readiness gap when the page shows category tiles.
- `sb_template_use` reports how many elements still carry the layout's example copy.
- `sb_page_create` reports how many findings a seeded layout skeleton already has, so the placeholder copy and empty slots get filled.

### Changed
- `sb_api_find` and `sb_api_call` resolve an operation id regardless of letter case, so `{siteID}` and `{siteId}` reach the same route when the match is unique.
- `sb_import` reads page tokens only from bands on a light ground, so an inverted band such as a call-to-action no longer supplies the page's button fill.

### Fixed
- `sb_add` on the page root without `index` places the new section before the footer instead of after it, which the band-order check refused to save.
- `sb_review` no longer reports `off_canvas` findings for a header's closed mobile menu.

## [0.86.0] - 2026-10-12

### Added
- `sb_api_find` and `sb_api_call` reach 849 platform operations, including the GrabFood delivery app: connecting a site, listing the orders it pushes, and accepting or rejecting them.

## [0.85.0] - 2026-10-11

### Added
- `sb_api_find` and `sb_api_call` reach 843 platform operations, including reading, editing and deleting a site (name, slug, subdomain redirect, `maintenanceMode`), site members and site export.
- `sb_review` suggests switching a shop in maintenance mode back on with `sb_api_call` on `patch:/api/sites/{siteId}`.

### Fixed
- `sb_api_call` names "the handler's body" instead of "(inline)" in its `unknown_keys` note when the handler has no named body struct.
- Issuing tickets through `tickets/issued` no longer requires an `eventId`.

## [0.84.0] - 2026-10-11

### Added
- `sb_api_call` reports `unknown_keys` for body keys the handler's Go struct does not have, which the platform otherwise drops silently (for example `price` on a delivery method saves `feeCents` as 0 and still returns 201).
- `sb_review` flags `cartLine.*` bindings used outside a cart-order context as `no_data_context`.

### Fixed
- Undoing an `sb_move` rewrites only the node that changed instead of all five nodes on the page, because document comparisons no longer depend on the key order the platform returns.
- The request shape of the `/refund` and `/refund-via-gateway` operations is now `refundRequest` with `note`, so `sb_api_call` no longer validates them against the charge shape.

## [0.83.3] - 2026-10-11

### Fixed
- `sb_page_create` rejects a page `type` that does not exist and lists the valid types, instead of letting the platform silently store it as `page`; a `home` type points to `is_homepage: true`.
- `sb_page_state` and `sb_page_version` take the site of the open page when `SB_SITE` is not set, instead of refusing with "no site".

## [0.83.2] - 2026-10-11

### Added
- `sb_api_find` and `sb_api_call` reach 833 platform operations.

### Fixed
- The server logs the device session out when the process exits (stdin closes, SIGTERM, SIGINT) and before `sb_connect` signs in again, so leftover MCP sessions no longer count against the platform's 10-device limit and push the merchant out of the editor.
- Closing Chrome after a screenshot no longer kills the process before the logout runs.

## [0.83.1] - 2026-10-11

### Added
- `sb_bind` accepts `brand.*` and `blogCategory.*` binding sources, raising the known binding sources from 82 to 94.

### Changed
- `sb_page_create` with the `brand` or `course` page type, or with `seed: false`, returns a `next` hint explaining how to build the page, since publishing an empty one makes every entity URL answer 500.

### Fixed
- `sb_review` no longer reports `dead_binding_source` for valid `blogCategory.*` bindings.

## [0.83.0] - 2026-10-11

### Added
- `sb_api_find` and `sb_api_call` reach 830 platform operations, including product brands, blog tags, e-invoicing (providers, issuance queue, seller settings) and food-delivery apps.
- `sb_page_create` and `sb_page_update` know the `brand` page type, which serves `/brands/{slug}`.

### Changed
- `sb_review` reports a `brandPage` gap when the site has product brands but no published brand page, since every `/brands/{slug}` URL answers 404 until one exists.

## [0.82.7] - 2026-10-11

### Fixed
- `sb_template_use` inserts a site's own template into the open page, instead of reporting success while the page stays empty; `dry_run` sends no request.
- `sb_page_update` accepts `default_template` and `render_for` on brand template pages.

## [0.82.6] - 2026-10-10

### Fixed
- `sb_store` with `action: "app"` reports a successful app install as a success, reading the `appKey` the platform returns instead of a nonexistent `key`, so installing an app such as courses now creates its pages.

## [0.82.5] - 2026-10-10

### Fixed
- `sb_api_call` accepts `site_id` like every other tool and uses it to fill `{siteId}`, so calls no longer demand `path_params` when `SB_SITE` is unset.

## [0.82.4] - 2026-10-10

### Fixed
- `sb_media_upload` with `url` enforces a total time limit on the download, so a server that trickles bytes can no longer hang the call.
- `sb_media_upload` with `url` rejects a download that switches protocols, closes without answering or returns a status outside 200–599, instead of hanging or crashing the MCP process.
- `sb_media_upload` with `url` refuses a file larger than the platform's 100 MiB upload cap, early by `content-length` and while the body arrives.
- `sb_media_upload` with `url` honours the requested IP family and rejects unparseable resolved addresses during the address check.

## [0.82.3] - 2026-10-10

### Fixed
- `sb_media_upload` with `url` pins the address check to the connection itself, so a DNS answer that changes between the check and the connect (DNS rebinding) can no longer reach a private or loopback host.
- `sb_media_upload` with `url` sends a user-agent header when it fetches a file, so CDNs that answer 403 without one now serve the download.

## [0.82.2] - 2026-10-10

### Fixed
- `sb_media_upload` with `url` resolves the host's DNS and refuses the fetch if any address is private, loopback, link-local, cloud-metadata or otherwise special (IPv4 and IPv6, including `::ffff:127.0.0.1`, 6to4 and Teredo forms).
- `sb_media_upload` with `url` follows redirects one step at a time, re-checking every hop against the same address rules and stopping after four.
- `sb_media_upload` with `path` restricts `.pdf` files to the allowed directories by the real file name rather than the name given.

## [0.82.1] - 2026-10-10

### Fixed
- `sb_api_call` with `file` now refuses to read or write anything but catalogue spreadsheets (`.xlsx`, `.xls`, `.csv` for upload; `.xlsx`, `.csv`, `.pdf` for download), checked on the real file after symlinks resolve and only inside the working directory or a temp directory, and never a dotfile or dot-directory.
- `sb_media_upload` with `path` accepts only media files judged on the real file rather than the `name` argument, with `.pdf` allowed only from the same two directories, so a secret file renamed to `x.png` no longer reaches the public CDN.
- `sb_media_upload` with `url` fetches only public http(s) addresses when the platform cannot download them itself, refusing loopback, private-network, link-local and cloud-metadata hosts, and no longer takes the file type from `name`.

## [0.82.0] - 2026-10-10

### Added
- `sb_api_call` accepts `merge` on a PUT to deep-merge `body` over the current record before sending, so a PUT that replaces a whole record (settings, orders, payment gateways) keeps the fields the caller omits.
- `sb_api_call` accepts `file` to send a local file as multipart (for example a product import spreadsheet), and a GET with `file` saves the response bytes to a new path without overwriting an existing file.
- `sb_api_call` accepts `if_match` and reads the version itself on routes that require `If-Match`, such as the shipping-config PATCH, and a `shipping_config_moved` conflict names the route to re-read.
- Form fields in the element catalog gain `urlParam` and `hideOnPage` settings.

### Changed
- `sb_api_call` on a PUT without `merge` returns a `replace_warning` listing the fields the write would erase, and its `dry_run` preview shows only the caller's body, never data read from a GET.
- The shipping readiness check points at the shipping-config route, because the v1 route answers 409 on a site that has saved rules.

## [0.81.1] - 2026-10-10

### Fixed
- `sb_set` and `sb_add` suggest the right icon for a misspelled name, ranking names that contain the typed word first, then close typos by edit distance, and honoring a `Fill` or `Line` suffix the caller wrote.
- `sb_duplicate` with `to_page_id` reports that `parent_id` is not on the target page and says to omit it or read ids with `sb_outline`.
- `sb_media_upload` of a font file tells the caller how to create a font family instead of suggesting `sb_set` with `src`.

## [0.81.0] - 2026-10-10

### Added
- `sb_set` and `sb_add` warn with `unknown_icon` and the nearest valid name when an icon key is not in the editor's icon list, and `sb_review` reports the same finding.
- `sb_catalog_search` finds icons with an `icon:<word>` query, and `sb_traits_for` returns `icon_keys` for elements that take an icon.
- `sb_duplicate` accepts `to_page_id` and `to_site_id` to paste a section onto another page or another site, running every check before the target page changes.
- `sb_store` with `action:"template_save"` accepts `template_id` to overwrite an existing template's content, guarded by its revision.
- `sb_media_upload` accepts font files (woff2, woff, ttf, otf).

## [0.80.0] - 2026-10-10

### Added
- `sb_translate` enables languages, lists a page's translatable strings as missing, done or outdated, writes translations, auto-translates and reviews them.
- `sb_code` reads and writes the site and page custom code files, merging an update into the stored file because the platform's PUT replaces the whole record.
- `sb_page_version` lists, snapshots and restores page versions and history, then reloads the open page.
- `sb_page_update` accepts `default_template`, `render_for` and `render_default` to assign a template to a page.
- `sb_page_update` edits a page's SEO and metadata, merging `settings` instead of overwriting them.
- `sb_store` with `action:"global_promote"` turns a section on the open page into a new shared section, and `action:"template_save"` saves a section as a template, both previewing the plan under `dry_run`.

### Fixed
- `sb_store` with `action:"global_promote"` validates the save before creating the master, removes the master if the save is rejected, and refuses subtrees carrying a global, overlay or app block stamp.

## [0.79.0] - 2026-10-08

### Added
- `sb_traits_for` and `sb_set` expose the `scroll_to` action on button, icon and image elements.
- `sb_traits_for` and `sb_set` expose `specials.step` on `form-number` fields, where `1` accepts whole numbers only, along with a form-skin `number_step` control and guidance on when to use it.

### Changed
- The catalog is regenerated from the current platform, and `form-number` defaults now carry per-field `maxValue` and `step` values.

## [0.78.0] - 2026-10-08

### Added
- `sb_store` with `action:"form"` accepts `settings` (booking options such as `maxPerSlot` and `minStayNights`), validates them against the platform's `forms.Settings` shape, and reports `booking_app_required` when the booking app is missing.
- `sb_review` reports `form_options_empty`, `form_timeslot_dead` and `form_booking_dates` findings for booking-style forms, and `sb_add` and `sb_set` warn on a `form_field` problem.
- Catalog search treats `đ` as `d`, defaults to Vietnamese content, and ranks form templates (for example "đặt lịch" to booking) before title matches.

### Changed
- The catalog is regenerated from the current platform, now covering 123 elements and 814 operations.
- `order_goes_nowhere` in `sb_review` respects the `afterSubmit` redirect of a form record.

### Fixed
- `sb_add` now adds fields to the root `form` of a form document, inserting new fields above the submit button or step bar as the editor does, and refuses fields on the root of a multi-step form.
- Duplicate `specials.name` and `mapTo` values on a form are refused before saving instead of failing with a platform 409.

## [0.77.0] - 2026-10-08

### Added
- `sb_catalog_search` ranks exact type and name matches first, then whole words, then element keys and vocabulary values, so searches such as pagination, sort or load_more find the right element.
- `sb_traits_for` reports `base_only`, `preconditions`, `events`, `binding_events` and `bindable` for an element, and marks controls that write base-only keys with `responsive:false`.
- `sb_add` and `sb_set` return a `checks` list (`unknown_key`, `unknown_value`, `form_rule` and others) in place of `value`.
- `sb_review` reports `invalid_action`, `action_missing_target`, `no_data_context` and `unread_value` findings, and returns the `custom_code_native` maintenance hint separately under `advice`.
- `sb_page_open` with `form_id` edits a form's document fields, including fields, defaults and dependent-field rules, using a rule vocabulary generated from the platform.
- `sb_undo` undoes and redoes page operations, and refuses when the undo would erase live edits.

### Changed
- `sb_bind` refuses a field that cannot be bound, and `sb_event` refuses an action with no target (url, popup id or `targetId`) unless `force` is set.
- The `dry_run` of the eight writing tools runs the same validation step as a real save and returns `would_refuse`, without consuming warnings, and a `sb_template_use` dry run no longer changes the open page.
- `scroll_to` projects an `href` of `#id` and checks `targetId`, waiting for the platform to release the matching change.

## [0.76.4] - 2026-10-08

### Added
- `sb_look` reports two new layout findings, `title_bar_stranded` and `title_bar_offcenter`, when a hand-built heading-plus-action row leaves the button short of the right edge or off the heading's centre line, and skips rows that declare a centred layout.

### Fixed
- `sb_import` and `sb_import_site` now map a heading beside a single action such as "Xem tất cả" to a space-between row with centred alignment, so the button sits on the right edge, shares the heading's centre line, and stacks left-aligned on mobile.

## [0.76.3] - 2026-09-28

### Fixed
- `sb_review`'s `catalogue` readiness gap now reads "1 product" instead of "1 products" when the store has exactly one inactive product and none active.

## [0.76.2] - 2026-09-28

### Fixed
- `sb_review`'s `productImages` gap now reads "1 active product has no image" instead of "1 active product have no image" when only a single active product is missing `images`.

## [0.76.1] - 2026-09-28

### Fixed
- `sb_review`'s `unreachablePage` gap now reads a page's `/source` response under its `source.document` envelope instead of a bare `document`, so a link found in another page's body is actually counted; previously every page appeared to carry no links and every candidate page was reported unreachable.
- `sb_review`'s `no_h1` finding no longer points at a shared header's brand line when that header is composed onto every page; it now recognizes a shared section by either its stored `globalRef` stamp or its composed `globalId` stamp, and fires only on a page's own heading, staying silent when a page has no heading of its own.
- `sb_review`'s `pageSeo` gap now reads "1 page carries" instead of "1 page carry" when only a single page is missing `settings.title` or `settings.description`.

## [0.76.0] - 2026-09-28

### Added
- `sb_review` gains a `siteFooter` readiness gap: since `sb_store` action `chrome` builds the shared header and treats the footer as an opt-in flag on a separate call, a site built this way can end every page at its last section with no policy links, no contact, and no copyright line; it fires once the site already has at least one global section and two or more pages but no footer among them, pointing at `sb_store` action `chrome` with `footer:true`.

## [0.75.0] - 2026-09-28

### Added
- `sb_review` gains a `productImages` readiness gap: since the renderer falls back to its grey `ImagePlaceholder` whenever a node has no `src`, an active product created without `images` shows that same placeholder on every card, cart line, and its own product page with nothing erroring anywhere; it counts active products with no non-empty `images` entry and fires after the pricing gaps, pointing at `sb_media_upload` (or `POST /api/media/{siteId}/from-url`) followed by a `PUT` of the product with `images: [url, …]`.

## [0.74.1] - 2026-09-28

### Fixed
- `sb_review`'s `unreachablePage` gap no longer false-positives on a page that is only linked from the body of another page, such as a "read our story" button on the home page; when a candidate orphan page is found, it now also reads the other published pages' bodies (up to 40) and counts any href found there as reaching it.

## [0.74.0] - 2026-09-28

### Added
- `sb_review` gains an `unreachablePage` readiness gap: since a menu is a record separate from the page it links, a site can publish a page that no menu item and no href in the shared header, footer, or open page points at, so the address resolves and the sitemap lists it while no visitor ever arrives; it checks only published content pages (never the home page) and stays silent until both the menus and the shared sections have been read.

## [0.73.0] - 2026-09-28

### Added
- `sb_review` gains a `no_h1` finding: every heading on a page ships as h2 (the renderer's default `htmlTag`, shared by `text` and `text-dataset`), so a page with headings and no h1 has no main title for a search engine or a screen reader, invisible on the canvas; it fires on the first heading in the page's own bands, skipping overlays.
- `sb_review` gains a `homepage` readiness gap: a site resolves "/" by the `isHomepage` flag, so a site whose pages all carry slugs answers 404 at its own front door while every page reviews clean; it reports a draft home page separately from no home page at all, and stays silent when the page list does not carry the flag.

## [0.72.0] - 2026-09-28

### Added
- `sb_review` gains a `pageSeo` readiness gap: it lists published page, about, contact, policy, faq, and blog pages missing `settings.title` or `settings.description`, since the storefront falls back to the site name as `<title>` and drops the meta description entirely when either is unset, leaving every such page indistinguishable in a search result even though nothing on the canvas or in a screenshot shows it.

## [0.71.0] - 2026-09-28

### Added
- `sb_review`'s `catalogue` readiness gap now reports "N products and none active" separately from an empty catalogue, for a store whose products were all created without `status` and stored as drafts.
- `sb_api_find`'s `product_traps` gains a `status` trap: a product created without `status` is stored as "draft" — the storefront never lists it and the checkout refuses it as a line — even though the write still answers 201.
- The translation call sheet (via `sb_api_find`) gains `review_gate`, explaining that `PUT /api/v1/translations` defaults a row's `source` to "machine", which is stored and counted but never shown on the storefront, in search, in slug routing, or in shopper mail until `POST /api/sites/{siteId}/translations/review` (or its `/bulk` form) approves it.

### Changed
- The generated catalog was regenerated against the platform (`web_builder` `84f1f10bc`): flash sale campaign listing operations gain query parameters `q`, `status`, `limit`, and `offset`; the order/checkout request shapes now catalog a `locale` field that snapshots the shopper's storefront language at checkout; `slug` is now catalogued as a translatable field on products, categories, articles, blog categories, courses, and pages; and `review` is no longer a translatable entity type.

## [0.70.0] - 2026-09-26

### Added
- `sb_review` warns once per site (`cartDrawerThumbnail`) when a cart drawer seeded before the platform fixed its seed renders a line's thumbnail as a gallery (feature image plus a thumbs strip) squeezed into a 64px line, and `sb_store` action `cart` with `relocalize: true` now also fixes it, setting that thumbnail to a single image through the open page's save.

### Changed
- `sb_store` action `cart`'s `relocalize` no longer requires `settings.locale` to be set when the only thing left to fix is a gallery thumbnail; it still refuses when there is neither a locale word nor a thumbnail to relocalize.

## [0.69.0] - 2026-09-26

### Added
- `sb_store` gains action `checkout_sync`, which re-reads a store's current payment gateways and shipping methods into every existing order form (keeping each method's own label) and republishes the checkout pages, for when a gateway or shipping method is added after the checkout was built and the form's select is left pointing at stale options.

### Changed
- The generated catalog was regenerated against the platform (`web_builder` `a3a735283`): a cart-line's image now catalogs as a single thumbnail instead of a bottom strip, and a category's derived `slug` is now catalogued.

### Fixed
- The catalog generator was dropping every Go field that carried a trailing line comment, silently hiding `slug`, `parentId`, and `position` on categories and `description`, `images`, `attributes`, and `variants[].priceCents` on products from the catalog; `sb_api_find` also now reports a described body for `POST /api/sites` instead of `undescribed`.
- `sb_media_upload` and the store's own upload path now read the uploaded file's URL from the response's top-level `url` when the asset entry itself carries none, instead of reporting every successful upload as having no URL.
- `sb_store` action `chrome` now builds a footer whenever its columns carry two or more links in total, instead of skipping it whenever every individual column holds fewer than two — a footer with two columns of one link each was rendered empty.

## [0.68.0] - 2026-09-25

### Changed
- The generated catalog was regenerated against the platform: two new dataset elements, `flash-sale-price` (a product price that swaps to the sale price while a flash sale covers the product) and `flash-sale-progress` (a stock/urgency bar for a running flash sale), and the `countdown` element gains a `sourceFlashSale` option that counts down to the flash sale running right now instead of a typed end time.
- The catalog now carries 6 new flash-sale operations (list active flash sales, and list/create/get/update/delete a site's flash sales), discoverable through `sb_api_find` and callable through `sb_api_call`.
- Card and chip defaults across the catalog — account, voucher, countdown, tab, accordion, variant, and filter elements — now read the theme's `var(--wb-sc-*)` tokens instead of a hardcoded color, so a dark-themed site no longer shows dark text pinned to a light background on these elements.

## [0.67.0] - 2026-09-25

### Added
- `sb_review` warns once per site (`cartDrawerLanguage`) when the site's cart drawer still carries another locale's seed words, and `sb_store` action `cart` gains a `relocalize` argument that rewrites exactly those words to the site locale's seed, leaving merchant-edited text untouched; a real run needs a page of the site open, since the drawer is written through the page save.

### Changed
- The generated catalog was regenerated against the platform: a category/search card's media-dataset repeater now shows a single thumbnail instead of a strip, and several defaults (form/menu hover, cart-count badge) now read the theme's `var(--wb-sc-*)` tokens instead of a hardcoded color.

### Fixed
- A non-GET write to a shared global section, or a global/overlay frame from the live room, now marks the open page's copy stale when it composes that master, so the next save re-pulls the page instead of decomposing an old header, footer, or cart drawer back over the merchant's change.
- `sb_store` action `cart`'s dry run now explains why a newly created drawer would come out in English — unreadable site settings, an unset `settings.locale`, or a locale with no seed — instead of staying silent about the fallback.

## [0.66.1] - 2026-09-25

### Fixed
- The cart drawer's empty-state heading and helper text now localize with the rest of the seed, so a site's own language no longer reverts to "Your cart is empty" and "Add something you like and it will show up here." on an empty cart.

## [0.66.0] - 2026-09-25

### Added
- `sb_add` can now create a satellite on its host — such as the `cart-count` badge on a cart icon — instead of refusing it as a non-container, and `sb_remove` removes one and clears the host's reference to it; the `cartCount` readiness remedy now names `sb_add`.
- `sb_store` action `cart` now seeds the site's cart drawer in the site's own language, read from `settings.locale`, instead of always seeding English, falling back to English when no per-locale seed exists.
- `sb_store` action `chrome` now builds a real site menu and wires the header to it — a hover/dropdown desktop menu hidden on mobile, a hamburger drawer holding its own vertical menu on mobile, an account icon to `/account`, and a cart icon carrying `open_cart` badged by `cart-count` — replacing the row of buttons `sb_review` itself flagged as `handbuilt_menu`; it also creates the site's cart drawer when the header's cart icon would otherwise open nothing.
- `sb_review` warns once per site (`site_language`) when the page's copy doesn't match the site's `settings.locale`, and `sb_theme` gains a `locale` argument to set it.
- `sb_publish` lists other pages with unpublished drafts as `unpublished_drafts`, and `publish_drafts: true` publishes them in the same call.
- A page save now sends the draft's revision as `baseRev` and yields — re-pulling and rebasing — when the platform reports the draft moved underneath it (`source_stale`) or broadcasts a newer revision; it names the live peer on a save (`X-WB-Live-Peer`) only once every patch in that save is confirmed acknowledged by the room, so an editor tab with unsaved edits can adopt the save instead of quietly losing it later.

### Changed
- A page-document write that bypasses `sb_set` — a raw `sb_api_call` PUT, `sb_page_repair`, a version or history restore, or a `sb_store` flow — now reaches a live editor watching that page as ops and marks this session's own copy stale, instead of one side silently overwriting the other.
- The generated catalog was regenerated against the platform: 120 elements and per-locale cart drawer seeds.

### Fixed
- Closed several races in the save-and-rebase path that could lose an edit under concurrent access: a 409 rebase no longer republishes ops already sent to the room, a finishing save no longer clears another in-flight save's slot, a peer's edit landing mid-save is no longer discarded by that save, a source frame arriving during a re-read is judged against the revision it actually reports, and an editor's own change is no longer mistaken for this session's unsaved edit.
- Rejoining a live room no longer vouches for ops the previous room never acknowledged, and the auth/session frame is never reported as a snapshot provider (`noSnapshot`), closing two ways a stale save could be replayed under a peer's name.
- `sb_theme`'s locale write no longer partially applies: it validates the language tag and reads settings before the theme PUT, tries the full settings body with every credential before falling back to a locale-only body, and writes the locale only after the theme save and every other check succeed.
- `sb_store` action `chrome` no longer overwrites a merchant's fully-linked menu when a transient lookup failure makes it look unresolved, and now fills a reused placeholder menu (four `type:none` rows) in with real links instead of leaving it empty; its dry run now summarizes the cart drawer it would create instead of embedding the full seed document.
- A product card's image now shows as one square thumbnail instead of a strip of three empty ones, and a category tile now binds `category.image` instead of the product-image binding it inherited from the generic media pattern.
- `sb_review`'s `categoryScope` gap now fires only when the open page is the shared category template with every product repeater pinned to a named collection, not on every site with more than one category.
- `sb_review`'s `order_goes_nowhere` gap now judges only the checkout form, no longer flagging every login, register, forgot-password, and reset-password page because the cart drawer composed onto them also holds a cart total.
- A nested satellite given as part of a node spec is now seeded and attached correctly instead of being born bare or refused as a child of a non-container.
- Every page `sb_page_create` and `sb_store` create now mints fresh node ids instead of shipping the codegen placeholder ids verbatim, so two pages of the same type no longer share ids.
- `sb_page_state` now reports `canvas.minted_root` when a page's root node isn't called `ROOT`, warning that an older editor may paint it blank and autosave over it.
- The page a `sb_store` action `form` flow creates now wears the site's global header and footer, matching pages created by `sb_page_create`.

## [0.65.0] - 2026-09-25

### Added
- `sb_page_create` now infers the page's type from its name (about, contact, policy, faq) when no `type` argument is passed, and opens it with that purpose's own layout.
- `sb_page_repair` is a new tool that renames a page's root node to `ROOT` on one page, or every page on a site, when an older seed minted a different id (`sppro_1`, `rt_<hex>`); it defaults `dry_run` to true and lists the pages it would touch before writing anything.
- `sb_page_open` now reports `minted_root` when the opened page's root node is not called `ROOT`, warning that an editor built before web_builder `7322af49a` renders such a page as a blank white canvas and may autosave an empty document over it.
- `sb_store` action `form` now creates a login, register, or contact page as its own purpose type (`login`, `register`, `contact`) instead of a generic `page`, matching the platform's own routed page types.

### Changed
- Every page document this server writes — `sb_page_create`'s seed, `sb_store`'s checkout and app-scaffold creates, and any raw `sb_api_call` carrying a page document — now leaves the process rooted at `ROOT`, healed in transport regardless of which tool produced it.
- A session whose save is rejected because the page changed underneath it now re-pulls the fresh document and reapplies the pending patches once automatically, instead of always requiring the caller to re-read and redo the edit; it still fails loudly when the other side touched one of the same nodes or local edits were unsaved.
- `sb_page_list`'s `page_types_note` now explains that about, contact, policy, faq, login, and register name a content page's purpose with its own type and icon, and that `sb_page_create` picks that type from the name automatically.
- The generated catalog was regenerated against the platform: 119 elements and 568 operations, including 18 page types and coverage for `FormKnobs`, `TextFieldKnobs`, and `SearchPanelKnobs` field-skin keys.
- `sb_import_site`'s page-token reader now reads only the page's own bands when picking up heading, text, and button styles, skipping a composed global header or footer so an inserted band no longer inherits a dark header's white-on-dark styling.

### Fixed
- A newly added `countdown` element is now flagged as inert on add, since it seeds with no end time and paints four boxes counting down to nothing until `specials.endsAt` or `specials.sourceCode` is set.

## [0.64.0] - 2026-09-24

### Added
- `sb_templates` / `sb_template_use` gained four built-in layout patterns — testimonials, numbered steps, image-and-text, and a pricing table — alongside the existing hero, feature, stats, CTA, gallery, and FAQ bands.
- `sb_add`'s node specs (and the import mapper's captured nodes) now accept `states`, so a caller can seed an interaction state such as hover directly on a new node instead of writing it in a second call.

### Changed
- The built-in layout patterns are no longer flat: feature, testimonial, and pricing rows now render as cards on accent-tinted bands, the CTA band is an accent panel, headings carry eyebrow labels, and heroes gained a second (ghost) button and a narrower text measure.
- The built-in layout patterns now animate: first-screen text enters on load line by line, lower bands reveal on scroll staggered by position, cards lift on hover, and buttons get a matching hover treatment through their own `config.stateHover` slot.
- The built-in layout patterns now wear the target page's own accent and heading colors when composed onto an existing page, falling back to the site's theme only when the page has none of its own.

### Fixed
- A page built or extended by this server on a site that had never saved a theme now gets the starter theme saved to the platform on the first write, so the published page's buttons and headings actually match what the editor's canvas showed instead of publishing unstyled (`var(--wb-color-primary)` referencing nothing declared).

## [0.63.2] - 2026-09-24

### Fixed
- The live-edit socket now holds frames sent before the server's welcome instead of dropping them, so a section added right after `sb_page_open` reaches an editor watching the page instead of leaving it showing "This page is empty" and risking that empty state being autosaved over the agent's work; the held queue is capped at 500 frames so a long reconnect loop cannot grow memory without bound.

## [0.63.1] - 2026-09-24

### Fixed
- Live-edit frames now carry the open page's id from the moment a room is joined and whenever a new page is opened afterward, so the editor's own per-page filter no longer drops every ops, cursor, and select frame this server sends.
- A second `sb_live_join`, or opening a page on a different site while already in a room, now leaves the previous room instead of leaving its socket connected and reconnecting for the rest of the process.
- Opening a page on a site other than the one the current live room belongs to now leaves that room first, so a failed join can no longer strand the session in the wrong site's room.
- The server process now exits when the MCP client closes stdin, instead of being kept alive indefinitely by the live-room socket and its reconnect timer.

## [0.63.0] - 2026-09-21

### Added
- `sb_store` gained `global_attach` and `global_detach` actions to put an existing shared header or footer onto the open page, or take one off, without hand-writing the composed stamp.
- `sb_page_state` is a new tool that reports whether the editor's draft, the published page, and this session's own copy of a page agree, and lists the real recovery points (autosave checkpoints and labelled versions) when they do not.
- `sb_publish` now reports the published revision's `id`, `publishedAt`, and the draft version it was compiled from, and takes a `verify` argument that fetches the live storefront and confirms the origin is actually serving that revision.

### Fixed
- `sb_event` now writes the `<a href>` a renderer actually reads alongside a navigation click, since `node.events` is never read for a sole `go_to_url`/`open_page` click; every navigation authored before this fix rendered, saved, and published a control that did nothing when a shopper clicked it.
- `sb_review` no longer throws on a page whose document names a child node it does not hold; it reports the defect as `missing_node` instead.
- `sb_review` reports `dead_nav` for a navigation click that reached the document without its href projection.
- `sb_look`'s overlap check and its `node_id` framing now recognize an overlay (such as the cart drawer) by how it actually renders off-screen, not only by its composition stamp, removing dozens of false off-canvas findings per page and letting a drawer authored straight into a page document be framed at all.
- API errors thrown by a tool now carry the platform's own error `code` and HTTP status in the message, so a failure like a band-order refusal can be matched against its documented code instead of only its prose.
- `sb_store`'s `chrome` action and `sb_page_create` now re-read and re-store the page immediately after attaching a global section, so the platform's usage count and referencing-pages list reflect the attachment right away instead of only after a later save.

## [0.62.0] - 2026-09-20

### Added
- `sb_api_call` can now reach a route the generated catalog does not carry at all, by passing `method` and `path` directly, under the same credential routing, `dry_run` default, and `SB_SITE` fallback as a catalogued call; a `method` + `path` that names a route the catalog already holds folds back onto that catalogued operation instead, matched segment-wise so a path spelled with literal ids (e.g. `/api/sites/abc123/menus/m1`) still resolves and gets its shape and `sb_undo` support.
- `sb_api_call`'s `item_offset` argument pages through a list answer after the platform's own pagination, for the many listing operations that carry no pagination of their own.
- `sb_api_find` now names the raw call form and the three router-only routes (`/api/permissions`, `/api/plans`, `/api/locales`) when a search matches nothing.
- `sb_add`, `sb_set`, `sb_move`, `sb_remove`, `sb_duplicate`, `sb_bind`, and `sb_event` now take a `force` argument that overrides a "soft" guard — one that only asserts what the catalog believes a renderer does, which can be stale against a newer deployment — and returns the overridden message under `forced` instead of throwing; a "hard" guard protecting a platform invariant with no way back (band order, a composed stamp, ROOT, the overlay root, a move into a node's own subtree, `specials` with a state) still refuses regardless of `force`.
- `sb_store` gained three actions: `menu` binds a menu node on the open page to the site's menu and resolves its links the way the editor does; `overlay_attach` puts a pop-up on the open page or points a `list-dataset` at a quick-view panel, then re-reads the page as the editor requires; `app` installs one of the platform's built-in apps and creates the scaffold pages it needs.

### Changed
- `sb_api_call`'s raw (uncatalogued) call form now states what it cannot offer — no call sheet, no body shape, no `sb_undo` — on the dry run as well as on a real send, since `dry_run` defaults to true and that is when most callers first meet it.
- `sb_api_call` now refuses a `path` carrying a query string, a fragment, or a backslash, since a query belongs in the `query` argument and a backslash could otherwise redirect the request off this install's own API host.
- The generated catalog was regenerated against the platform: 560 API operations (up from 531), 193 of 251 write operations now carrying a documented body shape (up from 179 of 238), including the three domain-action bodies (`menu`, `overlay_attach`, `app`) recovered by a new segment-arm reader.

### Fixed
- `sb_store`'s `menu` action now resolves a product link, keeps a listing panel's local id through a rebuild, and its dry-run plan names every step it would take.
- `sb_store`'s `overlay_attach` action is now a no-op when the overlay is already attached, refuses attaching to a different site than the one the open page belongs to, and refuses a popup carrying `list_id` (which only means something for a quickview).
- `sb_store`'s `menu` dry-run plan now goes out through the same redaction every other flow's plan does, instead of being built by hand.
- A `force` argument no longer hints "pass force:true" on a tool whose schema does not accept one, and `force:true` with no `forced` array supplied no longer drops the override record silently.

## [0.61.1] - 2026-09-17

### Added
- `sb_connect` now reports how old the generated catalog's platform knowledge is, in words (e.g. "45 days old"), along with the web_builder commit it was generated from, so a stale install reads as staleness instead of as a missing element or key.
- `sb_set`'s precondition warning now also covers `filterMatch: "all"` on filter elements, which only takes effect where a product can hold several of a source's values.

### Fixed
- `sb_set`'s precondition warning no longer reports a false positive when a sibling `specials` key is simply unset, since a `null` clause now correctly means "not set" instead of being compared as a literal value.

## [0.61.0] - 2026-09-16

### Added
- `sb_set` now warns when a write on a `specials` key is legal on its own but does nothing because a sibling key it depends on is missing or set to the wrong value, naming both keys, what the node renders as meanwhile, and which value would fix it, read from the platform's own precondition declarations rather than a list kept in this repo.
- `sb_set` now separately warns when a `specials` key is not honored by the target element's renderer at all, naming the element types that do honor it, so the write is not mistaken for a fixable missing-neighbour case.

### Internal
- The generated catalog is refreshed against a current platform checkout (a new tool-results API route); operation count moves from 530 to 531 (179 of 238 writes now carrying a body shape read off the handler).

## [0.60.4] - 2026-09-16

### Internal
- The generated catalog is refreshed against a current platform checkout (a new `linkKind` field on the filter source registry); no vocabulary or tool output moved, only the dead-key and shape scan counts.

## [0.60.3] - 2026-09-16

### Added
- `sb_traits_for` and `sb_set` now recognize `filterShowAll` and `filterAllLabel` on the four option-list filter elements (`filter-checkbox`, `filter-radio`, `filter-color`, `filter-tag`), the leading "everything in this category" row a navigate filter can carry and the label it shows.
- `sb_traits_for` and `sb_set` now recognize `filterMaxDepth` and `filterMaxValues` on the same four filter elements, the two limits a category filter's browse tree can carry, seeded at 0 to match what both renderers already infer from an absent key.
- `filterAllLabel` is now a translatable special on the four filter elements, since it is copy a shopper reads.

## [0.60.2] - 2026-09-16

### Added
- `sb_traits_for` and `sb_set` now list `navigate` as a legal `filterBehavior` value on the four option-list filter elements (`filter-checkbox`, `filter-radio`, `filter-color`, `filter-tag`), turning a filter into a link instead of a query update, scoped to those four because `select`'s own renderer only reads `event` and a `navigate` write to it would be accepted and silently do nothing.
- `sb_traits_for` and `sb_set` now list `auto` as a legal `filterValueMode` value on every filter element, a category filter that follows the page it is on.
- `sb_api_find` and `sb_api_call` now reach the editor assistant's conversation history: listing a site's stored conversations, reading one by id, and listing the models a provider will run for the site's key.
- The call sheet for the assistant's message endpoint now documents four more body fields: `conversationId` to continue an existing thread, `images` for picture URLs the model should look at, `clientTools` for browser-side functions the model may call, and `verifies` for whether the client answers the verify round trip.

## [0.60.1] - 2026-09-16

### Fixed
- `sb_page_list`'s `page_types` table now carries a `page_types_note` stating that the twelve types are the storefront's fixed routed addresses, not a checklist of the pages a site needs, since login, register, contact, about, policy pages and anything else a shop must say are ordinary `page` rows with no limit on how many.

## [0.60.0] - 2026-09-16

### Added
- `sb_page_list` now returns a `page_types` table naming every one of the platform's twelve page types and the address or role each is served at, generated from the platform's own page-type metadata, since `sb_page_create` previously only described six of them (page, checkout, product, category, post, course) in its argument text, leaving search, account, blog, complete, error, and maintain pages undiscoverable to an agent that only read the tool.

### Changed
- `sb_page_create`'s `type` argument now points to `sb_page_list` for the full set of page types instead of naming a partial list inline.

## [0.59.3] - 2026-09-15

### Changed
- The call sheet for `POST /api/sites/{siteId}/ai/messages` now documents its `context` body field — the page outline plus the selected element's trait list, value types and current values — so a call through `sb_api_call` can pass the editor's own capability list instead of guessing at the shape.

## [0.59.2] - 2026-09-15

### Fixed
- The call sheet for creating or replacing a product now states, at the moment a price is written, that `priceCents`, `compareAtCents`, `costCents`, and a shipping method's `feeCents` are minor units divided by 100 on the storefront, instead of only as the fix for a readiness gap that clears the moment a product exists.
- The call sheet now states that the variant picker renders from `product.attributes`, not from `variants[].options` alone, so a product with variants but no declared attributes no longer silently ships the element's seed options ("Color: Red / Green / Blue") on the published page.

## [0.59.1] - 2026-09-15

### Added
- `sb_api_find` and `sb_api_call` now reach `POST /api/sites/{siteId}/ai/messages`, the editor's own AI assistant for a product, with its request shape (`question` plus a `history` of prior turns).
- `sb_traits_for` now lists `articleSourceType` and `relationSlotKey` as controls on article-list repeaters, and both it and `sb_set` recognize `page_category` as a legal `articleSourceType` value and `page_collections` as a legal `collectionListType` value, so a single blog or collection template can render the category or collection the page itself names.
- `list-dataset`'s generated empty-state table now seeds a `review` source ("No reviews yet"), so a review list repeater gets a styled empty state instead of none.

### Changed
- `sb_page_create` and `sb_template_use` now seed new collection-list pages with `collectionListType: "page_collections"` instead of `all_collections`, so a collection template's sub-collection grid follows the page it is on rather than listing every collection on the site.
- The generated empty-state copy for collections, blog topics, and courses now reads "New … will show up here. Check back soon." instead of "… you create will show up here."

## [0.59.0] - 2026-09-15

### Added
- `sb_review` now reports a `maintenancePage` readiness gap when a site has maintenance mode switched on but no published page of the `maintain` type, since every public address then answers a bare 503 sentence with no header, logo, or word about when the shop is back; the check reads the site's own maintenance flag and stays silent for a site that is not currently in maintenance.

## [0.58.0] - 2026-09-15

### Added
- `sb_review` now reports `blogCategoryPage` and `coursePage` readiness gaps when a site has blog categories or courses but no published page of the `blog` or `course` type, since `/blog-categories/{slug}` and `/courses/{slug}` fall back to those templates and every entity link 404s without them, completing the check against all five entity prefixes the storefront registers.

## [0.57.0] - 2026-09-15

### Added
- `sb_review` now reports a `categoryPage` readiness gap when a store has product categories but no published page of the `category` type, since `/collections/{slug}` falls back to that template and every collection link, including the ones in the site's own menu, 404s without it.
- `sb_review` now reports an `articleTemplate` readiness gap when a site has written blog articles but no published page of the `post` type, since `/blog/{slug}` falls back to that template and every article link, including the ones a listing page carries, 404s without it.

## [0.56.0] - 2026-09-15

### Added
- `sb_page_create` now opens an articles-listing page (matched by name, the same as the other usual-page layouts) with a heading over a repeater already bound to `article.url`, `article.title`, `article.summary`, and `article.date`, plus an empty state, instead of a blank canvas; the `usually_also` advisory for a missing blog listing now names this as its fix.

## [0.55.0] - 2026-09-15

### Added
- `sb_page_create` now opens an About, policy, or FAQ page with a real layout instead of a blank canvas, matched from the page's `name` against the same keyword table `sb_page_list` already uses to flag a missing one; the result reports `would_open_as` (dry run) or `seeded: { layout, nodes }` (real run) when this applies, and `seed:false` still opts out.

## [0.54.0] - 2026-09-15

### Added
- `sb_review` reports a `mergedAuthPage` readiness gap when a single page carries two or more account forms (login, register, forgot-password, reset, or verify), since none of them then has an address a header can link to or a password-reset email can point at; the fix names `sb_store action:"form"` with a `page_name` to give each its own page.

## [0.53.0] - 2026-09-15

### Added
- `sb_store action:"form"` now takes a `page_name` (and optional `headline`) that builds a page and places the seeded form on it in the same call, instead of leaving the caller to create a page, `sb_add` a form element, and `sb_set` its `formId` by hand.
- `sb_page_list`'s advisory for a missing login, register, forgot-password, or contact page now names the single `sb_store action:"form" template:"..." page_name:"..."` call that builds both the form and its page, instead of pointing at the form template alone.

### Changed
- A page created for a seeded form is a second write and never undoes the first; if the page create is refused, `sb_store` still reports the form it already made, under a `page_failed` field, rather than rolling the form back.

## [0.52.0] - 2026-09-15

### Added
- `sb_page_list`'s `usually_also` advisory now names a missing `faq` page.
- `sb_page_list`'s `usually_also` advisory now names a missing blog listing page, but only on a site that already has a `post` (article) template to list — a site with no articles is no longer told to build one.

### Changed
- `sb_page_list`'s `usually_also` advisory splits the single `policy` entry into `policy-delivery` (shipping and returns) and `policy-privacy` (privacy and terms of use), so a site carrying only one of the two no longer reads as having both.

## [0.51.0] - 2026-09-15

### Added
- `sb_page_list` now reports which of the pages most sites carry — login, register, forgot-password, contact, about, and policy pages — this site appears to be missing, matched by name against untyped `page` rows since none of them has a page type of its own, alongside a note naming the suggestion as advice rather than a defect.

## [0.50.0] - 2026-09-15

### Changed
- `sb_catalog_search` raises its `limit` ceiling from 30 to 60 so a category can be read whole; the `basic` category alone holds 39 element types, and a 30-cap silently dropped the nine an agent had never used, the same failure browsing exists to fix.
- `sb_catalog_search`'s browse note now tells the caller to pass a category name with `limit` 60 to read that whole group's descriptions at once, on top of passing a type for its fields.

## [0.49.0] - 2026-09-15

### Added
- `sb_catalog_search` now returns every element type, grouped by category, when `query` is omitted, so an agent can browse the catalogue instead of only searching for a name it already knows.
- `sb_review` reports a `handbuilt_menu` finding when a header contains three or more sibling buttons and nothing else, since a row of buttons cannot supply the mobile drawer, sub-level dropdown, or active state that the platform's own `menu` element brings.
- Opening a page now joins the live-edit room on its own, through `sb_page_open`, `sb_page_create`, and `sb_template_use` alike, instead of requiring a separate `sb_live_join` call that an agent has to remember to make; a write retries the join if an earlier attempt failed, and `sb_page_open` reports when it newly joined the room or could not.
- `sb_connect` now mentions the live-edit room in its connect note, in the one place an agent is guaranteed to read on the way in.

### Fixed
- A page whose read came back empty because the fetch failed open no longer risks silently emptying the page on save; `sb_page_open` now reports a `seeded_empty` warning on that page, and `PageSession.save` re-checks the server before writing and refuses the save if the server actually holds content, asking the caller to re-open and reapply instead.

## [0.48.1] - 2026-09-14

### Fixed
- `sb_review`'s `accountPage` readiness gap no longer tells an agent to put login and register forms directly behind the guest side of the `/account` member-gate; the fix text now calls for a short sign-in prompt there that links to a separate login page, with login, register, and forgot-password built as their own pages via `sb_store action:"form"`, so a signed-out visitor gets a page to bookmark and a header gets a `/login` to link to instead of one crowded page carrying every form at once.

## [0.48.0] - 2026-09-14

### Added
- `sb_review` now reports an `errorPage` gap on any site with two or more pages that has no published page of type `error`, since the platform's own fallback for a mistyped URL is a bare, unstyled "404 page not found" carrying none of the site's header, footer, or way back to the shop; the gap names whether an unpublished draft already exists.

## [0.47.2] - 2026-09-14

### Fixed
- `sb_page_create` no longer stores an HTML entity verbatim in a page name; a name like `Chính sách giao hàng &amp; đổi trả`, lifted undecoded from a page's own source, is now decoded once before it is sent, on both the create and the home-page-adopt rename path.

## [0.47.1] - 2026-09-14

### Fixed
- `sb_page_create` with `is_homepage` set on a site that already has one no longer creates a duplicate that steals the star and leaves the platform's own original home page reachable at no address; it now adopts the existing home page instead, renaming it when the caller named it something else, and reports what it did instead of creating anything.

## [0.47.0] - 2026-09-14

### Added
- `sb_api_find`'s call sheet now names a `summary_covers` list whenever the platform wrote one sentence for several routes at once, so a call sheet is no longer read as if its summary belongs to that route alone; `sb_api_find` adds a one-time directive pointing at the sharpest case, `/refund` versus `/refund-via-gateway`, where reading the shared sentence would record a refund that never pays anybody.
- `sb_api_find` and `sb_api_call` no longer inline a request body definition for a GET or DELETE operation whenever the document's declared body is a verbatim copy of a write operation's, naming the route it was copied from instead of describing a body the route cannot take.
- `sb_api_find` and `sb_api_call` now list every path parameter a route actually needs, even when the document's own `@Param` list omits it, so a caller no longer has to make a failing call first to discover an argument the sheet never mentioned.
- The catalog's legal-value vocabulary grows to cover 18 more elements read directly off the platform's own declarations, including `popup`'s trigger frequency and close position, `tab`'s alignment, `menu`'s expand type and submenu style, `theme-switcher` and `locale-switcher`'s variants, `chat-widget`'s corner, `cart-drawer` and `hamburger-menu`'s slide-in edge, and a new "Product viewer" mode on `spline-scene` for drag-to-turn, pinch-to-zoom inspection of a 3D model.

### Fixed
- Duplicate `@Param` entries copied onto an operation by a shared doc comment no longer appear more than once in `sb_api_find`'s call sheet.
- `image-comparison`'s `splitDirection` config key is no longer reported as a dead key, because the platform itself has dropped the seed rather than leaving it unread.
- The catalog's fallback note for a config or specials value now credits the renderer that actually normalises an unrecognised value, instead of crediting a platform vocabulary declaration that defines the legal words but says nothing about what happens to any other one.

## [0.46.3] - 2026-09-14

### Fixed
- The layout-overlap check now reads each element's computed position before reporting a collision, so an absolutely-, fixed-, or sticky-positioned decoration sitting over a band — a quickview badge, a sale ribbon, a wishlist heart — is no longer flagged as a defect; a relative element overlapping a sibling still is, since it still takes up space in the flow.

## [0.46.2] - 2026-09-14

### Fixed
- A page save that was refused for a reason it did not cause used to still apply and publish its patches locally before the refusal surfaced, so the next successful save on that page silently committed the earlier refused edit as well; a save is now refused before anything is applied whenever it would leave the page still unstorable, while a save that repairs the page's pre-existing problems still goes through.

## [0.46.1] - 2026-09-14

### Fixed
- sb_remove's dry run now reports removing as an actual node count instead of the total patch count, which was off by one in the ordinary case because deleting a subtree also emits one extra patch to unlink it from its parent's child list; the raw patch count is still available under the new patches field.

## [0.46.0] - 2026-09-14

### Added
- Codegen now also scans a second declaration shape — a typed array of const-object members, such as `OPTION_SOURCES: OptionSource[] = [...]` — not just the plain `as-const` array it already read, growing scanned declarations from 23 to 57 and the catalog's legal-value vocabulary from 61 to 64 entries; form-select, form-radio and form-checkbox now carry a vocabulary for optionSource, reachable through sb_traits_for's specials_values and sb_set's out-of-vocabulary warning.

### Fixed
- A shared vocabulary module is now only joined to a config or specials key when the module's own name names that key, closing the false-join risk a wider scan would otherwise reopen (a seed value like "category" or "text" is a common word that coincidentally matches unrelated shared lists); verified against the newly-widened scan, which would otherwise have wrongly joined filterSource's "category" value to an unrelated option-source list.

## [0.45.0] - 2026-09-14

### Added
- Codegen now scans every `as-const` vocabulary the platform declares directly, instead of relying only on the two hand-written readers for background-scene and filter values, so a new declaration reaches the catalog without a matching reader having to be written for it here.
- The catalog's legal-value vocabulary grows from 57 to 61 entries: form-date's format key (date-time/day-month-year/time), and form-calendar's defaultMode, acceptedDates and picker keys, all reachable through sb_traits_for's specials_values and sb_set's out-of-vocabulary warning.

## [0.44.0] - 2026-09-14

### Changed
- The live-edit socket's auth frame now names the calling harness (client, clientVersion), so the editor's presence bar and cursors can tell Claude Code, Cursor, or another agent apart instead of drawing the same robot glyph for all of them; the fields are omitted entirely when nothing identifies itself, so a client that never identified sends the exact same frame as before.

### Fixed
- Codegen's config-value vocabulary now provably prefers a platform declaration over a renderer's own (necessarily partial) list wherever both exist for the same key, closing a precedence that was only correct by accident of loop order and could have silently flipped on the next reshuffle; pinned by a new test rather than a runtime check, since an under-report from a renderer-only key is undetectable by construction.

## [0.43.0] - 2026-09-14

### Added
- The catalog's legal-value vocabulary (sb_traits_for's config_values / specials_values, and sb_set's out-of-vocabulary warning) grows from 3 to 57 entries.
- spline-scene and the shared background-scene config keys on flex-section, flex-block and dataset-block now carry a full vocabulary: source/effect/gallery/speed/intensity/effectColors, including the 3D shader ids and built-in scene names read out of the runtime island.
- filter-checkbox, filter-radio, filter-color, filter-tag, select and filter-slider now carry a vocabulary for filterSource (13 values) plus the derived filterValueMode, filterMatch, filterArity and filterBehavior keys; filter-slider is correctly limited to price alone, since a range control cannot express a sort.
- Codegen now reads a fifth source directory, runtime/src, so a 3D vocabulary that only exists in the browser island is no longer invisible to the catalog; the dirty-checkout and unpublished-commit checks now cover it too.

### Fixed
- backgroundSceneSource's vocabulary no longer omits its "model" and "spline" values; the previous release read a guard-shaped Go switch as a complete vocabulary and published only two of the key's five legal values, which would have told an agent that setting a spline scene was invalid.
- Codegen now tells a normalizing switch (which enumerates every legal value) apart from a guard switch (which only tests a subset and falls through for everything else), so a filter-shaped switch can no longer be read as a complete vocabulary.

## [0.42.0] - 2026-09-14

### Added
- sb_traits_for now returns specials_values alongside config_values, growing the legal-value vocabulary from 3 globally-unique keys to 26 keys scoped per element (cart-total's part, breadcrumb's source, divider's contentType/contentPosition/orientation, dropdown/popover's panelAlign/placement, media-dataset's layout, popup's triggerType, tab's tabPosition, product-image-feature's mainImageSource, list-dataset's loadingMode, locale-switcher's labelMode, member-field's field, and the shared backgroundSceneSource among them), so a control whose name does not match its write key still resolves to the right vocabulary; sb_set now warns when a written value falls outside the element's vocabulary, naming the values that actually do something.
- sb_set now warns when a config or specials write targets a key that no renderer, editor, or runtime reads anywhere in the platform, instead of storing it silently with no effect at all; the first catalog scan of every seeded key against the platform's own source found exactly one, config.splitDirection on image-comparison.
- npm run codegen and npm run codegen:check now warn when an element's own AI hints describe it in "renders only through/inside" language while the element is missing from the inert-element table or its rejection ledger, catching drift like the quickview element that had already shipped unnoticed.
- The catalog now covers the platform's background 3D scene feature on flex-section, flex-block and dataset-block (backgroundSceneSource, effect, gallery, model, veil and color config keys), reachable through sb_traits_for and sb_add.
- A product's shape (sb_api_find / sb_api_call) now includes modelUrl, the product's optional 3D model URL, and the binding-source count grew from 78 to 79 to cover it.
- chat-widget's launcher text is now translatable through sb_traits_for's translatable field, alongside its existing title.

## [0.41.0] - 2026-09-13

### Added
- `sb_templates` / `sb_template_use` gain four new built-in layout patterns — `sb_product_shelf` and `sb_category_strip` are real `list-dataset` repeaters bound to the catalogue rather than static tiles, `sb_brand_wall` frames library logos with `contain` instead of a photograph's median-ratio crop, and `sb_trust_band` composes icon-plus-line reassurances from exact platform icon ids.
- `sb_api_find` and `sb_api_call` now attach a `product_traps` note to the four operations that create or replace a whole product, naming three facts a `ProductInput` body cannot show on its own: price lives on the variant rather than the product, a colliding slug is silently renamed rather than refused, and an image can be ingested straight from a URL in one hop.
- The inert-element table grew from 3 to 20 entries after an audit of all 113 catalog elements, adding `quickview`, `bundle-items`, `chat-widget`, `currency-switcher`, `theme-switcher`, `form-step-count`, `form-step-button`, `order-receipt`, `payment-status`, `points-card`, `points-prompt`, `list-empty`, `list-loading`, `rating-stars`, `accordion-content`, `menu-drawer` and `menu-panel` — elements that render convincingly on the first write while doing nothing useful, so `sb_add` can now warn about them before publish.
- `sb_import_site` now reads a sitemap index's own child filenames to tell record pages (products, categories, brands, tags) from page-shaped ones, and excludes the record kinds from the import plan by default instead of picking whichever URLs happen to win the page cap.

### Fixed
- `sb_import` and `sb_import_site` no longer turn an `<svg>`'s wrapper or utility class into a confident wrong icon; a class candidate is only considered when it carries a prefix a real icon set actually stamps, ranked by length only as a tie-break among those.
- `sb_import` and `sb_import_site` now build a captured list as a real `list` of `list-item` nodes carrying the platform's own marker icon, instead of a column of text nodes each with a literal bullet glyph glued on.
- The `structure` fidelity score no longer reports arrangement loss on pages with lists; the shape comparison now counts a captured list's rows as real children instead of scoring the list as an empty leaf.
- `sb_import_site`'s theme write and its per-node color/font-size stamping no longer fight each other; the four token fields a default style preset already resolves through the theme are dropped from the stamped literals once the theme write actually lands, so an imported page's colors stay controlled by the theme instead of a literal that silently outranks it forever.
- The `coverage` score reported by `sb_import` and `sb_import_site` no longer counts text the importer deliberately declines (chrome, hidden elements, form controls, decorative content) as lost content, and no longer misses text in a bare top-level `<nav>` or a hidden `<select>` that the page-section walk never visits at all.

## [0.40.0] - 2026-09-13

### Added
- sb_import_site now reads the entry page's own colors and text-style scale and patches them onto the site's theme (five color roles plus a heading/text type scale), so an imported page keeps the source's look while its nodes stay re-themable instead of carrying literal colors. The write only touches named fields, never replaces the whole theme, and skips entirely — reporting `theme.failed` — if the site's own theme cannot be read, rather than falling back to the platform starter over a merchant's saved one. A new `theme` argument (default true) opts out of this site-wide write, the dry run reports a `theme_note` since the real values need a live capture, and the real run reports `theme.changed` and any `theme.unmatched` token the site's theme does not carry.
- sb_import and sb_import_site's results (dry run, real run, and each page of a site import) now report `coverage`, the percentage of the source page's own text — chrome excluded — that survived the import, so a page read before it finished settling is visible instead of silently looking small and correct.

### Changed
- sb_import and sb_import_site no longer cap how many nodes a captured page can contribute by default; a page's whole content is imported unless the caller passes `max_nodes` explicitly (`max_images` and `max_sections` are unchanged).

### Fixed
- sb_theme's write now clears the in-process theme cache afterward, so a following sb_node_read in the same session reports the color a write just set instead of the one it replaced.

## [0.39.0] - 2026-09-11

### Added
- The catalog grew from 508 to 524 API operations (175 of 234 writes now carrying a body shape, up from 170 of 223), closing sixteen routes that were live on the platform but carried no `@Router` annotation, so a browser could reach them and nothing here could.
- sb_api_find now covers the AI chat assistant's whole conversation surface: the inbox, a thread's messages, sending a human reply, marking a conversation bot or closed, the unread badge, the worklist stats, and chat-settings' test/models/usage operations.
- sb_api_find now covers both refund paths for a payment — recording a refund made elsewhere, and asking the gateway to send the money back with the record moving only once the gateway confirms — plus opening a pay link for an existing order.
- sb_api_find now covers three domain operations: the canonical domain (www vs bare), its redirect, and its redirect code (301 vs 302).

### Changed
- README.md and README.vi.md now report the catalog's current size, 524 API operations (175 of 234 writes shaped), instead of the 508 left over before this regen.

## [0.38.3] - 2026-09-11

### Fixed
- README.md and README.vi.md now report the catalog's real size, 508 API operations (170 of 223 writes shaped) and 112 elements, instead of the stale 495 and 111 left over from an earlier regen.
- sb_undo's row in both READMEs and its section in both tool references no longer claim the platform has no page history or restore; they now point to the page versions/history/restore surface (`sb_api_find` "page versions") as the first place to look when a page is wrecked, with sb_undo as the second answer for every other shaped PUT.

## [0.38.2] - 2026-09-11

### Added
- sb_traits_for's config_values for list-dataset now lists a sixth config.collectionType value, page_collection, which renders the collection the page itself resolves to (the one a /collections/{slug} URL names), so one collection template can serve every collection explicitly instead of relying on all_products to narrow itself.

## [0.38.1] - 2026-09-11

### Fixed
- sb_look no longer photographs a reveal-on-scroll band (config.animation trigger:"view") as blank; every animation is now stopped before the shutter opens, since the lazy-image walk returns to the top of the page and would otherwise catch the band back at its opacity:0 starting keyframe.
- sb_import and sb_import_site no longer drop a `<video>` element that carries a poster image and no explicit width/height, which previously measured as a zero-size box and was skipped like a genuinely hidden element.

## [0.38.0] - 2026-09-11

### Added
- The catalog gained a 112th element, spline-scene: an interactive 3D scene embedded from a Spline viewer link, seeded by default with a real scene from Spline's own demo project, with a warning at creation time telling the caller to replace it with the merchant's own export before publishing.
- config.animation grew from five keys to ten (intensity, trigger, range, repeat, and alternate join active, type, easing, delay, and duration), including a new `trigger: "view"` for reveal-on-scroll animation, compiled as a pure-CSS animation-timeline override with no added script.
- sb_traits_for now returns an animation_values field listing every legal value for each config.animation key (all 46 types, 7 easings, every intensity and trigger) for any element that carries an animation control.
- sb_set now warns when config.animation combines alternate:true with a finite repeat count, since that combination publishes a node that finishes on its opacity:0 keyframe and is invisible to every visitor, and when intensity or trigger is set to a value the platform does not recognize.

### Changed
- config.animation is no longer base-only: sb_set now writes it per breakpoint like any other config key, instead of always routing it to base, so an animation can now be turned off on mobile.

## [0.37.0] - 2026-09-11

### Added
- sb_import and sb_import_site now take a `nav_timeout_ms` argument (5,000-120,000ms, default 30,000) to raise how long a capture waits for a slow origin to answer at all.

### Fixed
- sb_import_site's timeout failure now reports the number of seconds the page actually waited and suggests raising `nav_timeout_ms`, instead of always naming the unmodified default even after a caller had already raised it.

## [0.36.1] - 2026-09-11

- fix(import,api): a capture waited on iframes, and a recovery list was unreadable

## [0.36.0] - 2026-09-11

### Added
- The `/apps` call sheet now explains marketplace app installation as two separate questions: suggesting one is always possible on any credential (`GET /api/sites/{siteId}/apps` plus `GET /oauth/authorize-info` for the app's publisher, privacy policy, scopes, and price), while installing one requires a session (`POST /oauth/authorize`) because an agent key is not an access token and the platform refuses it by design. It also documents that a paid app is refused without an explicit `acceptedPrice`, so this server can never commit a merchant to a subscription on its own.
- The catalog now carries the two `/oauth` operations behind that flow, `GET /oauth/authorize-info` and `POST /oauth/authorize`, including the request shape for the latter.

### Changed
- The `builtin-apps` call sheet no longer tells the caller that a marketplace app "cannot be installed from here at all"; that line was stricter than the platform actually enforces.

## [0.35.0] - 2026-09-11

### Added
- The catalog now carries five page-history operations that reached the platform's own browser and swagger.json but had never carried an `@Router` annotation, so they were invisible to this server: `GET`/`POST .../pages/{pageId}/versions` (list and label a snapshot of the current draft), `POST .../pages/{pageId}/versions/{versionId}/restore`, `GET .../pages/{pageId}/history` (the autosave checkpoints written on every draft save), and `POST .../pages/{pageId}/history/{historyId}/restore`.

### Changed
- sb_undo's description now points to this page history and restore surface as the better way to recover a page, since it survives process exit while sb_undo's own undo stack is in-process, capped, and gone on exit; it no longer claims the platform has no page history at all.

## [0.34.0] - 2026-09-11

### Added
- sb_store's new `action: "chrome"` builds one shared header (or, with `footer: true`, a shared footer) from the pages a site already has, closing the `siteChrome` gap sb_review has reported since it learned to ask: the menu labels and links come from the site's own pages (home first), the look is read off the home page, and the master is given to every page as a reference instead of copied onto each one. It skips a site that already shares a header or footer, and a site with fewer than two pages. dry_run (the default) returns the planned menu and which pages it would touch without writing anything.

### Fixed
- The menu built for a shared header or footer (by sb_store's new `action: "chrome"` and by sb_import_site, which already built one) now packs its links against each other at their own width instead of splitting the row into equal-width columns, so three links no longer land spread across the thirds of a wide header with large gaps between them.

## [0.33.0] - 2026-09-11

### Added
- The catalog now declares seven config keys the platform's renderers always read but had never been listed anywhere: `image`'s `imageEager` (the override for a hero image that is not first, deciding the page's `<link rel=preload>` target), `menu`'s `activeColor`, `dataset-block`'s `contentWidthCustom`, `breadcrumb`'s `currentColor` and `maxItems`, `product-variants`' `optionGap`, and `list-dataset`'s `articleSourceType`. `sb_add`, `sb_set`, and `sb_traits_for` can now read and write all seven.
- `sb_traits_for`'s `config_values` vocabulary for `list-dataset`'s `articleSourceType` is now reachable: the value vocabulary already existed but the element had never listed the key, so no call could reach it.

## [0.32.2] - 2026-09-11

### Fixed
- A centred section built by sb_import, sb_import_site, or the built-in layout patterns applied by sb_template_use no longer renders half left-aligned: the theme's heading preset overrides inherited text alignment, so headings and paragraphs now carry `textAlign` directly on the node when the source (or pattern) centers or right-aligns them.
- The gallery-wall layout pattern applied by sb_template_use now frames every photo to a shared aspect ratio measured as the median of the pictures actually picked, instead of leaving each tile its own shape, so a wall of portraits or landscapes no longer renders with mismatched row heights.

## [0.32.1] - 2026-09-11

### Fixed
- sb_import, sb_import_site, and the built-in layout patterns applied by sb_template_use now cap every section's width at 1200px instead of leaving it unbounded, so an imported or generated band no longer sets prose on a 1392px line.
- A wrapping row of two or more columns (a photo gallery, a card shelf) is now built as a CSS grid instead of a flex row, so every cell comes out the same size instead of the last, shorter line stretching to fill the row.
- Headings built by sb_import, sb_import_site, and the built-in layout patterns now wear the site's own theme text style (heading-1 through heading-6, by reference) instead of the flat 48px default, so an h2 and an h3 no longer render at an identical size.
- A row of two unequal-weight columns (a hero's text beside its photograph) now keeps the source page's own cross-axis alignment, such as centering, instead of always aligning to the top and leaving dead space under the shorter column.
- Node ids generated during a build (sb_add, sb_import, sb_import_site) can no longer collide: each process now remembers every id it has issued and redraws on a repeat instead of risking one node silently overwriting another.

## [0.32.0] - 2026-09-11

### Added
- sb_api_find's call sheet for any `/apps` or `/builtin-apps` operation now explains how to place an installed app's block on a page: build `specials.appBlockRef` as `"<installId>/<blockKey>"` from a row of `GET /api/sites/{siteId}/apps/blocks` and add it with sb_add, which was previously reachable only in the platform's Go source.
- The same call sheet names the two silent traps around a placed block: never author `specials.appBlockId` or `appBlockHash` (the server's own composition stamps), and an edit made inside a composed block's subtree is stored nowhere.
- The call sheet also explains installing an app: a built-in app installs with `POST /api/sites/{siteId}/builtin-apps/{key}`, while a marketplace app requires a merchant to approve an OAuth consent screen and cannot be installed through this server.

### Fixed
- The `key` parameter on the built-in app install and list operations now documents all eight installable keys (mail, multilingual, agent, chat, booking, loyalty, payments, courses) instead of only the first two ever shipped.

## [0.31.0] - 2026-09-11

### Added
- sb_import and sb_import_site now turn a set of panels with a button row into a real `tab` element instead of flattening it, as long as every panel's label can be read off the page (via `aria-controls`, a shared `data-*` pairing, or position when the button row's clickable count matches the panel count); a panel set whose labels are filled in by script rather than present in the DOM is reported as `panel-set-without-labels` and left flattened rather than guessed at.

## [0.30.1] - 2026-09-11

### Changed
- sb_import and sb_import_site's default `max_images` and `max_nodes` rise from 24/300 to 60/900, so a real shop homepage's full catalogue is no longer cut off mid-band.
- A flex or grid container that wraps is now capped at 60 columns per row instead of 12, so a wide product shelf is captured as its own row instead of being coerced into a vertical stack.

### Fixed
- sb_import and sb_import_site no longer read images from `src` alone: a lazy-loaded `data-src`/`data-original`/`data-lazy-src`/`srcset` (widest candidate) is now read as the real photo, so a lazy-loaded product gallery is no longer imported as a handful of pictures with the rest reported as missing.
- Content hidden inside a tab panel, carousel slide or filtered grid (`display:none` beside a visible sibling of the same kind) is now revealed and captured, so a homepage that lays its catalogue out in tabs no longer loses every tab but the one shown at load.
- `<button>` elements are no longer skipped as form controls: a button with words in it is now captured as a call-to-action or link the same way an `<a>` is, so "Add to cart"-style buttons are no longer dropped from the import.
- The section-candidate fallback now fires whenever the chosen sections cover under half of the page's non-chrome text, not only when they capture nothing at all, so a page whose only `<section>` elements are a breadcrumb no longer imports as that breadcrumb alone.

## [0.30.0] - 2026-09-10

### Added
- A new tool, sb_theme, reads the site's colour tokens and text styles and can now write them: `colors` and `text_styles` patch the saved theme document, keeping every field you do not name, and an unknown token id or style slug is refused with the real ones listed. A site that has never saved a theme reads back the starter theme rather than an empty document.
- sb_traits_for now describes `config.animation` on every element that offers it (73 of 111), naming the four ways a write silently renders nothing: it must be an object rather than a bare string, `active: true` is required, the `type` value is spelled with underscores, and the write is base-only.
- sb_set now warns when a `config.animation` write will not animate: a value that is not an object, a missing `active: true`, an unrecognised `type`, or an unrecognised `easing` (which falls back to a curve you did not choose) are each named individually.

### Fixed
- sb_set now routes a `config.animation` write to the base breakpoint instead of a per-breakpoint slot the renderer never reads, closing the fourth silent way to lose the animation.

## [0.29.0] - 2026-09-10

### Added
- sb_media_upload's `pick` argument now accepts several ids at once, so stocking a new site's empty library from one search result takes one upload call instead of one per photo; a picked id the search did not return refuses the whole call rather than uploading part of it.
- A layout pattern now declares how many picture slots it has, and sb_template_use reports how many the site's library could fill and names the sb_media_upload calls (query, then pick with several ids) that fill the rest.

### Changed
- sb_template_use's result field for a library with too few images is now `pictures`, naming the exact shortfall (slots wanted vs. images offered) instead of the old `images` field, which only ever said the library was completely empty.

## [0.28.0] - 2026-09-10

### Added
- The API catalog gained the platform's own image-search route, `GET /api/sites/{siteId}/images/search`, reachable through sb_api_call as well as through sb_media_upload.
- The API catalog gained the admin key-pool pair, `GET/POST /api/admin/image-keys`, for managing the platform's Pexels credentials.

### Changed
- sb_media_upload's "search unavailable" instruction now names the admin Settings area's Pexels keys screen as the way to turn image search on, alongside the PEXELS_API_KEYS server variable, and notes that several keys are walked round-robin because the provider rate-limits per key.

## [0.27.0] - 2026-09-10

### Changed
- sb_media_upload's photo search now runs through the platform (`GET /api/sites/{siteId}/images/search`) instead of calling Pexels or a shared proxy directly, so the provider key lives in one place and no install shares its quota with another product.

### Removed
- sb_media_upload no longer reads a `PEXELS_API_KEY` or a proxy base from the environment; this client keeps no stock-photo key of its own.

### Added
- sb_media_upload now reports `search_unavailable` with an explicit next step (pass a URL to sb_media_upload instead) when the platform has no image search configured, rather than raising an error.

## [0.26.0] - 2026-09-10

### Added
- sb_media_upload can now search for a real photograph: `query` returns real photographs with the description each photographer wrote, and `pick` uploads the chosen one into the site's own library instead of hotlinking it.
- sb_media_upload's search takes `orientation` (landscape, portrait, square) to ask the search itself for the right shape instead of cropping the result afterward.
- sb_media_upload's search results carry photographer credit (name, profile, photo page), and the uploaded asset's name defaults to the photograph's own description so the library stays searchable by what each image shows.
- An optional `PEXELS_API_KEY` calls Pexels directly for the image search; without one it falls back to a shared proxy, so an `npx` install with no configuration still finds real images.

## [0.25.0] - 2026-09-10

### Added
- sb_page_create now attaches the site's own header and footer to a newly created page by default, read off the site's home page, so a page built with these tools carries the same navigation and footer as the rest of the site instead of arriving bare; pass chrome:false to skip it.

## [0.24.0] - 2026-09-10

### Added
- sb_template_use now fills a picture slot in a built-in layout with a real image from the site's own media library, preferring a landscape image where the layout wants one, instead of leaving a placeholder note asking the caller to add one by hand.
- sb_templates gained a new built-in layout, sb_gallery, a row of up to six images pulled from the site's media library.
- The API catalog gained three operations: `POST /api/media/{siteId}/from-url` (reachable through sb_api_call as well as sb_media_upload), `GET /api/sites/{siteId}/forms/submissions`, and `POST /api/sites/{siteId}/translations/review/bulk`.

### Changed
- sb_template_use no longer repeats a photo already placed on the page: each picture slot it fills draws only from images the page is not already showing, so a hero added first and a gallery added second no longer show the same image twice.
- sb_template_use now reports `images_available` (the count of unused images in the site's library) in its dry-run preview, and names sb_media_upload in its result when the site's library has no images to draw from.

## [0.23.1] - 2026-09-10

### Added
- sb_media_upload now asks the platform to fetch a URL source itself (`POST /api/media/{siteId}/from-url`) before falling back to downloading and re-uploading the bytes, so the file makes one network hop instead of two and its content type comes from the origin's own answer instead of being guessed from a header or extension.

### Changed
- sb_media_upload now raises rather than working around it when the platform refuses a URL source as `remote_blocked` (an address outside the public internet, such as a private range or the cloud metadata endpoint), since fetching that same URL from this server's own machine would defeat the platform's guard rather than respect it.

### Fixed
- sb_media_upload now reports the platform's own reason when it cannot reach a URL source (for example, "www.blender.org answered 404") instead of the generic "the platform could not read it".

## [0.23.0] - 2026-09-10

### Added
- sb_templates now lists six built-in layout patterns (two hero variants, a feature trio, a stats row, a CTA band, and an FAQ) under `built_in`, alongside the site's own saved section templates, so a page can start from a designed composition instead of an invented one.
- sb_template_use can now instantiate a built-in layout by id: the section is composed against the target page's own tokens (heading color, button fill, section padding) instead of being copied verbatim, and falls back to the site's theme tokens, carried as `var(--wb-color-…)`, when the page has no look of its own yet.

## [0.22.1] - 2026-09-10

### Fixed
- sb_import and sb_import_site no longer size an imported row's stacked columns by height at mobile: each column's `flex: 1 1 280px` basis is reset to `0 1 auto` on the mobile breakpoint only, so a short paragraph no longer sits inside a fixed 280px-tall box while the rest of the page is empty space.

## [0.22.0] - 2026-09-10

### Added
- sb_import_site now builds one shared global `header` section from the pages it created and gives every page a reference to it, so editing the menu once changes it on every page instead of leaving each page to carry its own copy.
- sb_import_site takes a `nav` argument (default true) to skip the shared header, and reports what happened under `shared_header` in its result.

## [0.21.1] - 2026-09-10

### Fixed
- sb_import_site now keeps the fragment (e.g. `#community`) when it rewrites a same-page section link to point at the imported page, instead of dropping it and sending every such link to the top of the page.

## [0.21.0] - 2026-09-10

### Added
- sb_import and sb_import_site now detect a `<form>` on the source page and report it as `forms_found` (field count and labels) instead of silently dropping it, pointing the caller at `sb_store action:"form"` to rebuild it with a valid field vocabulary.

### Fixed
- sb_import_site now rewrites links between the pages it imports so the new site's menu points at itself instead of back at the source it was copied from, and reports any same-origin links left pointing off-site under `links.still_off_site` so the caller knows to raise `max_pages`.

## [0.20.0] - 2026-09-10

### Added
- sb_review now reports a `siteChrome` gap when a site has two or more pages and no global section, so each page is carrying its own header and footer with no way to change the menu in one place.
- sb_review now reports a `cartCount` gap when something opens the cart but no `cart-count` element shows what is in it, since a shopper who adds an item otherwise sees a toast fade with no lasting sign their basket is not empty.

## [0.19.0] - 2026-09-10

### Added
- sb_import and sb_import_site can now turn a source page's `<svg>` into an `icon` element, looking up the name the page itself uses (a sprite reference, an `aria-label`, a `<title>`, an icon-set class) against the platform's own 3,227-icon vocabulary and skipping it rather than guessing when no name matches.
- sb_import and sb_import_site can now turn one or more consecutive `<details>` elements into a single `accordion`, with each `<details>` becoming one `accordion-content` item labeled from its `<summary>`.

### Fixed
- sb_import and sb_import_site no longer miss every `<svg>` icon on a page: `tagName` reports `"svg"` in lowercase, which never matched the capture's ignore list, and reading an SVG element's `class` attribute through `.className` returned the literal string `"[object SVGAnimatedString]"` instead of the class list.
- sb_import and sb_import_site now expand a collapsed `<details>` before measuring it, so an FAQ section no longer imports as a list of questions with no answers.

### Internal
- The generated catalog gained an icon-name table (`icons.generated.ts`, 3,227 RemixIcon ids read from the platform's own manifest) that the importer's icon lookup is checked against.

## [0.18.0] - 2026-09-10

### Added
- sb_import and sb_import_site can now bring over a `<video>` element, an embedded YouTube, Vimeo, Google Map or SoundCloud player, and an `<hr>` divider, instead of silently dropping every iframe as unsupported.

### Fixed
- sb_import and sb_import_site no longer capture a source site's own header or footer navigation when it sits inside a wrapper element rather than directly under `<body>`, and no longer mistake a footer marked only by a CSS class (with no `<footer>` tag) for page content.
- sb_import_site no longer imports the same page twice under two different slugs when the source declares a `<link rel="canonical">` pointing at a URL already in the plan, or when a sitemap or crawl lists per-language copies of the same page (`/about`, `/en/about`, `/vi/about`); the entry page's own language is kept.
- sb_import_site no longer imports pagination pages such as `/blog/page/2` as separate pages.
- sb_import_site now honors the site's robots.txt Disallow rules while crawling or reading a sitemap, except for the URL the caller explicitly named.
- sb_import and sb_import_site no longer duplicate a nested list's items: a `<ul>` inside an `<li>` was previously captured once inside its parent item's text and again as its own list item.
- sb_import and sb_import_site now skip any element marked `aria-hidden="true"`, so carousel clones and hidden mobile-menu copies no longer come through as duplicated content.

## [0.17.1] - 2026-09-10

### Fixed
- sb_add and sb_import no longer store a nested node's children twice: a patch batch that gets applied more than once (as every write already is, to validate it before it lands) mutated itself on the first pass by carrying an added node by reference, so the second pass re-inserted its children into a node that already held them.
- sb_import and sb_import_site now cap a flattened row at 12 columns and treat a grid container as wrapping rather than single-line, so a page whose content wrapper is a CSS grid (a documentation site, for example) no longer imports as one row of hundreds of slivered columns.
- sb_import and sb_import_site now capture a `<pre>`/`<code>` block as one node instead of one node per syntax-highlighting `<span>`, so a code sample no longer arrives broken into dozens of single-token fragments.

## [0.17.0] - 2026-09-10

### Added
- sb_import_site reads a whole site from one URL — the publisher's own sitemap first, a bounded link crawl only when there is none — and creates and fills a draft page here for every page it finds, replacing the by-hand loop of one sb_import call per page.
- sb_import_site reports every repeated path prefix (such as `/products/{slug}`) as one bound template before creating anything, since importing those URLs as static pages would produce a catalogue where nothing is buyable.
- sb_import_site previews where each page will land, including which URL merges into the site's existing home page and which slug is already taken, and skips a page whose slug collides instead of letting the platform silently rename it.

### Fixed
- sb_import and sb_import_site now insert imported content into the middle band, before the first global footer, instead of appending it to the end of the page, since appending broke the platform's band-order rule on every page carrying a global footer.

## [0.16.1] - 2026-09-10

### Fixed
- sb_add, sb_set, sb_move, sb_remove, sb_duplicate, sb_event and sb_bind now judge a write against a throwaway copy of the page before applying it, so a save the platform refuses is never applied to the draft or broadcast to a live session; previously the refused node stayed in the document and every later command was validated against a tree the caller never asked for, repeating the same complaint about an id it had never typed. A write is still refused only for problems it introduces, not for damage the page already had when the session opened it.
- sb_import_page now builds its whole run of sections on a copy and commits them in one save, so a refusal partway through no longer leaves a page half imported with no way to tell which sections landed.

## [0.16.0] - 2026-09-10

### Added
- sb_traits_for now returns a `translatable` block naming which of an element's specials a translation may safely rewrite, and which of its own specials must never be translated, since translating a non-content special (a lucide icon `name`, a `src` URL, a `filterSource` registry id) does not degrade the page, it breaks the render.
- sb_api_find and sb_api_call now attach a `translation_fields` call sheet to every `/translations` operation, listing the translatable columns for each entity type and pointing to sb_traits_for for the per-element `node` vocabulary, since every translations route was already reachable with no way to know which fields were safe to send.
- sb_set now warns once per node type when a field-skin config key (`payCardBg`, `choice*`, `slot*`, `file*`, and the rest of the 55-key vocabulary) is written on a form node whose renderer does not read it, naming the field node that actually renders it, since such a write is stored, saved and published but rendered nowhere.

### Internal
- The generated catalog gained a translations table (`translations.generated.ts`, 141 translatable specials across 58 elements, 156 keys classified as never-translate, 12 entity types with their columns) and a field-skin table (`fieldskin.generated.ts`), both cross-checked at codegen time against the platform's own registries rather than hand-kept.

## [0.15.0] - 2026-09-10

### Added
- sb_set now writes a config key that a page's `html.go` renderer reads only at base (13 keys, including the repeater data axis `datasetSource`, `kind`, `collectionId`, `collectionType`) to base instead of the current breakpoint, and reports the move as `base_only`, since a per-breakpoint write to one of these keys updated the editor canvas and silently vanished on publish.
- sb_traits_for now returns `config_values` for the config keys whose platform renderer treats an unrecognized value as a silent alias rather than an error, listing the accepted values and aliases (`category` as a working spelling of `collection`, among them), since a repeater set to a plausible-sounding word like "bestseller" previously published and rendered the whole catalogue under the wrong heading with no error anywhere.
- sb_set now warns once per config key/value pair when a write sets one of these config values to something the renderer does not recognize.
- sb_node_read now returns a `preset` block naming the theme preset a node paints through, its resolved colors and other values with every var() chain flattened, and which keys the node has already overridden, closing nine element types (including icon, button, heading, text, image) whose default look now lives in a site theme preset rather than the node's own style, and which previously read back as no color at all on a page visibly painting one.
- sb_set now warns once per theme preset when a plain style write is about to permanently detach a node from that preset, since the node's own value then outranks the preset on every future palette change.
- sb_add now returns an `inert` note when a subtree includes a locale-switcher (which paints a fabricated locale chip and switches nothing below two configured site locales) or a breadcrumb (whose root "Home" label is authorable and defaults to English), since both elements render convincingly while wired to nothing, in a way neither sb_review nor sb_look can detect after the fact.
- sb_page_create now seeds a store page type (product, category, search, blog, post, complete) with the same document the platform's editor gives a merchant — a product page arrives with its whole buy box, including the `add_to_cart` binding — instead of an empty page; pass `seed:false` for a blank page, and `locale`/`headline` to pick the completion page's thank-you line.
- npm run codegen and npm run codegen:check now warn (without failing) when a route is annotated in the platform's server code but absent from swagger.json, naming the missing routes, since this gap does not get fixed by regenerating anything in this repo.

### Fixed
- The element and operation catalog is refreshed to the platform's `8e40bbab`: five relation-slot operations (curated-shelf create/update/delete and both picks endpoints) that were reachable but shared one annotation with the list endpoint are now separately documented, and the AI chat assistant's whole configuration surface (`GET /api/chat-providers`, `GET/PUT/DELETE /api/sites/{siteId}/chat-settings`) is documented for the first time; the catalog now covers 495 operations, 166 of 216 write operations with a request body shape.

### Internal
- The generated catalog gained a store-page-seed table (`storepages.generated.ts`) and a theme-preset table (`theme.generated.ts`), both produced by calling the platform's own seed and theme-preset builders rather than by copying their output, so the next platform change to either reaches this server's next codegen run automatically.

## [0.14.1] - 2026-09-09

### Added
- Element catalog refreshed to 111 elements, adding `rating-stars` (a five-star score drawn as icons) and `chat-widget` (an AI assistant a merchant configures with their own key), both reachable through sb_catalog_search, sb_traits_for and sb_add with no code changes here.

### Fixed
- npm run codegen:check now also refuses a web_builder checkout whose HEAD is not contained by any remote branch, since a detached worktree pointed at a local, unpushed commit had passed every prior check and produced a catalog describing an element no deployment actually had; a repo with no remotes says nothing rather than refusing, since there is nothing to measure containment against.

## [0.14.0] - 2026-09-09

### Added
- sb_review now reports `categoryScope` when a store has more than one product category and none of them is linked to a page of its own, since `/collections/{slug}` then falls back to the category type's default template for every category, and nothing on that shared template narrows the product feed to the category in the URL, so a shopper sees the whole catalogue (or another category's products) no matter which one they open; the finding names the fix — a page per category with its repeater set to `{ "collectionType": "collection", "collectionId": "<category id>" }`, linked with `sb_api_call post:/api/sites/{siteId}/page-links/bulk`.

## [0.13.1] - 2026-09-09

### Fixed
- sb_store's checkout build now seeds a `form:success` event that sends the shopper to `/checkout/complete`, since the form record's own `settings.afterSubmit.action = "redirect"` is stored by the API but carried nowhere by the platform, leaving a completed order on the checkout page with every cart total reading 0.
- sb_review now reports `order_goes_nowhere` for a checkout-shaped page (a form alongside a cart total) whose form has no navigating `form:success` event, naming the sb_event call that fixes it.

## [0.13.0] - 2026-09-09

### Added
- sb_set now accepts `specials.hoverHostDepth` on a `state:"parentHover"` write, letting a rule hang off any ancestor box (1-based, nearest-first) instead of always the node's immediate parent, and reports which box it actually hung off, the wider ancestors on offer, and whether a depth past the end of the chain clamped to the outermost one.
- Element catalog refreshed to 109 elements, adding `cart-count` and a `hoverSwapImage` option on `product-image-feature` (shows the next gallery photo on pointer-hover, off by default).

## [0.12.0] - 2026-09-09

### Added
- npm run codegen:check now also refuses a checkout whose HEAD carries commits touching the directories it reads (schema/src, editor/src, server/render, server/docs) that its upstream branch does not have, naming the commits; an uncommitted-only check had already been fooled once, by a feature committed locally and never pushed, so the tree read clean while the catalog it fed was ahead of every deployed platform. A detached worktree checked out at origin/main has no upstream and is therefore exempt, which is the shape the check itself recommends; `--dirty` still overrides it.

### Fixed
- The generated request-shape catalog now covers three write operations its handler parser was missing or mis-attributing: `roles/{roleId}` (a case arm listing several HTTP methods together), `products/{productId}/categories` (a dispatcher that routes by a literal path segment rather than by method), and `sites/{siteId}/org` (a doc comment block shared by two adjacent handlers declared in the opposite order, now attributed by the name it opens with). 162 of 276 write operations now carry a shape, up from 157, so sb_api_call and sb_undo can act on all three without guessing a body.

## [0.11.3] - 2026-09-09

### Fixed
- sb_set now says its hover-routing note once per element type per process instead of once per node, since repairing every button on a page in one batch returned ten copies of the same 300-character paragraph; a different element type still gets its own note, because it says something different.

## [0.11.2] - 2026-09-09

### Fixed
- sb_set's routing of a hover write to an element's legacy home (a `button`, for instance) now also clears any leftover values in the unread `states.hover` slot in the same call, instead of leaving them behind for `sb_review` to keep reporting as `hover_dead`; the finding's own message previously named `unset` as the way to remove them, which could not reach the legacy home either, so the documented fix was unreachable.

## [0.11.1] - 2026-09-09

### Added
- sb_review now reports `hover_dead` for a node whose element keeps its hover state in a legacy home its own renderer reads instead of the universal `states.hover` slot — a `button`, for instance — naming the sb_set call that moves the values where they will actually paint.
- npm run codegen now refuses to run against a web_builder checkout with uncommitted changes in the directories it reads (schema/src, editor/src, server/render, server/docs), naming the dirty files instead of silently baking a concurrent session's half-finished work into the committed catalog; `--dirty` overrides it for generating against your own in-progress change.

### Fixed
- The generated element catalog is regenerated from a committed ref, removing a `cart-count` element and its satellite owner that had leaked in from another session's uncommitted platform change; the catalog is back to 108 elements.

## [0.11.0] - 2026-09-09

### Added
- sb_set's `state:"hover"` now routes each write to the home its element's own renderer actually reads, since the platform's universal hover compiler deliberately stands aside for twelve element types that declare their own Hover variant; a `button` write now lands in `config.stateHover` (flat, base-only) instead of the unread `states.hover` slot, and the response reports where it went so a caller reading the node back is not surprised.
- sb_set refuses a `state:"parentHover"` write on a node with no box to key off — a satellite, a direct child of the page root, or an orphan — naming the reason instead of storing a rule the platform would never match.
- sb_set refuses `config.revealOnHover` on a node with no such box for the same reason, since the platform emits neither half of the reveal without one and the element would simply stay visible.
- sb_set now translates `hidden: true` under a hover state into `display: none`, and refuses any other config key or a `false` value, matching the same contract already enforced for the `stuck` state.
- sb_set warns when a write targets `product-image-list`'s hover state: its meta promises `states.hover`, but measured on 2026-09-09 nothing in the platform compiles it yet, so the override is stored where it belongs and will start painting once the platform closes the gap.

## [0.10.0] - 2026-09-09

### Added
- sb_set now takes `unset`, an array of key names removed from the same slot a write would target — base, a breakpoint, or either home of a state — giving every finding that names "remove the override" as its fix a tool that can actually perform it. `keys` is now optional when `unset` carries the work, and a pure removal is exempt from the sticky-host guard so it can repair a `stuck_no_host` finding rather than being refused by it.

### Fixed
- sb_review's `stuck_no_host` check now counts the keys inside a stuck state slot instead of only checking whether the slot exists, matching the platform's own `HasStuckOverrides`; an empty slot (the state a repair with `unset` leaves behind) no longer keeps reporting the finding it was used to fix.

## [0.9.2] - 2026-09-09

### Added
- sb_look now reports `stuck_note` once per process when the page pins something (`position: sticky` or `fixed`), explaining that a screenshot cannot show whether the element is actually stuck and pointing at a browser server (Playwright MCP or Chrome DevTools MCP) to scroll and check for the `wb-stuck` class.

### Internal
- docs/tools.md and the sbuilder-site-design skill now document which of the other MCP servers (Figma, Google Stitch, Chrome DevTools, Playwright) answers which question, alongside sb_look, covering six cases a screenshot alone cannot settle: a sticky header actually engaging, a style that "did not apply", a cart drawer's click trigger, a checkout submission, an entity template previewed with a real record, and layout stability (CLS).

## [0.9.1] - 2026-09-09

### Fixed
- sb_set now refuses a `config.stuckAfter` write the renderer would drop on the floor — a negative, non-finite, or empty value, or one set on a node that cannot pin — instead of silently storing, saving, and publishing a threshold the runtime island never reads and quietly falling back to its automatic answer.

## [0.9.0] - 2026-09-08

### Added
- sb_set's `state` argument now accepts `"stuck"`, the look a pinned (`position: sticky` or `fixed`) element wears once the platform's runtime island marks it stuck, refusing the write when neither the node nor any ancestor can pin since the renderer would compile no rule for it and the override would be stored, published and never painted.
- sb_set now seeds `top`/`zIndex` alongside a `position: sticky` write, matching what the platform's own editor seeds, since a pinned header with no z-index is painted over by later content the moment it scrolls past.
- sb_set warns (in both dry_run and the real write) when a sticky node sits inside an ancestor whose overflow clips it, since sticky resolves against the nearest scrolling ancestor and a clipping one silently defeats the pin.
- sb_review reports `stuck_no_host` for a `stuck` state override with no pinned self-or-ancestor, and `sticky_blocked` for a sticky node whose ancestor's overflow defeats it, so a document that reached either state through an import, a template, or a later edit is caught even when sb_set's own write-time checks were bypassed.
- sb_import now carries a source section's `sticky`/`fixed` positioning onto the imported node, including the same offset and layer-order seeds sb_set writes, since a section pinned to stay in view is a layout decision distinct from one that scrolls away.

### Fixed
- sb_media_upload from a `url` no longer fails for every image and video type; the upload was sent with no declared content type, which the platform treats as neither an image nor a video, so it refused a plain PNG with a message that named the wrong cause. The source's own Content-Type header is used when it identifies the file, and the file extension otherwise.
- sb_import no longer drops a link's text when the link wraps markup (such as `<a><span>Docs</span></a>`) whose contents produce nothing importable; it now keeps the link's own words instead of importing nothing for it.

### Internal
- The generated element catalog is refreshed against a current platform checkout: `dataset-block` and `list-dataset` now carry a content tip warning that a dataset node inside a repeater must bind to its own `config.datasetSource`, not the element's default.

## [0.8.0] - 2026-09-08

### Added
- sb_add's `spec` argument now takes `responsive` on any node, seeding per-breakpoint style and config overrides at creation time instead of requiring a follow-up sb_set for every responsive value; it merges over the element's own seeded responsive defaults per namespace, so seeding a mobile style does not drop the element's own mobile config.
- sb_import takes max_nodes (default 300), a single bound on the whole import; it replaces the old per-section cap, which silently became the real limit on a page whose body has one top-level child, and the amount skipped is now reported on a real run too, not only a dry one.
- sb_import now preserves the source's layout: a container that actually lays its children out with flex or grid becomes a real row that stacks at mobile instead of every section flattening into one vertical column.

### Fixed
- sb_import now captures text from any element that holds it, not only `<p>` and `<blockquote>`, since most of the web does not use paragraph tags; a table-layout page or a utility-CSS page previously imported with none of its text at all.
- sb_import's empty-result fallback now retries against the page's `<main>` whenever the sections it found produced no content, instead of only when it found no candidate sections in the first place.
- sb_import now keeps an unpainted content link instead of dropping it, capturing it as a flat link-styled button rather than only capturing links that already look like a call to action; a painted button still requires a filled background or a border with actual width, so a Tailwind page's zero-width reset borders are no longer mistaken for one.
- sb_import no longer imports the source page's own page-level header and footer, since the target page already carries its own as shared globals; a `<header>` nested inside a section (a hero) is still kept.

## [0.7.2] - 2026-09-08

### Fixed
- sb_import no longer classifies a short block-level link as a button; it previously stopped at "not inline", so a documentation sidebar's list of navigation links came back as dozens of buttons. A real call to action must now be painted with a fill or a border, and a border only counts when it has width, since a Tailwind-built page sets `border-style: solid; border-width: 0` on every element.
- sb_import's page capture no longer waits a flat 600ms before reading the page; it now reuses sb_look's own settle check, which waits until the page actually stops changing rather than a fixed delay that is too long for a static page and too short for one that builds itself with scripts.

## [0.7.1] - 2026-09-08

### Added
- sb_import takes max_images (default 24), bounding how many images it uploads from the imported page, since every image is a real upload and a page shape like a sponsors wall can carry dozens of them in a single tool call.

### Fixed
- sb_import no longer duplicates content that sits inside a nested section; it previously matched every `<section>` on the page, so an outer band and the bands nested inside it were both captured and the inner content came back twice. Only the innermost matching section is now kept, since the outermost is a candidate too and keeping it would reduce the whole page to one band.

## [0.7.0] - 2026-09-08

### Added
- sb_import reads any public URL and adds its structure and content to the open page as real elements — section, heading, text, image, button, list — dressed in that page's own tokens (ink and weight off the first heading, colour and size off the first body line, fill and radius off the first non-transparent button) instead of embedding the source's raw markup. An image is bounded in both axes rather than only capped in width, since an SVG has no intrinsic pixel size and would otherwise stretch a section into thousands of pixels of empty space; each image is uploaded into the site's own media library, falling back to the original URL on a failed upload, and a failure is reported grouped and counted by reason rather than as a bare count. dry_run (the default) returns what was found before anything is added.
- npm run codegen:check runs the catalog generator against a committed platform ref and writes nothing, exiting 1 and naming every file that would change, so a stale catalog is caught before a tool starts describing an element or operation the platform no longer has.

### Changed
- The element and API catalog is regenerated: adds the bundle-items element and the kind, bundlePricing, bundleValue and bundleItems fields on a product, plus a set of relation-slot operations and a storefront-string levelling command; sb_api_find's token budget ceiling is raised to 3,500 to hold the larger product call sheet.

### Fixed
- sb_look can now photograph a node whose box sits below roughly the first 900px of the page; a clip request previously ran against the viewport alone and failed with Playwright's "Clipped area is either empty or outside the resulting image" for anything further down, and it now captures the full page first so the clip lines up regardless of where the node sits.

## [0.6.0] - 2026-09-08

### Added
- sb_store now takes action:"form" alongside action:"checkout", seeding any of the platform's 17 form templates (contact, subscribe, order, address, consult, booking, stay, feedback, event, quote, apply, and the five auth forms login, register, forgot, verify, reset) with their own field document, instead of the checkout order form being the only one this server could build; it creates the form, PUTs it back whole (a bare create is otherwise silently renamed and turned custom), then saves the template's field document, deleting the form again if either write fails. It makes no page, since where a login form belongs is a design decision — place it with sb_add and point specials.formId at the id returned.

### Fixed
- sb_review no longer reports empty_container on a global section's or app block's reference node, since a page stores its shared header or footer as an empty node stamped globalRef or appBlockRef that the platform composes the master into on read; the fix the finding used to name, adding something inside it, was decomposed away by the very next save.

## [0.5.0] - 2026-09-08

### Added
- sb_review reports default_seed_copy when a satellite's empty state still carries the platform's own English seed text, such as a repeater's empty state saying "No products yet", which previously matched no rule and reviewed clean.
- sb_review reports form_fields_flush when a form, form-segment or form-step-nav stacks its fields with no gap between them, so each label reads as belonging to the control above it.
- The install CLI accepts --site-name, matching the flag the platform's own Agent app install line already appends; it rides in as SB_SITE_NAME alongside the site id, and sb_connect reports it back so a session can display the store's name instead of its id.
- A dry run of the install CLI now reports its own preview outcome and exit code instead of reusing the failure marker and exit code of a real install.
- sb_api_call now falls back {siteId} and {siteID} path parameters to SB_SITE across all 289 operations that name the site, matching the fallback every other tool already applies through siteFor(); an explicit argument still wins.

### Fixed
- sb_set's state parameter now writes to the location the platform's cascade actually reads: node.states[state] at base, node.responsive[breakpoint].states[state] per breakpoint. Previously it wrote to a path nothing reads, and base:true combined with state:"hover" wrote the hover value straight into the plain style, leaving a node permanently styled as if hovered with no hover state at all.
- sb_set now refuses a state argument on specials instead of silently dropping it, since content and identity do not vary by interaction state.
- sb_review now walks into satellite nodes (a repeater's empty state, a variant option's skin, a quantity stepper's buttons, a menu or tab item's skin), so findings inside them are reported instead of being invisible to every check.
- sb_review and sb_set now report a site-wide edit as such: a change to a node inside a global section's interior, or inside a site overlay like the cart drawer, is flagged rather than reading as an ordinary page-local edit.
- sb_look now opens a closed overlay (such as the cart drawer) before measuring it, so a node_id resolving inside one can be photographed at all instead of failing with a clipping error that named neither the overlay nor the reason.
- sb_look's preview_note no longer claims the draft preview renders every repeater's empty state; the draft preview threads real store data just like a published page, and the note now describes the real caveat, which is that an entity template previews with nothing bound.

## [0.4.4] - 2026-09-08

### Added
- sb_api_find's call sheet now returns body_shape for 158 of the platform's 212 write operations, read directly off the Go handler that decodes each body instead of the 46 swagger.json describes, and expands one level of a nested struct (such as a product's variants, where the price actually lives) rather than stopping at the type name.
- sb_store runs the four fixed-order writes a working checkout needs — create an order form, save it back whole with the cart as its source, fill in the store's real payment methods and delivery options, then create and publish a checkout-type page — since building them by hand and missing one step ships a Checkout button that answers 404. dry_run (the default) returns the ordered plan and the payment_methods/delivery_options the form will carry; executing returns form_id, page_id, slug and published.
- sb_undo restores what a PUT made through sb_api_call just replaced, since the platform has no page history, versions or restore for pages, forms or settings; sb_api_call now reads a PUT's target through the matching GET before writing so there is something to put back.

### Fixed
- sb_review's checkoutPage gap now points to sb_store's checkout action instead of a fix that only creates a checkout-type page, which has no order form bound to the cart and takes no orders.
- Redacting a request preview (used by sb_api_call and sb_undo) now matches platform-sourced credential field names such as accessKey, apiKey, clientSecret, hashSecret, webhookSecret, orderToken and signature, not just an exact "secret", since a body sb_undo echoes back comes from the platform's own vocabulary rather than a caller's.

## [0.4.3] - 2026-09-08

### Changed
- sb_look and every other save no longer write an unchanged document back to the platform, since a vision loop looks far more often than it edits and a no-op save still costs a round trip and bumps the revision of every shared master the page carries; a save now returns early when the document's revision matches the one last stored.
- sb_look skips its lazy-image scroll walk on a page with nothing marked loading="lazy", instead of always paying the ~60ms scroll regardless of whether the page has anything below the fold to settle.
- The API catalog is regenerated: 481 operations (up from 456), recovering 25 merchant routes that were previously documented only in route-map comments and unreachable through sb_api_call, including article and blog-category detail routes, a course's sections/lessons/product-links/enrolments, an integration, and site templates.
- A handful of order-receipt trait labels (receipt_number_label, receipt_placed_label, receipt_status_label, receipt_items_label, receipt_total_label, receipt_due_label, receipt_unavailable_text) are shortened, e.g. "Order number label" to "Order number".

## [0.4.2] - 2026-09-08

### Changed
- sb_look now waits for the page to stop changing (a MutationObserver, 250 ms quiet / 2000 ms cap) instead of waiting on a networkidle timeout that a storefront's polling cart island and session checks could never satisfy, cutting a typical shot from ~3.2s to under 1s while still photographing a page that never settles rather than holding the shot forever.

## [0.4.1] - 2026-09-08

### Fixed
- sb_review now reports findings inside the cart drawer and other site overlays, tagged with overlay: true, instead of silently skipping them on the belief that an overlay is not the page's to fix; the review notice explains that an overlay:true finding is fixed the same way but is site-wide, so it only needs fixing once.
- sb_api_call's path_params now matches a parameter name case-insensitively as a fallback, so a call using the common siteId spelling no longer fails against the 8 operations that spell it siteID; an exact match still wins and a genuinely missing parameter is still refused.

## [0.4.0] - 2026-09-08

### Added
- sb_review reports a catalogue gap when a site has no active products, since every repeater on the site renders its empty state and the product template is bound to nothing on a store that otherwise reports ready.
- sb_review reports the same catalogue gap when every active product is priced at zero, since a zero-priced product still renders, adds to the cart and totals nothing.

## [0.3.0] - 2026-09-08

### Added
- sb_event authors a click action on any node (such as open_cart), with an allow-list per element read from the catalog; a purchase action is refused here and pointed at sb_bind instead of being silently accepted and doing nothing.
- sb_bind takes action, so a purchase control can be authored at all: the binding writes the reserved id bind-product-action and stores buy_now as the document's own dynamic_checkout, which is what the renderer reads to decide a button is a purchase button.
- sb_outline lists satellite nodes (an accordion item's skin, a tab's shared button, a quantity stepper's buttons and input, a repeater's empty state) under their owner as satellite: "<config key>", so a node that used to be invisible to every tool is now on the map; it is not counted in children.
- sb_review reports accountPage and searchPage gaps when a store has no page for the fixed /account or /search paths, alongside the existing checkout/gateway/product/shipping/cartTrigger gaps.
- The install CLI accepts --site (and refuses any unrecognized flag instead of silently ignoring it), writing SB_SITE so every site_id argument falls back to it through siteFor().
- A 204 response (such as a page delete) now reports what it did instead of answering null.

### Changed
- sb_look walks the full page before shooting a fullPage screenshot, so a lazy-loaded image below the fold is no longer photographed as an empty box.
- sb_review no longer reports empty_container for a bound media-dataset, which paints the record itself and needs no children; and no longer reports off_canvas for nodes inside the cart drawer, which is parked off-screen until a shopper opens it.
- sb_add's dataset elements (list-dataset, dataset-block, media-dataset, collection-media, product-variants, quantity-dataset, and others) now derive their bindings from the config.datasetSource supplied in the same call, instead of always seeding the element's default source; sb_set repairs a mismatched binding the same way.
- sb_site_list's error message no longer tells a key-only install to call sb_connect first, since listing sites is an account-only call a key deliberately cannot make.
- sb_api_call's error for a missing path parameter now says it belongs in path_params instead of naming the parameter without saying where it goes.
- sb_media_upload now retries on the partner upload endpoint before reporting the key's scopes as the problem, since a deployment that has not yet enabled key uploads on the primary endpoint otherwise blames a valid key.
- The API catalog is regenerated: 456 operations and 99 definitions (up from 412 and 97), recovering 44 previously-undocumented operations including the payment-gateway read/write endpoints; the element catalog grows to 107 with the addition of order-receipt.

### Fixed
- Saving an edit to a shared global section or an overlay (the cart drawer, a global header or footer) no longer silently drops every edit after the first one in a session; the save now re-stamps each master's revision from the platform's response instead of replaying a stale one that the platform rejects with a 200.

## [0.2.2] - 2026-09-07

### Fixed
- sb_live_join now accepts an API key (SB_TOKEN) to join the live-edit room, instead of refusing it and requiring a session; the platform now gates the socket on the key's delegated member permission and its own site, so a key-only install can join like every other tool.
- sb_media_upload now accepts an API key, instead of refusing it and requiring a session; the platform's upload endpoint moved behind the same gate as sb_sites, and a 401 with a key present now reports that the key lacks the media permission or belongs to another site, rather than telling the caller to switch credentials.

## [0.2.1] - 2026-09-07

### Added
- sb_add and sb_move now seed the same content the editor gives an element at drop time: satellite nodes such as an accordion's item skin or a tab's shared button, and seeded subtrees for a list's empty state and for dropdown, select and popover, which render as an empty box without them.
- sb_page_open reports compose_warnings from the platform, including globalMissing, which means the server could not find a shared section's master and deleted the reference node from the document it handed back — saving from there makes the loss permanent.
- sb_page_create reports slug_renamed when the requested slug was already taken; the platform silently stores a suffixed slug and answers success, so every link authored to the requested slug would otherwise be dead.
- sb_publish reports not_published when a page has no saved draft, since the platform skips it and still answers success with whatever else did publish.
- sb_review reports unlinked_form when a form element names no form, since it composes nothing and publishes as an empty box with no warning from the platform.
- sb_review reports dead_menu_link when a menu has no entries or an entry has no href, since the renderer reads specials.menuItems and never menuId.
- sb_review reports extra_repeater_child when a repeater element (such as list-dataset) carries more than one child, since only the first is ever rendered per record.

### Changed
- sb_add and sb_move now refuse adding or moving a second child into a repeater element, since only the first child renders; a reorder within the same parent is still allowed.
- sb_duplicate now refuses duplicating into a repeater element for the same reason, and deep-copies satellite nodes (such as an accordion's skin) with the owner's pointer rewritten instead of aiming the copy at the original's satellite.
- sb_duplicate strips the composition stamps (globalId, globalRef, globalKind, globalRev) from a duplicated node instead of copying them, since two nodes sharing one stamp is refused by the platform on the next save.
- sb_publish now returns only the fields a caller acts on (pageId, slug, isHomepage) for each published page instead of the platform's full rendered document, html and css for every page the cascade touched.
- sb_page_create's dry_run preview and live response now redact settings the same way sb_api_call does, since it is a free-form object a caller can pass a credential inside.
- The internal tree walk used by sb_remove, sb_duplicate and save validation now follows satellite nodes (attached through config, not the child list) in addition to the child list, so removing or duplicating a node also handles its satellites correctly.
- Save validation now refuses a document where a composition stamp (globalId, overlayId) sits on a node that is not a direct child of ROOT, or is duplicated across two nodes, since the platform refuses both later and reports it as an opaque error.

### Fixed
- Reordering a node within the same repeater parent no longer trips the new second-child guard.

## [0.2.0] - 2026-09-07

### Added
- sb_review reports static_in_dataset when an element inside a repeater (such as a plain image in a product card) can only render one authored value across every record, and names the record-capable element to swap in instead.
- sb_review reports unbound_dataset_element when a dataset element capable of showing a record carries no binding at all, instead of silently rendering the same authored content on every row.
- sb_page_open reports blank_page_repair when a page's stored document names its root under rootId instead of root_node_id, the alias that renders as an empty page.

### Fixed
- Opening a page whose document names its root under rootId no longer fails as a damaged document; the document adopts the alias so the next save writes the canonical key and the page stops rendering blank.

## [0.1.5] - 2026-09-07

### Added
- sb_review reports store_gaps: the platform's own readiness rules — no published checkout page, no live payment gateway, no published product page, no shipping method, nothing that opens the cart — none of which any API exposes and all of which survive publish silently.
- sb_page_create takes type, slug and is_homepage, so an agent can create the checkout and product pages that /checkout and /products/{slug} resolve by type rather than by slug.
- sb_look takes url to shoot a given address (typically the published storefront) instead of the draft preview, which threads no store data and renders every repeater's empty state.

### Changed
- sb_set re-derives a dataset element's bindings when config.datasetSource or config.kind changes, instead of leaving them pointing at the entity they used to describe.
- sb_add and sb_set now refuse a caller writing specials.globalId, specials.appBlockId or specials.appBlockHash, which are stamps the server writes on compose; authoring one decomposes the node over its shared master on the next save.
- Binding sources for sb_bind and sb_review grew from 26 to 77 by also reading the editor's own binding context, so a platform-seeded binding such as price is no longer reported as dead.
- sb_bind's source argument no longer lists every binding source in its schema; an unknown source is still refused with the full list.

### Fixed
- Newly added dataset elements (text-dataset, pricing-dataset, list-dataset, and others) now carry the bindings the editor would have given them at drop time, instead of saving, publishing and rendering their placeholder forever.
- Removing a node now also removes its satellite nodes (list-empty, list-loading, the quantity and product-variant-label nodes), which attach by parent pointer alone and used to survive removal and fail the next save with unrecognized ids.
- sb_publish now posts to the site's publish endpoint with pageIds instead of a per-page publish route that the platform answers with 404.
- A tool result built from an empty response body (such as a 204 on delete) no longer fails client-side validation.
- sb_page_open, sb_set and sb_look no longer refuse a real page's satellite nodes (list-empty, list-loading, the quantity and product-variant-label nodes) as orphans; the save check now verifies attachment to the tree instead of exact parent/child-list agreement.
- sb_media_upload reports that a key-only install cannot upload media, since /api/media is mounted behind session auth only, instead of surfacing a bare unauthorized error.

## [0.1.4] - 2026-09-07

### Added
- sb_set accepts an edits[] batch so many nodes save and publish in one call instead of one round trip per node.
- sb_api_call shapes list answers with pick and max_items, and cuts an oversized list to fit the result cap while saying how many items were shown and how to narrow the call.
- All 25 tools carry MCP annotations (readOnlyHint, destructiveHint, idempotentHint, openWorldHint), so compliant clients stop asking for confirmation on reads.
- Trap 5 is now guarded in code: an edit inside an app block's interior is refused instead of being silently lost on save.
- The catalog is regenerated from the platform: 106 elements, 412 API operations, and 26 binding sources.

### Changed
- sb_look keeps Chrome open across calls, launching it lazily and reusing it while connected, and captures multiple widths in parallel instead of one at a time.
- sb_look screenshots are JPEG by default (format: "png" still available), which cuts image size and cost without changing token count.
- sb_look's node_id boxes now count depth from the framed node and cover only its subtree.
- sb_page_list, sb_templates and sb_media_list return a smaller, whitelisted set of fields instead of the whole document or settings blob.
- sb_look's measured layout boxes are returned as compact tuples ([id, type, x, y, w, h]) instead of pretty-printed objects, with box_depth controlling how deep the tree goes.
- Tool descriptions for sb_bind, sb_look, sb_live_join, sb_review and sb_api_find are shorter; sb_bind no longer interpolates all 26 binding sources into its schema.
- The server's handshake instructions are shorter, take their tool/element/operation counts from generated source records, and no longer claim a base style value vanishes on publish.
- Findings from sb_page_open, sb_review and sb_look reuse one fix template per kind of defect, and directives such as FIX THESE are said once per process instead of on every call.
- Every tool result is now compact JSON.

### Fixed
- sb_live_join reports why an API key cannot join a live session instead of joining silently into a socket that never opens, since the platform refuses wbk_ keys.
- Multipart uploads now surface the platform's per-field validation errors instead of a generic failure.
- Duplicating a subtree that contains an app block is refused instead of being silently reduced.
- fill() throws when a code has no template instead of returning an empty fix.
- sb_api_call's publish step splits an ops batch to stay under the live socket's 4 MiB frame cap instead of risking a dropped connection.
- A non-list answer's size is no longer silently cut, and asking for max_items on a non-list answer is now reported instead of ignored.
- A platform response field named truncated is no longer overwritten by the result-shaping logic.
- Each screenshot page now closes in its own finally block, so a tab lost to a first rejection can no longer leak for the life of the process.

## [0.1.2] - 2026-08-29

### Added
- The server reports which machine and which client it runs on, so the store's Agent app can show every connected agent.
- sb_look measures the render: content past the viewport, overlapping siblings, and text too small to read are reported with the width they happen at.

## [0.1.1] - 2026-08-28

- fix(release): ask for the one-time password instead of dying on it
- feat: sb_media_upload — the agent can add images
- feat(vision): sb_look frames one element
- feat: sb_review — the defects a visitor sees, not the ones a save catches
- fix: base style is the cascade's fallback layer, not a trap
- docs: one install section per README, not two
- feat: sbuilder-mcp install — one command, six clients
- feat: close the gap with a human designer — 22 tools
- docs: phase-6 plan — close the gap with a human designer
- fix: three defects a live run found that no unit test could
- docs: point the setup at the store's Agent app, which hands over the config
- feat(transport): one credential — an API key now opens the private surface too
- docs: phase 3 tools, the yield rule, and the wire-protocol facts
- feat(tools): sb_live_join, sb_look and sb_bind; writes publish to the room
- feat(catalog): generate the renderer's 22 binding source keys
- feat(vision): preview links and Chrome screenshots with real node bounding boxes
- feat(live): the live-edit session, with the yield rule as its organising decision
- feat(transport): the live-edit socket, with the editor's two reconnect bugs designed out
- docs: phase-3 plan (live editing and sight)
- docs: phase 2 tools, traps, and an end-to-end smoke check
- feat(tools): the page tools - open, outline, catalog search, add, set, move, remove
- feat(transport): load and save a page's draft document
- feat(site): pre-save validation mirroring the platform's own refusals
- feat(site): the builder - nested subtrees, per-breakpoint writes, containment rules
- feat(site): the in-memory page document with a compressed outline
- feat(site): node ids and catalog-seeded node construction
- feat(site): encode the four silent-failure traps as tested code
- feat(core): overlay-aware tree walking, with pageChildren as the safe default
- feat(core): the document patch primitive and its three admission rules
- feat(catalog): generate the 85-element catalog with its AI hints
- docs: phase-2 plan (the page document) and corrected element count
- docs: mark phase-1 plan steps complete
- docs: repo kit, bilingual docs, and the tool-authoring skill
- feat(tools): sb_connect and sb_site_list; wire the server end to end
- feat(tools): sb_api_find and sb_api_call - full 310-operation reach in two tools
- feat(catalog): intent search over the API index, with three honest body verdicts
- feat(catalog): generate the 310-operation API index from the platform OpenAPI doc
- feat(transport): route credentials by path prefix, which the OpenAPI doc cannot
- feat(transport): session login/refresh with a per-use token getter
- feat(transport): shared HTTP client with the platform error envelope and redaction
- feat: repo skeleton, response helpers, and a green build/test/smoke gate
- docs: design spec and phase-1 implementation plan for @sbuilder/mcp

## [0.1.0]

First release.

An MCP stdio server that designs and operates a Store Builder site.

- **Full API reach in two tools.** `sb_api_find` searches a generated index of the
  platform's 310 API operations — real parameter schemas, the credential each needs, and an
  explicit flag when the platform's own document fails to describe a request body.
  `sb_api_call` executes one, defaulting to a dry run.
- **Page building.** An 85-element catalog carrying the platform's own AI hints
  (`useWhen` / `avoidWhen` / `contentTips`), the live-edit patch primitive with its three
  admission rules, and a builder that takes a whole nested section in one call.
- **Four platform traps encoded as tested code**, each of which fails silently otherwise:
  site overlays are excluded from every ROOT-level rule; global sections warn that edits
  cascade; ROOT's children are held to `[header][middle][footer]`, which the platform
  refuses every save without; and style writes go per breakpoint, because a visual quantity
  written at base renders on the canvas and vanishes on publish.
- **Live editing.** `sb_live_join` joins the editor's room as a visible peer — edits appear
  in anyone's open editor as they happen. The client always yields: it never answers a
  snapshot request and re-pulls on any divergence.
- **Sight.** `sb_look` saves, renders through the platform's own renderer, and returns
  screenshots plus the measured bounding box of every node.
- **One credential.** `SB_TOKEN` alone opens everything, from the store's **Apps → AI agent**
  screen.
