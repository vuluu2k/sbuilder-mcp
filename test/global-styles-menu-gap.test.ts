import { describe, it, expect } from 'vitest';
import { presetApplyPlan, satelliteSkinWrites, type PresetNode } from '../src/domains/site/theme.js';
import { HOST_SEED_KEYS, PRESET_HOST_SEEDS, RETIRED_LOOKS, STARTER_THEME } from '../src/catalog/theme.generated.js';
import type { StarterTheme } from '../src/catalog/theme-types.js';

/**
 * The menu HOST hand-over (web_builder 0ebd0301b, editor hostSeedWrites): a menu seeds its own
 * `gap` (16px, 8px on mobile), which outranks any preset, so a wearer hands it over per lane —
 * only where the preset itself holds the key — and gets it back when it leaves.
 */

const node = (id: string, type: string, extra: Partial<PresetNode> = {}): PresetNode => ({
  id,
  data: { type, nodes: [] },
  ...extra,
});
const getter = (...ns: PresetNode[]) => {
  const m = new Map(ns.map((n) => [n.id, n]));
  return (id: string) => m.get(id);
};
const SEED = HOST_SEED_KEYS.menu[0].seeds as { desktop: string; mobile: string };
const seeded = (): Partial<PresetNode> => ({ style: { gap: SEED.desktop }, responsive: { mobile: { style: { gap: SEED.mobile } } } });
type Look = { kind: string; base?: Record<string, string>; responsive?: Record<string, Record<string, string>> };
const both: Look = { kind: 'menu', base: { gap: '8px' }, responsive: { mobile: { gap: '4px' } } };
/** Only the host's own writes: a skin node's are the satellite rule's business. */
const host = (menu: PresetNode, from: Look | undefined, to: Look | undefined, ...others: PresetNode[]) =>
  satelliteSkinWrites(menu, from, to, getter(menu, ...others)).writes.filter((w) => w.id === menu.id);

describe('generated host seed tables', () => {
  it('the menu seeds gap on base and mobile, and every menu starter carries both lanes', () => {
    expect(HOST_SEED_KEYS).toEqual({ menu: [{ key: 'gap', seeds: { desktop: '16px', mobile: '8px' } }] });
    expect(PRESET_HOST_SEEDS.menu).toEqual({ base: { gap: SEED.desktop }, responsive: { mobile: { gap: SEED.mobile } } });
    const starters = STARTER_THEME.presets.filter((p) => p.kind === 'menu');
    expect(starters.length).toBeGreaterThan(1);
    for (const p of starters) {
      expect(p.base.gap, p.id).toBeTruthy();
      expect(p.responsive?.mobile?.gap, p.id).toBe(SEED.mobile);
    }
    expect(RETIRED_LOOKS.host.menu.gap).toEqual([...new Set(RETIRED_LOOKS.menuLooks.looks.map((l) => l.gap))]);
  });
});

