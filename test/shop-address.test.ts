import { describe, it, expect } from 'vitest';
import { fakePlatform } from './helpers/platform.js';

// Shape: preview.url = <shop address>/_wb/preview?t=… (storefront.PreviewURL, the
// rule PublicURL follows). With no base domain the link is root-relative.
const PATH_SHOP = 'https://shops.example/ao-dep';
const link = (shop: string) => ({ preview: { url: `${shop}/_wb/preview?t=tok` } });
const PREVIEW = '/api/sites/s1/pages/pg_1/preview';
const REFUSED = { __status: 404, error: 'no draft', code: 'not_found' };

describe('sb_publish verify joins the page onto the shop address, path included', () => {
  const run = async (shop: string, row: Record<string, unknown>, html: string) => {
    const fetched: string[] = [];
    const p = fakePlatform((method, path) => {
      if (path === '/api/sites/s1/publish' && method === 'POST') return { published: [{ pageId: 'pg_1', ...row }], total: 1 };
      if (path === '/api/sites/s1/pages/pg_1/preview') return { preview: { url: `${shop}/_wb/preview?t=tok` } };
      if (!path.startsWith('/api/')) {
        fetched.push(path);
        return new Response(html, { status: 200 });
      }
      return undefined;
    });
    const { call, close } = await p.connect();
    const r = await call('sb_publish', { site_id: 's1', page_id: 'pg_1', verify: true, dry_run: false });
    await close();
    return { live: r.json.live as { url: string; serving: boolean; checked: number }, fetched };
  };

  it('path form: a page and the home page', async () => {
    const page = await run(PATH_SHOP, { slug: 'gioi-thieu' }, '');
    expect(page.live.url).toBe(`${PATH_SHOP}/gioi-thieu`);
    expect(page.fetched).toEqual(['/ao-dep/gioi-thieu']);
    expect((await run(PATH_SHOP, { slug: '', isHomepage: true }, '')).live.url).toBe(`${PATH_SHOP}/`);
  });

  it('sub-domain form is unchanged', async () => {
    const r = await run('https://ao-dep.sbuilder.site', { slug: 'gioi-thieu' }, '');
    expect(r.live.url).toBe('https://ao-dep.sbuilder.site/gioi-thieu');
  });

  it('a page of nothing but muted bands says nothing was checked', async () => {
    const document = { root_node_id: 'ROOT', nodes: { ROOT: { data: { type: 'root', nodes: ['code'] } }, code: { data: { type: 'custom-code', nodes: [] } } } };
    const r = await run(PATH_SHOP, { slug: 'x', document }, '');
    expect(r.live).toMatchObject({ checked: 0 });
    expect((r.live as { note?: string }).note).toMatch(/1 band left out.*nothing on this page can be checked/i);
  });

  it('a band the shared host never renders is not reported missing', async () => {
    const node = (type: string, specials = {}) => ({ data: { type, nodes: [] }, specials });
    const document = {
      root_node_id: 'ROOT',
      nodes: {
        ROOT: { data: { type: 'root', nodes: ['a', 'code', 'app'] } },
        a: node('flex-section'),
        code: node('custom-code'),
        app: node('flex-section', { appBlockId: 'i1/b1' }),
      },
    };
    const shared = await run(PATH_SHOP, { slug: 'x', document }, '<div id="a"></div>');
    expect(shared.live).toMatchObject({ serving: true, checked: 1 });
    expect((shared.live as { note?: string }).note).toMatch(/2 bands left out/);
    const own = await run('https://ao-dep.vn', { slug: 'x', document }, '<div id="a"></div>');
    expect(own.live).toMatchObject({ serving: false, checked: 3 });
  });
});

const CODE = { type: 'custom-code' };
const FN = { id: 'fn_1', slug: 'hello', language: 'typescript', enabled: true, content: 'x' };

async function session(preview: unknown, credential: 'session' | 'key' = 'session') {
  const reads: string[] = [];
  const auth: string[] = [];
  const p = fakePlatform((method, path) => {
    if (method === 'GET' && path === PREVIEW) {
      reads.push(path);
      return preview;
    }
    if (path === '/api/sites/s1/functions') return { functions: [FN] };
    return undefined;
  });
  const s = await p.connect(
    (f) => (async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input).includes('/preview')) auth.push(new Headers(init?.headers).get('authorization') ?? '');
      return f(input, init);
    }) as typeof fetch,
    credential === 'key' ? { apiKey: 'wbk_test', keySite: 's1', siteId: 's1' } : {},
  );
  const open = () => s.call('sb_page_open', { site_id: 's1', page_id: 'pg_1' });
  const add = (spec: unknown, dry_run = false) => s.call('sb_add', { parent_id: 'ROOT', spec, dry_run });
  return { ...s, open, add, reads, auth };
}

