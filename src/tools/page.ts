import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { composeWarnings, type ComposeWarning } from '../domains/site/findings.js';
import { text } from '../mcp/response.js';
import { isSourceStale, loadSource, saveSource, sourcePath } from '../transport/pages.js';
import { PAGE_SOURCE_OP } from './undo.js';
import { freeAddressOnly, previewUrl } from '../vision/preview.js';
import { appBlockRoot } from '../core/tree.js';
import { FREE_ADDRESS_FIX, onSharedHost, ownDomainOnly, shopAddress } from '../domains/site/freeaddress.js';
import { bandIds, proveLive, type LiveProof } from '../domains/site/liveproof.js';
import { canvasVerdict, cascadePreview, driftOf, type Master } from '../domains/site/pagestate.js';
import { PageDoc, type OutlineNode } from '../domains/site/document.js';
import { canonicalRoot, PAGE_ROOT_ID } from '../domains/site/ids.js';
import {
  addSubtree,
  setKeys,
  setMany,
  baseOnlyKeys,
  moveNode,
  removeNode,
  duplicateNode,
  copyNodeInto,
  heldTree,
  type NodeSpec,
  type Breakpoint,
  type SetEdit,
} from '../domains/site/builder.js';
import { baseOnlyNote, splitBaseOnly } from '../domains/site/baseonly.js';
import { detachNote, findPreset, presetApplyPlan, presetIdOf, presetLayer, type PresetNode } from '../domains/site/theme.js';
import { STARTER_THEME } from '../catalog/theme.generated.js';
import { inertHintsFor } from '../domains/site/inert.js';
import {
  emptyEntityTemplateNote,
  entityRoute,
  ENTITY_LISTS,
  hasSeed,
  heldFromFirstPublish,
  layoutDocument,
  localizeNodes,
  SEED_COPY_KEYS,
  seedDocument,
  seedSummary,
  seededTypes,
} from '../domains/site/storepage.js';
import { SEED_COPY_VI, langOf } from '../domains/site/seedcopy.js';
import { hasLookList, lookSupply } from '../domains/site/looks.js';
import { PAGE_TYPES } from '../catalog/storepages.generated.js';
import { skinLevelNote } from '../domains/site/fieldskin.js';
import { siteTheme } from '../domains/site/theme-fetch.js';
import type { StarterTheme } from '../catalog/theme-types.js';
import { ensureSiteTheme, pageSessions } from './theme.js';
import { ApiError, request, redact, watchPageWrites, onPageSourceWrite, onGlobalWrite, onFormDocumentWrite } from '../transport/http.js';
import { SPEC_GLOBAL_ID, SPEC_GLOBAL_REV, SPEC_OVERLAY_ID, SPEC_OVERLAY_REV, subtreeIds, ancestors, childrenOf, type NodeLike } from '../core/tree.js';
import { siteToken } from './credentialpick.js';
import { validateForSave } from '../domains/site/validate.js';
import { fallUp, formDocChecks, hiddenBand, sayChecks, specCheck, writeCheck, type CheckedNote, type HiddenSlots } from '../domains/site/writecheck.js';
import { reviewDesign, REVIEW_NOTICE } from '../domains/site/review.js';
import { exampleCopy } from '../domains/site/examplecopy.js';
import { compactFindings, shareProblems } from '../domains/site/findings.js';
import { readinessGaps, READINESS_NOTICE, siteLanguage } from '../domains/site/readiness.js';
import { gatherReadiness } from '../domains/site/readiness-fetch.js';
import { globalWarning, restampPatches, RESPONSIVE_NOTICE, sharedWriteNotes } from '../domains/site/traps.js';
import { catalogBrowse, catalogMatches, searchWithTemplates, traitsFor } from '../catalog/element-search.js';
import { searchIcons } from '../domains/site/icons.js';
import { layoutForPageName, missingUsualPages, purposeTypeForName, type InventoryPage } from '../domains/site/inventory.js';
import {
  LAYOUT_PATTERNS,
  PATTERN_BY_ID,
  placePattern,
  THEME_TOKENS,
  type MediaPick,
} from '../domains/site/patterns.js';
import { tokensFromPage } from '../domains/site/importmap.js';
import { middleEnd } from '../domains/site/traps.js';
import { applyPatches, documentPatches, type Patch } from '../core/patch.js';
import type { GuardOpts } from '../domains/site/guard.js';
import { stickyWarning } from '../domains/site/sticky.js';
import { HOVER_STATE, PARENT_HOVER_STATE, hoverHostNote, hoverRoutingNote } from '../domains/site/hover.js';
import type { LiveSession } from '../live/session.js';
import type { Box } from '../vision/shoot.js';
import { siteFor, type ToolContext } from './context.js';
import { ELEMENTS } from '../catalog/elements.generated.js';
import { CODE_COMPONENT, pinChecker, derivedNote, stripDerived, touchesPin } from './components.js';
import { projectList, PAGE_FIELDS, TEMPLATE_FIELDS } from './project.js';
import { FILTER_VALUE_TYPES, RESOURCE_KEYS, filterPatches, sourceOf, wantsRows } from '../domains/site/filtervalues.js';

/**
 * Findings, in the shape every surface returns them.
 *
 * Spread rather than repeated: three tools attach this, and three hand-written
 * copies of a directive is how one of them quietly loses it. The fix for each
 * KIND is sent once under `fixes`, and the directive once per process.
 */
export function reviewField(
  ctx: ToolContext,
  doc: PageDoc,
  formTypes?: Record<string, string>,
  pageType?: string,
  formDocType?: string,
  formRedirects?: ReadonlySet<string>,
  siteLocale?: string | null,
  fonts?: Readonly<Record<string, string>>,
  theme?: StarterTheme,
): Record<string, unknown> {
  // A SHARED MASTER'S FINDING IS SAID ONCE PER PROCESS (TTG gap #69): the same
  // header node came back on every page, every sb_page_open/sb_look/sb_review,
  // ~15 times in one session, under "FIX THESE". Keyed by master node and code.
  const all = reviewDesign(doc, { formTypes, pageType, formDocType, formRedirects, siteLocale, fonts, theme }).filter(
    (f) => !f.global || ctx.notices.once(`global-finding:${f.code}:${f.nodeId}`, '1') !== undefined,
  );
  if (all.length === 0) return {};
  // MAINTENANCE IS ADVICE, kept out of `findings`: it works for a visitor, so
  // it must not stand between a page and its clean verdict. One `fixes` map
  // serves both lists.
  const compact = compactFindings(all.filter((f) => f.severity !== 'maintenance'));
  const advised = compactFindings(all.filter((f) => f.severity === 'maintenance'));
  const { findings, problems } = shareProblems(compact.findings);
  const advice = shareProblems(advised.findings);
  const notice = findings.length ? ctx.notices.once('review', REVIEW_NOTICE) : undefined;
  const shared = { ...problems, ...advice.problems };
  return {
    ...(findings.length ? { findings } : {}),
    ...(advice.findings.length ? { advice: advice.findings } : {}),
    ...(Object.keys(shared).length ? { problems: shared } : {}),
    fixes: { ...compact.fixes, ...advised.fixes },
    ...(notice ? { findings_notice: notice } : {}),
  };
}

/** A finding as `POST /api/sites/{siteId}/ai/review` answers it (web_builder sitereview.Finding). */
type ServerFinding = { code: string; nodeId?: string; type?: string; problem?: string; fix?: string };

/**
 * What the PLATFORM's review (web_builder v1.0.522) says about this document, or
 * the one sentence why it said nothing. Report-only on the server: nothing is
 * written. A key without pages.write (403) or an older platform (404) leaves the
 * review local-only — said, never hidden.
 */
export async function askServerReview(ctx: ToolContext, siteId: string, doc: PageDoc): Promise<ServerFinding[] | string> {
  try {
    const got = (await request({
      base: ctx.base,
      method: 'POST',
      path: `/api/sites/${encodeURIComponent(siteId)}/ai/review`,
      token: siteToken(ctx),
      body: { document: doc.doc },
      fetchImpl: ctx.fetchImpl,
    })) as { findings?: unknown };
    if (!Array.isArray(got?.findings)) return 'the platform review answered no findings list; local checks only.';
    return (got.findings as ServerFinding[]).filter((f) => f && typeof f.code === 'string');
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 0;
    if (status === 403) return 'the platform review needs pages.write, which this key lacks; local checks only.';
    if (status === 404) return 'this platform has no review endpoint yet; local checks only.';
    return `the platform review failed (${status ? `http ${status}` : 'unreachable'}); local checks only.`;
  }
}

/**
 * Local + server findings as ONE list, deduped by code + node id, each tagged
 * with its `source` (local | server | both). A server finding the local walk
 * dropped as an already-said global master's (`global-finding:` notice) stays
 * dropped — the same once-per-process rule.
 */
export function mergeServerReview(
  ctx: ToolContext,
  field: Record<string, unknown>,
  server: ServerFinding[] | string,
): Record<string, unknown> {
  type Tagged = { code: string; nodeId?: string; source?: string };
  const key = (f: { code: string; nodeId?: string }) => `${f.code}:${f.nodeId ?? ''}`;
  const tag = (list: unknown) => ((list as Tagged[] | undefined) ?? []).map((f) => ({ ...f, source: 'local' }));
  const findings = tag(field.findings);
  const advice = tag(field.advice);
  const fixes = { ...((field.fixes as Record<string, string> | undefined) ?? {}) };
  if (typeof server === 'string') {
    return { ...field, ...(findings.length ? { findings } : {}), ...(advice.length ? { advice } : {}), server_review: server };
  }
  const local = new Map([...findings, ...advice].map((f) => [key(f), f]));
  for (const f of server) {
    const known = local.get(key(f));
    if (known) {
      known.source = 'both';
      continue;
    }
    if (ctx.notices.peek(`global-finding:${f.code}:${f.nodeId}`, '1') === undefined) continue;
    const { fix, ...rest } = f;
    if (fix && !fixes[f.code]) fixes[f.code] = fix;
    const added = { ...rest, source: 'server' };
    findings.push(added);
    local.set(key(f), added);
  }
  const { findings: _f, advice: _a, fixes: _x, ...other } = field;
  void _f, void _a, void _x;
  return {
    ...(findings.length ? { findings } : {}),
    ...(advice.length ? { advice } : {}),
    ...other,
    ...(Object.keys(fixes).length ? { fixes } : {}),
  };
}

/**
 * The one open page.
 *
 * The write tools share it rather than each re-fetching: a fetch per edit would
 * discard local work on every call, and would turn one hero section into forty
 * round trips.
 */
/** How long a save in the live room waits for its ops' acks before leaving `X-WB-Live-Peer` off. */
const LIVE_ACK_CAP_MS = 2_000;
/** sb_duplicate's full old → [new, type] map stops here; past it, the top level and a count. */
const DUPLICATE_COPIES_CAP = 40;

/** What `LiveSession.publish` did with a batch. */
type Published = { sent: boolean; opIds: string[] };

/**
 * Why `applyAndSave` would refuse this batch on this document, or null — the
 * ONE place that question is answered, so a dry run and the real write cannot
 * disagree. A dry run that skipped it previewed a section above a global
 * header as fine, and the real call then refused it.
 *
 * Refuses what the write INTRODUCES, and a page the write leaves still
 * unstorable (see `applyAndSave` for why both). Runs on `preview`, a copy.
 */
export function saveRefusal(d: PageDoc, patches: Patch[]): { before: Set<string>; refusal: string | null } {
  const before = new Set(validateForSave(d));
  const after = validateForSave(d.preview(patches));
  const introduced = after.filter((p) => !before.has(p));
  if (introduced.length > 0) return { before, refusal: `refusing to save — ${introduced.join(' ')}` };
  if (after.length > 0) {
    return {
      before,
      refusal:
        'refusing to save — this page already cannot be stored, and this write does not repair ' +
        `it, so nothing was applied: ${after.join(' ')}`,
    };
  }
  return { before, refusal: null };
}

/**
 * `addSubtree` with sb_add's placement: ROOT WITH NO INDEX MEANS "ANOTHER
 * SECTION OF THE PAGE" — the end of the middle band, as sb_template_use and
 * sb_duplicate already place one. Appended last it landed after a shared
 * footer, and the band-order check refused the save — on exactly the call
 * empty_page's fix names. Only when a footer is there to land behind: a FORM
 * document's root has none, and addSubtree's own default (above the submit
 * button) is right. Shared with sb_store action:"form" + node_id, which
 * appended after the footer and stored a stray form.
 */
export function addPlaced(d: PageDoc, parentId: string, spec: NodeSpec, index?: number, guard?: GuardOpts, menuItemId?: string) {
  const rootKids = d.doc.nodes[d.doc.root_node_id]?.data.nodes.length ?? 0;
  const mid = parentId === d.doc.root_node_id ? middleEnd(d.doc) : rootKids;
  return addSubtree(d, parentId, spec, index ?? (mid < rootKids ? mid : undefined), guard, menuItemId);
}

/** `once` for a real write, `peek` for a dry run — the same notes, spent once. */
function noticeFor(ctx: ToolContext, dryRun: boolean | undefined): (key: string, body: string) => string | undefined {
  return dryRun !== false ? (k, b) => ctx.notices.peek(k, b) : (k, b) => ctx.notices.once(k, b);
}

/** One real record's slug for an entity template's type — published/active first — or undefined. */
async function firstEntitySlug(ctx: ToolContext, siteId: string, type: string | undefined): Promise<string | undefined> {
  const list = type ? ENTITY_LISTS[type] : undefined;
  if (!list) return undefined;
  const got = (await request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/${list.path}`,
    token: siteToken(ctx),
    query: { limit: 20 },
    fetchImpl: ctx.fetchImpl,
  }).catch(() => ({}))) as Record<string, unknown>;
  const rows = (list.keys.map((k) => got[k]).find(Array.isArray) ?? []) as Array<Record<string, unknown>>;
  const live = rows.find((r) => r.status === undefined || r.status === 'published' || r.status === 'active') ?? rows[0];
  return typeof live?.slug === 'string' && live.slug ? live.slug : undefined;
}

/**
 * Rewrite minted seed copy (an empty state's "No products yet") through
 * SEED_COPY_VI when the site is `vi` — or unread, sb_page_create's default. The
 * settings are read only when there is such copy. Mutates the patch values.
 */
async function localizeMinted(ctx: ToolContext, siteId: string, patches: Patch[]): Promise<void> {
  const minted = patches.filter((p) => p.op === 'set' && p.path.length === 2).map((p) => (p as { value: unknown }).value);
  const seeded = minted.some((n) =>
    SEED_COPY_KEYS.some((k) => {
      const v = (n as { specials?: Record<string, unknown> }).specials?.[k];
      return typeof v === 'string' && !!SEED_COPY_VI[v];
    }),
  );
  if (seeded && langOf((await siteLocaleOf(ctx, siteId)) ?? 'vi') === 'vi') localizeNodes(minted);
}

/** `mintedIds` as a result field, capped like sb_duplicate's `copies`: past the cap, a count. */
function idMap(m: { added: Record<string, string>; satellites: Record<string, string> }): Record<string, unknown> {
  const n = Object.keys(m.added).length;
  if (n > DUPLICATE_COPIES_CAP) return { ids_count: n, ids_note: `${n} nodes — sb_outline from the section reads them.` };
  return { ids: m.added, ...(Object.keys(m.satellites).length ? { satellites: m.satellites } : {}) };
}

/** The site's `settings.locale`, or undefined when unset or unreadable — never a reason to fail. */
export async function siteLocaleOf(ctx: ToolContext, siteId: string): Promise<string | undefined> {
  return request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/settings`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })
    .then((r) => {
      const l = (r as { settings?: { locale?: unknown } | null })?.settings?.locale;
      return typeof l === 'string' && l ? l : undefined;
    })
    .catch(() => undefined);
}

/**
 * WHAT `sb_add` MINTED, BY ID AND TYPE, satellites apart (TTG gap #53). A flat id
 * list interleaved an empty state's heading with the caller's own children, so
 * mapping ids to nodes was guesswork. A satellite hangs off its owner's config,
 * not its child list; everything under one is satellite content too.
 */
function mintedIds(after: PageDoc, ids: string[]): { added: Record<string, string>; satellites: Record<string, string> } {
  const added: Record<string, string> = {};
  const satellites: Record<string, string> = {};
  for (const id of ids) {
    const n = after.doc.nodes[id];
    if (!n) continue;
    const parent = n.data.parent ? after.doc.nodes[n.data.parent] : undefined;
    const sat = !!parent && (n.data.parent! in satellites || !parent.data.nodes.includes(id));
    (sat ? satellites : added)[id] = n.data.type;
  }
  return { added, satellites };
}

export class PageSession {
  private doc: PageDoc | null = null;
  private siteId = '';
  private pageId = '';
  private live: LiveSession | null = null;
  /** Which site's room `live` is in — a page on another site needs another room. */
  private liveSite = '';
  private stale: string | null = null;
  /**
   * The draft revision last read or stored (`rev`, web_builder 1dbc88a2c), sent
   * back as `baseRev`; 0 on a platform that reports none. `saving` is the PUT
   * (or re-read) in flight, so a room `source` frame for our own save — which can land before
   * the PUT answers — is judged against the rev that save returns.
   */
  private sourceRev = 0;
  private saving: Promise<unknown> | null = null;
  /**
   * The document revision this session last stored, so an unchanged document is
   * not written again. `sb_look` saves before it renders — correctly, a shot of
   * an unsaved edit is a shot of the past — and a vision loop looks far more
   * often than it edits, so the same bytes went back over the wire on every
   * look. A PUT that changes nothing is not free: it costs the round trip, and
   * it BUMPS THE REVISION of every shared master the page carries, which is the
   * fence `restampPatches` exists to keep honest.
   */
  private savedRev = -1;
  /**
   * Nodes a PEER's ops touched since this copy was last pulled or stored. Those
   * ops are applied locally, so a rebase comparing the local copy with a
   * re-pull cannot see them move — they are counted as moved here instead.
   */
  private remoteTouched = new Set<string>();
  /**
   * The document revision up to which every local change since the last
   * pull/save went out as ops the moment it was made (`applyAndPublish`, fully
   * syncable, socket open). Any other mutation of the copy — a direct
   * `doc.apply`, a healed root, a publish that queued — leaves `rev` past it.
   * `sentOps` are the op ids published since the last save.
   */
  private broadcastRev = -1;
  private sentOps: string[] = [];
  /** The open read handed back an empty document and a ROOT was invented for it. */
  private openedSeeded = false;
  private warnings: ComposeWarning[] = [];
  /** The last save's `codeComponentRender` warnings, verbatim — see renderWarnings. */
  private renderWarns: unknown[] = [];
  private boxes: Box[] = [];
  /**
   * Set when the open document is a FORM's field document (`openForm`) rather
   * than a page. It saves through PUT …/forms/{id}/document, has no live room,
   * no revision fence and no preview — the page inlines the form, so a page
   * republish is what shows an edit. `storedJson` is the document as last
   * stored, recorded for `sb_undo` before each save replaces it — for a page
   * as well as a form, so an agent's own edits step back like an editor's.
   */
  private formId = '';
  /** The open form RECORD's type (`booking`, `contact` …), read best-effort on open; '' when unknown. */
  private formRecordType = '';
  private storedJson = '';

  constructor(private readonly ctx: ToolContext) {
    // Its own save is skipped by identity: that document IS this copy.
    onPageSourceWrite((site, page, doc) => {
      if (doc !== this.doc?.doc && this.isOpen(site, page)) this.markStale('the page was written by another call');
    });
    onFormDocumentWrite((site, form, doc) => {
      if (this.doc && doc !== this.doc.doc && this.formId === form && this.siteId === site) {
        this.markStale('the form document was written by another call');
      }
    });
    onGlobalWrite((site, id) => {
      if (this.siteId === site && this.composedMaster('global', id)) {
        this.markStale(`shared section ${id} was written by another call`);
      }
    });
  }

  /** The node this copy composed from that master (stamped `globalId` / `overlayId`), if any. */
  private composedMaster(kind: 'global' | 'overlay', id: string): NodeLike | undefined {
    if (!this.doc) return undefined;
    const stamp = kind === 'global' ? SPEC_GLOBAL_ID : SPEC_OVERLAY_ID;
    return Object.values(this.doc.doc.nodes).find((n) => n.specials?.[stamp] === id);
  }

  /**
   * A shared master was saved or deleted (the room's `global` / `overlay`
   * frame). Past the rev this copy composed — or re-stamped from its OWN save,
   * whose echo this is otherwise — the copy is stale: the yield rule, the next
   * write re-pulls first. `meta` is a rename, and moves no content. Judged
   * after any save in flight, whose re-stamp carries the new rev.
   */
  masterSaved(kind: 'global' | 'overlay', id: string, op: string, rev: number): void {
    if (op === 'meta') return;
    const check = (): void => {
      const n = this.composedMaster(kind, id);
      if (!n || this.siteId !== this.liveSite) return;
      const had = Number(n.specials?.[kind === 'global' ? SPEC_GLOBAL_REV : SPEC_OVERLAY_REV] ?? 0);
      if (op === 'deleted' || rev > had) this.markStale(`${kind} ${id} was ${op} elsewhere (rev ${rev})`);
    };
    if (this.saving) void this.saving.then(check, check);
    else check();
  }

  /**
   * ONE ROOM AT A TIME. A second join (sb_live_join again, or a page on another
   * site) used to overwrite `live` and leave the old socket reconnecting for the
   * life of the process — a second robot in the old site's room, forever.
   *
   * And the page is announced HERE as well as on open: `start` was never called
   * anywhere, so every ops/cursor/select frame went out with `pageId: ''` and
   * the editor, which filters by page, dropped all of them.
   */
  attachLive(live: LiveSession, siteId: string): void {
    if (this.live !== live) {
      this.live?.close();
      this.forgetBroadcast();
    }
    this.live = live;
    this.liveSite = siteId;
    this.unwatch();
    this.unwatch = watchPageWrites({
      // The session's own document is already on the wire as its patch batch.
      watching: (site, page, doc) =>
        this.live !== null &&
        this.liveSite === site &&
        doc !== this.doc?.doc &&
        this.peersOn(page).length > 0,
      // Marking this session's own copy stale is `onPageSourceWrite`'s job
      // (constructor): it must happen without a room too.
      written: (site, page, before, after) => {
        if (!before?.nodes || !after?.nodes) {
          console.error(`sbuilder: page ${page} was written but could not be re-read; the live room was not told`);
          return;
        }
        // `root_node_id` is outside what the room syncs; ops against a renamed
        // root would unset the node the editor draws from. It must re-read.
        if (before.root_node_id !== after.root_node_id) {
          console.error(`sbuilder: page ${page} root renamed; an open editor must reload to see it`);
          return;
        }
        this.live?.publish(documentPatches(before, after), page);
      },
    });
    if (this.pageId && this.siteId === siteId) live.start(this.pageId);
  }

