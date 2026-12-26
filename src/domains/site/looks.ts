import { fill } from './findings.js';
import type { Finding } from './review.js';

type LookNode = {
  data: { type: string; parent?: string | null; nodes?: string[] };
  config?: Config;
  bindings?: Array<{ source?: string }>;
  events?: Array<{ action?: string }>;
};

type Config = Record<string, unknown>;

/** The `look.*` fields a piece's own row carries (lookfeed.go, list-dataset/html.go). */
const PIECE_KEYS = new Set(['look.pinNumber', 'look.looseNumber', 'look.priceFrom', 'look.pieceSoldOut']);
/** Of those, the ones the look's card does not have. */
const PIECE_ONLY = new Set(['look.pinNumber', 'look.looseNumber', 'look.pieceSoldOut']);

const isLooks = (c?: Config): boolean => c?.datasetSource === 'look';
/** The renderer's `ReadsLookItems`: a PRODUCT list; the kind left on any other list is inert. */
const isPieces = (c?: Config): boolean =>
  c?.collectionType === 'look_items' && ['', 'product'].includes(String(c.datasetSource ?? ''));

/**
 * THE SHOPPABLE LOOK'S SILENT SHAPES. A look is supplied by ONE thing, the card of
 * a `list-dataset` with `datasetSource: "look"`; no page type and no pin supplies
 * it. Everything below saves, publishes and shows nothing (or buys nothing).
 *
 * The NEAREST list decides: each list hands its cards its own row in place of the
 * one around it (`Scope.ForItem`), so a product list inside a look has no look.
 */
export function lookFindings(nodes: Record<string, LookNode>, id: string): Finding[] {
  const n = nodes[id];
  const cfg = n.config ?? {};
  const type = n.data.type;
  /** The nearest list above this node: whose row it reads. */
  let host: Config | undefined;
  const seen = new Set<string>();
  for (let up = n.data.parent; up && nodes[up] && !host && !seen.has(up); up = nodes[up].data.parent) {
    seen.add(up);
    if (nodes[up].data.type === 'list-dataset') host = nodes[up].config ?? {};
  }
  const out: Finding[] = [];
  const say = (code: string, problem: string, key?: string): void => {
    out.push({ code, nodeId: id, type, problem, ...(key ? { key } : {}), fix: fill(code, { id, key: key ?? '' }) });
  };

  const sources = (n.bindings ?? []).map((b) => String(b?.source ?? '')).filter((s) => s.startsWith('look.'));
  if (isPieces(host)) {
    if (sources.some((s) => !PIECE_KEYS.has(s))) {
      say('look_no_card', 'A field of the look inside its list of pieces: there each card is one product, so nothing shows. Put it in the look\'s card, beside that list.');
    }
  } else if (sources.length && !isLooks(host)) {
    say('look_no_card', 'Bound to a look, but the nearest list above it is not a look list: the published page shows nothing here.');
  } else if (sources.some((s) => PIECE_ONLY.has(s))) {
    say('look_no_card', 'A piece number outside the look\'s list of pieces: only a piece\'s own card has one, so nothing shows.');
  }
  if (type === 'list-dataset' && isPieces(cfg) && !isLooks(host)) {
    say('look_no_card', 'A list of a look\'s pieces (collectionType "look_items") outside a look list\'s card has no look to read: it stays empty.');
  }
  if ((n.events ?? []).some((e) => e?.action === 'buy_look') && !isLooks(host)) {
    say(
      'look_no_card',
      isPieces(host)
        ? 'A "buy the look" button inside the list of pieces: it belongs to the look\'s card, beside that list, and publishes nothing here.'
        : 'A "buy the look" button outside a look list\'s card publishes no action: a click adds nothing to the cart.',
    );
  }

  // Under any other layout the pointer is a leftover (the editor keeps it) and the
  // block simply stays in the card.
  const panel = cfg.focusPanelId;
  if (type === 'list-dataset' && cfg.layout === 'focus' && typeof panel === 'string' && panel) {
    if (!nodes[n.data.nodes?.[0] ?? '']?.data.nodes?.includes(panel)) {
      say('focus_panel_dead', `config.focusPanelId "${panel}" is not a direct child of this list's card, so nothing is lifted out and each card is a column of everything.`);
    }
  }
  return out;
}

/** Does this page hold a list of looks? What decides whether the site's looks are worth reading. */
export const hasLookList = (nodes: Record<string, unknown>): boolean =>
  (Object.values(nodes) as LookNode[]).some((n) => n.data.type === 'list-dataset' && isLooks(n.config));

/**
 * What a page with a look list shows, given how many looks are published. Null when
 * there is nothing to say. Three is the platform's own bar for `focusLoop`.
 */
export function lookSupply(nodes: Record<string, unknown>, published: number): string | null {
  if (published === 0) {
    return 'This page has a look list and the site has no published look, so visitors see its empty state. Create them: POST /api/sites/{siteId}/looks, status "published".';
  }
  const focus = (Object.values(nodes) as LookNode[]).some(
    (n) => n.data.type === 'list-dataset' && isLooks(n.config) && n.config?.layout === 'focus',
  );
  if (!focus || published >= 3) return null;
  return `The site has ${published} published look${published > 1 ? 's' : ''}; a "focus" list needs three for a neighbour on each side and to go round. Publish more, or set config.layout "slide".`;
}
