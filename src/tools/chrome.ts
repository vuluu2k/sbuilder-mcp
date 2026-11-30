import { request } from '../transport/http.js';
import { snapshot } from '../vision/shoot.js';
import { siteToken } from './credentialpick.js';
import { siteFor, type ToolContext } from './context.js';
import { addSubtree, removeNode, type NodeSpec } from '../domains/site/builder.js';
import { menuLabel } from '../domains/site/importmap.js';
import { PageDoc } from '../domains/site/document.js';
import {
  childrenOf,
  pageChildren,
  subtreeIds,
  SPEC_APP_BLOCK_ID,
  SPEC_APP_BLOCK_REF,
  SPEC_GLOBAL_ID,
  SPEC_GLOBAL_REF,
  SPEC_OVERLAY_ID,
  type DocLike,
} from '../core/tree.js';
import { middleEnd } from '../domains/site/traps.js';
import { setEvent } from './live.js';
import { DEFAULT_MENU_NAME, menuSnapshot, type Menu, type MenuItemInput } from './menu.js';
import { redact } from '../transport/http.js';
import { saveRefusal, type PageSession } from './page.js';
import { ensureCartDrawer } from './overlay.js';

/**
 * THE HEADER A SITE SHARES, for a site that was BUILT rather than imported.
 *
 * `sb_review` reports `siteChrome` on any site with two pages and no global
 * section — each page carries its own header, changing the menu is that many
 * edits, the copies drift, and a visitor meets a slightly different site on
 * every click. It is the most basic thing a website has that a generated one
 * does not.
 *
 * The flow that fixes it already existed and was reachable by nobody outside
 * ONE tool: `sb_import_site` builds exactly this from the pages it just made.
 * A site built any other way — patterns, `sb_add`, a store seeded from
 * `sb_store` — had to reproduce it by hand: create the master, know that its
 * `document` is page-shaped but rooted at the SECTION, then give every page a
 * ROOT child carrying `globalRef` + `globalKind`, FIRST, because a header after
 * middle content is a band-order refusal on the next save.
 *
 * So it moved here and both callers share it. Nothing about the shape is new;
 * what is new is that it can be asked for.
 */
export interface ChromeOutcome {
  created?: string;
  carried: string[];
  failed: Array<{ page: string; why: string }>;
  skipped?: string;
}

/** Does this site already share a section of this kind? */
export async function hasGlobal(ctx: ToolContext, siteId: string, kind: string): Promise<boolean> {
  const got = (await request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/global-sections`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })) as { globalSections?: Array<{ kind?: string }> };
  return (got.globalSections ?? []).some((g) => g.kind === kind);
}

/**
 * Create ONE global section from a link list and give every named page a
 * reference to it.
 *
 * NOT ATOMIC, and it must not pretend to be: one page that will not take the
 * header does not undo the header. The master exists, the others carry it, and
 * the refusal is reported per page — the same shape `sb_import_site` uses for
 * its own per-page report.
 */
export async function shareChrome(
  ctx: ToolContext,
  session: PageSession,
  siteId: string,
  kind: 'header' | 'footer',
  document: ReturnType<typeof chromeDocument>,
  pages: Array<{ id: string; slug: string }>,
): Promise<ChromeOutcome> {
  const out: ChromeOutcome = { carried: [], failed: [] };
  const made = (await request({
    base: ctx.base,
    method: 'POST',
    path: `/api/sites/${encodeURIComponent(siteId)}/global-sections`,
    token: siteToken(ctx),
    body: { name: kind === 'header' ? 'Header' : 'Footer', kind, document },
    fetchImpl: ctx.fetchImpl,
  })) as { globalSection?: { id?: unknown } };
  const gid = made.globalSection?.id;
  if (typeof gid !== 'string' || !gid) {
    out.skipped = 'the platform created no global section';
    return out;
  }
  out.created = gid;
  for (const p of pages) {
    try {
      await session.open(siteId, p.id);
      const doc = session.current();
      // A HEADER GOES IN FIRST AND A FOOTER LAST. ROOT's children must read
      // [header*][middle*][footer*] and the platform refuses EVERY save
      // otherwise — compose turns the reference into a real band, so its index
      // is the band it becomes.
      const at = kind === 'header' ? 0 : doc.doc.nodes[doc.doc.root_node_id]?.data?.nodes?.length ?? 0;
      const { patches } = addSubtree(
        doc,
        doc.doc.root_node_id,
        { type: 'flex-section', specials: { globalRef: gid, globalKind: kind } },
        at,
      );
      await session.applyAndSave(patches);
      // The edge is recorded on the NEXT save, not this one — see
      // `PageSession.recompose`. Without this every page here would carry the
      // header correctly and none of them would be counted as doing so.
      await session.recompose();
      out.carried.push(p.slug);
    } catch (e) {
      out.failed.push({ page: p.slug, why: (e as Error).message.replace(/^sbuilder:\s*/, '').slice(0, 160) });
    }
  }
  return out;
}

/** Every page this site has, as the menu would name them. */
export interface NavPage {
  id: string;
  slug: string;
  name: string;
  isHome: boolean;
  type: string;
}

export async function sitePages(ctx: ToolContext, siteId: string): Promise<NavPage[]> {
  const got = (await request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/pages`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })) as { pages?: Array<Record<string, unknown>> };
  return (got.pages ?? []).map((p) => ({
    id: String(p.id ?? ''),
    slug: String(p.slug ?? ''),
    name: String(p.name ?? p.title ?? p.slug ?? ''),
    isHome: p.isHomepage === true || p.slug === '',
    type: String(p.type ?? 'page'),
  }));
}

/**
 * THE PAGES A MENU LINKS TO are the ones a visitor navigates to by name. The
 * store's templates (product, category, checkout, search, account …) are
 * reached THROUGH a product or a fixed path, never from a menu row, and
 * login/register belong behind `/account` (see sbuilder-store-flows).
 */
const CONTENT_TYPES = new Set(['page', 'about', 'contact', 'faq', 'policy']);

export interface NavCategory {
  id: string;
  name: string;
  parentId: string;
  products: Array<{ id: string; name: string }>;
}

/**
 * The catalogue as a menu would show it: only categories that hold products,
 * because a menu row into an empty collection is a dead end a shopper meets.
 * TOLERANT: a listing that fails yields no categories rather than no chrome.
 */
// ponytail: one request per category, capped; a counts endpoint if a store has hundreds.
const MAX_CATEGORIES = 24;
export async function stockedCategories(ctx: ToolContext, siteId: string): Promise<NavCategory[]> {
  const site = encodeURIComponent(siteId);
  const get = async <T>(path: string): Promise<T | null> => {
    try {
      return (await request({ base: ctx.base, method: 'GET', path, token: siteToken(ctx), fetchImpl: ctx.fetchImpl })) as T;
    } catch {
      return null;
    }
  };
  const cats =
    (await get<{ categories?: Array<Record<string, unknown>> }>(`/api/sites/${site}/product-categories`))?.categories ?? [];
  // The merchant's order (`position`, sibling order within a parent), then the
  // name — the listing comes back by id, which is creation order, not a choice.
  cats.sort(
    (a, b) => (Number(a.position) || 0) - (Number(b.position) || 0) || String(a.name ?? '').localeCompare(String(b.name ?? '')),
  );
  const out: NavCategory[] = [];
  for (const c of cats.slice(0, MAX_CATEGORIES)) {
    const id = String(c.id ?? '');
    if (!id) continue;
    const got = await get<{ products?: Array<Record<string, unknown>> }>(
      `/api/sites/${site}/product-categories/${encodeURIComponent(id)}/products`,
    );
    const products = (got?.products ?? []).map((p) => ({ id: String(p.id ?? ''), name: String(p.name ?? '') }));
    if (products.length) out.push({ id, name: String(c.name ?? ''), parentId: String(c.parentId ?? ''), products });
  }
  return out;
}

