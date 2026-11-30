import { describe, it, expect } from 'vitest';
import { PageDoc } from '../src/domains/site/document.js';
import { addSubtree } from '../src/domains/site/builder.js';
import { fakePlatform } from './helpers/platform.js';

/**
 * Saved components (section templates with kind=block) through the template tools. The
 * platform's list with NO ?kind answers sections only (web_builder sectiontemplates rest), so a
 * tool that reads that list alone cannot see a component: the fixture below holds a block ONLY
 * in the ?kind=block list, which is the shape that hid it.
 */

function platform() {
  const block = { id: 'c1', name: 'Card', source: 'site', rev: 3, kind: 'block' };
  const foreign = { id: 'c2', name: 'Shared', source: 'org', kind: 'block' };
  const section = { id: 's9', name: 'Hero', source: 'site', rev: 1 };
  const sent: Array<{ method: string; path: string; query: string; body: unknown }> = [];
  const p = fakePlatform((method, path, body, query) => {
    if (!path.startsWith('/api/sites/s1/section-templates')) return undefined;
    sent.push({ method, path, query, body });
    if (method === 'GET' && path === '/api/sites/s1/section-templates') {
      const rows = query === '?kind=block' ? [block, foreign] : query === '' ? [section] : [];
      return { sectionTemplates: rows, total: rows.length };
    }
    return {};
  });
  const d = PageDoc.from({ schema_version: 2, root_node_id: '', nodes: {} });
  d.apply(addSubtree(d, 'ROOT', { type: 'flex-section', children: [{ type: 'heading' }] } as never).patches);
  p.pages.set('p1', { document: d.doc, rev: 1 });
  const heading = Object.values(d.doc.nodes).find((n) => n.data.type === 'heading')!.id;
  return { p, sent, heading };
}

describe('saved components (kind=block) through the template tools', () => {
  it('sb_templates with no kind asks for the components separately and lists them', async () => {
    const { p, sent } = platform();
    const { call, close } = await p.connect();
    const out = await call('sb_templates', { site_id: 's1' });
    await close();
    expect(sent.map((s) => s.query), 'both lists asked for').toEqual(['', '?kind=block']);
    expect((out.json.sectionTemplates as Array<{ id: string }>).map((c) => c.id), 'the section list holds no component (liveness)').toEqual(['s9']);
    expect((out.json.components as Array<{ id: string }>).map((c) => c.id), 'the components are listed').toEqual(['c1', 'c2']);
    expect(out.json.built_in, 'built-ins still offered').toBeTruthy();
  });

  it('sb_templates kind:"section" asks once and lists no components', async () => {
    const { p, sent } = platform();
    const { call, close } = await p.connect();
    const out = await call('sb_templates', { site_id: 's1', kind: 'section' });
    await close();
    expect(sent.map((s) => s.query)).toEqual(['?kind=section']);
    expect(out.json.components).toBeUndefined();
  });

  it('template_save with template_id overwrites a block-only row', async () => {
    const { p, sent, heading } = platform();
    const { call, close } = await p.connect();
    await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
    const out = await call('sb_store', { action: 'template_save', site_id: 's1', node_id: heading, template_id: 'c1', template_kind: 'block', dry_run: false });
    await close();
    expect(out.isError, out.text).toBe(false);
    const put = sent.find((s) => s.method === 'PUT');
    expect(put?.path, 'the block’s document is replaced').toBe('/api/sites/s1/section-templates/c1/document');
    expect((put?.body as { rev?: number }).rev, 'fenced on the block row’s rev').toBe(3);
  });

  it('template_save names a template that is in neither list', async () => {
    const { p, heading } = platform();
    const { call, close } = await p.connect();
    await call('sb_page_open', { site_id: 's1', page_id: 'p1' });
    const out = await call('sb_store', { action: 'template_save', site_id: 's1', node_id: heading, template_id: 'zz', template_kind: 'block', dry_run: false });
    await close();
    expect(out.isError).toBe(true);
    expect(out.text).toMatch(/no section template "zz"/);
  });
});

describe('sb_store template_remove deletes a saved component', () => {
  async function remove(args: Record<string, unknown>) {
    const { p, sent } = platform();
    const { call, close } = await p.connect();
    const out = await call('sb_store', { action: 'template_remove', site_id: 's1', ...args });
    await close();
    return { out, deletes: sent.filter((s) => s.method === 'DELETE').map((s) => s.path) };
  }
  it('a dry run names the component and deletes nothing', async () => {
    const { out, deletes } = await remove({ template_id: 'c1' });
    expect(out.json).toMatchObject({ dry_run: true, would_delete: { id: 'c1', name: 'Card', kind: 'block' } });
    expect(deletes).toEqual([]);
  });
  it('deletes a block-only row', async () => {
    const { out, deletes } = await remove({ template_id: 'c1', dry_run: false });
    expect(out.isError, out.text).toBe(false);
    expect(deletes).toEqual(['/api/sites/s1/section-templates/c1']);
  });
  it('refuses a SECTION template unless template_kind:"section" says so', async () => {
    const refused = await remove({ template_id: 's9', dry_run: false });
    expect(refused.out.isError).toBe(true);
    expect(refused.out.text).toMatch(/is a SECTION template, not a saved component — pass template_kind:"section"/);
    expect(refused.deletes, 'nothing deleted').toEqual([]);
    const said = await remove({ template_id: 's9', template_kind: 'section', dry_run: false });
    expect(said.deletes, 'explicit: deleted').toEqual(['/api/sites/s1/section-templates/s9']);
  });
  it('refuses another owner’s template and an unknown id, deleting nothing', async () => {
    const org = await remove({ template_id: 'c2', dry_run: false });
    expect(org.out.text).toMatch(/is not this site's own \(source: org\)/);
    expect(org.deletes).toEqual([]);
    const none = await remove({ template_id: 'zz', dry_run: false });
    expect(none.out.text).toMatch(/no template "zz"/);
    expect(none.deletes).toEqual([]);
  });
});
