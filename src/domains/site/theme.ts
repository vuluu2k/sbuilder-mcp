import {
  CONFIG_LOOK_VARS,
  ELEMENT_PRESETS,
  ELEMENT_PRESET_KINDS,
  FORM_BUTTON_PARTS,
  HOST_KEY_GROUPS,
  HOVER_CARRY,
  INHERITED_STYLE_KEYS,
  PART_HOST_KEYS,
  PART_SKIN,
  PART_STRUCTURAL_KEYS,
  PRESET_FALLBACK_KNOBS,
  PRESET_HOST_SEEDS,
  PRESET_PART_TABLE,
  PRESET_SEED_KEYS,
  PRESET_SKIN_KNOBS,
  RETIRED_LOOKS,
  ROW_SEEDS,
  STARTER_THEME,
} from '../../catalog/theme.generated.js';
import { ELEMENTS } from '../../catalog/elements.generated.js';
import type { StarterTheme, StylePreset } from '../../catalog/theme-types.js';
import type { SourceTokens } from './sourcetokens.js';

/**
 * THE STYLE LAYER A NODE'S OWN `style` DOES NOT CONTAIN.
 *
 * Design rule 0 — "read the page's pattern off what is there" — assumes a node's
 * style HOLDS what it paints. Since THEME_VERSION 6 that is false for nine
 * element types: their defaults are moving OUT of `meta.defaults.style` and into
 * theme PRESETS the element wears. `icon/meta.ts` says so outright — "The COLOUR
 * lives in the `icon-default` style preset, not here: a node's own slot outranks
 * its preset, so seeding it made every other icon preset unable to repaint it."
 *
 * A preset compiles to a CLASS rule BENEATH the node's own values
 * (`compilePresetCSS`), so the order is: preset base → preset breakpoint →
 * node's own. That layer is real and was invisible to every tool here, which
 * means an agent reading an icon back saw no colour on a page visibly painting
 * one, invented a literal — and that literal then OUTRANKS the preset for good,
 * detaching the node from the theme for every future palette change.
 *
 * THE SITE'S THEME IS THE AUTHORITY, NOT THE STARTER. A site stores its own, and
 * `GET /api/sites/{siteId}/theme` answers with it. `STARTER_THEME` is what a
 * site that has never customised resolves against, and it is the FALLBACK here
 * rather than the answer: handing an agent the starter's `#111827` for a site
 * whose heading token is rose would be a confident wrong colour, which is worse
 * than none. Every function here therefore takes the theme it should resolve
 * against, and callers say where it came from.
 */

/** Where a resolved value came from, so a caller can say how much to trust it. */
export type ThemeOrigin = 'site' | 'starter';

/** The preset this element type wears by default, or null. */
export function presetForType(type: string): string | null {
  return ELEMENT_PRESETS[type] ?? null;
}

/** The preset a NODE actually references — its own specials win over the default. */
export function presetIdOf(
  node: { data: { type: string }; specials?: Record<string, unknown> },
): string | null {
  const own = node.specials?.stylePreset;
  if (typeof own === 'string' && own) return own;
  return presetForType(node.data.type);
}

export function findPreset(theme: StarterTheme, id: string): StylePreset | null {
  return theme.presets.find((p) => p.id === id) ?? null;
}

/**
 * Flatten a `var(--wb-…)` chain down to something a person could read.
 *
 * The chain is real and three deep in the ordinary case: `icon-default` paints
 * `color: var(--wb-sc-heading, var(--wb-color-heading))` — a SCHEME role, whose
 * own value is a palette token, whose value is a hex. Reporting the raw string
 * answers "what does this icon paint" with a variable name, which is what the
 * node's style already failed to answer.
 *
 * The scheme consulted is the LIGHT one, because that is what `:root` declares;
 * dark mode re-points the same roles under `:root[data-wb-mode="dark"]` and is
 * a second answer rather than a correction to this one.
 *
 * A reference that resolves to nothing keeps its fallback, and a chain with no
 * fallback is returned verbatim: an unresolvable var is information (the token
 * was deleted, or the theme is older than the preset) and inventing a colour for
 * it would be the exact failure this module exists to prevent.
 */
/** `--wb-ts-<slug>-<suffix>` → the text-style prop it carries (schema theme.ts textStyleDecls). */
const TS_PROP: Record<string, string> = {
  family: 'fontFamily',
  size: 'fontSize',
  weight: 'fontWeight',
  style: 'fontStyle',
  'line-height': 'lineHeight',
  'letter-spacing': 'letterSpacing',
  transform: 'textTransform',
};

export function resolveVars(theme: StarterTheme, value: string, depth = 0): string {
  if (depth > 6 || !value.includes('var(')) return value;
  const m = /^var\(\s*(--wb-[a-zA-Z0-9-]+)\s*(?:,\s*([\s\S]+?)\s*)?\)$/.exec(value.trim());
  if (!m) return value;
  const [, name, fallback] = m;
  const scheme =
    theme.schemes.find((s) => s.id === theme.lightSchemeId) ?? theme.schemes[0] ?? null;

  let next: string | undefined;
  if (name.startsWith('--wb-ts-')) {
    // A text style DECLARES every prop, empty when unset (schema theme.ts
    // textStyleDecls), so for a slug the theme carries the fallback never applies:
    // an empty var is invalid at computed time and the element INHERITS. The
    // starter's styles name no family since web_builder 81d036721 — reporting the
    // `Inter` fallback there would tell an agent to write the very literal that
    // commit removed. `color` is composed (role/ref) and keeps the old reading.
    const rest = name.slice('--wb-ts-'.length);
    const ts = theme.textStyles.find((t) => rest.startsWith(`${t.slug}-`));
    const key = ts && TS_PROP[rest.slice(ts.slug.length + 1)];
    if (ts && key) {
      const v = (ts.base as Record<string, unknown> | undefined)?.[key];
      return typeof v === 'string' && v ? resolveVars(theme, v, depth + 1) : 'inherit';
    }
  }
  if (name.startsWith('--wb-sc-')) next = scheme?.roles?.[name.slice('--wb-sc-'.length)];
  else if (name.startsWith('--wb-color-')) {
    next = theme.colors.find((c) => c.id === name.slice('--wb-color-'.length))?.value;
  }

  if (next !== undefined) return resolveVars(theme, next, depth + 1);
  if (fallback !== undefined) return resolveVars(theme, fallback, depth + 1);
  return value;
}

/**
 * WHAT A NODE PAINTS BEHIND ITS CHILDREN (TTG gaps #64/#65). A picture — a
 * `backgroundImage` (gradient or photo), a `background` shorthand carrying one,
 * a scene or a video — has no single colour, so type on it is judged by nobody
 * here and its inverted ink must never be read as the page's. Otherwise the own
 * `backgroundColor`, else the PRESET's (`container-section` paints the section
 * ground, so a band with no literal is not "unknown" when the theme is read).
 * `literal` says the colour was authored on the node, not supplied by the theme.
 * Null: the node paints nothing; its parent's ground shows through.
 */
export type Ground = { picture: true } | { color: string; literal: boolean };