const wrap = (c: unknown) => ({ type: 'flex-section', children: [c] });

describe('elements that do not run on a free address', () => {
  it.each(['key', 'session'] as const)('%s only: sb_add says it once, sb_review lists them', async (credential) => {
    const { open, add, call, close, auth } = await session(link(PATH_SHOP), credential);
    await open();
    const dry = await add(wrap(CODE), true);
    expect(dry.json.free_address, dry.text).toMatch(/own domain, or use native elements/);
    expect((await add(wrap(CODE))).json.free_address).toBeDefined();
    expect((await add(wrap(CODE))).json.free_address).toBeUndefined();
    const added = await add(wrap({ type: 'flex-block', specials: { appBlockRef: 'i1/b1' } }));
    expect(added.isError, added.text).toBe(false);
    const r = await call('sb_review', {});
    const got = r.json.free_address as { nodes: Array<{ type: string }>; fix: string };
    expect([...new Set(got?.nodes.map((n) => n.type))].sort(), r.text).toEqual(['custom-code', 'flex-block']);
    expect(got.fix).toBe('add an own domain, or use native elements');
    expect(r.json.verdict).toBeUndefined();
    expect(new Set(auth)).toEqual(new Set([credential === 'key' ? 'Bearer wbk_test' : 'Bearer jwt']));
    await close();
  });

  it.each([
    ['a sub-domain shop', link('https://ao-dep.sbuilder.site')],
    ['a shop with its own domain', link('https://ao-dep.vn')],
    ['a stack with no base domain (relative link)', link('')],
    ['a refused mint', REFUSED],
  ])('silent for %s', async (_name, preview) => {
    const { open, add, call, close } = await session(preview);
    await open();
    const a = await add(wrap(CODE));
    expect(a.isError, a.text).toBe(false);
    expect(a.json.free_address).toBeUndefined();
    expect((await call('sb_review', {})).json.free_address).toBeUndefined();
    expect((await call('sb_function', { action: 'list', site_id: 's1' })).json.free_address).toBeUndefined();
    await close();
  });

  it('the answer is remembered per site, yes or no; a refused mint is not', async () => {
    for (const [preview, mints] of [[link('https://ao-dep.vn'), 1], [REFUSED, 3]] as const) {
      const { open, add, call, close, reads } = await session(preview);
      await open();
      await call('sb_function', { action: 'list', site_id: 's1' });
      await call('sb_function', { action: 'list', site_id: 's1' });
      await add(wrap(CODE));
      expect(reads.length).toBe(mints);
      await close();
    }
  });

  it('native elements mint no link', async () => {
    const { open, add, call, close, reads } = await session(link(PATH_SHOP));
    await open();
    await add({ type: 'flex-section' });
    await call('sb_review', {});
    expect(reads).toEqual([]);
    await close();
  });

  it('a form document is silent', async () => {
    const { call, close, reads } = await session(link(PATH_SHOP));
    await call('sb_page_open', { site_id: 's1', form_id: 'f1' });
    expect((await call('sb_review', {})).json.free_address).toBeUndefined();
    expect((await call('sb_function', { action: 'list', site_id: 's1' })).json.free_address).toBeUndefined();
    expect(reads).toEqual([]);
    await close();
  });

  it('sb_function says once that functions need an own domain; silent with no page open', async () => {
    const { open, call, close, reads } = await session(link(PATH_SHOP), 'key');
    const list = () => call('sb_function', { action: 'list', site_id: 's1' });
    expect((await list()).json.free_address).toBeUndefined();
    await open();
    const dry = () => call('sb_function', { action: 'set', site_id: 's1', slug: 'x', content: 'y' });
    expect((await dry()).json.free_address).toMatch(/own domain/);
    expect((await list()).json.free_address).toMatch(/own domain/);
    expect((await list()).json.free_address).toBeUndefined();
    const minted = reads.length;
    await list();
    await dry();
    expect(reads.length, 'a link was minted after the note was said').toBe(minted);
    await close();
  });
});