describe('applying: the seed gap is handed over per lane (hostSeedWrites)', () => {
  it('a preset holding both lanes takes the seed off both', () => {
    expect(host(node('m', 'menu', seeded()), undefined, both)).toEqual([
      { id: 'm', namespace: 'style', bp: 'desktop', key: 'gap', rule: 'host_seed' },
      { id: 'm', namespace: 'style', bp: 'mobile', key: 'gap', rule: 'host_seed' },
    ]);
  });
  it('a preset made through the API with NO gap leaves the node\'s 16/8 alone', () => {
    expect(host(node('m', 'menu', seeded()), undefined, { kind: 'menu', base: { minWidth: '10px' } })).toEqual([]);
    expect(host(node('m', 'menu', seeded()), undefined, { kind: 'menu' })).toEqual([]);
  });
  it('a lane the preset does not hold keeps its seed, and base is pinned "" under it', () => {
    expect(host(node('m', 'menu', seeded()), undefined, { kind: 'menu', base: { gap: '8px' } })).toEqual([
      { id: 'm', namespace: 'style', bp: 'desktop', key: 'gap', rule: 'host_seed', value: '' },
    ]);
    expect(host(node('m', 'menu', seeded()), undefined, { kind: 'menu', responsive: { mobile: { gap: '4px' } } })).toEqual([
      { id: 'm', namespace: 'style', bp: 'mobile', key: 'gap', rule: 'host_seed' },
    ]);
  });
  it('"" on a preset lane is PRESENT (the author cleared it) and hands over', () => {
    expect(host(node('m', 'menu', seeded()), undefined, { kind: 'menu', base: { gap: '' }, responsive: { mobile: { gap: '' } } }).length).toBe(2);
  });
  it('an author gap wins on its lane; the other lane still hands over, pinned when the author value is narrower', () => {
    const wide = node('m', 'menu', { style: { gap: '24px' }, responsive: { mobile: { style: { gap: SEED.mobile } } } });
    expect(host(wide, undefined, both)).toEqual([{ id: 'm', namespace: 'style', bp: 'mobile', key: 'gap', rule: 'host_seed' }]);
    const narrow = node('m', 'menu', { style: { gap: SEED.desktop }, responsive: { mobile: { style: { gap: '2px' } } } });
    expect(host(narrow, undefined, both)).toEqual([{ id: 'm', namespace: 'style', bp: 'desktop', key: 'gap', rule: 'host_seed', value: '' }]);
  });
  it('a look of another family holds nothing for a menu', () => {
    expect(host(node('m', 'menu', seeded()), undefined, { ...both, kind: 'tab' })).toEqual([]);
    expect(host(node('t', 'tab', seeded()), undefined, { ...both, kind: 'tab' }), 'a tab seeds no host key').toEqual([]);
  });
});

describe('a retired Menu look\'s gap leaves only while the link skin still wears that look', () => {
  const skinOf = (look: (typeof RETIRED_LOOKS.menuLooks.looks)[number], literal = false) => {
    const lit = (o: Record<string, string> | undefined) =>
      Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, literal ? v.replace(/^var\(--[\w-]+,\s*(.+)\)$/, '$1') : v]));
    return node('mi', 'menu-item', {
      style: lit(look.item.default),
      states: { hover: { style: lit(look.item.hover) }, active: { style: lit(look.item.active) } },
    });
  };
  for (const look of RETIRED_LOOKS.menuLooks.looks) {
    it(`${look.id}: gap ${look.gap} is handed over`, () => {
      const menu = node('m', 'menu', { style: { gap: look.gap }, config: { menuItemId: 'mi' } });
      const rule = look.gap === SEED.desktop ? 'host_seed' : 'retired_look';
      expect(host(menu, undefined, both, skinOf(look))).toEqual([{ id: 'm', namespace: 'style', bp: 'desktop', key: 'gap', rule }]);
    });
  }
  const odd = RETIRED_LOOKS.menuLooks.looks.find((l) => l.gap !== SEED.desktop && l.gap !== SEED.mobile)!;
  const menuWith = (extra: Partial<PresetNode> = {}) => node('m', 'menu', { style: { gap: odd.gap }, config: { menuItemId: 'mi' }, ...extra });
  it('the literal spelling of a token value still counts as the look (literalOf)', () => {
    const tokened = Object.values(odd.item.default).some((v) => v.startsWith('var('));
    expect(tokened, 'fixture: the look writes a token').toBe(true);
    expect(host(menuWith(), undefined, both, skinOf(odd, true)).map((w) => w.rule)).toEqual(['retired_look']);
  });
  it('the same gap on a menu whose skin does NOT wear the look is the author\'s and stays', () => {
    expect(odd, 'fixture: a look whose gap is not the seed').toBeTruthy();
    expect(host(menuWith(), undefined, both, skinOf(odd)).length, 'liveness').toBe(1);
    expect(host(menuWith(), undefined, both, node('mi', 'menu-item', { style: { color: 'red' } }))).toEqual([]);
    expect(host(menuWith({ config: {} }), undefined, both), 'no skin node').toEqual([]);
    const other = RETIRED_LOOKS.menuLooks.looks.find((l) => l.gap !== odd.gap)!;
    expect(host(menuWith(), undefined, both, skinOf(other)), 'another look\'s skin').toEqual([]);
    const hovered = skinOf(odd);
    hovered.states!.hover!.style = { ...hovered.states!.hover!.style, color: 'red' };
    expect(host(menuWith(), undefined, both, hovered), 'a hand-edited hover').toEqual([]);
    const pressed = skinOf(odd);
    pressed.states!.active!.style = { ...pressed.states!.active!.style, color: 'red' };
    expect(host(menuWith(), undefined, both, pressed), 'a hand-edited active').toEqual([]);
    const narrow = skinOf(odd);
    narrow.responsive = { desktop: { style: { color: 'red' } } };
    expect(host(menuWith(), undefined, both, narrow), 'the desktop slot overrides base in the merge').toEqual([]);
  });
  it('only the BASE lane is read as a look, and only when the preset holds it', () => {
    const mobile = node('m', 'menu', { responsive: { mobile: { style: { gap: odd.gap } } }, config: { menuItemId: 'mi' } });
    expect(odd.gap, 'fixture: not the mobile seed').not.toBe(SEED.mobile);
    expect(host(mobile, undefined, both, skinOf(odd))).toEqual([]);
    expect(host(menuWith(), undefined, { kind: 'menu' }, skinOf(odd))).toEqual([]);
  });
});

