import { describe, it, expect } from 'vitest';
import { fakePlatform } from './helpers/platform.js';

const REVIEW = /^\/api\/sites\/s1\/ai\/review$/;

type F = { code: string; nodeId?: string; source?: string };

/** sb_review on a blank page, the platform's review answered by `answer`. */
async function review(answer: (body: unknown) => unknown) {
  const sent: unknown[] = [];
  const p = fakePlatform((method, path, body) => {
    if (method === 'POST' && REVIEW.test(path)) {
      sent.push(body);
      return answer(body);
    }
    return undefined;
  });
  const { call, close } = await p.connect();
  await call('sb_page_open', { site_id: 's1', page_id: 'pg_1' });
  const r = await call('sb_review', {});
  await close();
  return { r, sent };
}

describe('sb_review asks the platform review', () => {
  it('merges server findings, deduped by code + node id, each tagged with its source', async () => {
    // The local walk's own finding on a blank page, so the dedupe has something to meet.
    const { r: base } = await review(() => ({ __status: 404, error: 'unknown ai route' }));
    const local = (base.json.findings as F[])[0];
    expect(local, 'blank page yields a local finding').toBeDefined();

    const { r, sent } = await review(() => ({
      findings: [
        { code: local.code, nodeId: local.nodeId, type: 'root', problem: 'p', fix: 'f' },
        { code: 'heading_only_section', nodeId: 'sec_9', type: 'flex-section', problem: 'only a heading', fix: 'add a body' },
      ],
      total: 2,
    }));
    expect((sent[0] as { document?: { root_node_id?: string } }).document?.root_node_id, 'the open document was sent').toBe('ROOT');
    const fs = r.json.findings as F[];
    expect(fs.filter((f) => f.code === local.code && f.nodeId === local.nodeId), 'one row for the shared finding').toHaveLength(1);
    expect(fs.find((f) => f.code === local.code)?.source).toBe('both');
    expect(fs.find((f) => f.code === 'heading_only_section')?.source).toBe('server');
    expect((r.json.fixes as Record<string, string>).heading_only_section).toBe('add a body');
    expect(r.json.server_review, 'no fallback note when the server answered').toBeUndefined();
    expect(r.json.verdict).toBeUndefined();
  });

  it('a key without pages.write (403) falls back to local-only with one note', async () => {
    const { r } = await review(() => ({ __status: 403, error: 'forbidden' }));
    expect(r.isError).toBe(false);
    expect(r.json.server_review).toMatch(/pages\.write/);
    const fs = r.json.findings as F[];
    expect(fs.length, 'the local findings are still listed').toBeGreaterThan(0);
    expect(fs.every((f) => f.source === 'local')).toBe(true);
  });

  it('an older platform (404) falls back to local-only with one note', async () => {
    const { r } = await review(() => ({ __status: 404, error: 'unknown ai route' }));
    expect(r.isError).toBe(false);
    expect(r.json.server_review).toMatch(/no review endpoint/);
    expect((r.json.findings as F[]).every((f) => f.source === 'local')).toBe(true);
  });

});
