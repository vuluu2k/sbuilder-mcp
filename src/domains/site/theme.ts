import {
  ELEMENT_PRESETS,
  FORM_BUTTON_PARTS,
  PART_SKIN,
  PRESET_FALLBACK_KNOBS,
  PRESET_PART_TABLE,
  PRESET_SEED_KEYS,
  STARTER_THEME,
} from '../../catalog/theme.generated.js';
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
  responsive?: Record<string, { style?: Lane; config?: Lane } | undefined>;
}
type Bp = 'desktop' | 'laptop' | 'tablet' | 'mobile';
const BPS: Bp[] = ['desktop', 'laptop', 'tablet', 'mobile'];
const slotOf = (n: PresetNode, ns: 'style' | 'config', bp: Bp): Lane =>
  bp === 'desktop' ? n[ns] : n.responsive?.[bp]?.[ns];

/** One write the strip adds to sb_set's batch (`value` absent = unset). */
export interface StripWrite {
  id: string;
  namespace: 'style' | 'config';
  bp: Bp;
  key: string;
  value?: unknown;
  /** An interaction-state lane (satellite skins' hover/active). */
  state?: 'hover' | 'active';
  rule: 'fallback_skin' | 'button_seed' | 'satellite_seed';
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

/**
 * seedEqualButtonValuesToClear + clearSeedButtonValues: a form button's own value
 * equal to its part's seed shadows the preset's part rule, so it leaves — base and
 * every slot up to the first author value; base keeps '' when a narrower slot keeps
 * its own. Hover: seed-equal stateHover keys leave the map.
 * ponytail: retired FORM_LOOKS values are NOT stripped here (see the sb_set note).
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
    for (const [key, want] of Object.entries(seed.style)) {
      const listed: Bp[] = [];
      let kept = false;
      let keptNarrow = false;
      for (const bp of BPS) {
        const v = slotOf(n, 'style', bp)?.[key];
        if (v === undefined || v === '') continue;
        if (!kept && v === want) listed.push(bp);
        else {
          kept = true;
          if (bp !== 'desktop') keptNarrow = true;
        }
      }
      for (const bp of listed) {
        out.push({
          id: n.id, namespace: 'style', bp, key, rule: 'button_seed',
          ...(bp === 'desktop' && keptNarrow ? { value: '' } : {}),
        });
      }
    }
    const hover = n.config?.stateHover as Record<string, unknown> | undefined;
    if (hover && typeof hover === 'object') {
      const left = { ...hover };
      for (const [k, v] of Object.entries(seed.hover)) if (hover[k] === v) delete left[k];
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
 * satelliteSkinWrites, the CLEARING direction: when the new preset has the part,
 * a skin satellite (found through host.config[configKey]) gives up every
 * SEED-equal value of the keys the part's controls offer — base, each slot up to
 * the first author value, and the hover/active state at base — so the part paints.
 * Author values stay and are returned as `kept` for the note.
 * ponytail: the restore direction (wearing a part-less preset after a part one)
 * and retired MENU_LOOKS values are not ported; the sb_set note says so.
 */
export function satelliteSkinWrites(
  host: PresetNode,
  kind: string,
  get: (id: string) => PresetNode | undefined,
): { writes: StripWrite[]; kept: Array<{ id: string; keys: string[] }> } {
  const writes: StripWrite[] = [];
  const kept: Array<{ id: string; keys: string[] }> = [];
  if (kind !== host.data.type) return { writes, kept };
  for (const spec of Object.values(PART_SKIN[kind] ?? {})) {
    const id = spec.configKey ? host.config?.[spec.configKey] : undefined;
    const n = typeof id === 'string' ? get(id) : undefined;
    if (!n) continue;
    const authorKeys = new Set<string>();
    for (const key of spec.keys) {
      let authorAbove = false;
      const rest = BPS.map((bp) => {
        const w = bp === 'desktop' ? spec.seed.base[key] : spec.seed.responsive?.[bp]?.[key];
        return { bp, want: typeof w === 'string' ? w : undefined, own: slotOf(n, 'style', bp)?.[key] };
      });
      for (const { bp, want, own } of rest) {
        const author = typeof own === 'string' && own !== '' && own !== want;
        if (want !== undefined && own === want && !(bp !== 'desktop' && authorAbove)) {
          const narrowKept =
            bp === 'desktop' &&
            rest.some((r) => r.bp !== 'desktop' && typeof r.own === 'string' && r.own !== '' && r.own !== r.want);
          writes.push({
            id: n.id, namespace: 'style', bp, key, rule: 'satellite_seed',
            ...(narrowKept ? { value: '' } : {}),
          });
        }
        if (author) {
          authorAbove = true;
          authorKeys.add(key);
        }
      }
      const states = (n as { states?: Record<string, { style?: Lane } | undefined> }).states;
      for (const st of ['hover', 'active'] as const) {
        const want = spec.seed.states?.[st]?.[key];
        const own = states?.[st]?.style?.[key];
        if (want !== undefined && own === want) {
          writes.push({ id: n.id, namespace: 'style', bp: 'desktop', key, state: st, rule: 'satellite_seed' });
        }
      }
    }
    if (authorKeys.size) kept.push({ id: n.id, keys: [...authorKeys] });
  }
  return { writes, kept };
}

export interface PresetApplyPlan {
  writes: StripWrite[];
  /** Plain sentences the caller must read: what still paints and what to do. */
  notes: string[];
}

/**
 * What applyPreset (editor/src/theme/preset.ts) would also write when `node`
 * starts wearing `presetId`. `held` is the "server holds the preset" gate (O35):
 * the stored theme (GET theme) carries the id. Not held → only the fallback-skin
 * strip runs (ungated in the editor too) and the note says the preset is worn in
 * name only.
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
  // Clearing a look (stylePreset '') runs no strip — the editor's clearPreset never does.
  if (!presetId) return { writes, notes };
  if (!hadPreset) writes.push(...fallbackSkinValuesToClear(node));
  const preset = theme?.presets?.find((p) => p.id === presetId) ?? null;
  if (!preset) {
    notes.push(
      theme
        ? `"${presetId}" is not in this site's STORED theme, so it is worn in name only: nothing paints ` +
            'and no seed value was cleared. Create it with sb_theme create_presets first, then set it again.'
        : "This site's theme could not be read, so no seed value was cleared and the look may not paint. " +
            'Set stylePreset again once sb_theme reads the theme.',
    );
    return { writes, notes };
  }
  if (node.data.type === 'form') {
    if (node.specials?.formId) {
      notes.push(
        'This is a form PLACEMENT: its fields and buttons live in the form document, so their seed ' +
          'values were not cleared here. A placement normally carries NO stylePreset — it follows the ' +
          "form's own look (set it on the form document root with sb_form); unset it to follow the form.",
      );
    } else writes.push(...seedEqualButtonValuesToClear(node, get));
  }
  const sat = satelliteSkinWrites(node, preset.kind, get);
  writes.push(...sat.writes);
  if (sat.kept.length) {
    notes.push(
      "These skin nodes keep author values, which outrank the preset's parts: " +
        sat.kept.map((s) => `${s.id} (${s.keys.join(', ')})`).join('; ') +
        ' — unset those style keys with sb_set (every breakpoint) if the part should paint.',
    );
  }
  if (node.data.type === 'form' || preset.kind === 'menu') {
    notes.push(
      'Values left by a RETIRED form/menu look (the old Form look / Menu look cards) are not ' +
        'cleared by this server; if the node still looks unchanged, unset its skin keys.',
    );
  }
  return { writes, notes };
}
