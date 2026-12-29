import type { Patch } from '../../core/patch.js';
import {
  isOverlay,
  subtreeIds,
  ancestors,
  appBlockRoot,
  menuRows,
  rowPanel,
  type MenuRow,
  SPEC_GLOBAL_ID,
  SPEC_GLOBAL_KIND,
  SPEC_GLOBAL_REF,
} from '../../core/tree.js';
import { ELEMENTS, ELEMENT_SEEDS, SATELLITE_RULES } from '../../catalog/elements.generated.js';
import { bindingsForConfig, createNode, mintSatellites, seedFor } from './node.js';
import { refuseSecondTemplate } from './traps.js';
import {
  STUCK_STATE,
  refuseStuckAfter,
  refuseStuckConfig,
  requireStuckHost,
  stickySeeds,
} from './sticky.js';
import {
  HOVER_STATE,
  PARENT_HOVER_STATE,
  hoverHome,
  legacyHoverPath,
  refuseHoverConfig,
  refuseReveal,
  requireHoverHost,
} from './hover.js';
import { splitBaseOnly, splitBaseOnlyKeys, swipeRowPin } from './baseonly.js';
import { genId } from './ids.js';
import { soft, type GuardOpts } from './guard.js';
import { PageDoc } from './document.js';

export type Breakpoint = 'desktop' | 'laptop' | 'tablet' | 'mobile';

export interface NodeSpec {
  type: string;
  name?: string;
  style?: Record<string, unknown>;
  config?: Record<string, unknown>;
  specials?: Record<string, unknown>;
  /** Per-breakpoint overrides, merged over the element's own — see CreateOpts. */
  responsive?: Record<string, { style?: Record<string, unknown>; config?: Record<string, unknown> }>;
  /** Interaction states — see CreateOpts. */
  states?: Record<string, { style?: Record<string, unknown>; config?: Record<string, unknown> }>;
  children?: NodeSpec[];
}

/** Append sentinel: splice clamps a too-large index, and `isSyncablePatch`
 *  deliberately allows one — an append is a legitimate thing to describe. */
const APPEND = Number.MAX_SAFE_INTEGER;

/**
 * A STEP FORM READS ONLY ITS SEGMENTS. Once a form root holds any
 * `form-segment`, the platform's schema walk (`forms/schema.go` DeriveSchema)
 * reads the segments and ignores every other child of the root — so a field
 * added beside them saves, renders nowhere in the schema, and its answers are
 * never kept. Refused (soft) with the segment to use instead.
 */
function refuseBesideSegments(doc: PageDoc, parentId: string, type: string): void {
  const root = doc.doc.nodes[doc.doc.root_node_id];
  if (parentId !== doc.doc.root_node_id || root?.data.type !== 'form' || type === 'form-segment') return;
  const segs = root.data.nodes.filter((x) => doc.doc.nodes[x]?.data.type === 'form-segment');
  if (segs.length === 0) return;
  throw new Error(
    `sbuilder: this form is split into steps (${segs.join(', ')}); the platform reads only the ` +
      `segments, so a ${type} placed on the form root is never part of the form. Add it inside a ` +
      `segment (parent_id ${segs[0]}).`,
  );
}

/**
 * THE ONE LEAF THAT HOLDS CHILDREN: a `prices` pricing-dataset over its `price`
 * and `compare_price` leaves. The meta says isContainer:false so an author cannot
 * DROP into it, but the editor's picker preset (pickerPresets.ts pricingDataset)
 * and the product page seed build exactly this pair, each leaf owning its own
 * typography — the struck compare price is styled on its leaf or nowhere.
 */
const PRICE_LEAF_KINDS = new Set(['price', 'compare_price']);
function isPriceLeaf(parentType: string, parentKind: unknown, child?: { type: string; config?: Record<string, unknown> }): boolean {
  return (
    parentType === 'pricing-dataset' &&
    parentKind === 'prices' &&
    child?.type === 'pricing-dataset' &&
    PRICE_LEAF_KINDS.has(String(child.config?.kind))
  );
}

function requireContainer(
  parentType: string,
  parentId: string,
  parentKind?: unknown,
  child?: { type: string; config?: Record<string, unknown> },
): void {
  if (!ELEMENTS[parentType]?.isContainer && !isPriceLeaf(parentType, parentKind, child)) {
    // The one child a menu holds is a MEGA PANEL, and it is only ever born
    // bound to a row — so the refusal names the call that makes one.
    const mega =
      parentType === 'menu' && child?.type === 'menu-panel'
        ? ` A mega panel is added on its own: sb_add parent_id ${parentId} with menu_item_id ` +
          '(the row id from its specials.menuItems) and spec {type:"menu-panel"}.'
        : '';
    throw new Error(
      `sbuilder: ${parentId} is a ${parentType}, which is not a container — it cannot hold children.${mega}`,
    );
  }
}

/**
 * A MEGA PANEL for one menu row — the editor's convertMenuRowToPanel
 * (stores/node.ts): the panel is appended to the MENU's `data.nodes`, and the
 * row (matched by id at any depth) gets `panelId` in the same save. Returns the
 * cloned snapshot whose matching row the caller points at the minted panel.
 */
function megaPanelRows(doc: PageDoc, menuId: string, menuItemId: string): { rows: unknown; row: MenuRow } {
  const menu = doc.node(menuId);
  const rows = structuredClone(menu.specials?.menuItems ?? []);
  const all = menuRows(rows);
  const row = all.find((r) => r.id === menuItemId);
  if (!row) {
    const known = all.map((r) => r.id).filter((x): x is string => typeof x === 'string' && x !== '');
    throw new Error(
      `sbuilder: the menu ${menuId} has no row "${menuItemId}". Its rows: ` +
        (known.length ? known.join(', ') : 'none (bind it first with sb_store action:"menu")') +
        '.',
    );
  }
  const existing = rowPanel(doc.doc, menuId, row);
  if (existing) {
    throw new Error(
      `sbuilder: row "${menuItemId}" of ${menuId} already has a mega panel (${existing}). Add ` +
        `content into it with sb_add parent_id ${existing}, restyle it with sb_set, or sb_remove ` +
        `${existing} to put the row back on its link list.`,
    );
  }
  return { rows, row };
}

function requireAllowed(parentType: string, childType: string, g?: GuardOpts): void {
  const child = ELEMENTS[childType];
  if (!child) {
    // HARD: there is nothing to write.
    throw new Error(
      `sbuilder: unknown element "${childType}". Use sb_catalog_search to find a real one.`,
    );
  }
  soft(g, () => {
    if (child.isRootOnly && parentType !== 'root') {
      throw new Error(
        `sbuilder: ${childType} is root-only — it may only be a direct child of ROOT, not of a ${parentType}.`,
      );
    }
    const allows = ELEMENTS[parentType]?.childAllows ?? [];
    if (allows.length > 0 && !allows.includes(childType)) {
      throw new Error(`sbuilder: a ${parentType} accepts only [${allows.join(', ')}], not ${childType}.`);
    }
  });
}

