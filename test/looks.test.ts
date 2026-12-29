import { describe, it, expect } from 'vitest';
import { LOOK_LIST_BLOCK } from '../src/catalog/lookblock.generated.js';
import { BASE_ONLY_CONFIG } from '../src/catalog/elements.generated.js';
import { PATTERN_BY_ID, placePattern } from '../src/domains/site/patterns.js';
import { PageDoc } from '../src/domains/site/document.js';
import { addSubtree, duplicateNode } from '../src/domains/site/builder.js';
import { validateForSave } from '../src/domains/site/validate.js';
import { reviewDesign } from '../src/domains/site/review.js';
import { lookSupply } from '../src/domains/site/looks.js';
import { SEED_COPY_VI } from '../src/domains/site/seedcopy.js';
import { SEED_COPY_KEYS } from '../src/domains/site/storepage.js';

type N = { id: string; data: { type: string; parent: string | null; nodes: string[] }; style: Record<string, unknown>; config: Record<string, unknown>; specials: Record<string, unknown>; events?: Array<{ action: string }>; bindings?: Array<{ source: string; target?: { action?: string } }> };
const tokens = { headingColor: '#2E2A3B', buttonBg: '#E8557A', sectionPadding: '80px 24px' };
const blank = () => PageDoc.from({ schema_version: 2, root_node_id: '', nodes: {} });
const all = (d: PageDoc) => Object.values(d.doc.nodes) as unknown as N[];
const lookList = (d: PageDoc, from = 0) => all(d).filter((n) => n.data.type === 'list-dataset' && n.config.datasetSource === 'look')[from];
const placed = () => {
  const p = PATTERN_BY_ID.get('sb_look_carousel')!;
  const d = blank();
  d.apply(placePattern(d, p.build(tokens)!, 0, p.tree!(tokens)).patches);
  return d;
};
const looky = (d: PageDoc) => reviewDesign(d, { pageType: 'page' }).filter((f) => /^(look_|focus_panel)/.test(f.code)).map((f) => `${f.code}:${f.type}`);

describe('sb_look_carousel', () => {
  it('places the editor\'s whole block, storable, under ids of its own', () => {
    const d = placed();
    expect(validateForSave(d)).toEqual([]);
    expect(all(d).some((n) => n.id in LOOK_LIST_BLOCK.nodes)).toBe(false);
    expect(all(d).length).toBeGreaterThan(Object.keys(LOOK_LIST_BLOCK.nodes).length);
    const json = JSON.stringify(d.doc.nodes);
    expect(json).toContain('"action":"buy_look"');
    expect(json).toContain('"action":"add_to_cart"');
    expect(json).not.toMatch(/"look_\d+"/);
  });

  it('keeps the panel pointing at the card it was copied with', () => {
    const d = placed();
    const list = lookList(d);
    expect((d.node(list.data.nodes[0]) as unknown as N).data.nodes).toContain(list.config.focusPanelId);
    expect(looky(d)).toEqual([]);
  });

  it('wears the page\'s heading ink', () => {
    const title = all(placed()).find((n) => n.bindings?.some((b) => b.source === 'look.title') && n.data.type === 'text-dataset')!;
    expect(title.style.color).toBe(tokens.headingColor);
  });

  it('has Vietnamese for every word it mints', () => {
    const words = (Object.values(LOOK_LIST_BLOCK.nodes) as N[]).flatMap((n) => SEED_COPY_KEYS.map((k) => n.specials?.[k])).filter((v): v is string => typeof v === 'string' && v !== '');
    expect(words.length).toBeGreaterThan(5);
    expect(words.filter((w) => !SEED_COPY_VI[w])).toEqual([]);
  });
});