// `menuLabel` trims a PAGE TITLE ("About | Brand"). A category or product name
// is the record's own name and is never cut: a truncated "PC TTG AMD Gaming
// Luxury Ry…" is STORED as the menu row and survives every re-render.
const pageRow = (p: NavPage): MenuItemInput => ({ label: menuLabel(p.name), link: { type: 'page', pageId: p.id } });
const categoryRow = (c: NavCategory, items?: MenuItemInput[]): MenuItemInput => ({
  label: c.name.trim(),
  link: { type: 'productCategory', entityId: c.id },
  ...(items?.length ? { items } : {}),
});

/**
 * The header menu: home, the stocked top-level categories, then the content
 * pages — every row a REFERENCE (page id, category id, product id), never an
 * address, so a re-slugged page keeps its row working. A category gets child
 * rows: its own stocked sub-categories, or, having none, its first products.
 */
export function headerMenuItems(pages: NavPage[], cats: NavCategory[]): MenuItemInput[] {
  const content = pages.filter((p) => CONTENT_TYPES.has(p.type) || p.isHome);
  const home = content.find((p) => p.isHome);
  const roots = cats.filter((c) => !c.parentId || !cats.some((x) => x.id === c.parentId)).slice(0, 6);
  return [
    ...(home ? [pageRow(home)] : []),
    ...roots.map((c) => {
      const subs = cats.filter((x) => x.parentId === c.id);
      return categoryRow(
        c,
        subs.length
          ? subs.map((x) => categoryRow(x))
          : c.products.slice(0, 6).map((p) => ({ label: p.name.trim(), link: { type: 'product', entityId: p.id } })),
      );
    }),
    ...content.filter((p) => !p.isHome && p.type !== 'policy').map(pageRow),
  ];
}

const FOOTER_TITLES = {
  vi: { shop: 'Cửa hàng', info: 'Thông tin' },
  en: { shop: 'Shop', info: 'Information' },
};

/** The footer's link columns: one site menu each, so each is edited once. */
export function footerMenus(
  pages: NavPage[],
  cats: NavCategory[],
  lang: 'vi' | 'en',
): Array<{ name: string; title: string; items: MenuItemInput[] }> {
  const t = FOOTER_TITLES[lang];
  const roots = cats.filter((c) => !c.parentId || !cats.some((x) => x.id === c.parentId));
  const info = pages.filter((p) => CONTENT_TYPES.has(p.type) && !p.isHome);
  return [
    { name: 'Footer — Shop', title: t.shop, items: roots.map((c) => categoryRow(c)) },
    { name: 'Footer — Info', title: t.info, items: info.map(pageRow) },
  ].filter((m) => m.items.length > 0);
}

export interface MenuPlan {
  name: string;
  would?: 'create' | 'reuse' | 'fill';
  id?: string;
  created?: boolean;
  filled?: boolean;
  items?: MenuItemInput[];
  rows?: Array<Record<string, unknown>>;
}

const rowCount = (items: Array<{ items?: unknown[] }>): number =>
  items.reduce((n, it) => n + 1 + rowCount((it.items ?? []) as Array<{ items?: unknown[] }>), 0);

/**
 * ONE SITE MENU PER NAME. A menu of that name already on the site is reused
 * as it is — the merchant may have edited it since — so a re-run creates no
 * duplicate. The exception is a menu that links NOWHERE: every row
 * `type:'none'` (what `sb_menu` seeds — four placeholders), or no rows at all.
 * Reusing that puts a header on every page whose links go nowhere, so its rows
 * are replaced with the real ones; a menu with even one link is the merchant's
 * and stays untouched. Judged on the STORED link types only, never on whether
 * a lookup resolved them: the resolver reads a failed GET as "no match", so a
 * 5xx would have made a real menu look empty and overwritten it with no undo.
 */
async function ensureMenu(
  ctx: ToolContext,
  siteId: string,
  existing: Menu[],
  name: string,
  items: MenuItemInput[],
  dryRun: boolean,
): Promise<MenuPlan> {
  const found = existing.find((m) => m.name === name);
  if (found) {
    const snap = await menuSnapshot(ctx, siteId, found.id);
    const rows = snap.menu?.items ?? [];
    const placeholder = snap.unlinked === rowCount(rows);
    if (!placeholder) return { name, would: 'reuse', id: found.id, rows: snap.snapshot };
    if (dryRun) return { name, would: 'fill', id: found.id, rows: snap.snapshot, items };
    await request({
      base: ctx.base,
      method: 'PUT',
      path: `/api/sites/${encodeURIComponent(siteId)}/menus/${encodeURIComponent(found.id)}`,
      token: siteToken(ctx),
      body: { name, items },
      fetchImpl: ctx.fetchImpl,
    });
    return { name, id: found.id, filled: true };
  }
  if (dryRun) return { name, would: 'create', items };
  const made = (await request({
    base: ctx.base,
    method: 'POST',
    path: `/api/sites/${encodeURIComponent(siteId)}/menus`,
    token: siteToken(ctx),
    body: { name, items },
    fetchImpl: ctx.fetchImpl,
  })) as { menu?: Menu };
  if (!made.menu?.id) throw new Error(`sbuilder: the platform accepted the "${name}" menu and returned no menu`);
  existing.push(made.menu);
  return { name, id: made.menu.id, created: true };
}

/** A menu node bound to a site menu, carrying the snapshot both renderers read. */
function menuSpec(
  bound: { menuId?: string; menuItems?: unknown },
  config: Record<string, unknown>,
  extra: Partial<NodeSpec> = {},
): NodeSpec {
  return {
    type: 'menu',
    ...extra,
    config: { ...config, ...(extra.config ?? {}) },
    specials: { ...(bound.menuId ? { menuId: bound.menuId } : {}), ...(bound.menuItems ? { menuItems: bound.menuItems } : {}) },
  };
}

const ROW = { flexDirection: 'row', alignItems: 'center' };

/**
 * THE HEADER, as the editor's own "Navigation" card composes it
 * (`editor/src/element/pickerPresets.ts` navigationTree): a desktop `menu`
 * hidden on mobile, and a `hamburger-menu` shown ONLY on mobile holding a
 * `menu-drawer` with a ✕ carrying `close_menu` over a vertical `menu`. Both
 * menus bind the SAME site menu, so it is edited once. `config.hidden` is
 * NON-cascading (`render/style/cascade.go`), so the base value is desktop's
 * alone and each narrower slot says its own.
 *
 * The cart is the ICON itself carrying `open_cart`, badged by a `cart-count`
 * SATELLITE — not a box wrapping two nodes with the click on one of them.
 * The section wears `section-wide` (`--wb-content-max: none`): the default
 * `container-section` caps the band at 1440px, which squeezes a top bar.
 * The bar opens with the SITE NAME, a heading linked home (a shopper otherwise
 * sees no brand at all), and the icon group starts with a `search-input` that
 * navigates to /search, collapsed to an icon (`expand`) so it fits a phone too.
 * No colour is written: every node wears its element's theme preset.
 */