function refuseOverlay(doc: PageDoc, id: string, verb: string): void {
  if (!isOverlay(doc.doc, id)) return;
  throw new Error(
    `sbuilder: ${id} is a SITE OVERLAY (the cart drawer or a pop-up). It is composed onto ROOT ` +
      `on read and stripped out on write, so it is not part of this page document — ${verb} it ` +
      'here would do nothing on save. Use the overlays API instead.',
  );
}

function appBlockMessage(id: string, root: string, verb: string): string {
  const where =
    id === root
      ? `${id} is the root of an app block, so anything placed under it lands inside the block`
      : `${id} is inside the app block ${root}`;
  return (
    `sbuilder: ${where}. On save the platform reduces the whole block back to its reference, ` +
    `so ${verb} here would be lost silently. Configure the block through its app, or remove ` +
    `the block (sb_remove ${root}).`
  );
}

/**
 * TRAP 5: refuse a write to a strict descendant of a composed app block.
 *
 * The block ROOT is allowed through — it is the reference node the document
 * actually stores, and `specials.appBlockValues` on it is exactly where the
 * merchant's settings live. Everything under it is the app's markup, composed
 * on read and reduced back to the reference on write: an edit there is stored
 * nowhere and reported nowhere.
 */
export function refuseAppBlockInterior(doc: PageDoc, id: string, verb: string): void {
  const root = appBlockRoot(doc.doc, id);
  if (!root || root === id) return;
  throw new Error(appBlockMessage(id, root, verb));
}

/**
 * The parent-side twin: a child placed under ANY node of a block — the root
 * included — lands inside the block, so the root is refused here where
 * `refuseAppBlockInterior` lets it through.
 */
function refuseAppBlockParent(doc: PageDoc, parentId: string, verb: string): void {
  const root = appBlockRoot(doc.doc, parentId);
  if (!root) return;
  throw new Error(appBlockMessage(parentId, root, verb));
}

type SatelliteRule = (typeof SATELLITE_RULES)[string][number];

/**
 * A satellite the editor births as a SUBTREE (a list's empty state: glyph,
 * headline, line of body) is born the same way here, top-level or nested, or
 * it arrives bare. The caller's own values and children still win.
 */
function seeded(spec: NodeSpec, rule: SatelliteRule, owner: { config?: Record<string, unknown> }): NodeSpec {
  const seed = spec.children?.length ? undefined : seedFor(rule, owner);
  if (!seed) return spec;
  return {
    ...spec,
    style: { ...seed.style, ...spec.style },
    config: { ...seed.config, ...spec.config },
    specials: { ...seed.specials, ...spec.specials },
    children: seed.children,
  };
}

/**
 * Add a whole subtree under `parentId`, as ONE batch of patches.
 *
 * Nested rather than one-node-per-call because a hero section is a section, a
 * heading, a paragraph and a button — four round trips to describe one idea, and
 * four separate op batches for anyone watching the room. The spec is a tree; the
 * patches come out flat in CREATION ORDER, so a peer applying them left to right
 * never sees a child referenced before the node exists.
 */
