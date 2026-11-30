import { describe, it, expect, beforeEach } from 'vitest';
import { PageDoc } from '../src/domains/site/document.js';
import { addSubtree } from '../src/domains/site/builder.js';
import { clearThemeCache } from '../src/domains/site/theme-fetch.js';
import { ELEMENTS } from '../src/catalog/elements.generated.js';
import { STARTER_THEME } from '../src/catalog/theme.generated.js';
import type { StarterTheme } from '../src/catalog/theme-types.js';
import { fakePlatform } from './helpers/platform.js';
import { SPEC_APP_BLOCK_ID } from '../src/core/tree.js';

/**
 * sb_theme: A LOOK EDIT REACHES THE OPEN PAGE'S WEARERS (editor theme store handOverWearers,
 * web_builder 23003d930 — editor/test/preset-edit-handover.test.ts is the case list). A
 * `presets` / `preset_parts` patch or a `preset_ops` delete re-runs the hand-over for every node
 * of the open page wearing the look, as an EDIT: only the (key, lane) pairs whose held status
 * changed. The node writes land in the same call, after the theme PUT; a dry run sends neither.
 * The step-by-step writes themselves are pinned against the editor in preset-parity.test.ts.
 */

beforeEach(() => clearThemeCache());

const SEED = (ELEMENTS.countdown.defaults as { config: Record<string, unknown> }).config;

/** A page with two countdowns, one wearing countdown-elevated (a starter holding no colour var).
 *  `sealed`: a third wearer inside an app block. `failSave`: every page save answers 500. */
function setup(opts: { sealed?: boolean; failSave?: boolean } = {}) {
  let stored = structuredClone(STARTER_THEME) as StarterTheme;
  const puts: StarterTheme[] = [];
  const p = fakePlatform((method, path, body) => {
    if (opts.failSave && method === 'PUT' && /\/pages\/p1\/source$/.test(path)) return { error: 'boom', __status: 500 };
    if (path !== '/api/sites/s1/theme') return undefined;
    if (method === 'PUT') {
      stored = (body as { theme: StarterTheme }).theme;
      puts.push(stored);
    }
    return { theme: structuredClone(stored) };
  });
  const d = PageDoc.from({ schema_version: 2, root_node_id: '', nodes: {} });
  d.apply(
    addSubtree(d, 'ROOT', {
      type: 'flex-section',
      children: [{ type: 'countdown', specials: { stylePreset: 'countdown-elevated' } }, { type: 'countdown' }],
    } as never).patches,
  );
  if (opts.sealed) {
    d.apply(
      addSubtree(d, 'ROOT', {
        type: 'flex-section',
        children: [{ type: 'countdown', specials: { stylePreset: 'countdown-elevated' } }],
      } as never).patches,
    );
  }
  const [worn, bare, inBlock] = Object.values(d.doc.nodes).filter((n) => n.data.type === 'countdown').map((n) => n.id);
  if (opts.sealed) {
    const block = d.doc.nodes[inBlock].data.parent!;
    d.apply([{ op: 'set', path: ['nodes', block, 'specials', SPEC_APP_BLOCK_ID], value: 'inst_1/hero' }]);
  }
  p.pages.set('p1', { document: d.doc, rev: 1 });
  const config = (id: string) => (p.pages.get('p1')!.document as typeof d.doc).nodes[id].config as Record<string, unknown>;
  return { p, puts, worn, bare, inBlock, config, held: () => puts.at(-1)!.presets.find((x) => x.id === 'countdown-elevated') };
}

async function session(open = true, opts: { sealed?: boolean; failSave?: boolean } = {}) {
  const s = setup(opts);
  const { call, close } = await s.p.connect();
  if (open) expect((await call('sb_page_open', { site_id: 's1', page_id: 'p1' })).isError).toBe(false);
  return { ...s, call, close };
}

describe('liveness (read the fixture)', () => {
  it('the countdown seeds the colours, and countdown-elevated holds none of their vars', () => {
    expect(SEED.boxColor, 'a seeded box colour').toBeTruthy();
    expect(SEED.digitColor, 'a seeded digit colour').toBeTruthy();
    const look = STARTER_THEME.presets.find((x) => x.id === 'countdown-elevated')!;
    expect(Object.keys(look.base).filter((k) => k.startsWith('--wb-cd-')), 'no colour var').toEqual([]);
  });
});

