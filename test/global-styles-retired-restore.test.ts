import { describe, it, expect } from 'vitest';
import {
  presetApplyPlan,
  retiredFormValuesToClear,
  satelliteSkinWrites,
  seedEqualButtonValuesToClear,
  seedMissingButtonValues,
  type PresetNode,
  type StripWrite,
} from '../src/domains/site/theme.js';
import { FORM_BUTTON_PARTS, PART_SKIN, RETIRED_LOOKS, STARTER_THEME } from '../src/catalog/theme.generated.js';
import { ELEMENTS } from '../src/catalog/elements.generated.js';
import type { StarterTheme } from '../src/catalog/theme-types.js';

/**
 * The two halves of the editor's preset logic (editor/src/theme/preset.ts) ported after
 * 0.121.0: RETIRED LOOK values come off on apply (O31), and leaving a look puts the seeds
 * back (clearPreset). The catalog holds the retired looks FOLDED per key (the editor's own
 * retiredTable), so "each look" is asserted as every (key, value) a look ever wrote.
 */

const node = (id: string, type: string, extra: Partial<PresetNode> = {}): PresetNode => ({
  id,
  data: { type, parent: extra.data?.parent, nodes: extra.data?.nodes ?? [] },
  ...extra,
});
const getter = (...ns: PresetNode[]) => {
  const m = new Map(ns.map((n) => [n.id, n]));
  return (id: string) => m.get(id);
};
type Table = Record<string, Array<string | number>>;
const pairs = (t: Table) => Object.entries(t).flatMap(([k, vs]) => vs.map((v) => [k, v] as const));
/** A value no retired look wrote for `key` — asserted, because that is the fixture's whole point. */
const foreign = (t: Table, key: string, v: string | number) => {
  const other = typeof v === 'number' ? v + 7777 : `${v}-mine`;
  expect(t[key], `fixture: ${other} must not be a retired ${key}`).not.toContain(other);
  return other;
};
const theme = (...presets: Array<{ id: string; kind: string }>) =>
  ({ presets: presets.map((p) => ({ name: p.id, base: {}, ...p })) }) as unknown as StarterTheme;
/** Apply plan writes the way sb_set stores them. */
function apply(nodes: PresetNode[], writes: StripWrite[]): void {
  for (const w of writes) {
    const n = nodes.find((x) => x.id === w.id)! as PresetNode & Record<string, any>;
    const holder: Record<string, any> = w.bp === 'desktop' ? n : ((n.responsive ??= {})[w.bp] ??= {});
    const slot: Record<string, any> = w.state ? ((holder.states ??= {})[w.state] ??= {}) : holder;
    const lane: Record<string, unknown> = (slot[w.namespace] ??= {});
    if ('value' in w) lane[w.key] = w.value;
    else delete lane[w.key];
  }
}

describe('generated RETIRED_LOOKS', () => {
  it('carries the form knobs, the four choice controls, both button lanes and the menu link skin', () => {
    expect(Object.keys(RETIRED_LOOKS.formKnobs).length).toBeGreaterThan(10);
    expect(Object.keys(RETIRED_LOOKS.control).sort()).toEqual(['form-checkbox', 'form-payment', 'form-radio', 'form-timeslot']);
    expect(Object.keys(RETIRED_LOOKS.buttonStyle).length).toBeGreaterThan(3);
    expect(Object.keys(RETIRED_LOOKS.buttonHover).length).toBeGreaterThan(0);
    expect(Object.keys(RETIRED_LOOKS.skin)).toEqual(['menu-item']);
    for (const st of ['default', 'hover', 'active'] as const) {
      expect(Object.keys(RETIRED_LOOKS.skin['menu-item'][st]).length, st).toBeGreaterThan(0);
    }
  });
});