export function addSubtree(
  doc: PageDoc,
  parentId: string,
  spec: NodeSpec,
  index?: number,
  guard?: GuardOpts,
  menuItemId?: string,
): { patches: Patch[]; ids: string[]; idOf: Map<NodeSpec, string> } {
  const parent = doc.node(parentId);
  soft(guard, () => refuseAppBlockParent(doc, parentId, 'adding'));
  if (menuItemId !== undefined && !(parent.data.type === 'menu' && spec.type === 'menu-panel')) {
    throw new Error(
      `sbuilder: menu_item_id names the menu row a mega panel serves, so it applies only to a ` +
        `menu-panel added directly under a menu — not to a ${spec.type} under a ${parent.data.type}.`,
    );
  }
  const mega = menuItemId !== undefined ? megaPanelRows(doc, parentId, menuItemId) : undefined;
  // A SATELLITE the parent declares (`icon` → `cart-count` as `cartCountId`) is
  // attached the way the editor's `addDetachedNode` does: `data.parent` = the
  // host, NOT in its `data.nodes`, and the host points at it from base config.
  // An icon is no container, so without this the badge could not be added at all.
  const satellite = (SATELLITE_RULES[parent.data.type] ?? []).find((r) => r.type === spec.type);
  if (satellite) {
    const cur = parent.config?.[satellite.configKey];
    if (typeof cur === 'string' && cur && doc.has(cur)) {
      throw new Error(
        `sbuilder: ${parentId} already has its ${spec.type} satellite (${cur}, config.${satellite.configKey}). ` +
          `Edit it with sb_set, or sb_remove ${cur} first.`,
      );
    }
  } else {
    // A DOCUMENT'S OWN ROOT always holds children — including a FORM document's,
    // whose root is a `form`: a leaf on a page (its meta says isContainer:false,
    // because the fields live elsewhere) and the field list in its own document.
    if (parentId !== doc.doc.root_node_id && !mega) requireContainer(parent.data.type, parentId, parent.config?.kind, spec);
    requireAllowed(parent.data.type, spec.type, guard);
    soft(guard, () => refuseBesideSegments(doc, parentId, spec.type));
  }
  soft(guard, () => refuseSecondTemplate(doc.doc, parentId, 'Adding'));

  const patches: Patch[] = [];
  const ids: string[] = [];
  // Which minted id each spec node became, so a note about a spec node names it.
  const idOf = new Map<NodeSpec, string>();

  const pending = new Map<string, unknown>();
  /** A repeated row — a list's card or a cart line — at or above this node. */
  const inRow = (from: string): boolean => {
    for (let id: string | null | undefined = from, hops = 0; id && hops < 64; hops++) {
      const node = (pending.get(id) ?? doc.doc.nodes[id]) as { data?: { type?: string; parent?: string | null } } | undefined;
      const t = node?.data?.type;
      if (t === 'dataset-block' || t === 'cart-item') return true;
      id = node?.data?.parent;
    }
    return false;
  };
  const build =(s: NodeSpec, parentNodeId: string): string => {
    refuseComposedStamp(s.specials);
    // A base-only config key in a breakpoint slot is read from BASE alone, so
    // it is routed there exactly as sb_set routes it (trap 4).
    let config = s.config;
    let responsive = s.responsive;
    if (responsive) {
      responsive = {};
      for (const [bp, slot] of Object.entries(s.responsive!)) {
        const split = splitBaseOnly(s.type, slot.config ?? {}, bp);
        if (Object.keys(split.base).length) config = { ...config, ...split.base };
        responsive[bp] = { ...slot, ...(slot.config ? { config: split.responsive } : {}) };
      }
    }
    // A REPEATER'S CARD INHERITS ITS ENTITY (editor migrateDatasetSource.ts). A
    // `dataset-block` reads its OWN datasetSource, unset reads as product, so in a
    // record/category list it derives bind-href ← product.url and publishes no
    // card link — the editor heals that on open, the Go renderer never does, and
    // the platform names the sb_* authoring API as where such cards come from.
    if (s.type === 'dataset-block' && !config?.datasetSource) {
      const listCfg = (pending.get(parentNodeId) ?? doc.doc.nodes[parentNodeId]) as
        | { data?: { type?: string }; config?: Record<string, unknown> }
        | undefined;
      const src = listCfg?.data?.type === 'list-dataset' ? listCfg.config?.datasetSource : undefined;
      if (typeof src === 'string' && src !== '' && src !== 'product') config = { ...config, datasetSource: src };
    }
    const n = createNode(s.type, {
      name: s.name,
      parent: parentNodeId,
      style: s.style,
      config,
      specials: s.specials,
      responsive,
      states: s.states,
    });
    // A PICTURE IN A CARD IS ONE PICTURE. media-dataset's default layout is
    // `bottom` — a feature plus a thumbnail strip — so a product card grew a
    // strip of thumbnails (TTG gap #47). The editor's own card and cart-line
    // presets seed the childless tile at `single` (datasetParts.ts
    // seedBoundMediaTile); an explicit layout, or a gallery's children, win.
    if (s.type === 'media-dataset' && s.config?.layout === undefined && !s.children?.length && inRow(parentNodeId)) {
      n.config.layout = 'single';
    }
    pending.set(n.id, n);
    idOf.set(s, n.id);
    // A child the element declares as a SATELLITE (an icon's cart-count, a
    // list's empty state) hangs off `config[key]`, exactly as a top-level
    // `sb_add` of one does. The caller's nested spec takes the place of the
    // one `mintSatellites` would mint, so its key is reserved before minting.
    // A seed is the element's DEFAULT shape: a node moved off its default kind
    // (a pricing-dataset `price` leaf) is another role and arrives bare.
    const onDefaultKind = n.config.kind === ELEMENTS[s.type]?.defaults.config?.kind;
    const children = s.children?.length ? s.children : onDefaultKind ? (ELEMENT_SEEDS[s.type] ?? []) : [];
    const nested = new Map<NodeSpec, SatelliteRule>();
    for (const child of children) {
      const rule = (SATELLITE_RULES[s.type] ?? []).find((r) => r.type === child.type);
      if (!rule || n.config[rule.configKey] || [...nested.values()].includes(rule)) continue;
      nested.set(child, rule);
      n.config[rule.configKey] = child.type;
    }
    // Before the owner is handed to a patch: minting rewrites its `config`.
    const sats = mintSatellites(n);
    for (const rule of nested.values()) delete n.config[rule.configKey];
    patches.push({ op: 'set', path: ['nodes', n.id], value: n });
    ids.push(n.id);
    for (const sat of sats) {
      patches.push({ op: 'set', path: ['nodes', sat.id], value: sat });
      ids.push(sat.id);
    }
    // SEEDED CONTENT, when the caller brought none of its own.
    //
    // `ELEMENT_SEEDS` is the content an element "is not USABLE without": a
    // dropdown with no trigger and no panel is a bare relative box, and a select
    // renders INTO those two nodes and draws an empty box without them. A caller
    // who passed children has expressed an intent and is never overridden.
    for (const child of children) {
      const sat = nested.get(child);
      if (sat) {
        const satId = build(seeded(child, sat, n), n.id);
        patches.push({ op: 'set', path: ['nodes', n.id, 'config', sat.configKey], value: satId });
        continue;
      }
      requireContainer(s.type, n.id, n.config.kind, child);
      requireAllowed(s.type, child.type, guard);
      const childId = build(child, n.id);
      patches.push({ op: 'insert', path: ['nodes', n.id, 'data', 'nodes'], index: APPEND, value: childId });
    }
    return n.id;
  };

  const rootId = build(satellite ? seeded(spec, satellite, parent) : spec, parentId);
  if (satellite) {
    patches.push({ op: 'set', path: ['nodes', parentId, 'config', satellite.configKey], value: rootId });
    return { patches, ids, idOf };
  }
  const at = index ?? indexBeforeFormBar(doc, parentId, spec.type);
  patches.push({ op: 'insert', path: ['nodes', parentId, 'data', 'nodes'], index: at, value: rootId });
  if (mega) {
    mega.row.panelId = rootId;
    patches.push({ op: 'set', path: ['nodes', parentId, 'specials', 'menuItems'], value: mega.rows });
  }
  return { patches, ids, idOf };
}

/**
 * WHERE AN UNINDEXED CHILD LANDS: before the parent's first `form-submit` /
 * `form-step-nav`, else appended — the editor's `indexBeforeStepBar`
 * (formStepParts.ts, web_builder 59068e572), so a field added to a form lands
 * above "Gửi" rather than under it. A page holds neither type, so it is a
 * plain append there. Adding a bar or a submit itself still appends.
 */
const FORM_BARS = new Set(['form-submit', 'form-step-nav']);
function indexBeforeFormBar(doc: PageDoc, parentId: string, type: string): number {
  const kids = doc.doc.nodes[parentId]?.data.nodes ?? [];
  const bar = FORM_BARS.has(type) ? -1 : kids.findIndex((id) => FORM_BARS.has(doc.doc.nodes[id]?.data.type ?? ''));
  return bar === -1 ? kids.length : bar;
}

/**
 * Refuse the stamps the SERVER writes, which a caller must never author.
 *
 * `globalId` and `appBlockId` are what compose puts on a node it just
 * materialised; the REFERENCE a document stores is `globalRef` / `appBlockRef`.
 * Author the composed stamp instead and the save decomposes your node over the
 * master: a section with no children silently overwrites a shared header's
 * whole subtree, and every page carrying it goes blank. That is not a
 * hypothetical — it took four pages down before this check existed.
 */
/**
 * The composition stamps a DUPLICATE must not inherit.
 *
 * `globalRev` is the fence the editor writes against a shared master
 * (`features/globalsections/api.ts:65`); a local copy has no master and so no
 * revision to be stale against.
 */
const COPY_STRIPPED_SPECIALS = [SPEC_GLOBAL_ID, SPEC_GLOBAL_REF, SPEC_GLOBAL_KIND, 'globalRev'];

const COMPOSED_STAMPS: Record<string, string> = {
  globalId: 'globalRef',
  appBlockId: 'appBlockRef',
  appBlockHash: 'appBlockRef',
};