export function groundOf(
  node: { data: { type: string }; style?: Record<string, unknown>; config?: Record<string, unknown>; specials?: Record<string, unknown> },
  theme?: StarterTheme,
): Ground | null {
  const st = node.style ?? {};
  const cfg = node.config ?? {};
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const img = s(st.backgroundImage);
  const bg = s(st.background);
  if (
    (img && img !== 'none') ||
    /url\(|gradient\(/i.test(bg) ||
    s(cfg.backgroundSceneSource) ||
    s(cfg.backgroundVideoUrl)
  ) {
    return { picture: true };
  }
  const own = s(st.backgroundColor) || bg;
  if (own && own !== 'transparent') {
    return { color: theme ? resolveVars(theme, own) : own, literal: !own.includes('var(') };
  }
  // An OWN `transparent` overrides the preset's fill (TTG: header links on
  // button-default's #2e86ae read 2.28:1 while the page showed the bar's #eceef0).
  if (own || !theme) return null;
  const id = presetIdOf(node);
  const p = id ? s(findPreset(theme, id)?.base.backgroundColor) : '';
  return p && p !== 'transparent' ? { color: resolveVars(theme, p), literal: false } : null;
}

export interface PresetLayer {
  id: string;
  name: string;
  kind: string;
  /** The declarations this preset paints, with every var chain flattened. */
  paints: Record<string, string>;
  /** Keys the node overrides itself, so the preset's value never reaches the page. */
  overridden: string[];
  /** Where the theme came from — a starter answer is a guess about a live site. */
  from: ThemeOrigin;
  draft?: boolean;
}

/**
 * What a node's preset contributes, and which of it the node has already
 * overridden.
 *
 * `overridden` is the half that turns this from trivia into an answer: a caller
 * asking "what colour is this button" needs to know whether the preset's colour
 * is the one on the page or a value the node already replaced.
 */
export function presetLayer(
  theme: StarterTheme,
  from: ThemeOrigin,
  node: { data: { type: string }; style?: Record<string, unknown>; specials?: Record<string, unknown> },
): PresetLayer | null {
  const id = presetIdOf(node);
  if (!id) return null;
  const preset = findPreset(theme, id);
  // A node naming a preset the theme does not hold resolves to NOTHING and
  // renders unstyled — the failure THEME_VERSION 6 was bumped for. Say the id.
  if (!preset) {
    return {
      id,
      name: '(not in this theme)',
      kind: '',
      paints: {},
      overridden: [],
      from,
    };
  }
  const own = node.style ?? {};
  const paints: Record<string, string> = {};
  for (const [k, v] of Object.entries(preset.base)) paints[k] = resolveVars(theme, v);
  return {
    id: preset.id,
    name: preset.name,
    kind: preset.kind,
    paints,
    overridden: Object.keys(preset.base).filter((k) => own[k] !== undefined),
    from,
    ...(preset.draft ? { draft: true } : {}),
  };
}

/**
 * The note a caller gets when they are about to write a literal over a value the
 * preset already supplies.
 *
 * Said, never refused: overriding a preset is an ordinary, correct thing to do —
 * it is how one button on a page differs from the rest. What is NOT ordinary is
 * doing it without knowing, which detaches the node from the theme silently and
 * for good.
 */
export function detachNote(layer: PresetLayer, keys: string[], written: Record<string, unknown> = {}): string | null {
  // A THEME VARIABLE IS NOT A DETACHMENT (TTG gap #78): `var(--wb-color-primary)`
  // follows every palette change; only a literal freezes today's value.
  const themed = (k: string) => typeof written[k] === 'string' && (written[k] as string).trim().startsWith('var(--wb-');
  const clashes = keys.filter((k) => k in layer.paints && !layer.overridden.includes(k) && !themed(k));
  if (!clashes.length) return null;
  const shown = clashes.map((k) => `${k} (preset paints ${layer.paints[k]})`).join(', ');
  return (
    `This node wears the "${layer.id}" style preset, which already paints ${shown}. A value ` +
    'written on the node OUTRANKS the preset permanently, so this node stops following the ' +
    'theme for those keys — a later palette change will move every other node and not this ' +
    'one. That is the right call for a deliberate one-off and the wrong one for "make it match ' +
    'the page": to match, read the preset and reuse its value, or edit the preset through ' +
    'PUT /api/sites/{siteId}/theme.' +
    (layer.from === 'starter'
      ? ' NOTE: this site\'s own theme could not be read, so these are the STARTER values and ' +
        'may not be what the site actually paints.'
      : '')
  );
}

/**
 * THE SOURCE'S PALETTE, RESHAPED INTO WHAT THE THEME ENDPOINT PATCHES BY.
 *
 * `sb_import_site` reads a source page's own design once, as `SourceTokens`
 * (see `sourcetokens.ts`), and this is the bridge from that observation to
 * `sb_theme`'s own patch shape — `{colors, text_styles}` — the two fields
 * `PUT /api/sites/{siteId}/theme` is safe to send as a partial change.
 *
 * There is no vocabulary to translate: `SourceTokens.colors`'s keys (heading,
 * text, primary, muted, background) and `textStyles`'s keys (heading-1..6,
 * text-1..3) ARE this theme's own colour ids and text-style slugs — that is
 * the whole point of `sourcetokens.ts` clustering role assignment the way it
 * does. `radii` and `spacings` are dropped: the theme has no standalone token
 * for either, so P2 has nothing to patch them onto.
 */
export interface ThemePatch {
  colors: Record<string, string>;
  text_styles: Record<string, Record<string, string>>;
}

/**
 * Build the patch, or `null` when the source expressed neither a colour nor
 * a text style.
 *
 * `null` rather than `{colors: {}, text_styles: {}}` matters on THIS
 * endpoint specifically — it is a whole-document REPLACE with no history,
 * and an empty-looking patch is the shape that once let a live site lose its
 * entire palette with a 200 and nothing to restore from. Returning `null` is
 * what lets the caller send no request at all rather than an empty one.
 *
 * TWO FIELDS `SourceTokens.textStyles` CARRIES ARE NOT PATCHED HERE, DELIBERATELY:
 *
 * - `fontFamily` is a whole CSS stack (`Inter, "Segoe UI", ui-sans-serif,
 *   sans-serif`, or a bundler's `__Inter_e8ce0c, __Inter_Fallback_e8ce0c,
 *   sans-serif`) — `getComputedStyle` never hands back the bare registered
 *   name the starter's slots hold (`"Inter"`), so writing it stores a family
 *   the target site has no `@font-face` for, site-wide. This phase moves
 *   colours and a type SCALE only, which is what the docs promise; carrying
 *   a font is a later phase's decision.
 * - `lineHeight` is converted rather than dropped: `getComputedStyle` resolves
 *   it to px, and the starter's slots hold a PERCENTAGE
 *   (`"lineHeight": "130%"`) on purpose, alongside a `responsive.mobile`
 *   `fontSize` this patch never touches — a px value pins the desktop leading
 *   onto whatever the mobile size ends up being, which is a different font
 *   scale from a different site. `pctLineHeight` below re-derives the
 *   percentage against the SAME sample's own `fontSize`, so the ratio the
 *   source actually painted survives instead of one absolute number.
 */
function pctLineHeight(lineHeight: string, fontSize: string): string | undefined {
  const lh = parseFloat(lineHeight);
  const fs = parseFloat(fontSize);
  if (!lh || !fs) return undefined;
  return `${Math.round((lh / fs) * 100)}%`;
}

export function themePatchFor(tokens: SourceTokens): ThemePatch | null {
  const colors = { ...tokens.colors };
  const text_styles: Record<string, Record<string, string>> = {};
  for (const [slug, decls] of Object.entries(tokens.textStyles)) {
    const style: Record<string, string> = {};
    if (decls.fontSize) style.fontSize = decls.fontSize;
    if (decls.fontWeight) style.fontWeight = decls.fontWeight;
    if (decls.lineHeight && decls.fontSize) {
      const pct = pctLineHeight(decls.lineHeight, decls.fontSize);
      if (pct) style.lineHeight = pct;
    }
    if (Object.keys(style).length) text_styles[slug] = style;
  }
  if (Object.keys(colors).length === 0 && Object.keys(text_styles).length === 0) return null;
  return { colors, text_styles };
}

/** One field the patch moved, in `sb_theme`'s own reporting shape. */
export interface ThemeChange {
  what: string;
  from: string;
  to: string;
}

/** What `applyThemePatch` did, and what it could not do anything with. */
export interface ThemeApplyResult {
  /** The mutated theme, ready to send back as the PUT body — see `applyThemePatch`. */
  theme: StarterTheme;
  changes: ThemeChange[];
  /**
   * A colour id or text-style slug the patch named that this site's theme
   * does not carry — `colors.<id>` or `textStyles.<slug>`, matching the
   * `what` spelling in `changes` minus the property tail.
   *
   * SKIPPED rather than lost: the caller reports these alongside `changes`
   * rather than the write disappearing them, which is what happened before —
   * a miss here reached nobody.
   */
  skipped: string[];
}

/**
 * Apply a `ThemePatch` onto a `StarterTheme` and report what moved.
 *
 * CLONES ITS INPUT rather than mutating it, and returns the clone as
 * `.theme` — a caller sends THAT back as the PUT body, never the theme it
 * passed in. This used to be documented as the caller's responsibility
 * ("never the live document read by `siteTheme`'s cache") and that contract
 * was one call away from being forgotten: `siteTheme` caches `STARTER_THEME`
 * BY REFERENCE (`theme-fetch.ts`), so a caller that skipped the clone would
 * mutate the module-level constant itself, and every later site in the same
 * process would get a starter theme wearing some other site's palette. A
 * contract a caller can forget is one that will eventually be forgotten;
 * cloning here costs nothing and removes the way to get it wrong.
 *
 * Otherwise this is the same read-modify-write shape `sb_theme` itself
 * follows against this replace-only endpoint, kept as a pure, testable step
 * ahead of the actual PUT.
 *
 * Unlike `sb_theme`, an id or slug the theme does not carry is SKIPPED
 * rather than refused: every id and slug `themePatchFor` writes is one of
 * the theme's own five colour roles or nine text-style slugs — a CLOSED
 * vocabulary — so a miss here cannot be a typo. It can only mean this
 * particular site's theme has fewer roles or slugs than the starter's, and
 * refusing the WHOLE write over that one absence would throw away every
 * colour that DID match to punish the one that did not. So the miss is
 * named in `skipped` instead — the caller who sees four colours applied and
 * `muted` unmatched learns something true about their site.
 */
export function applyThemePatch(theme: StarterTheme, patch: ThemePatch): ThemeApplyResult {
  const draft = structuredClone(theme);
  const changes: ThemeChange[] = [];
  const skipped: string[] = [];
  for (const [id, value] of Object.entries(patch.colors)) {
    const token = draft.colors?.find((c) => c.id === id);
    if (!token) {
      skipped.push(`colors.${id}`);
      continue;
    }
    if (token.value === value) continue;
    changes.push({ what: `colors.${id}`, from: token.value, to: value });
    token.value = value;
  }
  for (const [slug, decls] of Object.entries(patch.text_styles)) {
    const style = draft.textStyles?.find((t) => t.slug === slug);
    if (!style) {
      skipped.push(`textStyles.${slug}`);
      continue;
    }
    style.base = style.base ?? {};
    for (const [prop, value] of Object.entries(decls)) {
      const before = style.base[prop];
      if (before === value) continue;
      changes.push({ what: `textStyles.${slug}.${prop}`, from: before ?? '(unset)', to: value });
      style.base[prop] = value;
    }
  }
  return { theme: draft, changes, skipped };
}

export { STARTER_THEME };

// ── Preset parts: validation ────────────────────────────────────────────────

const kebab = (k: string) => (k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

/** The deny family (presetParts.ts) that swallows `key`, or null. */
export function deniedFamily(kind: string, part: string, key: string): string | null {
  const k = kebab(key);
  for (const f of PRESET_PART_TABLE[kind]?.[part]?.deny ?? []) {
    if (k === f || k.startsWith(f === '--' ? '--' : `${f}-`)) return f;
  }
  return null;
}

/**
 * Every reason `parts` would save 200 and paint nothing on a `kind` preset: an
 * unknown part, a state the part has no selector for, a denied key. The platform
 * accepts all three (O17), so this is the only place they are caught.
 */
export function presetPartProblems(kind: string, parts: Record<string, unknown>): string[] {
  const table = PRESET_PART_TABLE[kind];
  const out: string[] = [];
  for (const [part, raw] of Object.entries(parts)) {
    const spec = table?.[part];
    if (!spec) {
      out.push(
        table
          ? `"${part}" is not a ${kind} part — its parts are ${Object.keys(table).join(', ')}`
          : `a ${kind} preset has no parts (part kinds: ${Object.keys(PRESET_PART_TABLE).join(', ')})`,
      );
      continue;
    }
    const isDecls = (v: unknown) =>
      !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'string');
    const r = raw as Record<string, unknown> | null;
    const bad =
      !r || typeof r !== 'object' ||
      Object.keys(r).some((k) => !['base', 'responsive', 'states'].includes(k)) ||
      (r.base !== undefined && !isDecls(r.base)) ||
      [r.responsive, r.states].some((m) => m !== undefined && (typeof m !== 'object' || !Object.values(m as object).every(isDecls)));
    if (bad) {
      out.push(`${kind}.${part} must be { base?, responsive?: {bp: decls}, states?: {hover|active: decls} } with string values`);
      continue;
    }
    const style = (raw ?? {}) as {
      base?: Record<string, string>;
      responsive?: Record<string, Record<string, string>>;
      states?: Record<string, Record<string, string>>;
    };
    const lanes: Array<[string, Record<string, string> | undefined]> = [
      ['base', style.base],
      ...Object.entries(style.responsive ?? {}).map(([bp, v]) => [`responsive.${bp}`, v] as [string, Record<string, string>]),
      ...Object.entries(style.states ?? {}).map(([st, v]) => [`states.${st}`, v] as [string, Record<string, string>]),
    ];
    for (const st of Object.keys(style.states ?? {})) {
      if (!spec.states.includes(st)) {
        out.push(`${kind}.${part} has no "${st}" state (it offers: ${spec.states.join(', ') || 'none'})`);
      }
    }
    for (const [lane, decls] of lanes) {
      for (const key of Object.keys(decls ?? {})) {
        const fam = deniedFamily(kind, part, key);
        if (fam) out.push(`${kind}.${part}.${lane}.${key} is denied (family "${fam}") — it never emits`);
      }
    }
  }
  return out;
}

/** A seed the kind does not take, or a word outside its vocabulary. */
export function presetSeedProblem(kind: string, seed: Record<string, Record<string, string>> | undefined): string | null {
  if (!seed) return null;
  const k = PRESET_SEED_KEYS[kind];
  if (!k) return `a ${kind} preset takes no seed (only: ${Object.keys(PRESET_SEED_KEYS).join(', ')})`;
  for (const [ns, keys] of Object.entries(seed)) {
    for (const [key, v] of Object.entries(keys ?? {})) {
      if (ns !== k.ns || key !== k.key) return `a ${kind} seed is ${k.ns}.${k.key} only, not ${ns}.${key}`;
      if (!k.values.includes(v)) return `${k.ns}.${k.key} must be one of ${k.values.join(', ')}`;
    }
  }
  return null;
}

// ── Applying a preset: the editor's strip rules (editor/src/theme/preset.ts) ──

type Lane = Record<string, unknown> | undefined;
export interface PresetNode {
  id: string;
  data: { type: string; parent?: string; nodes?: string[] };
  style?: Lane;
  config?: Lane;
  specials?: Lane;
  states?: States;
  responsive?: Record<string, { style?: Lane; config?: Lane; states?: States } | undefined>;
}
type States = Record<string, { style?: Lane } | undefined>;
type Bp = 'desktop' | 'laptop' | 'tablet' | 'mobile';
const BPS: Bp[] = ['desktop', 'laptop', 'tablet', 'mobile'];
const slotOf = (n: PresetNode, ns: 'style' | 'config', bp: Bp): Lane =>
  bp === 'desktop' ? n[ns] : n.responsive?.[bp]?.[ns];

/** One write the plan adds to sb_set's batch (`value` absent = unset; `seed_restore` puts a seed back). */
export interface StripWrite {
  id: string;
  namespace: 'style' | 'config';
  bp: Bp;
  key: string;
  value?: unknown;
  /** An interaction-state lane (satellite skins' hover/active). */
  state?: 'hover' | 'active';
  rule: 'fallback_skin' | 'button_seed' | 'satellite_seed' | 'host_seed' | 'retired_look' | 'seed_restore';
}

/** fieldSkinDeclarations' "equal to the fallback" test (schema/src/elements/fieldSkin.ts). */
function fallbackEqual(k: { unit: string; fallback: string }, raw: unknown): boolean {
  if (raw == null || raw === '') return false;
  const v = k.unit === 'px' ? `${Number(raw)}px` : k.unit === 'num' ? String(Number(raw)) : String(raw);
  if (k.unit !== '' && !Number.isFinite(Number(raw))) return false;
  return v === k.fallback;
}

/** fallbackSkinValuesToClear: a fallback-equal skin value on base or any slot. */
export function fallbackSkinValuesToClear(node: PresetNode): StripWrite[] {
  const knobs = PRESET_FALLBACK_KNOBS[node.data.type];
  if (!knobs) return [];
  const out: StripWrite[] = [];
  for (const bp of BPS) {
    const slot = slotOf(node, 'config', bp);
    if (!slot) continue;
    for (const k of knobs) {
      if (Object.hasOwn(slot, k.key) && fallbackEqual(k, slot[k.key])) {
        // NULL, not a delete (editor clearFallbackSkinValues): the key stays present to the
        // cascade, so a base pin still stops a narrower value falling back up to desktop.
        out.push({ id: node.id, namespace: 'config', bp, key: k.key, value: null, rule: 'fallback_skin' });
      }
    }
  }
  return out;
}

function formButtonPart(n: PresetNode): string | undefined {
  const t = FORM_BUTTON_PARTS.types;
  if (n.data.type === t.submit) return 'submit';
  if (n.data.type !== t.next) return undefined;
  return n.specials?.dir === 'prev' ? 'back' : 'next';
}

/** ownedFormNodes: descendants in THIS document, a nested form and its subtree excluded. */
function ownedFormNodes(form: PresetNode, get: (id: string) => PresetNode | undefined): PresetNode[] {
  const out: PresetNode[] = [];
  const seen = new Set([form.id]);
  const walk = (id: string) => {
    for (const kid of get(id)?.data.nodes ?? []) {
      if (seen.has(kid)) continue;
      seen.add(kid);
      const n = get(kid);
      if (!n || n.data.type === 'form') continue;
      out.push(n);
      walk(kid);
    }
  };
  walk(form.id);
  return out;
}

// RETIRED LOOK VALUES (editor preset.ts O31). The retired Form look / Menu look cards wrote a
// look's values onto the node itself. They are not seed-equal, so the strips would read them
// as the author's and a preset picked afterwards would look inert. A BASE-lane value equal to
// that key's value in ANY retired look is the look's and comes off on apply like a seed.
// Cost (the editor's, accepted): a value hand-set to exactly a retired look's value goes too.
type RetiredTable = Record<string, Array<string | number>>;
const isRetired = (table: RetiredTable | undefined, key: string, v: unknown): boolean =>
  v !== undefined && v !== null && v !== '' && !!table?.[key]?.includes(v as string);

/**
 * retiredFormValuesToClear: the base-lane config values a form and the choice controls it
 * owns hold that a retired look wrote — each becomes null (skipped by both emitters).
 */
export function retiredFormValuesToClear(
  form: PresetNode,
  get: (id: string) => PresetNode | undefined,
): StripWrite[] {
  if (form.data.type !== 'form') return [];
  const out: StripWrite[] = [];
  const scan = (n: PresetNode, table: RetiredTable | undefined) => {
    for (const key of Object.keys(table ?? {})) {
      if (isRetired(table, key, n.config?.[key])) {
        out.push({ id: n.id, namespace: 'config', bp: 'desktop', key, value: null, rule: 'retired_look' });
      }
    }
  };
  scan(form, RETIRED_LOOKS.formKnobs);
  for (const n of ownedFormNodes(form, get)) scan(n, RETIRED_LOOKS.control[n.data.type]);
  return out;
}

/**
 * seedEqualButtonValuesToClear + clearSeedButtonValues: a form button's own value
 * equal to its part's seed shadows the preset's part rule, so it leaves — base and
 * every slot up to the first author value; base keeps '' when a narrower slot keeps
 * its own. A retired form look's button value leaves the BASE lane the same way.
 * Hover: seed-equal and retired-look stateHover keys leave the map.
 */
export function seedEqualButtonValuesToClear(
  form: PresetNode,
  get: (id: string) => PresetNode | undefined,
): StripWrite[] {
  if (form.data.type !== 'form') return [];
  const out: StripWrite[] = [];
  for (const n of ownedFormNodes(form, get)) {
    const part = formButtonPart(n);
    if (!part) continue;
    const seed = FORM_BUTTON_PARTS.seeds[part];
    for (const key of new Set([...Object.keys(seed.style), ...Object.keys(RETIRED_LOOKS.buttonStyle)])) {
      const want: string | undefined = seed.style[key];
      const listed: Array<{ bp: Bp; look: boolean }> = [];
      let kept = false;
      let keptNarrow = false;
      for (const bp of BPS) {
        const v = slotOf(n, 'style', bp)?.[key];
        if (v === undefined || v === '') continue;
        const seedEqual = want !== undefined && v === want;
        const look = bp === 'desktop' && isRetired(RETIRED_LOOKS.buttonStyle, key, v);
        if (!kept && (seedEqual || look)) listed.push({ bp, look: !seedEqual });
        else {
          kept = true;
          if (bp !== 'desktop') keptNarrow = true;
        }
      }
      for (const { bp, look } of listed) {
        out.push({
          id: n.id, namespace: 'style', bp, key, rule: look ? 'retired_look' : 'button_seed',
          ...(bp === 'desktop' && keptNarrow ? { value: '' } : {}),
        });
      }
    }
    const hover = n.config?.stateHover as Record<string, unknown> | undefined;
    if (hover && typeof hover === 'object') {
      const left = { ...hover };
      for (const k of new Set([...Object.keys(seed.hover), ...Object.keys(RETIRED_LOOKS.buttonHover)])) {
        const v = hover[k];
        if ((Object.hasOwn(seed.hover, k) && v === seed.hover[k]) || isRetired(RETIRED_LOOKS.buttonHover, k, v)) {
          delete left[k];
        }
      }
      if (Object.keys(left).length !== Object.keys(hover).length) {
        out.push({
          id: n.id, namespace: 'config', bp: 'desktop', key: 'stateHover', rule: 'button_seed',
          ...(Object.keys(left).length ? { value: left } : {}),
        });
      }
    }
  }
  return out;
}

/**
 * seedMissingButtonValues: the seed keys a form's buttons LACK on the base lane (absent, or
 * the '' pin), with the seed to write back — for the moment the form stops wearing a look
 * publish can resolve; nothing else paints a cleared button. Base only.
 */
export function seedMissingButtonValues(
  form: PresetNode,
  get: (id: string) => PresetNode | undefined,
): StripWrite[] {
  if (form.data.type !== 'form') return [];
  return ownedFormNodes(form, get).flatMap((n) => {
    const part = formButtonPart(n);
    if (!part) return [];
    return Object.entries(FORM_BUTTON_PARTS.seeds[part].style)
      .filter(([k]) => n.style?.[k] === undefined || n.style[k] === '')
      .map(([key, value]): StripWrite => ({ id: n.id, namespace: 'style', bp: 'desktop', key, value, rule: 'seed_restore' }));
  });
}

/** The seed a preset of `kind` carries for a host key on one lane (schema hostSeedLanes), or undefined. */
export function hostSeedFor(kind: string, bp: string, key: string): string | undefined {
  const l = PRESET_HOST_SEEDS[kind];
  return bp === 'desktop' ? l?.base[key] : l?.responsive[bp]?.[key];
}

/** What a preset must say for the hand-over rules: its family and, for a host key, its lanes. */
type Wearer = { kind: string; base?: Record<string, string>; responsive?: Record<string, Record<string, string> | undefined> } | null | undefined;

/** The part family a host belongs to: its element's family (PART_SKIN's key), else its type. */
const partKindOf = (n: PresetNode): string => ELEMENT_PRESET_KINDS[n.data.type] ?? n.data.type;
/** The look a node wears by its own specials ('' / absent = none). */
const ownPreset = (n: PresetNode): string | undefined => {
  const v = n.specials?.stylePreset;
  return typeof v === 'string' && v !== '' ? v : undefined;
};

/** schema mergeNamespace / mergeStateNs at the BASE breakpoint: base, then the desktop slot,
 *  then narrower slots filling only keys still absent. */
function mergedAtBase(n: PresetNode, state?: SkinState): Record<string, unknown> {
  const lane = (h: { style?: Lane; states?: States } | undefined) => (state ? h?.states?.[state]?.style : h?.style);
  const out: Record<string, unknown> = { ...lane(n), ...lane(n.responsive?.desktop) };
  for (const bp of BPS.slice(1)) {
    for (const [k, v] of Object.entries(lane(n.responsive?.[bp]) ?? {})) if (!(k in out)) out[k] = v;
  }
  return out;
}

/** menuLooks.ts literalOf: a token's fallback is the literal the look wrote before tokens. */
const literalOf = (v: string) => v.replace(/^var\(--[\w-]+,\s*(.+)\)$/, '$1');

/**
 * wearsRetiredHostValue: is `own` the gap a retired Menu look wrote ON THIS NODE — does the
 * menu's link skin still wear that same look (schema activeMenuLook over menuLookStateOf at
 * the base breakpoint)? A bare 8px on a menu whose skin holds none of that look is the
 * author's and stays.
 */
function wearsRetiredHostValue(
  host: PresetNode,
  kind: string,
  key: string,
  own: unknown,
  get: (id: string) => PresetNode | undefined,
): boolean {
  if (!isRetired(RETIRED_LOOKS.host[kind], key, own)) return false;
  if (kind !== 'menu' || key !== 'gap') return false;
  const itemId = host.config?.menuItemId;
  const item = typeof itemId === 'string' ? get(itemId) : undefined;
  if (!item) return false;
  const { keys, looks, gapFallback } = RETIRED_LOOKS.menuLooks;
  const gap = mergedAtBase(host).gap;
  const actualGap = typeof gap === 'string' && gap ? gap : gapFallback;
  return looks.some(
    (look) =>
      (['default', 'hover', 'active'] as const).every((st) => {
        const actual = mergedAtBase(item, st === 'default' ? undefined : st);
        return keys[st].every((k) => {
          const want = look.item[st]?.[k];
          const got = actual[k] ?? undefined;
          return want === got || (want !== undefined && literalOf(want) === got);
        });
      }) && look.gap === actualGap,
  );
}

/** One key seededHostKeys hands over: a STYLE key, or a CONFIG key (`ns`) held when a look holds `cssVar`. */
export interface SeededHostKey {
  key: string;
  seeds: Partial<Record<Bp, string | number>>;
  alias?: string;
  ns?: 'config';
  cssVar?: string;
}

/**
 * seededHostKeys (editor theme/preset.ts): the host keys `host`'s family offers that it is
 * seeded with, per lane — its meta's, or a picker ROW's (ROW_SEEDS). A row whose `when` (base
 * config equality) or `has` (config keys present, non-empty) the node meets REPLACES the meta
 * seed of its keys; one with neither is an `alias`, taken off like the seed but never put back.
 * A row naming a picker SHAPE (`parent` / `children` / `childTypes` / `grandchildTypes`) counts
 * only on a node in that shape, read through `get` — REQUIRED: without it no node is in one,
 * and a price tile's leaf text (or the Product card's flush 0px) would silently not move.
 * Then the CONFIG lane: a CONFIG_LOOK_VARS key the family offers as a var, seeded by the
 * type's own meta config, per lane, in config units (barRadius 999).
 */
export function seededHostKeys(host: PresetNode, get: (id: string) => PresetNode | undefined): SeededHostKey[] {
  const kind = ELEMENT_PRESET_KINDS[host.data.type];
  if (!kind || !Object.hasOwn(PART_HOST_KEYS, kind)) return [];
  type Slot = { style?: Record<string, unknown>; config?: Record<string, unknown> };
  const d = ELEMENTS[host.data.type]?.defaults as (Slot & { responsive?: Record<string, Slot | undefined> }) | undefined;
  const meets = (n: PresetNode | undefined, want: Record<string, string>) =>
    !!n && n.data.type === host.data.type && Object.entries(want).every(([k, v]) => n.config?.[k] === v);
  const parent = host.data.parent ? get(host.data.parent) : undefined;
  const kids = (host.data.nodes ?? []).map((id) => get(id));
  const kidTypes = new Set(kids.map((k) => k?.data.type));
  const grandkidTypes = new Set(kids.flatMap((k) => (k?.data.nodes ?? []).map((id) => get(id)?.data.type)));
  const rows = (ROW_SEEDS[host.data.type] ?? []).filter(
    (r) =>
      (!r.when || meets(host, r.when)) &&
      (!r.has || r.has.every((k) => host.config?.[k] != null && host.config[k] !== '')) &&
      (!r.childTypes || r.childTypes.every((t) => kidTypes.has(t))) &&
      (!r.grandchildTypes || r.grandchildTypes.every((t) => grandkidTypes.has(t))) &&
      (!r.parent || meets(parent, r.parent)) &&
      (!r.children || (host.data.nodes ?? []).some((id) => meets(get(id), {}))),
  );
  const replaces = (r: (typeof rows)[number]) => !!(r.when || r.has);
  const out: SeededHostKey[] = [];
  for (const key of PART_HOST_KEYS[kind]) {
    const seeds: Partial<Record<Bp, string>> = {};
    const row = rows.find((r) => replaces(r) && Object.hasOwn(r.style, key));
    if (row) seeds.desktop = row.style[key];
    else
      for (const bp of BPS) {
        const v = (bp === 'desktop' ? d?.style : d?.responsive?.[bp]?.style)?.[key];
        if (typeof v === 'string' && v !== '') seeds[bp] = v;
      }
    const alias = rows.find((r) => !replaces(r) && Object.hasOwn(r.style, key))?.style[key];
    if (Object.keys(seeds).length || alias !== undefined) out.push({ key, seeds, ...(alias !== undefined ? { alias } : {}) });
  }
  for (const [key, look] of Object.entries(CONFIG_LOOK_VARS[host.data.type] ?? {})) {
    if (!PART_HOST_KEYS[kind].includes(look.var)) continue;
    const seeds: Partial<Record<Bp, string | number>> = {};
    for (const bp of BPS) {
      const v = (bp === 'desktop' ? d?.config : d?.responsive?.[bp]?.config)?.[key];
      if ((typeof v === 'string' && v !== '') || typeof v === 'number') seeds[bp] = v;
    }
    if (Object.keys(seeds).length) out.push({ key, seeds, ns: 'config', cssVar: look.var });
  }
  return out;
}

/** holdsKey: does `pr`, a preset of `kind`, hold `key` — any spelling of it (HOST_KEY_GROUPS:
 *  four corner longhands vs the shorthand) — on lane `bp`? PRESENT counts, '' included. */
function holdsKey(pr: Wearer, kind: string | undefined, bp: Bp, key: string): boolean {
  if (!pr || pr.kind !== kind) return false;
  const lane = (bp === 'desktop' ? pr.base : pr.responsive?.[bp]) ?? {};
  return [key, ...(HOST_KEY_GROUPS[key] ?? [])].some((k) => Object.hasOwn(lane, k));
}

const INHERITED = new Set(INHERITED_STYLE_KEYS);

/**
 * hostSeedWrites: the host-level half of satelliteSkinWrites. A host key the element (or its
 * picker row) seeds outranks any preset until it comes off, so it is handed over per LANE, and
 * only where the preset itself holds the key there:
 *  - `to` holds the key ('' counts: the author cleared it) → the host's own value leaves when
 *    it is the lane's seed, its row alias (base), or (base) a retired look's value the skin
 *    still wears; base becomes the '' pin when a narrower lane keeps a value that is not leaving;
 *  - otherwise, `from` held it → the seed goes back where it is missing.
 * A DIRECT child of the host's own type wearing no look (the price container's two leaves)
 * inherits the look's text, so its seeded INHERITED keys follow the same lanes. A host leaving
 * its own look under a same-type parent that wears one gets no inherited seed back (the
 * parent's look dresses it again — the dressed-leaf guard).
 */
function hostSeedWrites(host: PresetNode, from: Wearer, to: Wearer, get: (id: string) => PresetNode | undefined, edit: boolean): StripWrite[] {
  const kind = ELEMENT_PRESET_KINDS[host.data.type];
  const kids = (host.data.nodes ?? [])
    .map((id) => get(id))
    .filter((c): c is PresetNode => !!c && c.data.type === host.data.type && !ownPreset(c));
  const parent = host.data.parent ? get(host.data.parent) : undefined;
  const dressedAbove = !!parent && parent.data.type === host.data.type && !!ownPreset(parent);
  const inherited = (k: string) => INHERITED.has(k);
  return [
    ...nodeSeedWrites(host, kind, from, to, get, () => true, (k) => !(dressedAbove && inherited(k)), edit),
    ...kids.flatMap((c) => nodeSeedWrites(c, kind, from, to, get, inherited, inherited, edit)),
  ];
}

/** hostSeedWrites for ONE node: the seeded keys `keys` accepts, put back only where `restore` does.
 *  A CONFIG key is held when the look holds its var, read and written in config, and its base
 *  pin is NULL (a '' would reach an emitter as a value). On an `edit` only a (key, lane) whose
 *  HELD status changed is written (satelliteSkinWrites says why). */
function nodeSeedWrites(
  host: PresetNode,
  kind: string | undefined,
  from: Wearer,
  to: Wearer,
  get: (id: string) => PresetNode | undefined,
  keys: (key: string) => boolean,
  restore: (key: string) => boolean,
  edit: boolean,
): StripWrite[] {
  const out: StripWrite[] = [];
  for (const { key, seeds, alias, ns, cssVar } of seededHostKeys(host, get)) {
    if (!keys(key)) continue;
    const held = cssVar ?? key;
    const namespace = ns ?? 'style';
    const off = new Map<Bp, StripWrite['rule']>();
    for (const bp of BPS) {
      const seed = seeds[bp];
      const own = slotOf(host, namespace, bp)?.[key];
      if (edit && holdsKey(to, kind, bp, held) === holdsKey(from, kind, bp, held)) continue;
      if (holdsKey(to, kind, bp, held)) {
        const aliased = bp === 'desktop' && alias !== undefined && own === alias;
        if ((seed !== undefined && own === seed) || aliased) off.set(bp, 'host_seed');
        else if (!ns && bp === 'desktop' && wearsRetiredHostValue(host, kind!, key, own, get)) off.set(bp, 'retired_look');
      } else if (restore(key) && holdsKey(from, kind, bp, held) && seed !== undefined && (own === undefined || own === '' || own === null)) {
        out.push({ id: host.id, namespace, bp, key, value: seed, rule: 'seed_restore' });
      }
    }
    for (const [bp, rule] of off) {
      const narrowKept =
        bp === 'desktop' &&
        BPS.slice(1).some((b) => {
          const v = slotOf(host, namespace, b)?.[key];
          return ((typeof v === 'string' && v !== '') || typeof v === 'number') && !off.has(b);
        });
      out.push({ id: host.id, namespace, bp, key, rule, ...(narrowKept ? { value: ns ? null : '' } : {}) });
    }
  }
  return out;
}

type SkinState = 'hover' | 'active';
/** skinSeed: the satellite type's seed for one lane — its meta.defaults. */
function skinSeed(type: string, state: SkinState | undefined, bp: Bp): Lane {
  const d = ELEMENTS[type]?.defaults as
    | { style?: Lane; states?: States; responsive?: Record<string, { style?: Lane } | undefined> }
    | undefined;
  if (state) return bp === 'desktop' ? d?.states?.[state]?.style : undefined;
  return bp === 'desktop' ? d?.style : d?.responsive?.[bp]?.style;
}

/**
 * satelliteSkinWrites: the writes that move a host's satellite skin (found through
 * host.config[configKey]) from wearing `from` to wearing `to` (either may be absent:
 * first pick / clear). A host WEARS a part when its preset's KIND has it (PART_SKIN).
 *  - wearing → every key the part's controls offer leaves wherever the skin holds exactly
 *    its seed, and every value a retired look wrote leaves the base lane and the state
 *    lanes. Base becomes the '' pin when a narrower slot keeps its own; a narrower lane's
 *    seed stays under a wider author value.
 *  - was wearing, no longer → the seed goes back on in each lane that lacks it, under the
 *    same wider-author rule.
 * `kept` (clearing only) names the author values that still outrank the part.
 * The host's own seeded keys (the menu's gap, a star colour's config) follow through hostSeedWrites.
 *
 * `edit` — a Global Styles EDIT (or delete: `to` absent) of the look the host already wears
 * (editor theme store handOverWearers; sb_theme presets / preset_parts / preset_ops delete).
 * Only a (key, lane) whose HELD status the edit changed is written: a key the look GAINED takes
 * seed-equal values off, one it LOST puts the seed back, and a key held before and after is left
 * alone, so an author value typed equal to the seed survives an edit of another key. Part skins
 * are never written on an edit (a host wears a part because of its family, which no edit moves).
 */
export function satelliteSkinWrites(
  host: PresetNode,
  from: Wearer,
  to: Wearer,
  get: (id: string) => PresetNode | undefined,
  edit = false,
): { writes: StripWrite[]; kept: Array<{ id: string; keys: string[] }> } {
  const writes: StripWrite[] = [];
  const kept: Array<{ id: string; keys: string[] }> = [];
  for (const [part, spec] of Object.entries(PART_SKIN[partKindOf(host)] ?? {})) {
    const id = spec.configKey ? host.config?.[spec.configKey] : undefined;
    const n = typeof id === 'string' ? get(id) : undefined;
    if (!n) continue;
    const type = n.data.type;
    const wears = (pr: Wearer) => !!pr && !!PART_SKIN[pr.kind]?.[part];
    const clearing = wears(to);
    if (!clearing && !wears(from)) continue;
    if (edit && clearing === wears(from)) continue;
    const retired = RETIRED_LOOKS.skin[type];
    const authorKeys = new Set<string>();
    for (const key of new Set([...spec.keys, ...Object.values(retired ?? {}).flatMap((t) => Object.keys(t))])) {
      const isOffered = spec.keys.includes(key);
      let authorAbove = false;
      const rest = BPS.map((bp) => {
        const want = skinSeed(type, undefined, bp)?.[key];
        const own = slotOf(n, 'style', bp)?.[key];
        const look = bp === 'desktop' && isRetired(retired?.default, key, own);
        return { bp, want: typeof want === 'string' ? want : undefined, own, look };
      });
      for (const { bp, want, own, look } of rest) {
        const author = typeof own === 'string' && own !== '' && own !== want && !look;
        const under = bp !== 'desktop' && authorAbove;
        if (clearing) {
          const seedEqual = isOffered && want !== undefined && own === want;
          if ((seedEqual || look) && !under) {
            const narrowKept =
              bp === 'desktop' &&
              rest.some((r) => r.bp !== 'desktop' && typeof r.own === 'string' && r.own !== '' && r.own !== r.want);
            writes.push({
              id: n.id, namespace: 'style', bp, key, rule: seedEqual ? 'satellite_seed' : 'retired_look',
              ...(narrowKept ? { value: '' } : {}),
            });
          }
          if (author) authorKeys.add(key);
        } else if (want !== undefined && (own === undefined || own === '') && !under) {
          writes.push({ id: n.id, namespace: 'style', bp, key, value: want, rule: 'seed_restore' });
        }
        if (author) authorAbove = true;
      }
      for (const state of ['hover', 'active'] as const) {
        const seed = skinSeed(type, state, 'desktop')?.[key];
        const want = typeof seed === 'string' ? seed : undefined;
        const own = n.states?.[state]?.style?.[key];
        const seedEqual = isOffered && want !== undefined && own === want;
        if (clearing && (seedEqual || isRetired(retired?.[state], key, own))) {
          writes.push({ id: n.id, namespace: 'style', bp: 'desktop', key, state, rule: seedEqual ? 'satellite_seed' : 'retired_look' });
        } else if (!clearing && want !== undefined && (own === undefined || own === '')) {
          writes.push({ id: n.id, namespace: 'style', bp: 'desktop', key, state, value: want, rule: 'seed_restore' });
        }
      }
    }
    if (authorKeys.size) kept.push({ id: n.id, keys: [...authorKeys] });
  }
  writes.push(...hostSeedWrites(host, from, to, get, edit));
  return { writes, kept };
}

export interface PresetApplyPlan {
  writes: StripWrite[];
  /** Plain sentences the caller must read: what still paints and what to do. */
  notes: string[];
  /** Set when the look cannot be worn at all (wrong family): the caller writes NOTHING. */
  refused?: string;
}

/**
 * What applyPreset / clearPreset (editor/src/theme/preset.ts) would also write when `node`
 * starts wearing `presetId` ('' = the look is cleared). `theme` is the STORED theme, the
 * "server holds the preset" gate (O35); null = the read failed.
 *  - cleared → button seeds and satellite seeds go back (clearPreset, ungated);
 *  - held → fallback skin (first look only), satellite seeds, retired look values and
 *    button seeds come off;
 *  - not held → the look is worn in name only, which is "dropped" as far as publish knows:
 *    only the paint-neutral fallback strip runs, and seeds an earlier look took off go back;
 *  - theme unread → the fallback strip only; holding is unknown, so nothing else moves.
 */
export function presetApplyPlan(
  node: PresetNode,
  presetId: string,
  theme: StarterTheme | null,
  get: (id: string) => PresetNode | undefined,
): PresetApplyPlan {
  const notes: string[] = [];
  const writes: StripWrite[] = [];
  const own = node.specials?.stylePreset;
  const hadPreset = typeof own === 'string' && own !== '';
  // The look being left: the stored theme, which the server now composes every missing
  // starter into on read (web_builder 2cfb280a9); the starter table answers a look the read
  // could not supply, as the editor's load-time repair does.
  const byId = (p: { id: string }) => p.id === own;
  const from = hadPreset ? (theme?.presets?.find(byId) ?? STARTER_THEME.presets.find(byId)) : undefined;
  const done = () => {
    const seen = new Set<string>();
    const key = (w: StripWrite) => [w.id, w.namespace, w.bp, w.state ?? '', w.key].join('|');
    return { writes: writes.filter((w) => !seen.has(key(w)) && seen.add(key(w))), notes };
  };
  if (!presetId) {
    writes.push(...seedMissingButtonValues(node, get), ...satelliteSkinWrites(node, from, undefined, get).writes);
    if (!theme && hadPreset && !from && PART_SKIN[partKindOf(node)]) {
      notes.push(
        `This site's theme could not be read, so whether "${own}" dressed this ${node.data.type}'s skin is ` +
          'unknown and no skin seed was put back. Set a look again once sb_theme reads the theme.',
      );
    }
    return done();
  }
  if (!hadPreset) writes.push(...fallbackSkinValuesToClear(node));
  if (!theme) {
    notes.push(
      "This site's theme could not be read, so no seed value was cleared and the look may not paint. " +
        'Set stylePreset again once sb_theme reads the theme.',
    );
    return done();
  }
  const to = theme.presets?.find((p) => p.id === presetId);
  const sat = satelliteSkinWrites(node, from, to, get);
  writes.push(...sat.writes);
  if (!to) {
    writes.push(...seedMissingButtonValues(node, get));
    notes.push(
      `"${presetId}" is not in this site's STORED theme, so it is worn in name only: nothing paints ` +
        "and no seed value was cleared. Every seed key a form button lacks on base (including a '' pin) " +
        'and every skin or gap seed an earlier look had taken off was written back. ' +
        'Create it with sb_theme create_presets first, then set it again.',
    );
    return done();
  }
  // A look of ANOTHER family is never valid on this node (the editor's picker cannot produce
  // it), and stripping for it would undress the node for a preset that paints nothing there.
  const family: string | undefined = ELEMENT_PRESET_KINDS[node.data.type];
  if (family && to.kind !== family) {
    return {
      writes: [],
      notes: [],
      refused: `"${presetId}" is a ${to.kind} look and ${node.id} is a ${node.data.type}, which wears ${family} looks only`,
    };
  }
  writes.push(...retiredFormValuesToClear(node, get));
  if (node.data.type === 'form') {
    if (node.specials?.formId) {
      notes.push(
        'This is a form PLACEMENT: its fields and buttons live in the form document, so their seed ' +
          'values were not cleared here. A placement normally carries NO stylePreset — it follows the ' +
          "form's own look (set it on the form document root with sb_form); unset it to follow the form.",
      );
    } else writes.push(...seedEqualButtonValuesToClear(node, get));
  }
  if (sat.kept.length) {
    notes.push(
      "These skin nodes keep author values, which outrank the preset's parts: " +
        sat.kept.map((s) => `${s.id} (${s.keys.join(', ')})`).join('; ') +
        ' — unset those style keys with sb_set (every breakpoint) if the part should paint.',
    );
  }
  return done();
}

// ── Saving a node's look as a preset: editor createPresetFromNode ─────────────────

/** One node write a save-as-look makes (`value` absent = delete). `slot` = the node's own
 *  responsive.desktop lane (an MCP-written node has one; the editor's never does). */
export interface NodeWrite {
  id: string;
  ns: 'style' | 'config' | 'specials';
  key: string;
  bp: Bp;
  state?: 'hover' | 'active';
  value?: unknown;
  slot?: true;
}

/** schema mergeNamespace at `bp`: base ⊕ wider-or-equal slots, then narrower slots fill what
 *  is still unset. (`config.hidden` does not cascade; no knob or style key here is it.) */
function merged(n: PresetNode, ns: 'style' | 'config', bp: Bp): Record<string, unknown> {
  const out: Record<string, unknown> = { ...n[ns] };
  const at = BPS.indexOf(bp);
  BPS.forEach((b, i) => {
    if (i <= at) Object.assign(out, n.responsive?.[b]?.[ns]);
  });
  for (const b of BPS.slice(at + 1)) {
    for (const [k, v] of Object.entries(n.responsive?.[b]?.[ns] ?? {})) if (!(k in out)) out[k] = v;
  }
  return out;
}

// ── A form's look is its FIELD SKIN: config knobs → --wb-field-* vars ────────────
type SkinKnob = (typeof PRESET_SKIN_KNOBS)[string][number];

/** schema fieldSkinDeclarations: `--var:value` per knob the config sets; a fallback-equal
 *  value is skipped unless `keep` (the form wears a look); an enum writes its cell's text. */
function skinDeclarations(cfg: Record<string, unknown>, knobs: readonly SkinKnob[], keep = false): string[] {
  const out: string[] = [];
  for (const k of knobs) {
    const raw = cfg[k.key];
    if (raw == null || raw === '') continue;
    if (k.unit === 'enum') {
      if (typeof raw === 'string' && k.values && Object.hasOwn(k.values, raw)) out.push(`${k.cssVar}:${k.values[raw]}`);
      continue;
    }
    const value = k.unit === 'px' ? `${Number(raw)}px` : k.unit === 'num' ? String(Number(raw)) : String(raw);
    if (value === k.fallback && !keep) continue;
    if (k.unit !== '' && !Number.isFinite(Number(raw))) continue;
    out.push(`${k.cssVar}:${value}`);
  }
  return out;
}

/** editor skinPairs: one config slot as preset pairs, and the config keys that produced one. */
function skinPairs(cfg: Record<string, unknown> | undefined, knobs: readonly SkinKnob[], keep: boolean) {
  const vars: Record<string, string> = {};
  const keys: string[] = [];
  for (const k of cfg ? knobs : []) {
    const [decl] = skinDeclarations(cfg!, [k], keep);
    if (!decl) continue;
    const i = decl.indexOf(':');
    vars[decl.slice(0, i)] = decl.slice(i + 1);
    if (!keys.includes(k.key)) keys.push(k.key);
  }
  return { vars, keys };
}

/** editor withoutFallbackPins: a fallback-equal BASE value with a narrower override is a pin
 *  (it held the narrow value narrow), read as null — not as the author's look. */
function withoutFallbackPins(node: PresetNode, knobs: readonly SkinKnob[]): PresetNode {
  const base = node.config;
  if (!base) return node;
  let cfg: Record<string, unknown> | undefined;
  for (const k of knobs) {
    if (k.unit === 'enum' || !Object.hasOwn(base, k.key) || base[k.key] == null) continue;
    const one = { [k.key]: base[k.key] };
    if (skinDeclarations(one, [k]).length || !skinDeclarations(one, [k], true).length) continue;
    if (!BPS.slice(1).some((b) => node.responsive?.[b]?.config?.[k.key] != null)) continue;
    (cfg ??= { ...base })[k.key] = null;
  }
  return cfg ? { ...node, config: cfg } : node;
}

/** editor skinLanesOf: what the skin PAINTED, per lane, from the MERGED config — a narrower lane
 *  only where it differs, and a var the lane above set but this one does not is `inherit`. */
function skinLanesOf(node: PresetNode, knobs: readonly SkinKnob[], keep: boolean): Partial<Record<Bp, Record<string, string>>> {
  const out: Partial<Record<Bp, Record<string, string>>> = {};
  let above: Record<string, string> = {};
  for (const bp of BPS) {
    const cur = skinPairs(merged(node, 'config', bp), knobs, keep).vars;
    const lane: Record<string, string> = {};
    for (const [k, v] of Object.entries(cur)) if (above[k] !== v) lane[k] = v;
    for (const [k, v] of Object.entries(above)) if (!(k in cur) && v !== 'inherit') lane[k] = 'inherit';
    if (Object.keys(lane).length) out[bp] = lane;
    above = { ...above, ...lane };
  }
  return out;
}

const kebabOf = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** schema configLookCss: a config look value as the CSS its var holds (`999` → `999px`), or undefined. */
function configLookCss(value: unknown, unit?: string): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return `${value}${unit ?? ''}`;
  if (typeof value !== 'string' || value === '') return undefined;
  return unit && /^-?\d*\.?\d+$/.test(value) ? `${value}${unit}` : value;
}

/**
 * editor configLookLanes: the node's CONFIG looks (CONFIG_LOOK_VARS — a star colour, a bar's
 * fill, a countdown's box) as preset lanes: per raw lane, the var each held key paints through
 * and the config keys that produced one; null pins stay. A family whose claimers spell one key
 * through different vars (progress: `--wb-fsb-track` / `--fsp-track`) gets every spelling it
 * offers, so a look saved from one bar dresses the other. An MCP-written node's
 * responsive.desktop slot is its base lane too (`slot`), as for style.
 */
function configLookLanes(node: PresetNode, offered: ReadonlySet<string> | undefined) {
  const admits = (v: string | undefined): v is string => !!v && (!offered || offered.has(v));
  const spellings = (key: string) => new Set(Object.values(CONFIG_LOOK_VARS).map((m) => m[key]?.var).filter(admits));
  const looks = Object.entries(CONFIG_LOOK_VARS[node.data.type] ?? {})
    .filter(([, v]) => admits(v.var))
    .map(([key, v]) => [key, v.unit, spellings(key)] as const);
  const out: Partial<Record<Bp, { vars: Record<string, string>; keys: Array<{ key: string; slot?: true }> }>> = {};
  const lanes: Array<[Bp, Lane, true?]> = [
    ['desktop', node.config],
    ['desktop', node.responsive?.desktop?.config, true],
    ...BPS.slice(1).map((bp): [Bp, Lane] => [bp, node.responsive?.[bp]?.config]),
  ];
  for (const [bp, own, slot] of lanes) {
    for (const [key, unit, vars] of looks) {
      const css = configLookCss(own?.[key], unit);
      if (css === undefined) continue;
      const lane = (out[bp] ??= { vars: {}, keys: [] });
      for (const v of vars) lane.vars[v] = css;
      lane.keys.push({ key, ...(slot ? { slot } : {}) });
    }
  }
  return out;
}

/**
 * createPresetFromNode (editor theme/preset.ts), as data: the preset a node's look becomes and
 * the node writes that make the move render-neutral. The node's own style keys the family
 * offers (PART_HOST_KEYS; every key for a family with no list) move into base / responsive, its
 * base hover moves into states.hover (HOVER_CARRY), and a multi-part host's satellite skin
 * moves into parts (merged lanes, a narrower lane only where it differs; hover / active from
 * the base lane) — never a key the part denies or a structural one. Then the node wears it.
 * A form's look is its FIELD SKIN (config knobs → --wb-field-* vars), lifted lane by lane through
 * the emitter as the editor does; a placement (specials.formId) then wears the saved look itself.
 * Refused: an element with no look family. (sb_theme also refuses a node already wearing a held
 * look of its family — the editor offers Save as style only on a node with none.)
 */
export function presetFromNode(
  node: PresetNode,
  get: (id: string) => PresetNode | undefined,
  id: string,
  name: string,
): { preset: StylePreset; writes: NodeWrite[] } | { refused: string } {
  const type = node.data.type;
  const kind = ELEMENT_PRESET_KINDS[type];
  if (!kind) return { refused: `${node.id} is a ${type}, which takes no look family — nothing to save it as` };
  // A PRESET-AWARE SKIN (the form) is a look made of --wb-field-* vars: its family offers only
  // those, so no style key moves and its skin knobs are lifted through the emitter instead.
  const knobs = PRESET_SKIN_KNOBS[type] ?? [];
  const offered = Object.hasOwn(PRESET_SKIN_KNOBS, type)
    ? new Set(knobs.map((k) => k.cssVar))
    : Object.hasOwn(PART_HOST_KEYS, kind)
      ? new Set(PART_HOST_KEYS[kind])
      : undefined;
  const moves = (k: string) => !offered || offered.has(k);
  const keep = knobs.length > 0 && ownPreset(node) !== undefined;
  const skinLanes = knobs.length ? skinLanesOf(keep ? withoutFallbackPins(node, knobs) : node, knobs, keep) : {};
  // A CONFIG look moves into the var(s) the family offers, every lane the node holds, and off it.
  const configLanes = configLookLanes(node, offered);
  const writes: NodeWrite[] = [];
  const base: Record<string, string> = {};
  for (const [k, v] of Object.entries(node.style ?? {})) if (moves(k)) base[k] = v as string;
  const preset: StylePreset = { id, name, kind, base: { ...base, ...(skinLanes.desktop ?? {}), ...(configLanes.desktop?.vars ?? {}) } };
  for (const [bp, lane] of Object.entries(configLanes) as Array<[Bp, NonNullable<(typeof configLanes)[Bp]>]>) {
    for (const k of lane.keys) writes.push({ id: node.id, ns: 'config', key: k.key, bp, ...(k.slot ? { slot: true as const } : {}) });
  }
  for (const k of Object.keys(base)) writes.push({ id: node.id, ns: 'style', key: k, bp: 'desktop' });
  for (const k of skinPairs(node.config, knobs, keep).keys) writes.push({ id: node.id, ns: 'config', key: k, bp: 'desktop' });
  // The theme store's updatePresetStyle: '' resets a host-seeded key to its seed, else deletes.
  const setLane = (key: string, value: string, bp: Bp) => {
    const target = bp === 'desktop' ? preset.base : ((preset.responsive ??= {})[bp] ??= {});
    const seed = hostSeedFor(kind, bp, key);
    if (value === '' && seed !== undefined) target[key] = seed;
    else if (value === '') delete target[key];
    else target[key] = value;
  };
  for (const [bp, lane] of Object.entries(configLanes) as Array<[Bp, { vars: Record<string, string> }]>) {
    if (bp !== 'desktop') for (const [k, v] of Object.entries(lane.vars)) setLane(k, v, bp);
  }
  for (const [bp, vars] of Object.entries(skinLanes) as Array<[Bp, Record<string, string>]>) {
    if (bp !== 'desktop') for (const [k, v] of Object.entries(vars)) setLane(k, v, bp);
  }
  for (const [bp, slot] of Object.entries(node.responsive ?? {}) as Array<[Bp, { style?: Lane; config?: Lane } | undefined]>) {
    const at = bp === 'desktop' ? { slot: true as const } : {};
    for (const [k, v] of Object.entries(slot?.style ?? {})) {
      if (!moves(k)) continue;
      setLane(k, v as string, bp);
      writes.push({ id: node.id, ns: 'style', key: k, bp, ...at });
    }
    for (const k of skinPairs(slot?.config, knobs, keep).keys) writes.push({ id: node.id, ns: 'config', key: k, bp, ...at });
  }
  const hover: Record<string, string> = {};
  if (HOVER_CARRY[type] === 'flat') {
    const map = node.config?.stateHover;
    const entries = map && typeof map === 'object' ? Object.entries(map).filter(([, v]) => typeof v === 'string' || typeof v === 'number') : [];
    for (const [k, v] of entries) hover[k] = String(v);
    if (entries.length) writes.push({ id: node.id, ns: 'config', key: 'stateHover', bp: 'desktop' });
  } else if (HOVER_CARRY[type] === 'node') {
    for (const [k, v] of Object.entries(node.states?.hover?.style ?? {})) {
      if (typeof v !== 'string' && typeof v !== 'number') continue;
      hover[k] = String(v);
      writes.push({ id: node.id, ns: 'style', key: k, bp: 'desktop', state: 'hover' });
    }
  }
  if (Object.keys(hover).length) preset.states = { hover };
  // carrySatelliteSkin: one skin node per part (the host's satellite config key).
  for (const [part, spec] of Object.entries(PART_SKIN[kind] ?? {})) {
    const skinId = node.config?.[spec.configKey];
    const skin = typeof skinId === 'string' ? get(skinId) : undefined;
    if (!skin) continue;
    const off = new Set([...PART_STRUCTURAL_KEYS, ...(PRESET_PART_TABLE[kind]?.[part]?.deny ?? [])].map(kebabOf));
    const put = (key: string, v: string, state: 'default' | 'hover' | 'active', bp: Bp) => {
      const p = ((preset.parts ??= {})[part] ??= { base: {} });
      const target = state !== 'default' ? ((p.states ??= {})[state] ??= {}) : bp === 'desktop' ? p.base : ((p.responsive ??= {})[bp] ??= {});
      target[key] = v;
    };
    for (const key of spec.keys) {
      if (off.has(kebabOf(key))) continue;
      const lanes = BPS.map((bp) => merged(skin, 'style', bp)[key]);
      let above: unknown;
      BPS.forEach((bp, i) => {
        const v = lanes[i];
        if (typeof v === 'string' && v !== '' && v !== above) put(key, v, 'default', bp);
        above = typeof v === 'string' ? v : above;
        if (slotOf(skin, 'style', bp)?.[key] !== undefined) writes.push({ id: skin.id, ns: 'style', key, bp });
      });
      for (const state of ['hover', 'active'] as const) {
        const v = skin.states?.[state]?.style?.[key];
        if (typeof v !== 'string' || v === '') continue;
        put(key, v, state, 'desktop');
        writes.push({ id: skin.id, ns: 'style', key, bp: 'desktop', state });
      }
    }
  }
  // clearFallbackSkinValues + clearSeedButtonValues, on the node as the writes above left it.
  if (knobs.length) {
    const after: PresetNode = structuredClone(node);
    for (const w of writes) {
      if (w.ns !== 'config' || w.id !== node.id) continue;
      const slot = w.bp === 'desktop' && !w.slot ? after.config : after.responsive?.[w.bp]?.config;
      if (slot) delete slot[w.key];
    }
    if (!ownPreset(after)) {
      for (const f of fallbackSkinValuesToClear(after)) writes.push({ id: f.id, ns: 'config', key: f.key, bp: f.bp, value: null });
    }
  }
  for (const b of seedEqualButtonValuesToClear(node, get)) {
    writes.push({ id: b.id, ns: b.namespace, key: b.key, bp: b.bp, ...(b.value !== undefined ? { value: b.value } : {}) });
  }
  writes.push({ id: node.id, ns: 'specials', key: 'stylePreset', bp: 'desktop', value: id });
  return { preset, writes };
}