describe('retired FORM look values (retiredFormValuesToClear)', () => {
  const held = theme({ id: 'form-pill', kind: 'form' });
  for (const [key, v] of pairs(RETIRED_LOOKS.formKnobs)) {
    it(`form ${key} = ${JSON.stringify(v)} leaves the base lane; an author value stays`, () => {
      const form = node('f', 'form', { config: { [key]: v } });
      expect(retiredFormValuesToClear(form, getter(form))).toEqual([
        { id: 'f', namespace: 'config', bp: 'desktop', key, value: null, rule: 'retired_look' },
      ]);
      const mine = node('f', 'form', { config: { [key]: foreign(RETIRED_LOOKS.formKnobs, key, v) } });
      expect(retiredFormValuesToClear(mine, getter(mine))).toEqual([]);
    });
  }
  for (const [type, table] of Object.entries(RETIRED_LOOKS.control)) {
    for (const [key, v] of pairs(table)) {
      it(`${type} ${key} = ${JSON.stringify(v)} leaves; an author value stays`, () => {
        const c = node('c', type, { data: { type, parent: 'f' }, config: { [key]: v } });
        const mine = node('m', type, { data: { type, parent: 'f' }, config: { [key]: foreign(table, key, v) } });
        const form = node('f', 'form', { data: { type: 'form', nodes: ['c', 'm'] } });
        expect(retiredFormValuesToClear(form, getter(form, c, mine))).toEqual([
          { id: 'c', namespace: 'config', bp: 'desktop', key, value: null, rule: 'retired_look' },
        ]);
      });
    }
  }
  const [rk] = Object.keys(RETIRED_LOOKS.formKnobs);
  const rv = RETIRED_LOOKS.formKnobs[rk][0];
  const [ck] = Object.keys(RETIRED_LOOKS.control['form-radio']);
  const cv = RETIRED_LOOKS.control['form-radio'][ck][0];
  it('reads the BASE lane only, the form\'s own controls only, and a control\'s own vocabulary only', () => {
    const radio = (id: string, parent: string) => node(id, 'form-radio', { data: { type: 'form-radio', parent }, config: { [ck]: cv } });
    const nested = node('f2', 'form', { data: { type: 'form', parent: 'f', nodes: ['r2'] } });
    const text = node('t', 'form-text', { data: { type: 'form-text', parent: 'f' }, config: { [ck]: cv } });
    const form = node('f', 'form', {
      data: { type: 'form', nodes: ['r', 'f2', 't'] },
      responsive: { mobile: { config: { [rk]: rv } } },
    });
    const out = retiredFormValuesToClear(form, getter(form, radio('r', 'f'), nested, radio('r2', 'f2'), text));
    expect(out.map((w) => `${w.id}.${w.key}`)).toEqual([`r.${ck}`]);
    expect(retiredFormValuesToClear(node('x', 'tab', { config: { [rk]: rv } }), getter())).toEqual([]);
  });
  it('GATE: stripped only when the stored theme holds the preset', () => {
    const radio = node('r', 'form-radio', { data: { type: 'form-radio', parent: 'f' }, config: { [ck]: cv } });
    // Already wearing a look, so the (ungated) fallback strip cannot be what answers.
    const form = node('f', 'form', { data: { type: 'form', nodes: ['r'] }, config: { [rk]: rv }, specials: { stylePreset: 'old' } });
    const get = getter(form, radio);
    const rules = (t: StarterTheme | null, id: string) => presetApplyPlan(form, id, t, get).writes.filter((w) => w.rule === 'retired_look');
    expect(rules(held, 'form-pill').map((w) => `${w.id}.${w.key}`), 'liveness').toEqual([`f.${rk}`, `r.${ck}`]);
    expect(rules(held, 'not-saved')).toEqual([]);
    expect(rules(null, 'form-pill')).toEqual([]);
  });
  it('a HELD look of another family is refused: no strip, no restore, nothing to write', () => {
    const seed = FORM_BUTTON_PARTS.seeds.submit.style;
    const b = node('b', 'form-submit', { data: { type: 'form-submit', parent: 'f' }, style: { ...seed } });
    const form = node('f', 'form', { data: { type: 'form', nodes: ['b'] }, config: { [rk]: rv }, specials: { stylePreset: 'old' } });
    const get = getter(form, b);
    const mixed = theme({ id: 'form-pill', kind: 'form' }, { id: 'tab-pill', kind: 'tab' });
    const ok = presetApplyPlan(form, 'form-pill', mixed, get);
    expect(ok.refused, 'liveness: the form look is accepted').toBeUndefined();
    expect(ok.writes.map((w) => w.rule).sort(), 'liveness: and strips').toEqual(expect.arrayContaining(['button_seed', 'retired_look']));
    const bad = presetApplyPlan(form, 'tab-pill', mixed, get);
    expect(bad.refused).toMatch(/"tab-pill" is a tab look and f is a form, which wears form looks only/);
    expect(bad.writes).toEqual([]);
    // A node type with no declared family (a zone) is not judged here.
    const zone = node('z', 'dropdown-trigger');
    expect(presetApplyPlan(zone, 'tab-pill', mixed, getter(zone)).refused).toBeUndefined();
  });
  it('a value both fallback-equal and retired is written once', () => {
    const form = node('f', 'form', { config: { fieldStackGap: 6 } });
    const w = presetApplyPlan(form, 'form-pill', held, getter(form)).writes;
    expect(RETIRED_LOOKS.formKnobs.fieldStackGap, 'fixture: 6 is a retired gap').toContain(6);
    expect(w.map((x) => x.rule), 'fixture: 6 is also the fallback').toEqual(['fallback_skin']);
  });
});