function refuseComposedStamp(specials?: Record<string, unknown>): void {
  if (!specials) return;
  for (const [stamp, ref] of Object.entries(COMPOSED_STAMPS)) {
    if (specials[stamp] === undefined) continue;
    throw new Error(
      `sbuilder: "${stamp}" is the stamp the SERVER writes when it composes a shared subtree ` +
        `onto the page. A document REFERENCES one with "${ref}" instead. Writing ${stamp} makes ` +
        `the next save decompose this node over the master, which empties it for every page ` +
        `that carries it. Use specials.${ref}.`,
    );
  }
}

/**
 * Write keys into a namespace.
 *
 * PER BREAKPOINT BY DEFAULT, and that default is the whole point. The platform's
 * rule is that any key which CAN be responsive MUST be: a visual quantity
 * written at base renders correctly on the canvas and then VANISHES on publish,
 * because the published cascade has no base layer under it. An agent writing
 * styles would otherwise ship that bug on every element it touches.
 *
 * `specials` needs no flag and takes no breakpoint: it is content and identity,
 * base-only by definition.
 */
export function setKeys(
  doc: PageDoc,
  id: string,
  keys: Record<string, unknown>,
  opts: {
    namespace: 'style' | 'config' | 'specials';
    breakpoint?: Breakpoint;
    base?: boolean;
    /**
     * An interaction state — `hover` is the one the inspector offers.
     *
     * A state has TWO homes, and the platform names both
     * (`schema/src/node.ts`, mirrored by `render/style/cascade.go`'s
     * MergeStateNs):
     *
     *   base            node.states[state][ns]
     *   per breakpoint  node.responsive[bp].states[state][ns]
     *
     * The base one is not a degenerate case to be routed away from: it is where
     * every element's own `meta.defaults.states` is seeded — `tab-item`'s hover,
     * `quantity-button`'s hover — so it is the layer an author is usually
     * editing. `MergeStateNs` reads it first and lets breakpoint slots overlay
     * it, exactly as it does for the plain namespace.
     */
    state?: string;
    /**
     * Keys to REMOVE from the same slot `keys` writes to.
     *
     * A write-only tool cannot undo itself, and this repo proved the cost of
     * that on its own review: `stuck_no_host` fires on an override with nothing
     * pinned above it and names "remove the stuck slot" as the fix — a fix no
     * tool could perform. A finding whose repair is unreachable is worse than no
     * finding, because it reports a defect and then strands the caller.
     *
     * Setting a key to null is NOT the same thing and must not be offered as
     * one: null is a legitimate stored value, and a slot holding `{opacity:
     * null}` still has length, so every "is anything overridden here" test —
     * `hasStuckOverrides` among them — keeps answering yes. Unsetting the keys
     * leaves `{}`, which those tests read as absent, so clearing the last key of
     * a state slot genuinely clears the state.
     */
    unset?: string[];
    /** Override every SOFT guard this write would otherwise be refused by. */
    force?: boolean;
    /** The messages force overrode, for the tool to report. Owned by the caller. */
    forced?: string[];
  },
): Patch[] {
  doc.node(id); // throws naming the id if it is not there
  // UNDEFINED WHEN THE CALLER NAMED NEITHER — a guard object is what tells
  // `soft` the caller can actually pass `force`. Every tool that takes the
  // argument builds `{ force, forced: [] }`, so their refusals keep the hint.
  const g: GuardOpts | undefined =
    opts.force !== undefined || opts.forced !== undefined
      ? { force: opts.force, forced: opts.forced }
      : undefined;
  soft(g, () => refuseAppBlockInterior(doc, id, 'writing'));
  const { namespace } = opts;

  // RE-DERIVE THE BINDINGS when the data axis moves.
  //
  // A dataset element's bindings are a function of `config.datasetSource` and
  // `config.kind`. Rewrite either and leave the bindings alone, and the node
  // still reads the OLD entity's field: switch a text-dataset from a product
  // title to a collection title and it stays bound to `product.title`, which
  // off a product page resolves to nothing. It renders empty and says nothing —
  // the same silent shape as an unbound element, which cost a whole page of
  // "$0.00" cards to find once.
  const rebind = namespace === 'config' ? rebindPatch(doc, id, keys) : null;
  // The scroll THRESHOLD is a plain config key, and the renderer drops it in two
  // different ways without a word — see sticky.ts. Checked here rather than in
  // the state branch because it is written on the node that PINS, at base or at
  // a breakpoint, never inside a stuck slot.
  if (namespace === 'config') {
    soft(g, () => refuseStuckAfter(doc.doc, id, keys));
    // The reveal is a BASE-level config key with a host precondition, so it is
    // checked here rather than in the state branch — it is not a state at all.
    soft(g, () => refuseReveal(doc.doc, id, keys));
  }

  // The paths `keys` and `unset` share. Computed once so a removal can never
  // land somewhere a write would not have.
  const slot = (): string[] => {
    if (namespace === 'specials') return ['nodes', id, 'specials'];
    if (opts.state) {
      return opts.base
        ? ['nodes', id, 'states', opts.state, namespace]
        : ['nodes', id, 'responsive', opts.breakpoint ?? 'desktop', 'states', opts.state, namespace];
    }
    if (opts.base) return ['nodes', id, namespace];
    return ['nodes', id, 'responsive', opts.breakpoint ?? 'desktop', namespace];
  };
  const removals: Patch[] = (opts.unset ?? []).map((k) => ({ op: 'unset' as const, path: [...slot(), k] }));

  if (namespace === 'specials') {
    refuseComposedStamp(keys);
    // `specials` is content and identity, base-only by definition, and states
    // carry style. Saying so is the point: this used to drop the state and write
    // the value as if it had been asked for plainly.
    if (opts.state) {
      throw new Error(
        `sbuilder: specials takes no interaction state — "${opts.state}" would be dropped. ` +
          'specials is content and identity (text, htmlTag, bound…), which do not vary by ' +
          'state. Style is what has states.',
      );
    }
    return [
      ...Object.entries(keys).map(([k, v]) => ({
        op: 'set' as const,
        path: ['nodes', id, 'specials', k],
        value: v,
      })),
      ...removals,
    ];
  }

  // A STATE IS ANSWERED BEFORE `base`, because `base` used to be tested first
  // and swallowed it: `base:true state:"hover"` wrote the hover value straight
  // into the plain style, so the node wore its hover colour permanently and had
  // no hover at all. The tool reported success, and this repo's own design skill
  // documents that exact call — `sb_set pr_option style base:true state:"active"`
  // — as the way to style a selected option.
  if (opts.state) {
    // THE STUCK STATE IS THE ONE STATE WITH A PRECONDITION. Every other state
    // is a pseudo-class the browser resolves on the node itself; `stuck` is a
    // class a runtime island toggles on the PINNED element, and the renderer
    // emits no rule at all when there is nothing pinned to hang it off. See
    // sticky.ts — this is the whole reason that module exists.
    // A pure REMOVAL is exempt: unsetting a hostless stuck override is exactly
    // the repair `sb_review` asks for, and refusing it would leave the caller
    // holding a finding they cannot act on.
    if (opts.state === STUCK_STATE && Object.keys(keys).length) {
      soft(g, () => requireStuckHost(doc.doc, id));
      if (namespace === 'config') soft(g, () => refuseStuckConfig(keys));
    }
    // THE PARENT-HOVER STATE has a host precondition of its own, and a different
    // one: not "something pins above me" but "I am a real child of a real box".
    if (opts.state === PARENT_HOVER_STATE && Object.keys(keys).length) {
      soft(g, () => requireHoverHost(doc.doc, id));
    }
    if (
      (opts.state === HOVER_STATE || opts.state === PARENT_HOVER_STATE) &&
      namespace === 'config' &&
      Object.keys(keys).length
    ) {
      soft(g, () => refuseHoverConfig(keys, opts.state!));
    }
    // HOVER HAS THREE HOMES and only one of them is `states.hover`. An element
    // that declares a Hover variant of its own is served by its own renderer
    // from a flat, base-only `config.stateHover` map, and the universal compiler
    // stands aside for it — so writing the state slot here would store keys no
    // compiler reads. Routed rather than refused: the caller asked for a hover
    // and there is a home that works; `hoverRoutingNote` says where it went.
    if (opts.state === HOVER_STATE && namespace === 'style' && hoverHome(doc.node(id).data.type) === 'legacy') {
      // …AND CLEAR THE SLOT NOBODY READS, in the same call.
      //
      // On an element with this home, `states.hover` has no legitimate use: the
      // universal compiler stands aside for it and its own renderer looks in the
      // flat map. Leaving values there is the exact defect `sb_review` reports as
      // `hover_dead`, so a rewrite that repaired the look and left the dead copy
      // behind would fix the page and keep the finding — and the fix that
      // finding names would still be unreachable, which is the shape this repo
      // has now closed twice.
      //
      // Safe against the platform changing its mind: if a button ever keeps its
      // hover in the node, its meta's `storage` becomes 'node', HOVER_HOMES says
      // 'state', and this branch does not run at all.
      const node = doc.node(id) as unknown as {
        states?: Record<string, unknown>;
        responsive?: Record<string, { states?: Record<string, unknown> }>;
      };
      const dead: Patch[] = [];
      if (node.states?.[HOVER_STATE] !== undefined) {
        dead.push({ op: 'unset', path: ['nodes', id, 'states', HOVER_STATE] });
      }
      for (const [bp, slot] of Object.entries(node.responsive ?? {})) {
        if (slot?.states?.[HOVER_STATE] !== undefined) {
          dead.push({ op: 'unset', path: ['nodes', id, 'responsive', bp, 'states', HOVER_STATE] });
        }
      }
      return [
        ...Object.entries(keys).map(([k, v]) => ({
          op: 'set' as const,
          path: legacyHoverPath(id, k),
          value: v,
        })),
        ...(opts.unset ?? []).map((k) => ({ op: 'unset' as const, path: legacyHoverPath(id, k) })),
        ...dead,
      ];
    }
    // Base state and per-breakpoint state are DIFFERENT PLACES in the document,
    // and the old path (`states[state][bp][ns]`) was neither of them: it buried
    // a breakpoint inside the base-state cluster, where nothing reads it.
    const prefix = opts.base
      ? ['nodes', id, 'states', opts.state]
      : ['nodes', id, 'responsive', opts.breakpoint ?? 'desktop', 'states', opts.state];
    return [
      ...Object.entries(keys).map(([k, v]) => ({
        op: 'set' as const,
        path: [...prefix, namespace, k],
        value: v,
      })),
      ...removals,
      ...(rebind ? [rebind] : []),
    ];
  }

  // WRITING `position: sticky` IS THREE WRITES, and the editor makes all three.
  // An agent that made only the first shipped a header the page paints over —
  // measured in Chromium by the platform, not inferred. Seeded only where the
  // caller and the node are both silent, so an explicit answer always wins.
  if (namespace === 'style') {
    const seeds = stickySeeds(
      doc.node(id) as never,
      keys,
      opts.base ? undefined : (opts.breakpoint ?? 'desktop'),
    );
    if (Object.keys(seeds).length) keys = { ...seeds, ...keys };
  }

  // A DEAD `responsive.desktop.config.hidden` — where sb_set wrote a desktop
  // `hidden` before 0.98.6, and read by nothing (render/css.go hiddenAt reads
  // base for desktop). A desktop/base write or unset of `hidden` now lands at
  // base, so it would never reach that slot: clear it in the same call.
  const deskCfg = (doc.node(id) as { responsive?: Record<string, { config?: object } | undefined> }).responsive?.desktop?.config ?? {};
  const deadHidden: Patch[] =
    namespace === 'config' &&
    'hidden' in deskCfg &&
    ('hidden' in keys || (opts.unset ?? []).includes('hidden')) &&
    (opts.base || (opts.breakpoint ?? 'desktop') === 'desktop')
      ? [{ op: 'unset', path: ['nodes', id, 'responsive', 'desktop', 'config', 'hidden'] }]
      : [];

  if (opts.base) {
    // Base IS legitimate, and this used to throw for anything that was not an
    // identity key — a refusal built on a misread of the platform's responsive
    // mandate.
    //
    // That mandate is about ELEMENT IMPLEMENTATION: an element whose Go renderer
    // reads `n.Config[...]` directly (nodes.ConfigInt in html.go, an SVG width=
    // attribute) bypasses the cascade, so a per-breakpoint value the author sets
    // renders on the canvas and never reaches publish. It is not a rule about
    // documents.
    //
    // The cascade proves it: style/cascade.go's MergeNamespace resolves a key
    // "current slot, then wider slots, then BASE, then narrower slots" — base is
    // the fallback layer, and it is exactly where every element's own
    // meta.defaults.style is seeded. Refusing to write there refused a namespace
    // the platform itself fills on every node it creates.
    //
    // Per-breakpoint remains the DEFAULT, because a design should respond. Base
    // is for a value that genuinely should not vary.
    return [
      ...Object.entries(keys).map(([k, v]) => ({
        op: 'set' as const,
        path: ['nodes', id, namespace, k],
        value: v,
      })),
      ...removals,
      ...deadHidden,
      ...(rebind ? [rebind] : []),
    ];
  }

  const bp = opts.breakpoint ?? 'desktop';

  // SOME CONFIG HAS NO BREAKPOINT TO LAND IN. `html.go` reads node.Config[key]
  // directly, so a key it decides can only come from base — written per
  // breakpoint it updates the canvas and vanishes on publish. Split rather than
  // refused, and reported through `baseOnlyKeys` below, which is the hover
  // routing precedent: the caller's intent is not in doubt, but a caller who
  // reads the node back must not have to hunt for the keys.
  const type = doc.node(id).data.type;
  const split =
    namespace === 'config' ? splitBaseOnly(type, keys, bp) : { base: {}, responsive: keys };
  if (namespace === 'config') Object.assign(split.base, swipeRowPin(type, keys, bp, doc.node(id).config));
  const unsetSplit =
    namespace === 'config'
      ? splitBaseOnlyKeys(type, opts.unset ?? [], bp)
      : { base: [], responsive: opts.unset ?? [] };

  return [
    ...Object.entries(split.responsive).map(([k, v]) => ({
      op: 'set' as const,
      path: ['nodes', id, 'responsive', bp, namespace, k],
      value: v,
    })),
    ...Object.entries(split.base).map(([k, v]) => ({
      op: 'set' as const,
      path: ['nodes', id, namespace, k],
      value: v,
    })),
    ...unsetSplit.responsive.map((k) => ({
      op: 'unset' as const,
      path: ['nodes', id, 'responsive', bp, namespace, k],
    })),
    ...unsetSplit.base.map((k) => ({ op: 'unset' as const, path: ['nodes', id, namespace, k] })),
    ...deadHidden,
    ...(rebind ? [rebind] : []),
  ];
}

