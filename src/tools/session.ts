import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { request } from '../transport/http.js';
import { text } from '../mcp/response.js';
import { API_OPERATIONS } from '../catalog/api.generated.js';
import { PLATFORM_SOURCE } from '../catalog/source.generated.js';
import type { ToolContext } from './context.js';
import { accountSummary } from './login.js';

export interface ConnectResult {
  user: string;
  sites: Array<{ id: string; name: string }>;
  api_key: 'present' | 'missing';
  /** SB_SITE, when the install named one — the id every tool then defaults to. */
  site?: string;
  /** SB_SITE_NAME, when the install named it — what to call that site out loud. */
  site_name?: string;
  operations: number;
  note?: string;
  /**
   * When to join the live-edit room, said on the way in.
   *
   * The room is opt-in and one call away, and an agent that never makes it
   * builds a whole site the watching merchant cannot see happening. Nothing
   * fails, so nothing prompts the question.
   */
  live?: string;
  /**
   * WHICH PLATFORM THIS CATALOG DESCRIBES, and how old that is.
   *
   * Every table this server answers from was generated against one web_builder
   * commit. Nothing in the running system says which — `/healthz` answers "ok"
   * and the API's `info.version` is a static "1.0" — so an install three months
   * behind the deployment it is talking to behaves exactly like one generated
   * this morning, and simply lacks the elements and keys the platform has grown
   * since. The design degrades safely for that (every note is a warning, never a
   * refusal), but it could not SAY so; a date a reader can see turns "the agent
   * did not know about that element" into a regeneration.
   *
   * Absent where the generator had no git to ask.
   */
  catalog?: string;
}

/**
 * The provenance line, or '' when the generator had no git to ask.
 *
 * Reads as an AGE rather than a commit id, because the age is the actionable
 * half — nobody can tell whether `d6a68b7` is recent, and everybody can tell
 * whether four months is. The id rides along for the person who then has to
 * find it.
 */
export function catalogAge(now = new Date()): string {
  const { commit, committedAt, dirty } = PLATFORM_SOURCE;
  if (!commit || !committedAt) return '';
  const days = Math.floor((now.getTime() - new Date(committedAt).getTime()) / 86_400_000);
  const age =
    days <= 1 ? 'today' : days < 45 ? `${days} days old` : `${Math.floor(days / 30)} months old`;
  return (
    `Built from web_builder ${commit.slice(0, 9)} (${committedAt.slice(0, 10)}, ${age})` +
    (dirty ? ', from an UNCOMMITTED tree — it may describe work no deployment has' : '') +
    `. The platform reports no version of its own, so nothing here can compare the two: if an ` +
    `element or key you expect is missing, regenerate rather than working around it.`
  );
}

/**
 * Log in and report what this server can actually reach.
 *
 * A missing API key is REPORTED, not thrown. The session half of the surface —
 * pages, menus, theme, overlays, forms, settings — works without one, and
 * failing the whole connect over it would hide that from a caller who does not
 * need /api/v1 at all.
 */
const LIVE_HINT =
  'Nobody watching an open editor sees these edits until sb_live_join is called. Call it ' +
  'now if a person has the site open — it always yields to a human, and is safe to leave on ' +
  'for the whole session.';