  /**
   * A new seat (or none) cannot vouch for what the old one sent: its queued
   * frames die with it, and its op ids mean nothing to the new room. A copy
   * with unsaved edits therefore names no peer until a save has stored it; a
   * clean copy IS the stored page, which every room already has.
   */
  private forgetBroadcast(): void {
    this.broadcastRev = this.doc && !this.hasUnsaved() ? this.doc.rev : -1;
    this.sentOps = [];
  }

  /** Leave the room, if in one. */
  private unwatch: () => void = () => {};

  leaveLive(): void {
    this.unwatch();
    this.live?.close();
    this.forgetBroadcast();
    this.live = null;
    this.liveSite = '';
  }

  /**
   * How to open the live-edit room, handed over by `registerLiveTools`.
   *
   * A CALLBACK rather than an import, because `live.ts` already imports this
   * class and the reverse edge would be a cycle. The direction that matters is
   * the one the design has: the room knows about the page session, not the other
   * way round.
   */
  private liveJoiner: ((siteId: string) => void) | null = null;

  setLiveJoiner(fn: (siteId: string) => void): void {
    this.liveJoiner = fn;
  }

  /**
   * JOIN BEFORE THE FIRST EDIT, rather than when an agent remembers to.
   *
   * `sb_live_join` is one call and reads as cheap, which is exactly why it gets
   * skipped: nothing fails without it. The room is simply empty, so a merchant
   * watching their own site being built sees a static canvas and concludes the
   * agent is not working. Measured here — one session built 17 pages and 19
   * products over two hours with an editor open beside it and never joined.
   *
   * Opening a page is where designing starts, so that is where this fires. The
   * room ALWAYS YIELDS to a human (see the yield rule), so joining early costs
   * a socket and risks nothing.
   *
   * FAILURE IS NOT FATAL. No credential, no network, a server without the
   * endpoint — none of those are reasons to refuse to open a page. The caller is
   * told, and goes on designing with nobody watching, which is the old behaviour
   * rather than a new one.
   */
  async ensureLive(siteId: string): Promise<'joined' | 'already' | string> {
    if (this.live && this.liveSite === siteId) return 'already';
    if (!this.liveJoiner) return 'no live transport is registered';
    // Out of the old site's room first, so a failed join below cannot leave
    // this process sitting in a room for a site it is no longer editing.
    this.leaveLive();
    try {
      this.liveJoiner(siteId);
      return this.live ? 'joined' : 'the live transport did not attach';
    } catch (e) {
      return (e as Error).message.replace(/^sbuilder:\s*/, '').slice(0, 160);
    }
  }

  location(): { siteId: string; pageId: string } {
    this.current();
    if (this.formId) {
      throw new Error(
        `sbuilder: the open document is form ${this.formId}'s field document, not a page — the ` +
          'preview, sb_look and page-level flows act on pages. Edits are already saved; open the ' +
          'page that places the form (sb_page_open page_id) and sb_publish it to show them.',
      );
    }
    return { siteId: this.siteId, pageId: this.pageId };
  }

  /** The open PAGE, or null when nothing (or a form document) is open. */
  page(): { siteId: string; pageId: string } | null {
    return this.doc && !this.formId ? { siteId: this.siteId, pageId: this.pageId } : null;
  }

  /** The site of whatever is open — a page or a form document. */
  site(): string {
    this.current();
    return this.siteId;
  }

  /** The form whose field document is open, or undefined for a page. */
  form(): string | undefined {
    return this.formId || undefined;
  }

  /** Remember where each node landed, so the presence cursor can be honest. */
  noteBoxes(boxes: Box[]): void {
    this.boxes = boxes;
  }

  /**
   * Apply MY patches and, when joined to a room, put them on the wire.
   *
   * ONE method rather than two calls at every site, because "applied locally and
   * forgot to publish" is invisible: this session's document is right, the save
   * is right, and only the humans watching see nothing happen.
   */
  applyAndPublish(patches: Patch[], published?: Published): Published {
    const d = this.current();
    const wasCarried = d.rev === this.broadcastRev;
    d.apply(patches);
    // A batch the room already has (a 409 rebase reapplying it) is NOT sent
    // again: insert/remove address by index, so a peer that applied the first
    // copy would apply the second on top — a remove at index 2 takes the
    // human's next section with it. Its own op ids still decide the header.
    // A form document is in no room: its patches would land on whatever page the room last heard of.
    const out = published ?? (this.formId ? undefined : this.live?.publish(patches)) ?? { sent: false, opIds: [] };
    this.sentOps.push(...out.opIds);
    if (wasCarried && out.sent) this.broadcastRev = d.rev;
    // Move the cursor to what was just touched, but ONLY when a real
    // measurement exists. Presence with a made-up coordinate is theatre;
    // presence with a measured one is information.
    const touched = String(patches[0]?.path[1] ?? '');
    const box = this.boxes.find((b) => b.id === touched);
    if (box && this.live && !this.formId) {
      this.live.select(touched);
      this.live.cursor(box.x + box.w / 2, box.y + box.h / 2);
    }
    return out;
  }

  /**
   * The only sanctioned way to write: judge, then apply, publish and save.
   *
   * SPLITTING THESE WAS THE BUG. Every tool used to call `applyAndPublish` and
   * then `save()`, and a save the platform would refuse threw with the patches
   * already in the draft — and already broadcast to anyone watching the page
   * live. The refused node then sat there, so the NEXT command was validated
   * against a tree the caller had never asked for and got the same complaint
   * about an id they had never typed. Three `sb_add` calls in a row, three
   * identical refusals, and three copies of the element quietly in the page.
   *
   * The check runs on a COPY (`PageDoc.preview`), so a write that cannot be
   * stored is never applied at all — no rollback to get wrong, and no phantom
   * frame for a peer in the room to have to un-see.
   *
   * IT REFUSES ONLY WHAT THIS WRITE INTRODUCES. A page that arrived broken —
   * damage stored before this session opened it — must not become a page nobody
   * can edit, because the edit that repairs it is also a write. Pre-existing
   * problems are left to `save()`, which names them.
   */
  async applyAndSave(patches: Patch[], published?: Published): Promise<void> {
    const d = this.current();
    // EVERY WRITE CHECKS THE ROOM, not only the first page open.
    //
    // Joining once at open is right until the once fails. No network for a
    // moment, a credential that arrived late, a server that had not brought the
    // endpoint up yet — any of those leave a session that edits for an hour with
    // nobody watching and no second attempt, which is the same silence this
    // whole path exists to end.
    //
    // FREE WHEN JOINED: `ensureLive` returns on a null check, so the steady state
    // costs one branch per write. A dropped socket is NOT this method's problem —
    // `RealtimeSocket` owns its own reconnect with backoff, and re-attaching a
    // second LiveSession over a live one would be the bug, not the fix.
    if (!this.formId) await this.ensureLive(this.siteId);
    if (this.stale) return this.rebase(patches, undefined, published);
    const { before, refusal } = saveRefusal(d, patches);
    if (refusal) throw new Error(`sbuilder: ${refusal}`);
    // AND REFUSE BEFORE APPLYING WHEN THE PAGE STILL CANNOT BE STORED.
    //
    // This used to apply, publish, and only then let `save()` discover the
    // inherited damage — which left the patches in the draft AND on the wire,
    // so the next save that did pass committed an edit the caller had been told
    // was refused. MEASURED on a live page: removing an empty section was
    // refused over four orphans it had nothing to do with, and the next
    // successful remove then stored a document missing FIVE nodes — the four it
    // was asked for, plus the section whose removal had been refused.
    //
    // `6980ebb` named this exact defect ("a refused write left its patches in
    // the draft and blamed the next command") and closed half of it: it stopped
    // the pre-check refusing INHERITED damage, and left the inherited damage
    // being discovered one step too late.
    //
    // An edit that REPAIRS the page still passes, which is what keeps a broken
    // page editable: `after` is the state this write would leave behind, so a
    // write that clears the damage leaves it empty and goes through.
    // (Both checks live in `saveRefusal`, so a dry run asks the same question.)
    // What the touched nodes were BEFORE this write, for the rebase a 409
    // source_stale needs: by then the patches are already in the local copy.
    const snap = this.touchedSnapshot(d, patches);
    const dirty = d.rev !== this.savedRev;
    const out = this.applyAndPublish(patches, published);
    try {
      await this.save(before, true);
    } catch (e) {
      if (!isSourceStale(e)) throw e;
      // Only a batch that put ops on the wire counts as published; one that
      // published nothing (no room, all unsyncable) is published on reapply.
      return this.rebase(patches, { dirty, before: snap }, out.opIds.length > 0 ? out : undefined);
    }
  }

  /**
   * THE ONE PLACE `X-WB-Live-Peer` IS DECIDED (web_builder e79cdb7f3). A dirty
   * editor tab adopts a save naming a peer in its room WITHOUT the conflict
   * banner, trusting that the change already reached it as ops — so a save
   * that claims it wrongly is silently overwritten by the human's next
   * autosave. Named only when all hold: this seat is in the room on this page;
   * every change since the last save went out as ops the moment it was made;
   * and the server has ACKED every one of those ops. Anything else answers
   * undefined, and the tab shows its banner — the safe failure.
   *
   * ponytail: waits up to LIVE_ACK_CAP_MS for acks on every in-room save; a
   * round trip is normally milliseconds, and the cap is what an op that went
   * nowhere costs.
   */
  private async livePeer(d: PageDoc, ops: string[]): Promise<string | undefined> {
    const live = this.live;
    if (!live || this.liveSite !== this.siteId || live.page !== this.pageId || !live.peerId) return undefined;
    if (d.rev !== this.broadcastRev) return undefined;
    if (!(await live.whenAcked(ops, LIVE_ACK_CAP_MS))) return undefined;
    // Re-checked: a change made while waiting that did not go out.
    return d.rev === this.broadcastRev && live.peerId ? live.peerId : undefined;
  }

  private touchedSnapshot(d: PageDoc, patches: Patch[]): Map<string, string> {
    const touched = [...new Set(patches.map((p) => String(p.path[1])))];
    return new Map(touched.map((id) => [id, JSON.stringify(d.doc.nodes[id] ?? null)]));
  }

  /**
   * A page's draft was saved (the room's `source` frame). A rev past the one
   * this session last read or stored is a save it did not make — the yield
   * rule: the next write re-pulls first. Judged after any save in flight, whose
   * own frame can arrive before its answer.
   */
  sourceSaved(pageId: string, rev: number, peerId?: string): void {
    // Our own save's echo, recognised even when its PUT answer never came back.
    if (peerId && peerId === this.live?.peerId) return;
    const check = (): void => {
      if (this.isOpen(this.liveSite, pageId) && this.sourceRev > 0 && rev > this.sourceRev) {
        this.markStale(`the page was saved elsewhere (rev ${rev})`);
      }
    };
    if (this.saving) void this.saving.then(check, check);
    else check();
  }

  /**
   * THE YIELD RULE, WITHOUT MAKING THE CALLER REDO WORK IT DID NOT NEED TO.
   *
   * A stale session still discards its copy and re-pulls. But a patch batch
   * addresses nodes BY ID, so it applies to the fresh tree exactly as it would
   * have to the old one — unless the other side changed one of the very nodes it
   * touches. Only then does it fail loudly; otherwise it is reapplied after
   * the re-pull (a desync arriving DURING that re-pull rebases again).
   * Unsaved local edits are never rebased: those are exactly what a re-pull
   * throws away, so that case keeps the old refusal.
   */
  private async rebase(
    patches: Patch[],
    base?: { dirty: boolean; before: Map<string, string> },
    published?: Published,
  ): Promise<void> {
    const reason = this.stale!;
    const old = this.current();
    const dirty = base ? base.dirty : old.rev !== this.savedRev;
    const before = base ? base.before : this.touchedSnapshot(old, patches);
    const peer = new Set(this.remoteTouched);
    this.stale = null;
    await this.reopen();
    const after = this.touchedSnapshot(this.current(), patches);
    const moved = [...before.keys()].filter((id) => peer.has(id) || after.get(id) !== before.get(id));
    if (dirty || moved.length > 0) {
      throw new Error(
        `sbuilder: the page changed under this session (${reason})` +
          (moved.length ? `, and the other side edited ${moved.join(', ')} — what this change touches` : '') +
          '. It has been re-loaded from the server; re-read it with sb_outline and reapply your change.',
      );
    }
    console.error(`sbuilder: page changed under this session (${reason}); re-pulled and reapplied`);
    return this.applyAndSave(patches, published);
  }

  private isOpen(siteId: string, pageId: string): boolean {
    return this.doc !== null && this.siteId === siteId && this.pageId === pageId;
  }

  /** Names of the people in the live room who are on this page right now. */
  peersOn(pageId: string): string[] {
    return (this.live?.peers ?? []).filter((p) => p.pageId === pageId).map((p) => p.name || p.userId);
  }

  /**
   * A peer's ops are not unsaved LOCAL edits: the peer stores them itself. So a
   * copy that was clean stays clean, or every write after a human's edit would
   * refuse as "unsaved edits" on the next re-pull.
   */
  applyRemote(patches: Patch[]): void {
    // A FORM DOCUMENT IS IN NO ROOM. The seat still sits on the last page it
    // announced, so these ops are THAT page's — applied here they would land in
    // the form and go out with its next PUT.
    if (!this.doc || this.formId) return;
    const clean = !this.hasUnsaved();
    const carried = this.doc.rev === this.broadcastRev;
    this.doc.apply(patches);
    if (clean) this.savedRev = this.doc.rev;
    // The peer broadcast it; it does not break what this session's ops carry.
    if (carried) this.broadcastRev = this.doc.rev;
    for (const p of patches) this.remoteTouched.add(String(p.path[1]));
  }

  /**
   * Does this session hold edits the server has not been given?
   *
   * `savedRev` is the revision this session last STORED, so a difference is
   * exactly "something was applied and not saved" — the same comparison
   * `save()` makes to skip a write that would change nothing.
   */
  hasUnsaved(): boolean {
    return this.doc != null && this.doc.rev !== this.savedRev;
  }

  /** The yield rule's local half: the next save re-pulls instead of overwriting. */
  markStale(reason: string): void {
    this.stale = reason;
  }

  /** The room lost sync. It speaks only for a page, so an open form document is not its to mark. */
  roomDesync(reason: string): void {
    if (!this.formId) this.markStale(reason);
  }

  /**
   * RE-READ THE PAGE AND STORE WHAT CAME BACK, unchanged.
   *
   * A no-op save is normally exactly what `save()` refuses to do, and for good
   * reason — it costs a round trip and bumps the revision of every shared
   * master the page carries. This one is not a no-op to the SERVER, and that
   * is the whole point.
   *
   * THE PLATFORM RECORDS A PAGE'S GLOBAL-SECTION EDGES FROM THE COMPOSED STAMP
   * ALONE. `Decompose` (`server/internal/page/decompose.go:312`) builds its
   * `GlobalWrite` list from nodes carrying `specials.globalId`; a node carrying
   * `specials.globalRef` — the STORED form, which is what a client must write
   * to attach one — takes the `if !stamped { continue }` branch and produces no
   * write at all. `SaveDraftComposed` then calls
   * `SetPageRefs(siteID, pageID, refIDs)` with a list that does not include it,
   * and `SetPageRefs` REPLACES the page's whole ref set.
   *
   * So planting a reference and saving once leaves the page composing the
   * section correctly on every read — Compose resolves `globalRef` fine — while
   * `page_global_refs` never hears about it. The visible consequences are
   * `usageCount` and `GET /global-sections/{id}/pages`, which is the list the
   * DELETE dialog shows: a master reported as used by seventeen pages, deleted,
   * and the eighteenth goes blank.
   *
   * MEASURED on a live site rather than reasoned about. Attaching the shared
   * header to a page left `usageCount` at 17 and the page absent from the
   * referencing list; re-reading and storing the composed document back moved
   * it to 18 and the page appeared. The second save is what turns `globalRef`
   * into `globalId` and back again, which is the only path that reaches
   * `SetPageRefs`.
   *
   * Cheaper than the alternative, which was for every caller to remember this.
   */
  async recompose(): Promise<void> {
    if (this.formId) throw new Error('sbuilder: a form document carries no global sections to recompose');
    await this.open(this.siteId, this.pageId);
    // A READ THAT FAILED OPEN MUST NOT BECOME A WRITE THAT EMPTIES THE PAGE,
    // and this path is the one place that guard could be skipped.
    //
    // `save()` carries it (`openedSeeded`) because a session that seeded its
    // own ROOT is exactly how a 24-node product template got stored bare with
    // its published copy left intact. This function calls `saveSource`
    // DIRECTLY — it has to, since the whole point is a save `save()` would
    // skip as a no-op — so it would have walked straight past that guard and
    // written the invented ROOT over the page. Caught by this repo's own
    // page-create test on the first run, which is the argument for the guard
    // living at every door rather than at the usual one.
    //
    // Nothing to recompose either way: an empty document references no master,
    // so there is no edge for the round trip to record.
    if (this.openedSeeded) return;
    const d = this.current();
    const saved = await saveSource(
      this.ctx,
      this.siteId,
      this.pageId,
      d.doc as unknown as { schema_version?: number; root_node_id: string; nodes: Record<string, unknown> },
      this.sourceRev,
    );
    d.apply(restampPatches(d.doc, { globals: saved.globals, overlays: saved.overlays }));
    this.savedRev = d.rev;
    this.broadcastRev = d.rev;
    this.sourceRev = saved.rev ?? 0;
    // Nothing changed, so nothing to undo — but the rev moved, and the fence must follow it.
    this.stored(d, false);
  }

  /**
   * A page save landed: the document it replaced becomes an `sb_undo` entry
   * (unless the save changed nothing), and the fence a restore must match moves
   * to what is stored now.
   */
  private stored(d: PageDoc, changed: boolean, peer: ReadonlySet<string> = new Set()): void {
    const path = sourcePath(this.siteId, this.pageId);
    if (changed) {
      const before = JSON.parse(this.storedJson) as { schema_version?: number };
      this.ctx.undo.record(
        PAGE_SOURCE_OP,
        path,
        { document: before, schemaVersion: before.schema_version ?? 1 },
        { session: true, peer: [...peer] },
      );
    }
    this.storedJson = JSON.stringify(d.doc);
    this.ctx.undo.fence(path, { siteId: this.siteId, pageId: this.pageId, rev: this.sourceRev, json: this.storedJson });
  }

  /**
   * `sb_undo` for a page: put `target` back THROUGH THE NORMAL SAVE PATH — the
   * difference as whole-node patches through `applyAndSave`, so the live room
   * sees it as ops, `baseRev` fences it, and the save records what it replaced
   * (the redo). Re-reads first and REFUSES unless the draft is exactly what
   * this process last stored (`fence`): anything else is someone else's edit,
   * and an undo over it would erase that edit silently.
   *
   * THE FENCE ONLY SEES SAVES, AND A LIVE PEER'S EDIT CAN ARRIVE WITHOUT ONE.
   * Its ops are merged into this copy (`applyRemote`) and ride out in the
   * agent's next save, so that save's "before" predates the human's edit and
   * restoring it would erase that edit under a fence that still matches. So it
   * REFUSES — loudly, naming the nodes — when the recorded save carried a peer
   * op (`peer`) or a peer op has landed since. Refusing rather than restoring
   * only the agent's own nodes: a node both sides touched (a parent's child
   * list, one text) has no honest half to put back.
   */
  async restorePage(
    siteId: string,
    pageId: string,
    target: { root_node_id: string; nodes: Record<string, unknown> },
    fence: { rev: number; json: string },
    peer: string[] = [],
  ): Promise<number> {
    // Restoring re-opens the page, which replaces WHATEVER is open — another
    // page or a form — so unsaved edits anywhere would be dropped silently.
    if (this.hasUnsaved()) {
      throw new Error('sbuilder: refusing to undo — the open document holds unsaved edits; save or re-open it first.');
    }
    const since = this.isOpen(siteId, pageId) ? [...this.remoteTouched] : [];
    if (peer.length || since.length) {
      throw new Error(
        `sbuilder: refusing to undo — a person in the live room edited ${[...new Set([...peer, ...since])].join(', ')} ` +
          (peer.length ? 'and that edit went out in the save being undone' : 'since that save') +
          '; restoring would erase it. Re-read with sb_outline and reverse your own change by hand ' +
          '(or restore from GET …/pages/{pageId}/history).',
      );
    }
    await this.open(siteId, pageId);
    const d = this.current();
    // Rev when both sides have one; an older platform reports none, and the
    // document is then compared whole — a false refusal is the safe failure.
    const moved = fence.rev > 0 && this.sourceRev > 0 ? this.sourceRev !== fence.rev : !isDeepStrictEqual(d.doc, JSON.parse(fence.json));
    if (moved) {
      throw new Error(
        `sbuilder: refusing to undo — page ${pageId}'s draft moved since this process last saved it ` +
          `(rev ${this.sourceRev}, last stored here ${fence.rev}): someone else saved it, and restoring ` +
          'would erase that edit. It has been re-loaded; re-read it with sb_outline and redo the change by hand.',
      );
    }
    if (target.root_node_id !== d.doc.root_node_id) {
      throw new Error('sbuilder: refusing to undo — that state has a different root node, which ops cannot express; restore it with GET …/pages/{pageId}/history instead.');
    }
    const patches = documentPatches(d.doc, target);
    if (patches.length > 0) await this.applyAndSave(patches);
    return patches.length;
  }

  async open(siteId: string, pageId: string): Promise<OutlineNode[]> {
    // A read in flight defers `sourceSaved` like a save does: a frame for a
    // save this read already carries must be judged against the rev it returns.
    const pending = loadSource(this.ctx, siteId, pageId);
    this.saving = pending;
    let src: Awaited<typeof pending>;
    try {
      src = await pending;
    } finally {
      if (this.saving === pending) this.saving = null;
    }
    this.doc = PageDoc.from(src.document);
    this.siteId = siteId;
    this.pageId = pageId;
    this.formId = '';
    this.formRecordType = '';
    this.stale = null;
    this.sourceRev = src.rev ?? 0;
    // The platform's own account of what it could not compose. Typed on the
    // response since the transport was written and read by nothing until now.
    this.warnings = composeWarnings(src.warnings);
    // Freshly pulled IS the stored state.
    this.savedRev = this.doc.rev;
    this.broadcastRev = this.doc.rev;
    this.sentOps = [];
    this.remoteTouched.clear();
    this.storedJson = JSON.stringify(this.doc.doc);
    // WHAT THE READ ACTUALLY RETURNED, kept so `save` can tell a page this
    // session emptied from a page that arrived empty because the read failed
    // open. `PageDoc.from` seeds a ROOT for `{ root_node_id: "", nodes: {} }`,
    // which is right for a page just created and catastrophic for one that has
    // content — and the two are identical bytes, so only the save can judge.
    this.openedSeeded = this.doc.seededRoot === true;
    // A PAGE IS NOW ON THE CANVAS, so the room is joined here rather than in the
    // one tool that happens to be the usual way in. `sb_page_create`,
    // `sb_template_use` and `shareChrome` all open pages too, and a join wired to
    // sb_page_open alone leaves every one of those editing unseen.
    this.liveState = await this.ensureLive(siteId);
    // Tell the room this page. A fresh join already did (attachLive); an
    // existing one has only heard of the previous page. Without it the editor
    // drops every frame this session sends.
    if (this.liveState === 'already') this.live?.start(pageId);
    return this.doc.outline();
  }