describe('sb_theme presets: a key the look gains / loses', () => {
  it('gaining Box colour takes the wearer’s seed boxColor off and names it; a non-wearer is untouched', async () => {
    const s = await session();
    expect(s.config(s.worn).boxColor, 'liveness: the wearer holds the seed').toBe(SEED.boxColor);
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    await s.close();
    expect(out.isError, out.text).toBe(false);
    expect(s.held()!.base['--wb-cd-box'], 'the theme holds the var').toBe('#ff0000');
    expect(out.json.handed_over, 'the wearer is listed').toEqual({ 'countdown-elevated': [s.worn] });
    expect(s.config(s.worn).boxColor, 'handed over').toBeUndefined();
    expect(s.config(s.worn).digitColor, 'a var the look does not hold stays').toBe(SEED.digitColor);
    expect(s.config(s.bare).boxColor, 'a non-wearer keeps its own').toBe(SEED.boxColor);
  });

  it('losing it ("" removes the key) puts the seed back', async () => {
    const s = await session();
    await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    expect(s.config(s.worn).boxColor, 'liveness: off').toBeUndefined();
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '' } } });
    await s.close();
    expect(out.isError, out.text).toBe(false);
    expect(Object.hasOwn(s.held()!.base, '--wb-cd-box'), 'the key left the look').toBe(false);
    expect(s.config(s.worn).boxColor, 'the seed is back').toBe(SEED.boxColor);
  });

  it('an author value equal to the seed survives an edit of ANOTHER key (the edit rule)', async () => {
    const s = await session();
    await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    const set = await s.call('sb_set', { id: s.worn, namespace: 'config', base: true, keys: { boxColor: SEED.boxColor }, dry_run: false });
    expect(set.isError, set.text).toBe(false);
    expect(s.config(s.worn).boxColor, 'liveness: the author typed the seed back').toBe(SEED.boxColor);
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-digit': '#00ff00' } } });
    await s.close();
    expect(out.isError, out.text).toBe(false);
    expect(s.config(s.worn).digitColor, 'liveness: the gained key was handed over').toBeUndefined();
    expect(s.config(s.worn).boxColor, 'the author’s value stays').toBe(SEED.boxColor);
  });

  it('a dry run sends neither the theme nor the page, and says who it would change', async () => {
    const s = await session();
    const out = await s.call('sb_theme', { site_id: 's1', presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    await s.close();
    expect(out.json.dry_run).toBe(true);
    expect(out.json.handed_over, 'named').toEqual({ 'countdown-elevated': [s.worn] });
    expect(out.json.node_writes, 'counted').toBe(1);
    expect(s.puts.length, 'no theme PUT').toBe(0);
    expect(s.config(s.worn).boxColor, 'the page is untouched').toBe(SEED.boxColor);
  });

  it('with no page open the theme is written and nothing is handed over', async () => {
    const s = await session(false);
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    await s.close();
    expect(out.isError, out.text).toBe(false);
    expect(s.held()!.base['--wb-cd-box'], 'saved').toBe('#ff0000');
    expect(out.json.handed_over, 'nobody on a page').toBeUndefined();
    expect(s.config(s.worn).boxColor, 'untouched').toBe(SEED.boxColor);
  });
});

describe('sb_theme preset_ops delete restores', () => {
  it('deleting the look puts back every seed it had taken over on the open page', async () => {
    const s = await session();
    await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    expect(s.config(s.worn).boxColor, 'liveness: off').toBeUndefined();
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, preset_ops: [{ op: 'delete', id: 'countdown-elevated' }] });
    await s.close();
    expect(out.isError, out.text).toBe(false);
    expect(s.held(), 'gone').toBeUndefined();
    expect(out.json.handed_over, 'the wearer is listed').toEqual({ 'countdown-elevated': [s.worn] });
    expect(s.config(s.worn).boxColor, 'restored').toBe(SEED.boxColor);
  });
});

