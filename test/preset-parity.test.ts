import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  presetApplyPlan,
  presetFromNode,
  satelliteSkinWrites,
  seededHostKeys,
  type PresetNode,
  type StripWrite,
} from '../src/domains/site/theme.js';
import { ELEMENT_PRESET_KINDS, HOST_SEED_KEYS, STARTER_THEME } from '../src/catalog/theme.generated.js';
import type { StarterTheme, StylePreset } from '../src/catalog/theme-types.js';

/**
 * PARITY WITH THE EDITOR, on the editor's own trees (web_builder 2cfb280a9, wave 2).
 *
 * `preset-parity.generated.json` is written by `npm run codegen`, which runs the EDITOR's
 * satelliteSkinWrites / createPresetFromNode on the picker's real trees (the price tile, the
 * Product card's price, every satellite row, a bare node of every other claimer) — never this
 * port. Each hand-over case is a sequence of picks applied in place, so a later step sees what
 * the earlier one left; the port must produce the very same writes at every step.
 */

type Tree = { rootId: string; nodes: Record<string, PresetNode> };
type EditorWrite = { nodeId: string; bp: string; key: string; value?: string; state?: string };
type Look = StylePreset;
type Step = { wearer: string; from?: string | Look; to?: string | Look; writes: EditorWrite[] };
const F = JSON.parse(readFileSync(new URL('./preset-parity.generated.json', import.meta.url), 'utf8')) as {
  handover: { shapes: Record<string, Tree>; cases: Array<{ name: string; shape: string; steps: Step[] }> };
  fromNode: Array<{ name: string; kind: string; node: string; tree: Tree; preset: StylePreset; writes: Array<Record<string, unknown>> }>;
};
const looks = new Map(STARTER_THEME.presets.map((p) => [p.id, p]));
const lookOf = (l: string | Look | undefined) => (typeof l === 'string' ? looks.get(l) : l);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const sorted = (ws: Array<Record<string, unknown>>) => ws.map((w) => JSON.stringify(w, Object.keys(w).sort())).sort();
const asEditor = (w: StripWrite): EditorWrite => ({
  nodeId: w.id,
  bp: w.bp,
  key: w.key,
  ...(w.value !== undefined ? { value: w.value as string } : {}),
  ...(w.state ? { state: w.state } : {}),
});

/** applySkinWritesInPlace (editor): '' and seeds are written, an absent value deletes. */
function apply(tree: Tree, writes: EditorWrite[]): void {
  for (const w of writes) {
    const n = tree.nodes[w.nodeId] as PresetNode & { states?: Record<string, { style?: Record<string, unknown> }> };
    const slot = (w.bp === 'desktop' ? n : ((n.responsive ??= {})[w.bp] ??= {})) as {
      style?: Record<string, unknown>;
      states?: Record<string, { style?: Record<string, unknown> }>;
    };
    const holder = w.state ? ((slot.states ??= {})[w.state] ??= {}) : slot;
    const style = (holder.style ??= {});
    if (w.value === undefined) delete style[w.key];
    else style[w.key] = w.value;
  }
}

describe('fixture liveness (read the fixture, not the assertion)', () => {
  it('covers every wave-2 claimer, both price shapes and the Product card, with real writes', () => {
    const wave2 = Object.entries(ELEMENT_PRESET_KINDS).filter(([, k]) => ['badge', 'card', 'overlay', 'price', 'variants', 'quantity'].includes(k));
    expect(wave2.length, 'the families claim elements').toBeGreaterThanOrEqual(10);
    for (const [type] of wave2) expect(F.handover.shapes[type], `no shape for ${type}`).toBeTruthy();
    for (const s of ['price-tile', 'price-product', 'card-product']) expect(F.handover.shapes[s], s).toBeTruthy();
    const tile = F.handover.shapes['price-tile'];
    const root = tile.nodes[tile.rootId];
    expect(root.style?.padding, 'the tile container carries the row 0px').toBe('0px');
    expect(root.data.nodes?.map((id) => tile.nodes[id].style?.fontSize), 'two leaves with their 16px text').toEqual(['16px', '16px']);
    const writing = F.handover.cases.filter((c) => c.steps.some((s) => s.writes.length));
    expect(writing.length, 'most cases hand something over').toBeGreaterThan(40);
  });
});