  /**
   * Open a FORM's field document — the fields, their defaults and the rules on
   * the form root's `specials.formRules` — so the page tools edit it. GET
   * answers `{ document }`, null for a form whose document was never saved.
   * No room is joined: the live protocol syncs pages, and this is not one.
   */
  async openForm(siteId: string, formId: string): Promise<OutlineNode[]> {
    const got = (await request({
      base: this.ctx.base,
      method: 'GET',
      path: formDocPath(siteId, formId),
      token: siteToken(this.ctx),
      fetchImpl: this.ctx.fetchImpl,
    })) as { document?: unknown };
    if (!got?.document) {
      throw new Error(
        `sbuilder: form ${formId} has no field document yet — create one with sb_form action:"create" (a blank or custom form, with its document) or sb_store action:"form" (a template form).`,
      );
    }
    // The RECORD's type decides which document rules apply (a booking form reads
    // its first two dates as the stay). Best-effort: a failed read only silences
    // the type-specific warnings.
    const rec = (await request({
      base: this.ctx.base,
      method: 'GET',
      path: formDocPath(siteId, formId).replace(/\/document$/, ''),
      token: siteToken(this.ctx),
      fetchImpl: this.ctx.fetchImpl,
    }).catch(() => null)) as { form?: { type?: unknown } } | null;
    this.formRecordType = typeof rec?.form?.type === 'string' ? rec.form.type : '';
    this.doc = PageDoc.from(got.document);
    this.siteId = siteId;
    this.pageId = '';
    this.formId = formId;
    this.stale = null;
    this.sourceRev = 0;
    this.warnings = [];
    this.savedRev = this.doc.rev;
    this.broadcastRev = -1;
    this.sentOps = [];
    this.remoteTouched.clear();
    this.openedSeeded = false;
    this.storedJson = JSON.stringify(got.document);
    return this.doc.outline();
  }

  /** Re-read whatever is open, page or form. */
  private async reopen(): Promise<void> {
    if (this.formId) await this.openForm(this.siteId, this.formId);
    else await this.open(this.siteId, this.pageId);
  }

  /** What the last open's join attempt did, for the tool that reports it. */
  private liveState: 'joined' | 'already' | string = 'already';

  liveStatus(): 'joined' | 'already' | string {
    return this.liveState;
  }

  /**
   * The LAST save's code-component render warnings, verbatim. Reset at the top of
   * every save, so a save that is skipped (nothing changed) or fails reports none
   * rather than an earlier save's.
   */
  renderWarnings(): unknown[] {
    return this.renderWarns;
  }

  /** What the server said it could not compose when this page was opened. */
  composeWarnings(): ComposeWarning[] {
    return this.warnings;
  }

  /** What a dry run reports: the refusal the real write would hit, or undefined. */
  wouldRefuse(patches: Patch[]): string | undefined {
    return saveRefusal(this.current(), patches).refusal ?? undefined;
  }

  /** The open form RECORD's type, or undefined (a page, or a read that failed). */
  formType(): string | undefined {
    return (this.formId && this.formRecordType) || undefined;
  }

  /** What this batch leaves wrong in an open FORM document; [] on a page. */
  formChecks(patches: Patch[]): CheckedNote[] {
    if (!this.formId) return [];
    const d = this.current();
    return formDocChecks(d.doc, d.preview(patches).doc, this.formType());
  }

  current(): PageDoc {
    if (!this.doc) throw new Error('sbuilder: no page is open — call sb_page_open first');
    return this.doc;
  }

  /**
   * The open document, or null.
   *
   * `current()` throws, correctly: every editing tool needs a page and the
   * message names the call that opens one. A site import is the one caller for
   * which "no page open" is an ordinary answer rather than a mistake — it reads
   * the design tokens off whatever page is open, and falls back to the site's
   * home page when the caller has not opened one.
   */
  peek(): PageDoc | null {
    return this.doc;
  }

  /**
   * Validate, then save.
   *
   * The validation is not belt-and-braces. The platform refuses a band-order
   * violation or a broken tree on EVERY save, and learning that from a 409 one
   * autosave later means the agent has spent the interval editing a tree nobody
   * will ever store.
   */
  async save(inherited: ReadonlySet<string> = new Set(), staleThrows = false): Promise<void> {
    this.renderWarns = [];
    if (this.stale) {
      // THE YIELD RULE. The room moved in a way this client cannot reconcile, so
      // it must not write its copy over whatever is there now. Re-pull, and make
      // the caller redo the intent against the current tree — loudly, because a
      // silently dropped edit is the outcome this whole rule exists to prevent.
      const reason = this.stale;
      this.stale = null;
      await this.reopen();
      throw new Error(
        `sbuilder: the page changed under this session (${reason}). It has been re-loaded from ` +
          'the server; re-read it with sb_outline and reapply your change.',
      );
    }
    const d = this.current();
    if (d.rev === this.savedRev) return;
    if (this.formId) return this.saveForm(d, inherited);
    // THE SAME BASELINE `applyAndSave` USES, and the two gates disagreeing is
    // precisely the defect `6980ebb` named and half-closed.
    //
    // That commit — "a refused write left its patches in the draft and blamed
    // the next command" — taught `applyAndSave` to refuse only what an edit
    // INTRODUCES, so a page that arrived broken can still be edited. It left
    // this gate re-deriving the whole list from scratch, so the order became:
    // applyAndSave passes, `applyAndPublish` APPLIES THE PATCHES LOCALLY, and
    // then this throws over a problem that was already there. The patches stay
    // in the draft, and the next save that does pass commits them.
    //
    // MEASURED ON A LIVE PAGE. Removing an empty section was refused here over
    // four orphans it had nothing to do with; the next successful remove then
    // saved a document missing FIVE nodes — the four it was asked for and the
    // section whose removal had been refused. `rev: 3` after one command is the
    // same fact from the other side.
    //
    // Rolling back after a failed save was the other candidate and is worse:
    // `applyAndPublish` has already broadcast the patches over the live socket,
    // so a local rollback would leave every watching editor showing an edit
    // this session no longer has.
    // A MINTED ROOT IS RENAMED ON THE WAY OUT, and the session's own copy with
    // it — `withPageRoot` would heal the bytes anyway, but a session still
    // holding `sppro_1` would then be editing a tree the server no longer has.
    // Not a patch: `root_node_id` is outside what the room syncs, so an editor
    // open on this page keeps its old copy until it re-reads (sb_page_repair
    // says so when one is). So while a peer is HERE the local copy keeps the
    // old id the room shares — `withPageRoot` still heals the stored bytes.
    const healed = this.peersOn(this.pageId).length
      ? null
      : canonicalRoot(d.doc as unknown as { root_node_id: string; nodes: Record<string, unknown> });
    if (healed) {
      const old = d.doc.root_node_id;
      console.error(`sbuilder: page ${this.pageId} root ${old} → ${PAGE_ROOT_ID} on save`);
      this.doc = PageDoc.from(healed);
      this.savedRev = -1; // a fresh PageDoc restarts at rev 0; it still has to be stored
      this.broadcastRev = -1; // the rename is not synced: no room ever saw it
      // Inherited problems were worded with the old root's id.
      return this.save(new Set([...inherited].map((p) => p.split(old).join(PAGE_ROOT_ID))));
    }
    const problems = validateForSave(d).filter((p) => !inherited.has(p));
    if (problems.length > 0) {
      throw new Error(`sbuilder: refusing to save — ${problems.join(' ')}`);
    }
    // A READ THAT FAILED OPEN MUST NOT BECOME A WRITE THAT EMPTIES THE PAGE.
    //
    // `PageDoc.from` seeds a ROOT when the source comes back
    // `{ root_node_id: "", nodes: {} }`. For a page the caller has just created
    // that is the whole point. For a page that HAS content it is a blank tree
    // this session now believes is the page, and the first save stores it over
    // whatever the server holds — silently, because every later gate agrees a
    // bare ROOT is a valid document.
    //
    // MEASURED, not reasoned about. A product template carrying 24 nodes plus a
    // shared header and footer came back bare to one session and was stored
    // bare. The PUBLISHED copy was untouched, so all 19 product pages kept
    // rendering while the draft the editor opens was blank; the damage was
    // invisible until a person opened the page, and one publish from that draft
    // would have taken every one of those 19 down at once.
    //
    // So when the read was seeded, this asks the server what it actually holds
    // before writing. The round trip is paid ONLY here — a seeded read is the
    // first save of a new page or this bug, and nothing else. A page the server
    // also reports as empty is genuinely new and the write goes through.
    //
    // Refusing rather than re-pulling and merging: the session cannot know which
    // of its edits belong on the real tree, and a merge that guesses is how a
    // caller ends up with a page that is neither what it built nor what was
    // there. The caller re-opens and reapplies, which is the yield rule's answer
    // to every other divergence and is already the reflex these tools teach.
    if (this.openedSeeded) {
      const stored = await loadSource(this.ctx, this.siteId, this.pageId);
      const held = (stored.document ?? {}) as { nodes?: Record<string, unknown> };
      const heldCount = Object.keys(held.nodes ?? {}).length;
      if (heldCount > 0) {
        this.openedSeeded = false;
        await this.open(this.siteId, this.pageId);
        throw new Error(
          `sbuilder: refusing to save — this page was read as EMPTY and a ROOT was invented for ` +
            `it, but the server holds ${heldCount} node(s). Writing would have erased the page. ` +
            'It has been re-loaded from the server; re-read it with sb_outline and reapply your ' +
            'change.',
        );
      }
      // The server agrees the page is empty, so the seeded ROOT is this page's
      // first real tree and every save after this one is an ordinary save.
      this.openedSeeded = false;
    }
    // `baseRev`: the platform refuses (409 source_stale) a save over a draft
    // somebody else stored since this copy was read — the yield rule, enforced
    // server-side. `applyAndSave` rebases the write it was carrying; any other
    // caller gets the re-pull and the loud refusal of the stale branch above.
    const ops = this.sentOps;
    this.sentOps = [];
    const sentJson = JSON.stringify(d.doc);
    const peer = await this.livePeer(d, ops);
    const revAtSend = d.rev;
    const pending = saveSource(
      this.ctx,
      this.siteId,
      this.pageId,
      d.doc as unknown as { schema_version?: number; root_node_id: string; nodes: Record<string, unknown> },
      this.sourceRev,
      peer,
    );
    this.saving = pending;
    // What a peer touched BEFORE this body was built is in the save; what it
    // touches while the PUT is in flight is not, so only the former is cleared.
    const sent = this.remoteTouched;
    this.remoteTouched = new Set();
    let saved: Awaited<typeof pending>;
    try {
      saved = await pending;
    } catch (e) {
      for (const id of sent) this.remoteTouched.add(id);
      this.sentOps = [...ops, ...this.sentOps];
      if (!isSourceStale(e)) throw e;
      this.stale = 'the page was saved elsewhere since this session read it (409 source_stale)';
      if (staleThrows) throw e;
      return this.save(inherited);
    } finally {
      // Only its own: a re-read started meanwhile still owns the slot.
      if (this.saving === pending) this.saving = null;
    }
    this.sourceRev = saved.rev ?? 0;
    // A code component that failed to render is STORED BLANK and the save still
    // answers 200 — this warning is the only place the reason exists.
    this.renderWarns = (saved.warnings ?? []).filter(
      (w) => !!w && typeof w === 'object' && (w as { code?: unknown }).code === 'codeComponentRender',
    );
    // RE-STAMP THE FENCE, or lose every edit after this one.
    //
    // The save reports each shared master's new revision precisely so the client
    // can carry it into the next save; the platform refuses a stale `expectRev`
    // with a warning and a 200. Applied locally rather than published: these are
    // the server's own numbers coming back, not an edit anybody made, and a peer
    // in the room gets them from its own save.
    // Stored, so nothing up to `revAtSend` is owed to the room any more; a
    // change made while the PUT was in flight still is, unless it was carried.
    const owed = d.rev !== revAtSend && this.broadcastRev !== d.rev;
    d.apply(restampPatches(d.doc, { globals: saved.globals, overlays: saved.overlays }));
    // AFTER the re-stamp, which is itself a revision: the point of comparison is
    // "is the document now different from what the server holds", and the
    // re-stamp wrote the server's own answer back into it.
    this.savedRev = d.rev;
    if (!owed) this.broadcastRev = d.rev;
    this.stored(d, sentJson !== this.storedJson, sent);
    await ensureSiteTheme(this.ctx, this.siteId);
  }

  /**
   * A form document's save: the same validation, then PUT `{ document }` (the
   * handler's `documentBody`). No `baseRev` — the route has no fence — so the
   * process-wide write hook is what keeps another door from being overwritten.
   * The replaced state goes to `sb_undo`, as a PUT through sb_api_call would.
   */
  private async saveForm(d: PageDoc, inherited: ReadonlySet<string>): Promise<void> {
    const problems = validateForSave(d).filter((p) => !inherited.has(p));
    if (problems.length > 0) throw new Error(`sbuilder: refusing to save — ${problems.join(' ')}`);
    const path = formDocPath(this.siteId, this.formId);
    await request({
      base: this.ctx.base,
      method: 'PUT',
      path,
      token: siteToken(this.ctx),
      body: { document: d.doc },
      fetchImpl: this.ctx.fetchImpl,
    });
    this.ctx.undo.record('put:/api/sites/{siteId}/forms/{id}/document', path, { document: JSON.parse(this.storedJson) });
    this.storedJson = JSON.stringify(d.doc);
    this.savedRev = d.rev;
  }
}

/** A section template's `{ root_node_id, nodes }` envelope (sectiontemplates/sectiontemplate.go). */
type TemplateDoc = { root_node_id?: string; nodes?: Record<string, unknown> };

function formDocPath(siteId: string, formId: string): string {
  return `/api/sites/${encodeURIComponent(siteId)}/forms/${encodeURIComponent(formId)}/document`;
}

// STRICT. A plain z.object strips what it does not name, so `responsive` (a
// nav hidden on phones) was dropped in silence, and so was an `events` list
// the builder never reads: the node saved, looked right on desktop, and was
// wrong everywhere else. An unknown key is now a refusal. `states` stays out:
// a hover's home differs per element (config.stateHover on a button), which
// sb_set routes and a raw spec slot would not.
const slotSchema = z.object({ style: z.record(z.string(), z.unknown()).optional(), config: z.record(z.string(), z.unknown()).optional() }).strict();
const specSchema: z.ZodType<NodeSpec> = z.lazy(() =>
  z.strictObject(
    {
      type: z.string(),
      name: z.string().optional(),
      style: z.record(z.string(), z.unknown()).optional(),
      config: z.record(z.string(), z.unknown()).optional(),
      specials: z.record(z.string(), z.unknown()).optional(),
      responsive: z.partialRecord(z.enum(['desktop', 'laptop', 'tablet', 'mobile']), slotSchema).optional(),
      children: z.array(specSchema).optional(),
    },
    { error: (iss) => (iss.code === 'unrecognized_keys' ? 'spec keys are type, name, style, config, specials, responsive, children — a click is sb_event, data sb_bind, a hover sb_set with state' : undefined) },
  ),
);

/**
 * THE SITE'S OWN HEADER AND FOOTER, read off the page that already answers it.
 *
 * A site can hold several globals of each kind — this one holds four headers and
 * two footers, most of them experiments — so "the first header" is a guess and
 * a name is a label nobody promised to keep. The HOME PAGE is the site's own
 * answer: whatever chrome it carries is the chrome this site wears.
 *
 * Silent on anything it cannot read. A page created without its chrome is a page
 * a person can fix; a page created with the WRONG chrome is one nobody notices.
 */
