import { describe, it, expect } from 'vitest';
import { Session } from '../src/transport/auth.js';
import { connectedClient } from './harness.js';
import {
  fallbackSkinValuesToClear,
  presetApplyPlan,
  presetPartProblems,
  presetSeedProblem,
  satelliteSkinWrites,
  seedEqualButtonValuesToClear,
  type PresetNode,
} from '../src/domains/site/theme.js';
import {
  ELEMENT_PRESET_KINDS,
  FORM_BUTTON_PARTS,
  PART_SKIN,
  PRESET_FALLBACK_KNOBS,
  PRESET_HOST_SEEDS,
  PRESET_PART_TABLE,
  PRESET_SEED_KEYS,
  RETIRED_LOOKS,
} from '../src/catalog/theme.generated.js';
import type { StarterTheme } from '../src/catalog/theme-types.js';
import { ELEMENTS, SATELLITE_RULES } from '../src/catalog/elements.generated.js';
import { STARTER_THEME } from '../src/catalog/theme.generated.js';

/**
 * Global Styles (web_builder 4d124e614): looks with parts, and the editor's
 * applyPreset strips ported so an MCP-set preset paints. Every fixture asserts
 * the property it depends on before relying on it.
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

describe('generated preset tables', () => {
  it('carry every part kind, the tab seed, the satellite config keys and the form tables', () => {
    expect(Object.keys(PRESET_PART_TABLE).sort()).toEqual(
      ['accordion', 'carousel', 'content-list', 'countdown', 'filter', 'form', 'list', 'menu', 'price', 'quantity', 'tab', 'variants'].sort(),
    );
    expect(PRESET_PART_TABLE.menu.sub.deny).toContain('z-index');
    expect(PRESET_SEED_KEYS.tab).toMatchObject({ ns: 'config', key: 'tabPosition' });
    expect(PART_SKIN.tab.button).toMatchObject({ satellite: 'tab-item', configKey: 'tabItemId' });
    // A family whose kind is not its element's type finds the key on its CLAIMER.
    expect(PART_SKIN.variants.option.configKey, 'variants → product-variants').toBe('variantOptionId');
    expect(PART_SKIN.quantity.button.configKey, 'quantity → quantity-dataset').toBe('quantityButtonId');
    expect(Object.keys(PART_SKIN.tab.button.seed.base).length, 'tab-item seed is empty').toBeGreaterThan(0);
    expect(FORM_BUTTON_PARTS.types.submit).toBe('form-submit');
    expect(PRESET_FALLBACK_KNOBS.form.length).toBeGreaterThan(5);
  });
});

describe('presetPartProblems / presetSeedProblem', () => {
  it('passes a valid part look', () => {
    expect(presetPartProblems('tab', { button: { base: { color: '#111' }, states: { hover: { color: '#222' }, active: { color: '#333' } } } })).toEqual([]);
  });
  it('refuses an unknown part, naming the kind\'s parts', () => {
    const p = presetPartProblems('tab', { header: { base: {} } });
    expect(p[0]).toMatch(/"header" is not a tab part — its parts are button/);
  });
  it('refuses a part on a kind with no parts', () => {
    expect(presetPartProblems('heading', { x: { base: {} } })[0]).toMatch(/a heading preset has no parts/);
  });
  it('refuses a state the part has no selector for', () => {
    expect(PRESET_PART_TABLE.list.icon.states).not.toContain('hover');
    expect(presetPartProblems('list', { icon: { base: {}, states: { hover: { color: 'red' } } } })[0]).toMatch(/no "hover" state/);
  });
  it('refuses a denied key by FAMILY: camelCase longhand, and "--" custom properties', () => {
    expect(presetPartProblems('menu', { sub: { base: { zIndex: '3' } } })[0]).toMatch(/family "z-index"/);
    expect(presetPartProblems('filter', { option: { base: { borderTopColor: 'red' } } })[0]).toMatch(/family "border"/);
    expect(presetPartProblems('carousel', { arrow: { responsive: { mobile: { '--wb-cxl-arrow': 'red' } } } })[0]).toMatch(/family "--"/);
    expect(presetPartProblems('carousel', { arrow: { base: { borderRadius: '50%' } } })).toEqual([]);
  });
  it('refuses a malformed part', () => {
    expect(presetPartProblems('tab', { button: { base: { color: 3 } } })[0]).toMatch(/must be/);
  });
  it('checks the seed key and word', () => {
    expect(presetSeedProblem('tab', { config: { tabPosition: PRESET_SEED_KEYS.tab.values[0] } })).toBeNull();
    expect(presetSeedProblem('tab', { config: { tabPosition: 'sideways' } })).toMatch(/must be one of/);
    expect(presetSeedProblem('menu', { config: { x: 'y' } })).toMatch(/takes no seed/);
  });
});

describe('strip rule: fallback skin (fallbackSkinValuesToClear)', () => {
  const knob = PRESET_FALLBACK_KNOBS.form.find((k) => k.unit === 'px')!;
  const fb = Number(knob.fallback.replace('px', ''));
  it('clears a fallback-equal value on base and on a slot, keeps a different one', () => {
    expect(Number.isFinite(fb), 'fixture needs a px knob').toBe(true);
    const form = node('f', 'form', {
      config: { [knob.key]: fb },
      responsive: { mobile: { config: { [knob.key]: `${fb}` } }, tablet: { config: { [knob.key]: fb + 7 } } },
    });
    expect(fallbackSkinValuesToClear(form)).toEqual([
      { id: 'f', namespace: 'config', bp: 'desktop', key: knob.key, value: null, rule: 'fallback_skin' },
      { id: 'f', namespace: 'config', bp: 'mobile', key: knob.key, value: null, rule: 'fallback_skin' },
    ]);
  });
  it('runs only for a node that wore no preset before', () => {
    const form = node('f', 'form', { config: { [knob.key]: fb }, specials: { stylePreset: 'old' } });
    expect(presetApplyPlan(form, 'new', null, getter(form)).writes).toEqual([]);
  });
  it('clearing a look (stylePreset "") runs no strip at all', () => {
    const bare = node('f', 'form', { config: { [knob.key]: fb } });
    expect(presetApplyPlan(bare, 'x', null, getter(bare)).writes.length, 'liveness').toBe(1);
    expect(presetApplyPlan(bare, '', null, getter(bare)).writes).toEqual([]);
  });
});

describe('strip rule: form button seeds (seedEqualButtonValuesToClear)', () => {
  const seed = FORM_BUTTON_PARTS.seeds.submit.style;
  const [k1, k2] = Object.keys(seed);
  it('clears seed-equal own values, keeps author values, skips a nested form', () => {
    expect(k1 && k2, 'submit seed needs two keys').toBeTruthy();
    const btn = node('b', 'form-submit', { data: { type: 'form-submit', parent: 'f' }, style: { [k1]: seed[k1], [k2]: 'author' } });
    const inner = node('b2', 'form-submit', { data: { type: 'form-submit', parent: 'f2' }, style: { [k1]: seed[k1] } });
    const nested = node('f2', 'form', { data: { type: 'form', parent: 'f', nodes: ['b2'] } });
    const form = node('f', 'form', { data: { type: 'form', nodes: ['b', 'f2'] } });
    const w = seedEqualButtonValuesToClear(form, getter(form, btn, nested, inner));
    expect(w).toEqual([{ id: 'b', namespace: 'style', bp: 'desktop', key: k1, rule: 'button_seed' }]);
  });
  it('keeps "" on base when a narrower slot keeps its own value', () => {
    const btn = node('b', 'form-submit', {
      data: { type: 'form-submit', parent: 'f' },
      style: { [k1]: seed[k1] },
      responsive: { mobile: { style: { [k1]: 'author' } } },
    });
    const form = node('f', 'form', { data: { type: 'form', nodes: ['b'] } });
    expect(seedEqualButtonValuesToClear(form, getter(form, btn))).toEqual([
      { id: 'b', namespace: 'style', bp: 'desktop', key: k1, rule: 'button_seed', value: '' },
    ]);
  });
});

describe('strip rule: satellite skins (satelliteSkinWrites)', () => {
  const spec = PART_SKIN.tab.button;
  const [key] = Object.keys(spec.seed.base);
  it('clears the skin\'s seed-equal value and reports an author one as kept', () => {
    const other = spec.keys.find((k) => k !== key)!;
    const skin = node('ti', 'tab-item', { style: { [key]: spec.seed.base[key], [other]: 'author-x' } });
    const tab = node('t', 'tab', { config: { tabItemId: 'ti' } });
    const out = satelliteSkinWrites(tab, undefined, { kind: 'tab' }, getter(tab, skin));
    expect(out.writes).toEqual([{ id: 'ti', namespace: 'style', bp: 'desktop', key, rule: 'satellite_seed' }]);
    expect(out.kept).toEqual([{ id: 'ti', keys: [other] }]);
  });
});

describe('the "server holds the preset" gate (presetApplyPlan)', () => {
  const seed = FORM_BUTTON_PARTS.seeds.submit.style;
  const [k1] = Object.keys(seed);
  const btn = node('b', 'form-submit', { data: { type: 'form-submit', parent: 'f' }, style: { [k1]: seed[k1] } });
  const form = node('f', 'form', { data: { type: 'form', nodes: ['b'] } });
  const theme = { presets: [{ id: 'form-pill', name: 'Pill', kind: 'form', base: {} }] } as unknown as StarterTheme;
  it('held: the seed strips run', () => {
    const plan = presetApplyPlan(form, 'form-pill', theme, getter(form, btn));
    expect(plan.writes.map((w) => w.rule)).toContain('button_seed');
  });
  it('not held (id absent from the stored theme): no seed strip, and the note says so', () => {
    const plan = presetApplyPlan(form, 'not-saved', theme, getter(form, btn));
    expect(plan.writes.filter((w) => w.rule === 'button_seed')).toEqual([]);
    expect(plan.notes.join(' ')).toMatch(/worn in name only/);
  });
  it('unreadable theme: no seed strip, and the note names the read, not an impossible create', () => {
    const plan = presetApplyPlan(form, 'form-pill', null, getter(form, btn));
    expect(plan.writes.filter((w) => w.rule === 'button_seed')).toEqual([]);
    expect(plan.notes.join(' ')).toMatch(/could not be read/);
    expect(plan.notes.join(' ')).not.toMatch(/create_presets/);
  });
  it('a form placement gets the follow-the-form note and no button strip', () => {
    const placement = node('p', 'form', { specials: { formId: 'F1' } });
    const plan = presetApplyPlan(placement, 'form-pill', theme, getter(placement));
    expect(plan.notes.join(' ')).toMatch(/form PLACEMENT/);
  });
});

describe('sb_theme create_presets / preset_parts', () => {
  const saved = {
    version: 6,
    colors: [{ id: 'primary', name: 'Primary', value: '#171717' }],
    textStyles: [],
    schemes: [],
    presets: [{ id: 'tab-default', name: 'Tab', kind: 'tab', base: {} }],
  };
  async function call(args: Record<string, unknown>) {
    const sent: Array<{ url: string; method?: string; body?: unknown }> = [];
    const f = (async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      sent.push({ url, method: init?.method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      const body = url.includes('/theme') ? JSON.stringify({ theme: structuredClone(saved) }) : '{}';
      return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
    }) as unknown as typeof fetch;
    const session = new Session('http://x', f);
    (session as unknown as { access: string }).access = 'jwt';
    const { client, close } = await connectedClient({ fetchImpl: f, session });
    const res = (await client.callTool({ name: 'sb_theme', arguments: { site_id: 's1', dry_run: false, ...args } })) as {
      content: Array<{ text?: string }>;
      isError?: boolean;
    };
    await close();
    const put = sent.find((s) => s.method === 'PUT')?.body as { theme?: typeof saved & { presets: Array<Record<string, unknown>> } } | undefined;
    return { text: res.content[0].text!, isError: res.isError, put };
  }

  it('creates a part-kind look with parts and seed, never writing seededStarters', async () => {
    const { put, isError, text } = await call({
      create_presets: [
        {
          id: 'tab-pill',
          name: 'Pill',
          kind: 'tab',
          base: {},
          parts: { button: { base: { borderRadius: '999px' }, states: { active: { backgroundColor: '#171717' } } } },
          seed: { config: { tabPosition: PRESET_SEED_KEYS.tab.values[0] } },
        },
      ],
    });
    expect(isError, text).toBeFalsy();
    const made = put!.theme!.presets.find((p) => p.id === 'tab-pill');
    expect(made).toMatchObject({ kind: 'tab', parts: { button: { base: { borderRadius: '999px' } } } });
    expect(JSON.stringify(put)).not.toContain('seededStarters');
  });

  it('a new MENU look is seeded with both gap lanes the caller left out; a given value is kept; other kinds get none', async () => {
    const seed = PRESET_HOST_SEEDS.menu;
    expect(seed.base.gap && seed.responsive.mobile.gap, 'fixture: the menu host seed').toBeTruthy();
    const { put, isError, text } = await call({
      create_presets: [
        { id: 'menu-bare', name: 'Bare', kind: 'menu' },
        { id: 'menu-own', name: 'Own', kind: 'menu', base: { gap: '30px', minWidth: '9px' }, responsive: { mobile: { gap: '' } } },
        { id: 'tab-x', name: 'X', kind: 'tab', base: {} },
      ],
    });
    expect(isError, text).toBeFalsy();
    const made = (id: string) => put!.theme!.presets.find((p) => p.id === id) as { base: Record<string, string>; responsive?: Record<string, Record<string, string>> };
    expect(made('menu-bare')).toMatchObject({ base: seed.base, responsive: seed.responsive });
    expect(made('menu-own').base).toEqual({ gap: '30px', minWidth: '9px' });
    expect(made('menu-own').responsive, 'an empty lane starts from the seed, never ""').toEqual(seed.responsive);
    expect(made('tab-x')).toMatchObject({ base: {} });
    expect(made('tab-x').responsive).toBeUndefined();
  });

  // Any other key LEAVES the look, as the editor's updatePresetStyle deletes it (wave 3): a key
  // the look no longer holds is what gives its wearers their seed back (sb_theme's re-run).
  it('clearing a host-seeded lane of a preset writes the seed, never ""; any other key leaves the look', async () => {
    const seed = PRESET_HOST_SEEDS.menu;
    saved.presets[1] = { id: 'menu-x', name: 'M', kind: 'menu', base: { gap: '30px', minWidth: '9px' }, responsive: { mobile: { gap: '2px' } } } as never;
    const { put } = await call({ presets: { 'menu-x': { gap: '', minWidth: '', mobile: { gap: '' } } } });
    const p = put!.theme!.presets.find((x) => x.id === 'menu-x') as unknown as { base: Record<string, string>; responsive: Record<string, Record<string, string>> };
    expect(p.base).toEqual({ gap: seed.base.gap });
    expect(p.responsive.mobile).toEqual(seed.responsive.mobile);
    saved.presets.length = 1;
  });

  it('refuses a denied part key and writes nothing', async () => {
    const { isError, text, put } = await call({ preset_parts: { 'tab-default': { header: { base: { color: 'red' } } } } });
    expect(isError).toBe(true);
    expect(text).toMatch(/not a tab part/);
    expect(put).toBeUndefined();
  });

  it('patches a part in place, keeping keys it does not name', async () => {
    saved.presets[0] = { id: 'tab-default', name: 'Tab', kind: 'tab', base: {}, parts: { button: { base: { color: '#000', padding: '4px' } } } } as never;
    const { put } = await call({ preset_parts: { 'tab-default': { button: { base: { color: '#fff' }, states: { hover: { color: '#eee' } } } } } });
    expect(put!.theme!.presets[0].parts).toEqual({ button: { base: { color: '#fff', padding: '4px' }, states: { hover: { color: '#eee' } } } });
  });
});

describe('sb_set specials.stylePreset carries the strip into the same save', async () => {
  const { Notices } = await import('../src/mcp/notices.js');
  const { UndoLog } = await import('../src/tools/undo.js');
  const { clearThemeCache } = await import('../src/domains/site/theme-fetch.js');
  const seed = FORM_BUTTON_PARTS.seeds.submit.style;
  const [k1] = Object.keys(seed);
  const doc = {
    schema_version: 2,
    root_node_id: 'ROOT',
    nodes: {
      ROOT: { id: 'ROOT', data: { type: 'root', parent: null, nodes: ['f'], isCanvas: true } },
      f: { id: 'f', data: { type: 'form', parent: 'ROOT', nodes: ['b'] } },
      b: { id: 'b', data: { type: 'form-submit', parent: 'f', nodes: [] }, style: { [k1]: seed[k1] } },
    },
  };
  async function setPreset(
    presets: unknown[] | null | 'fail',
    edits?: unknown[],
    document: unknown = doc,
  ) {
    clearThemeCache();
    const f = (async (url: unknown) => {
      const path = new URL(String(url)).pathname;
      const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } });
      if (path.endsWith('/source')) return json({ source: { pageId: 'pg_1', siteId: 's1', document: structuredClone(document), schemaVersion: 2, updatedAt: 'now' } });
      if (path.endsWith('/theme')) {
        if (presets === 'fail') return new Response('{"error":"boom"}', { status: 500, headers: { 'content-type': 'application/json' } });
        return json({ theme: presets && { version: 6, colors: [{ id: 'a', name: 'A', value: '#000' }], textStyles: [], schemes: [], presets } });
      }
      if (path.includes('/pages')) return json({ page: { id: 'pg_1', name: 'P' } });
      return json({});
    }) as unknown as typeof fetch;
    const session = new Session('http://x', f);
    (session as unknown as { access: string }).access = 'jwt';
    const { client, close } = await connectedClient({ base: 'http://x', session, fetchImpl: f, notices: new Notices(), undo: new UndoLog(), siteId: 's1' });
    try {
      await client.callTool({ name: 'sb_page_open', arguments: { site_id: 's1', page_id: 'pg_1' } });
      const args = edits ? { edits } : { id: 'f', namespace: 'specials', keys: { stylePreset: 'form-pill' } };
      const res = (await client.callTool({ name: 'sb_set', arguments: args })) as { content: Array<{ text: string }> };
      expect(res.content[0].text, res.content[0].text).not.toMatch(/^sbuilder:/);
      return JSON.parse(res.content[0].text) as { patches: unknown[]; preset_apply?: Array<{ cleared: number; notes: string[] }> };
    } finally {
      await close();
    }
  }
  const pill = [{ id: 'form-pill', name: 'Pill', kind: 'form', base: {} }];
  it('held: the button seed leaves in the same batch', async () => {
    const out = await setPreset([{ id: 'form-pill', name: 'Pill', kind: 'form', base: {} }]);
    expect(out.preset_apply?.[0].cleared, JSON.stringify(out)).toBeGreaterThan(0);
    expect(JSON.stringify(out.patches)).toContain('"b"');
  });
  it('not held: nothing cleared, the note says worn in name only, and the seeds the button lacks go back', async () => {
    const out = await setPreset([{ id: 'other', name: 'O', kind: 'form', base: {} }]);
    expect(out.preset_apply?.[0].cleared).toBe(0);
    expect(out.preset_apply?.[0].notes.join(' ')).toMatch(/worn in name only/);
    expect(out.patches.some((p) => (p as { op: string; path: string[] }).op === 'unset' && (p as { path: string[] }).path[1] === 'b'), 'a seed was removed').toBe(false);
    expect(Object.keys(seed).length, 'fixture: the button must lack seed keys').toBeGreaterThan(1);
    expect(out.preset_apply?.[0].restored).toBe(Object.keys(seed).length - 1);
  });
  it('LEAVING a look (unset or "") puts the button seeds back, and dry_run reports them', async () => {
    const rest = Object.keys(seed).filter((k) => k !== k1);
    for (const edit of [
      { id: 'f', namespace: 'specials', unset: ['stylePreset'] },
      { id: 'f', namespace: 'specials', keys: { stylePreset: '' } },
      { id: 'f', namespace: 'specials', keys: { stylePreset: null } },
    ]) {
      const out = (await setPreset(pill, [edit])) as Awaited<ReturnType<typeof setPreset>> & { dry_run?: boolean };
      expect(out.dry_run, 'sb_set defaults to a dry run').toBe(true);
      expect(out.preset_apply?.[0], JSON.stringify(out)).toMatchObject({ id: 'f', preset: '', cleared: 0, restored: rest.length });
      for (const k of rest) {
        expect(out.patches, k).toContainEqual({ op: 'set', path: ['nodes', 'b', 'style', k], value: seed[k] });
      }
    }
  });
  it('a held look of ANOTHER family is refused by sb_set and nothing is written', async () => {
    clearThemeCache();
    const held = [...pill, { id: 'tab-pill', name: 'T', kind: 'tab', base: {} }];
    const ok = await setPreset(held);
    expect(ok.preset_apply?.[0].cleared, 'liveness: the form look strips').toBeGreaterThan(0);
    await expect(setPreset(held, [{ id: 'f', namespace: 'specials', keys: { stylePreset: 'tab-pill' } }])).rejects.toThrow(
      /refused, nothing was written — "tab-pill" is a tab look and f is a form/,
    );
  });
  it('a retired look value leaves through the real sb_set when the preset is held, and stays when it is not', async () => {
    const [rk] = Object.keys(RETIRED_LOOKS.formKnobs);
    const rv = RETIRED_LOOKS.formKnobs[rk][0];
    const [hk] = Object.keys(RETIRED_LOOKS.buttonHover);
    const d2 = structuredClone(doc) as typeof doc & { nodes: Record<string, Record<string, unknown>> };
    d2.nodes.f.config = { [rk]: rv };
    d2.nodes.f.specials = { stylePreset: 'old' }; // already wearing one: the fallback strip stays out of it
    d2.nodes.b.config = { stateHover: { [hk]: RETIRED_LOOKS.buttonHover[hk][0], mine: 'x' } };
    const held = await setPreset(pill, undefined, d2);
    expect(held.patches).toContainEqual({ op: 'set', path: ['nodes', 'f', 'config', rk], value: null });
    expect(held.patches).toContainEqual({ op: 'set', path: ['nodes', 'b', 'config', 'stateHover'], value: { mine: 'x' } });
    const not = await setPreset([{ id: 'other', name: 'O', kind: 'form', base: {} }], undefined, d2);
    expect(JSON.stringify(not.patches)).not.toContain(`"${rk}"`);
    expect(JSON.stringify(not.patches)).not.toContain('stateHover');
    // The stateHover conflict clause of claimed(): a map this call writes is never rewritten.
    const mixed = await setPreset(pill, [
      { id: 'f', namespace: 'specials', keys: { stylePreset: 'form-pill' } },
      { id: 'b', namespace: 'config', base: true, keys: { stateHover: { [hk]: RETIRED_LOOKS.buttonHover[hk][0] } } },
    ], d2);
    expect(mixed.preset_apply?.[0].notes.join(' ')).toContain('kept b config.stateHover');
    expect(mixed.patches).not.toContainEqual({ op: 'set', path: ['nodes', 'b', 'config', 'stateHover'], value: { mine: 'x' } });
  });
  it('no theme row: the starter theme is held, so a starter look strips', async () => {
    const starterForm = STARTER_THEME.presets.find((p) => p.kind === 'form')!;
    expect(starterForm, 'starter needs a form look').toBeTruthy();
    const out = await setPreset(null, [{ id: 'f', namespace: 'specials', keys: { stylePreset: starterForm.id } }]);
    expect(out.preset_apply?.[0].cleared, JSON.stringify(out.preset_apply)).toBeGreaterThan(0);
  });
  it('failed theme read: nothing stripped, note names the read', async () => {
    const out = await setPreset('fail');
    expect(out.preset_apply?.[0].cleared).toBe(0);
    expect(out.preset_apply?.[0].notes.join(' ')).toMatch(/could not be read/);
  });
  it('mixed batch: a form button value written in the same call is never stripped', async () => {
    const look = { id: 'f', namespace: 'specials', keys: { stylePreset: 'form-pill' } };
    const alone = await setPreset(pill, [look]);
    expect(alone.preset_apply?.[0].cleared, 'liveness').toBe(1);
    const mixed = await setPreset(pill, [look, { id: 'b', namespace: 'style', base: true, keys: { [k1]: seed[k1] } }]);
    expect(mixed.preset_apply?.[0].cleared ?? 0).toBe(0);
  });
  it('mixed batch: a form knob written in the same call is never nulled', async () => {
    const knob = PRESET_FALLBACK_KNOBS.form.find((k) => k.unit === 'px')!;
    const fb = Number(knob.fallback.replace('px', ''));
    const d2 = structuredClone(doc) as typeof doc & { nodes: Record<string, Record<string, unknown>> };
    d2.nodes.f.config = { [knob.key]: fb };
    d2.nodes.f.data = { type: 'form', parent: 'ROOT', nodes: [] };
    const look = { id: 'f', namespace: 'specials', keys: { stylePreset: 'form-pill' } };
    const alone = await setPreset(pill, [look], d2);
    expect(alone.preset_apply?.[0].cleared, 'liveness').toBe(1);
    // NULL stays present to the cascade; a delete would let a narrower value spread up.
    expect(alone.patches).toContainEqual({ op: 'set', path: ['nodes', 'f', 'config', knob.key], value: null });
    const mixed = await setPreset(pill, [look, { id: 'f', namespace: 'config', base: true, keys: { [knob.key]: fb } }], d2);
    expect(mixed.preset_apply?.[0].cleared ?? 0).toBe(0);
  });
  it('a stored row with NO presets holds none: no seed strip, worn in name only', async () => {
    const empty = await setPreset([]);
    expect(empty.preset_apply?.[0].cleared).toBe(0);
    expect(empty.preset_apply?.[0].notes.join(' ')).toMatch(/worn in name only/);
  });
  it('slots are exact: an edit with no breakpoint (responsive.desktop) leaves base + mobile strips running', async () => {
    const knob = PRESET_FALLBACK_KNOBS.form.find((k) => k.unit === 'px')!;
    const fb = Number(knob.fallback.replace('px', ''));
    const d2 = structuredClone(doc) as typeof doc & { nodes: Record<string, Record<string, unknown>> };
    d2.nodes.f.config = { [knob.key]: fb };
    d2.nodes.f.responsive = { mobile: { config: { [knob.key]: fb } } };
    d2.nodes.f.data = { type: 'form', parent: 'ROOT', nodes: [] };
    const look = { id: 'f', namespace: 'specials', keys: { stylePreset: 'form-pill' } };
    const loose = await setPreset(pill, [look, { id: 'f', namespace: 'config', keys: { [knob.key]: fb + 1 } }], d2);
    expect(loose.preset_apply?.[0].cleared, JSON.stringify(loose.preset_apply)).toBe(2);
    expect(loose.preset_apply?.[0].notes.join(' ')).not.toMatch(/kept/);
    const exact = await setPreset(pill, [look, { id: 'f', namespace: 'config', breakpoint: 'mobile', keys: { [knob.key]: fb + 1 } }], d2);
    expect(exact.preset_apply?.[0].cleared).toBe(1);
    expect(exact.preset_apply?.[0].notes.join(' ')).toContain(`kept f config.${knob.key} on responsive.mobile because this call writes it`);
  });
  const spec = PART_SKIN.tab.button;
  const [skey] = Object.keys(spec.seed.base);
  const tabDoc = (skin: Record<string, unknown>) => ({
    schema_version: 2,
    root_node_id: 'ROOT',
    nodes: {
      ROOT: { id: 'ROOT', data: { type: 'root', parent: null, nodes: ['t'], isCanvas: true } },
      t: { id: 't', data: { type: 'tab', parent: 'ROOT', nodes: [] }, config: { tabItemId: 'ti' } },
      ti: { id: 'ti', data: { type: 'tab-item', parent: null, nodes: [] }, ...skin },
    },
  });
  const tabPill = [{ id: 'tab-pill', name: 'P', kind: 'tab', base: {}, parts: { button: { base: {} } } }];
  const tabLook = { id: 't', namespace: 'specials', keys: { stylePreset: 'tab-pill' } };
  it('mixed batch: a skin value written in the same call is never stripped', async () => {
    const d = tabDoc({ style: { [skey]: spec.seed.base[skey] } });
    expect((await setPreset(tabPill, [tabLook], d)).preset_apply?.[0].cleared, 'liveness').toBe(1);
    const mixed = await setPreset(tabPill, [tabLook, { id: 'ti', namespace: 'style', base: true, keys: { [skey]: spec.seed.base[skey] } }], d);
    expect(mixed.preset_apply?.[0].cleared ?? 0).toBe(0);
    expect(mixed.preset_apply?.[0].notes.join(' ')).toContain(`kept ti style.${skey} on base`);
  });
  it('a menu hands its seed gap over through the real sb_set, keeps it under an API look with none, and gets it back on leaving', async () => {
    const seed = PRESET_HOST_SEEDS.menu;
    const menuDoc = (m: Record<string, unknown>) => ({
      schema_version: 2,
      root_node_id: 'ROOT',
      nodes: {
        ROOT: { id: 'ROOT', data: { type: 'root', parent: null, nodes: ['m'], isCanvas: true } },
        m: { id: 'm', data: { type: 'menu', parent: 'ROOT', nodes: [] }, ...m },
      },
    });
    const withGap = [{ id: 'menu-pill', name: 'P', kind: 'menu', base: { gap: '8px' }, responsive: { mobile: { gap: '4px' } } }];
    const noGap = [{ id: 'menu-pill', name: 'P', kind: 'menu', base: {} }];
    const wear = [{ id: 'm', namespace: 'specials', keys: { stylePreset: 'menu-pill' } }];
    const own = { style: { gap: seed.base.gap }, responsive: { mobile: { style: { gap: seed.responsive.mobile.gap } } } };
    const on = await setPreset(withGap, wear, menuDoc(own));
    expect(on.preset_apply?.[0], JSON.stringify(on)).toMatchObject({ cleared: 2 });
    expect(on.patches).toContainEqual({ op: 'unset', path: ['nodes', 'm', 'style', 'gap'] });
    expect(on.patches).toContainEqual({ op: 'unset', path: ['nodes', 'm', 'responsive', 'mobile', 'style', 'gap'] });
    const api = await setPreset(noGap, wear, menuDoc(own));
    expect(JSON.stringify(api.patches)).not.toContain('gap');
    const off = await setPreset(withGap, [{ id: 'm', namespace: 'specials', unset: ['stylePreset'] }], menuDoc({ specials: { stylePreset: 'menu-pill' } }));
    expect(off.preset_apply?.[0]).toMatchObject({ cleared: 0, restored: 2 });
    expect(off.patches).toContainEqual({ op: 'set', path: ['nodes', 'm', 'style', 'gap'], value: seed.base.gap });
    expect(off.patches).toContainEqual({ op: 'set', path: ['nodes', 'm', 'responsive', 'mobile', 'style', 'gap'], value: seed.responsive.mobile.gap });
  });
  it('the skin ACTIVE state lane is stripped through the real sb_set', async () => {
    const [akey] = Object.keys(spec.seed.states?.active ?? {});
    expect(akey, 'tab-item seeds an active state').toBeTruthy();
    const d = tabDoc({ states: { active: { style: { [akey]: spec.seed.states!.active![akey] } } } });
    const out = await setPreset(tabPill, [tabLook], d);
    expect(out.preset_apply?.[0].cleared, JSON.stringify(out)).toBe(1);
  });
});

describe('PART_SKIN seeds equal the satellite element defaults', () => {
  const pick = (o: Record<string, unknown> | undefined, keys: string[]) =>
    Object.fromEntries(keys.filter((k) => typeof o?.[k] === 'string').map((k) => [k, o![k]]));
  const drop = (o: Record<string, Record<string, unknown>> | undefined) =>
    Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => Object.keys(v).length));
  for (const [kind, parts] of Object.entries(PART_SKIN)) {
    for (const [part, spec] of Object.entries(parts)) {
      it(`${kind}.${part} (${spec.satellite})`, () => {
        const d = ELEMENTS[spec.satellite]?.defaults as unknown as {
          style?: Record<string, unknown>;
          responsive?: Record<string, { style?: Record<string, unknown> }>;
          states?: Record<string, { style?: Record<string, unknown> }>;
        };
        expect(d, `${spec.satellite} has no catalog defaults`).toBeTruthy();
        expect(spec.seed.base).toEqual(pick(d.style, spec.keys));
        expect(drop(spec.seed.responsive)).toEqual(
          drop(Object.fromEntries(Object.entries(d.responsive ?? {}).map(([bp, v]) => [bp, pick(v?.style, spec.keys)]))),
        );
        expect(drop(spec.seed.states as never)).toEqual(
          drop(Object.fromEntries(['hover', 'active'].map((st) => [st, pick(d.states?.[st]?.style, spec.keys)]))),
        );
        // The claimer's own satellite wiring (SATELLITE_RULES, read off meta.satellite): a
        // family's kind need not be its element's type (`variants` → product-variants).
        const claimer = Object.entries(ELEMENT_PRESET_KINDS).find(([, k]) => k === kind)![0];
        const sat = SATELLITE_RULES[claimer];
        expect(sat?.find((x) => x.type === spec.satellite)?.configKey, `${claimer} wires ${spec.satellite}`).toBe(spec.configKey);
      });
    }
  }
});

describe('saved components through the template tools (kind:"block")', () => {
  async function tool(name: string, args: Record<string, unknown>, rows: unknown[]) {
    const urls: string[] = [];
    const f = (async (url: unknown) => {
      urls.push(String(url));
      return new Response(JSON.stringify({ sectionTemplates: rows, total: rows.length }), { status: 200, headers: { 'content-type': 'application/json' } });
    }) as unknown as typeof fetch;
    const session = new Session('http://x', f);
    (session as unknown as { access: string }).access = 'jwt';
    const { client, close } = await connectedClient({ fetchImpl: f, session });
    const res = (await client.callTool({ name, arguments: { site_id: 's1', ...args } })) as { content: Array<{ text: string }>; isError?: boolean };
    await close();
    return { urls, text: res.content[0].text, isError: res.isError };
  }
  it('sb_templates kind:block asks the platform for blocks, without the built-in layouts', async () => {
    const { urls, text } = await tool('sb_templates', { kind: 'block' }, [{ id: 'c1', name: 'Card', source: 'site' }]);
    expect(urls.some((u) => u.includes('/section-templates?kind=block'))).toBe(true);
    expect(JSON.parse(text).built_in).toBeUndefined();
  });
  it('sb_template_use refuses another site\'s block and a block with no parent_id', async () => {
    const foreign = await tool('sb_template_use', { template_id: 'c1', page_id: 'pg', kind: 'block', parent_id: 'x' }, [{ id: 'c1', source: 'org' }]);
    expect(foreign.text).toMatch(/block_not_shareable/);
    const orphan = await tool('sb_template_use', { template_id: 'c1', page_id: 'pg', kind: 'block' }, [{ id: 'c1', source: 'site' }]);
    expect(orphan.text).toMatch(/needs parent_id/);
  });
});

describe('docs/tools{,.vi}.md list every part the catalog has', async () => {
  const { readFileSync } = await import('node:fs');
  for (const file of ['docs/tools.md', 'docs/tools.vi.md']) {
    it(file, () => {
      const md = readFileSync(file, 'utf8');
      for (const [kind, parts] of Object.entries(PRESET_PART_TABLE)) {
        const row = md.split('\n').find((l) => l.startsWith(`| ${kind} |`));
        expect(row, `${file}: no row for ${kind}`).toBeTruthy();
        for (const [part, spec] of Object.entries(parts)) {
          const label = spec.states.length ? `${part} (${spec.states.join(', ')})` : part;
          expect(row!.split('|')[2], `${file}: ${kind}.${part}`).toMatch(new RegExp(`(^|[ ,])${label.replace(/[()]/g, '\\$&')}(,|\\s*$)`));
        }
      }
    });
  }
});