describe('sb_set stylePreset = the editor hand-over, step by step', () => {
  for (const c of F.handover.cases) {
    it(c.name, () => {
      const tree = clone(F.handover.shapes[c.shape]);
      const get = (id: string) => tree.nodes[id];
      c.steps.forEach((st, i) => {
        const node = get(st.wearer)!;
        const mine = satelliteSkinWrites(node, lookOf(st.from), lookOf(st.to), get).writes.map(asEditor);
        expect(sorted(mine), `${c.name} — step ${i + 1}`).toEqual(sorted(st.writes as never));
        apply(tree, st.writes);
        const to = lookOf(st.to);
        node.specials = { ...node.specials };
        if (to) node.specials.stylePreset = to.id;
        else delete node.specials.stylePreset;
      });
    });
  }

  it('AM6: a typography edit reaches a picker price once the look is picked again', () => {
    const c = F.handover.cases.find((x) => x.name.startsWith('AM6'))!;
    expect(c.steps[0].writes, 'bold holds only a weight the leaves do not seed').toEqual([]);
    expect(c.steps[1].writes.map((w) => w.key), 'the edited look takes the leaves’ size').toEqual(['fontSize', 'fontSize']);
  });

  it('the getter is what finds the picker shape: without the tile tree no leaf text moves', () => {
    const tile = clone(F.handover.shapes['price-tile']);
    const leafId = tile.nodes[tile.rootId].data.nodes![0];
    const leaf = tile.nodes[leafId];
    expect(seededHostKeys(leaf, (id) => tile.nodes[id]).some((k) => k.key === 'fontSize'), 'in the shape: seeded').toBe(true);
    expect(seededHostKeys(leaf, () => undefined).some((k) => k.key === 'fontSize'), 'out of it: not').toBe(false);
  });

  it('the bare-node seeds equal the editor’s seededHostKeys for every element type', () => {
    expect(Object.keys(HOST_SEED_KEYS).length, 'liveness').toBeGreaterThan(5);
    for (const [type, want] of Object.entries(HOST_SEED_KEYS)) {
      const n: PresetNode = { id: 'x', data: { type, nodes: [] } };
      expect(seededHostKeys(n, () => undefined), type).toEqual(want);
    }
  });
});

describe('sb_set stylePreset on the new families goes through presetApplyPlan (B27)', () => {
  const theme = STARTER_THEME as StarterTheme;
  const shape = (name: string) => clone(F.handover.shapes[name]);

  it('a sale-badge wearing a badge look that holds backgroundColor loses its seed-equal fill; leaving restores it', () => {
    const t = shape('sale-badge');
    const get = (id: string) => t.nodes[id];
    const n = get(t.rootId)!;
    const bg = n.style?.backgroundColor;
    expect(bg, 'liveness: the badge seeds a fill').toBeTruthy();
    expect(looks.get('badge-outline')!.base.backgroundColor, 'liveness: the look holds one').toBeTruthy();
    const on = presetApplyPlan(n, 'badge-outline', theme, get);
    expect(on.refused).toBeUndefined();
    expect(on.writes.filter((w) => w.key === 'backgroundColor' && w.id === n.id), 'the seed comes off').toEqual([
      { id: n.id, namespace: 'style', bp: 'desktop', key: 'backgroundColor', rule: 'host_seed' },
    ]);
    apply(t, on.writes.map(asEditor));
    n.specials = { ...n.specials, stylePreset: 'badge-outline' };
    const off = presetApplyPlan(n, '', theme, get);
    expect(off.writes.find((w) => w.key === 'backgroundColor'), 'and goes back').toMatchObject({ value: bg, rule: 'seed_restore' });
  });

  it('a product-variants wearing a variants look strips the option skin’s seed-equal keys; leaving restores them', () => {
    const t = shape('product-variants');
    const get = (id: string) => t.nodes[id];
    const host = get(t.rootId)!;
    const optionId = host.config?.variantOptionId as string;
    expect(get(optionId)?.data.type, 'liveness: the option skin is wired').toBe('product-variant-option');
    const on = presetApplyPlan(host, 'variants-pill', theme, get);
    const stripped = on.writes.filter((w) => w.id === optionId && w.rule === 'satellite_seed');
    expect(stripped.length, 'the option skin hands its seed over').toBeGreaterThan(5);
    apply(t, on.writes.map(asEditor));
    host.specials = { ...host.specials, stylePreset: 'variants-pill' };
    const off = presetApplyPlan(host, '', theme, get);
    expect(off.writes.filter((w) => w.id === optionId && w.rule === 'seed_restore').length, 'and gets it back').toBe(stripped.length);
  });

  it('refuses a look of another family on every new claimer, naming both', () => {
    const kinds = ['badge', 'card', 'overlay', 'price', 'variants', 'quantity'];
    let checked = 0;
    for (const [type, kind] of Object.entries(ELEMENT_PRESET_KINDS)) {
      if (!kinds.includes(kind)) continue;
      const other = STARTER_THEME.presets.find((p) => p.kind !== kind && kinds.includes(p.kind))!;
      const n: PresetNode = { id: 'n', data: { type, nodes: [] } };
      const plan = presetApplyPlan(n, other.id, theme, () => n);
      expect(plan.refused, `${type} took a ${other.kind} look`).toMatch(new RegExp(`is a ${other.kind} look .* wears ${kind} looks only`));
      expect(plan.writes, type).toEqual([]);
      checked++;
    }
    expect(checked, 'liveness').toBeGreaterThanOrEqual(10);
  });
});

