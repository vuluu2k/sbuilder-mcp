import { describe, it, expect, beforeEach } from 'vitest';
import { PageDoc } from '../src/domains/site/document.js';
import { addSubtree } from '../src/domains/site/builder.js';
import { clearThemeCache } from '../src/domains/site/theme-fetch.js';
import { PRESET_FAMILIES, STARTER_THEME } from '../src/catalog/theme.generated.js';
import type { StarterTheme, StylePreset } from '../src/catalog/theme-types.js';
import { fakePlatform } from './helpers/platform.js';

/**
 * sb_theme preset_ops (B25) and the grouped read (B24). Every op is tried once for what it
 * does and once for what it refuses, each with its own message; the theme PUT is read back
 * (never the answer alone), and nothing may be sent when a call is refused.
 */

beforeEach(() => clearThemeCache());

const look = (id: string, kind: string, extra: Partial<StylePreset> = {}): StylePreset => ({ id, name: id, kind, base: {}, ...extra });
const THEME = (): StarterTheme => ({
  version: 6,
  colors: [{ id: 'primary', name: 'Primary', value: '#171717' }],
  textStyles: [],
  schemes: [],
  presets: [
    look('badge-pill', 'badge', { base: { borderRadius: '999px' } }),
    look('badge-soft', 'badge', { draft: true }),
    look('tab-pill', 'tab', { parts: { button: { base: { color: '#111111' } } }, responsive: { mobile: { gap: '2px' } }, seed: { config: { tabPosition: 'left' } } }),
    look('button-default', 'button'),
  ],
});

/** A page holding a sale-badge wearing badge-pill and a bare sale-badge, on site s1. `stored`
 *  null = a site that never saved a theme (GET answers {theme:null}). */
function setup(initial: StarterTheme | null = THEME()) {
  let stored = initial;
  const puts: StarterTheme[] = [];
  const p = fakePlatform((method, path, body) => {
    if (path === '/api/sites/s1/theme') {
      if (method === 'PUT') {
        stored = (body as { theme: StarterTheme }).theme;
        puts.push(stored);
      }
      return { theme: structuredClone(stored) };
    }
    return undefined;
  });
  const d = PageDoc.from({ schema_version: 2, root_node_id: '', nodes: {} });
  d.apply(
    addSubtree(d, 'ROOT', {
      type: 'flex-section',
      children: [{ type: 'sale-badge', specials: { stylePreset: 'badge-pill' } }, { type: 'sale-badge' }, { type: 'qr-code' }],
    } as never).patches,
  );
  const badges = Object.values(d.doc.nodes).filter((n) => n.data.type === 'sale-badge').map((n) => n.id);
  p.pages.set('p1', { document: d.doc, rev: 1 });
  return { p, puts, badges, page: () => p.pages.get('p1')!.document as typeof d.doc };
}

async function run(ops: unknown[], opts: { open?: boolean; dry?: boolean } = {}) {
  const s = setup();
  const { call, close } = await s.p.connect();
  if (opts.open !== false) {
    const o = await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
    expect(o.isError, o.text).toBe(false);
  }
  const out = await call('sb_theme', { site_id: 's1', preset_ops: ops, ...(opts.dry ? {} : { dry_run: false }) });
  await close();
  const ids = () => s.puts.at(-1)?.presets.map((x) => x.id);
  return { ...s, out, ids, last: () => s.puts.at(-1) };
}