describe('leaving: the seed goes back on the lanes the look left held', () => {
  it('restores both lanes when both are missing or pinned ""', () => {
    expect(host(node('m', 'menu', { style: { gap: '' } }), both, undefined)).toEqual([
      { id: 'm', namespace: 'style', bp: 'desktop', key: 'gap', value: SEED.desktop, rule: 'seed_restore' },
      { id: 'm', namespace: 'style', bp: 'mobile', key: 'gap', value: SEED.mobile, rule: 'seed_restore' },
    ]);
  });
  it('never over a value the node holds, never on a lane the look did not hold, never for another family', () => {
    expect(host(node('m', 'menu', { style: { gap: '24px' } }), both, undefined).map((w) => w.bp)).toEqual(['mobile']);
    expect(host(node('m', 'menu'), { kind: 'menu', base: { gap: '8px' } }, undefined).map((w) => w.bp)).toEqual(['desktop']);
    expect(host(node('m', 'menu'), { ...both, kind: 'tab' }, undefined)).toEqual([]);
    expect(host(node('m', 'menu'), undefined, undefined)).toEqual([]);
  });
  it('switching to a look that holds the lane restores nothing there', () => {
    expect(host(node('m', 'menu'), both, both)).toEqual([]);
    expect(host(node('m', 'menu'), both, { kind: 'menu', base: { gap: '8px' } }).map((w) => w.bp)).toEqual(['mobile']);
  });
});

describe('the gate and the round trip (presetApplyPlan)', () => {
  const theme = { presets: [{ id: 'menu-pill', name: 'P', ...both }] } as unknown as StarterTheme;
  it('held → handed over; not held or unread → the node keeps its gap', () => {
    const menu = node('m', 'menu', seeded());
    const rules = (t: StarterTheme | null, id: string) => presetApplyPlan(menu, id, t, getter(menu)).writes.map((w) => w.rule);
    expect(rules(theme, 'menu-pill'), 'liveness').toEqual(['host_seed', 'host_seed']);
    expect(rules(theme, 'not-saved')).toEqual([]);
    expect(rules(null, 'menu-pill')).toEqual([]);
  });
  it('leaving (cleared, or re-pointed at a look the server does not hold) puts 16/8 back', () => {
    const menu = node('m', 'menu', { specials: { stylePreset: 'menu-pill' } });
    for (const to of ['', 'not-saved']) {
      expect(presetApplyPlan(menu, to, theme, getter(menu)).writes.map((w) => [w.bp, w.value]), to).toEqual([
        ['desktop', SEED.desktop],
        ['mobile', SEED.mobile],
      ]);
    }
  });
});
