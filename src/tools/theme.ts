import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { text } from '../mcp/response.js';
import { ApiError, request } from '../transport/http.js';
import { siteToken } from './credentialpick.js';
import { siteFor, type ToolContext } from './context.js';
import { hostSeedFor, presetPartProblems, presetSeedProblem, STARTER_THEME } from '../domains/site/theme.js';
import { PRESET_HOST_SEEDS, PRESET_KINDS } from '../catalog/theme.generated.js';
import { clearThemeCache } from '../domains/site/theme-fetch.js';
import type { StarterTheme, StylePreset } from '../catalog/theme-types.js';

/**
 * THE SITE'S OWN LOOK — the one design decision that reaches every page.
 *
 * Design rule 0 says read the page's pattern and obey it, and `sb_node_read`
 * already answers what a node PAINTS by flattening its style preset. But the
 * layer underneath those presets — the palette every one of them resolves from
 * — was readable and, in practice, unwritable: `theme.ts` carries only read
 * helpers, and the PUT's body shape is `{theme: object}` because the SERVER
 * genuinely does not know the shape (`sitetheme.Theme.Data` is a
 * `json.RawMessage`; the comment says the editor owns it).
 *
 * So an agent that wanted a rose-and-ink storefront had exactly one move: paint
 * literals on nodes. This file already records what that costs — a literal
 * OUTRANKS the preset beneath it permanently, so the node stops following the
 * theme and the next palette change moves every other node and not that one.
 * The highest-leverage design act was the one thing the tools pushed you away
 * from.
 *
 * WHY A TOOL RATHER THAN A CALL SHEET ENTRY. `sb_api_call` can send this PUT,
 * and that is the problem: the write is a WHOLE-DOCUMENT REPLACE against a
 * surface with no history — no versions, no restore, on either surface. A body
 * missing `colors` used to be stored happily, and the site lost its palette,
 * its text styles and all 58 presets with a 200 and nothing to go back to.
 * (web_builder now refuses a document that is not recognisably a theme at all,
 * which closes the worst of it and does not make a partial write safe.) The
 * operation an author actually wants — "make the heading ink this" — is a
 * PATCH, and the only safe way to spell a patch on a replace-only endpoint is
 * to read the document, change the named fields and send the whole thing back.
 * That is what this does, by construction: there is no argument here that can
 * express "drop everything else".
 */

interface ThemeReply {
  theme: StarterTheme | null;
}

/**
 * The site's theme, or the starter when it has never saved one — READ, NEVER
 * TOLERATED. Unlike `siteTheme` (`domains/site/theme-fetch.ts`), this does not
 * catch: a failed GET propagates, because the only two callers that may reuse
 * this are read-modify-write paths against the replace-only theme PUT, where a
 * swallowed failure would write the starter over a site's own saved theme (see
 * `sb_import_site`'s theme step). `siteTheme`'s tolerance is correct for its own
 * callers — a read for `sb_node_read` — and wrong for a write; this is the
 * non-swallowing alternative, not a stricter version of that one.
 */