describe('preset_ops — each op does what it says', () => {
  it('delete removes the look and names the open page’s wearer', async () => {
    const r = await run([{ op: 'delete', id: 'badge-pill' }]);
    expect(r.out.isError, r.out.text).toBe(false);
    expect(r.ids(), 'gone from the saved theme').not.toContain('badge-pill');
    expect(String((r.out.json.notes as string[])[0]), 'names the wearer').toContain(r.badges[0]);
    expect(String((r.out.json.notes as string[])[0])).toMatch(/on another page keeps the id and paints its own values/);
  });

  it('delete of an element default says new elements draw unstyled', async () => {
    const r = await run([{ op: 'delete', id: 'button-default' }]);
    expect(String((r.out.json.notes as string[])[0]), 'the default warning').toMatch(/every new button wears it by default/);
  });

  it('rename', async () => {
    const r = await run([{ op: 'rename', id: 'badge-pill', name: 'Capsule' }]);
    expect(r.last()!.presets.find((x) => x.id === 'badge-pill')!.name).toBe('Capsule');
  });

  it('draft true and false', async () => {
    const r = await run([{ op: 'draft', id: 'badge-pill', draft: true }, { op: 'draft', id: 'badge-soft', draft: false }]);
    expect(r.last()!.presets.find((x) => x.id === 'badge-pill')!.draft, 'drafted').toBe(true);
    expect('draft' in r.last()!.presets.find((x) => x.id === 'badge-soft')!, 'undrafted: the flag is gone').toBe(false);
  });

  it('move before and after', async () => {
    const r = await run([{ op: 'move', id: 'button-default', before: 'badge-pill' }, { op: 'move', id: 'badge-pill', after: 'tab-pill' }]);
    expect(r.ids()).toEqual(['button-default', 'badge-soft', 'tab-pill', 'badge-pill']);
  });

  it('duplicate is a deep copy with parts, responsive and seed, after the original', async () => {
    const r = await run([{ op: 'duplicate', id: 'tab-pill', new_id: 'tab-pill-2', name: 'Pill 2' }]);
    const [src, copy] = ['tab-pill', 'tab-pill-2'].map((id) => r.last()!.presets.find((x) => x.id === id)!);
    expect(copy, 'a copy').toEqual({ ...src, id: 'tab-pill-2', name: 'Pill 2' });
    expect(copy.parts, 'liveness: the source has parts').toBeTruthy();
    expect(r.ids()!.indexOf('tab-pill-2'), 'placed after the original').toBe(r.ids()!.indexOf('tab-pill') + 1);
  });

  it('from_node saves a sale-badge’s look as a badge look, moves it off the node and wears it', async () => {
    const s = setup();
    const { call, close } = await s.p.connect();
    await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
    const bare = s.badges[1];
    const seeded = { ...(s.page().nodes[bare].style as Record<string, string>) };
    expect(seeded.backgroundColor, 'liveness: the badge seeds a fill').toBeTruthy();
    const out = await call('sb_theme', { site_id: 's1', dry_run: false, preset_ops: [{ op: 'from_node', node_id: bare, id: 'badge-mine', name: 'Mine' }] });
    await close();
    expect(out.isError, out.text).toBe(false);
    const made = s.puts.at(-1)!.presets.find((x) => x.id === 'badge-mine')!;
    expect(made.kind).toBe('badge');
    expect(made.base.backgroundColor, 'the fill moved into the look').toBe(seeded.backgroundColor);
    expect(made.base.padding, 'a key the family does not offer stays on the node').toBeUndefined();
    const node = s.page().nodes[bare] as { style: Record<string, unknown>; specials: Record<string, unknown> };
    expect(node.specials.stylePreset, 'the node wears it').toBe('badge-mine');
    expect(node.style.backgroundColor, 'and no longer carries the fill').toBeUndefined();
    expect(node.style.padding, 'its padding stays').toBe(seeded.padding);
  });

  it('a dry run sends nothing and counts the node writes', async () => {
    const s = setup();
    const { call, close } = await s.p.connect();
    await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
    const out = await call('sb_theme', { site_id: 's1', preset_ops: [{ op: 'from_node', node_id: s.badges[1], id: 'badge-mine', name: 'Mine' }] });
    await close();
    expect(out.json.dry_run).toBe(true);
    expect(out.json.node_writes as number, 'the moves are counted').toBeGreaterThan(3);
    expect(s.puts.length, 'nothing sent').toBe(0);
    expect(s.p.writes.filter((w) => w.method === 'PUT'), 'no page save').toEqual([]);
  });
});

