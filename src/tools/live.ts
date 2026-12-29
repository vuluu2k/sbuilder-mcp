import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { text, images } from '../mcp/response.js';
import { BINDING_SOURCES, ELEMENTS } from '../catalog/elements.generated.js';
import { bindableFields } from '../domains/site/writecheck.js';
import {
  isRecordSource,
  parseRecordRefAxis,
  RECORD_HTML_SOURCE,
  RECORD_SOURCE,
  recordFieldProblem,
  recordScope,
  type RecordFieldRow,
} from '../domains/site/record.js';
import { previewUrl } from '../vision/preview.js';
import { uploadMedia } from '../transport/media.js';
import { request } from '../transport/http.js';
import { shoot, DEFAULT_WIDTHS } from '../vision/shoot.js';
import { localPlatform, platformIsPrivate, requireWebUrl } from '../vision/egress.js';
import { measure, MEASURE_NOTICE } from '../vision/measure.js';
import { isPinnedNode } from '../domains/site/sticky.js';
import { compactFindings } from '../domains/site/findings.js';
import { reviewField } from './page.js';
import { boxesForResponse, BOXES_FORMAT } from '../vision/boxes.js';

/** Element types whose content comes from the store, not from the document. */
const DATASET_TYPES = new Set([
  'list-dataset',
  'dataset-block',
  'text-dataset',
  'pricing-dataset',
  'media-dataset',
  'collection-media',
  'quantity-dataset',
  'product-variants',
]);
import { RealtimeSocket } from '../transport/socket.js';
import { LiveSession } from '../live/session.js';
import type { Patch } from '../core/patch.js';
import type { PageDoc } from '../domains/site/document.js';
import { refuseAppBlockInterior } from '../domains/site/builder.js';
import { soft, type GuardOpts } from '../domains/site/guard.js';
import {
  hrefPatches,
  hasPurchaseBinding,
  liveEventTable,
  PAYLOAD_NEEDS,
  PRODUCT_ACTION_BINDING_ID,
  type NodeEventLike,
} from '../domains/site/navhref.js';
import { childrenOf, isOverlay, isSharedSection, overlayRoot, pageChildren, subtreeIds } from '../core/tree.js';
import { offscreenNodes, offscreenRootOf } from '../domains/site/offscreen.js';
import { searchStock, SearchUnavailable, NO_SEARCH_NEXT, type StockPhoto } from '../transport/stock.js';
import { siteFor, type ToolContext } from './context.js';
import { siteToken } from './credentialpick.js';
import { keyServes } from './api.js';
import { projectList, MEDIA_FIELDS } from './project.js';
import type { PageSession } from './page.js';

/**
 * The vocabulary a PURCHASE control's target speaks —
 * `schema/src/elements/datasetBindings.ts:845-852`.
 *
 * `buy_now` is stored as builderx's `dynamic_checkout`: the picker's word and
 * the document's word are deliberately different, and hand-mapping either one
 * is how the two drift. The reserved binding ID itself moved to
 * `domains/site/navhref.ts`, because the href projection needs it too and a
 * copy in each place is exactly how a pair like this comes apart.
 */
const PURCHASE_TARGETS: Record<string, string> = {
  add_to_cart: 'add_to_cart',
  buy_now: 'dynamic_checkout',
};

/**
 * Bind a node's content to real store data.
 *
 * Two validations, and both close a SILENT no-op:
 *
 *  - the `source` must be one the renderer's scope actually provides. An unknown
 *    one resolves to nothing and the element renders its own placeholder, which
 *    looks exactly like "the data has not loaded yet".
 *  - the `field` must live under `specials`. `applyBindings` (schema/src/binding.ts)
 *    reads the namespace off the field and `continue`s on anything else — so a
 *    `style.color` binding is stored, saved, published, and ignored forever.
 */