export async function connect(
  ctx: ToolContext,
  args: { email?: string; password?: string },
): Promise<ConnectResult> {
  const email = args.email ?? process.env.SB_EMAIL;
  const password = args.password ?? process.env.SB_PASSWORD;

  // THE MACHINE'S ACCOUNT LOGIN (sb_login / install --login / sb login): the
  // whole account, every site, no password anywhere.
  if (ctx.session.isStored() && !(args.email && args.password)) {
    const acct = await accountSummary(ctx);
    return {
      user: acct.user,
      sites: acct.sites,
      api_key: ctx.apiKey ? 'present' : 'missing',
      ...(acct.site ? { site: acct.site } : {}),
      ...(acct.site_name ? { site_name: acct.site_name } : {}),
      operations: API_OPERATIONS.length,
      ...(catalogAge() ? { catalog: catalogAge() } : {}),
      note:
        'Signed in to the whole account (browser login). ' + acct.note +
        (ctx.apiKey ? '' : ' /api/v1 operations need an API key; use the /api/sites/{siteId}/… ones.'),
      live: LIVE_HINT,
    };
  }

  // KEY-ONLY MODE. An API key from the site's Agent app opens both surfaces on
  // its own, which is the whole point of the connect button: one env var, no
  // password anywhere. There is no login to do and no site list to fetch — a key
  // belongs to exactly one store, and `GET /api/sites` means "this human's
  // account", which a key deliberately cannot answer.
  if (ctx.apiKey && (!email || !password)) {
    return {
      user: 'api key',
      sites: [],
      api_key: 'present',
      ...(ctx.siteId ? { site: ctx.siteId } : {}),
      ...(ctx.siteId && ctx.siteName ? { site_name: ctx.siteName } : {}),
      operations: API_OPERATIONS.length,
      ...(catalogAge() ? { catalog: catalogAge() } : {}),
      note: ctx.siteId
        ? `Connected with an API key alone, on site ${ctx.siteId} (SB_SITE)${
            ctx.siteName ? `, the store called ${JSON.stringify(ctx.siteName)}` : ''
          }. Every tool ` +
          'defaults to it, so site_id is optional. Call sb_login (approve in the browser) for ' +
          'account-level calls and other sites (listing sites, members, roles, sb_site_use), ' +
          'which a key cannot make.'
        : 'Connected with an API key alone. It is bound to one site, so there is no site list — ' +
          'pass that site id to sb_page_open, or set SB_SITE once and leave site_id out. Call ' +
          'sb_login (approve in the browser) for account-level calls and other sites, which a ' +
          'key cannot make.',
      // SAID HERE BECAUSE HERE IS WHERE IT IS STILL FREE.
      //
      // `sb_live_join` is opt-in and one call, and an agent that never makes it
      // builds an entire site the watching merchant cannot see happening: no
      // peer in the room, no cursor, no element appearing as it lands. Nothing
      // fails, so nothing prompts the question — the room is simply empty, and
      // the person who asked for an agent watches a static canvas and concludes
      // the agent is not working.
      //
      // MEASURED: one session built 17 pages and 19 products over two hours with
      // an editor open beside it and never joined, because no surface an agent
      // reads on the way in mentions the room. The tool's own description says
      // what it does; nothing said WHEN. Connect is that when.
      live: LIVE_HINT,
    };
  }

  if (!email || !password) {
    throw new Error(
      'sbuilder: not signed in. Call sb_login — it opens the browser, the person types a code and ' +
        'approves, and the whole account is reachable. (Or set SB_TOKEN to an API key from the ' +
        'site\'s Agent app.)',
    );
  }
  await ctx.session.login(email, password);

  const listed = (await request({
    base: ctx.base,
    method: 'GET',
    path: '/api/sites',
    token: ctx.session.token(),
    fetchImpl: ctx.fetchImpl,
  })) as { sites?: Array<{ id: string; name: string }> };

  const result: ConnectResult = {
    user: ctx.session.userName,
    // The key is absent when the account owns no sites; a nil slice would have
    // marshalled to null, which is why the platform's own list contract exists.
    sites: (listed?.sites ?? []).map((s) => ({ id: s.id, name: s.name })),
    api_key: ctx.apiKey ? 'present' : 'missing',
    operations: API_OPERATIONS.length,
    ...(catalogAge() ? { catalog: catalogAge() } : {}),
  };
  if (!ctx.apiKey) {
    result.note =
      'SB_TOKEN is not set, so /api/v1 operations (products, orders, customers, media, blog, ' +
      'webhooks) will be refused with api_key_required. The private site API is unaffected.';
  }
  return result;
}

/**
 * ONE SITE ROW, WITHOUT WHAT EVERY ROW REPEATS.
 *
 * The raw `GET /api/sites` row carries `effectivePermissions` — 54 strings, the
 * same 54 on every site the caller owns — plus zero-value timestamps, redirect
 * settings and a screenshot. Measured 2026-11-24: nine sites, ~12,000 characters,
 * ~10,000 of them the permission list. An owner holds every permission, so the
 * list is said only for a non-owner role, where it is the point. Flags that are
 * false are left out; a `true` one (template, maintenance, building) changes what
 * a caller should do with the site, so it stays.
 */
export function compactSite(s: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { id: s.id, name: s.name, slug: s.slug, url: s.publicUrl, role: s.role };
  if (s.orgId) out.org_id = s.orgId;
  if (s.isTemplate) out.template = s.templateName || true;
  if (s.maintenanceMode) out.maintenance = true;
  if (s.building) out.building = true;
  if (s.role !== 'owner' && Array.isArray(s.effectivePermissions)) out.permissions = s.effectivePermissions;
  return out;
}

export function registerSessionTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'sb_connect',
    {
      description:
        'Call this first: what this install can reach, and the account\'s sites.\nExample: {}',
      inputSchema: {
      email: z.string().optional().describe('default SB_EMAIL'),
      password: z.string().optional().describe('default SB_PASSWORD'),
    },
      annotations: { readOnlyHint: true },
    },
    async (args) => text(await connect(ctx, args)),
  );

  server.registerTool(
    'sb_site_list',
    {
      description:
        'List the sites this account can operate.\nExample: {}',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      // A KEY CANNOT ANSWER THIS, and saying "not logged in — call sb_connect
      // first" was the wrong instruction: sb_connect SUCCEEDS on a key-only
      // install and this call still fails, so the caller retries the thing that
      // already worked. `GET /api/sites` means "this human's account", which a
      // key is deliberately not.
      if (!ctx.session.loggedIn()) {
        if (ctx.apiKey) {
          throw new Error(
            'sbuilder: listing sites is an ACCOUNT call and an API key addresses one site, so ' +
              'the platform refuses it by design — sb_connect will not change that. ' +
              (ctx.siteId
                ? `This install works on ${ctx.siteId} (SB_SITE).`
                : 'Set SB_SITE to the site you mean.') +
              ' Call sb_login (approve in the browser) if you need the account-level list.',
          );
        }
        throw new Error(
          'sbuilder: no credential. Call sb_login (approve in the browser), or set SB_TOKEN to an ' +
            'API key.',
        );
      }
      const listed = (await request({
        base: ctx.base,
        method: 'GET',
        path: '/api/sites',
        token: ctx.session.token(),
        fetchImpl: ctx.fetchImpl,
      })) as { sites?: Array<Record<string, unknown>>; total?: number };
      const sites = (listed?.sites ?? []).map(compactSite);
      return text({ sites, total: listed?.total ?? sites.length });
    },
  );
}