/**
 * The config keys of this write that had to go to base, for the caller's note.
 *
 * Computed beside the write rather than read out of it, because a patch list
 * says only where things landed and not that anything MOVED — and "it moved" is
 * the half worth saying.
 */
export function baseOnlyKeys(
  doc: PageDoc,
  id: string,
  keys: Record<string, unknown>,
  opts: { namespace: string; base?: boolean; state?: string },
): string[] {
  if (opts.namespace !== 'config' || opts.base || opts.state) return [];
  const node = doc.doc.nodes[id];
  if (!node) return [];
  return Object.keys(splitBaseOnly(node.data.type, keys).base);
}

/**
 * The patch that re-points a dataset element at the entity and field it is now
 * configured for, or null when nothing about the data axis moved.
 *
 * Reads the generated `bindingsFor` table — the platform's own
 * `datasetBindings(type, config)` answers, enumerated at codegen — so the
 * result is what the editor would have produced for the same config. A pair the
 * table does not know (an exotic kind, an element with no data axis) leaves the
 * bindings alone rather than clearing them: a wrong binding is bad, and no
 * binding is worse.
 */
function rebindPatch(doc: PageDoc, id: string, keys: Record<string, unknown>): Patch | null {
  // `recordField` / `recordFieldType` / `recordFormat` are a record tile's field
  // axis (datasetBindings.ts recordSource) — `setRecordField` / `setRecordFormat` heal on them.
  const touchesAxis = ['kind', 'datasetSource', 'recordField', 'recordFieldType', 'recordFormat'].some((k) => k in keys);
  if (!touchesAxis) return null;
  const node = doc.node(id);
  const cfg = (node as unknown as { config?: Record<string, unknown> }).config ?? {};
  // The config the node will HAVE once these keys land — the axis is read off
  // the result of the write, not off either half of it.
  const next = bindingsForConfig(node.data.type, { ...cfg, ...keys, datasetSource: keys.datasetSource ?? cfg.datasetSource ?? 'product' });
  if (!next) return null;
  return { op: 'set', path: ['nodes', id, 'bindings'], value: next };
}