export function bindNode(
  doc: PageDoc,
  id: string,
  source: string,
  field: string,
  action?: string,
  guard?: GuardOpts,
): Patch[] {
  const node = doc.node(id) as unknown as { bindings: Array<{ id?: string }> };
  soft(guard, () => refuseAppBlockInterior(doc, id, 'binding'));
  // A RECORD source names a merchant field by ID, so no static list holds it
  // (recordContext.ts: `record.<fid>`, richtext as `record.html.<fid>`).
  if (isRecordSource(source)) {
    if (!RECORD_SOURCE.test(source)) {
      throw new Error(
        `sbuilder: "${source}" names no record field. A record source is "record.fld_<16 hex>" ` +
          '(or "record.html.fld_<16 hex>" for a richtext field) — the field ID from ' +
          'GET …/collections/{id}/fields, never its key — or "record.id", the row\'s own record id, or ' +
          '"record.ref.<reference fld_>.<target fld_>" (and its record.money.ref. form), a field of the record a reference names, or ' +
          '"record.gallery.fld_<16 hex>" (a gallery, into a media-dataset\'s specials.boundImages); ' +
          'anything else binds nothing.',
      );
    }
    // record.gallery.<fid> is a "\n"-joined URL list: anywhere but boundImages it
    // prints as a wall of URLs or a broken src (contract §7.9).
    if (source.startsWith('record.gallery.') && field !== 'specials.boundImages') {
      throw new Error(
        `sbuilder: "${source}" is a gallery's URL list — bind it only into specials.boundImages on a ` +
          'childless media-dataset (config.recordFieldType "gallery"); elsewhere it renders as raw URLs.',
      );
    }
    // record.html.<fid> is HTML: in a text sink its tags print as text.
    if (field === 'specials.boundText' && RECORD_HTML_SOURCE.test(source)) {
      throw new Error(
        `sbuilder: "${source}" is a richtext field's HTML — in specials.boundText its tags would show ` +
          'as text. Bind it into specials.boundHtml, or set the tile\'s config.recordFieldType to "richtext".',
      );
    }
    // schema/src/rawSinkBindings.ts:102 — the platform refuses this pair at render.
    if (field === 'specials.boundHtml' && !RECORD_HTML_SOURCE.test(source)) {
      throw new Error(
        `sbuilder: specials.boundHtml takes a record field only as "record.html.<fid>" (a richtext ` +
          `field, sanitised on ingest) — "${source}" is unsanitised text and the renderer refuses it. ` +
          'Bind it into specials.boundText, or bind the richtext field as record.html.<fid>.',
      );
    }
  } else if (!BINDING_SOURCES.includes(source)) {
    throw new Error(
      `sbuilder: "${source}" is not a binding source the renderer provides, so the binding ` +
        `would render as a placeholder forever. Valid sources: ${BINDING_SOURCES.join(', ')}.`,
    );
  }
  const dot = field.indexOf('.');
  if (dot < 0 || field.slice(0, dot) !== 'specials' || !field.slice(dot + 1)) {
    throw new Error(
      `sbuilder: a binding field must be "specials.<key>", not "${field}". The renderer ignores ` +
        'every other namespace, so the binding would be stored and never applied.',
    );
  }
  // A FIELD THE ELEMENT NEVER PAINTS. `BOUND_SPECIALS` is read off each
  // element's html.go, so a `specials.boundImage` binding on a text-dataset is
  // stored, saved, published and rendered as placeholder text forever. Soft:
  // the list is the catalog's copy of the renderer. The element's own generated
  // binding fields count too — `boundProductId` is read by the runtime, not
  // html.go, and every default product binding carries it.
  const type = (node as unknown as { data?: { type?: string } }).data?.type ?? '';
  const key = field.slice(dot + 1);
  const allowed = bindableFields(type);
  if (action === undefined && allowed.length) {
    if (!allowed.includes(key)) {
      soft(guard, () => {
        throw new Error(
          `sbuilder: a ${type} renders a binding only into ${allowed.map((k) => `specials.${k}`).join(', ')} ` +
            `— "${field}" would be stored and never painted. Allowed fields: ${allowed.join(', ')}. ` +
            'Bind one of those, or swap to an element that shows this value (sb_catalog_search).',
        );
      });
    }
  }
  // A PURCHASE BINDING, which is what makes a button add to the cart.
  //
  // It is not an ordinary binding and cannot be written as one: the renderer
  // reads `target.action` (`server/render/nodes/helpers.go:1166`) and nothing
  // else, `sb_set` writes only style/config/specials, and this tool's plain path
  // writes no target at all — so before this branch a store built entirely
  // through these tools had no way to author an Add-to-cart button, while
  // `sb_review` reported the gap and named no fix that worked. The one control
  // a shop cannot do without was the one the tools could not make.
  if (action !== undefined) {
    const mapped = PURCHASE_TARGETS[action];
    if (!mapped) {
      throw new Error(
        `sbuilder: "${action}" is not a purchase action. Use "add_to_cart" or "buy_now" — ` +
          'those are the two the renderer draws a purchase control for.',
      );
    }
    const value = {
      id: PRODUCT_ACTION_BINDING_ID,
      source,
      field,
      target: { type: 'product', id: '', action: mapped },
    };
    // RESERVED ID, so a second call re-points the control instead of leaving two
    // purchase bindings on one button for the runtime to choose between.
    const at = node.bindings.findIndex((b) => b?.id === PRODUCT_ACTION_BINDING_ID);
    if (at >= 0) return [{ op: 'set', path: ['nodes', id, 'bindings', String(at)], value }];
    return [
      { op: 'insert', path: ['nodes', id, 'bindings'], index: node.bindings.length, value },
    ];
  }

  // A FIELD HAS ONE SOURCE. Appending left a text-dataset's seeded `bind-text`
  // (product.title) beside the new product.tags on the same boundText, for the
  // runtime to choose between. Replace it in place and keep its id, written as
  // this path writes a new one: the old `target` names the old source's kind.
  // The purchase binding is not a field binding and is left alone.
  const at = (node.bindings as Array<{ id?: string; field?: string }>).findIndex(
    (b) => b?.field === field && b.id !== PRODUCT_ACTION_BINDING_ID,
  );
  if (at >= 0) {
    const prev = node.bindings[at] as { id?: string };
    // And drop any LATER binding on the same field (TTG gap #62): the renderer
    // applies them in order and the last one wins, so replacing only the first
    // would leave the old source rendering. Highest index first, so each
    // `remove` addresses the list as it still stands.
    const extra = (node.bindings as Array<{ id?: string; field?: string }>)
      .map((b, i) => (i > at && b?.field === field && b.id !== PRODUCT_ACTION_BINDING_ID ? i : -1))
      .filter((i) => i >= 0)
      .reverse();
    return [
      {
        op: 'set',
        path: ['nodes', id, 'bindings', String(at)],
        value: { id: prev.id ?? randomBytes(6).toString('hex'), source, field },
      },
      ...extra.map((index) => ({ op: 'remove' as const, path: ['nodes', id, 'bindings'], index })),
    ];
  }
  return [
    {
      op: 'insert',
      path: ['nodes', id, 'bindings'],
      index: node.bindings.length,
      value: { id: randomBytes(6).toString('hex'), source, field },
    },
  ];
}

/**
 * Put a click action on a node, or take one off.
 *
 * THE ONE THING NO TOOL COULD DO. `NodeSpec` carries no `events`, `sb_set`
 * writes only style/config/specials, and `createNode` always minted `events: []`
 * — so `open_cart` could not be authored, and a site built from scratch had no
 * way to open its own cart drawer. `sb_review` reported that gap
 * (`cartTrigger`) and named a fix nothing could apply, which is the same shape
 * the purchase binding had before `sb_bind` grew `action`.
 *
 * A purchase is NOT here. `add_to_cart` and `buy_now` are absent from every
 * element's allow-list, and the button meta says why in as many words: neither
 * is a click action. The intent is the BINDING — `sb_bind` with `action` — and
 * the event is what happens alongside it.
 *
 * ONE ACTION PER TRIGGER, replaced in place. The platform stores a list, but a
 * second `click` on one node is two answers to one question, and picking between
 * them at runtime is the platform's business rather than an authoring choice.
 *
 * AND EVERY WRITE CARRIES THE `<a href>` PROJECTION WITH IT. `node.events` is
 * never read by a renderer — a sole navigation click is rendered from
 * `specials.href` and from nothing else, and `nodes.EventAttrs` emits no
 * `on:click` for one precisely because it assumes that href is there. Writing
 * the event alone therefore produced a control that renders, saves, publishes
 * and does nothing. See `domains/site/navhref.ts` for the measurement.
 */