export async function readTheme(
  ctx: ToolContext,
  siteId: string,
): Promise<{ theme: StarterTheme; origin: 'site' | 'starter' }> {
  const got = (await request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/theme`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })) as ThemeReply;
  // A NEW SITE ANSWERS 200 {"theme": null} — the platform's own comment calls
  // that "the NORMAL first-visit state, not a failure". Starting from the
  // starter rather than from `{}` is what makes the first write store a
  // COMPLETE theme instead of a palette with one token in it.
  if (got?.theme && typeof got.theme === 'object') return { theme: got.theme, origin: 'site' };
  return { theme: structuredClone(STARTER_THEME) as StarterTheme, origin: 'starter' };
}

/**
 * SAVE THE STARTER THEME FOR A SITE THAT HAS NONE, once per site per process.
 *
 * A new site stores no theme. The editor paints against `DEFAULT_THEME` anyway,
 * and it saves that theme the first time a node references a token. Publish
 * compiles only the STORED theme, so a page this server builds on a fresh site
 * references `var(--wb-color-primary)` and the `-default` preset classes with
 * nothing declaring them. The result: buttons with white text on no fill, and
 * headings at body size. The canvas looks right and the published page does not.
 * Measured on a fresh local site, 2026-09-24.
 *
 * This does the save the editor would have done. It never replaces a stored
 * theme (`readTheme` answers 'site' for one), and it never fails the page
 * write it rides on. A failed attempt is simply retried on the next save.
 */
const themeSeeded = new Set<string>();
export async function ensureSiteTheme(ctx: ToolContext, siteId: string): Promise<void> {
  if (themeSeeded.has(siteId)) return;
  try {
    const { theme, origin } = await readTheme(ctx, siteId);
    if (origin === 'starter') {
      await request({
        base: ctx.base,
        method: 'PUT',
        path: `/api/sites/${encodeURIComponent(siteId)}/theme`,
        token: siteToken(ctx),
        body: { theme },
        fetchImpl: ctx.fetchImpl,
      });
      clearThemeCache();
    }
    themeSeeded.add(siteId);
  } catch {
    // The page write already succeeded; the next save retries.
  }
}

/** The platform's own guard (`sitesettings.LocaleTag`): a BCP-47-shaped tag. */
export const LOCALE_TAG = /^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/;

/**
 * THE SITE'S LANGUAGE — `settings.locale`, what `<html lang>` is served from.
 *
 * The PUT replaces the whole settings document, so the first door is the one
 * that cannot lose anything: read, change the locale, send the whole thing
 * back. A caller allowed only the language (web_builder 58dbfefb: a key with
 * pages.write) is refused that, and the platform merges a body that is EXACTLY
 * `{locale}` instead — so that is the second door. Never the first: a server
 * older than the merge would store `{locale}` as the WHOLE of settings. Each
 * door is tried with every credential (key, then session) before the next.
 */
type LocaleChange = { from: string | null; to: string; unchanged?: true };

/**
 * Validate the tag and READ settings now; the returned `write` is the only
 * part that changes anything, so a caller can do every check first and write
 * last.
 */
async function planLocale(
  ctx: ToolContext,
  siteId: string,
  locale: string,
): Promise<LocaleChange & { write(): Promise<void> }> {
  if (!LOCALE_TAG.test(locale)) {
    throw new Error(`sbuilder: "${locale}" is not a language tag — use one like "vi", "en" or "en-GB".`);
  }
  const path = `/api/sites/${encodeURIComponent(siteId)}/settings`;
  // Every credential this install holds, the site-scoped pick first.
  const creds = [{ token: siteToken(ctx), name: ctx.apiKey ? 'the API key' : 'the session' }];
  if (ctx.apiKey && ctx.session.loggedIn()) creds.push({ token: ctx.session.token(), name: 'the session' });
  const refused = new Set<string>();
  const is403 = (e: unknown): boolean => e instanceof ApiError && e.status === 403;

  let got: { settings?: Record<string, unknown> | null } | undefined;
  for (const c of creds) {
    try {
      got = (await request({ base: ctx.base, method: 'GET', path, token: c.token, fetchImpl: ctx.fetchImpl })) as typeof got;
      break;
    } catch (e) {
      if (!is403(e)) throw e;
      refused.add(c.name);
    }
  }
  if (!got) throw refusal(siteId, 'read settings', [...refused], ctx);
  const current = got.settings ?? {};
  const from = typeof current.locale === 'string' ? current.locale : null;
  if (from === locale) return { from, to: locale, unchanged: true, write: async () => {} };
  return { from, to: locale, write: () => writeLocale(ctx, siteId, path, creds, current, locale, refused) };
}

async function writeLocale(
  ctx: ToolContext,
  siteId: string,
  path: string,
  creds: Array<{ token: string | undefined; name: string }>,
  current: Record<string, unknown>,
  locale: string,
  refused: Set<string>,
): Promise<void> {
  const is403 = (e: unknown): boolean => e instanceof ApiError && e.status === 403;
  // The whole body with EVERY credential before the locale-only one: a session
  // that may write settings keeps the safe door open where the key alone would
  // have taken the merge.
  const bodies = [{ settings: { ...current, locale } }, { settings: { locale } }];
  for (const body of bodies) {
    for (const c of creds) {
      try {
        await request({ base: ctx.base, method: 'PUT', path, token: c.token, body, fetchImpl: ctx.fetchImpl });
        return;
      } catch (e) {
        if (!is403(e)) throw e;
        refused.add(c.name);
      }
    }
  }
  throw refusal(siteId, 'write settings.locale', [...refused], ctx);
}

function refusal(siteId: string, what: string, refused: string[], ctx: ToolContext): Error {
  return new Error(
    `sbuilder: 403 — the platform refused to ${what} on ${siteId} with ${refused.join(' and ')}` +
      (ctx.apiKey && !ctx.session.loggedIn() ? ' (no account login to try: call sb_login)' : '') +
      '. The whole-settings write needs settings permission; a locale-only write needs ' +
      'pages.write on a platform that has it. Nothing was changed.',
  );
}

/** The narrower breakpoints a theme layer may override; base is desktop. */
const RESPONSIVE_BPS = ['laptop', 'tablet', 'mobile'];

type LayerPatch = Record<string, string | Record<string, string>>;
type Change = { what: string; from: string; to: string };

/**
 * Patch a text style or a preset IN PLACE: a string value lands on `base`, an
 * object under a breakpoint name lands on `responsive[bp]`. The starter keeps
 * responsive overrides (heading-3 mobile 24px), so a base-only patch can leave a
 * phone heading LARGER than the desktop one — the breakpoint keys are the fix.
 */
function patchLayers(
  target: { base?: Record<string, string>; responsive?: Record<string, Record<string, string>> },
  patch: LayerPatch,
  label: string,
  changes: Change[],
): void {
  const put = (slot: Record<string, string>, prop: string, value: string, what: string) => {
    const before = slot[prop] ?? '(unset)';
    if (before === value) return;
    changes.push({ what, from: before, to: value });
    slot[prop] = value;
  };
  for (const [key, value] of Object.entries(patch)) {
    if (typeof value === 'string' && !RESPONSIVE_BPS.includes(key)) {
      put((target.base ??= {}), key, value, `${label}.${key}`);
      continue;
    }
    if (typeof value === 'string' || !RESPONSIVE_BPS.includes(key)) {
      throw new Error(
        `sbuilder: ${label}.${key} — a breakpoint override is an object under one of ` +
          `${RESPONSIVE_BPS.slice().reverse().join(', ')}, e.g. { "mobile": { "fontSize": "18px" } }; ` +
          'every other key is a CSS declaration with a string value.',
      );
    }
    const slot = ((target.responsive ??= {})[key] ??= {});
    for (const [prop, v] of Object.entries(value)) put(slot, prop, v, `${label}.${key}.${prop}`);
  }
}

const px = (v: string | undefined): number | null => (v && /^\d+(\.\d+)?px$/.test(v) ? parseFloat(v) : null);

export function registerThemeTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'sb_theme',
    {
      description:
        "The site's palette and type scale — the layer every element's style preset resolves " +
        'from, so one token repaints every page at once. Call it with nothing to read what the ' +
        'site actually has. `colors` and `text_styles` PATCH the saved document: what you do not ' +
        'name is kept, and so does `presets` (a preset\'s own literal outranks the text style). ' +
        'A mobile/tablet/laptop object writes that breakpoint. `locale` sets the site\'s language (settings.locale, what <html lang> is ' +
        'served from) — site-wide, every other setting kept. create_presets [{id,name,kind,base,responsive,' +
        'states,parts,seed}] / preset_parts {id:{part:{base,states}}}: bad parts refused, parts optional. ' +
        'Wear a new look (sb_set stylePreset) only after it saved.',
      inputSchema: {
        site_id: z.string().optional(),
        colors: z
          .record(z.string())
          .optional()
          .describe('Token id -> CSS colour, e.g. { "heading": "#2E2A3B", "primary": "#E8557A" }'),
        text_styles: z
          .record(z.record(z.union([z.string(), z.record(z.string())])))
          .optional()
          .describe('Slug -> declarations, e.g. { "heading-3": { "fontSize": "20px", "mobile": { "fontSize": "18px" } } }'),
        presets: z
          .record(z.record(z.union([z.string(), z.record(z.string())])))
          .optional()
          .describe('Preset id -> declarations, e.g. { "heading-default": { "fontFamily": "Inter" } }'),
        create_presets: z
          .array(z.record(z.unknown()))
          .optional(),
        preset_parts: z
          .record(z.record(z.unknown()))
          .optional(),
        locale: z.string().optional().describe('Site language tag, e.g. "vi" or "en"'),
        dry_run: z.boolean().optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ site_id: given, colors, text_styles, presets, create_presets, preset_parts, locale, dry_run }) => {
      const writesPresets = !!create_presets?.length || !!preset_parts;
      const site_id = siteFor(ctx, given);
      const report = ({ from, to, unchanged }: LocaleChange) => ({ locale: { from, to, ...(unchanged ? { unchanged } : {}) } });
      if (locale && !colors && !text_styles && !presets && !writesPresets) {
        const plan = await planLocale(ctx, site_id, locale);
        if (dry_run === false) await plan.write();
        return text({
          ...(dry_run !== false && !plan.unchanged ? { dry_run: true } : {}),
          ...report(plan),
          on: site_id,
        });
      }
      const { theme, origin } = await readTheme(ctx, site_id);

      // READ. What the site actually paints from, which is what rule 0 wants
      // before anything is decided.
      if (!colors && !text_styles && !presets && !writesPresets) {
        return text({
          origin:
            origin === 'site'
              ? 'this site, saved'
              : 'the STARTER theme — this site has never saved one, so this is what it renders ' +
                'with and what a first write would be built from',
          version: theme.version,
          colors: Object.fromEntries((theme.colors ?? []).map((c) => [c.id, c.value])),
          text_styles: Object.fromEntries(
            (theme.textStyles ?? []).map((t) => [t.slug, t.base ?? {}]),
          ),
          schemes: (theme.schemes ?? []).map((s) => s.id),
          presets: (theme.presets ?? []).length,
          note: ctx.notices.once(
            'theme_leverage',
            'A style preset compiles to a class rule BENEATH a node\'s own values, so every node ' +
              'that has not been given a literal follows these tokens. Changing one here is the ' +
              'cheapest way to restyle a whole site — and a literal written with sb_set detaches ' +
              'that node from it permanently.',
          ),
        });
      }

      // PATCH. Unknown ids are REFUSED rather than added: a token nothing
      // resolves from is a value the platform stores and no renderer reads,
      // which is the silent-failure family this server exists to close — and a
      // typo would land there rather than on the colour the caller meant.
      const changes: Change[] = [];
      const known = new Set((theme.colors ?? []).map((c) => c.id));
      const unknown = Object.keys(colors ?? {}).filter((id) => !known.has(id));
      if (unknown.length) {
        throw new Error(
          `sbuilder: no colour token named ${unknown.map((u) => JSON.stringify(u)).join(', ')} on ` +
            `this site. Its tokens are: ${[...known].join(', ')}. Every style preset resolves ` +
            'through these ids, so a new one would be stored and read by nothing.',
        );
      }
      for (const [id, value] of Object.entries(colors ?? {})) {
        const token = theme.colors.find((c) => c.id === id)!;
        if (token.value === value) continue;
        changes.push({ what: `colors.${id}`, from: token.value, to: value });
        token.value = value;
      }

      const slugs = new Set((theme.textStyles ?? []).map((t) => t.slug));
      const badSlugs = Object.keys(text_styles ?? {}).filter((s) => !slugs.has(s));
      if (badSlugs.length) {
        throw new Error(
          `sbuilder: no text style named ${badSlugs.map((b) => JSON.stringify(b)).join(', ')} on ` +
            `this site. Its slugs are: ${[...slugs].join(', ')}. A preset names a style by SLUG ` +
            'and the compiled --wb-ts-<slug>-<prop> variables are built from it.',
        );
      }
      // An untouched responsive fontSize larger than the new base is a phone
      // heading bigger than the desktop one — the starter ships those overrides.
      const larger: Array<{ style: string; breakpoint: string; fontSize: string; base: string }> = [];
      for (const [slug, decls] of Object.entries(text_styles ?? {})) {
        const style = theme.textStyles.find((t) => t.slug === slug)!;
        patchLayers(style, decls, `textStyles.${slug}`, changes);
        const base = typeof decls.fontSize === 'string' ? decls.fontSize : undefined;
        if (px(base) === null) continue;
        for (const [bp, slot] of Object.entries(style.responsive ?? {})) {
          const own = decls[bp];
          if (typeof own === 'object' && 'fontSize' in own) continue;
          const r = px(slot.fontSize);
          if (r !== null && r > px(base)!) larger.push({ style: slug, breakpoint: bp, fontSize: slot.fontSize, base: base! });
        }
      }

      const presetIds = new Set((theme.presets ?? []).map((p) => p.id));
      const badPresets = Object.keys(presets ?? {}).filter((id) => !presetIds.has(id));
      if (badPresets.length) {
        throw new Error(
          `sbuilder: no style preset named ${badPresets.map((b) => JSON.stringify(b)).join(', ')} on ` +
            `this site. Its presets are: ${[...presetIds].join(', ')}.`,
        );
      }
      for (const [id, decls] of Object.entries(presets ?? {})) {
        // CLEARING a key the family's HOST seeds (the menu's gap) resets the lane to the seed
        // (editor updatePresetStyle): the key stays present, which is what makes a wearer hand
        // its own seed over, and '' is never stored.
        const target = theme.presets.find((p) => p.id === id)!;
        const seeded = (bp: string, k: string, v: string) => (v === '' ? (hostSeedFor(target.kind, bp, k) ?? v) : v);
        const reset = Object.fromEntries(
          Object.entries(decls).map(([k, v]) => [
            k,
            typeof v === 'string' ? seeded('desktop', k, v) : Object.fromEntries(Object.entries(v).map(([pk, pv]) => [pk, seeded(k, pk, pv)])),
          ]),
        );
        patchLayers(target, reset, `presets.${id}`, changes);
      }

      // CREATE + PART PATCH. The platform saves an unknown part or a denied key
      // with a 200 and paints nothing (O17), so both are refused here, from the
      // generated PRESET_PART_TABLE. `seededStarters` is the editor's ledger and
      // is never written by this server.
      const problems: string[] = [];
      const KNOWN = ['id', 'name', 'kind', 'base', 'responsive', 'states', 'parts', 'seed'];
      for (const c of (create_presets ?? []) as Array<Record<string, unknown>>) {
        const extra = Object.keys(c).filter((k) => !KNOWN.includes(k));
        if (extra.length) problems.push(`create_presets keys are ${KNOWN.join(', ')} — not ${extra.join(', ')}`);
        if (typeof c.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(c.id)) problems.push('a created preset needs a kebab-case id');
        if (typeof c.name !== 'string' || !c.name.trim()) problems.push(`preset ${String(c.id)} needs a name`);
      }
      const creates = (problems.length ? [] : create_presets ?? []) as unknown as Array<{
        id: string; name: string; kind: string;
        base?: Record<string, string>; responsive?: Record<string, Record<string, string>>;
        states?: { hover?: Record<string, string> }; parts?: Record<string, unknown>;
        seed?: Record<string, Record<string, string>>;
      }>;
      for (const c of creates) {
        if (presetIds.has(c.id)) problems.push(`preset "${c.id}" already exists — patch it with presets / preset_parts`);
        if (!PRESET_KINDS.includes(c.kind)) problems.push(`"${c.kind}" is not a preset kind (${PRESET_KINDS.join(', ')})`);
        if (c.parts) problems.push(...presetPartProblems(c.kind, c.parts));
        const seedBad = presetSeedProblem(c.kind, c.seed);
        if (seedBad) problems.push(seedBad);
        for (const bp of Object.keys(c.responsive ?? {})) {
          if (!RESPONSIVE_BPS.includes(bp)) problems.push(`${c.id}.responsive.${bp} — use ${RESPONSIVE_BPS.join(', ')}`);
        }
      }
      for (const [id, parts] of Object.entries(preset_parts ?? {})) {
        const target = theme.presets.find((p) => p.id === id) ?? creates.find((c) => c.id === id);
        if (!target) problems.push(`no style preset named "${id}" to patch parts on`);
        else problems.push(...presetPartProblems(target.kind, parts));
      }
      if (problems.length) {
        throw new Error(`sbuilder: refused, nothing was written — ${problems.join('; ')}.`);
      }
      for (const c of creates) {
        const p: StylePreset = {
          id: c.id,
          name: c.name,
          kind: c.kind,
          base: c.base ?? {},
          ...(c.responsive ? { responsive: c.responsive } : {}),
          ...(c.states?.hover ? { states: { hover: c.states.hover } } : {}),
          ...(c.parts ? { parts: c.parts as StylePreset['parts'] } : {}),
          ...(c.seed ? { seed: c.seed } : {}),
        };
        // The HOST seed every preset of the family carries (schema hostSeedLanes; the editor's
        // Add): a lane the caller left out, or sent empty, starts from the seed, so a wearer
        // hands its own over and keeps the paint.
        const host = PRESET_HOST_SEEDS[p.kind];
        for (const [k, v] of Object.entries(host?.base ?? {})) if (!p.base[k]) p.base[k] = v;
        for (const [bp, lane] of Object.entries(host?.responsive ?? {})) {
          const slot = ((p.responsive ??= {})[bp] ??= {});
          for (const [k, v] of Object.entries(lane)) if (!slot[k]) slot[k] = v;
        }
        theme.presets.push(p);
        presetIds.add(c.id);
        changes.push({ what: `presets.${c.id}`, from: '(new)', to: `${c.kind} "${c.name}"` });
      }
      for (const [id, parts] of Object.entries(preset_parts ?? {})) {
        const target = theme.presets.find((p) => p.id === id)!;
        for (const [part, raw] of Object.entries(parts)) {
          const style = raw as { base?: Record<string, string>; responsive?: Record<string, Record<string, string>>; states?: Record<string, Record<string, string>> };
          const slot = ((target.parts ??= {})[part] ??= { base: {} });
          const label = `presets.${id}.parts.${part}`;
          patchLayers(slot, { ...(style.base ?? {}), ...(style.responsive ?? {}) }, label, changes);
          for (const [st, decls] of Object.entries(style.states ?? {})) {
            const lane = ((slot.states ??= {})[st as 'hover' | 'active'] ??= {});
            for (const [k, v] of Object.entries(decls ?? {})) {
              if (lane[k] === v) continue;
              changes.push({ what: `${label}.states.${st}.${k}`, from: lane[k] ?? '(unset)', to: v });
              lane[k] = v;
            }
          }
        }
      }

      // A FAMILY ON A TEXT STYLE REACHES NOTHING A PRESET PINS. A site theme saved
      // before web_builder v1.0.187 carries a literal `fontFamily: "Inter"` on
      // heading-default, text-default, text-dataset-default and button-default
      // (the starter now seeds `var(--wb-ts-…-family, Inter)`), so changing the
      // style's family changed nothing on headings or buttons — measured on a
      // live storefront. Named, not fixed: which presets should follow is the
      // caller's design decision.
      const families = new Set(
        Object.values(text_styles ?? {})
          .map((d) => d.fontFamily)
          .filter((f): f is string => typeof f === 'string'),
      );
      const pinned = families.size
        ? (theme.presets ?? []).flatMap((p) => {
            const fam = [p.base?.fontFamily, ...Object.values(p.responsive ?? {}).map((r) => r.fontFamily)].find(
              (f) => f && !f.startsWith('var(') && !families.has(f),
            );
            return fam ? [{ preset: p.id, fontFamily: fam }] : [];
          })
        : [];
      const findings = {
        ...(pinned.length ? { presets_pin_font: pinned } : {}),
        ...(larger.length ? { responsive_larger: larger } : {}),
        ...(pinned.length || larger.length
          ? {
              theme_note: ctx.notices.once(
                'theme_layers',
                'presets_pin_font: these presets carry their own literal fontFamily, which outranks ' +
                  'the text style — patch them with `presets` to follow it. responsive_larger: a ' +
                  'breakpoint override kept from before now sets a LARGER size than the new base; ' +
                  'set it with a mobile/tablet/laptop object in the same text style.',
              ),
            }
          : {}),
      };

      // THE LOCALE IS WRITTEN LAST — after every check and after the theme PUT —
      // so a refused token, an empty theme or a failed theme write leaves the
      // site exactly as it was rather than half-changed.
      // The tag check and the settings READ happen here, before anything is
      // written; only the settings write waits until after the theme PUT.
      const plan = locale ? await planLocale(ctx, site_id, locale) : null;
      const lang = plan ? report(plan) : {};
      if (!changes.length) {
        if (plan && dry_run === false) await plan.write();
        return text({ unchanged: true, ...lang, ...findings, note: 'Every value named already holds that value.' });
      }
      // The document goes back WHOLE, so this can only ever be true — asserted
      // anyway, because the one failure this endpoint cannot take back is a
      // theme with nothing in it.
      if (!theme.colors?.length || !theme.presets?.length) {
        throw new Error('sbuilder: refusing to save a theme with no colours or no presets.');
      }

      if (dry_run !== false) {
        return text({
          dry_run: true,
          would_change: changes,
          ...lang,
          ...findings,
          on: site_id,
          built_from: origin === 'site' ? "this site's saved theme" : 'the starter theme',
          note:
            'Nothing was sent. This is SITE-WIDE: every page, and every node that has not been ' +
            'given a literal of its own. Re-call with dry_run:false.',
        });
      }
      await request({
        base: ctx.base,
        method: 'PUT',
        path: `/api/sites/${encodeURIComponent(site_id)}/theme`,
        token: siteToken(ctx),
        body: { theme },
        fetchImpl: ctx.fetchImpl,
      });
      // `siteTheme`'s process-wide cache (`theme-fetch.ts`) would otherwise
      // keep answering with the PRE-patch theme, and `sb_node_read`'s preset
      // resolution reads through it — the next call in this session would
      // report the colour this write just replaced as what a node paints.
      clearThemeCache();
      try {
        await plan?.write();
      } catch (e) {
        throw new Error(`sbuilder: the theme WAS saved; only the locale was not: ${(e as Error).message.replace(/^sbuilder: /, '')}`);
      }
      return text({
        changed: changes,
        ...lang,
        ...findings,
        on: site_id,
        next:
          'Republish the pages that should show it — a theme is compiled into each page\'s ' +
          'stylesheet, so a saved page keeps the old palette until it is published again.',
      });
    },
  );
}