describe('preset_ops — each op refuses, with its own message, and nothing is sent', () => {
  const cases: Array<[string, unknown[], RegExp, { open?: boolean }?]> = [
    ['delete: an unknown id', [{ op: 'delete', id: 'nope' }], /preset_ops\[0\]: no preset "nope" on this site/],
    ['rename: no name', [{ op: 'rename', id: 'badge-pill', name: ' ' }], /preset_ops\[0\]: needs a name/],
    ['draft: not a boolean', [{ op: 'draft', id: 'badge-pill', draft: 'yes' }], /draft is true or false/],
    ['move: both before and after', [{ op: 'move', id: 'badge-pill', before: 'tab-pill', after: 'tab-pill' }], /move takes ONE of before \/ after/],
    ['move: onto itself', [{ op: 'move', id: 'badge-pill', before: 'badge-pill' }], /move takes ONE of before \/ after, naming another preset/],
    ['duplicate: the new id is taken, naming both', [{ op: 'duplicate', id: 'badge-pill', new_id: 'tab-pill', name: 'X' }], /preset "tab-pill" already exists \(tab "tab-pill"\) — duplicate of "badge-pill" needs a new id/],
    ['from_node: no page open', [{ op: 'from_node', node_id: 'x', id: 'mine', name: 'M' }], /from_node reads the OPEN page/, { open: false }],
    ['from_node: the id is taken, naming both', [{ op: 'from_node', node_id: '@1', id: 'badge-soft', name: 'M' }], /preset "badge-soft" already exists \(badge "badge-soft"\) — from_node of .* needs a new id/],
    ['from_node: a node already wearing a held look of its family', [{ op: 'from_node', node_id: '@0', id: 'badge-mine', name: 'M' }], /already wears "badge-pill" \(badge "badge-pill"\) — from_node saves a node with no look of its own; to start from that look use \{op:"duplicate",id:"badge-pill",new_id,name\}/],
    ['from_node: a node with no family', [{ op: 'from_node', node_id: '@qr', id: 'mine', name: 'M' }], /is a qr-code, which takes no look family/],
    ['an unknown op', [{ op: 'explode', id: 'badge-pill' }], /preset_ops\[0\]\.op must be one of delete, rename, draft, move, duplicate, from_node/],
    ['a key the op does not take', [{ op: 'rename', id: 'badge-pill', name: 'X', kind: 'tab' }], /rename takes id, name — not kind/],
  ];
  for (const [name, ops, msg, opts] of cases) {
    it(name, async () => {
      const s = setup();
      const resolved = JSON.parse(
        JSON.stringify(ops)
          .replace('"@0"', JSON.stringify(s.badges[0]))
          .replace('"@1"', JSON.stringify(s.badges[1]))
          .replace('"@qr"', JSON.stringify(Object.values(s.page().nodes).find((n) => n.data.type === 'qr-code')!.id)),
      );
      const { call, close } = await s.p.connect();
      if (opts?.open !== false) await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
      const out = await call('sb_theme', { site_id: 's1', dry_run: false, preset_ops: resolved });
      await close();
      expect(out.isError, `${name}: refused`).toBe(true);
      expect(out.text, name).toMatch(msg);
      expect(s.puts.length, `${name}: nothing sent`).toBe(0);
    });
  }
});

describe('a starter-origin write keeps the ledger', () => {
  it('deleting a starter on a site with no stored theme PUTs a seededStarters that lists it', async () => {
    expect(STARTER_THEME.seededStarters, 'liveness: the starter carries the ledger').toContain('badge-pill');
    const s = setup(null);
    const { call, close } = await s.p.connect();
    const out = await call('sb_theme', { site_id: 's1', dry_run: false, preset_ops: [{ op: 'delete', id: 'badge-pill' }] });
    await close();
    expect(out.isError, out.text).toBe(false);
    const put = s.puts.at(-1)!;
    expect(put.presets.map((p) => p.id), 'deleted').not.toContain('badge-pill');
    expect(put.seededStarters, 'the ledger says it was offered, so the server never re-adds it').toContain('badge-pill');
  });
});