describe('sb_theme preset_ops from_node = the editor createPresetFromNode (B26)', () => {
  /** The editor's write is {id, ns, key, bp, state?, value?}; so is the port's (minus `slot`). */
  for (const f of F.fromNode) {
    it(f.name, () => {
      const tree = clone(f.tree);
      const got = presetFromNode(tree.nodes[f.node], (id) => tree.nodes[id], 'mine', 'Mine');
      expect('refused' in got, 'not refused').toBe(false);
      if ('refused' in got) return;
      expect(got.preset, 'the preset').toEqual(f.preset);
      expect(sorted(got.writes as never), 'the node writes').toEqual(sorted(f.writes));
    });
  }

  it('liveness: a skin moved into parts, a hover moved, a mobile lane moved', () => {
    const by = (s: string) => F.fromNode.find((f) => f.name.startsWith(s))!.preset;
    expect(Object.keys(by('tab').parts ?? {}), 'tab parts').toContain('button');
    expect(by('button').states?.hover, 'button hover').toEqual({ backgroundColor: '#333333' });
    expect(by('sale-badge').responsive?.mobile, 'badge mobile, size left on the node').toEqual({ fontSize: '10px' });
  });

  it('refuses an element with no look family, naming the type', () => {
    const text = presetFromNode({ id: 't', data: { type: 'cart-item', nodes: [] } }, () => undefined, 'x', 'X');
    expect(text).toEqual({ refused: expect.stringMatching(/cart-item, which takes no look family/) });
  });

  it('liveness: a form’s look is its field skin — vars, an inherit lane, nulled fallbacks, button seeds', () => {
    const bare = F.fromNode.find((f) => f.name.startsWith('form:'))!;
    const worn = F.fromNode.find((f) => f.name.startsWith('form wearing'))!;
    expect(Object.keys(bare.preset.base).every((k) => k.startsWith('--wb-field-')), 'only skin vars').toBe(true);
    expect(Object.values(bare.preset.responsive ?? {}).some((l) => Object.values(l).includes('inherit')), 'an inherit lane').toBe(true);
    expect(bare.writes.some((w) => w.ns === 'config' && w.value === null), 'a fallback-equal value nulled').toBe(true);
    expect(bare.writes.some((w) => w.ns === 'style' && w.id !== bare.node), 'a button seed cleared').toBe(true);
    expect(Object.keys(worn.preset.base).length, 'worn: the fallback-equal value is its look').toBeGreaterThan(Object.keys(bare.preset.base).length);
  });
});