describe('a copy\'s pointers follow the copy', () => {
  it('duplicates a look list with a panel of its own', () => {
    const d = placed();
    d.apply(duplicateNode(d, all(d).find((n) => n.data.type === 'flex-section')!.id).patches);
    const [a, b] = [lookList(d, 0), lookList(d, 1)];
    expect(b.config.focusPanelId).not.toBe(a.config.focusPanelId);
    expect((d.node(b.data.nodes[0]) as unknown as N).data.nodes).toContain(b.config.focusPanelId);
  });

  it('moves an id inside events and JSON, and keeps a link that leaves the copy', () => {
    const d = blank();
    d.apply(addSubtree(d, d.doc.root_node_id, { type: 'flex-section', children: [{ type: 'button' }, { type: 'text' }] }).patches);
    d.apply(addSubtree(d, d.doc.root_node_id, { type: 'flex-section' }).patches);
    const root = [...d.node(d.doc.root_node_id).data.nodes];
    const [btn, txt] = d.node(root[0]).data.nodes;
    d.apply([
      { op: 'set', path: ['nodes', btn, 'events'], value: [{ id: 'e', name: 'click', action: 'toggle_element', payload: { targetId: txt, other: root[1] } }] },
      { op: 'set', path: ['nodes', btn, 'specials', 'rules'], value: JSON.stringify([{ field: txt }]) },
      { op: 'set', path: ['nodes', txt, 'specials', 'text'], value: `see ${btn}` },
    ]);
    const { patches, map } = duplicateNode(d, root[0]);
    d.apply(patches);
    const copy = d.node(map[btn]) as unknown as { events: Array<{ payload: unknown }>; specials: { rules: string } };
    expect(copy.events[0].payload).toEqual({ targetId: map[txt], other: root[1] });
    expect(JSON.parse(copy.specials.rules)).toEqual([{ field: map[txt] }]);
    expect((d.node(map[txt]) as unknown as N).specials.text).toBe(`see ${btn}`);
  });
});

describe('sb_review on looks', () => {
  /** The placed block, broken one way. */
  const broken = (edit: (d: PageDoc) => void) => {
    const d = placed();
    edit(d);
    return looky(d);
  };
  const set = (d: PageDoc, id: string, ns: string, key: string, value: unknown) => d.apply([{ op: 'set', path: ['nodes', id, ns, key], value }]);

  it('names the photo, the pieces and the buy button when no look list is above them', () => {
    const got = broken((d) => set(d, lookList(d).id, 'config', 'datasetSource', 'product'));
    expect(got).toEqual(expect.arrayContaining(['look_no_card:look-image', 'look_no_card:list-dataset', 'look_no_card:button']));
  });

  it('names a buy button inside the list of pieces', () => {
    expect(
      broken((d) => {
        const add = all(d).find((n) => n.bindings?.some((b) => b.target?.action === 'add_to_cart'))!;
        d.apply([{ op: 'set', path: ['nodes', add.id, 'events'], value: [{ id: 'e', name: 'click', action: 'buy_look', payload: {} }] }]);
      }),
    ).toEqual(['look_no_card:button']);
  });

  it('goes by the nearest list: a look field in a product list, or in the pieces, shows nothing', () => {
    const pieces = (d: PageDoc) => all(d).find((n) => n.config.collectionType === 'look_items')!;
    const inCard = (d: PageDoc) => all(d).find((n) => n.data.parent === pieces(d).data.nodes[0])!;
    const title = (d: PageDoc) =>
      d.apply([{ op: 'set', path: ['nodes', inCard(d).id, 'bindings'], value: [{ id: 'b', field: 'specials.boundText', source: 'look.title' }] }]);
    expect(broken(title)).toEqual([`look_no_card:${inCard(placed()).data.type}`]);
    // An ordinary product list in the look's card: the numbers in it have no piece either.
    expect(broken((d) => set(d, pieces(d).id, 'config', 'collectionType', 'all_products')).length).toBeGreaterThan(0);
    // The kind left behind on a list of something else is not a list of pieces.
    const d = blank();
    d.apply(addSubtree(d, d.doc.root_node_id, { type: 'flex-section', children: [{ type: 'list-dataset', config: { datasetSource: 'category', collectionType: 'look_items' } }] }).patches);
    expect(looky(d)).toEqual([]);
  });

  it('names a panel that is no child of the card, and leaves the pointer another layout keeps', () => {
    expect(broken((d) => set(d, lookList(d).id, 'config', 'layout', 'slide'))).toEqual([]);
    expect(broken((d) => set(d, lookList(d).id, 'config', 'focusPanelId', 'gone'))).toEqual(['focus_panel_dead:list-dataset']);
  });

  it('says when the site has too few looks, by layout', () => {
    const d = placed();
    expect(lookSupply(d.doc.nodes, 0)).toMatch(/no published look/);
    expect(lookSupply(d.doc.nodes, 2)).toMatch(/2 published looks.*three/);
    expect(lookSupply(d.doc.nodes, 3)).toBeNull();
    set(d, lookList(d).id, 'config', 'layout', 'slide');
    expect(lookSupply(d.doc.nodes, 1)).toBeNull();
  });
});

it('writes the panel pointer to base, where the renderer reads it', () => {
  expect(BASE_ONLY_CONFIG).toEqual(expect.arrayContaining(['focusPanelId', 'focusLoop']));
});