/**
 * Copy a node and everything under it, under fresh ids, beside the original.
 *
 * The move a designer makes constantly — build one card, duplicate it twice —
 * and without it an agent rebuilds the subtree by hand and gets it subtly
 * different. Ids are re-minted rather than reused: two nodes sharing an id is a
 * document the renderer draws once and the editor cannot select.
 *
 * Refuses ROOT (there is nothing to put a second one beside) and an overlay
 * (not part of this document at all).
 */
export function duplicateNode(doc: PageDoc, id: string, guard?: GuardOpts): ReturnType<typeof copyNodeInto> {
  refuseMenuPanel(doc, id, 'Duplicating', 'a copy would be named by no row and render nowhere. Give another row its own panel with sb_add parent_id <menu> menu_item_id <row id>');
  const parentId = doc.has(id) ? doc.node(id).data.parent : null;
  const at = parentId && doc.has(parentId) ? doc.node(parentId).data.nodes.indexOf(id) : -1;
  return copyNodeInto(doc, id, doc, parentId ?? '', at < 0 ? APPEND : at + 1, guard);
}

/**
 * Copy `id` and everything under it — satellites included — out of `src` into
 * `target` under `parentId` at `index`, under fresh ids. `src === target` is a
 * duplicate; a different document is the editor's paste onto another page. The
 * patches address `target` only, and read `src` only.
 */