export function setEvent(
  doc: PageDoc,
  id: string,
  trigger: string,
  action: string,
  payload?: Record<string, unknown>,
  guard?: GuardOpts,
): Patch[] {
  const node = doc.node(id) as unknown as {
    data: { type: string };
    events?: NodeEventLike[];
    bindings?: Array<{ id?: string }>;
    specials?: Record<string, unknown>;
  };
  soft(guard, () => refuseAppBlockInterior(doc, id, 'setting an event on'));
  const events = node.events ?? [];
  const at = events.findIndex((e) => e?.name === trigger);
  const purchaseBound = hasPurchaseBinding(node.bindings);
  // THE PROJECTION RIDES WITH EVERY WRITE, never as a separate step a caller
  // could forget — the whole defect was that the two could be apart. `next` is
  // the click list AFTER this write, because the href follows the list the node
  // will have and not the one it had.
  const project = (next: NodeEventLike[]): Patch[] =>
    hrefPatches(id, next, purchaseBound, node.specials);

  if (action === 'none') {
    if (at < 0) return [];
    const next = events.filter((_, i) => i !== at);
    return [
      { op: 'remove', path: ['nodes', id, 'events'], index: at },
      ...project(next),
    ];
  }

  const table = liveEventTable(doc.doc.nodes as never, id);
  if (!table) {
    throw new Error(
      `sbuilder: a ${node.data.type} declares no click actions, so an event on it would be ` +
        'stored and never fired. Elements that do: ' +
        Object.keys(ELEMENTS).filter((t) => ELEMENTS[t]?.events).join(', ') + '.',
    );
  }
  const allowed = table[trigger];
  if (!allowed) {
    throw new Error(
      `sbuilder: a ${node.data.type} offers no "${trigger}" trigger. It offers: ` +
        `${Object.keys(table).join(', ')}.`,
    );
  }
  if (!allowed.includes(action)) {
    const purchase = action === 'add_to_cart' || action === 'buy_now';
    throw new Error(
      `sbuilder: "${action}" is not an action a ${node.data.type} offers on ${trigger}. ` +
        (purchase
          ? 'A purchase is a BINDING, not a click action — use sb_bind with action:"' +
            action + '". '
          : '') +
        `Allowed: ${allowed.join(', ')}.`,
    );
  }

  // A NAVIGATION WITH NOWHERE TO GO. The renderer turns a sole go_to_url /
  // open_page click into `<a href>` from `payload.url` ALONE (navhref.ts) — an
  // `open_page` with only a page id projects nothing, since neither renderer
  // can resolve one — and a `popup` with no `payload.id` publishes a call with
  // no target that opens nothing. All three store, save and publish clean.
  const need = PAYLOAD_NEEDS[action];
  if (need) {
    const v = (payload ?? {})[need.key];
    if (typeof v !== 'string' || v === '') {
      soft(guard, () => {
        throw new Error(
          `sbuilder: "${action}" needs payload.${need.key} — without it the click ${need.why}. ` +
            `Expected payload: ${need.shape}.`,
        );
      });
    }
  }

  const value = { id: `ev_${action}`, name: trigger, action, payload: payload ?? {} };
  if (at >= 0) {
    const next = events.map((e, i) => (i === at ? value : e));
    return [
      { op: 'set', path: ['nodes', id, 'events', String(at)], value },
      ...project(next),
    ];
  }
  return [
    { op: 'insert', path: ['nodes', id, 'events'], index: events.length, value },
    ...project([...events, value]),
  ];
}

/**
 * The credential that opens the live-edit room.
 *
 * AN AGENT KEY NOW WORKS. `server/internal/server/realtime.go:44` gives a `wbk_`
 * bearer "the same door as a session", decided from the token's own shape, and
 * gates it on member.read through the key's DELEGATED principal — so the key
 * sees the room only if the member who minted it may, and only on the site the
 * key belongs to. This function used to refuse a key-only context outright,
 * which was true before agent keys landed and now turns away a working setup.
 *
 * The peer that appears on the canvas is then the KEY, not a person: the
 * platform returns `key.ID` and `key.Name` rather than the minter's name,
 * deliberately — an avatar borrowing a human's name would tell the room a person
 * is editing when a machine is. So the merchant sees the label they chose for
 * the key moving around the page.
 *
 * Still a GETTER, read per attempt: a session access token lives ~15 minutes and
 * rotates, and a captured string replays an expired token forever on every
 * reconnect — silently, because a rejected socket auth still fires `onopen`.
 */
export function liveTokenFor(ctx: ToolContext, siteId?: string): () => string {
  if (!ctx.session.loggedIn() && !ctx.apiKey) {
    throw new Error(
      'sbuilder: the live-edit room needs a credential. Call sb_login (or set SB_TOKEN) ' +
        'before sb_live_join.',
    );
  }
  // The same rule as every other call (tokenFor): the narrower key on ITS site,
  // the account login on any other — a key is refused by another site's room,
  // and a refused socket fails silently.
  return () => siteToken(ctx, siteId);
}

/**
 * Open the room and hand it to the page session.
 *
 * EXTRACTED so joining is not something an agent has to REMEMBER. `sb_live_join`
 * was opt-in and one call, which reads as cheap and is not: an agent that never
 * makes it builds an entire site the watching merchant cannot see happening —
 * no peer, no cursor, no element appearing as it lands. Nothing fails, so
 * nothing prompts the question, and the person who asked for an agent watches a
 * static canvas and concludes it is not working.
 *
 * Measured here: one session built 17 pages and 19 products over two hours with
 * an editor open beside it and never joined.
 *
 * `PageSession.ensureLive` calls this on the first page open, which is where
 * designing starts. The explicit tool stays, for a caller who wants to join a
 * different site or re-join after a drop.
 */
export function joinRoom(ctx: ToolContext, session: PageSession, siteId: string): void {
  const tokenFn = liveTokenFor(ctx, siteId);
  const wsBase = ctx.base.replace(/^http/, 'ws').replace(/\/$/, '');
  const socket = new RealtimeSocket(
    `${wsBase}/api/realtime/ws?site=${encodeURIComponent(siteId)}`,
    tokenFn,
    undefined,
    // A key never expires this way; a session renews near its end of life.
    keyServes(ctx, siteId) ? undefined : () => ctx.session.ensureFresh(),
  );
  const live = new LiveSession(socket, {
    onRemote: (patches) => session.applyRemote(patches),
    onDesync: (reason) => session.roomDesync(reason),
    onSource: (pageId, rev, peerId) => session.sourceSaved(pageId, rev, peerId),
    onMaster: (kind, id, op, rev) => session.masterSaved(kind, id, op, rev),
  });
  socket.connect();
  session.attachLive(live, siteId);
}