export async function siteChrome(
  ctx: ToolContext,
  siteId: string,
): Promise<{ header?: string; footer?: string }> {
  try {
    const listed = (await request({
      base: ctx.base,
      method: 'GET',
      path: `/api/sites/${encodeURIComponent(siteId)}/pages`,
      token: siteToken(ctx),
      fetchImpl: ctx.fetchImpl,
    })) as { pages?: Array<Record<string, unknown>> };
    const home = (listed.pages ?? []).find((p) => p.isHomepage === true);
    if (!home || typeof home.id !== 'string') return {};
    const src = await loadSource(ctx, siteId, home.id);
    const doc = PageDoc.from(src.document);
    const out: { header?: string; footer?: string } = {};
    for (const id of doc.node(doc.doc.root_node_id).data.nodes) {
      const sp = doc.doc.nodes[id]?.specials as Record<string, unknown> | undefined;
      const gid = sp?.globalId;
      const kind = sp?.globalKind;
      if (typeof gid !== 'string') continue;
      if (kind === 'header' && !out.header) out.header = gid;
      if (kind === 'footer' && !out.footer) out.footer = gid;
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Put the site's header and footer (`siteChrome`) on a page this server just
 * created, or undefined when there is none to wear. Shared by `sb_page_create`
 * and `sb_store action:"form"`, which both create pages a visitor navigates.
 *
 * THE REFERENCE SHAPE IS THE PLATFORM'S OWN (decompose.go:382): a flex-section
 * carrying `globalRef` + `globalKind`. Header FIRST and footer LAST, because
 * compose turns them into real bands and ROOT's children must read header,
 * middle, footer or every save is refused — so call it AFTER the page's own
 * content is in. Never throws: a page without its chrome is one a person can fix.
 */
export async function wearChrome(
  session: PageSession,
  siteId: string,
  pageId: string,
  wear: { header?: string; footer?: string },
): Promise<Record<string, unknown> | undefined> {
  if (!wear.header && !wear.footer) return undefined;
  try {
    await session.open(siteId, pageId);
    const doc = session.current();
    const ids: string[] = [];
    if (wear.header) {
      const made = addSubtree(doc, doc.doc.root_node_id, {
        type: 'flex-section',
        specials: { globalRef: wear.header, globalKind: 'header' },
      }, 0);
      doc.apply(made.patches);
      ids.push('header');
    }
    if (wear.footer) {
      const made = addSubtree(doc, doc.doc.root_node_id, {
        type: 'flex-section',
        specials: { globalRef: wear.footer, globalKind: 'footer' },
      });
      doc.apply(made.patches);
      ids.push('footer');
    }
    await session.save();
    // AND ONCE MORE, because the platform records the edge off the COMPOSED
    // stamp and this save wrote the REFERENCE. Without it every page created
    // here wears the site's chrome and none of them is counted as doing so —
    // which is the list the delete dialog reads. See `PageSession.recompose`.
    await session.recompose();
    return { carries: ids, open: pageId };
  } catch (e) {
    return {
      failed: (e as Error).message.replace(/^sbuilder:\s*/, '').slice(0, 160),
      note: 'The page exists. Attach the chrome by hand, or create it again.',
    };
  }
}

/**
 * Plain text, for a field the platform renders AS text.
 *
 * A page name is shown in the pages panel and in the browser tab and is never
 * parsed as markup, so an HTML entity in one is always a mistake: text lifted
 * from a page's source and handed on without being decoded. Measured on a real
 * store, read back through sb_page_list: a page stored as "Chính sách giao hàng
 * &amp; đổi trả" — which is what the merchant then reads in their own editor,
 * and what a browser tab then shows.
 *
 * ONE PASS, and only over what escaping actually produces. "&amp;amp;" decodes to
 * "&amp;" and stops there, because a second pass would be inventing an intent
 * nobody expressed; an unknown entity is left exactly as it arrived. This
 * un-escapes text that was escaped once. It does not interpret markup.
 */
const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

export function plainText(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole, body: string) => {
    if (body.startsWith('#')) {
      const code = body.startsWith('#x') ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      // A code point that is not one is not a reference — leave the text alone
      // rather than writing a replacement character into somebody's page name.
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return ENTITIES[body.toLowerCase()] ?? whole;
  });
}

/**
 * The site's own home page, or null when it genuinely has none.
 *
 * THROWS RATHER THAN GUESSES. Answering "none" for a listing that could not be
 * read is the one wrong answer available here: it is indistinguishable from an
 * empty site, and the caller acts on it by creating a home page the site
 * already had. `siteChrome` above may swallow its read because a page created
 * without chrome is a page a person can fix; this one may not, because the page
 * it creates cannot be un-created and takes the star off whichever page held it.
 */
async function existingHomepage(
  ctx: ToolContext,
  siteId: string,
): Promise<{ id: string; name: string } | null> {
  const listed = (await request({
    base: ctx.base,
    method: 'GET',
    path: `/api/sites/${encodeURIComponent(siteId)}/pages`,
    token: siteToken(ctx),
    fetchImpl: ctx.fetchImpl,
  })) as { pages?: Array<Record<string, unknown>> };
  const home = (listed.pages ?? []).find((p) => p.isHomepage === true);
  if (!home || typeof home.id !== 'string' || !home.id) return null;
  return { id: home.id, name: typeof home.name === 'string' ? home.name : '' };
}

/** Why a root that is not `ROOT` matters, said the same way by every surface. */
export function mintedRootNote(root: string): string {
  return (
    `This page's root is "${root}", not "ROOT". The storefront renders it, but an editor built ` +
    'before web_builder 7322af49a paints the canvas WHITE and may autosave the page blank.'
  );
}

export function registerPageTools(server: McpServer, ctx: ToolContext): PageSession {
  const session = new PageSession(ctx);
  // sb_theme preset_ops (from_node, delete) read the open page through it.
  pageSessions.set(ctx, session);

  server.registerTool(
    'sb_page_open',
    {
      description:
        'Open a page for editing and return its outline. Call before any sb_add / sb_set / ' +
          'sb_move / sb_remove. Or form_id: edit that ' +
          "form's field document (fields, specials.formRules on its root).\nExample: {\"page_id\":\"pg_1\"}",
      inputSchema: {
        site_id: z.string().optional().describe('default: current site'),
        page_id: z.string().optional().describe('from sb_page_list'),
        form_id: z.string().optional().describe('or a form document, not both'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ site_id: given, page_id, form_id }) => {
      if (!page_id === !form_id) throw new Error('sbuilder: sb_page_open takes page_id or form_id, exactly one');
      if (form_id) {
        const outline = await session.openForm(siteFor(ctx, given), form_id);
        const note = ctx.notices.once(
          'form-document',
          'A form document saves to the form, not a page: it has no live room, preview or sb_look. ' +
            'Rules live on the form root as specials.formRules (JSON), keyed by each field\'s specials.name. ' +
            'Republish the page placing the form to show an edit.',
        );
        return text({ form: form_id, outline, ...(note ? { note } : {}), ...reviewField(ctx, session.current(), undefined, undefined, session.formType()) });
      }
      const siteId = siteFor(ctx, given);
      // The page TYPE says which record the page itself supplies — a `record`
      // detail page binds its tiles outside any list. The source read does not
      // carry it, and without it the open-time review flagged every tile of a
      // correctly rendering detail page. A failed read reviews as before.
      const typeRead = request({
        base: ctx.base,
        method: 'GET',
        path: `/api/sites/${encodeURIComponent(siteId)}/pages/${encodeURIComponent(page_id!)}`,
        token: siteToken(ctx),
        fetchImpl: ctx.fetchImpl,
      }).then((r) => (r as { page?: { type?: unknown } } | null | undefined)?.page?.type, () => undefined);
      const outline = await session.open(siteId, page_id!);
      const pageType = await typeRead;
      // `open` joined the room on the way through — this only reports what it did.
      const live = session.liveStatus();
      const doc = session.current();
      // A page whose stored document named its root under the app-block key
      // renders as an empty <body> and says nothing about why. Nobody else can
      // see this, so it is reported on open rather than left for the screenshot.
      const blank_page_repair = doc.adoptedRootKey
        ? `This page's document names its root as "${doc.adoptedRootKey}", not "root_node_id", so ` +
          'the renderer finds no root and publishes an EMPTY BODY. The next save from here writes ' +
          'the canonical key and fixes it; publish afterwards.'
        : undefined;
      // AN EMPTY READ IS REPORTED, because the caller is the only one who knows
      // whether this page is supposed to be empty. A page just created reads
      // this and carries on; a page that was built reads it and stops — which is
      // the whole difference between noticing now and noticing after a publish.
      const seeded_empty = doc.seededRoot
        ? 'This page came back EMPTY and a ROOT was seeded for it. That is expected for a page ' +
          'you just created. If this page HAD content, do not edit or publish it — the draft ' +
          'read is blank, not the page: re-open it, and if it is still blank restore it from ' +
          'GET /api/sites/{siteId}/pages/{pageId}/history.'
        : undefined;
      const root = doc.doc.root_node_id;
      const minted_root = root !== PAGE_ROOT_ID
        ? mintedRootNote(root) + ' The next save from here renames it; sb_page_repair does it without an edit.'
        : undefined;
      const warnings = session.composeWarnings();
      return text({
        outline,
        ...(minted_root ? { minted_root } : {}),
        // Said ONLY when it is news. 'already' is the steady state after the
        // first open and repeating it on every page is the shape that drifts.
        ...(live === 'joined'
          ? { live: 'Joined the live-edit room — anyone with this site open sees these edits as they land.' }
          : live === 'already'
            ? {}
            : { live_unavailable: live }),
        ...(blank_page_repair ? { blank_page_repair } : {}),
        ...(seeded_empty ? { seeded_empty } : {}),
        ...(warnings.length ? { compose_warnings: warnings } : {}),
        ...reviewField(ctx, doc, undefined, typeof pageType === 'string' ? pageType : undefined),
      });
    },
  );

  server.registerTool(
    'sb_page_repair',
    {
      description:
        'Rename a page root that is not "ROOT" (sppro_1, rt_<hex> — left by older seeds) to ROOT, ' +
          'for one page or, without page_id, every page on the site. Draft only; a published page ' +
          'is listed for re-publishing.\nExample: {}',
      inputSchema: {
        site_id: z.string().optional().describe('default: current site'),
        page_id: z.string().optional().describe('default: every page'),
        dry_run: z.boolean().optional().describe('default true: preview only'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    async ({ site_id: given, page_id, dry_run }) => {
      const siteId = siteFor(ctx, given);
      const listed = (await request({
        base: ctx.base,
        method: 'GET',
        path: `/api/sites/${encodeURIComponent(siteId)}/pages`,
        token: siteToken(ctx),
        fetchImpl: ctx.fetchImpl,
      })) as { pages?: Array<Record<string, unknown>> };
      const pages = (listed.pages ?? []).filter((p) => typeof p.id === 'string' && (!page_id || p.id === page_id));
      if (page_id && pages.length === 0) throw new Error(`sbuilder: no page "${page_id}" on site ${siteId}`);
      const found: Array<{ id: string; name: unknown; type: unknown; root: string; published: boolean }> = [];
      const cannot: Array<{ id: string; root: string; why: string }> = [];
      const healedDocs = new Map<string, Parameters<typeof saveSource>[3]>();
      for (const p of pages) {
        const id = p.id as string;
        const doc = (await loadSource(ctx, siteId, id)).document as Parameters<typeof saveSource>[3];
        const root = doc?.root_node_id ?? '';
        if (root === PAGE_ROOT_ID || !doc?.nodes || Object.keys(doc.nodes).length === 0) continue;
        const healed = canonicalRoot(doc);
        if (!healed) {
          cannot.push({ id, root, why: doc.nodes[root] ? 'another node is already called ROOT' : 'root_node_id names no node' });
          continue;
        }
        healedDocs.set(id, healed);
        found.push({ id, name: p.name, type: p.type, root, published: !!p.publishedAt });
      }
      const republish = found.filter((f) => f.published).map((f) => f.id);
      if (dry_run !== false) {
        return text({
          dry_run: true,
          checked: pages.length,
          would_repair: found,
          ...(cannot.length ? { cannot } : {}),
          note: found.length ? 'Re-call with dry_run:false to write each draft with root ROOT.' : 'Every page already roots at ROOT.',
        });
      }
      const repaired: string[] = [];
      const failed: Array<{ id: string; error: string }> = [];
      const editorsOpen: Record<string, string[]> = {};
      for (const f of found) {
        try {
          await saveSource(ctx, siteId, f.id, healedDocs.get(f.id)!);
          repaired.push(f.id);
          const peers = session.peersOn(f.id);
          if (peers.length) editorsOpen[f.id] = peers;
        } catch (e) {
          failed.push({ id: f.id, error: (e as Error).message.slice(0, 200) });
        }
      }
      // The open page, if it was one of these, now differs from what this session holds.
      const open = session.page();
      if (open && open.siteId === siteId && repaired.includes(open.pageId)) await session.open(siteId, open.pageId);
      return text({
        repaired,
        ...(failed.length ? { failed } : {}),
        ...(cannot.length ? { cannot } : {}),
        ...(republish.length
          ? { republish: { pages: republish, note: 'Only the DRAFT was fixed. The live copy still carries the old root — sb_publish each one.' } }
          : {}),
        ...(Object.keys(editorsOpen).length
          ? {
              editors_open: editorsOpen,
              warning: 'Someone has these pages open in the editor. A tab loaded BEFORE this repair still holds the old root and puts it back on its next autosave — reload those tabs.',
            }
          : {}),
      });
    },
  );

  server.registerTool(
    'sb_outline',
    {
      description:
        'The open page as a compressed tree — id, type, name, child count, band, and whether a ' +
          'node is a shared global or a site overlay.\nExample: {"depth":3}',
      inputSchema: {
        depth: z.number().int().min(1).max(10).optional().describe('tree levels, default 1'),
        chrome: z.boolean().optional().describe('Expand shared chrome and overlays (default one line each)'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ depth, chrome }) => text(session.current().outline({ depth, chrome: chrome === true })),
  );

  server.registerTool(
    'sb_node_read',
    {
      description:
        'One node in full — style, config, specials, per-breakpoint overrides, bindings.\nExample: {"id":"sec_1"}',
      inputSchema: { id: z.string().describe('node id from sb_outline') },
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const d = session.current();
      const node = d.node(id);
      const warn = globalWarning(d.doc, id);
      // THE STYLE LAYER THIS NODE'S `style` DOES NOT CONTAIN. Nine element types
      // keep their defaults in a theme PRESET rather than in the meta, so an
      // icon's colour and a button's fill are simply absent from what this tool
      // used to return — on a page visibly painting them. Design rule 0 told the
      // agent to read the pattern off what is there, and there was nothing
      // there to read, so it invented one. See domains/site/theme.ts.
      const { theme, from } = await siteTheme(ctx, session.site());
      const preset = presetLayer(theme, from, node as never);
      // NO SCENE, NO SCENE KEYS (TTG gap #52): every section/block carries 13
      // seeded backgroundScene* defaults, ~40% of a read, all inert while the
      // source is empty. Left out of the answer only — the node is untouched.
      const cfg = node.config ?? {};
      const sceneOff = 'backgroundSceneSource' in cfg && !cfg.backgroundSceneSource;
      const shown = sceneOff
        ? { ...node, config: Object.fromEntries(Object.entries(cfg).filter(([k]) => !k.startsWith('backgroundScene'))) }
        : node;
      const omitted = sceneOff ? ctx.notices.once('node-read-scene', 'config.backgroundScene* omitted while backgroundSceneSource is empty (no scene)') : undefined;
      return text({ node: shown, ...(omitted ? { omitted } : {}), ...(preset ? { preset } : {}), ...(warn ? { warning: warn } : {}) });
    },
  );

  server.registerTool(
    'sb_catalog_search',
    {
      description:
        'Find an element type by what it does — or OMIT query to browse every type. ' +
          'query "icon:<word>" lists icon names.\nExample: {"query":"product grid"}',
      inputSchema: {
      query: z.string().optional().describe('what it does; omit to browse all'),
      limit: z.number().int().min(1).max(60).optional().describe('Default 8'),
      detail: z.boolean().optional().describe('Include useWhen / avoidWhen / contentTips per match'),
    },
      annotations: { readOnlyHint: true },
    },
    // A SEARCH CANNOT INTRODUCE YOU TO ANYTHING. Omitting the query browses the
    // whole catalogue instead — see catalogBrowse for the measurement that made
    // this necessary: a store built with these tools used 17 element types and
    // hand-assembled what a dozen purpose-built ones already do.
    async ({ query, limit, detail }) =>
      text(
        /^\s*icon:/i.test(query ?? '')
          ? { icons: searchIcons(query!.replace(/^\s*icon:/i, '').trim(), limit ?? 30) }
          : query && query.trim()
          ? searchWithTemplates(
              query,
              catalogMatches(query, { limit, detail }).map((m) => {
                // Hints sent here are not re-sent by sb_traits_for (gap #52).
                if (detail) ctx.notices.once(`hints:${m.type}`, 'x');
                return m;
              }),
            )
          : {
              elements: catalogBrowse(),
              note:
                'Every element type, grouped as the palette groups them. Pass a TYPE as query ' +
                'for the fields to choose by, or a CATEGORY NAME with limit 60 to read that ' +
                "whole group's descriptions at once — which is how you find out what the ones " +
                'you have never used are for. sb_traits_for then has the controls and hints.',
            },
      ),
  );

  server.registerTool(
    'sb_traits_for',
    {
      description:
        "This element's INSPECTOR, as a person sees it: tabs, groups, and every control name — " +
          'with what each DECLARED control writes, and the AI hints for using the element. Read ' +
          'this before styling an element.\nExample: {"type":"list-dataset"}',
      inputSchema: {
      type: z.string().describe('element type from sb_catalog_search'),
      control: z.string().optional().describe('Narrow to one control, e.g. "font_size"'),
    },
      annotations: { readOnlyHint: true },
    },
    // SAID ONCE PER PROCESS (TTG gap #52): an element's hints (also in
    // sb_catalog_search detail:true) and the prose and animation vocabulary every
    // element repeats — ~8 KB of list-dataset's ~16 KB, on every call.
    async ({ type, control }) => {
      const r = traitsFor(type, control);
      if (control) return text(r);
      const SAID = 'said earlier in this session';
      if (!ctx.notices.once(`hints:${type}`, 'x')) r.hints = SAID;
      for (const k of ['animation', 'animation_values', 'undeclared_note', 'style_is_open_css']) {
        if (k in r && !ctx.notices.once(`traits:${k}`, 'x')) r[k] = SAID;
      }
      return text(r);
    },
  );

  server.registerTool(
    'sb_add',
    {
      description:
        'Add an element — or a whole NESTED subtree — under a parent. One call builds a complete ' +
          'section: pass children rather than calling this once per node.\nExample: {"parent_id":"ROOT","spec":{"type":"flex-section","children":[{"type":"text"}]}}',
      inputSchema: {
      parent_id: z.string().describe('ROOT or a container id'),
      spec: specSchema.describe('the node, children nested'),
      index: z.number().int().min(0).optional().describe('default last; on ROOT, before the footer'),
      menu_item_id: z
        .string()
        .min(1)
        .optional()
        .describe('Mega panel: the menuItems row id whose dropdown it becomes (menu parent, menu-panel spec)'),
      dry_run: z.boolean().optional().describe('default true: preview only'),
      force: z.boolean().optional().describe('Override a render-inference guard'),
    },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ parent_id, spec: given, index, menu_item_id, dry_run, force }) => {
      // ONE NODE PER SPEC OCCURRENCE: ids are keyed by spec identity (idOf), and zod 4 hands an
      // in-process caller's repeated child back as the same object, so two placed children would
      // share one id. A JSON round trip is what the stdio wire already does.
      const spec = JSON.parse(JSON.stringify(given)) as NodeSpec;
      const d = session.current();
      // A CODE COMPONENT IS CHECKED AGAINST WHAT THE SITE PUSHED before anything
      // is placed: an unknown name, version or prop stores a blank box, and only
      // a later render warning would say why. Its derived html/clientUrl are the
      // platform's, so a supplied one is dropped and said.
      const ccDropped = new Set<string>();
      const ccNodes: NodeSpec[] = [];
      const walkCC = (n: NodeSpec): void => {
        if (n.type === CODE_COMPONENT) ccNodes.push(n);
        for (const c of n.children ?? []) walkCC(c);
      };
      walkCC(spec as NodeSpec);
      const checkPin = pinChecker(ctx, session.site());
      // Checked AS createNode WILL STORE IT: the element's defaults under the spec (version 1, props {}).
      const ccDefaults = (ELEMENTS[CODE_COMPONENT]?.defaults?.specials ?? {}) as Record<string, unknown>;
      for (const n of ccNodes) {
        for (const k of stripDerived(n.specials)) ccDropped.add(k);
        await checkPin({ ...structuredClone(ccDefaults), ...(n.specials ?? {}) }, n.name ?? n.type);
      }
      const derived = ccDropped.size ? { derived: derivedNote([...ccDropped]) } : {};
      const guard: GuardOpts = { force, forced: [] };
      const { patches, ids, idOf } = addPlaced(d, parent_id, spec as NodeSpec, index, guard, menu_item_id);
      const forced = guard.forced!.length ? { forced: guard.forced } : {};
      // THE SEED COPY IN THE SITE'S LANGUAGE (TTG gap #46): an empty state minted
      // here said "No products yet" on a Vietnamese store, while sb_page_create
      // already seeds through SEED_COPY_VI. Same default as there — vi when the
      // locale is unread — and the settings read only when there is copy to move.
      await localizeMinted(ctx, session.site(), patches);
      // ELEMENTS THAT RENDER CONVINCINGLY WHILE WIRED TO NOTHING. The add
      // succeeds completely, the tree is correct and the page photographs
      // right, so neither sb_review nor sb_look can see the gap — the moment
      // the element is added is the only cheap place to say it. In the dry run
      // too, so the caller is not told after committing.
      // Each node with its PARENT's type, so a hint about placement stays silent
      // when the placement is right (accordion-content under an accordion).
      const placed: Array<{ type: string; parent?: string }> = [];
      let needsDomain = false;
      const walkSpec = (n: NodeSpec, parent?: string): void => {
        placed.push({ type: n.type, parent });
        needsDomain ||= ownDomainOnly(n.type, n.specials);
        for (const c of n.children ?? []) walkSpec(c, n.type);
      };
      walkSpec(spec as NodeSpec, d.doc.nodes[parent_id]?.data.type);
      const types = placed.map((p) => p.type);
      // A DRY RUN PEEKS: it must show what the real write will show, and the
      // real write must still have it to show.
      const say = noticeFor(ctx, dry_run);
      const inert = inertHintsFor(placed)
        .map((h) => say(`inert:${h.type}`, h.note))
        .filter((n): n is string => !!n)
        .join(' ');
      // The link is minted only for such an element, and only until this is said.
      let free_address: string | undefined;
      const here = session.page();
      if (needsDomain && here && ctx.notices.peek('free-address', 'x') && (await freeAddressOnly(ctx, here.siteId, here.pageId))) {
        free_address = say('free-address', `custom-code, code-component and app blocks do not run on this shop's free address: ${FREE_ADDRESS_FIX}.`);
      }
      // Keys an element does not read, and values it does not know — on EVERY
      // node of the nested spec, as each will be born. Warned, still written.
      const found = sayChecks([...specCheck(spec, idOf, [parent_id, ...ancestors(d.doc, parent_id)].map((a) => d.doc.nodes[a] as HiddenSlots)), ...session.formChecks(patches)], say);
      const checks = found.length ? { checks: found } : {};
      // A base-only key in a breakpoint slot lands at BASE (addSubtree routes it,
      // as sb_set does) and so reaches every width — routed AND said.
      const movedKeys = new Map<string, string>();
      const walkMoved = (n: NodeSpec) => {
        for (const [bp, slot] of Object.entries(n.responsive ?? {})) {
          for (const k of Object.keys(splitBaseOnly(n.type, slot.config ?? {}).base)) if (!movedKeys.has(k)) movedKeys.set(k, bp);
        }
        for (const c of n.children ?? []) walkMoved(c);
      };
      walkMoved(spec);
      // Still once per KEY per process, but ONE explanation listing the new keys.
      const fresh = [...movedKeys].filter(([k]) => say(`base-only:${k}`, k));
      const base_only = fresh.length
        ? { base_only: baseOnlyNote(fresh.map(([k]) => k), [...new Set(fresh.map(([, bp]) => bp))].join('", "')) }
        : {};
      // A FILTER'S ROWS ARE WHAT IT RENDERS, and the editor writes them on save
      // from the facet read — so a filter added here was an empty box. Gated on
      // the spec naming a filter type, so no other add pays for the preview or
      // the read (and no offline path reaches the network).
      let filters: Awaited<ReturnType<typeof filterPatches>>['report'] = [];
      if (types.some((t) => FILTER_VALUE_TYPES.has(t))) {
        const after = d.preview(patches).doc.nodes;
        const targets = ids
          .map((id) => ({ id, node: after[id] }))
          .filter(({ node }) => node && wantsRows(node.data.type, (node.specials ?? {}) as Record<string, unknown>, false, after as never))
          .map(({ id, node }) => ({ id, specials: { ...(node.specials ?? {}), filterSource: sourceOf(node.data.type, (node.specials ?? {}) as Record<string, unknown>) } }));
        if (targets.length) {
          const got = await filterPatches(ctx, session.site(), targets);
          patches.push(...got.patches);
          filters = got.report;
        }
      }
      const filterOut = filters.length ? { filters } : {};

      if (dry_run !== false) {
        const refuse = session.wouldRefuse(patches);
        return text({
          dry_run: true,
          would_add: ids.length,
          patches: patches.length,
          ...(refuse ? { would_refuse: refuse } : {}),
          ...(inert ? { inert } : {}),
          ...(free_address ? { free_address } : {}),
          ...checks,
          ...base_only,
          ...filterOut,
          ...derived,
          ...forced,
        });
      }
      await session.applyAndSave(patches);
      const { added, satellites } = mintedIds(session.current(), ids);
      const rendered = session.renderWarnings();
      return text({
        added,
        ...(Object.keys(satellites).length ? { satellites } : {}),
        rev: d.rev,
        ...(inert ? { inert } : {}),
        ...(free_address ? { free_address } : {}),
        ...checks,
        ...base_only,
        ...filterOut,
        ...derived,
        ...(rendered.length ? { render_warnings: rendered } : {}),
        ...forced,
      });
    },
  );

  server.registerTool(
    'sb_set',
    {
      description:
        'Write style, config or specials keys on one node, or on many through edits. Per BREAKPOINT by default; base:true writes the fallback ' +
          'layer, right for a value that should not vary. stylePreset clears seeds hiding the look ' +
          '(preset_apply); a form placement takes none.\nExample: {"id":"txt_1","namespace":"style","keys":{"fontSize":"18px"},"breakpoint":"mobile"}',
      inputSchema: {
        id: z.string().optional().describe('node id'),
        namespace: z.enum(['style', 'config', 'specials']).optional().describe('which key set'),
        keys: z.record(z.string(), z.unknown()).optional().describe('key -> value'),
        unset: z
          .array(z.string())
          .optional()
          .describe(
            'Keys to REMOVE from the same slot — the only way to undo a write. Setting null ' +
              'is not the same: null is a stored value, so the override still counts as present.',
          ),
        breakpoint: z.enum(['desktop', 'laptop', 'tablet', 'mobile']).optional().describe('default desktop'),
        base: z.boolean().optional().describe('write the fallback layer instead'),
        state: z
          .string()
          .optional()
          .describe(
            'An interaction state — "hover", or "stuck" for how a pinned element looks once ' +
              'it is stuck (needs a sticky/fixed self-or-ancestor; a descendant styles itself ' +
              'through the host).',
          ),
        edits: z
          .array(
            z.object({
              id: z.string(),
              namespace: z.enum(['style', 'config', 'specials']),
              keys: z.record(z.string(), z.unknown()).optional(),
              breakpoint: z.enum(['desktop', 'laptop', 'tablet', 'mobile']).optional(),
              base: z.boolean().optional(),
              state: z.string().optional(),
              unset: z.array(z.string()).optional(),
            }),
          )
          .optional()
          .describe('many writes, one save'),
        pin_wider: z
          .boolean()
          .optional()
          .describe('Default ON: a narrow-only style key gets a base pin so it does not fall back up to wider widths (see pinned). false writes the narrow slot alone'),
        dry_run: z.boolean().optional().describe('default true: preview only'),
        force: z.boolean().optional().describe('Override a render-inference guard'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ id, namespace, keys, breakpoint, base, state, unset, edits, pin_wider, dry_run, force }) => {
      const d = session.current();
      const say = noticeFor(ctx, dry_run);
      // One shape inside: a single edit is a batch of one.
      const batch: SetEdit[] = (edits ?? []).map((e) => {
        if (!e.keys && !e.unset?.length) throw new Error(`sbuilder: sb_set edit for ${e.id} needs keys or unset`);
        return { ...e, keys: e.keys ?? {}, breakpoint: e.breakpoint as Breakpoint | undefined };
      });
      if (!edits) {
        // `keys` is optional when `unset` carries the work: a pure removal is a
        // legitimate edit, and demanding an empty object alongside it would make
        // the repair `sb_review` names read like a workaround.
        if (!id || !namespace || (!keys && !unset?.length)) {
          throw new Error('sbuilder: sb_set needs id + namespace + keys (or unset), or edits[]');
        }
        batch.push({ id, namespace, keys: keys ?? {}, breakpoint: breakpoint as Breakpoint | undefined, base, state, unset });
      }
      // APPLYING A LOOK — the editor's applyPreset strips (domains/site/theme.ts
      // presetApplyPlan, ported from editor/src/theme/preset.ts), so an
      // MCP-set preset paints instead of being shadowed by fallback/seed values
      // the node already carries. Gated on the STORED theme holding the id (O35).
      // LEAVING one (stylePreset '' or unset) is the editor's clearPreset: the seeds go back.
      const presetApply: Array<{ id: string; preset: string; cleared: number; restored?: number; notes: string[] }> = [];
      const lookOf = (e: SetEdit) =>
        typeof e.keys.stylePreset === 'string'
          ? e.keys.stylePreset
          : e.keys.stylePreset === null || e.unset?.includes('stylePreset')
            ? '' // null is stored as null and reads as wearing nothing: a clear, like '' and unset
            : null;
      const looks = batch.filter((e) => e.namespace === 'specials' && lookOf(e) !== null);
      if (looks.length) {
        const st = await siteTheme(ctx, session.site());
        // A site with NO theme row is served the starter theme, and the editor counts it
        // as persisted — so it holds the starter's presets. Only a FAILED read holds nothing.
        const held = st.failed ? null : st.emptyRow ? { ...st.theme, presets: [] } : st.theme;
        // A strip never overwrites what this same call writes (an author value wins).
        const planned = [...batch];
        // EXACT slot only (builder.ts setKeys): base:true → the base lane; otherwise
        // responsive.<breakpoint ?? 'desktop'>. A strip's 'desktop' is BASE, so an edit with no
        // breakpoint (responsive.desktop) never suppresses it.
        const slotOfEdit = (e: SetEdit) => `${e.base ? 'base' : `responsive.${e.breakpoint ?? 'desktop'}`}${e.state ? `:${e.state}` : ''}`;
        const slotOfStrip = (w: { bp: string; state?: string }) => `${w.bp === 'desktop' ? 'base' : `responsive.${w.bp}`}${w.state ? `:${w.state}` : ''}`;
        const claimed = (w: { id: string; namespace: string; bp: string; key: string; state?: string }) =>
          planned.some(
            (e) =>
              e.id === w.id &&
              (w.key === 'stateHover'
                ? 'stateHover' in e.keys || !!e.unset?.includes('stateHover')
                : e.namespace === w.namespace &&
                  slotOfEdit(e) === slotOfStrip(w) &&
                  (w.key in e.keys || !!e.unset?.includes(w.key))),
          );
        const get = (nid: string) => d.doc.nodes[nid] as unknown as PresetNode | undefined;
        for (const e of looks) {
          const n = get(e.id);
          if (!n) continue;
          const plan = presetApplyPlan(n, lookOf(e)!, held, get);
          if (plan.refused) throw new Error(`sbuilder: refused, nothing was written — ${plan.refused}.`);
          const kept = plan.writes.filter((w) => claimed(w));
          plan.writes = plan.writes.filter((w) => !claimed(w));
          for (const w of kept) plan.notes.push(`kept ${w.id} ${w.namespace}.${w.key} on ${slotOfStrip(w)} because this call writes it`);
          for (const w of plan.writes) {
            batch.push({
              id: w.id,
              namespace: w.namespace,
              keys: w.value !== undefined ? { [w.key]: w.value } : {},
              ...(w.value === undefined ? { unset: [w.key] } : {}),
              ...(w.bp === 'desktop' ? { base: true } : { breakpoint: w.bp }),
              ...(w.state ? { state: w.state } : {}),
            });
          }
          if (plan.writes.length || plan.notes.length) {
            const restored = plan.writes.filter((w) => w.rule === 'seed_restore').length;
            presetApply.push({
              id: e.id,
              preset: lookOf(e)!,
              cleared: plan.writes.length - restored,
              ...(restored ? { restored } : {}),
              notes: plan.notes,
            });
          }
        }
      }
      // A code-component's pin is re-checked against what the site pushed —
      // a new version may not take the props the node carries — and its
      // platform-rendered html/clientUrl are dropped (sb_add does the same).
      // Every edit of the batch is folded per node first, so the pin is judged on
      // the state the save stores, not on an intermediate one.
      const ccDropped = new Set<string>();
      const ccNext = new Map<string, Record<string, unknown>>();
      const ccCheck = new Set<string>();
      for (const e of batch) {
        const n = d.doc.nodes[e.id];
        if (e.namespace !== 'specials' || n?.data.type !== CODE_COMPONENT) continue;
        for (const k of stripDerived(e.keys)) ccDropped.add(k);
        const next = ccNext.get(e.id) ?? { ...(n.specials ?? {}) };
        Object.assign(next, e.keys);
        for (const k of e.unset ?? []) delete next[k];
        ccNext.set(e.id, next);
        if (touchesPin(e.keys, e.unset)) ccCheck.add(e.id);
      }
      const checkPin = pinChecker(ctx, session.site());
      for (const id of ccCheck) await checkPin(ccNext.get(id)!, id);
      const derived = ccDropped.size ? { derived: derivedNote([...ccDropped]) } : {};
      const guard: GuardOpts = { force, forced: [] };
      const { patches, touched } = setMany(d, batch, guard);
      const forced = guard.forced!.length ? { forced: guard.forced } : {};
      // A NARROW-ONLY STYLE KEY FALLS BACK UP to every wider breakpoint that
      // leaves it unset (trap 4) — a mobile maxWidth capped a desktop search box.
      // Judged per node on its patches as they LANDED, so a routed hover counts
      // where it went; `pin_wider` adds the base writes that stop it to this save.
      // A preset is a class rule the pin (an ID rule) would override, so the pin
      // asks the node's preset first — fetched only when a pin is asked for.
      const pinTheme = pin_wider !== false ? (await siteTheme(ctx, session.site())).theme : null;
      const presetOf = (nid: string) => {
        const pid = pinTheme ? presetIdOf(d.doc.nodes[nid] as never) : null;
        if (!pid) return null;
        return findPreset({ ...pinTheme!, presets: pinTheme!.presets ?? [] }, pid) ?? findPreset(STARTER_THEME, pid);
      };
      const fall = [...new Set(batch.filter((e) => e.namespace === 'style').map((e) => e.id))]
        .filter((nid) => d.doc.nodes[nid])
        .map((nid) =>
          fallUp(
            d.doc.nodes[nid],
            patches.filter((p) => p.path[0] === 'nodes' && p.path[1] === nid),
            nid,
            d.doc.nodes[nid].data.type,
            pin_wider !== false,
            presetOf(nid),
          ),
        );
      for (const f of fall) patches.push(...f.pins);
      const pinnedList = fall.flatMap((f) => f.pinned);
      const pinned = pinnedList.length ? { pinned: pinnedList } : {};
      // A FILTER RE-SOURCED KEEPS THE OLD SOURCE'S ROWS unless they are
      // re-derived — a brand filter listing categories. Same post-step as sb_add.
      const resourced = batch
        .filter((e) => e.namespace === 'specials' && !('filterValues' in e.keys) && RESOURCE_KEYS.some((k) => k in e.keys))
        .map((e) => ({ id: e.id, specials: { ...(d.doc.nodes[e.id]?.specials ?? {}), ...e.keys } as Record<string, unknown> }))
        .filter((t) => wantsRows(d.doc.nodes[t.id]?.data.type ?? '', t.specials, true, d.doc.nodes as never))
        .map((t) => ({ ...t, specials: { ...t.specials, filterSource: sourceOf(d.doc.nodes[t.id]?.data.type ?? '', t.specials) } }));
      // Its patches join the batch only on the real write: a dry run's `patches`
      // never echoes what a GET read (rule 8) — `filters` says the row counts.
      const refiltered = resourced.length ? await filterPatches(ctx, session.site(), resourced) : null;
      const filterOut = refiltered?.report.length ? { filters: refiltered.report } : {};
      // WHERE A HOVER ACTUALLY WENT. Routing it silently would leave a caller
      // who reads the node back looking for keys in a slot they never wrote to.
      //
      // ONCE PER PROCESS PER ELEMENT TYPE, not once per node. A batch repairing
      // every button on a page carried ten copies of the same 300-character
      // paragraph — measured, on this repo's own storefront — which is the shape
      // `ctx.notices` exists to prevent. The type is the whole content of the
      // note, so a second copy tells the caller nothing they were not just told,
      // and the ids it applies to are already in `set`.
      const hoverTypes = new Set<string>();
      for (const e of batch) {
        if (e.state !== HOVER_STATE || e.namespace !== 'style') continue;
        const type = d.doc.nodes[e.id]?.data.type ?? '';
        if (hoverRoutingNote(type)) hoverTypes.add(type);
      }
      // WHICH BOX a parent-hover rule hung off. Per NODE rather than once per
      // process: the answer is about this node's ancestry, so a second node's is
      // genuinely different information.
      const hostNotes: Record<string, string> = {};
      for (const e of batch) {
        if (e.state !== PARENT_HOVER_STATE) continue;
        const n = hoverHostNote(d.doc, e.id);
        if (n) hostNotes[e.id] = n;
      }
      const hoverNote = [...hoverTypes]
        .map((t) => say(`hover-home:${t}`, hoverRoutingNote(t) as string))
        .filter((n): n is string => !!n)
        .join(' ');
      // CONFIG THAT WENT TO BASE BECAUSE PUBLISH READS IT NOWHERE ELSE. Keyed on
      // the KEY, not the node and not the element type: "iconSize is base-only"
      // is the whole answer, true of every icon on the page, so a batch fixing
      // ten of them must not carry ten copies of it. Same reason the hover note
      // keys on the type.
      const movedToBase = new Set<string>();
      for (const e of batch) {
        for (const k of baseOnlyKeys(d, e.id, e.keys, e)) movedToBase.add(k);
      }
      // Spent per key, said ONCE: three keys used to carry the paragraph three times.
      const freshBase = [...movedToBase].filter((k) => say(`base-only:${k}`, k));
      const baseNote = freshBase.length ? baseOnlyNote(freshBase, batch[0].breakpoint ?? 'desktop') : '';
      // A LITERAL OVER A PRESET DETACHES THE NODE FROM THE THEME, permanently.
      // The node's own slot outranks its preset, so this is how one button
      // differs from the rest — an ordinary, correct thing to do. What is not
      // ordinary is doing it without knowing: the next palette change moves
      // every other node and not this one, and nothing anywhere says why.
      // Once per PRESET per process, because the answer is about the preset.
      const detachNotes: string[] = [];
      // GATED BEFORE THE FETCH, for the reason `stuck()` below is gated before
      // the clone: sb_set is the hottest write in this server, and `siteTheme`
      // is an HTTP round trip on its first call. Only a plain STYLE write on a
      // node that actually wears a preset can change this answer, and
      // `presetIdOf` decides that from the document alone — no theme needed. A
      // page of flex-blocks, or any config-only write, now pays nothing.
      const wearers = batch.filter((e) => {
        if (e.namespace !== 'style' || e.state) return false;
        const n = d.doc.nodes[e.id];
        return !!n && presetIdOf(n as never) !== null;
      });
      if (wearers.length) {
        const { theme, from } = await siteTheme(ctx, session.site());
        const seen = new Set<string>();
        for (const e of wearers) {
          const layer = presetLayer(theme, from, d.doc.nodes[e.id] as never);
          if (!layer || seen.has(layer.id)) continue;
          const note = detachNote(layer, Object.keys(e.keys ?? {}), e.keys);
          if (!note) continue;
          seen.add(layer.id);
          const once = say(`preset-detach:${layer.id}`, note);
          if (once) detachNotes.push(once);
        }
      }
      const presetNote = detachNotes.join(' ');
      // WHAT EACH WRITE MEANS ON ITS ELEMENT — a key it does not read, a value
      // outside its vocabulary (`EffectiveCollectionType` and its siblings are
      // NORMALISERS: "bestseller" renders the whole catalogue), a dead key, a
      // pair legal apart and meaningless together, an animation that will not
      // run. All of it lives in `writecheck.ts` so sb_add asks the same thing.
      // The precondition question is asked of the node AS IT WILL BE.
      const checked = batch.flatMap((e) => {
        const n = d.doc.nodes[e.id];
        const type = n?.data.type ?? '';
        if (!type) return [];
        return writeCheck(type, e.namespace, e.keys, {
          id: e.id,
          doc: d.doc,
          ...(e.namespace === 'specials' ? { specials: { ...(n?.specials ?? {}), ...e.keys } } : {}),
        });
      });
      const tail = fall.flatMap((f) => f.notes);
      // config.hidden at base/desktop hides ≥1440px only — judged on the node
      // AS IT WILL BE — and so are its ancestors, since one edits[] can hide the
      // parent at the narrow bands — so a batch that hides every band says nothing.
      const hidden = batch.flatMap((e) => {
        const bp = e.breakpoint ?? 'desktop';
        if (e.namespace !== 'config' || e.state || e.keys.hidden !== true || (!e.base && bp !== 'desktop') || !d.doc.nodes[e.id]) return [];
        const chain = [e.id, ...ancestors(d.doc, e.id)];
        const probe = { nodes: Object.fromEntries(chain.map((a) => [a, JSON.parse(JSON.stringify(d.doc.nodes[a]))])) };
        applyPatches(probe, patches.filter((p) => p.path[0] === 'nodes' && chain.includes(String(p.path[1]))));
        return hiddenBand(probe.nodes[e.id], e.id, chain.slice(1).map((a) => probe.nodes[a] as HiddenSlots));
      });
      const found = sayChecks([...checked, ...tail, ...hidden, ...session.formChecks(patches)], say);
      const checks = found.length ? { checks: found } : {};
      // A FIELD-SKIN KNOB ON THE WRONG NODE renders nowhere. The FORM dresses
      // every field it holds with the input vocabulary; a payment card, choice
      // group, timeslot or file field carries its own, and a knob written on a
      // node whose css.go does not name that group is stored and read by
      // nothing. Once per node TYPE, because the answer is about the type.
      const skinNotes: string[] = [];
      const skinSeen = new Set<string>();
      for (const e of batch) {
        if (e.namespace !== 'config') continue;
        const type = d.doc.nodes[e.id]?.data.type ?? '';
        if (!type || skinSeen.has(type)) continue;
        const n = skinLevelNote(type, Object.keys(e.keys));
        if (!n) continue;
        skinSeen.add(type);
        const once = say(`field-skin:${type}`, n);
        if (once) skinNotes.push(once);
      }
      const skinNote = skinNotes.join(' ');
      // THE STICKY WARNING IS COMPUTED AGAINST THE DOCUMENT AS IT WILL BE, so
      // the dry run and the real run say the same thing. A caller who is told
      // only after committing has already shipped a header that does not move.
      const stuck = (): Record<string, string> => {
        // Gated on the batch actually being able to change the answer, because
        // a page document is hundreds of KB and sb_set is the hottest write
        // there is: a clone on every call would tax every edit for a warning
        // that fires on almost none. `position` and `overflow*` are the only
        // two keys in the question.
        const relevant = batch.some(
          (e) =>
            e.namespace === 'style' &&
            ('position' in e.keys || 'overflowX' in e.keys || 'overflowY' in e.keys),
        );
        const out: Record<string, string> = {};
        if (!relevant) return out;
        const probe = JSON.parse(JSON.stringify(d.doc)) as typeof d.doc;
        applyPatches(probe as unknown as object, patches);
        for (const e of batch) {
          const w = stickyWarning(probe, e.id, e.base ? undefined : (e.breakpoint ?? 'desktop'));
          if (w) out[e.id] = w;
        }
        return out;
      };
      if (dry_run !== false) {
        const note = ctx.notices.once('responsive', RESPONSIVE_NOTICE);
        const sw = stuck();
        const refuse = session.wouldRefuse(patches);
        return text({
          dry_run: true,
          patches,
          ...(refuse ? { would_refuse: refuse } : {}),
          ...(Object.keys(sw).length ? { warnings: sw } : {}),
          ...(hoverNote ? { hover: hoverNote } : {}),
          ...(baseNote ? { base_only: baseNote } : {}),
          ...(presetNote ? { preset: presetNote } : {}),
        ...(presetApply.length ? { preset_apply: presetApply } : {}),
          ...checks,
          ...pinned,
          ...(skinNote ? { field_skin: skinNote } : {}),
          ...filterOut,
          ...(Object.keys(hostNotes).length ? { hover_host: hostNotes } : {}),
          ...(note ? { note } : {}),
          ...derived,
          ...forced,
        });
      }
      const warnings: Record<string, string> = stuck();
      if (refiltered) patches.push(...refiltered.patches);
      await session.applyAndSave(patches);
      const rendered = session.renderWarnings();
      const ccOut = { ...derived, ...(rendered.length ? { render_warnings: rendered } : {}) };
      // ONCE PER SHARED MASTER PER PROCESS, not once per node: the fact is about
      // the header or the drawer, and a batch touching one button twice used to
      // carry the same paragraph twice.
      const sharedNote = sharedWriteNotes(d.doc, touched.map((t) => t.id))
        .map((s) => ctx.notices.once(s.once, s.note))
        .filter((n): n is string => !!n)
        .join(' ');
      const shared = sharedNote ? { shared: sharedNote } : {};
      if (!edits) {
        const warn = warnings[batch[0].id];
        return text({
          set: touched[0].keys,
          ...(touched[0].unset ? { unset: touched[0].unset } : {}),
          ...(touched[0].absent ? { absent: touched[0].absent } : {}),
          rev: d.rev,
          ...(warn ? { warning: warn } : {}),
          ...shared,
          ...(hoverNote ? { hover: hoverNote } : {}),
          ...(baseNote ? { base_only: baseNote } : {}),
          ...(presetNote ? { preset: presetNote } : {}),
        ...(presetApply.length ? { preset_apply: presetApply } : {}),
          ...checks,
          ...pinned,
          ...(skinNote ? { field_skin: skinNote } : {}),
          ...filterOut,
          ...(hostNotes[batch[0].id] ? { hover_host: hostNotes[batch[0].id] } : {}),
          ...ccOut,
          ...forced,
        });
      }
      return text({
        set: touched,
        rev: d.rev,
        ...(Object.keys(warnings).length ? { warnings } : {}),
        ...shared,
        ...(hoverNote ? { hover: hoverNote } : {}),
        ...(baseNote ? { base_only: baseNote } : {}),
        ...(presetNote ? { preset: presetNote } : {}),
        ...(presetApply.length ? { preset_apply: presetApply } : {}),
        ...checks,
        ...pinned,
        ...(skinNote ? { field_skin: skinNote } : {}),
        ...filterOut,
        ...(Object.keys(hostNotes).length ? { hover_host: hostNotes } : {}),
        ...ccOut,
        ...forced,
      });
    },
  );

  server.registerTool(
    'sb_move',
    {
      description:
        'Move a node to another parent at an index.\nExample: {"id":"card_2","parent_id":"grid_1","index":0}',
      inputSchema: {
      id: z.string().describe('node to move'),
      parent_id: z.string().describe('new parent'),
      index: z.number().int().min(0).describe('position among its children'),
      dry_run: z.boolean().optional().describe('default true: preview only'),
      force: z.boolean().optional().describe('Override a render-inference guard'),
    },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ id, parent_id, index, dry_run, force }) => {
      const d = session.current();
      const guard: GuardOpts = { force, forced: [] };
      const patches = moveNode(d, id, parent_id, index, guard);
      const forced = guard.forced!.length ? { forced: guard.forced } : {};
      if (dry_run !== false) {
        const refuse = session.wouldRefuse(patches);
        return text({ dry_run: true, patches, ...(refuse ? { would_refuse: refuse } : {}), ...forced });
      }
      await session.applyAndSave(patches);
      return text({ moved: id, rev: d.rev, ...forced });
    },
  );

  server.registerTool(
    'sb_remove',
    {
      description:
        'Remove a node and its whole subtree.\nExample: {"id":"sec_1"}',
      inputSchema: {
        id: z.string().describe('node id'),
        dry_run: z.boolean().optional().describe('default true: preview only'),
        force: z.boolean().optional().describe('Override a render-inference guard'),
      },
      annotations: { readOnlyHint: false, destructiveHint: true },
    },
    async ({ id, dry_run, force }) => {
      const d = session.current();
      const guard: GuardOpts = { force, forced: [] };
      const patches = removeNode(d, id, guard);
      const forced = guard.forced!.length ? { forced: guard.forced } : {};
      // NODES, NOT PATCHES — this reported `patches.length` and the field is
      // called `removing` on a tool whose description is "Remove a node and its
      // whole subtree", so every caller reads it as a node count.
      //
      // It is off by one in the ORDINARY case and exact in the rare one, which
      // is the worst arrangement available: `removeNode` emits one `unset` per
      // doomed node PLUS one `remove` that takes the id out of its parent's
      // child list — and that second patch exists only when the parent is still
      // in the document. A childless section under ROOT therefore reported 2,
      // and a four-node subtree whose parent had already been deleted reported
      // 4 and was right. Both numbers were believed here: the 2 was read as
      // evidence of a hidden node attached by `parent` alone, and a page-source
      // dump then proved no such node exists.
      //
      // The doomed set is exactly the `unset` patches that name a node
      // directly; the parent-list patch is an `insert`/`remove` four segments
      // deep, so length is what separates them without re-deriving the walk.
      const nodes = patches.filter((p) => p.op === 'unset' && p.path.length === 2).length;
      if (dry_run !== false) {
        const refuse = session.wouldRefuse(patches);
        return text({ dry_run: true, removing: nodes, patches: patches.length, ...(refuse ? { would_refuse: refuse } : {}), ...forced });
      }
      await session.applyAndSave(patches);
      return text({ removed: id, rev: d.rev, ...forced });
    },
  );

  server.registerTool(
    'sb_review',
    {
      description:
        'What a VISITOR would meet on the open page (blank band, placeholder, dead binding) AND ' +
          "what stands between this store and a paid order (checkout page, gateway, delivery, a " +
          'cart link). Also asks the platform review and merges it (each finding tagged source). Run it before calling a page done.\nExample: {}',
      inputSchema: { page_id: z.string().optional().describe('must be the open page') },
      annotations: { readOnlyHint: true },
    },
    async ({ page_id }) => {
      const doc = session.current();
      // A REVIEW OF THE WRONG PAGE READS AS A CLEAN ONE. Measured on TTG: sb_page_open
      // batched with sb_review reached the server SECOND (the client's own dispatch,
      // past serial.ts), and the account page's review was the search page's.
      const open = session.page()?.pageId;
      if (page_id && page_id !== open) {
        throw new Error(`sbuilder: the open page is ${open}, not ${page_id} — call sb_page_open first, then review.`);
      }
      // THE STORE'S OWN READINESS, which no API exposes and no page document
      // can show. A page can review perfectly clean and still sit on a store
      // with no checkout page, no gateway and no way back to the cart.
      let store: Record<string, unknown> = {};
      let formTypes: Record<string, string> | undefined;
      let formRedirects: Set<string> | undefined;
      // The page's TYPE says which record it supplies — `no_data_context` stays
      // silent without it rather than guessing.
      let pageType: string | undefined;
      let siteLocale: string | null | undefined;
      try {
        const { siteId, pageId } = session.location();
        const input = await gatherReadiness(ctx, siteId, Object.values(doc.doc.nodes) as never, pageId);
        // The page names a form only by id; this list says what KIND it is.
        formTypes = Object.fromEntries(
          (input.forms ?? []).flatMap((f) => (f.id && f.type ? [[f.id, f.type]] : [])),
        );
        formRedirects = new Set(
          (input.forms ?? []).flatMap((f) => {
            const a = f.settings?.afterSubmit;
            return f.id && a?.action === 'redirect' && (a.url || a.pageId) ? [f.id] : [];
          }),
        );
        pageType = input.pages?.find((p) => p.id === pageId)?.type;
        siteLocale = input.siteLocale;
        const gaps = readinessGaps(input);
        const lang = siteLanguage(input.siteLocale, input.pageNodes);
        const said = lang ? ctx.notices.once(`site-language:${siteId}`, lang) : undefined;
        if (said) store.site_language = said;
        if (gaps.length > 0) {
          const notice = ctx.notices.once('readiness', READINESS_NOTICE);
          store = { ...store, store_gaps: gaps, ...(notice ? { store_notice: notice } : {}) };
        }
      } catch {
        // Readiness is additional information, never the reason a review fails.
      }
      // The site's font per text style, for `default_font` — a SITE theme only, and
      // only a style that NAMES a family. Since web_builder 81d036721 the starter's
      // styles name none (they inherit the page/site font), and an inherited family
      // is not known here, so such a slug is left out and the rule stays silent.
      const fonts: Record<string, string> = {};
      let siteOwn: StarterTheme | undefined;
      try {
        const { theme, from } = await siteTheme(ctx, session.site());
        // Preset grounds for the contrast rules — the SITE's own theme only: a
        // starter answer for a site whose theme could not be read is a guess.
        if (from === 'site') siteOwn = theme;
        for (const t of from === 'site' ? theme.textStyles : []) {
          const f = t.base?.fontFamily;
          if (typeof f === 'string' && f && !f.includes('var(')) fonts[t.slug] = f;
        }
      } catch {
        // A theme that cannot be read is a finding nobody gets, never a failed review.
      }
      const field = mergeServerReview(
        ctx,
        reviewField(ctx, doc, formTypes, pageType, session.formType(), formRedirects, siteLocale, fonts, siteOwn),
        await askServerReview(ctx, session.site(), doc),
      );
      // The one thing the page cannot say: how many looks its look list has to show.
      if (hasLookList(doc.doc.nodes)) {
        try {
          const site = session.site();
          const { looks } = (await request({
            base: ctx.base,
            method: 'GET',
            path: `/api/sites/${encodeURIComponent(site)}/looks`,
            token: siteToken(ctx),
            fetchImpl: ctx.fetchImpl,
          })) as { looks?: Array<{ status?: string }> };
          const said = looks && lookSupply(doc.doc.nodes, looks.filter((l) => l.status === 'published').length);
          if (said) store.looks = said;
        } catch {
          // An older platform has no looks: nothing to say, never a failed review.
        }
      }
      // An app block is named by its root; what it holds goes with it.
      let muted = Object.values(doc.doc.nodes)
        .filter((n) => ownDomainOnly(n.data.type, n.specials) && (appBlockRoot(doc.doc, n.id) ?? n.id) === n.id)
        .map((n) => ({ id: n.id, type: n.data.type }));
      const here = session.page();
      if (muted.length && !(here && (await freeAddressOnly(ctx, here.siteId, here.pageId)))) muted = [];
      // Clean = no finding a visitor meets; `advice` (maintenance) rides beside the verdict.
      const clean = !field.findings && !muted.length;
      return text({
        page: open,
        ...(clean ? { findings: [], verdict: 'Nothing a visitor would notice on this page.' } : {}),
        ...(muted.length ? { free_address: { problem: "not rendered on this shop's free address", nodes: muted, fix: FREE_ADDRESS_FIX } } : {}),
        ...field,
        ...store,
      });
    },
  );

  server.registerTool(
    'sb_duplicate',
    {
      description:
        'Copy a node and everything under it, under fresh ids, right after the original. to_page_id ' +
          '(and to_site_id) pastes the copy onto another page instead: a cross-site copy has its images copied into the target library and references ' +
          'that cannot travel blanked and listed; the open page becomes the target.\nExample: {"id":"card_1"}',
      inputSchema: {
        id: z.string().describe('node to copy'),
        to_page_id: z.string().optional().describe('paste onto this page instead'),
        to_site_id: z.string().optional().describe('with to_page_id; default this site'),
        parent_id: z.string().optional().describe('with to_page_id: where on that page; default ROOT, before a footer'),
        index: z.number().int().min(0).optional().describe('with to_page_id: position'),
        dry_run: z.boolean().optional().describe('default true: preview only'),
        force: z.boolean().optional().describe('Override a render-inference guard'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ id, to_page_id, to_site_id, parent_id, index, dry_run, force }) => {
      const d = session.current();
      const guard: GuardOpts = { force, forced: [] };
      const forcedOf = () => (guard.forced!.length ? { forced: [...new Set(guard.forced)] } : {});
      // EVERY copy's id, not just the root's: editing the copied row's answer
      // used to take a whole sb_outline to find (TTG gap #53) — onto another
      // page too (#77). CAPPED: the map grows with the subtree, and a 200-node
      // section would pour 200 pairs into the reader. Past the cap, the copy's
      // top level only.
      const copiesOf = (map: Record<string, string>, from: PageDoc, root: string): Record<string, unknown> => {
        const entry = (k: string) => [k, [map[k], from.doc.nodes[k]?.data.type ?? '']];
        const all = Object.keys(map);
        if (all.length <= DUPLICATE_COPIES_CAP) return { copies: Object.fromEntries(all.map(entry)) };
        const top = [root, ...childrenOf(from.doc, root)].filter((k) => k in map).slice(0, DUPLICATE_COPIES_CAP);
        const how = ctx.notices.once(
          'duplicate-truncated',
          'copies holds the copy and its direct children only (copied counts every node); a deeper sb_outline reads the rest.',
        );
        return { copied: all.length, copies: Object.fromEntries(top.map(entry)), copies_truncated: true, ...(how ? { copies_note: how } : {}) };
      };
      if (!to_page_id) {
        if (to_site_id || parent_id || index !== undefined) {
          throw new Error('sbuilder: to_site_id, parent_id and index go with to_page_id — the page the copy lands on.');
        }
        const { patches, ids, map } = duplicateNode(d, id, guard);
        if (dry_run !== false) {
          const refuse = session.wouldRefuse(patches);
          return text({ dry_run: true, would_copy: ids.length, ...(refuse ? { would_refuse: refuse } : {}), ...forcedOf() });
        }
        await session.applyAndSave(patches);
        return text({ duplicated: id, into: ids[0], ...copiesOf(map, d, id), rev: d.rev, ...forcedOf() });
      }

      // ONTO ANOTHER PAGE — the editor's paste (`useCanvasClipboard.ts`).
      const from = session.location();
      const toSite = to_site_id ?? from.siteId;
      const crossSite = toSite !== from.siteId;
      if (!crossSite && to_page_id === from.pageId) {
        throw new Error('sbuilder: that is the open page — omit to_page_id to duplicate in place.');
      }
      if (crossSite && ctx.apiKey && !ctx.session.loggedIn()) {
        // A key belongs to exactly ONE site, and every /api/sites route prefers it.
        throw new Error(
          'sbuilder: a cross-site paste needs the account login — an API key (SB_TOKEN) opens one site only. ' +
            'Call sb_login (as a member of both sites), then paste again.',
        );
      }
      // A FROZEN copy of the source: opening the target replaces the session's document.
      let src = PageDoc.from(structuredClone(d.doc));
      const nodes = subtreeIds(src.doc, id).length;
      const place = (target: PageDoc) => {
        const parent = parent_id ?? target.doc.root_node_id;
        const at = index ?? (parent === target.doc.root_node_id ? middleEnd(target.doc) : Number.MAX_SAFE_INTEGER);
        return copyNodeInto(src, id, target, parent, at, guard);
      };
      // EVERY REFUSAL BEFORE ANYTHING MOVES — the editor's own order
      // (useCanvasClipboard.ts `canAddNodeTree` before `reconcileClipboard`). The
      // reconcile copies images into the target library as it answers, and opening
      // the target replaces the session's page: a paste refused after either leaves
      // orphaned assets or a caller on the wrong page. Checked on the ORIGINAL
      // document, so the app-block and overlay checks see real ancestors.
      const preview = PageDoc.from((await loadSource(ctx, toSite, to_page_id)).document);
      const planned = place(preview);
      const refuse = saveRefusal(preview, planned.patches).refusal;
      if (dry_run !== false) {
        return text({
          dry_run: true,
          would_copy: nodes,
          onto: { site_id: toSite, page_id: to_page_id },
          ...(crossSite ? { cross_site: 'images are copied into the target library; product, menu and page references that cannot travel are blanked and listed' } : {}),
          ...(refuse ? { would_refuse: refuse } : {}),
          ...forcedOf(),
        });
      }
      if (refuse) throw new Error(`sbuilder: ${refuse}`);
      let reconciled: { copiedAssets?: number; droppedRefs?: unknown[] } | undefined;
      if (crossSite) {
        const tree = { rootId: id, nodes: Object.fromEntries(subtreeIds(src.doc, id).map((n) => [n, src.doc.nodes[n]])) };
        const got = (await request({
          base: ctx.base,
          method: 'POST',
          path: `/api/sites/${encodeURIComponent(toSite)}/clipboard/reconcile`,
          // THE ACCOUNT SESSION, never the key, even on the key's own site: the reconcile
          // reads the SOURCE site's assets, which only a person's membership vouches for.
          // The platform refuses a delegated (API-key) caller here (web_builder
          // sitecopy/rest, 2026-11-25); a key on the target used to pass because it
          // borrowed its creator's standing on every other site.
          token: ctx.session.loggedIn() ? ctx.session.token() : siteToken(ctx),
          body: { sourceSiteId: from.siteId, tree },
          fetchImpl: ctx.fetchImpl,
        })) as { reconcile?: { tree?: { rootId?: string; nodes?: Record<string, unknown> }; copiedAssets?: number; droppedRefs?: unknown[] } };
        const r = got.reconcile;
        if (!r?.tree?.nodes || !r.tree.rootId || !(r.tree.rootId in r.tree.nodes)) {
          throw new Error('sbuilder: the platform answered the reconcile with no tree — nothing was pasted.');
        }
        src = heldTree(r.tree.rootId, r.tree.nodes);
        if (r.tree.rootId !== id) id = r.tree.rootId;
        reconciled = { copiedAssets: r.copiedAssets ?? 0, droppedRefs: r.droppedRefs ?? [] };
      }
      await session.open(toSite, to_page_id);
      const { patches, ids, map } = place(session.current());
      await session.applyAndSave(patches);
      return text({
        copied: nodes,
        into: ids[0],
        ...copiesOf(map, src, id),
        onto: { site_id: toSite, page_id: to_page_id },
        open_page: `${to_page_id} — the session now edits the page the copy landed on`,
        ...(reconciled ?? {}),
        ...forcedOf(),
      });
    },
  );

  server.registerTool(
    'sb_templates',
    {
      description:
        "The store's saved section templates and the built-in layouts; sb_template_use drops one into a page.\nExample: {}",
      inputSchema: {
        site_id: z.string().optional().describe('default: current site'),
        kind: z.enum(['section', 'block']).optional().describe('block = saved components; default both'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ site_id: given, kind }) => {
      const list = async (k?: string) =>
        projectList(
          await request({
            base: ctx.base,
            method: 'GET',
            path: `/api/sites/${encodeURIComponent(siteFor(ctx, given))}/section-templates${k ? `?kind=${k}` : ''}`,
            token: siteToken(ctx),
            fetchImpl: ctx.fetchImpl,
          }),
          'sectionTemplates',
          TEMPLATE_FIELDS,
        ) as Record<string, unknown>;
      const listed = await list(kind);
      // THE SITE'S OWN FIRST, ALWAYS. A template a merchant designed is this
      // site's answer; these are defaults for a page that has none. Measured on
      // a live site, the platform's library held TWO — which is why an agent
      // asked for "a hero" was inventing one from flex-blocks every time.
      if (kind === 'block') return text(listed);
      // The list with no ?kind answers SECTIONS only (web_builder sectiontemplates rest), so
      // saved components are asked for separately — or they are invisible here.
      const blocks = kind ? null : ((await list('block')).sectionTemplates as unknown[] | undefined);
      return text({
        ...listed,
        ...(blocks?.length ? { components: blocks, components_use: 'sb_template_use kind:"block" + parent_id' } : {}),
        built_in: LAYOUT_PATTERNS.map((p) => ({ id: p.id, name: p.name, use: p.use })),
      });
    },
  );

  server.registerTool(
    'sb_template_use',
    {
      description:
        'Add a section template to a page, above the footer — a sb_templates row (another site\'s is copied in first) or ' +
          'one of the BUILT-IN layouts sb_templates lists, which are composed against this ' +
          "page's own tokens rather than copied.\nExample: {\"template_id\":\"sb_hero_split\",\"page_id\":\"pg_1\"}",
      inputSchema: {
      site_id: z.string().optional().describe('default: current site'),
      template_id: z.string().describe('a sb_templates id or built-in'),
      page_id: z.string().describe('page it lands on'),
      kind: z
        .enum(['section', 'block'])
        .optional()
        .describe('block = saved component, needs parent_id'),
      parent_id: z.string().optional().describe('block: the container'),
      dry_run: z.boolean().optional().describe('default true: preview only'),
    },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ site_id: given, template_id, page_id, kind, parent_id, dry_run }) => {
      const site_id = siteFor(ctx, given);

      // A BUILT-IN IS NOT A SERVER COPY. A server row is a stored tree
      // (copied in by instantiate when another site owns it), which is why the
      // section arrives exactly as designed; a built-in has no row on the server, so it is composed HERE
      // — against the target page's own tokens, which is the whole point of it
      // being a pattern rather than a snapshot.
      const pattern = PATTERN_BY_ID.get(template_id);
      if (pattern) {
        // A DRY RUN READS THE TARGET WITHOUT OPENING IT. `session.open` swaps
        // the session's page, so a preview onto another page used to leave
        // every later sb_set/sb_add aimed at a page the caller never opened.
        const doc =
          dry_run !== false
            ? PageDoc.from((await loadSource(ctx, site_id, page_id)).document)
            : (await session.open(site_id, page_id), session.current());
        // The site theme resolves a band's PRESET ground (TTG gap #64): a section
        // with no literal still paints, and that paint says whether its type is inverted.
        const read = tokensFromPage(doc.doc, (await siteTheme(ctx, site_id)).theme);
        // A BLANK PAGE HAS NO PATTERN TO READ, and the next authority is the
        // site's THEME rather than nothing — every element's style preset
        // resolves from it anyway. Carried as `var(--wb-color-…)`, so the band
        // goes on following the theme instead of freezing today's hex into it.
        const fromTheme = Object.keys(read).length === 0;
        const tokens = fromTheme ? THEME_TOKENS : read;
        // REAL IMAGES, from the site's own library. The instinct a pattern
        // library invites is a placeholder — a grey box or a stock photo keyed
        // off a word — and this repo already records why the second is not a
        // source (`loremflickr` answered "kids,clothing" with a cat statue). The
        // merchant's own uploads are the honest answer, and a failure to read
        // them costs the picture, never the band.
        let pool: MediaPick[] = [];
        try {
          const listed = (await request({
            base: ctx.base,
            method: 'GET',
            path: `/api/sites/${encodeURIComponent(site_id)}/media?limit=50`,
            token: siteToken(ctx),
            fetchImpl: ctx.fetchImpl,
          })) as { media?: Array<Record<string, unknown>>; assets?: Array<Record<string, unknown>> };
          const rows = listed.media ?? listed.assets ?? [];
          pool = rows
            .filter((m) => m.mediaType === 'image' && typeof m.url === 'string' && m.state !== 'deleted')
            .map((m) => ({
              url: String(m.url),
              name: typeof m.name === 'string' ? m.name : undefined,
              width: typeof m.width === 'number' ? m.width : undefined,
              height: typeof m.height === 'number' ? m.height : undefined,
            }));
        } catch {
          // A library that cannot be read leaves the picture slot saying so.
        }
        // WHAT THE PAGE IS ALREADY SHOWING comes out of the pool. Each call
        // starts its own selection, so a hero added first and a gallery added
        // second both reached for the same best landscape — and the page then
        // showed one photo twice, which reads as a mistake because it is one.
        const onPage = new Set(
          Object.values(doc.doc.nodes)
            .map((n) => (n as { specials?: Record<string, unknown> }).specials?.src)
            .filter((v): v is string => typeof v === 'string' && v.length > 0),
        );
        const spec = pattern.build(tokens, pool.filter((m) => !onPage.has(m.url)));
        if (!spec) {
          throw new Error(`sbuilder: the built-in "${template_id}" produced nothing to add.`);
        }
        const { patches, ids } = placePattern(doc, spec, middleEnd(doc.doc), pattern.tree?.(tokens));
        // THE SEED COPY IN THE SITE'S LANGUAGE (TTG gap #71) — the shelf's empty
        // states said "No products yet" on a Vietnamese store. sb_add's rule.
        await localizeMinted(ctx, site_id, patches);
        if (dry_run !== false) {
          const refuse = saveRefusal(doc, patches).refusal;
          return text({
            dry_run: true,
            ...(refuse ? { would_refuse: refuse } : {}),
            would_add: pattern.name,
            nodes: ids.length,
            into: page_id,
            tokens_from: fromTheme ? "this site's theme — the page has no look of its own yet" : 'this page',
            images_available: pool.length,
            ...(pattern.images ? { pictures_wanted: pattern.images } : {}),
            ...(pattern.needs ? { needs: pattern.needs } : {}),
            note:
              'Composed against THIS page\'s tokens, not copied — the same heading ink, button ' +
              'fill and section padding the page already uses. Pass dry_run:false to add it.',
          });
        }
        await session.applyAndSave(patches);
        // Say it at the moment it is placed: the example copy publishes as if the
        // shop wrote it, and sb_review is the only other place it surfaces.
        const examples = ids.filter((id) => {
          const sp = (doc.doc.nodes[id] as { specials?: Record<string, unknown> } | undefined)?.specials ?? {};
          return ['text', 'label', 'alt'].some((k) => typeof sp[k] === 'string' && exampleCopy().has(sp[k] as string));
        }).length;
        const deadLinks = ids.filter((id) => (doc.doc.nodes[id] as { specials?: Record<string, unknown> } | undefined)?.specials?.href === '#').length;
        return text({
          added: pattern.name,
          section: ids[0],
          // EVERY NODE'S ID AND TYPE (TTG gap #77), as sb_add answers — the
          // pattern nests unnamed flex-blocks, and editing one took sb_outline depth:6.
          ...idMap(mintedIds(doc, ids)),
          ...(deadLinks
            ? { links: `${deadLinks} button(s) link to "#" and go nowhere — point each at a real page (sb_event open_page / go_to_url).` }
            : {}),
          ...(examples
            ? {
                copy:
                  `${examples} element(s) still carry the layout's example copy — write this shop's own ` +
                  'words over them (sb_review lists each as example_copy); remove any number, promise ' +
                  'or quote you cannot vouch for.',
              }
            : {}),
          nodes: ids.length,
          into: page_id,
          rev: doc.rev,
          ...(pattern.needs ? { needs: pattern.needs } : {}),
          // A SHORT LIBRARY IS THE ORDINARY STATE OF A SITE THIS SERVER BUILT,
          // not an edge case — nothing has been uploaded yet, so every picture
          // slot in every pattern is a sentence. Saying "there are no images"
          // and stopping leaves the agent to rediscover the fix; saying how
          // many this band wanted and naming the two calls that fill them is
          // the same fact with the next step attached.
          ...(pattern.images && pool.length < pattern.images
            ? {
                pictures:
                  `This band has ${pattern.images} picture slot${pattern.images > 1 ? 's' : ''} and the ` +
                  `library offered ${pool.length}; the rest say so in words rather than showing a grey ` +
                  'box. Fill them: sb_media_upload query:"<what the band should show>" reads back real ' +
                  'photographs with their own descriptions, then pick:[…] uploads the ones you chose in ' +
                  'one call. Re-run this pattern afterwards and it takes them.',
              }
            : {}),
          ...(fromTheme
            ? {
                tokens_from:
                  "this site's theme — the page had no heading, button or section to read a look " +
                  'off, so the band carries var(--wb-color-…) and follows the theme rather than a ' +
                  'frozen colour. Style this first band and every pattern after it reads THAT.',
              }
            : {}),
        });
      }

      // A SERVER-SIDE TEMPLATE IS A TREE THIS SERVER INSERTS, as the editor does
      // (TemplateCards.vue). The site's own is placed straight from the list's
      // `document`; anyone else's (org, platform) goes through instantiate, which
      // reads NO body, touches no page, copies the template's images into this
      // site and answers `{ document, droppedRefs }`
      // (sectiontemplates/rest/rest.go). Either way the ids are minted fresh here,
      // as the editor's `cloneTree` does.
      const tplBase = `/api/sites/${encodeURIComponent(site_id)}/section-templates`;
      const listed = (await request({
        base: ctx.base,
        method: 'GET',
        path: kind === 'block' ? `${tplBase}?kind=block` : tplBase,
        token: siteToken(ctx),
        fetchImpl: ctx.fetchImpl,
      })) as { sectionTemplates?: Array<{ id?: string; name?: string; source?: string; document?: TemplateDoc }> };
      if (kind === 'block' && !parent_id) {
        throw new Error('sbuilder: a saved component (kind:"block") needs parent_id — the container it lands in.');
      }
      const row = (listed.sectionTemplates ?? []).find((t) => t.id === template_id);
      if (!row) {
        throw new Error(`sbuilder: no template "${template_id}" on this site's shelf or among the built-ins — list them with sb_templates.`);
      }
      const own = row.source === 'site';
      // The platform refuses a block's share/instantiate (400 block_not_shareable):
      // a saved component never leaves its site, so a foreign one is not offered.
      if (kind === 'block' && !own) {
        throw new Error(`sbuilder: "${template_id}" is another site's saved component — blocks are not shareable (block_not_shareable).`);
      }
      const path = `${tplBase}/${encodeURIComponent(template_id)}/instantiate`;
      const insert = (tree: TemplateDoc | undefined, target: PageDoc) => {
        if (!tree?.nodes || !tree.root_node_id || !(tree.root_node_id in tree.nodes)) return null;
        if (kind === 'block') {
          const host = target.doc.nodes[parent_id!];
          if (!host) throw new Error(`sbuilder: no node "${parent_id}" on page ${page_id} to put the component in.`);
          return copyNodeInto(heldTree(tree.root_node_id, tree.nodes), tree.root_node_id, target, parent_id!, host.data.nodes?.length ?? 0);
        }
        return copyNodeInto(heldTree(tree.root_node_id, tree.nodes), tree.root_node_id, target, target.doc.root_node_id, middleEnd(target.doc));
      };
      const doc =
        dry_run !== false
          ? PageDoc.from((await loadSource(ctx, site_id, page_id)).document)
          : (await session.open(site_id, page_id), session.current());
      // Checked on the listed document BEFORE instantiate: that call copies media,
      // and a refusal after it would leave orphaned images in the library.
      const planned = insert(row.document, doc);
      const refuse = planned ? saveRefusal(doc, planned.patches).refusal : undefined;
      if (dry_run !== false) {
        return text({
          dry_run: true,
          ...(refuse ? { would_refuse: refuse } : {}),
          would_add: row.name ?? template_id,
          ...(planned ? { nodes: planned.ids.length } : {}),
          into: page_id,
          ...(own ? {} : { would_post: path, note: "instantiate copies the template's images into this site first" }),
        });
      }
      if (refuse) throw new Error(`sbuilder: ${refuse}`);
      let placed = planned;
      let dropped: unknown[] = [];
      if (!own) {
        const out = (await request({ base: ctx.base, method: 'POST', path, token: siteToken(ctx), fetchImpl: ctx.fetchImpl })) as {
          document?: TemplateDoc;
          droppedRefs?: unknown[];
        };
        placed = insert(out.document, doc);
        dropped = out.droppedRefs ?? [];
      }
      if (!placed) throw new Error(`sbuilder: template "${template_id}" carries no usable document — nothing was added.`);
      await session.applyAndSave(placed.patches);
      return text({
        added: row.name ?? template_id,
        section: placed.ids[0],
        ...idMap(mintedIds(doc, placed.ids)),
        nodes: placed.ids.length,
        into: page_id,
        rev: doc.rev,
        ...(dropped.length ? { dropped_refs: dropped } : {}),
      });
    },
  );

  server.registerTool(
    'sb_page_list',
    {
      description:
        "Every page on the site, with its slug and whether it is live.\nExample: {}",
      inputSchema: { site_id: z.string().optional().describe('default: current site') },
      annotations: { readOnlyHint: true },
    },
    async ({ site_id: given }) => {
      const raw = (await request({
        base: ctx.base,
        method: 'GET',
        path: `/api/sites/${encodeURIComponent(siteFor(ctx, given))}/pages`,
        token: siteToken(ctx),
        fetchImpl: ctx.fetchImpl,
      })) as { pages?: InventoryPage[] };
      // WHAT A SITE USUALLY ALSO HAS, said where an agent is orienting rather
      // than after it has finished. sb_review reports the pages the storefront
      // ROUTES BY TYPE; these have no type at all — login, register, forgot,
      // contact, about, the policies are ordinary "page" rows — so nothing else
      // in this server can tell a site that has them from one that does not.
      // See ./inventory.ts: advice, matched by name, and the note says both.
      const missing = missingUsualPages(raw.pages ?? null);
      // The type table and both notes are DIRECTIVES, not data about this site —
      // ~1,500 characters that rode on every listing. Said once per process
      // (ctx.notices); `usually_also` itself is data and stays on every call.
      const firstTypes = ctx.notices.once('page_list.types', '1') !== undefined;
      const firstUsual = missing.length > 0 && ctx.notices.once('page_list.usual', '1') !== undefined;
      return text({
        ...(projectList(raw, 'pages', PAGE_FIELDS) as Record<string, unknown>),
        ...(firstTypes ? {
        // EVERY TYPE THE PLATFORM HAS, and the address each one answers at.
        //
        // Here rather than in `sb_page_create`'s argument description, because
        // that string rides in `tools/list` and the token budget caps it — the
        // table put the payload over twice while being trimmed. It is also the
        // better home: an agent reads this while ORIENTING, before it has
        // decided what to build, and a type it has never heard of is exactly
        // what it cannot ask for. `sb_page_create` used to name six of twelve
        // from a hand-typed string, so search, account, blog, complete, error
        // and maintain were unreachable to anyone who only read the tool.
        page_types: Object.fromEntries(
          PAGE_TYPES.map((t) => [
            t.type,
            t.routePattern ??
              (t.servedRole ? `served as the site's ${t.servedRole}` : 'an address you choose'),
          ]),
        ),
        // NOT A LIST OF THE PAGES A SITE NEEDS, and this line is here because
        // the table above reads like one. A type is a fixed ADDRESS the
        // storefront routes by; most of a real website has no type at all —
        // login, register, contact, about, the policies, and whatever else this
        // particular shop sells or must say — and every one of those is an
        // ordinary `page`. Twelve is the number of routed types, never the
        // number of pages.
        page_types_note:
          'Types with a pattern are the storefront\'s fixed addresses, not an inventory of a site. ' +
          'about, contact, policy, faq, login and register name a content page\'s PURPOSE (own ' +
          'icon, own slug, any number); everything else is type "page". sb_page_create picks ' +
          'the purpose type from the name when you pass none. ' +
          'usually_also below lists the ones most sites have; it is a floor, not a ceiling.',
        } : {}),
        ...(missing.length
          ? {
              usually_also: Object.fromEntries(missing.map((m) => [m.key, m.why])),
              ...(firstUsual ? {
                usually_also_note:
                  'Pages most sites have that this one appears not to, found by NAME because they ' +
                  'have no type — one you named unusually will show here anyway. Advice, not ' +
                  'defects: sb_review reports the pages the storefront routes by type.',
              } : {}),
            }
          : {}),
      });
    },
  );

  server.registerTool(
    'sb_page_create',
    {
      description:
        `A store type (${seededTypes().join(', ')}) arrives with the document the editor ` +
          'gives a merchant — product carries the whole bound buy box; seed:false for blank. ' +
          'Any other type is empty and sb_page_open seeds its ROOT. TYPE is the route: ' +
          '/checkout and /products/{slug} need a PUBLISHED page of that type or they 404.\nExample: {"name":"About us"}',
      inputSchema: {
      site_id: z.string().optional().describe('default: current site'),
      name: z.string().describe('page name'),
      type: z
        .string()
        .optional()
        .describe('omit: inferred from the name (about/contact/policy/faq), else page; sb_page_list lists every type'),
      slug: z.string().optional().describe('URL path, no leading slash'),
      is_homepage: z.boolean().optional().describe('true adopts an existing home page'),
      settings: z.record(z.string(), z.unknown()).optional().describe('page settings record'),
      seed: z.boolean().optional().describe('Default true; false creates a blank page.'),
      chrome: z.boolean().optional().describe("Carry the site's header and footer, default true"),
      locale: z.string().optional().describe("vi or en — a store seed's wording; defaults to the site's language, else vi."),
      headline: z.string().optional().describe("The complete page's thank-you line."),
      dry_run: z.boolean().optional().describe('default true: preview only'),
    },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ site_id: given, name, type, slug, is_homepage, settings, seed, chrome, locale, headline, dry_run }) => {
      const site_id = siteFor(ctx, given);
      const path = `/api/sites/${encodeURIComponent(site_id)}/pages`;
      // The platform stores this verbatim and renders it as text — see plainText.
      name = plainText(name);
      // "Giới thiệu" is an `about` page, not a `page` wearing the about layout —
      // its own type is what gives it its icon and tells the next reader what it
      // is for. Only when the caller named no type; an explicit one wins.
      const askedType = type;
      // AN UNKNOWN TYPE IS STORED AS "page", SILENTLY (page.go validType). Measured:
      // type "home" created a plain page at /home and answered 201, so the site
      // still had no homepage and nothing said so.
      if (type !== undefined && !PAGE_TYPES.some((t) => t.type === type)) {
        throw new Error(
          `sbuilder: page type "${type}" does not exist — the platform would store it as "page". ` +
            (/^home(page)?$/i.test(type) ? 'A homepage is is_homepage:true on any page. ' : '') +
            `Types: ${PAGE_TYPES.map((t) => t.type).join(', ')}.`,
        );
      }
      type ??= purposeTypeForName(name);
      // TYPE IS THE ROUTE for several kinds of page: /checkout and
      // /products/{slug} resolve to the site's PUBLISHED page of that type and
      // fall through to a 404 when there is none. Without this argument the
      // agent could build a shop it could never let anyone buy from, which is
      // exactly the gap sb_review's store_gaps now reports.
      const body = {
        name,
        ...(type ? { type } : {}),
        ...(slug ? { slug } : {}),
        ...(is_homepage !== undefined ? { isHomepage: is_homepage } : {}),
        ...(settings ? { settings } : {}),
      };
      // `settings` is the one free-form object a caller hands this server, so the
      // preview and the echo both go through redact — everything else on this
      // path is built from narrow arguments.
      // WHAT THIS PAGE WILL OPEN WITH. Reported in the dry run too: "it arrives
      // empty" was this tool's own description for as long as the editor has
      // been seeding, so a caller planning a build needs to know before it
      // commits whether it is about to hand-assemble a buy box that already
      // exists.
      // AN ORDINARY PAGE OPENS AS SOMETHING TOO, decided from its NAME.
      //
      // `hasSeed` is keyed by page TYPE, and every content page is type "page",
      // so About, a policy and an FAQ all arrived blank — and were then
      // hand-assembled out of the same three primitives, which is why they all
      // came out looking the same.
      //
      // The name is the signal because it is the only one there is, and reusing
      // the keyword table that already decides a page is MISSING is what stops
      // the two answers drifting apart: a name sb_page_list reads as "the about
      // page" is the name that gets the about layout. `seed:false` opts out, as
      // it always has.
      const layout = seed !== false ? layoutForPageName(name, type) : undefined;
      const willSeed = seed !== false && hasSeed(type);
      const summary = willSeed && type ? seedSummary(type) : null;
      // WHAT MAKES THE NEW PAGE PART OF THE SITE.
      //
      // A page created through the editor carries the site's header and footer;
      // one created here carried NEITHER, so an agent building a site produced
      // pages with no navigation and no footer on a site that has both — and
      // nothing reported it, because `sb_review` reads the page and the page is
      // fine, while `siteChrome` asks whether the SITE has globals and it does.
      // Measured: three pages built with these tools, every one of them bare,
      // beside a store page carrying its header as ROOT's first child.
      // A SITE HAS ONE HOME PAGE, AND BY THE TIME AN AGENT ASKS FOR ONE IT
      // USUALLY EXISTS ALREADY.
      //
      // `isHomepage: true` does not mean "make this the home page" to the
      // platform. It means MOVE THE STAR: CreatePage demotes whoever holds it
      // and promotes this one. An agent building a store reads the flag the
      // first way and asks for it on a site the editor already gave a home page
      // to, so the site ends up with two — the new one on "/", the old one
      // demoted and holding nothing. Measured on a real store: pg_439cb121
      // "Home" and pg_237719d4 "Trang chủ", both slug "", both path "/", the
      // first reachable at no address at all and still listed as a page.
      //
      // So the flag is honoured as what the caller meant — the site's home page
      // — which is the one it already has. Adopted, renamed when the caller
      // named it something else, never duplicated. The same rule sb_import_site
      // already follows when its entry page lands on a site with a home page.
      //
      // REPLACING the home page with a DIFFERENT page stays possible and stays
      // explicit: create it without the flag, build it, then PATCH isHomepage
      // through sb_api_call. That is a decision, and it should read like one.
      const adopt = is_homepage === true ? await existingHomepage(ctx, site_id) : null;
      const rename = adopt && name.trim() !== '' && name !== adopt.name ? name : '';
      // Read AFTER the adopt decision and skipped when it holds: siteChrome
      // reads the header and footer off the home page, so asking it which
      // chrome to dress the home page in is two requests to answer "its own".
      const wear = chrome !== false && !adopt ? await siteChrome(ctx, site_id) : {};
      if (adopt && dry_run !== false) {
        return text({
          dry_run: true,
          into: 'the existing home page',
          page: adopt,
          ...(rename ? { would_rename: { from: adopt.name, to: rename } } : {}),
          note:
            'Nothing would be created. This site already has a home page and a site has ' +
            'exactly one, so a create carrying isHomepage would have taken the star off ' +
            `${JSON.stringify(adopt.name)} and left it with no address. Open ${adopt.id} ` +
            'with sb_page_open and build it.',
        });
      }
      if (adopt) {
        // THE RENAME IS THE ONLY WRITE. Not the seed — this page may already be
        // the site's front door, and overwriting a document nobody asked to
        // replace is the one thing worse than the duplicate this branch exists
        // to prevent. Not the chrome either: siteChrome reads the header and
        // footer OFF the home page, so this page is where they came from.
        let renamed_to: string | undefined;
        let rename_failed: string | undefined;
        if (rename) {
          try {
            await request({
              base: ctx.base,
              method: 'PATCH',
              path: `${path}/${encodeURIComponent(adopt.id)}`,
              token: siteToken(ctx),
              body: { name: rename },
              fetchImpl: ctx.fetchImpl,
            });
            renamed_to = rename;
          } catch (e) {
            // The page is still the right one to build on, so a failed rename
            // is reported, never raised — the caller asked for a home page and
            // this is it, under its old name.
            rename_failed = (e as Error).message.replace(/^sbuilder:\s*/, '').slice(0, 160);
          }
        }
        return text({
          into: 'the existing home page',
          page: { id: adopt.id, name: renamed_to ?? adopt.name },
          ...(renamed_to ? { renamed: { from: adopt.name, to: renamed_to } } : {}),
          ...(rename_failed ? { rename_failed } : {}),
          ...(slug ? { slug_ignored: 'A home page is served at "/" and carries no slug.' } : {}),
          ...(askedType && askedType !== 'page' ? { type_ignored: `Kept as it is; adopting does not retype a page to "${askedType}".` } : {}),
          note:
            'Nothing was created. This site already had a home page and a site has exactly ' +
            'one, so creating another would have taken the star off this page and left it ' +
            `with no address. Open ${adopt.id} with sb_page_open and build it. To hand the ` +
            'home page over to a DIFFERENT page instead, create that page WITHOUT ' +
            'is_homepage and then PATCH isHomepage on it through sb_api_call.',
        });
      }

      if (dry_run !== false) {
        return text({
          dry_run: true,
          would_post: path,
          body: redact(body),
          ...(summary ? { would_seed: { type, ...summary } } : {}),
          ...(layout ? { would_open_as: layout } : {}),
          ...(!summary && !layout && emptyEntityTemplateNote(type) ? { next: emptyEntityTemplateNote(type) } : {}),
          ...(wear.header || wear.footer
            ? { would_wear: { ...(wear.header ? { header: wear.header } : {}), ...(wear.footer ? { footer: wear.footer } : {}) } }
            : {}),
        });
      }
      const res = redact(
        await request({
          base: ctx.base,
          method: 'POST',
          path,
          token: siteToken(ctx),
          body,
          fetchImpl: ctx.fetchImpl,
        }),
      ) as { page?: Record<string, unknown> };
      // A COLLIDING SLUG IS RENAMED, NOT REFUSED. `uniqueSlug` suffixes -1, -2 …
      // and its own comment says it "never errors"
      // (server/internal/page/service.go:877). ErrSlugConflict exists and maps to
      // 409; this path never reaches it. So the create answers 200 carrying a
      // DIFFERENT slug than the one asked for, and every link the caller then
      // authors to the slug it requested is dead.
      const got = res.page?.slug;
      const renamed = slug && typeof got === 'string' && got !== slug;

      // THE SEED IS A SECOND WRITE, and it must not turn a created page into a
      // failed call. The page EXISTS the moment the POST answered; a refused
      // source PUT leaves it blank, which is exactly what the caller had before
      // and can fix with one sb_page_open. Reporting the failure beats
      // unwinding a page the caller asked for.
      let seeded: Record<string, unknown> | null = null;
      const newId = res.page?.id;
      if ((willSeed || layout) && typeof newId === 'string' && newId) {
        // The SITE's language when the caller named none — the seed's English
        // copy is rewritten for a Vietnamese site (SEED_COPY_VI). Unreadable
        // settings fall back to the old default rather than block the create.
        const lang = locale ?? (layout ? undefined : await siteLocaleOf(ctx, site_id));
        const document = layout ? layoutDocument(layout) : seedDocument(type ?? '', { locale: lang, headline });
        if (document) {
          try {
            await request({
              base: ctx.base,
              method: 'PUT',
              // `{ document, schemaVersion }`, never `{ document }` — the shape
              // the editor's own saveSource sends.
              path: `/api/sites/${encodeURIComponent(site_id)}/pages/${encodeURIComponent(newId)}/source`,
              token: siteToken(ctx),
              body: { document, schemaVersion: document.schema_version },
              fetchImpl: ctx.fetchImpl,
            });
            await ensureSiteTheme(ctx, site_id);
            seeded = layout
              ? { layout, nodes: Object.keys(document.nodes).length }
              : { type, nodes: Object.keys(document.nodes).length };
          } catch (e) {
            seeded = {
              failed: e instanceof Error ? e.message : String(e),
              note:
                'The page was created and is BLANK. Nothing was lost — open it with ' +
                'sb_page_open and build it, or create it again.',
            };
          }
        }
      }

      const wearing =
        typeof newId === 'string' && newId ? await wearChrome(session, site_id, newId, wear) : undefined;

      // An entity template that ended up with nothing on it 500s at every
      // entity URL once published — say what to add, whatever the reason
      // (no platform seed, seed:false, a refused seed write).
      const blankNote = !seeded || 'failed' in seeded ? emptyEntityTemplateNote(type) : null;
      // A LAYOUT is the editor's skeleton, and it ships its elements' own
      // placeholders ("Heading", "Enter your text here", an image with no src).
      // Measured: an "about" page created here reviewed with four findings before
      // anything else was done, and the create answer had said nothing about it.
      const skeletonFindings =
        seeded && 'layout' in seeded && layout
          ? reviewDesign(PageDoc.from(layoutDocument(layout) as never), { pageType: type ?? 'page' }).length
          : 0;
      const skeletonNote = skeletonFindings
        ? `This is the "${String(seeded?.layout)}" skeleton and it already has ${skeletonFindings} ` +
          'finding(s) — placeholder copy, empty slots. Open it and fill them; sb_review lists each.'
        : null;
      // An entity template's own slug is not where anyone reads it (TTG gap #68).
      const route = entityRoute(type);
      return text({
        ...res,
        ...(route ? { route, route_note: `Served at ${route} for every record of its kind — its own slug answers an unbound page; never link it.` } : {}),
        ...(seeded ? { seeded } : {}),
        ...(blankNote ? { next: blankNote } : skeletonNote ? { next: skeletonNote } : {}),
        ...(wearing ? { chrome: wearing } : {}),
        ...(renamed
          ? {
              slug_renamed: `The slug "${slug}" was already taken, so the platform stored ` +
                `"${got}" instead and reported success. Link to "${got}", or free the name and ` +
                'create it again.',
            }
          : {}),
      });
    },
  );

  // DRAFTS A CASCADE HID, per site, for this process (TTG gap #27). A cascade
  // re-renders a live page from the version it LAST published (the platform's
  // publishSourceFor, by design) and writes a fresh published row — and the
  // page list's `publishedAt` is denormalised from that row, so the draft that
  // did NOT go live now reads older than "published". Remembered here until the
  // page is published by name — or until its publishedAt is no longer the one
  // the cascade wrote: the editor or sb_api_call published it, or it was
  // unpublished, and the timestamps tell the truth again.
  // ponytail: in-process; a new process sees only timestamps again. Exact would
  // compare each page's updatedAt with its live version's createdAt
  // (GET …/versions, isLive) — a heavy listing per page.
  const cascadeMasked = new Map<
    string,
    Map<string, { row: { pageId: string; name: string; slug: string; type: string }; publishedAt: unknown }>
  >();
  // Compared as instants (ms): the publish answer and the listings may print
  // the same time at different precision.
  const stillCascaded = (m: { publishedAt: unknown }, now: unknown): boolean =>
    typeof m.publishedAt === 'string' && typeof now === 'string' && Date.parse(m.publishedAt) === Date.parse(now);

  server.registerTool(
    'sb_publish',
    {
      description:
        'Compile the draft into the live page, and report which revision went live. PUBLISH ' +
          'CASCADES to every page sharing a changed global section or overlay; the dry run lists ' +
          'them (would_cascade) and warns FIRST when it would ship shared edits nobody published. ' +
          'The storefront caches for 60s, so a reload showing the old page is that, not a failed publish.' +
          '\nExample: {"page_id":"pg_1","verify":true}',
      inputSchema: {
        site_id: z.string().optional().describe('default: current site'),
        page_id: z.string().describe('page to publish'),
        dry_run: z.boolean().optional().describe('default true: preview only'),
        verify: z
          .boolean()
          .optional()
          .describe('Fetch the live page afterwards and report whether it serves this revision'),
        publish_drafts: z
          .boolean()
          .optional()
          .describe('Also publish the pages listed as unpublished_drafts and first_publish'),
      },
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    },
    async ({ site_id: given, page_id, dry_run, verify, publish_drafts }) => {
      const site_id = siteFor(ctx, given);
      // PUBLISH IS A SITE-LEVEL CALL that NAMES pages, not a page-level route.
      // This used to POST /pages/{id}/publish, which the platform answers 404 —
      // it mounts "publish" as its own resource beside "pages"
      // (server/internal/page/rest/rest.go), taking {"pageIds": [...]}. An empty
      // list means the whole site, so the id is always sent: publishing one page
      // must never become publishing every page by accident.
      const path = `/api/sites/${encodeURIComponent(site_id)}/publish`;
      // OTHER PAGES WHOSE DRAFT IS AHEAD OF LIVE. The platform carries no
      // "draft differs from published" flag; `updatedAt` is bumped by every
      // draft save (touchPage) and `publishedAt` by publish, so this is the
      // same timestamp comparison sb_page_state makes — a metadata edit counts
      // too. A NEVER-published page (no `publishedAt`) has no live copy to be
      // ahead of, and it is exactly what an agent just built with
      // sb_page_create — product, category, search, account — so it is listed
      // apart as `first_publish` and publish_drafts includes it. A failed read
      // never fails the publish.
      type Row = { pageId: string; name: string; slug: string; type: string };
      let drafts: Row[] = [];
      let fresh: Row[] = [];
      let held: Row[] = [];
      const names: { name: Record<string, string>; type: Record<string, string> } = { name: {}, type: {} };
      try {
        const got = (await request({
          base: ctx.base,
          method: 'GET',
          path: `/api/sites/${encodeURIComponent(site_id)}/pages`,
          token: siteToken(ctx),
          fetchImpl: ctx.fetchImpl,
        })) as { pages?: Array<Record<string, unknown>> };
        for (const p of got.pages ?? []) {
          names.name[String(p.id)] = String(p.name ?? '');
          names.type[String(p.id)] = String(p.type ?? 'page');
        }
        const others = (got.pages ?? []).filter((p) => p.id !== page_id);
        const row = (p: Record<string, unknown>): Row => ({
          pageId: String(p.id),
          name: String(p.name ?? ''),
          slug: String(p.slug ?? ''),
          type: String(p.type ?? 'page'),
        });
        const state = (p: Record<string, unknown>) =>
          driftOf(p.updatedAt as string | undefined, p.publishedAt as string | undefined).state;
        drafts = others.filter((p) => state(p) === 'draft_ahead').map(row);
        // A remembered page no longer listed was DELETED: sending its id makes
        // the platform's publishTargets refuse the whole batch (ErrPageNotFound),
        // on every publish_drafts:true until restart. Forget it.
        // Published or unpublished by another door since: publishedAt moved, forget it too.
        const listed = new Map((got.pages ?? []).map((p) => [String(p.id), p]));
        const memory = cascadeMasked.get(site_id);
        for (const m of memory?.values() ?? []) {
          const id = m.row.pageId;
          if (!listed.has(id) || !stillCascaded(m, listed.get(id)!.publishedAt)) memory!.delete(id);
          else if (id !== page_id && !drafts.some((d) => d.pageId === id)) drafts.push(m.row);
        }
        const unborn = others.filter((p) => state(p) === 'never_published').map(row);
        fresh = unborn.filter((r) => !heldFromFirstPublish(r.type));
        held = unborn.filter((r) => heldFromFirstPublish(r.type));
      } catch {
        drafts = [];
        fresh = [];
        held = [];
      }
      const body = { pageIds: [page_id, ...(publish_drafts ? [...drafts, ...fresh].map((d) => d.pageId) : [])] };
      const draftNote = (left: Row[], unborn: Row[]) => ({
        ...(left.length
          ? {
              unpublished_drafts: left,
              drafts_note: 'Draft not live: saved after its last publish (updatedAt past publishedAt), or held back by a cascade this process saw — no platform flag says so. publish_drafts:true publishes them too.',
            }
          : {}),
        ...(unborn.length
          ? {
              first_publish: unborn,
              first_publish_note: 'Never published, so its URL 404s. publish_drafts:true publishes these too.',
            }
          : {}),
        ...(held.length
          ? {
              first_publish_held: held,
              held_note:
                'Never published and NOT included by publish_drafts: an entity template answers 500 at every URL while empty, and error/maintain replace what the whole site serves. Publish each by its own page_id once built.',
            }
          : {}),
      });
      if (dry_run !== false) {
        // THE CASCADE, COMPUTED (TTG gap #66). The platform runs cascadeTargets
        // only inside publish, but its inputs are all readable: the globals this
        // page shows, each master's rev, and every live document's stamps. A
        // failed read falls back to saying the rule (gap #59).
        const preview = await (async () => {
          // async: a credential refusal must reject, not throw while Promise.all's
          // array is half built (that left loadSource's rejection unhandled).
          const get = async (p: string) =>
            request({ base: ctx.base, method: 'GET', path: `/api/sites/${encodeURIComponent(site_id)}${p}`, token: siteToken(ctx), fetchImpl: ctx.fetchImpl }) as Promise<Record<string, unknown>>;
          const [src, gl, ov, live] = await Promise.all([
            loadSource(ctx, site_id, page_id),
            get('/global-sections'),
            get('/overlays'),
            get('/published'),
          ]);
          const nodes = Object.values((src.document as { nodes?: Record<string, { specials?: Record<string, unknown> }> }).nodes ?? {});
          const targetGlobals = new Set(
            nodes.flatMap((n) => [n.specials?.globalRef, n.specials?.globalId]).filter((v): v is string => typeof v === 'string'),
          );
          return cascadePreview({
            explicit: new Set(body.pageIds),
            targetGlobals,
            globals: (gl.globalSections ?? []) as Master[],
            overlays: (ov.overlays ?? []) as Master[],
            published: (live.published ?? []) as Array<{ pageId?: unknown; document?: unknown }>,
            names: names.name,
          });
        })().catch(() => null);
        // THE PLATFORM'S OWN PRE-PUBLISH CHECK (GET …/publish/preview): broken
        // links, empty images, SEO gaps, slug clashes. Only `problems` is kept —
        // the cascade above is already computed. A 404 (an older platform) or any other error says so and changes nothing else.
        // async: siteToken throws synchronously without a credential.
        const check = await (async () =>
          request({
            base: ctx.base,
            method: 'GET',
            path: `${path}/preview`,
            query: { pageIds: body.pageIds.join(',') },
            token: siteToken(ctx),
            fetchImpl: ctx.fetchImpl,
          }))()
          .then((r) => {
            const p = (r as { preview?: { problems?: unknown[]; problemsTotal?: number } }).preview;
            if (!Array.isArray(p?.problems)) throw new Error('no preview.problems in the answer');
            return { problems: p.problems, problems_total: p.problemsTotal ?? p.problems.length };
          })
          .catch((e: unknown) => ({
            problems_note: `Pre-publish check not run (${e instanceof ApiError && e.status === 404 ? 'this platform has no /publish/preview' : e instanceof Error ? e.message : String(e)}); links, images and SEO were not checked.`,
          }));
        const shared = preview?.shared_unpublished ?? [];
        const cascade = ctx.notices.once(
          'publish-cascade',
          'Publishing also republishes, from their LAST PUBLISHED version (never their draft), every live page ' +
            'whose shared header/footer, overlay (cart drawer, pop-up) or app block is behind its master. ' +
            (preview
              ? 'would_cascade is that list, computed from the masters\' revs and each live page\'s stamps (app blocks not modelled).'
              : 'The cascade could not be read here; the real publish names them under cascaded.'),
        );
        // FIRST IN THE ANSWER, because nothing else protects it: the platform keeps
        // no draft/published split for a shared master (web_builder design note
        // 2026-10-29-global-section-published-snapshot), so ANY page's publish
        // ships every edit saved to a master it shows — someone else's included.
        return text({
          ...(shared.length
            ? {
                shared_warning:
                  `STOP AND CHECK: publishing ships ${shared.length} shared edit(s) LIVE — ${shared.map((m) => `${m.kind ?? ''} "${m.name ?? m.id}"`.trim()).join(', ')} — ` +
                  'saved after the live pages showing them were published' +
                  (preview!.would_cascade.length ? `, onto ${preview!.would_cascade.length} page(s) you did not name (would_cascade)` : '') +
                  '. A global section has NO separate publish: its saved state goes live with any page carrying it. ' +
                  'Nobody may have reviewed these edits — open a page carrying each and sb_look it, and tell the ' +
                  'user, before publishing.',
                shared_unpublished: shared,
              }
            : {}),
          dry_run: true,
          would_post: path,
          body,
          ...(preview ? { would_cascade: preview.would_cascade } : {}),
          ...check,
          ...draftNote(drafts, fresh),
          ...(cascade ? { cascade_note: cascade } : {}),
        });
      }
      const res = (await request({
        base: ctx.base,
        method: 'POST',
        path,
        token: siteToken(ctx),
        body,
        fetchImpl: ctx.fetchImpl,
      })) as { published?: Array<Record<string, unknown>>; total?: number };
      // A PUBLISHED ROW CARRIES THE WHOLE RENDERED PAGE — document, html and css
      // — and publish CASCADES, so returning the response as it arrives pours
      // every republished page's markup into the reader. Kept: what identifies
      // the row and what a caller would act on.
      // WHAT IDENTIFIES THE LIVE REVISION, which the projection used to throw
      // away along with the markup.
      //
      // `document`, `html` and `css` are dropped for the reason they always
      // were — publish CASCADES, so returning them pours every republished
      // page's markup into the reader. But `id`, `publishedAt` and
      // `fromVersionId` are the three fields that ANSWER "which revision is
      // live", which is the question a caller has immediately after publishing
      // and had no way to ask: `id` is the published row, `fromVersionId` the
      // draft version it was compiled from, and `publishedAt` the moment. They
      // cost one line each and they are the whole point of the response.
      const published = (res.published ?? []).map((p) => ({
        pageId: p.pageId,
        ...(p.slug !== undefined ? { slug: p.slug } : {}),
        ...(p.isHomepage ? { isHomepage: true } : {}),
        ...(p.id !== undefined ? { id: p.id } : {}),
        ...(p.publishedAt !== undefined ? { publishedAt: p.publishedAt } : {}),
        ...(p.fromVersionId ? { fromVersionId: p.fromVersionId } : {}),
      }));
      // PUBLISH SKIPS A PAGE WITH NO SAVED DRAFT and still answers 200 with
      // whatever did publish (`server/internal/page/service.go:650`, a bare
      // `continue`). sb_page_create followed by sb_publish does exactly that:
      // the call succeeds, the page never flips to published, and the URL 404s.
      const landed = published.some((p) => p.pageId === page_id);
      // A page in the answer that was NOT asked for is a CASCADE: rendered from
      // its last published version, so its draft is exactly as unpublished as
      // before. It stays under unpublished_drafts, and is remembered.
      const asked = new Set(body.pageIds);
      const cascaded = published.map((p) => String(p.pageId)).filter((id) => !asked.has(id));
      const masked = cascadeMasked.get(site_id) ?? new Map();
      cascadeMasked.set(site_id, masked);
      for (const id of asked) masked.delete(id);
      for (const d of drafts) {
        if (!cascaded.includes(d.pageId)) continue;
        const at = published.find((p) => String(p.pageId) === d.pageId)?.publishedAt;
        masked.set(d.pageId, { row: d, publishedAt: at });
      }
      // A 200 PROVES A ROW WAS STORED, NOT THAT A VISITOR IS BEING SERVED IT.
      // The storefront answers `cache-control: public, max-age=60`, so the two
      // legitimately differ for up to a minute — long enough for a caller to
      // reload, see the old page, and go looking for a bug that is not there.
      // Opt-in because it costs a preview mint and a page fetch, and because
      // most publishes are followed by more work rather than by a look.
      let live: LiveProof | undefined;
      if (verify) {
        const row = (res.published ?? []).find((p) => p.pageId === page_id);
        let ids = bandIds((row as { document?: unknown } | undefined)?.document);
        try {
          // The shop's ADDRESS, taken from the page's own preview link rather
          // than guessed: it may be a custom domain or a path on a shared host,
          // and this is the one place the platform states where pages are served.
          const preview = await previewUrl(ctx, site_id, page_id);
          const shop = shopAddress(preview);
          // A path means the shared host, which never renders these: a band the
          // visitor is not sent is not a band that failed to publish.
          let leftOut = 0;
          if (onSharedHost(preview)) {
            const nodes = (row as { document?: { nodes?: Record<string, { data?: { type?: string }; specials?: Record<string, unknown> }> } } | undefined)?.document?.nodes;
            const all = ids.length;
            ids = ids.filter((id) => !ownDomainOnly(nodes?.[id]?.data?.type, nodes?.[id]?.specials));
            leftOut = all - ids.length;
          }
          const slug = typeof row?.slug === 'string' ? row.slug : '';
          // AN ENTITY TEMPLATE HAS NO ADDRESS OF ITS OWN (TTG gap #68): its slug
          // answers 200 with nothing bound. Check one REAL record's URL instead.
          const type = names.type[page_id];
          const route = entityRoute(type);
          const entitySlug = route ? await firstEntitySlug(ctx, site_id, type) : undefined;
          if (route && !entitySlug) {
            live = {
              url: '',
              status: 0,
              serving: false,
              checked: ids.length,
              note: `An entity template is served at ${route}, never at its own slug, and no record was found to check one with. The publish succeeded.`,
            };
          } else {
            const path = route ? route.replace('{slug}', encodeURIComponent(entitySlug!)) : row?.isHomepage || slug === '' ? '/' : `/${slug}`;
            live = await proveLive(shop + path, ids, ctx.fetchImpl ?? fetch);
            if (leftOut) {
              const said = `${leftOut} band${leftOut > 1 ? 's' : ''} left out of the check: a free address never renders ${leftOut > 1 ? 'them' : 'it'}.` +
                (ids.length ? '' : ' Nothing on this page can be checked there.');
              live.note = live.note ? `${said} ${live.note}` : said;
            }
          }
        } catch (e) {
          live = {
            url: '',
            status: 0,
            serving: false,
            checked: ids.length,
            note:
              `The live address could not be resolved (${(e as Error).message}). The publish ` +
              'succeeded; only this check did not run.',
          };
        }
      }
      const cascadeNote = cascaded.length
        ? ctx.notices.once(
            'publish-cascade',
            'cascaded: pages republished because they share a changed global section or overlay. The ' +
              'platform renders each from the version it LAST published (fromVersionId unchanged), never ' +
              'from its draft — and bumps its publishedAt, so a draft still waiting is listed under ' +
              'unpublished_drafts here, not by the timestamps.',
          )
        : undefined;
      return text({
        published,
        ...(cascaded.length ? { cascaded, ...(cascadeNote ? { cascade_note: cascadeNote } : {}) } : {}),
        ...draftNote(
          drafts.filter((d) => !asked.has(d.pageId)),
          fresh.filter((d) => !published.some((p) => p.pageId === d.pageId)),
        ),
        ...(live ? { live } : {}),
        ...(published.length !== (res.total ?? published.length) ? { total: res.total } : {}),
        ...(landed
          ? {}
          : {
              not_published: `Page ${page_id} has no saved draft, so the platform published ` +
                'nothing for it and reported success anyway. Open it with sb_page_open, save an ' +
                'edit, then publish again.',
            }),
      });
    },
  );

  server.registerTool(
    'sb_page_state',
    {
      description:
        'Which of this page\'s three copies is which: the DRAFT the editor canvas shows, the ' +
        'PUBLISHED row the storefront serves, and what this session holds. Says whether the ' +
        'editor will render the canvas BLANK while the live page shows data (a missing root; a ' +
        'save from that canvas stores the blank), whether the draft has changes the live page ' +
        'does not, and where the recovery points are.\nExample: {}',
      inputSchema: {
        site_id: z.string().optional().describe("default: the open page's site"),
        page_id: z.string().optional().describe('Defaults to the open page'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ site_id: given, page_id }) => {
      // The open page's site, like its page id: with no SB_SITE this refused a
      // call on the page it had just been pointed at.
      const site_id = siteFor(ctx, given ?? (page_id ? undefined : session.page()?.siteId));
      // No open page is fine when page_id names one — `location()` throws.
      const here = session.page() ?? { siteId: '', pageId: '' };
      const pageId = page_id ?? here.pageId;
      if (!pageId) {
        throw new Error('sbuilder: sb_page_state needs page_id, or a page opened with sb_page_open.');
      }
      // THE RAW SOURCE, not `session.current()`. `PageDoc.from` repairs a root
      // alias in memory; the editor reads the STORED bytes, so a report about
      // what the editor will do has to read them too.
      const src = await loadSource(ctx, site_id, pageId);
      const canvas = canvasVerdict(src.document);

      // The live row. Listed rather than fetched per page because the platform
      // offers no per-page published read, and the list is already projected.
      const live = (await request({
        base: ctx.base,
        method: 'GET',
        path: `/api/sites/${encodeURIComponent(site_id)}/published`,
        token: siteToken(ctx),
        fetchImpl: ctx.fetchImpl,
      })) as { published?: Array<Record<string, unknown>> };
      const row = (live.published ?? []).find((p) => p.pageId === pageId);
      const publishedNodes = Object.keys(
        ((row?.document as { nodes?: Record<string, unknown> } | undefined)?.nodes ?? {}),
      ).length;

      // The same cascade memory sb_publish lists unpublished_drafts from: a
      // cascade moved publishedAt past this draft, so the timestamps lie —
      // while the live row still carries the publishedAt that cascade wrote.
      const memory = cascadeMasked.get(site_id);
      const remembered = memory?.get(pageId);
      if (remembered && !stillCascaded(remembered, row?.publishedAt)) memory!.delete(pageId);
      const drift = memory?.has(pageId)
        ? {
            state: 'draft_ahead' as const,
            note:
              'The draft has changes the live page does not. A cascade this process ran republished ' +
              'this page from its LAST PUBLISHED version and moved publishedAt past the draft, so the ' +
              'timestamps read in step. Publish it by its own page_id.',
          }
        : driftOf(src.updatedAt, row?.publishedAt as string | undefined);

      // Projected to id + label + when, never the documents: one version of a
      // two-node page measured 1,690 bytes over the wire, so a realistic page
      // is ~70 KB per version and a listing of twenty is 1.4 MB in one answer.
      // The same projection `sb_api_call` applies to these two operations.
      const points = async (
        kind: 'versions' | 'history',
      ): Promise<Array<Record<string, unknown>>> => {
        try {
          const got = (await request({
            base: ctx.base,
            method: 'GET',
            path: `/api/sites/${encodeURIComponent(site_id)}/pages/${encodeURIComponent(pageId)}/${kind}`,
            token: siteToken(ctx),
            fetchImpl: ctx.fetchImpl,
          })) as Record<string, unknown>;
          const rows = (got[kind] ?? []) as Array<Record<string, unknown>>;
          return rows.slice(0, 5).map((r) => ({
            id: r.id,
            ...(r.versionNo !== undefined ? { versionNo: r.versionNo } : {}),
            ...(r.label ? { label: r.label } : {}),
            ...(r.isLive ? { isLive: true } : {}),
            createdAt: r.createdAt,
          }));
        } catch {
          // A recovery list that cannot be read must not fail a report whose
          // whole purpose is to be readable when something is already wrong.
          return [];
        }
      };
      const [versions, history] = await Promise.all([points('versions'), points('history')]);
      const recovery = {
        versions,
        history,
        note:
          'The platform keeps autosave checkpoints — one author\'s saves within 5 min of the ' +
          'newest fold into that ONE row (web_builder e3b2ee056), so many saves can list as one ' +
          'checkpoint holding the latest — and mints a labelled snapshot on demand; both outlive ' +
          'this process. Snapshot before a risky whole-document PUT. Restore with sb_api_call ' +
          '"post:/api/sites/{siteId}/pages/{pageId}/versions/{versionId}/restore" or the ' +
          'history twin. A RESTORE CHANGES THE DRAFT ONLY: publish afterwards, or the ' +
          'storefront keeps serving the page you just rolled back from. The platform writes ' +
          'a __pre_restore version of its own first, so a restore is itself undoable.',
      };
      const open = here.pageId === pageId && here.siteId === site_id;
      // RECORDS ARE NOT IN THIS DOCUMENT. A record list stores a collection id;
      // its rows are read live from Collections, so a record edit moves neither
      // the draft nor `drift` — the page shows it within its cache window with
      // no publish (dynamic-data-contract.md §6).
      const recordLists = Object.entries(
        ((src.document as { nodes?: Record<string, { data?: { type?: string }; config?: Record<string, unknown> }> })
          ?.nodes ?? {}),
      )
        .filter(([, n]) => n?.data?.type === 'list-dataset' && n.config?.datasetSource === 'record')
        .map(([id, n]) => ({
          id,
          collection: String(n.config?.recordCollectionId ?? ''),
          ...(n.config?.recordRelationField ? { relation: String(n.config.recordRelationField) } : {}),
        }));
      const dataNote = recordLists.length
        ? ctx.notices.once(
            'record-data',
            'Record lists read Collections live: a record edit (published:true) shows on the storefront ' +
              'within ~60 s with NO page publish, and never changes this draft or its drift. Only ' +
              'published records render; data rollback is the collection\'s own (CSV export / upsert), ' +
              'not a page version.',
          )
        : undefined;
      return text({
        page: pageId,
        ...(recordLists.length ? { data: { record_lists: recordLists, ...(dataNote ? { note: dataNote } : {}) } } : {}),
        draft: {
          updatedAt: src.updatedAt,
          schemaVersion: src.schemaVersion,
          nodes: canvas.nodes,
          ...(src.warnings?.length ? { compose_warnings: src.warnings.length } : {}),
        },
        published: row
          ? {
              id: row.id,
              publishedAt: row.publishedAt,
              fromVersionId: row.fromVersionId,
              nodes: publishedNodes,
            }
          : null,
        canvas: canvas.blank
          ? { blank: true, nodes: canvas.nodes, why: canvas.why, fix: canvas.fix }
          : {
              blank: false,
              nodes: canvas.nodes,
              ...(canvas.minted_root
                ? { minted_root: canvas.minted_root, warning: `${canvas.why} ${canvas.fix}` }
                : {}),
            },
        drift,
        session: open
          ? { open: true, rev: session.current().rev, unsaved: session.hasUnsaved() }
          : { open: false },
        // THE EDITOR DOES NOT RE-READ A PAGE IT ALREADY HAS OPEN. A save from
        // here lands on the server and the canvas keeps showing the copy it
        // loaded — which reads as "my edit did nothing" and is the single most
        // common way a session and a person disagree about a page. Nothing
        // here can see the editor, so the honest form is the timestamp and
        // what to do with it.
        editor_note:
          `An editor tab that opened this page before ${src.updatedAt} is holding an older ` +
          'copy: the editor loads the draft once and does not re-read it, so a save made here ' +
          'is invisible there until the tab is reloaded — and that tab\'s next save would ' +
          'store its older copy over this one. Reload the editor before editing there.',
        // THE CHECKPOINTS EXIST, and that is worth stating rather than
        // re-implementing: `saveDraftRaw` keeps autosave checkpoints — since
        // web_builder e3b2ee056 one author's saves inside 5 min fold into the
        // newest row (TTG gap #56: 15 saves listed one) — and `SaveVersion`
        // mints a labelled snapshot beside them. What was missing was anyone SAYING so — this repo recorded for
        // three phases that a wrecked draft was unrecoverable, which was true
        // of the OpenAPI document and false of the platform.
        //
        // Listed rather than described, because "there is a way back" is not
        // a way back: a caller in trouble needs the id to restore.
        recovery,
      });
    },
  );

  return session;
}