const SEARCH_COPY = {
  vi: { searchPlaceholder: 'Tìm kiếm sản phẩm…', searchToggleLabel: 'Tìm kiếm', searchClearLabel: 'Xoá tìm kiếm' },
  en: { searchPlaceholder: 'Search products…', searchToggleLabel: 'Search', searchClearLabel: 'Clear search' },
};

export function headerSpec(
  bound: { menuId?: string; menuItems?: unknown },
  brand: string,
  lang: 'vi' | 'en' = 'vi',
): NodeSpec {
  // A heading declares no click actions, so the home link rides on a box
  // around it — a sole go_to_url click renders as the box's own <a href="/">.
  const heading = (text: string): NodeSpec => ({
    type: 'flex-block',
    name: 'Brand',
    style: { width: 'fit-content', height: 'fit-content' },
    children: [
      {
        type: 'heading',
        specials: { text, htmlTag: 'h4' },
        config: { textGlobalStyle: 'heading-5' },
        style: { fontSize: 'var(--wb-ts-heading-5-size)', width: 'fit-content' },
      },
    ],
  });
  return {
    type: 'flex-section',
    specials: { stylePreset: 'section-wide' },
    children: [
      {
        type: 'flex-block',
        // A header bar never stacks: on a phone only the ☰ is left in it.
        style: { ...ROW, justifyContent: 'space-between', gap: '24px', padding: '12px 24px' },
        responsive: { mobile: { style: ROW } },
        children: [
          ...(brand ? [heading(brand)] : []),
          menuSpec(
            bound,
            { expandType: 'hover', submenuStyle: 'dropdown' },
            { style: { width: 'fit-content' }, responsive: { mobile: { config: { hidden: true } } } },
          ),
          {
            type: 'flex-block',
            style: { ...ROW, width: 'fit-content', gap: '16px' },
            responsive: { mobile: { style: ROW } },
            children: [
              {
                type: 'search-input',
                name: 'Search',
                specials: { searchBehavior: 'navigate', searchDisplay: 'expand', ...SEARCH_COPY[lang] },
                style: { width: 'fit-content' },
              },
              { type: 'icon', name: 'Account', specials: { name: 'UserLine' } },
              { type: 'icon', name: 'Cart', specials: { name: 'ShoppingCartLine' }, children: [{ type: 'cart-count' }] },
              {
                type: 'hamburger-menu',
                config: { hidden: true },
                responsive: { laptop: { config: { hidden: true } }, tablet: { config: { hidden: true } } },
                children: [
                  {
                    type: 'menu-drawer',
                    children: [
                      {
                        type: 'flex-block',
                        style: { ...ROW, justifyContent: 'space-between', gap: '16px', minHeight: '56px' },
                        responsive: { mobile: { style: ROW } },
                        children: [
                          ...(brand ? [heading(brand)] : []),
                          { type: 'icon', name: 'Close menu', specials: { name: 'CloseLine' }, config: { iconSize: 20 } },
                        ],
                      },
                      menuSpec(
                        bound,
                        { expandType: 'click', submenuStyle: 'collapse' },
                        { style: { flexDirection: 'column', alignItems: 'stretch', gap: '8px' } },
                      ),
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

/** The footer: one titled column per menu, each a VERTICAL menu bound to its site menu. */
export function footerSpec(
  columns: Array<{ title: string; bound: { menuId?: string; menuItems?: unknown } }>,
): NodeSpec {
  return {
    type: 'flex-section',
    specials: { stylePreset: 'section-wide' },
    children: [
      {
        type: 'flex-block',
        style: { flexDirection: 'row', flexWrap: 'wrap', gap: '48px', padding: '48px 24px' },
        children: columns.map((c) => ({
          type: 'flex-block',
          style: { flexDirection: 'column', width: 'fit-content', gap: '12px' },
          children: [
            {
              type: 'heading',
              specials: { text: c.title, htmlTag: 'h4' },
              config: { textGlobalStyle: 'heading-6' },
              style: { fontSize: 'var(--wb-ts-heading-6-size)' },
            },
            menuSpec(
              c.bound,
              { expandType: 'click', submenuStyle: 'collapse' },
              { style: { flexDirection: 'column', alignItems: 'flex-start', gap: '8px' } },
            ),
          ],
        })),
      },
    ],
  };
}

/** The clicks the header's named controls carry, written through `setEvent` so each sole navigation gets its `<a href>`. */
const CHROME_EVENTS: Record<string, { action: string; payload?: Record<string, unknown> }> = {
  Brand: { action: 'go_to_url', payload: { url: '/' } },
  Account: { action: 'go_to_url', payload: { url: '/account' } },
  Cart: { action: 'open_cart' },
  'Close menu': { action: 'close_menu' },
};

/** A global section's document: page-shaped, rooted at the SECTION. */
export function chromeDocument(spec: NodeSpec): {
  schema_version: number;
  root_node_id: string;
  nodes: Record<string, unknown>;
} {
  const scratch = PageDoc.from({ schema_version: 2, root_node_id: '', nodes: {} });
  const { patches, ids } = addSubtree(scratch, scratch.doc.root_node_id, spec);
  scratch.apply(patches);
  for (const id of ids) {
    const ev = CHROME_EVENTS[String(scratch.doc.nodes[id]?.data.name ?? '')];
    if (ev) scratch.apply(setEvent(scratch, id, 'click', ev.action, ev.payload));
  }
  return sectionDocument(scratch.doc, ids[0]);
}

/**
 * One section as a standalone document — the `{schema_version, root_node_id, nodes}`
 * shape a global master and a section template both store, rooted at the section.
 * `subtreeIds` is satellite-aware, so a menu's or a list's skin travels with it.
 */
export function sectionDocument(
  doc: DocLike,
  rootId: string,
): { schema_version: number; root_node_id: string; nodes: Record<string, unknown> } {
  const nodes: Record<string, unknown> = {};
  for (const id of subtreeIds(doc, rootId)) nodes[id] = structuredClone(doc.nodes[id]);
  (nodes[rootId] as { data: { parent: unknown } }).data.parent = null;
  return { schema_version: 2, root_node_id: rootId, nodes };
}

/** The spec as a caller reads it: types, nested. */
export function specTree(s: NodeSpec): unknown {
  const label = s.name ? `${s.type} (${s.name})` : s.type;
  return s.children?.length ? { [label]: s.children.map(specTree) } : label;
}

/**
 * `sb_store action:"chrome"`: the site menus, then the shared header or footer
 * built on them, then every page given a reference to it.
 */
export async function buildChrome(
  ctx: ToolContext,
  session: PageSession,
  siteId: string,
  kind: 'header' | 'footer',
  opts: { dryRun: boolean; language: 'vi' | 'en'; brand?: string },
): Promise<unknown> {
  if (await hasGlobal(ctx, siteId, kind)) {
    return { skipped: `this site already shares a ${kind} — a second one is two of them, not a menu` };
  }
  const site = encodeURIComponent(siteId);
  const get = async <T>(path: string): Promise<T> =>
    (await request({ base: ctx.base, method: 'GET', path, token: siteToken(ctx), fetchImpl: ctx.fetchImpl })) as T;
  const pages = await sitePages(ctx, siteId);
  const cats = await stockedCategories(ctx, siteId);
  const wanted =
    kind === 'header'
      ? [{ name: DEFAULT_MENU_NAME, title: '', items: headerMenuItems(pages, cats) }]
      : footerMenus(pages, cats, opts.language);
  // Counted across the whole band: a footer's two columns of one link each still
  // go to two places.
  if (wanted.reduce((n, m) => n + m.items.length, 0) < 2) {
    return { skipped: 'fewer than two pages or stocked categories to link — a menu to one place is a link to itself' };
  }
  const existing = (await get<{ menus?: Menu[] }>(`/api/sites/${site}/menus`)).menus ?? [];
  const plans: MenuPlan[] = [];
  for (const m of wanted) plans.push(await ensureMenu(ctx, siteId, existing, m.name, m.items, opts.dryRun));

  const bound = await Promise.all(
    plans.map(async (p) =>
      p.id && !opts.dryRun ? { menuId: p.id, menuItems: (await menuSnapshot(ctx, siteId, p.id)).snapshot } : {},
    ),
  );
  // The brand line is the caller's `brand`, else the site record's name. An API
  // key cannot read the record (`GET /api/sites/{id}` answers api_key_scope), so
  // a key-only install must pass it — a header with no name says so in `brand_missing`.
  const brand =
    kind === 'header'
      ? (opts.brand?.trim() ||
        String((await get<{ site?: { name?: unknown } }>(`/api/sites/${site}`).catch(() => undefined))?.site?.name ?? '').trim())
      : '';
  const brandMissing =
    kind === 'header' && !brand
      ? 'The site name could not be read (an API key cannot read the site record), so the header carries no brand. Re-run with name:"<site name>".'
      : undefined;
  const spec =
    kind === 'header'
      ? headerSpec(bound[0], brand, opts.language)
      : footerSpec(wanted.map((m, i) => ({ title: m.title, bound: bound[i] })));
  // Every page wears it, templates included: a product page is still this site.
  const onto = pages;
  // The header's cart icon carries `open_cart`, which opens the site's ONE cart
  // overlay — a site with none gets one, or the icon opens nothing.
  const cartFor = async (dryRun: boolean) =>
    kind === 'header' ? { cart: await ensureCartDrawer(ctx, session, siteId, dryRun) } : {};
  // The drawer's whole seed document is sb_store action:"cart"'s preview;
  // here it is one line beside the header tree.
  const cartPreview = async () => {
    const got = (await cartFor(true)) as { cart?: { dry_run?: boolean; plan?: Array<{ body?: { document?: { nodes?: object } } }> } };
    if (!got.cart?.dry_run) return got;
    const nodes = Object.keys(got.cart.plan?.[0]?.body?.document?.nodes ?? {}).length;
    return { cart: { dry_run: true, would: 'create', kind: 'cart', nodes } };
  };
  if (opts.dryRun) {
    return {
      dry_run: true,
      would_create: kind,
      menus: redact(plans),
      tree: specTree(spec),
      ...(await cartPreview()),
      onto: onto.map((p) => p.slug || '/'),
      ...(brandMissing ? { brand_missing: brandMissing } : {}),
      note:
        'Nothing was sent. The menus are site records every menu node binds by id, so the ' +
        'header and its mobile drawer are edited once; the header is ONE shared master every ' +
        'page references. Re-call with dry_run:false.',
    };
  }
  const out = await shareChrome(ctx, session, siteId, kind, chromeDocument(spec), onto);
  const cart = await cartFor(false);
  return {
    ...out,
    ...cart,
    ...(brandMissing ? { brand_missing: brandMissing } : {}),
    menus: plans.map((p) => ({
      name: p.name,
      id: p.id,
      ...(p.created ? { created: true } : p.filled ? { filled: true } : { reused: true }),
    })),
    next:
      'Publish the pages: a global section reaches a visitor through each page it is ' +
      'composed onto, so a saved page keeps the old chrome until it is published again.',
  };
}

export { siteFor };

/**
 * ATTACHING A SHARED SECTION TO A PAGE, which nothing here could do.
 *
 * `shareChrome` above CREATES a master and puts it on every page — the right
 * answer for a site that has none, and the wrong one for the ordinary case: a
 * site whose header already exists and whose newest page does not carry it. On
 * the storefront this was written against, seven of twenty-four pages carried
 * neither the header nor the footer while both masters existed, and the only
 * way to fix one was to hand-write the reference node.
 *
 * Hand-writing it is exactly the write this repo has already paid for twice.
 * A page REFERENCES a master with `specials.globalRef` + `globalKind`; the
 * server COMPOSES the master onto the page on read and stamps the result
 * `specials.globalId`. Authoring the composed stamp instead makes the next save
 * DECOMPOSE that node over the master and empty it for every page carrying it —
 * four pages went blank before `sb_add` and `sb_set` learned to refuse it.
 *
 * So the reference is written here, once, by the code that knows which stamp is
 * which — and the caller never sees a stamp at all.
 */
export interface GlobalSection {
  id: string;
  name: string;
  kind: string;
  rev?: number;
  usageCount?: number;
}

export async function listGlobals(ctx: ToolContext, siteId: string): Promise<GlobalSection[]> {
  const got = (await request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/global-sections`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })) as { globalSections?: Array<Record<string, unknown>> };
  return (got.globalSections ?? []).map((g) => ({
    id: String(g.id ?? ''),
    name: String(g.name ?? ''),
    kind: String(g.kind ?? ''),
    ...(typeof g.rev === 'number' ? { rev: g.rev } : {}),
    ...(typeof g.usageCount === 'number' ? { usageCount: g.usageCount } : {}),
  }));
}

/**
 * Which pages reference this master, according to the PLATFORM rather than
 * according to a walk of every page done here.
 *
 * `GET .../global-sections/{id}/pages` is the site's own answer, so an attach
 * can be checked against the same list the editor's own usage count comes from
 * — which is what "consistent" has to mean. Reading 24 page documents to
 * recompute it would be 24 round trips and a second opinion nobody asked for.
 */
export async function pagesReferencing(
  ctx: ToolContext,
  siteId: string,
  globalId: string,
): Promise<Array<{ pageId: string; name: string }>> {
  const got = (await request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/global-sections/${encodeURIComponent(globalId)}/pages`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })) as { pages?: Array<Record<string, unknown>> };
  return (got.pages ?? []).map((p) => ({
    pageId: String(p.pageId ?? p.id ?? ''),
    name: String(p.name ?? ''),
  }));
}

/**
 * Every master this OPEN document already carries, by ROOT child.
 *
 * BOTH STAMPS ARE READ, and that is the whole reason this is a function. A
 * page read back from the server carries the COMPOSED stamp (`globalId`); a
 * reference this session wrote a moment ago and has not saved yet carries
 * `globalRef`. A check that knew only one of them would let a caller attach the
 * same master twice — which `validateForSave` then refuses with a message about
 * duplicate stamps, blaming a write that looked perfectly reasonable.
 */
export function attachedGlobals(doc: DocLike): Array<{ nodeId: string; globalId: string }> {
  const out: Array<{ nodeId: string; globalId: string }> = [];
  for (const nodeId of childrenOf(doc, doc.root_node_id)) {
    const s = doc.nodes[nodeId]?.specials ?? {};
    const id = s[SPEC_GLOBAL_ID] ?? s[SPEC_GLOBAL_REF];
    if (typeof id === 'string' && id) out.push({ nodeId, globalId: id });
  }
  return out;
}

/**
 * Where a reference of this kind must sit among ROOT's children.
 *
 * TRAP 3, and it is a refusal rather than a cosmetic preference: ROOT's
 * children must read `[header*][middle*][footer*]` and the platform refuses
 * EVERY save otherwise. Compose turns the reference into a real band, so the
 * index a reference takes is the index the band will have — a header appended
 * at the end is a `band_order` refusal on the next save, reported against a
 * caller who never knowingly touched a band.
 */
export function positionFor(doc: DocLike, kind: string): number {
  if (kind === 'header') return 0;
  if (kind === 'footer') return childrenOf(doc, doc.root_node_id).length;
  return middleEnd(doc);
}

export interface AttachOutcome {
  dry_run?: true;
  attached?: { globalId: string; kind: string; nodeId?: string; at: number };
  detached?: { globalId: string; nodeId: string };
  skipped?: string;
  /** The platform's own list, read AFTER the write, so it is the site's answer. */
  pages_referencing?: number;
  available?: Array<{ id: string; name: string; kind: string }>;
  next?: string;
}

/**
 * Give the OPEN page a reference to a global section that already exists.
 *
 * `globalRef`, never `globalId`. The caller names a master; which stamp goes in
 * the document is not theirs to get wrong.
 */
export async function attachGlobal(
  ctx: ToolContext,
  session: PageSession,
  siteId: string,
  globalId: string | undefined,
  opts: { dryRun: boolean },
): Promise<AttachOutcome> {
  const masters = await listGlobals(ctx, siteId);
  if (!globalId) {
    throw new Error(
      'sbuilder: action:"global_attach" needs global_id — which shared section to put on this ' +
        `page. This site has: ${
          masters.length
            ? masters.map((m) => `${m.id} (${m.kind}, "${m.name}")`).join('; ')
            : 'none, so build one with action:"chrome" first'
        }.`,
    );
  }
  const master = masters.find((m) => m.id === globalId);
  if (!master) {
    throw new Error(
      `sbuilder: this site has no global section "${globalId}". It has: ${
        masters.map((m) => `${m.id} (${m.kind})`).join('; ') || 'none'
      }.`,
    );
  }
  const doc = session.current();
  const already = attachedGlobals(doc.doc).find((g) => g.globalId === globalId);
  if (already) {
    return {
      skipped: `this page already references ${globalId} at node ${already.nodeId}`,
      pages_referencing: (await pagesReferencing(ctx, siteId, globalId)).length,
    };
  }
  const at = positionFor(doc.doc, master.kind);
  if (opts.dryRun) {
    return {
      dry_run: true,
      attached: { globalId, kind: master.kind, at },
      next:
        `Nothing was sent. A ${master.kind} goes in at index ${at} because ROOT's children must ` +
        'read header, middle, footer and the platform refuses every save otherwise. Re-call ' +
        'with dry_run:false.',
    };
  }
  const { patches, ids } = addSubtree(
    doc,
    doc.doc.root_node_id,
    { type: 'flex-section', specials: { globalRef: globalId, globalKind: master.kind } },
    at,
  );
  await session.applyAndSave(patches);
  // RE-READ AND STORE IT BACK, which is TWO things and both are required.
  //
  // The re-read is because what this session now holds is the REFERENCE and
  // what the page actually has is the COMPOSED section — every later call must
  // see the composed tree or it is reasoning about a node the server has
  // already replaced. The same reason `attachOverlay` re-reads.
  //
  // The second SAVE is because the platform records a page's global edges from
  // the COMPOSED stamp alone, so the reference this call just planted is
  // invisible to `page_global_refs` until it has been through one compose /
  // decompose round trip. See `PageSession.recompose` for the measurement.
  await session.recompose();
  return {
    attached: { globalId, kind: master.kind, nodeId: ids[0], at },
    pages_referencing: (await pagesReferencing(ctx, siteId, globalId)).length,
    next:
      'Publish the page: a global section reaches a visitor through each page it is composed ' +
      'onto, so the saved page keeps the old chrome until it is published again.',
  };
}

/**
 * Take a shared section off the OPEN page, leaving the master alone.
 *
 * REMOVING THE COMPOSED NODES DOES NOT TOUCH THE MASTER, and that is worth
 * stating because it looks like it should. The master is its own record
 * (`/global-sections/{id}`); what sits in this page document is a composition
 * the server performed on read and undoes on write. A page with no stamped
 * ROOT child simply produces no reference when `Decompose` runs — which is
 * exactly what "this page does not carry the header" means.
 */
export async function detachGlobal(
  ctx: ToolContext,
  session: PageSession,
  siteId: string,
  globalId: string | undefined,
  opts: { dryRun: boolean },
): Promise<AttachOutcome> {
  const doc = session.current();
  const attached = attachedGlobals(doc.doc);
  if (attached.length === 0) {
    return { skipped: 'this page references no global section' };
  }
  const hit = globalId
    ? attached.find((g) => g.globalId === globalId)
    : attached.length === 1
      ? attached[0]
      : undefined;
  if (!hit) {
    throw new Error(
      globalId
        ? `sbuilder: this page does not reference "${globalId}". It references: ${attached
            .map((g) => g.globalId)
            .join(', ')}.`
        : `sbuilder: action:"global_detach" needs global_id — this page references ${attached
            .map((g) => g.globalId)
            .join(' and ')}, so which one is not obvious.`,
    );
  }
  if (opts.dryRun) {
    return {
      dry_run: true,
      detached: { globalId: hit.globalId, nodeId: hit.nodeId },
      next:
        'Nothing was sent. The master itself is untouched by this — only this page stops ' +
        'carrying it. Re-call with dry_run:false.',
    };
  }
  await session.applyAndSave(removeNode(doc, hit.nodeId));
  // The same round trip as attach, for the mirror-image reason: the edge this
  // page no longer has must stop being counted, and `SetPageRefs` only runs
  // off a decompose.
  await session.recompose();
  return {
    detached: { globalId: hit.globalId, nodeId: hit.nodeId },
    pages_referencing: (await pagesReferencing(ctx, siteId, hit.globalId)).length,
    next: 'Publish the page, or the live copy keeps the section this draft no longer has.',
  };
}

/**
 * May this ROOT child be lifted out of the page into a stored document?
 *
 * Only an ORDINARY page section. A stamp copied into a stored document is the
 * blank-page shape: a `globalId`/`globalRef` inside a master or a template
 * decomposes over that master on the next save, an `overlayId` makes the cart
 * drawer a band member (`promote.ts canPromoteToGlobal`), and an app block's
 * interior is stored nowhere. So any stamp anywhere in the subtree refuses.
 */
function liftable(doc: DocLike, nodeId: string | undefined, action: string, block = false): string {
  if (!nodeId) throw new Error(`sbuilder: action:"${action}" needs node_id — a section on the open page.`);
  // A BLOCK (saved component) is any node below ROOT; a section must be a page section.
  if (block ? !doc.nodes[nodeId] || nodeId === doc.root_node_id : !pageChildren(doc).includes(nodeId)) {
    throw new Error(
      `sbuilder: action:"${action}" takes a page SECTION — a direct child of ROOT that is not an ` +
        `overlay. "${nodeId}" is not one; sb_outline shows the page's sections.`,
    );
  }
  const STAMPS = [SPEC_GLOBAL_ID, SPEC_GLOBAL_REF, SPEC_OVERLAY_ID, SPEC_APP_BLOCK_ID, SPEC_APP_BLOCK_REF];
  for (const id of subtreeIds(doc, nodeId)) {
    const s = doc.nodes[id]?.specials ?? {};
    const hit = STAMPS.find((k) => s[k] !== undefined);
    if (hit) {
      throw new Error(
        `sbuilder: "${nodeId}" ${id === nodeId ? 'is' : `contains ${id}, which is`} already a ` +
          `shared or composed node (specials.${hit}); copying that stamp into a stored document ` +
          'empties the original on the next save. Lift an ordinary section instead.',
      );
    }
  }
  return nodeId;
}

export interface PromoteOutcome extends AttachOutcome {
  created?: { globalId: string; kind: string; name: string };
}

/**
 * Turn a section on the OPEN page into a global section — the editor's "Set as
 * Global" (`features/globalsections/promote.ts`).
 *
 * The page keeps the section by REFERENCE, not by stamp: the section is removed
 * and a `globalRef` node takes its place in ONE patch batch, so no save ever
 * holds the page without it. A header goes first and a footer last (trap 3);
 * `custom` keeps the section's own position. Then the same recompose round trip
 * attach needs, so the platform counts this page as carrying it.
 */
export async function promoteGlobal(
  ctx: ToolContext,
  session: PageSession,
  siteId: string,
  nodeId: string | undefined,
  kind: 'header' | 'footer' | 'custom',
  name: string | undefined,
  opts: { dryRun: boolean },
): Promise<PromoteOutcome> {
  const doc = session.current();
  const id = liftable(doc.doc, nodeId, 'global_promote');
  if (kind !== 'custom') {
    const same = (await listGlobals(ctx, siteId)).filter((g) => g.kind === kind);
    if (same.length) {
      throw new Error(
        `sbuilder: this site already has a global ${kind} (${same.map((g) => g.id).join(', ')}). ` +
          `Put it on this page with action:"global_attach", or promote with global_kind:"custom".`,
      );
    }
  }
  const label = name?.trim() || (kind === 'custom' ? `Section ${id}` : kind === 'header' ? 'Header' : 'Footer');
  const document = sectionDocument(doc.doc, id);
  // Remove first, then place the reference on a scratch copy of the result —
  // patches address child lists by index, so the add must see the list the
  // removal leaves. Built from the session's CURRENT doc each time: a live peer
  // may move ROOT's children while the master is being created.
  const swap = (gid: string) => {
    const cur = session.current();
    const remove = removeNode(cur, id);
    const scratch = PageDoc.from(structuredClone(cur.doc));
    scratch.apply(remove);
    const at =
      kind === 'custom' ? childrenOf(cur.doc, cur.doc.root_node_id).indexOf(id) : positionFor(scratch.doc, kind);
    const add = addSubtree(
      scratch,
      scratch.doc.root_node_id,
      { type: 'flex-section', specials: { globalRef: gid, globalKind: kind } },
      at,
    );
    return { patches: [...remove, ...add.patches], refId: add.ids[0], at };
  };
  // CHECK THE SAVE BEFORE THE MASTER EXISTS. A refused save after the POST
  // leaves a master no page uses — and for a header or footer, the site's one
  // slot of that kind taken by it.
  const plan = swap('gs_pending');
  const { refusal } = saveRefusal(doc, plan.patches);
  if (refusal) throw new Error(`sbuilder: ${refusal}`);
  if (opts.dryRun) {
    return {
      dry_run: true,
      created: { globalId: '(minted on create)', kind, name: label },
      attached: { globalId: '(new)', kind, at: plan.at },
      next:
        `Nothing was sent. ${Object.keys(document.nodes).length} node(s) would become the master, ` +
        `and node ${id} would be replaced by a reference to it at ROOT index ${plan.at}` +
        (kind === 'custom' ? '' : ` (a ${kind} must sit ${kind === 'header' ? 'first' : 'last'} or every save is refused)`) +
        '. Re-call with dry_run:false.',
    };
  }
  const gsPath = `/api/sites/${encodeURIComponent(siteId)}/global-sections`;
  const made = (await request({
    base: ctx.base,
    method: 'POST',
    path: gsPath,
    token: siteToken(ctx),
    body: { name: label, kind, document },
    fetchImpl: ctx.fetchImpl,
  })) as { globalSection?: { id?: unknown } };
  const gid = made.globalSection?.id;
  if (typeof gid !== 'string' || !gid) throw new Error('sbuilder: the platform created no global section.');
  const { patches, refId: refNode, at } = swap(gid);
  try {
    await session.applyAndSave(patches);
  } catch (e) {
    // Take the unused master back, so a retry is not refused as a second header.
    let rolled = 'deleted again';
    try {
      await request({ base: ctx.base, method: 'DELETE', path: `${gsPath}/${encodeURIComponent(gid)}`, token: siteToken(ctx), fetchImpl: ctx.fetchImpl });
    } catch {
      rolled = `left behind as ${gid} — delete it or attach it with action:"global_attach"`;
    }
    throw new Error(`${(e as Error).message} (the new master was ${rolled})`);
  }
  await session.recompose();
  return {
    created: { globalId: gid, kind, name: label },
    attached: { globalId: gid, kind, nodeId: refNode, at },
    pages_referencing: (await pagesReferencing(ctx, siteId, gid)).length,
    next:
      'Publish this page. Other pages get it with action:"global_attach" global_id:"' +
      `${gid}" — an edit inside it now lands on every page carrying it.`,
  };
}

type Cat = { id?: string; slug: string; name?: string };

/** The section-template category catalogue (enabled, named for `language`). */
async function sectionCategories(ctx: ToolContext, base: string, language: string): Promise<Cat[]> {
  const got = (await request({
    base: ctx.base,
    method: 'GET',
    path: `${base}/categories?locale=${encodeURIComponent(language)}`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })) as { categories?: Cat[] };
  return got.categories ?? [];
}

/**
 * Resolve what the agent wrote — an id OR a slug — to catalogue entries. An
 * unknown one is refused with the whole list, never dropped: a template filed
 * under nothing is one an operator has to file by hand, the chore this exists
 * to remove.
 */
function pickCategories(cats: Cat[], wanted: string[], what: string): Cat[] {
  return wanted.map((w) => {
    const hit = cats.find((c) => c.id === w || c.slug === w);
    if (!hit) {
      const list = cats.map((c) => `${c.slug} (${c.name ?? c.slug})`).join(', ') || 'none — the catalogue is empty';
      throw new Error(`sbuilder: no ${what} category "${w}". Choose from: ${list}.`);
    }
    return hit;
  });
}

const catalogue = (cats: Cat[]) => cats.map((c) => ({ slug: c.slug, name: c.name ?? c.slug }));

/**
 * Save a section on the OPEN page as a reusable section template — the editor's
 * "Save as template". The page is untouched; `sb_template_use` places a copy.
 *
 * `description` and `categories` (slugs or ids from the dry run's catalogue)
 * travel with it, so on a site of the PLATFORM organization the operator's only
 * act in admin → Section templates is turning Listed on.
 *
 * With `templateId` it REWRITES that template's content instead — the editor's
 * template edit mode. The agent's way in is the full toolset: place the template
 * on a page with sb_template_use, edit it there, save it back over the template.
 * The PUT is fenced on the template's `rev`, read from the list (there is no
 * single-template GET), so an edit somebody else saved in between is refused.
 * Name/description/categories given alongside are PATCHed after it.
 */
export async function saveTemplate(
  ctx: ToolContext,
  session: PageSession,
  siteId: string,
  nodeId: string | undefined,
  name: string | undefined,
  opts: { dryRun: boolean; templateId?: string; kind?: 'section' | 'block'; description?: string; categories?: string[]; language?: string },
): Promise<Record<string, unknown>> {
  const doc = session.current();
  const id = liftable(doc.doc, nodeId, 'template_save', opts.kind === 'block');
  const base = `/api/sites/${encodeURIComponent(siteId)}/section-templates`;
  // Read only when it is used: a plain save must not start failing because the
  // catalogue read does.
  const cats = opts.dryRun || opts.categories?.length ? await sectionCategories(ctx, base, opts.language ?? 'vi') : [];
  const chosen = opts.categories?.length
    ? [...new Map(pickCategories(cats, opts.categories, 'section-template').map((c) => [c.slug, c])).values()]
    : undefined;
  const categoryIds = chosen?.map((c) => c.id).filter((x): x is string => !!x);
  const description = opts.description?.trim();
  const document = sectionDocument(doc.doc, id);
  const nodes = Object.keys(document.nodes).length;
  // The dry run is where the agent CHOOSES: it gets the catalogue and the brief.
  const choose = {
    categories_available: catalogue(cats),
    ...(chosen ? { categories: chosen.map((c) => c.slug) } : {}),
    ...(chosen && description ? {} : {
      write:
        'Before saving, name it for what the section IS ("Hero ảnh lớn + 2 nút", not "Section 3"), write a ' +
        'one-sentence description of what it is for, and pick 1–2 categories from categories_available that fit.',
    }),
  };
  if (opts.templateId) {
    // The list with no ?kind answers SECTIONS only, so a saved component (kind=block) is
    // looked up in its own list — or overwriting one says it does not exist.
    const rows = async (q: string) =>
      ((await request({ base: ctx.base, method: 'GET', path: base + q, token: siteToken(ctx), fetchImpl: ctx.fetchImpl })) as {
        sectionTemplates?: Array<{ id?: string; name?: string; rev?: number; source?: string }>;
      }).sectionTemplates ?? [];
    const t =
      (await rows('')).find((x) => x.id === opts.templateId) ?? (await rows('?kind=block')).find((x) => x.id === opts.templateId);
    if (!t) throw new Error(`sbuilder: this site has no section template "${opts.templateId}" — sb_templates lists them.`);
    if (t.source && t.source !== 'site') {
      throw new Error(`sbuilder: template "${opts.templateId}" is a ${t.source} template, not this site's own — save a new one instead.`);
    }
    const patch = {
      ...(name?.trim() ? { name: name.trim() } : {}),
      ...(description ? { description } : {}),
      ...(categoryIds ? { categoryIds } : {}),
    };
    if (opts.dryRun) {
      return { dry_run: true, nodes, ...(Object.keys(patch).length ? { would_patch: patch } : {}), ...choose, next: `Nothing was sent. Re-call with dry_run:false to replace "${t.name ?? opts.templateId}"'s content.` };
    }
    await request({ base: ctx.base, method: 'PUT', path: `${base}/${encodeURIComponent(opts.templateId)}/document`, token: siteToken(ctx), body: { document, rev: t.rev ?? 0 }, fetchImpl: ctx.fetchImpl });
    // The content is saved now; a metadata failure must say so, or the agent
    // retries the whole rewrite against a rev that has already moved.
    let metaError: string | undefined;
    if (Object.keys(patch).length) {
      try {
        await request({ base: ctx.base, method: 'PATCH', path: `${base}/${encodeURIComponent(opts.templateId)}`, token: siteToken(ctx), body: patch, fetchImpl: ctx.fetchImpl });
      } catch (e) {
        metaError = (e as Error).message;
      }
    }
    return {
      template: { id: opts.templateId, name: metaError ? (t.name ?? '') : (patch.name ?? t.name ?? '') },
      nodes,
      ...(metaError
        ? { warning: `the CONTENT was saved, but name/description/categories were not: ${metaError}. Re-run with only those fields and no node change.` }
        : chosen ? { categories: chosen.map((c) => c.slug) } : {}),
      next:
        'Pages that placed this template earlier keep their own copy; only new placements get this content. ' +
        'A template shared with the organization goes back to review after a content change.',
    };
  }
  if (!name?.trim()) throw new Error('sbuilder: action:"template_save" needs name — the template\'s name in the library.');
  if (opts.dryRun) {
    return { dry_run: true, nodes, would_save: { name: name.trim(), ...(description ? { description } : {}) }, ...choose, next: 'Nothing was sent. Re-call with dry_run:false to save it.' };
  }
  const made = (await request({
    base: ctx.base,
    method: 'POST',
    path: base,
    token: siteToken(ctx),
    body: {
      name: name.trim(),
      ...(description ? { description } : {}),
      document,
      ...(categoryIds ? { categoryIds } : {}),
      ...(opts.kind === 'block' ? { kind: 'block' } : {}),
    },
    fetchImpl: ctx.fetchImpl,
  })) as { sectionTemplate?: { id?: unknown; categoryIds?: string[] } };
  const tid = made.sectionTemplate?.id;
  if (typeof tid !== 'string' || !tid) throw new Error('sbuilder: the platform created no section template.');
  // The create answers what IS filed (a filing failure does not fail it), so a
  // shortfall is read off the answer rather than assumed from the request.
  const filed = made.sectionTemplate?.categoryIds ?? [];
  const missed = categoryIds && filed.length < categoryIds.length;
  return {
    template: { id: tid, name: name.trim() },
    nodes,
    ...(chosen ? { categories: chosen.filter((c) => c.id && filed.includes(c.id)).map((c) => c.slug) } : {}),
    ...(missed ? { warning: 'the template was saved but its categories were NOT filed — re-run with template_id and categories to file them.' } : {}),
    next:
      'Place a copy with sb_template_use; sb_templates lists it. On a site of the platform organization it now ' +
      'waits in admin → Section templates, where an operator turns Listed on.',
  };
}

/**
 * Offer the WHOLE SITE as its organization's starting template — every page it
 * has comes along when someone starts from it. With `orgId` the site is first
 * attached to that organization (owner only). `categories` are platform gallery
 * slugs (the dry run lists them), filed with the mark, so an operator's only act
 * in admin → Templates is the listing switch. The server refuses categories for
 * a site outside the platform organization rather than filing them into nothing.
 */
export async function markSiteTemplate(
  ctx: ToolContext,
  siteId: string,
  name: string | undefined,
  opts: { dryRun: boolean; description?: string; categories?: string[]; orgId?: string; language?: string },
): Promise<Record<string, unknown>> {
  const sitePath = `/api/sites/${encodeURIComponent(siteId)}`;
  const get = async <T>(path: string) => (await request({ base: ctx.base, method: 'GET', path, token: siteToken(ctx), fetchImpl: ctx.fetchImpl })) as T;
  const { site } = await get<{
    site?: { name?: string; orgId?: string; isTemplate?: boolean; templateName?: string; templateDescription?: string; publicUrl?: string };
  }>(sitePath);
  const description = opts.description?.trim();
  const orgId = site?.orgId || undefined;
  if (opts.orgId && orgId && orgId !== opts.orgId) {
    throw new Error(`sbuilder: this site already belongs to organization ${orgId}; detach it in the dashboard before offering it to ${opts.orgId}.`);
  }
  const attach = opts.orgId && !orgId ? opts.orgId : undefined;
  if (!orgId && !attach) {
    throw new Error('sbuilder: this site belongs to no organization, and a template is an organization\'s — pass org_id (the platform organization\'s, for the public gallery).');
  }
  const org = (attach ?? orgId)!;
  const locale = encodeURIComponent(opts.language ?? 'vi');
  // Already in its org: ONE site-scoped read answers the catalogue, whether it
  // files, and the current filing — and it takes the site's API key, which the
  // session-only /api/templates/categories refuses (an agent of the platform org
  // connected by key could not mark at all). Attaching needs a session anyway (a
  // key cannot move a site between orgs), so only that path reads the global list.
  let cats: Cat[] = [];
  let fileable = false;
  let filed: string[] = [];
  const global = async () => {
    const listed = await get<{ categories?: Cat[]; fileable?: boolean }>(
      `/api/templates/categories?locale=${locale}&orgId=${encodeURIComponent(org)}`,
    );
    cats = listed.categories ?? [];
    fileable = !!listed.fileable;
  };
  if (attach) {
    await global();
  } else {
    const { template: t } = await get<{ template?: { categories?: string[]; fileable?: boolean; available?: Cat[] } }>(
      `${sitePath}/template?locale=${locale}`,
    );
    if (site?.isTemplate) filed = t?.categories ?? [];
    if (typeof t?.fileable === 'boolean') {
      cats = t.available ?? [];
      fileable = t.fileable;
    } else {
      // A platform older than web_builder v1.0.275 does not say: ask the global
      // list rather than call a platform author "not the platform organization".
      await global();
    }
  }
  // Only the platform org's templates reach the gallery; refusing HERE keeps a
  // mark from landing with a filing the server would then reject.
  if (opts.categories?.length && !fileable) {
    throw new Error(`sbuilder: organization ${org} is not the platform organization, so its templates have no gallery categories — drop categories (its members see the template on their own shelf).`);
  }
  const chosen = opts.categories?.length
    ? [...new Map(pickCategories(cats, opts.categories, 'template').map((c) => [c.slug, c])).values()]
    : undefined;
  const pages = await get<{ pages?: Array<{ name?: string; slug?: string }> }>(`${sitePath}/pages`).catch(() => ({ pages: undefined }));
  const state = {
    site: site?.name,
    organization: attach ?? orgId,
    pages: pages.pages?.map((p) => p.name ?? p.slug),
    ...(site?.isTemplate
      ? { already_template: { name: site.templateName, description: site.templateDescription, ...(filed.length ? { categories: filed } : {}) } }
      : {}),
  };
  if (!opts.dryRun && !name?.trim()) {
    throw new Error('sbuilder: action:"site_template" needs name — run it as a dry run first to read the pages and the categories, then name it.');
  }
  if (opts.dryRun) {
    return {
      ...(opts.dryRun ? { dry_run: true } : {}),
      ...state,
      ...(attach ? { would_attach_to: attach } : {}),
      would_mark: { name: name?.trim(), description, categories: chosen?.map((c) => c.slug) },
      ...(fileable
        ? { categories_available: catalogue(cats) }
        : { categories_available: [], note: 'not the platform organization — no gallery categories; the template goes on its members\' shelf' }),
      write:
        'Name the template for the business it starts ("Shop thời trang nữ", not "Template 1"), write ONE sentence ' +
        'on who it is for and what it comes with (read `pages`), and pick 1–2 categories from categories_available. ' +
        'Then re-call with dry_run:false.',
    };
  }
  if (attach) {
    await request({ base: ctx.base, method: 'PUT', path: `${sitePath}/org`, token: siteToken(ctx), body: { orgId: attach }, fetchImpl: ctx.fetchImpl });
  }
  try {
    await request({
      base: ctx.base,
      method: 'POST',
      path: `${sitePath}/template`,
      token: siteToken(ctx),
      body: { name: name!.trim(), ...(description ? { description } : {}), ...(chosen ? { categories: chosen.map((c) => c.slug) } : {}) },
      fetchImpl: ctx.fetchImpl,
    });
  } catch (e) {
    // Say what already happened: the attach (if any) stands, and a refused
    // filing means the mark itself landed.
    const msg = (e as Error).message;
    const done = [attach ? `the site WAS attached to ${attach}` : '', /categories_not_filed|marked as a template/.test(msg) ? 'it IS marked as a template' : '']
      .filter(Boolean)
      .join('; ');
    throw new Error(done ? `${msg} (${done} — re-run site_template to retry the rest)` : msg);
  }
  // THE CARD'S PICTURE. A screenshot is otherwise taken only when a person sits
  // on the dashboard, so an agent-built template reached the gallery blank.
  // Best effort: the mark already stands, so a failure is a note, not an error.
  let picture: string;
  try {
    if (!site?.publicUrl) throw new Error('the site has no public address yet');
    // Private addresses are allowed only when the PLATFORM itself is local (dev,
    // where every storefront is *.localhost) — never steered there by a domain.
    const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(new URL(ctx.base).hostname) || new URL(ctx.base).hostname.endsWith('.localhost');
    const jpeg = await snapshot(new URL(site.publicUrl, ctx.base).toString(), { allowPrivate: local });
    await request({
      base: ctx.base,
      method: 'PUT',
      path: `${sitePath}/preview`,
      token: siteToken(ctx),
      body: new Blob([jpeg], { type: 'image/jpeg' }),
      fetchImpl: ctx.fetchImpl,
    });
    picture = 'captured from the published homepage';
  } catch (e) {
    picture = `not captured (${(e as Error).message}) — publish the homepage, then re-run site_template`;
  }
  return {
    picture,
    template: { site_id: siteId, name: name!.trim(), ...(description ? { description } : {}), ...(chosen ? { categories: chosen.map((c) => c.slug) } : {}) },
    ...(attach ? { attached_to: attach } : {}),
    next:
      'Publish every page first — the gallery card shows the published storefront. On the platform organization an ' +
      'operator now turns it on in admin → Templates (one switch); in any other organization it is on its members\' shelf already.',
  };
}

/** Withdraw the site from its organization's templates (gallery listing goes with it). */
export async function unmarkSiteTemplate(ctx: ToolContext, siteId: string, dryRun: boolean): Promise<Record<string, unknown>> {
  const path = `/api/sites/${encodeURIComponent(siteId)}/template`;
  if (dryRun) return { dry_run: true, would_delete: path, next: 'Sites already started from it keep their copy. Re-call with dry_run:false.' };
  await request({ base: ctx.base, method: 'DELETE', path, token: siteToken(ctx), fetchImpl: ctx.fetchImpl });
  return { withdrawn: siteId, next: 'It is off the organization\'s shelf and the gallery; site_template marks it again.' };
}

/**
 * Offer one of this site's section templates to its ORGANIZATION's shelf — the
 * review queue a reviewer approves from. (The platform org's own templates need
 * no review: an operator lists them in admin.)
 */
export async function shareTemplate(ctx: ToolContext, siteId: string, templateId: string | undefined, dryRun: boolean): Promise<Record<string, unknown>> {
  if (!templateId) throw new Error('sbuilder: action:"template_share" needs template_id — sb_templates lists them.');
  const path = `/api/sites/${encodeURIComponent(siteId)}/section-templates/${encodeURIComponent(templateId)}/share`;
  if (dryRun) return { dry_run: true, would_post: path, next: 'Re-call with dry_run:false to send it for review.' };
  const got = (await request({ base: ctx.base, method: 'POST', path, token: siteToken(ctx), fetchImpl: ctx.fetchImpl })) as {
    sectionTemplate?: { share?: string };
  };
  return { shared: templateId, share: got.sectionTemplate?.share ?? 'pending', next: 'A reviewer of the organization approves or rejects it; sb_templates shows its state.' };
}