describe('retired form look BUTTON values (seedEqualButtonValuesToClear)', () => {
  const seed = FORM_BUTTON_PARTS.seeds.submit.style;
  const run = (btn: Partial<PresetNode>) => {
    const b = node('b', 'form-submit', { data: { type: 'form-submit', parent: 'f' }, ...btn });
    const form = node('f', 'form', { data: { type: 'form', nodes: ['b'] } });
    return seedEqualButtonValuesToClear(form, getter(form, b));
  };
  for (const [key, v] of pairs(RETIRED_LOOKS.buttonStyle)) {
    it(`style ${key} = ${JSON.stringify(v)} leaves the base lane; an author value stays`, () => {
      const rule = seed[key] === v ? 'button_seed' : 'retired_look';
      expect(run({ style: { [key]: v } })).toEqual([{ id: 'b', namespace: 'style', bp: 'desktop', key, rule }]);
      const mine = foreign(RETIRED_LOOKS.buttonStyle, key, v);
      expect(mine, 'fixture: not the seed either').not.toBe(seed[key]);
      expect(run({ style: { [key]: mine } })).toEqual([]);
    });
  }
  const look = pairs(RETIRED_LOOKS.buttonStyle).find(([k, v]) => seed[k] !== v)!;
  it('a look value on a NARROWER lane is the author\'s; under a base look value it pins base with ""', () => {
    expect(look, 'fixture: a retired button value that is not the seed').toBeTruthy();
    const [key, v] = look;
    expect(run({ responsive: { mobile: { style: { [key]: v } } } })).toEqual([]);
    expect(run({ style: { [key]: v }, responsive: { mobile: { style: { [key]: v } } } })).toEqual([
      { id: 'b', namespace: 'style', bp: 'desktop', key, rule: 'retired_look', value: '' },
    ]);
  });
  for (const [key, v] of pairs(RETIRED_LOOKS.buttonHover)) {
    it(`stateHover ${key} = ${JSON.stringify(v)} leaves the map; an author key stays in it`, () => {
      const mine = foreign(RETIRED_LOOKS.buttonHover, key, v);
      expect(run({ config: { stateHover: { [key]: v } } })).toEqual([
        { id: 'b', namespace: 'config', bp: 'desktop', key: 'stateHover', rule: 'button_seed' },
      ]);
      expect(run({ config: { stateHover: { [key]: v, other: 'x' } } })[0].value).toEqual({ other: 'x' });
      expect(run({ config: { stateHover: { [key]: mine } } })).toEqual([]);
    });
  }
});