export function copyNodeInto(
  src: PageDoc,
  id: string,
  target: PageDoc,
  parentId: string,
  index: number,
  guard?: GuardOpts,
): { patches: Patch[]; ids: string[]; map: Record<string, string> } {
  const doc = src;
  const n = doc.node(id);
  if (id === doc.doc.root_node_id) throw new Error('sbuilder: cannot duplicate ROOT');
  refuseOverlay(doc, id, 'duplicating');
  soft(guard, () => refuseAppBlockInterior(doc, id, 'duplicating'));
  // A copy of a composed block carries the original's appBlockId/appBlockHash
  // stamps; the save reduces it to a reference and the platform answers with a
  // WarnAppBlockEdited this client does not surface — so the local tree and the
  // stored one would silently differ. Refuse, and say how to get the block back.
  const blockInside = subtreeIds(doc.doc, id).find((n) => appBlockRoot(doc.doc, n) === n);
  if (blockInside) {
    throw new Error(
      `sbuilder: ${id} contains the app block ${blockInside}, whose copy the platform would ` +
        'reduce back to a reference on save. Remove the block, duplicate, then add the block ' +
        'again through its app.',
    );
  }
  if (!parentId || !target.has(parentId)) {
    throw new Error(
      src === target
        ? `sbuilder: ${id} has no parent to be duplicated beside`
        : `sbuilder: parent "${parentId}" is not on the target page — omit parent_id to paste at the page's end, or read its ids with sb_outline.`,
    );
  }
  if (src !== target) {
    // Onto ANOTHER document the parent is the caller's choice, so it gets the
    // checks sb_add gives one.
    if (parentId !== target.doc.root_node_id) {
      requireContainer(target.node(parentId).data.type, parentId, target.node(parentId).config?.kind, { type: n.data.type, config: n.config });
    }
    requireAllowed(target.node(parentId).data.type, n.data.type, guard);
    soft(guard, () => refuseAppBlockParent(target, parentId, 'pasting into'));
  }
  // A copy lands BESIDE the original, so duplicating a repeater's template makes
  // the second child the renderer will never draw. sb_add and sb_move already
  // refuse that; duplicate is the likeliest way to reach for it, since
  // "duplicate the card" is the move a designer makes constantly.
  soft(guard, () => refuseSecondTemplate(target.doc, parentId, 'Duplicating into'));

  const patches: Patch[] = [];
  const ids: string[] = [];
  /** Source id → its copy's id, so a caller can edit the copy without re-reading the tree. */
  const map: Record<string, string> = {};
  // One pass, parent-first, so a child's `parent` always names an id already
  // emitted — the same ordering rule addSubtree follows.
  const copy = (srcId: string, newParent: string): string => {
    const src = doc.node(srcId) as unknown as Record<string, unknown> & {
      data: { type: string; name?: string; parent: string | null; nodes: string[] };
    };
    const clone = JSON.parse(JSON.stringify(src)) as typeof src & {
      id: string;
      specials?: Record<string, unknown>;
      config?: Record<string, unknown>;
    };
    clone.id = genId(src.data.type);
    clone.data = { ...clone.data, parent: newParent, nodes: [] };
    // A COPY IS NOT THE SHARED MASTER.
    //
    // The stamps came over verbatim, so duplicating a global header produced two
    // ROOT children carrying one globalId — ErrDuplicateGlobal
    // (server/internal/page/decompose.go:293), refused on a LATER save, by which
    // time the agent has kept editing and reads it as a transport error. Strip
    // rather than refuse: unlike an overlay or an app block, whose copies the
    // SERVER would destroy, a stripped global copy is a perfectly valid
    // document, and it is what a designer means by duplicating a header to make
    // a variant.
    for (const stamp of COPY_STRIPPED_SPECIALS) delete clone.specials?.[stamp];
    patches.push({ op: 'set', path: ['nodes', clone.id], value: clone });
    ids.push(clone.id);
    map[srcId] = clone.id;
    for (const kid of src.data.nodes) {
      const kidId = copy(kid, clone.id);
      patches.push({ op: 'insert', path: ['nodes', clone.id, 'data', 'nodes'], index: APPEND, value: kidId });
    }
    // SATELLITES, deep-copied with the owner's pointer rewritten — the editor's
    // copyNode does exactly this (`editor/src/stores/node.ts:373,403`). Without
    // it the copy pointed at the ORIGINAL's skin: editing one changed both, and
    // removing the original deleted the skin out from under the copy.
    //
    // Written as an explicit patch rather than by mutating `clone` after it has
    // been handed to one, so the emitted patch list says what it does.
    for (const rule of SATELLITE_RULES[src.data.type] ?? []) {
      const satId = (src as { config?: Record<string, unknown> }).config?.[rule.configKey];
      const path = ['nodes', clone.id, 'config', rule.configKey];
      if (typeof satId === 'string' && satId && doc.has(satId)) {
        patches.push({ op: 'set', path, value: copy(satId, clone.id) });
      } else if (satId !== undefined) {
        // A satellite id that resolves to nothing is a trimmed subtree, which the
        // editor handles the same way (`stores/node.ts:408-411`). Carrying the
        // pointer would aim the copy at a node it does not own.
        patches.push({ op: 'unset', path });
      }
    }
    return clone.id;
  };

  const rootId = copy(id, parentId);
  // A REFERENCE TO A NODE INSIDE THE COPY FOLLOWS THE COPY — the editor's
  // `cloneTree` (stores/node.ts). A look list's `focusPanelId`, an event's
  // `targetId`, a filter's `filterTargets`, a form's JSON `formRules`: left
  // verbatim, the copy drives the ORIGINAL. Only a string EQUAL to a copied id
  // moves, so a deliberate link to a node outside the subtree is kept.
  for (const p of patches) {
    if (p.op !== 'set' || p.path.length !== 2) continue;
    const bag = p.value as Record<string, unknown>;
    for (const ns of ['specials', 'config', 'responsive', 'states', 'events']) {
      if (bag[ns] !== undefined) bag[ns] = followCopy(bag[ns], map, true);
    }
    const params = (bag.specials as { hrefParams?: unknown } | undefined)?.hrefParams;
    if (Array.isArray(params)) {
      // `f.record.<fld>~<list id>`: the one place an id is part of a string.
      for (const q of params as Array<{ name?: unknown }>) {
        const [key, list] = typeof q?.name === 'string' ? q.name.split('~') : [];
        if (list && map[list]) q.name = `${key}~${map[list]}`;
      }
    }
  }
  patches.push({ op: 'insert', path: ['nodes', parentId, 'data', 'nodes'], index, value: rootId });
  return { patches, ids, map };
}

/** `value` with every string equal to a copied id replaced; JSON held in a string is walked too, and rewritten only if it changed. */
function followCopy(value: unknown, map: Record<string, string>, json: boolean): unknown {
  if (typeof value === 'string') {
    if (Object.hasOwn(map, value)) return map[value];
    if (!json || !/^\s*[[{]/.test(value)) return value;
    try {
      const parsed: unknown = JSON.parse(value);
      const before = JSON.stringify(parsed);
      const after = JSON.stringify(followCopy(parsed, map, false));
      return after === before ? value : after;
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) return value.map((v) => followCopy(v, map, json));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, followCopy(v, map, json)]));
  }
  return value;
}

/**
 * A foreign subtree as a document `copyNodeInto` can read: a holder root over
 * it, so the copy re-mints every id and strips the shared-master stamps.
 */
export function heldTree(rootId: string, nodes: Record<string, unknown>): PageDoc {
  const holder = '__held';
  const rn = structuredClone(nodes) as Record<string, { data: { parent: string | null } }>;
  rn[rootId].data.parent = holder;
  return PageDoc.from({
    schema_version: 2,
    root_node_id: holder,
    nodes: { ...rn, [holder]: { id: holder, data: { type: 'root', parent: null, nodes: [rootId] } } },
  });
}

/**
 * A MENU'S MEGA PANEL lives only where its row points: moved out, the row names
 * a node the menu no longer holds (the dropdown silently falls back to links);
 * duplicated, the copy is named by no row. Both are refused.
 */
function refuseMenuPanel(doc: PageDoc, id: string, verb: string, why: string): void {
  const n = doc.doc.nodes[id];
  const parent = n?.data.parent ? doc.doc.nodes[n.data.parent] : undefined;
  if (n?.data.type !== 'menu-panel' || parent?.data.type !== 'menu') return;
  throw new Error(`sbuilder: ${id} is the mega panel of a row of the menu ${n.data.parent}. ${verb} it is refused: ${why}.`);
}