describe('sb_set stylePreset: the config lane in the same save', () => {
  it('a progress look takes a bar’s seed-equal config off, pins a narrower author colour with null, and leaving restores', async () => {
    const s = setup();
    const doc = s.p.pages.get('p1')!.document as { nodes: Record<string, { data: { type: string }; config: Record<string, unknown>; responsive?: Record<string, { config?: Record<string, unknown> }> }> };
    const section = Object.values(doc.nodes).find((n) => n.data.type === 'flex-section')!;
    const d = PageDoc.from(doc as never);
    d.apply(addSubtree(d, (section as unknown as { id: string }).id, { type: 'free-ship-bar' } as never).patches);
    const bar = Object.values(d.doc.nodes).find((n) => n.data.type === 'free-ship-bar')!;
    (bar as unknown as { responsive: Record<string, unknown> }).responsive = { mobile: { config: { trackColor: '#00aa11' } } };
    s.p.pages.set('p1', { document: d.doc, rev: 1 });
    const seed = (ELEMENTS['free-ship-bar'].defaults as { config: Record<string, unknown> }).config;
    expect(bar.config?.fillColor, 'liveness: seeded fill').toBe(seed.fillColor);
    const { call, close } = await s.p.connect();
    await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
    const on = await call('sb_set', { id: bar.id, namespace: 'specials', keys: { stylePreset: 'progress-soft' }, dry_run: false });
    expect(on.isError, on.text).toBe(false);
    const cfg = () => s.config(bar.id);
    expect(Object.hasOwn(cfg(), 'fillColor'), 'the seed fill is handed over').toBe(false);
    expect(cfg().trackColor, 'base track: the NULL pin under the phone’s own colour').toBeNull();
    const off = await call('sb_set', { id: bar.id, namespace: 'specials', unset: ['stylePreset'], dry_run: false });
    await close();
    expect(off.isError, off.text).toBe(false);
    expect(cfg().fillColor, 'leaving restores the fill').toBe(seed.fillColor);
    expect(cfg().trackColor, 'and the track over the pin').toBe(seed.trackColor);
  });
});

describe('wearers the hand-over cannot write', () => {
  it('a wearer inside an app block is skipped and named; the theme lands and the outside wearer is handed over', async () => {
    const s = await session(true, { sealed: true });
    expect(s.config(s.inBlock).boxColor, 'liveness: the sealed wearer holds the seed').toBe(SEED.boxColor);
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    await s.close();
    expect(out.isError, out.text).toBe(false);
    expect(s.held()!.base['--wb-cd-box'], 'the theme PUT landed').toBe('#ff0000');
    expect(s.config(s.worn).boxColor, 'liveness: the outside wearer is handed over').toBeUndefined();
    expect(s.config(s.inBlock).boxColor, 'the block interior is untouched').toBe(SEED.boxColor);
    expect(out.json.not_handed_over, 'the skipped wearer is named').toEqual({ 'countdown-elevated': [s.inBlock] });
    expect(out.json.handed_over, 'only the outside one').toEqual({ 'countdown-elevated': [s.worn] });
  });

  it('a failed page save after the theme PUT names the wearers and the re-pick, not the from_node wording', async () => {
    const s = await session(true, { failSave: true });
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    await s.close();
    expect(out.isError, 'liveness: the save failed').toBe(true);
    expect(s.puts.length, 'the theme was written').toBe(1);
    expect(out.text).toMatch(new RegExp(`NOT handed over: ${s.worn} \\(countdown-elevated\\).*sb_set stylePreset`));
    expect(out.text, 'no from_node wording').not.toMatch(/moved onto/);
  });

  it('after a DELETE, a failed page save names the seeds to write back, never a re-pick of the deleted look', async () => {
    const s = await session(false, { failSave: true });
    // The wearer was already handed over (its boxColor is off) before the page is opened.
    const doc = s.p.pages.get('p1')!.document as { nodes: Record<string, { config: Record<string, unknown> }> };
    delete doc.nodes[s.worn].config.boxColor;
    expect((await s.call('sb_page_open', { site_id: 's1', page_id: 'p1' })).isError).toBe(false);
    const t = await s.call('sb_theme', { site_id: 's1', dry_run: false, presets: { 'countdown-elevated': { '--wb-cd-box': '#ff0000' } } });
    expect(t.isError, 'liveness: nothing to hand over, so no page save').toBe(false);
    const out = await s.call('sb_theme', { site_id: 's1', dry_run: false, preset_ops: [{ op: 'delete', id: 'countdown-elevated' }] });
    await s.close();
    expect(out.isError, 'liveness: the save failed').toBe(true);
    expect(s.held(), 'the delete was saved').toBeUndefined();
    expect(out.text).toMatch(new RegExp(`DELETED look did not get their seeds back: ${s.worn} \\(countdown-elevated\\)`));
    expect(out.text, 'the seed to write back').toContain(`${s.worn} config.boxColor=${JSON.stringify(SEED.boxColor)}`);
    expect(out.text, 'no re-pick of a look that is gone').not.toMatch(/<that look>/);
  });
});