describe('retired MENU look values (satelliteSkinWrites)', () => {
  const spec = PART_SKIN.menu.item;
  const table = RETIRED_LOOKS.skin['menu-item'];
  const seedOf = (st?: 'hover' | 'active') => {
    const d = ELEMENTS['menu-item'].defaults as unknown as { style: Record<string, string>; states?: Record<string, { style: Record<string, string> }> };
    return (st ? d.states?.[st]?.style : d.style) ?? {};
  };
  const run = (skin: Partial<PresetNode>, to: { kind: string } | undefined = { kind: 'menu' }, from?: { kind: string }) => {
    const mi = node('mi', 'menu-item', skin);
    const menu = node('m', 'menu', { config: { [spec.configKey]: 'mi' } });
    return satelliteSkinWrites(menu, from, to, getter(menu, mi));
  };
  it('the menu link skin is the satellite the looks dressed', () => {
    expect(spec).toMatchObject({ satellite: 'menu-item', configKey: 'menuItemId' });
  });
  for (const [key, v] of pairs(table.default)) {
    it(`rest ${key} = ${v} leaves the base lane; an author value stays and is reported`, () => {
      const rule = seedOf()[key] === v ? 'satellite_seed' : 'retired_look';
      expect(run({ style: { [key]: v } }), 'a look value is not an author value: nothing kept').toEqual({
        writes: [{ id: 'mi', namespace: 'style', bp: 'desktop', key, rule }],
        kept: [],
      });
      const mine = String(foreign(table.default, key, v));
      expect(mine).not.toBe(seedOf()[key]);
      expect(run({ style: { [key]: mine } })).toEqual({ writes: [], kept: [{ id: 'mi', keys: [key] }] });
    });
  }
  for (const st of ['hover', 'active'] as const) {
    for (const [key, v] of pairs(table[st])) {
      it(`${st} ${key} = ${v} leaves the state lane; an author value stays`, () => {
        const rule = seedOf(st)[key] === v ? 'satellite_seed' : 'retired_look';
        expect(run({ states: { [st]: { style: { [key]: v } } } }).writes).toEqual([
          { id: 'mi', namespace: 'style', bp: 'desktop', key, state: st, rule },
        ]);
        expect(run({ states: { [st]: { style: { [key]: foreign(table[st], key, v) } } } }).writes).toEqual([]);
      });
    }
  }
  const off = Object.keys(table.active).find((k) => !spec.keys.includes(k))!;
  const look = pairs(table.default).find(([k, v]) => seedOf()[k] !== v)!;
  it('a retired key the part does NOT offer still leaves; a look value on a narrower lane does not', () => {
    expect(off, 'fixture: a retired active key outside the offered keys').toBeTruthy();
    expect(run({ states: { active: { style: { [off]: table.active[off][0] } } } }).writes.map((w) => w.key)).toEqual([off]);
    expect(look, 'fixture: a retired rest value that is not the seed').toBeTruthy();
    expect(run({ responsive: { mobile: { style: { [look[0]]: look[1] } } } }).writes).toEqual([]);
  });
  it('GATE: nothing leaves when the stored theme does not hold the preset, or cannot be read', () => {
    const mi = node('mi', 'menu-item', { style: { [look[0]]: look[1] }, states: { active: { style: { [off]: table.active[off][0] } } } });
    const menu = node('m', 'menu', { config: { [spec.configKey]: 'mi' } });
    const get = getter(menu, mi);
    const held = theme({ id: 'menu-x', kind: 'menu' });
    const cleared = (t: StarterTheme | null, id: string) => presetApplyPlan(menu, id, t, get).writes.filter((w) => w.rule !== 'seed_restore');
    expect(cleared(held, 'menu-x').map((w) => w.rule), 'liveness').toEqual(['retired_look', 'retired_look']);
    expect(cleared(held, 'not-saved')).toEqual([]);
    expect(cleared(null, 'menu-x')).toEqual([]);
  });
});