describe('the read (B24)', () => {
  it('lists looks grouped by family with draft and parts, and the family table once per session', async () => {
    const s = setup();
    const { call, close } = await s.p.connect();
    const first = await call('sb_theme', { site_id: 's1' });
    const second = await call('sb_theme', { site_id: 's1' });
    await close();
    const presets = first.json.presets as Record<string, Array<Record<string, unknown>>>;
    expect(presets.badge, 'grouped').toEqual([{ id: 'badge-pill', name: 'badge-pill' }, { id: 'badge-soft', name: 'badge-soft', draft: true }]);
    expect(presets.tab, 'parts named').toEqual([{ id: 'tab-pill', name: 'tab-pill', parts: ['button'] }]);
    expect(first.json.families, 'the family table').toEqual(PRESET_FAMILIES);
    expect(String(first.json.families_note)).toMatch(/preset_ops \[\{op:"delete",id\}/);
    expect(second.json.families, 'said once').toBeUndefined();
  });

  it('the family table carries every wave-2 family with its elements, keys and parts', () => {
    expect(PRESET_FAMILIES.badge.elements.sort()).toEqual(['cart-count', 'sale-badge']);
    expect(PRESET_FAMILIES.overlay.elements.sort()).toEqual(['cart-drawer', 'dropdown-panel', 'menu-drawer', 'popup']);
    expect(PRESET_FAMILIES.price.parts?.compare.deny).toContain('color');
    expect(PRESET_FAMILIES.variants.parts?.option.states).toEqual(['hover', 'active']);
    expect(PRESET_FAMILIES.quantity.parts?.button.keys).toContain('backgroundColor');
    expect(PRESET_FAMILIES.tab.seed).toBe('config.tabPosition');
    for (const [kind, f] of Object.entries(PRESET_FAMILIES)) {
      for (const k of ['width', 'height', 'minWidth', 'maxWidth'])
        if (['badge', 'card', 'overlay', 'price', 'variants', 'quantity'].includes(kind)) expect(f.keys, `${kind} offers ${k}`).not.toContain(k);
    }
    expect(STARTER_THEME.presets.filter((p) => p.kind === 'card').length, 'starters shipped').toBeGreaterThanOrEqual(3);
  });
});

describe('sb_theme waits its turn with the open page (preset_ops writes it)', () => {
  it('an sb_set sent beside a from_node runs after it: the theme lands first, both node edits survive', async () => {
    const s = setup();
    const order: string[] = [];
    let slowFirst = false;
    // The FIRST theme read after the open is slow — the gap an unserialized sb_set fell into.
    const { call, close } = await s.p.connect((f) => (async (input: string | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = (init?.method ?? 'GET').toUpperCase();
      const what = url.pathname.endsWith('/theme') ? 'theme' : url.pathname.endsWith('/source') ? 'source' : url.pathname;
      if (what === 'theme' && method === 'GET' && slowFirst) {
        slowFirst = false;
        await new Promise((r) => setTimeout(r, 80));
      }
      order.push(`${method} ${what}`);
      return f(input, init);
    }) as typeof fetch);
    await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
    const [bare, other] = [s.badges[1], s.badges[0]];
    order.length = 0;
    slowFirst = true;
    const [theme, set] = await Promise.all([
      call('sb_theme', { site_id: 's1', dry_run: false, preset_ops: [{ op: 'from_node', node_id: bare, id: 'badge-mine', name: 'Mine' }] }),
      call('sb_set', { id: other, namespace: 'style', keys: { margin: '3px' }, base: true, dry_run: false }),
    ]);
    await close();
    expect(theme.isError, theme.text).toBe(false);
    expect(set.isError, set.text).toBe(false);
    const writes = order.filter((o) => o.startsWith('PUT'));
    expect(writes.length, `liveness: the theme and both page saves were sent (${order.join(', ')})`).toBeGreaterThanOrEqual(3);
    expect(writes[0], `the theme is saved before any page save (${writes.join(', ')})`).toBe('PUT theme');
    const doc = s.page().nodes as Record<string, { style?: Record<string, unknown>; specials?: Record<string, unknown> }>;
    expect(doc[bare].specials?.stylePreset, 'from_node landed').toBe('badge-mine');
    expect(doc[other].style?.margin, 'sb_set landed').toBe('3px');
  });
});