export function registerLiveTools(
  server: McpServer,
  ctx: ToolContext,
  session: PageSession,
): void {
  // The page session joins on its own at the first sb_page_open. Registered
  // here because this module owns the socket and the session must not import it.
  session.setLiveJoiner((siteId) => joinRoom(ctx, session, siteId));

  server.registerTool(
    'sb_live_join',
    {
      description:
        "Join the site's live-edit room as a visible peer: every write then appears in any open " +
          'editor as it happens. Always yields, so it is safe beside a human.\nExample: {}',
      inputSchema: { site_id: z.string().optional().describe('default: current site') },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    async ({ site_id: given }) => {
      const site_id = siteFor(ctx, given);
      joinRoom(ctx, session, site_id);
      return text({
        joined: site_id,
        note: 'Edits now publish to the room as they are made. Call sb_page_open next.',
      });
    },
  );

  server.registerTool(
    'sb_look',
    {
      description:
        "Save, render through the platform's own renderer, and return screenshots at desktop, " +
          'tablet and mobile widths, measured boxes for the bands and their children, and any ' +
          'layout defect measured on the render (overflow, overlap, unreadable text). node_id ' +
          'frames one element.\nExample: {"node_id":"sec_1"}',
      inputSchema: {
      widths: z.array(z.number().int().min(320).max(2560)).optional().describe('default [1440,768,390]'),
      with_boxes: z.boolean().optional().describe('measured boxes, default true'),
      box_depth: z
        .number()
        .int()
        .min(1)
        .max(8)
        .optional()
        .describe('default 2: bands and their children'),
      node_id: z
        .string()
        .optional()
        .describe('Frame just this node instead of the whole page'),
      url: z
        .string()
        .optional()
        .describe('Shoot this address instead of the draft preview — use the PUBLISHED storefront URL to see real store data'),
      format: z
        .enum(['jpeg', 'png'])
        .optional()
        .describe('default jpeg; png for exact colour'),
    },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    async ({ widths, with_boxes, box_depth, node_id, format, url }) => {
      if (url !== undefined) requireWebUrl(url);
      await session.save();
      const { siteId, pageId } = session.location();
      // THE DRAFT PREVIEW THREADS NO STORE DATA. `/_wb/preview` renders the
      // document with an empty scope, so every repeater falls back to its empty
      // state — a product grid looks broken there and is not. Judging a
      // data-driven page by a preview screenshot is how an agent spends an hour
      // fixing a page that was already right. Pass the PUBLISHED storefront
      // address as `url` to see the real thing; it is also the escape hatch when
      // the minted preview origin is unreachable, which a dev host with
      // STOREFRONT_BASE_DOMAIN set and no TLS is.
      const target = url ?? (await previewUrl(ctx, siteId, pageId));
      // The widths are shot in parallel inside one Chrome that stays open for
      // the process; `shoot` keeps them in `widths` order. The format changes
      // bytes and latency only — the client prices an image by its pixel size,
      // so jpeg and png cost the agent the same tokens.
      // FRAMING A NODE IN THE CART DRAWER MEANS OPENING THE DRAWER. A closed
      // overlay is translated off-screen, so the clip lands outside the image
      // and the shot fails with a Playwright error naming neither the overlay
      // nor the reason. `overlayRoot` answers for a node ANYWHERE inside one,
      // which is the case that matters: the caller frames the stepper or the
      // empty state, not the drawer root.
      //
      // BY TYPE AS WELL AS BY STAMP. `overlayRoot` answers the COMPOSITION
      // question — is this node inside a subtree the save strips — and a
      // `cart-drawer` authored straight into a page document carries no stamp
      // while parking itself off-screen exactly the same way. Measured: every
      // page of one storefront had one, so framing anything inside the drawer
      // opened nothing and the shot failed on the clip.
      const openOverlay = node_id
        ? (offscreenRootOf(session.current().doc, node_id) ?? undefined)
        : undefined;
      const shots = await shoot(target, {
        widths: widths ?? DEFAULT_WIDTHS,
        node: node_id,
        format,
        ...(openOverlay ? { open: openOverlay } : {}),
        // THE DRAFT IS GUARDED TOO: its address is the platform's, its content is not.
        // A `location.href` in a custom-code block walked the tab to localhost and the
        // shot brought that page back (measured; Chrome blocks only the iframe form).
        publicOnly: url !== undefined ? !localPlatform(ctx.base) : !(await platformIsPrivate(ctx.base)),
      });
      // The boxes feed the presence cursor as well as the agent's own reading.
      session.noteBoxes(shots[0]?.boxes ?? []);
      // The findings ride WITH the picture. Judging a page by eye and judging it
      // by rule are the same act, and separating them is how the second one gets
      // skipped.
      const doc = session.current().doc;
      // A `url` OF ANOTHER PAGE (TTG gap #80): the shot is that page, the open
      // document is not — so its review findings are not this picture's, and
      // the tree-aware layout checks would compare the wrong tree. "Is it the
      // open page" = one of the page's OWN bands (not shared chrome) rendered.
      const shotIds = new Set((shots[0]?.boxes ?? []).map((b) => b.id));
      const elsewhere = !!url && !pageChildren(doc).some((id) => !isSharedSection(doc, id) && shotIds.has(id));
      const review = elsewhere ? {} : reviewField(ctx, session.current());
      // Measured on the render, not read off the document — a card that spills
      // at 390px is invisible to every check that only reads the tree.
      // The overlay subtree, read off the OPEN DOCUMENT — the boxes come from
      // the render and carry no idea which node is a drawer.
      // The same widening: an unstamped drawer is off-screen by its own CSS,
      // and judging its geometry produced thirteen false off-canvas findings
      // per page on a site whose pages were correct.
      const skip = offscreenNodes(doc);
      // A framed look measures nothing — EXCEPT the overlay it opened, the one
      // surface no whole-page look ever shows open (TTG gap #60: a 400px drawer
      // on a 390px phone reported no layout). Judged alone: the page beneath is
      // what a whole-page look is for.
      const opened = openOverlay ? new Set(subtreeIds(doc, openOverlay)) : undefined;
      const visual = opened
        ? measure(shots, new Set([...skip].filter((id) => !opened.has(id))), doc).filter((f) => opened.has(f.nodeId))
        : node_id
          ? []
          : elsewhere
            ? measure(shots)
            : measure(shots, skip, doc);
      // TEXT ON A PICTURE IS NOT JUDGED for contrast (TTG gap #65) — say so once.
      const onPicture = shots.some((s) => s.boxes.some((b) => b.overImage));
      const contrastNote = onPicture
        ? ctx.notices.once(
            'contrast-picture',
            'Text over a background image, video or canvas is not contrast-checked (a picture has no ' +
              'one colour): look at it in the shot, and give it a scrim/veil or a text shadow if it ' +
              'does not read.',
          )
        : undefined;
      const layout = compactFindings(visual);
      const layoutNotice = visual.length > 0 ? ctx.notices.once('measure', MEASURE_NOTICE) : undefined;
      // The legend rides with the first look only; the shape does not change after.
      const fmt = with_boxes === false ? undefined : ctx.notices.once('boxes', BOXES_FORMAT);
      // Say it ONCE, and only when it can actually mislead: a page with no
      // store-driven element has nothing to be missing from the preview.
      const dataDriven = Object.values(session.current().doc.nodes).some((n) =>
        DATASET_TYPES.has((n as { data: { type: string } }).data.type),
      );
      // THIS NOTE USED TO SAY THE OPPOSITE, and it sent readers to fix a page
      // that was right. It claimed the draft preview "threads no store data:
      // every repeater renders its empty state there" — measured false: a home
      // page previewed four real products at their real prices, matching the
      // catalogue exactly. `ServePreview` runs RenderDraft → gather → assemble,
      // the SAME path as a published page, and the platform's own comment on it
      // says the result is "byte-identical to what publishing this source would
      // serve" (storefront.go:1260). The shoot path's own comment had already
      // recorded the observation — "identical content on screen (images, prices,
      // no empty states)" — while this note contradicted it.
      //
      // What the preview genuinely cannot do is resolve ONE RECORD from the URL:
      // ServePreview never runs entity routing (that lives in ServeHost), so an
      // entity TEMPLATE previews with nothing bound. That is the real caveat,
      // and it is the opposite population of pages from the one the old note
      // warned about.
      const previewNote =
        !url && dataDriven
          ? ctx.notices.once(
              'preview-scope',
              'This is the DRAFT PREVIEW. It renders through the same path as a published page, ' +
                'so repeaters DO show real store records — judge a list page from it. What it ' +
                'cannot do is resolve a single record from the address: on an ENTITY TEMPLATE ' +
                '(the product or category detail page) nothing is bound, so the title is blank, ' +
                'the price reads zero and a variant picker shows the element\'s seed options ' +
                '("Color / Size", "Red / S") rather than the product\'s own. That is the preview, ' +
                'not the page. Pass a published storefront URL as `url` to judge a template.',
            )
          : undefined;
      // A STILL PICTURE CANNOT SHOW A PINNED ELEMENT ENGAGING, and this is the
      // one tool a caller would expect to. `position: sticky` looks identical at
      // rest and while stuck — that is the whole reason the platform needs a
      // runtime class for it — so a page carrying a pinned node has a look this
      // tool is structurally unable to photograph, however many widths it shoots.
      //
      // Gated on the document actually carrying one, and said once, for the same
      // reason `preview_note` is: a directive that fires on pages it cannot
      // apply to is noise, and noise is what makes the real notes unread.
      const pinned = Object.values(session.current().doc.nodes).some((n) =>
        isPinnedNode(n as never),
      );
      const stuckNote = pinned
        ? ctx.notices.once(
            'stuck-scroll',
            'This page pins something (position sticky/fixed). A screenshot is ONE scroll ' +
              'position, so nothing here can show whether it engages or what it looks like ' +
              'once it does — the platform styles that moment through a class a runtime island ' +
              'toggles, "wb-stuck", and CSS alone cannot express it. To check: open the ' +
              'PUBLISHED page in a browser server (Playwright or Chrome DevTools MCP), scroll, ' +
              'and read classList for "wb-stuck". If it never appears, every stuck override on ' +
              'the page is stored and never painted.',
          )
        : undefined;
      // A SHOT IS EVIDENCE ABOUT A RENDERER, NEVER ABOUT THE CANVAS. Both the
      // draft preview and the published page come out of the GO renderer; the
      // editor canvas is a Vue store that loads the same draft through its own
      // gate and can disagree with the picture completely — `hydrate` discards
      // a document whose `root_node_id` names no node and shows an empty ROOT,
      // silently, on a document the renderer draws perfectly. So a green
      // screenshot here is compatible with a merchant opening the editor and
      // finding nothing. Said ONCE, like every other directive.
      const canvasNote = ctx.notices.once(
        'shot-not-canvas',
        'A screenshot is the GO RENDERER\'s answer — the draft preview and the published page ' +
          'both come from it. It is not evidence that the EDITOR CANVAS works: the editor ' +
          'loads the same draft through its own gate and silently shows an empty ROOT for a ' +
          'document whose root_node_id names no node, which the renderer draws without ' +
          'complaint. sb_page_state answers for the canvas.',
      );
      return images(shots.map((s) => ({ dataBase64: s.imageBase64, mimeType: s.mimeType })), {
        widths: shots.map((s) => s.width),
        ...(url ? { shot: url } : {}),
        ...(elsewhere
          ? { findings_note: `${url} is not the open page (none of its own sections rendered there), so the open page's review findings are not shown; only the measured layout is.` }
          : {}),
        ...(contrastNote ? { contrast_note: contrastNote } : {}),
        ...(previewNote ? { preview_note: previewNote } : {}),
        ...(canvasNote ? { canvas_note: canvasNote } : {}),
        ...(stuckNote ? { stuck_note: stuckNote } : {}),
        ...(node_id ? { framed: node_id } : {}),
        ...(with_boxes === false
          ? {}
          : {
              boxes: boxesForResponse(session.current().doc, shots[0]?.boxes ?? [], box_depth ?? 2, node_id),
              ...(fmt ? { boxes_format: fmt } : {}),
            }),
        ...review,
        ...(visual.length > 0
          ? {
              layout: layout.findings,
              layout_fixes: layout.fixes,
              ...(layoutNotice ? { layout_notice: layoutNotice } : {}),
            }
          : {}),
      });
    },
  );

  server.registerTool(
    'sb_media_list',
    {
      description:
        "The site's media library. Reuse an image before adding another." + '\nExample: {"search":"logo","limit":20}',
      inputSchema: {
      site_id: z.string().optional().describe('default: current site'),
      search: z.string().optional().describe('by file name'),
      media_type: z.string().optional().describe('e.g. "image"'),
      limit: z.number().int().min(1).max(200).optional().describe('page size'),
      offset: z.number().int().min(0).optional().describe('paging start'),
    },
      annotations: { readOnlyHint: true },
    },
    async ({ site_id: given, search, media_type, limit, offset }) =>
      text(
        projectList(
          await request({
          base: ctx.base,
          method: 'GET',
          path: `/api/sites/${encodeURIComponent(siteFor(ctx, given))}/media`,
          token: siteToken(ctx),
          query: { search, mediaType: media_type, limit, offset },
          fetchImpl: ctx.fetchImpl,
        }),
          'assets',
          MEDIA_FIELDS,
        ),
      ),
  );

  server.registerTool(
    'sb_media_upload',
    {
      description:
        'Put an image into the media library and get its URL back, ready for sb_set. Takes a ' +
          'local path, a URL, or a SEARCH: `query` returns real photographs with their own ' +
          'descriptions, then `pick` uploads. The only way to add an image.\nExample: {"query":"linen shirt flat lay","orientation":"square"}',
      inputSchema: {
      site_id: z.string().optional().describe('default: current site'),
      path: z.string().optional().describe('A file on this machine'),
      paths: z.array(z.string()).optional().describe('Several files; one failing does not stop the rest'),
      url: z.string().optional().describe('Fetched, then uploaded'),
      query: z.string().optional().describe('Search real photographs; read the descriptions, then pick'),
      orientation: z.enum(['landscape', 'portrait', 'square']).optional().describe('query: photo shape'),
      pick: z
        .union([z.number().int(), z.array(z.number().int())])
        .optional()
        .describe('Search result id to upload, or several ids'),
      name: z.string().optional().describe('stored file name'),
      folder_id: z.string().optional().describe('media folder'),
      dry_run: z.boolean().optional().describe('default true: preview only'),
    },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ site_id: given, path, paths, url, name, folder_id, query, orientation, pick, dry_run }) => {
      const site_id = siteFor(ctx, given);

      // A SEARCH IS NOT A GUESS, and the difference is the whole reason this is
      // two steps. Rule 7 records what a keyword glued into a URL returns —
      // `loremflickr` answered "kids,clothing" with a cat statue — and the fault
      // was never stock photography, it was that nobody looked. Every result
      // here carries what it actually SHOWS, so the caller reads the
      // descriptions and CHOOSES; uploading the first hit unread would rebuild
      // the cat statue with better plumbing.
      if (query) {
        let photos: StockPhoto[];
        try {
          photos = await searchStock(ctx, site_id, query, { perPage: 8, orientation });
        } catch (e) {
          if (e instanceof SearchUnavailable) {
            // NOT AN ERROR, AN INSTRUCTION. There is deliberately no fallback
            // provider here: one would put the very key the platform exists to
            // hold back into every install. An agent with a web search of its
            // own loses nothing — it finds a photograph and passes the URL, and
            // the platform fetches it server-side exactly as it would have.
            return text({
              search_unavailable: e.why,
              next: NO_SEARCH_NEXT,
            });
          }
          throw e;
        }
        // STOCKING A SITE IS WHY THIS TAKES SEVERAL. One search answers with
        // eight photographs and a gallery band wants six of them — and a site
        // this server has just built has an EMPTY library, so every picture
        // slot in every pattern is a sentence until somebody fills it. One
        // pick per call made that twelve round trips for one band, which is
        // how a correct rule becomes a rule nobody follows.
        //
        // It does NOT weaken rule 7. What that rule protects is that somebody
        // LOOKED: reading eight descriptions and choosing six is the same act
        // of choosing as reading eight and choosing one. What it forbids is
        // uploading a hit nobody read, and no `pick` still uploads nothing.
        const wanted = pick === undefined ? [] : Array.isArray(pick) ? pick : [pick];
        const chosen = wanted
          .map((id) => photos.find((p) => p.id === id))
          .filter((p): p is StockPhoto => p !== undefined);
        const absent = wanted.filter((id) => !photos.some((p) => p.id === id));
        // A PARTIAL PICK IS REFUSED WHOLE rather than half-uploaded. The caller
        // named a set; delivering some of it and reporting the rest as a note
        // leaves them to work out which slots they can still fill.
        if (chosen.length === 0 || absent.length > 0) {
          return text({
            ...(absent.length === 1 ? { no_such_pick: absent[0] } : {}),
            ...(absent.length > 1 ? { no_such_picks: absent } : {}),
            found: photos.map((p) => ({
              pick: p.id,
              shows: p.alt || '(the photographer left no description)',
              size: `${p.width}x${p.height}`,
              by: p.photographer,
            })),
            next:
              'Read what each one SHOWS, then re-call with pick:<id> and dry_run:false — or ' +
              'pick:[<id>,<id>,…] to take several in one call, which is what fills a gallery ' +
              "band. Each photo is uploaded into this site's own library, never hotlinked.",
            licence: ctx.notices.once(
              'stock_licence',
              'These are Pexels photographs: free for commercial use, with attribution ' +
                'appreciated rather than required, so a storefront can carry one without printing ' +
                'a credit line nobody asked for. The photographer comes back with each result if ' +
                'you want to credit anyway.',
            ),
          });
        }
        // ONE PICK KEEPS THE SHAPE IT HAS ALWAYS HAD. A caller that asked for
        // one photograph gets one answer about one photograph; only a caller
        // that asked for several is handed a list to read.
        const solo = chosen.length === 1 ? chosen[0] : undefined;
        if (dry_run !== false) {
          return text({
            dry_run: true,
            would_upload: solo ? solo.url : chosen.map((c) => c.url),
            shows: solo ? solo.alt : chosen.map((c) => c.alt),
            by: solo ? solo.photographer : chosen.map((c) => c.photographer),
            into: site_id,
            note: 'Nothing was sent. Re-call with dry_run:false to upload.',
          });
        }
        // NOT ATOMIC, AND IT MUST NOT PRETEND TO BE. Each photo is its own
        // upload, so the fifth failing does not un-upload the four that
        // landed — throwing here would leave the caller with four images in
        // the library, no idea which, and an error that names none of them.
        // The same reasoning `sb_import_site` records for its per-page report.
        const uploaded: Array<Record<string, unknown>> = [];
        const failed: Array<{ pick: number; why: string }> = [];
        for (const one of chosen) {
          try {
            const asset = await uploadMedia(ctx, site_id, {
              url: one.url,
              // THE DESCRIPTION BECOMES THE NAME, so the library is searchable
              // by what the photographs show and the alt on the page means
              // something. A caller-supplied name can only speak for ONE photo,
              // so it is honoured only when one was picked.
              name: (solo ? name : undefined) ?? one.alt ?? undefined,
              folderId: folder_id,
            });
            uploaded.push({
              asset,
              shows: one.alt,
              credit: { by: one.photographer, profile: one.photographer_url, photo: one.page_url },
            });
          } catch (e) {
            failed.push({ pick: one.id, why: (e as Error).message });
          }
        }
        if (solo) {
          const only = uploaded[0];
          if (!only) throw new Error(`sbuilder: ${failed[0]?.why ?? 'the upload failed'}`);
          const asset = only.asset as { url?: string };
          return text({
            asset,
            shows: solo.alt,
            credit: only.credit,
            next: asset.url
              ? `Use it: sb_set id "<node>", namespace specials, keys { "src": ${JSON.stringify(asset.url)} }`
              : 'Uploaded, but the server returned no url — read it back with sb_media_list.',
          });
        }
        return text({
          uploaded,
          ...(failed.length ? { failed } : {}),
          next:
            `${uploaded.length} in this site's library now. A layout pattern reads the library ` +
            'when it builds, so sb_template_use will put these into its picture slots — or set ' +
            'one on a node directly with sb_set namespace specials, keys { "src": "<url>" }.',
        });
      }

      // A CATALOGUE IS STOCKED IN ONE CALL, not thirty-one. Each file is its own
      // upload — and its own guardLocal — so one refused file is reported beside
      // the ones that landed rather than throwing away which did.
      if (paths?.length) {
        if (dry_run !== false) {
          return text({ dry_run: true, would_upload: paths, into: site_id, note: 'Nothing was sent. Re-call with dry_run:false to upload.' });
        }
        const uploaded: Array<Record<string, unknown>> = [];
        const failed: Array<{ path: string; why: string }> = [];
        for (const p of paths) {
          try {
            const a = (await uploadMedia(ctx, site_id, { path: p, folderId: folder_id })) as Record<string, unknown>;
            uploaded.push({ name: a.name, url: a.url, width: a.width, height: a.height });
          } catch (e) {
            failed.push({ path: p, why: (e as Error).message });
          }
        }
        return text({ uploaded, ...(failed.length ? { failed } : {}) });
      }
      if (!path && !url) {
        throw new Error('sbuilder: give sb_media_upload a path, paths, a url, or a query to search');
      }
      if (dry_run !== false) {
        return text({
          dry_run: true,
          would_upload: path ?? url,
          into: site_id,
          note: 'Nothing was sent. Re-call with dry_run:false to upload.',
        });
      }
      const asset = await uploadMedia(ctx, site_id, { path, url, name, folderId: folder_id });
      const font = (asset as { mediaType?: string }).mediaType === 'font';
      return text({
        asset,
        next: !asset.url
          ? 'Uploaded, but the server returned no url — read it back with sb_media_list.'
          : font
            ? `A font: give it a family — POST /api/sites/{siteId}/fonts {name, source:"upload"}, then PUT ` +
              `…/fonts/{groupId}/files {weight, url: ${JSON.stringify(asset.url)}, format, sizeBytes}, ` +
              'and use the family by NAME (settings fontFamily or a theme text style).'
            : `Use it: sb_set id "<node>", namespace specials, keys { "src": ${JSON.stringify(asset.url)} }`,
      });
    },
  );

  server.registerTool(
    'sb_event',
    {
      description:
        'Give a node a click action — open the cart, go to a page, open a pop-up. A purchase ' +
        'is not one: use sb_bind action.\nExample: {"id":"btn_1","action":"open_cart"}',
      inputSchema: {
        id: z.string().describe('node id'),
        action: z
          .string()
          .describe('An action this element allows, or "none" to clear. A wrong one is refused with the list'),
        trigger: z.string().optional().describe('Default "click"'),
        payload: z.record(z.string(), z.unknown()).optional().describe('action args, e.g. {pageId}'),
        dry_run: z.boolean().optional().describe('default true: preview only'),
        force: z.boolean().optional().describe('Override a render-inference guard'),
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ id, action, trigger, payload: given, dry_run, force }) => {
      const d = session.current();
      const guard: GuardOpts = { force, forced: [] };
      // A BARE PAGE ID IS ENOUGH (TTG gap #76): the page list has the url and
      // the label the editor's picker would write, so this composes them rather
      // than refusing and leaving the caller to build {linkType, id, label, url}.
      let payload = given;
      const pageRef = given?.pageId ?? given?.id;
      if (action === 'open_page' && typeof pageRef === 'string' && pageRef && !given?.url) {
        const listed = (await request({
          base: ctx.base,
          method: 'GET',
          path: `/api/sites/${encodeURIComponent(session.site())}/pages`,
          token: siteToken(ctx),
          fetchImpl: ctx.fetchImpl,
        }).catch(() => ({}))) as { pages?: Array<Record<string, unknown>> };
        const pg = (listed.pages ?? []).find((p) => p.id === pageRef);
        if (pg) {
          const { pageId: _drop, ...rest } = given ?? {};
          void _drop;
          payload = {
            ...rest,
            linkType: 'page',
            id: pageRef,
            label: typeof given?.label === 'string' ? given.label : String(pg.name ?? ''),
            url: pg.isHomepage || !pg.slug ? '/' : `/${String(pg.slug)}`,
          };
        }
      }
      const patches = setEvent(d, id, trigger ?? 'click', action, payload, guard);
      const forced = guard.forced!.length ? { forced: guard.forced } : {};
      if (dry_run !== false) {
        const refuse = session.wouldRefuse(patches);
        return text({ dry_run: true, patches, ...(refuse ? { would_refuse: refuse } : {}), ...forced });
      }
      await session.applyAndSave(patches);
      return text({ node: id, trigger: trigger ?? 'click', action, rev: d.rev, ...forced });
    },
  );

  server.registerTool(
    'sb_bind',
    {
      description:
        'Bind a node to real store data so the page shows actual products, not placeholder ' +
          'text. action makes a button a purchase control.\nExample: {"id":"txt_1","source":"product.title","field":"specials.text"}',
      inputSchema: {
      id: z.string().describe('node id'),
      source: z
        .string()
        .describe(
          // The full list GROWS with the platform and would push the tool list
          // over its budget on its own; the refusal carries every source, so an
          // unknown one costs one round trip and the schema stays small.
          `e.g. ${BINDING_SOURCES.slice(0, 4).join(', ')}; ${BINDING_SOURCES.length} in all, plus record.fld_<16 hex> / record.id for a Collections row; a wrong one is refused with the list`,
        ),
      field: z.string().describe('Where the value lands, always "specials.<key>"'),
      action: z
        .enum(['add_to_cart', 'buy_now'])
        .optional()
        .describe('Pass product.id + specials.boundProductId'),
      dry_run: z.boolean().optional().describe('default true: preview only'),
      force: z.boolean().optional().describe('Override a render-inference guard'),
    },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    async ({ id, source, field, action, dry_run, force }) => {
      const d = session.current();
      const guard: GuardOpts = { force, forced: [] };
      const patches = bindNode(d, id, source, field, action, guard);
      // The pattern says it COULD be a field; the collection says whether it IS
      // one in this row's scope. A read failure (401/403/404) is reported as the
      // platform said it, never as "unsupported" — and, like every soft guard,
      // `force` gets past it, recorded under `forced`.
      if (RECORD_SOURCE.test(source)) {
        const scope = recordScope((x) => (d.has(x) ? (d.node(x) as never) : undefined), id);
        const open = session.page();
        const site = siteFor(ctx, open?.siteId);
        const get = async (path: string) =>
          request({ base: ctx.base, method: 'GET', path: `/api/sites/${encodeURIComponent(site)}${path}`, token: siteToken(ctx), fetchImpl: ctx.fetchImpl });
        let withFields: Array<{ collectionId: string; fields: RecordFieldRow[] }> | undefined;
        try {
          // A RECORD DETAIL PAGE (web_builder #160) supplies its record outside any list:
          // the collections attached to it are the scope.
          if (!scope.length && open) {
            const links = (await get(
              `/page-links?pageId=${encodeURIComponent(open.pageId)}&linkType=recordCollection`,
            )) as { links?: Array<{ linkId?: string }> };
            for (const l of links.links ?? []) if (l.linkId) scope.push(l.linkId);
          }
          withFields = await Promise.all(
            scope.map(async (cid) => {
              if (!cid) return { collectionId: '(none set)', fields: [] as RecordFieldRow[] };
              const got = (await get(`/collections/${encodeURIComponent(cid)}/fields`)) as { fields?: RecordFieldRow[] };
              return { collectionId: cid, fields: got.fields ?? [] };
            }),
          );
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          soft(guard, () => {
            throw new Error(`sbuilder: could not read the fields to check "${source}" against: ${msg}`);
          });
        }
        // A REFERENCED record's field (contract §7.8): its target is a field of the
        // reference's refCollectionId, so that collection's fields are read too.
        const refFields: Record<string, RecordFieldRow[]> = {};
        const ref = parseRecordRefAxis(source.replace(/^record\.(?:money\.)?/, ''));
        const target = ref && withFields?.flatMap((s) => s.fields).find((f) => f.id === ref.ref)?.refCollectionId;
        if (target) {
          try {
            const got = (await get(`/collections/${encodeURIComponent(target)}/fields`)) as { fields?: RecordFieldRow[] };
            refFields[target] = got.fields ?? [];
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            soft(guard, () => {
              throw new Error(`sbuilder: could not read ${target}'s fields to check "${source}" against: ${msg}`);
            });
          }
        }
        if (withFields) {
          const fields = withFields;
          soft(guard, () => {
            const why = recordFieldProblem(source, fields, refFields);
            if (why) throw new Error(`sbuilder: ${why}`);
          });
          // record.url resolves only for a collection with an attached record page.
          const cid = scope[0];
          if (source === 'record.url' && cid) {
            let attached = true;
            try {
              await get(`/page-links/recordCollection/${encodeURIComponent(cid)}`);
            } catch (e) {
              if ((e as { status?: number }).status !== 404) throw e;
              attached = false;
            }
            soft(guard, () => {
              if (!attached) {
                throw new Error(
                  `sbuilder: collection ${cid} has no record detail page, so record.url is never emitted and the link ` +
                    'stays a plain button. Create a page of type "record", attach it with PUT ' +
                    `/api/sites/{siteId}/page-links/recordCollection/${cid} {pageId}, and publish it.`,
                );
              }
            });
          }
        }
      }
      const forced = guard.forced!.length ? { forced: guard.forced } : {};
      // A FALLBACK CHAIN COLLAPSED. ApplyBindings skips a source the context
      // lacks, so earlier bindings under a present-only one (product.summary,
      // tags, rating, record.*) render when it is absent. Replacing them all is
      // what a rebind asks for — and is said, since it can lose a fallback.
      const prior = action === undefined
        ? ((d.node(id) as unknown as { bindings?: Array<{ id?: string; field?: string; source?: string }> }).bindings ?? [])
            .filter((b) => b?.field === field && b.id !== PRODUCT_ACTION_BINDING_ID)
            .map((b) => b.source ?? '')
        : [];
      const collapsed = prior.length > 1
        ? {
            collapsed: prior,
            collapsed_note: (dry_run !== false ? ctx.notices.peek : ctx.notices.once).call(
              ctx.notices,
              'bind:collapsed',
              `${field} held a chain; the renderer shows the last source the context resolves, so an earlier one was ` +
                'a fallback for an entity without the later one. Now one binding — rebind each if the chain was wanted.',
            ),
          }
        : {};
      if (dry_run !== false) {
        const refuse = session.wouldRefuse(patches);
        return text({ dry_run: true, patches, ...(refuse ? { would_refuse: refuse } : {}), ...collapsed, ...forced });
      }
      await session.applyAndSave(patches);
      return text({ bound: id, source, field, ...(action ? { action } : {}), ...collapsed, rev: d.rev, ...forced });
    },
  );
}
