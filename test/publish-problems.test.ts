import { describe, it, expect } from 'vitest';
import { fakePlatform } from './helpers/platform.js';

// sb_publish's dry run carries the platform's own pre-publish problems
// (GET /api/sites/{id}/publish/preview?pageIds=…). An older platform answers
// 404: the dry run says the check did not run and is otherwise unchanged.
describe('sb_publish dry run: the platform pre-publish problems', () => {
  const PROBLEMS = [
    { code: 'link_unpublished', pageId: 'pg_home', nodeId: 'btn_1', detail: '/gioi-thieu' },
    { code: 'seo_title_empty', pageId: 'pg_home', detail: 'Trang chủ' },
  ];
  const pages = { pages: [{ id: 'pg_home', name: 'Trang chủ', slug: '', type: 'page' }] };

  const run = async (preview: (query: string) => unknown) => {
    const seen: string[] = [];
    const p = fakePlatform((method, path, _body, query) => {
      if (method !== 'GET') return undefined;
      if (path === '/api/sites/s1/pages') return pages;
      if (path === '/api/sites/s1/publish/preview') {
        seen.push(query);
        return preview(query);
      }
      return undefined;
    });
    const { call, close } = await p.connect();
    try {
      const r = await call('sb_publish', { site_id: 's1', page_id: 'pg_home' });
      expect(r.isError, r.text).toBe(false);
      expect(p.writes, 'a dry run wrote').toEqual([]);
      return { json: r.json, seen };
    } finally {
      await close();
    }
  };

  it('adds problems and problems_total for the pages the body names', async () => {
    const { json, seen } = await run(() => ({
      preview: { pages: [], shared: [], problems: PROBLEMS, problemsTotal: 7 },
    }));
    expect(seen, 'preview not asked for the body pageIds').toEqual(['?pageIds=pg_home']);
    expect(json.problems).toEqual(PROBLEMS);
    expect(json.problems_total).toBe(7);
    expect(json.problems_note, 'note on a good answer').toBeUndefined();
    expect(json.body).toEqual({ pageIds: ['pg_home'] });
  });

  it('a 404 adds problems_note and leaves every other key as before', async () => {
    const ok = await run(() => ({ preview: { pages: [], shared: [], problems: [], problemsTotal: 0 } }));
    const old = await run(() => ({ __status: 404, error: 'not found', code: 'not_found' }));
    expect(old.seen.length, 'preview never asked').toBe(1);
    expect(String(old.json.problems_note)).toMatch(/no \/publish\/preview/);
    expect(old.json.problems, 'problems on a 404').toBeUndefined();
    expect(old.json.problems_total, 'problems_total on a 404').toBeUndefined();
    // Liveness: the good answer does carry the keys the 404 drops.
    expect(ok.json.problems).toEqual([]);
    const { problems: _p, problems_total: _t, ...rest } = ok.json;
    const { problems_note: _n, ...oldRest } = old.json;
    expect(oldRest).toEqual(rest);
  });
});