export function moveNode(doc: PageDoc, id: string, newParentId: string, index: number, guard?: GuardOpts): Patch[] {
  const n = doc.node(id);
  refuseMenuPanel(doc, id, 'Moving', `its row would still point at it while the menu no longer holds it. To take the panel away, sb_remove ${id} (the row goes back to its link list in the same save)`);
  refuseOverlay(doc, id, 'moving');
  soft(guard, () => refuseAppBlockInterior(doc, id, 'moving'));
  const newParent = doc.node(newParentId);
  soft(guard, () => refuseAppBlockParent(doc, newParentId, 'moving'));

  // The STRUCTURAL check runs first, before the type rules, and the order is not
  // arbitrary: a node moved inside its own subtree detaches that subtree from the
  // document with nothing to report it — the nodes still sit in the map,
  // reachable from nobody, and the page silently loses a section. Running the
  // type rules first would report "flex-section is root-only" for a caller whose
  // actual mistake was moving a node into itself, which sends them to fix the
  // wrong thing.
  if (newParentId === id || subtreeIds(doc.doc, id).includes(newParentId) || ancestors(doc.doc, newParentId).includes(id)) {
    throw new Error(`sbuilder: cannot move ${id} into its own descendant ${newParentId}`);
  }

  if (newParentId !== doc.doc.root_node_id) {
    requireContainer(newParent.data.type, newParentId, newParent.config?.kind, { type: n.data.type, config: n.config });
  }
  requireAllowed(newParent.data.type, n.data.type, guard);
  if (n.data.parent !== newParentId) soft(guard, () => refuseBesideSegments(doc, newParentId, n.data.type));
  // Not for a REORDER: a node already in this parent is not a second template,
  // and refusing it would block the one move that is always safe.
  if (n.data.parent !== newParentId) soft(guard, () => refuseSecondTemplate(doc.doc, newParentId, 'Moving'));

  const patches: Patch[] = [];
  const oldParentId = n.data.parent;
  if (oldParentId && doc.has(oldParentId)) {
    const at = doc.node(oldParentId).data.nodes.indexOf(id);
    if (at >= 0) patches.push({ op: 'remove', path: ['nodes', oldParentId, 'data', 'nodes'], index: at });
  }
  patches.push({ op: 'insert', path: ['nodes', newParentId, 'data', 'nodes'], index, value: id });
  patches.push({ op: 'set', path: ['nodes', id, 'data', 'parent'], value: newParentId });
  return patches;
}

export function removeNode(doc: PageDoc, id: string, guard?: GuardOpts): Patch[] {
  const n = doc.node(id);
  if (id === doc.doc.root_node_id) throw new Error('sbuilder: cannot remove ROOT');
  refuseOverlay(doc, id, 'removing');
  soft(guard, () => refuseAppBlockInterior(doc, id, 'removing'));

  const patches: Patch[] = [];
  const parentId = n.data.parent;
  if (parentId && doc.has(parentId)) {
    const parent = doc.node(parentId);
    const at = parent.data.nodes.indexOf(id);
    if (at >= 0) patches.push({ op: 'remove', path: ['nodes', parentId, 'data', 'nodes'], index: at });
    // A SATELLITE: clear the host's pointer FIRST, as the editor does, so the
    // host never names a node that is gone.
    for (const rule of SATELLITE_RULES[parent.data.type] ?? []) {
      if (parent.config?.[rule.configKey] === id) {
        patches.push({ op: 'set', path: ['nodes', parentId, 'config', rule.configKey], value: '' });
      }
    }
    // A MEGA PANEL: its row goes back on the plain link list in the same save,
    // as the editor's removeMenuRowPanel does — never a row naming a gone node.
    if (parent.data.type === 'menu' && n.data.type === 'menu-panel') {
      const rows = structuredClone(parent.specials?.menuItems ?? []);
      const hits = menuRows(rows).filter((r) => r.panelId === id);
      for (const r of hits) delete r.panelId;
      if (hits.length) patches.push({ op: 'set', path: ['nodes', parentId, 'specials', 'menuItems'], value: rows });
    }
  }
  // Unset the whole subtree AND everything hanging off it — a node left behind
  // is an orphan the save check rejects, and the agent would never guess why.
  //
  // The satellites are the half that is easy to miss: `list-empty`,
  // `list-loading` and the quantity nodes attach by PARENT POINTER and are
  // absent from their owner's child list, so `subtreeIds` — which walks child
  // lists — does not see them. Removing a section that contained a store
  // listing therefore left its empty-state nodes pointing at a parent that no
  // longer existed, and the very next save was refused with a list of ids the
  // caller had never heard of. Found while rebuilding a real page.
  const doomed = new Set(subtreeIds(doc.doc, id));
  for (;;) {
    let grew = false;
    for (const [nodeId, node] of Object.entries(doc.doc.nodes)) {
      const parent = node.data.parent;
      if (parent && doomed.has(parent) && !doomed.has(nodeId)) {
        doomed.add(nodeId);
        grew = true;
      }
    }
    if (!grew) break;
  }
  for (const sub of doomed) {
    patches.push({ op: 'unset', path: ['nodes', sub] });
  }
  return patches;
}

export interface SetEdit {
  id: string;
  namespace: 'style' | 'config' | 'specials';
  keys: Record<string, unknown>;
  breakpoint?: Breakpoint;
  base?: boolean;
  state?: string;
  /** Keys to remove from the same slot — see setKeys. */
  unset?: string[];
}

/**
 * Several nodes' keys in ONE batch of patches.
 *
 * The move after a look is "raise this heading, widen that card, recolour the
 * button" — six edits, six round trips, six saves, six op frames for anyone
 * watching. One batch is one save and one frame, and the patches come out in
 * edit order so a peer applying them left to right sees the same tree.
 * Every edit is checked before any patch is emitted, so a bad id in the fourth
 * edit refuses the whole batch rather than leaving three applied.
 */
export function setMany(
  doc: PageDoc,
  edits: SetEdit[],
  guard?: GuardOpts,
): { patches: Patch[]; touched: Array<{ id: string; keys: string[]; unset?: string[]; absent?: string[] }> } {
  if (edits.length === 0) throw new Error('sbuilder: sb_set edits is empty — nothing to write');
  const patches: Patch[] = [];
  const touched: Array<{ id: string; keys: string[]; unset?: string[]; absent?: string[] }> = [];
  const valueAt = (path: Array<string | number>): unknown =>
    path.reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), doc.doc);
  for (const e of edits) {
    const mine = setKeys(doc, e.id, e.keys, {
        namespace: e.namespace,
        breakpoint: e.breakpoint,
        base: e.base,
        state: e.state,
        unset: e.unset,
        force: guard?.force,
        forced: guard?.forced,
      });
    patches.push(...mine);
    // WHAT AN UNSET REMOVED, said back (TTG gap #55) — and a key that was not
    // in that slot named apart, since removing nothing is usually a wrong slot.
    const wanted = new Set(e.unset ?? []);
    const removed = new Set<string>();
    for (const p of mine) {
      const key = String(p.path[p.path.length - 1]);
      if (p.op === 'unset' && wanted.has(key) && valueAt(p.path) !== undefined) removed.add(key);
    }
    const absent = [...wanted].filter((k) => !removed.has(k));
    touched.push({
      id: e.id,
      keys: Object.keys(e.keys),
      ...(wanted.size ? { unset: [...removed] } : {}),
      ...(absent.length ? { absent } : {}),
    });
  }
  return { patches, touched };
}