describe('RESTORE: leaving a look puts the seeds back (clearPreset)', () => {
  const sub = FORM_BUTTON_PARTS.seeds.submit.style;
  const [k1, k2] = Object.keys(sub);
  const formWith = (...btns: PresetNode[]) => node('f', 'form', { data: { type: 'form', nodes: btns.map((b) => b.id) }, specials: { stylePreset: 'form-pill' } });
  const btn = (id: string, extra: Partial<PresetNode> = {}, type = 'form-submit') => node(id, type, { data: { type, parent: 'f' }, ...extra });
  const held = theme({ id: 'form-pill', kind: 'form' }, { id: 'form-dark', kind: 'form' }, { id: 'tab-pill', kind: 'tab' }, { id: 'tab-two', kind: 'tab' });

  it('seedMissingButtonValues: every absent or ""-pinned base seed key, per part; an own value and a nested form are left', () => {
    expect(k1 && k2, 'submit seed needs two keys').toBeTruthy();
    const b = btn('b', { style: { [k1]: '', [k2]: 'mine' }, responsive: { mobile: { style: { [k1]: 'narrow' } } } });
    const back = btn('k', { specials: { dir: 'prev' } }, FORM_BUTTON_PARTS.types.next);
    const inner = node('b2', 'form-submit', { data: { type: 'form-submit', parent: 'f2' } });
    const nested = node('f2', 'form', { data: { type: 'form', parent: 'f', nodes: ['b2'] } });
    const form = node('f', 'form', { data: { type: 'form', nodes: ['b', 'k', 'f2'] } });
    const w = seedMissingButtonValues(form, getter(form, b, back, nested, inner));
    const want = (id: string, seed: Record<string, string>, skip: string[] = []) =>
      Object.entries(seed).filter(([k]) => !skip.includes(k)).map(([key, value]) => ({ id, namespace: 'style', bp: 'desktop', key, value, rule: 'seed_restore' }));
    expect(FORM_BUTTON_PARTS.seeds.back.style, 'fixture: Back has its own seed').not.toEqual(FORM_BUTTON_PARTS.seeds.next.style);
    expect(w).toEqual([...want('b', sub, [k2]), ...want('k', FORM_BUTTON_PARTS.seeds.back.style)]);
  });
  it('apply then clear is a round trip for a seeded button; a retired look value does NOT come back', () => {
    const [rkey, rval] = Object.entries(RETIRED_LOOKS.buttonStyle).flatMap(([k, vs]) => vs.map((v) => [k, v] as const)).find(([k, v]) => sub[k] !== v && Object.hasOwn(sub, k))!;
    expect(rkey, 'fixture: a retired value on a seeded key').toBeTruthy();
    const b = btn('b', { style: { ...sub } });
    const old = btn('o', { style: { ...sub, [rkey]: rval } });
    const form = node('f', 'form', { data: { type: 'form', nodes: ['b', 'o'] } });
    const nodes = [form, b, old];
    const get = getter(...nodes);
    const on = presetApplyPlan(form, 'form-pill', held, get).writes;
    apply(nodes, on);
    expect(b.style, 'liveness: the seed was taken off').toEqual({});
    expect(old.style).toEqual({});
    form.specials = { stylePreset: 'form-pill' };
    const off = presetApplyPlan(form, '', held, get);
    expect(off.writes.every((w) => w.rule === 'seed_restore')).toBe(true);
    apply(nodes, off.writes);
    expect(b.style).toEqual(sub);
    expect(old.style, 'the look value is gone for good; the seed paints').toEqual(sub);
  });
  it('clearing needs no theme and no previous look (clearPreset is ungated)', () => {
    const b = btn('b');
    const bare = node('f', 'form', { data: { type: 'form', nodes: ['b'] } });
    expect(presetApplyPlan(bare, '', null, getter(bare, b)).writes.length).toBe(Object.keys(sub).length);
  });
  it('a look the server does NOT hold restores (publish sees no look); a held one and an unread theme do not', () => {
    const b = btn('b');
    const form = formWith(b);
    const get = getter(form, b);
    const restored = (t: StarterTheme | null, id: string) => presetApplyPlan(form, id, t, get).writes.filter((w) => w.rule === 'seed_restore').length;
    expect(restored(held, 'not-saved'), 'liveness').toBe(Object.keys(sub).length);
    expect(restored(held, 'form-dark')).toBe(0);
    expect(restored(null, 'form-dark')).toBe(0);
  });

  const spec = PART_SKIN.tab.button;
  const d = ELEMENTS['tab-item'].defaults as unknown as {
    style: Record<string, string>;
    responsive: Record<string, { style: Record<string, string> }>;
    states: Record<string, { style: Record<string, string> }>;
  };
  const pick = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([k]) => spec.keys.includes(k)));
  const tabOf = (skin: Partial<PresetNode>, look?: string) => {
    const ti = node('ti', 'tab-item', skin);
    const tab = node('t', 'tab', { config: { [spec.configKey]: 'ti' }, ...(look ? { specials: { stylePreset: look } } : {}) });
    return { ti, tab, nodes: [tab, ti], get: getter(tab, ti) };
  };
  it('a tab skin: apply then clear returns base, the mobile slot, hover and active to the seed', () => {
    expect(Object.keys(d.responsive.mobile.style).length && Object.keys(d.states.active.style).length, 'fixture: tab-item seeds a slot and a state').toBeTruthy();
    const { ti, tab, nodes, get } = tabOf(structuredClone({ style: d.style, responsive: d.responsive, states: d.states }));
    apply(nodes, presetApplyPlan(tab, 'tab-pill', held, get).writes);
    expect(pick(ti.style as Record<string, string>), 'liveness: the offered seed left').toEqual({});
    expect(ti.states?.active?.style).toEqual({});
    tab.specials = { stylePreset: 'tab-pill' };
    const off = presetApplyPlan(tab, '', held, get).writes;
    expect(off.length).toBe(
      Object.keys(pick(d.style)).length + Object.keys(pick(d.responsive.mobile.style)).length +
        Object.keys(pick(d.states.hover.style)).length + Object.keys(pick(d.states.active.style)).length,
    );
    apply(nodes, off);
    expect(ti.style).toEqual(d.style);
    expect(ti.responsive?.mobile?.style).toEqual(d.responsive.mobile.style);
    expect(ti.states).toEqual(d.states);
  });
  it('restores only what is missing, never under a wider author value, and only when the look LEFT had the part', () => {
    const mk = Object.keys(pick(d.responsive.mobile.style))[0];
    const { tab, get } = tabOf({ style: { [mk]: 'author' } }, 'tab-pill');
    const w = presetApplyPlan(tab, '', held, get).writes;
    expect(w.find((x) => x.key === mk), 'base holds an author value; mobile stays under it').toBeUndefined();
    expect(w.length, 'liveness: the other seeds came back').toBeGreaterThan(0);
    expect(w.every((x) => x.rule === 'seed_restore' && typeof x.value === 'string')).toBe(true);
    const unknown = tabOf({}, 'gone-from-every-theme');
    expect(presetApplyPlan(unknown.tab, '', held, unknown.get).writes).toEqual([]);
    const unread = presetApplyPlan(unknown.tab, '', null, unknown.get);
    expect(unread.notes.join(' ')).toMatch(/could not be read.*no skin seed was put back/);
    expect(presetApplyPlan(unknown.tab, '', held, unknown.get).notes).toEqual([]);
    const never = tabOf({});
    expect(presetApplyPlan(never.tab, '', held, never.get).writes).toEqual([]);
  });
  it('WEARING a part is the preset KIND having it: a look of another family neither strips nor counts as worn', () => {
    const seeded = tabOf(structuredClone({ style: d.style }));
    expect(satelliteSkinWrites(seeded.tab, undefined, { kind: 'tab' }, seeded.get).writes.length, 'liveness').toBeGreaterThan(0);
    expect(satelliteSkinWrites(seeded.tab, undefined, { kind: 'form' }, seeded.get).writes).toEqual([]);
    const bare = tabOf({});
    expect(satelliteSkinWrites(bare.tab, { kind: 'tab' }, { kind: 'form' }, bare.get).writes.length, 'tab look → part-less look restores').toBeGreaterThan(0);
    expect(satelliteSkinWrites(bare.tab, { kind: 'form' }, undefined, bare.get).writes).toEqual([]);
  });
  it('the look left is also found among the STARTERS (the editor\'s repaired theme); held → held restores nothing', () => {
    const starter = STARTER_THEME.presets.find((p) => p.kind === 'tab')!;
    expect(starter, 'fixture: a starter tab look').toBeTruthy();
    const a = tabOf({}, starter.id);
    expect(presetApplyPlan(a.tab, '', theme(), a.get).writes.length, 'starter look, absent from the stored row').toBeGreaterThan(0);
    const b = tabOf({}, 'tab-pill');
    expect(presetApplyPlan(b.tab, 'tab-two', held, b.get).writes).toEqual([]);
    expect(presetApplyPlan(b.tab, 'not-saved', held, b.get).writes.length, 'not held = dropped').toBeGreaterThan(0);
  });
});
