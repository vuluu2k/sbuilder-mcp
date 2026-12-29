import type { Browser, Page } from 'playwright-core';
import { ChromeStalled, deadline, launchChrome, release, settleDom } from './shoot.js';
import { explainRefusal, guardedTab } from './egress.js';
import type { Captured } from '../domains/site/importmap.js';

/**
 * READ SOMEBODY ELSE'S PAGE, and hand back only what this platform can render.
 *
 * The reduction happens IN THE PAGE, not here, and that is the whole design: a
 * browser hands back arbitrary markup, this platform renders a fixed catalog,
 * and shipping the raw DOM across the boundary would mean doing the translation
 * against a structure nothing can test. What crosses is six kinds of node.
 *
 * It is a SEPARATE browser launch from `shoot.ts`'s. That module keeps one
 * browser for the life of the process because a vision loop shoots constantly;
 * an import happens once and should not hold a tab open afterwards, and sharing
 * the instance would couple a rare, slow, untrusted-page operation to the one
 * that has to stay at 400ms.
 *
 * UNTRUSTED INPUT. The page being read belongs to someone else: its scripts run
 * (they have to, or a client-rendered page captures as an empty shell), so the
 * launch is sandboxed to a fresh context with no storage of its own, and nothing
 * it returns is ever executed — the strings become node content and are escaped
 * by the platform's own renderer like any other authored text.
 */

/**
 * THE DOM, declared as narrowly as this file uses it.
 *
 * `shoot.ts` does the same and for the same reason: pulling `lib.dom` into the
 * compiler makes every browser global visible in SERVER code, where touching one
 * is a crash rather than a type error. The shim is the contract this file may
 * rely on, and nothing more.
 */
interface El {
  tagName: string;
  className: unknown;
  textContent: string | null;
  /**
   * VISIBLE text, which is what a coverage measure has to be made of.
   * `textContent` counts a hidden menu's every entry and a <script> body, so
   * measuring against it would call a correct import a failure on any site with
   * an off-canvas nav.
   */
  innerText?: string;
  children: ArrayLike<El>;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  querySelectorAll(selector: string): ArrayLike<El>;
  /** Read to pair a tab panel with its button by a shared data-* value. */
  attributes?: ArrayLike<{ name: string; value: string }>;
  getBoundingClientRect(): { width: number; height: number };
  contains(other: El): boolean;
}
declare const document: {
  title: string;
  body: El;
  querySelectorAll(selector: string): ArrayLike<El>;
};
declare const console: { error(...args: unknown[]): void };
declare function getComputedStyle(el: El): {
  display: string;
  alignItems: string;
  textAlign: string;
  visibility: string;
  opacity: string;
  backgroundColor: string;
  borderStyle: string;
  borderWidth: string;
  flexDirection: string;
  flexWrap: string;
  position: string;
  color: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  borderRadius: string;
  padding: string;
  gap: string;
};
declare const location: { href: string };

export interface CaptureResult {
  url: string;
  title: string;
  /**
   * The forms this page carried, which are NOT nodes here.
   *
   * A form on this platform lives in its own document — created, PUT back whole
   * and filled in by `sb_store action:"form"`, whose 17 templates carry field
   * `mapTo` values the server validates. Reproducing one from captured markup
   * would mean guessing that vocabulary, which is the guess the catalog exists
   * to remove. So the form is REPORTED rather than rebuilt: a contact page that
   * silently arrives with no way to contact anybody is the failure worth
   * avoiding, and naming the tool that makes one is the fix that works.
   */
  forms?: Array<{ fields: number; labels: string[] }>;
  /**
   * What the page says its own address is, when it says.
   *
   * `<link rel="canonical">` is how a site declares that several URLs are ONE
   * page, and it is not a rare flourish: modelcontextprotocol.io's home page
   * points at a dated docs path. Without it a crawl imports the same content
   * twice under two slugs and nothing in the plan looks wrong.
   */
  canonical?: string;
  sections: Captured[];
  /** What was skipped and why, so a thin capture explains itself. */
  skipped: Record<string, number>;
  /**
   * Per cent of the page's own text that survived the walk, once the text the
   * walk DECLINED — page chrome, `aria-hidden` content, an element judged
   * hidden, a `<nav>`, a form control, and more — is taken out of the
   * question. A decline is not a loss: it is the walk considering something
   * and choosing not to take it, and counting it against the result would
   * make a page that is mostly navigation, or that marks its own duplicates
   * `aria-hidden`, read as a failed import when it is a correct one.
   *
   * What still counts against it is the walk FAILING to reach real content —
   * a node budget exhausted partway down the page, a page read before it
   * finished building. Those stay in the denominator on purpose: this is the
   * one number a caller cannot work out for itself and cannot do without,
   * because settling is not failing, so a page captured mid-build returns a
   * small, correct-looking result with an empty `skipped` and no error
   * anywhere else. 100 when the page carries no text to measure against.
   */
  coverage: number;
}

/**
 * The in-page walk, as a string the browser evaluates.
 *
 * Written as one function rather than composed helpers because it is
 * serialized: anything it closes over does not exist on the other side.
 */
function capturePage(limits: { maxSections: number; maxImages: number; maxTextChars: number; maxNodes: number }): CaptureResult {
  // EVERY constant this function uses is declared INSIDE it. The body is
  // serialized and evaluated in the page, so a module-level `const` it closes
  // over is simply not there — caught the first time this ran against a real
  // page, as `ReferenceError: HEADINGS is not defined`, by which point the file
  // already carried a comment saying exactly that.
  const HEADINGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
  const taken = { images: 0, nodes: 0 };
  const skipped: Record<string, number> = {};
  // STRIPPED OF WHITESPACE, so every character count this function keeps is in
  // the same currency. Declared here — rather than beside its other use,
  // further down, where it used to live alone — because `skip` needs it: a
  // decline has to be measured in the units it is later subtracted in.
  const stripWs = (s: string): string => s.replace(/\s+/g, '');
  /**
   * A DECLINE IS NOT A LOSS, and `coverage`'s denominator used to treat every
   * one alike: page chrome was subtracted, and everything else the walk
   * turned away — `aria-hidden` content, an element it judged hidden, a
   * `<nav>`, a form control — read as content that went missing. It did not
   * go missing; the walk looked at it and decided, the same way it decides
   * about chrome.
   *
   * `DECLINED` is the set of reasons that ARE such a decision, and only those
   * subtract from the denominator below. A reason that means the walk ran out
   * of ROOM rather than ran out of interest — `over-node-limit`,
   * `over-section-limit`, `over-image-limit`, `text-too-long` — is
   * deliberately NOT in it: that text is real and reachable, the walk simply
   * did not get to it, and it must keep pulling the number down or a page
   * read before it finished building would look no different from one read
   * whole.
   *
   * Safe against double counting for the same reason `pageChromeRoots` is:
   * every reason in this set is a point in `walk` that returns immediately
   * with no further recursion into `el`'s children, so `el`'s own `innerText`
   * is the whole declined subtree, counted once.
   */
  // `NAV`, `SELECT` and `TEXTAREA` are NOT in this set, even though the walk
  // declines all three unconditionally. They are handled below instead, by
  // `ignoredTextRoots` — a document-wide query, run once, that catches every
  // instance whether the walk ever visits it or not. Leaving them in
  // `DECLINED` as well would double-subtract the ones the walk DOES visit.
  const DECLINED = new Set([
    'aria-hidden', 'hidden', 'input', 'form',
    'script', 'style', 'noscript', 'template', 'canvas', 'path', 'svg',
  ]);
  let declinedChars = 0;
  const skip = (why: string, el?: El): void => {
    skipped[why] = (skipped[why] ?? 0) + 1;
    if (el && DECLINED.has(why)) {
      declinedChars += stripWs(el.innerText ?? el.textContent ?? '').length;
    }
  };
  const here = location.href;

  const visible = (el: El): boolean => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return true;
    // A ZERO BOX MEANS "HIDDEN" ONLY FOR AN ELEMENT THAT SIZES ITSELF FROM ITS
    // CONTENT. A `<video>` sizes itself from its MEDIA, and a `poster` is what
    // it measures before any media loads — so a video whose poster has not
    // resolved measures 0×0 while being perfectly present, and Chrome only
    // falls back to 300×150 once that load has actually failed.
    //
    // MEASURED: `<video src poster>` with no explicit width/height was dropped
    // with nothing but a `hidden` count, while the identical element carrying
    // `width`/`height` — or carrying NO poster — came through. So the one video
    // most worth importing, the one with a still frame on it, was the one that
    // disappeared, and only on the pages slow enough for the race to be lost.
    //
    // Narrow on purpose: a `<video>` alone, and only when it names something to
    // play or to show. An empty `<video></video>` is a genuinely empty box and
    // goes on being skipped.
    return el.tagName === 'VIDEO' && !!(el.getAttribute('src') || el.getAttribute('poster'));
  };

  const clean = (s: string | null): string => (s ?? '').replace(/\s+/g, ' ').trim();

  // ABSOLUTE where it can be, RAW where it cannot. `new URL(rel, base)` throws
  // when the base is not hierarchical — a `data:` page is the case that reaches
  // this — and a throw inside `evaluate` kills the whole capture rather than one
  // link. A relative href that survives as-is is a link this site cannot follow;
  // a capture that died is a page nobody imported.
  const abs = (v: string): string => {
    try {
      return new URL(v, here).href;
    } catch {
      return v;
    }
  };

  // A link is a BUTTON when it looks like one: a class saying so, or a short
  // label in a box with a background. Everything else is prose with a link in
  // it, and turning those into buttons produces a page of buttons.
  const looksLikeButton = (el: El): boolean => {
    const t = clean(el.textContent);
    if (t.length === 0 || t.length > 32) return false;
    const cls = typeof el.className === 'string' ? el.className.toLowerCase() : '';
    if (/\b(btn|button|cta)\b/.test(cls)) return true;
    // A SHORT BLOCK-LEVEL LINK IS USUALLY NAVIGATION, not a call to action. The
    // rule used to stop at "not inline" and a documentation sidebar came back as
    // 38 buttons — a page of pink pills where the source had a list of links.
    // A real CTA is PAINTED: it has a fill or a border. Nav links have neither.
    const cs = getComputedStyle(el);
    const filled = cs.backgroundColor !== '' &&
      cs.backgroundColor !== 'transparent' &&
      !cs.backgroundColor.startsWith('rgba(0, 0, 0, 0)');
    // A BORDER NEEDS WIDTH, not just a style. Tailwind's preflight sets
    // `border-style: solid; border-width: 0` on every element, so "has a border
    // style" is true of an entire site built with it — which is how a
    // documentation sidebar came back as 38 buttons even after the first fix.
    const bordered =
      cs.borderStyle !== '' && cs.borderStyle !== 'none' && parseFloat(cs.borderWidth || '0') > 0;
    return cs.display !== 'inline' && (filled || bordered);
  };

  // IFRAME IS NOT HERE ANY MORE. It was, and it took every embedded video, every
  // map and every audio player with it — silently, as a skip count. The platform
  // has `video`, `youtube`, `vimeo`, `soundcloud` and `google-map`; a hero video
  // and a contact page's map are ordinary things to import, and they were the
  // one kind of content that could not survive the trip at all.
  const IGNORE = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'PATH', 'CANVAS',
    // FORM is NOT here: its own branch below records it before returning
    // nothing, so a contact page says it had one. The CONTROLS stay ignored —
    // a stray input outside a form is chrome, and the fields of a form that IS
    // reported are counted there rather than walked into.
    //
    // BUTTON IS NOT HERE EITHER, AND USED TO BE — filed with the form controls,
    // on the reasoning that fits `input` and does not fit it. A `<button>` with
    // words in it is a CALL TO ACTION, which on a shop is the most important
    // interactive thing on the page: MEASURED on ttgshop.vn, 27 of them dropped
    // in one capture, every "Mua ngay" and "Thêm vào giỏ" among them. A button
    // that really is a form control is unreachable anyway — the FORM branch
    // returns without walking its children — so the only ones this reaches are
    // the ones a reader would press.
    'NAV', 'INPUT', 'SELECT', 'TEXTAREA',
  ]);
  const forms: Array<{ fields: number; labels: string[] }> = [];

  /** The provider and id behind an embed URL, or null if this platform has no element for it. */
  const embedOf = (raw: string): { provider: string; videoId?: string; src?: string } | null => {
    const u = raw.split('?')[0];
    let m = /(?:youtube(?:-nocookie)?\.com\/(?:embed|v|shorts)\/|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(u);
    if (m) return { provider: 'youtube', videoId: m[1] };
    m = /player\.vimeo\.com\/video\/(\d+)/.exec(u);
    if (m) return { provider: 'vimeo', videoId: m[1] };
    // ANCHORED: these two keep the whole address, and `javascript:…//google.com/maps/embed` matched.
    if (/^(?:https?:)?\/\/(?:www\.|maps\.)?google\.[a-z.]+\/maps?\/embed/.test(u)) {
      return { provider: 'map', src: raw };
    }
    if (/^(?:https?:)?\/\/w\.soundcloud\.com\/player/.test(u)) return { provider: 'soundcloud', src: raw };
    return null;
  };

  /**
   * The renderable content under one section, AS A TREE.
   *
   * It used to return a flat list, and flatness was the biggest thing an import
   * lost. A source's three-column feature row came back as three stacked blocks;
   * a card — image, heading, copy, button — came back as four siblings with
   * nothing saying they belonged together. Everything a reader understands from
   * the ARRANGEMENT was thrown away, and no amount of correct colour brings it
   * back.
   *
   * So a container that actually lays its children out — `display:flex` or
   * `grid` — and has two or more of them that produced something becomes a
   * GROUP carrying its direction. Anything else flattens, because a `<div>` that
   * merely wraps is not a design decision and reproducing it would nest the
   * result ten deep for nothing.
   */
  // THE SOURCE'S OWN HEADER AND FOOTER ARE NEVER WANTED. The target site has its
  // own, as shared globals, and importing somebody else's navigation onto a
  // storefront is a second menu pointing at a different website.
  //
  // NOT NAMED `chrome`: that is a BROWSER GLOBAL (the extension API), so a
  // `const chrome` declared in a nested scope left every OTHER scope resolving
  // the name to `window.chrome` — `chrome.has is not a function`, thrown inside
  // `evaluate`, which kills the whole capture. The same shape as the closure
  // trap this file already carries, reached from the opposite direction.
  //
  // PAGE-LEVEL, BY THE SPEC'S OWN DEFINITION rather than by depth. This used to
  // ask whether the element was a DIRECT child of `<body>`, which almost no real
  // site satisfies — one wrapper div is enough — so blender.org's footer came
  // through as eleven sections of link columns and the page a merchant asked for
  // was its site map. `<header>` and `<footer>` belong to their nearest
  // SECTIONING ancestor (article, aside, nav, section), so one with none of
  // those above it is the page's, however deeply it is wrapped; one inside an
  // `<article>` is that article's byline, and one inside a `<section>` is the
  // hero the old comment was right to protect. `<main>` is not sectioning
  // content, so it does not shield a footer.
  // A COLLAPSED `<details>` MEASURES AS ZERO, so its body would read as hidden and
  // an FAQ would import as a list of questions with no answers. The source's
  // collapsed state is not content — this platform's accordion has its own
  // `openItems` — so every one is opened before anything is measured. The page is
  // a throwaway tab that is closed straight after.
  for (const d of Array.from(document.querySelectorAll('details'))) d.setAttribute('open', '');

  // A TAB PANEL THAT IS NOT THE OPEN ONE MEASURES AS ZERO, and on a shop that
  // is most of the page.
  //
  // Same principle as the `<details>` pass above and the same sentence decides
  // it: the source's collapsed state is not content. MEASURED on ttgshop.vn —
  // a homepage that lays its catalogue out in tabs (PC GAMING, WORKSTATION,
  // AMD, MINI, …) — 73% of the page's own text was in panels carrying
  // `display:none`, so the import kept one tab's products and silently dropped
  // every other tab: product names, prices, discounts, stock. Nothing reported
  // it, because a hidden element is indistinguishable from an absent one once
  // it has been skipped.
  //
  // REVEALED BY THE SHAPE OF A PANEL SET, never by unhiding what is hidden. A
  // `display:none` element with no visible SIBLING is a modal, a drop-down, an
  // off-canvas menu or a mobile-only copy of a desktop bar — showing those is
  // how an import grows a navigation drawer in the middle of a page. What marks
  // a panel is that it sits beside a peer of the same kind that IS shown: one
  // tab open, the rest waiting. So the reveal needs a visible sibling, real
  // content of its own, and a parent that is not page chrome.
  //
  // The display value is COPIED from that visible sibling rather than forced to
  // `block`: a flex row of cards revealed as a block would stack, and the walk
  // reads `display` to decide what is a row.
  const revealPanels = (): void => {
    const parents = new Set<El>();
    for (const el of Array.from(document.querySelectorAll('[style*="display"], .hidden, [hidden], [aria-hidden]'))) {
      const p = (el as { parentElement?: El | null }).parentElement;
      if (p) parents.add(p);
    }
    // Any container can hold a panel set; the attribute scan above only finds
    // the common spellings, so the sweep below is over every parent of more
    // than one element, bounded by the document itself.
    for (const el of Array.from(document.querySelectorAll('*'))) {
      if (el.children.length > 1) parents.add(el);
    }
    for (const parent of parents) {
      if (inPageChrome(parent)) continue;
      const kids = Array.from(parent.children);
      if (kids.length < 2) continue;
      // A VISIBLE PEER IS NOT ENOUGH, and the first version of this stopped
      // there — which reveals every hidden thing on the page, because anything
      // in a content flow has visible siblings. A pinned test caught it: a
      // `<p style="display:none">` beside a visible paragraph came back as
      // content, and that `<p>` is hidden because its author hid it.
      //
      // A PANEL IS A CONTAINER THAT MATCHES ITS PEER. Same tag as a sibling
      // that IS shown, and children of its own — which is what a tab body, a
      // carousel track or a filtered grid always is, and what a hidden
      // paragraph, a stray span and an empty slot never are.
      const shownByTag: Record<string, string> = {};
      const hidden: El[] = [];
      for (const k of kids) {
        const cs = getComputedStyle(k);
        const r = k.getBoundingClientRect();
        if (cs.display === 'none') hidden.push(k);
        else if (!shownByTag[k.tagName] && r.width > 0 && r.height > 0) {
          shownByTag[k.tagName] = cs.display;
        }
      }
      if (!hidden.length) continue;
      // STAMPED WHILE WE STILL KNOW. Once revealed, a panel is indistinguishable
      // from an ordinary visible child, so the split is recorded here — and
      // ONLY the ones that were actually hidden. A first version stamped every
      // child that shared a tag with a visible peer, which swept in the BUTTON
      // ROW itself: it is a `<div>` with children like the panels are, so the
      // tab came out with its own controls as one of its panes.
      let stamped = 0;
      for (const k of hidden) {
        if (!shownByTag[k.tagName] || k.children.length === 0) continue;
        k.setAttribute('data-sb-panel', '');
        stamped += 1;
      }
      if (stamped >= 1) parent.setAttribute('data-sb-panelset', '');
      for (const k of hidden) {
        // Real content only — an empty slot or a script-filled placeholder is
        // not a panel worth showing, and revealing it costs a skip either way.
        // Low floor on purpose: a panel whose whole content is a price —
        // "1.490.000 VNĐ", thirteen characters — is exactly the panel a shop
        // hides, and a threshold tuned for prose skipped it.
        const shownDisplay = shownByTag[k.tagName];
        if (!shownDisplay || k.children.length === 0) continue;
        const holds = clean(k.textContent).length > 2 || k.querySelectorAll('img').length > 0;
        if (!holds) continue;
        const was = k.getAttribute('style') ?? '';
        k.setAttribute('style', `${was};display:${shownDisplay} !important`);
      }
    }
  };


  /**
   * What the page CALLS this icon, in its own words. A candidate, never a verdict.
   *
   * Four places a real page says it, in falling order of how much it means:
   * a sprite reference names the icon outright; an `aria-label` or `<title>` is
   * what a screen reader is told; a class is the icon set's own id. The mapper
   * decides whether this platform has one by that name — nothing in the page can
   * answer that.
   */
  /**
   * THE REAL FILE, wherever the page put it — and on a shop that is almost never
   * `src`.
   *
   * MEASURED on ttgshop.vn: 100 images, and 84 of them carry `data-src` with no
   * `src` at all. Those 84 are the PRODUCT PHOTOS. Reading `src` alone imported
   * a shop with a sixth of its pictures and reported the rest as
   * `image-without-src`, which reads like the page's fault rather than ours.
   *
   * Lazy loading is not an edge case, it is how the web ships images: every
   * mainstream loader (lazysizes, lozad, and most CMS themes) parks the URL in a
   * data attribute and fills `src` only when the image nears the viewport — and
   * a full-page screenshot does not scroll, which is the same reason `sb_look`
   * walks the page before it fires.
   *
   * `srcset` is read for its LARGEST candidate rather than its first: the
   * platform re-encodes what it is given, so handing it the 350w thumbnail when
   * the page also offers 1400w throws away detail nothing can recover. A
   * `data:` URI is refused wherever it appears — it is the 1x1 placeholder the
   * loader is displaying until the real one arrives, which is precisely the
   * placeholder this import must not ship.
   */
  /**
   * The SOURCE'S OWN text alignment, and only when it is not the default.
   *
   * A hero that centres its copy is making a decision; a copy that left-aligns
   * it is not the same band. `start`/`left` is the browser's answer and saying
   * it out loud would put a value on every imported paragraph for nothing —
   * and worse, would override the target page's own centred preset with a
   * literal.
   */
  const alignOf = (el: El): { textAlign?: 'center' | 'right' } => {
    const a = getComputedStyle(el).textAlign;
    if (a === 'center') return { textAlign: 'center' };
    if (a === 'right' || a === 'end') return { textAlign: 'right' };
    return {};
  };

  // WHAT THE SOURCE ACTUALLY PAINTED, as raw computed values — an observation
  // for Task 2's clustering, never a decision this file makes itself. EVERY
  // value here is computed in-page. This function is serialized; a
  // module-scope constant it closed over would not exist on the other side.
  const sampleOf = (el: El): Record<string, string> => {
    const cs = getComputedStyle(el);
    const out: Record<string, string> = {};
    const put = (k: string, v: string): void => {
      // `transparent` and the UA's own zero values say nothing about the
      // design, and carrying them would put a fake sample into the clustering.
      if (v && v !== 'none' && v !== 'normal' && v !== 'rgba(0, 0, 0, 0)' && v !== '0px') out[k] = v;
    };
    put('color', cs.color);
    put('backgroundColor', cs.backgroundColor);
    put('fontFamily', cs.fontFamily);
    put('fontSize', cs.fontSize);
    put('fontWeight', cs.fontWeight);
    put('lineHeight', cs.lineHeight);
    put('borderRadius', cs.borderRadius);
    put('padding', cs.padding);
    put('gap', cs.gap);
    return out;
  };
  const sampleFor = (el: El): { sample?: Record<string, string> } => {
    const s = sampleOf(el);
    return Object.keys(s).length > 0 ? { sample: s } : {};
  };

  const LAZY_SRC = ['data-src', 'data-original', 'data-lazy-src', 'data-lazy', 'data-echo', 'data-url'];
  const widest = (srcset: string): string => {
    let best = '';
    let bestW = -1;
    for (const part of srcset.split(',')) {
      const bits = part.trim().split(/\s+/);
      if (!bits[0]) continue;
      const w = /^([0-9]+)w$/.exec(bits[1] ?? '');
      const n = w ? Number(w[1]) : 0;
      if (n >= bestW) {
        bestW = n;
        best = bits[0];
      }
    }
    return best;
  };
  const realSrc = (el: El): string => {
    const direct = el.getAttribute('src');
    if (direct && !direct.startsWith('data:')) return direct;
    for (const a of LAZY_SRC) {
      const v = el.getAttribute(a);
      if (v && !v.startsWith('data:')) return v;
    }
    for (const a of ['srcset', 'data-srcset']) {
      const v = el.getAttribute(a);
      if (v) {
        const w = widest(v);
        if (w && !w.startsWith('data:')) return w;
      }
    }
    return '';
  };

  const iconName = (el: El): string => {
    const use = Array.from(el.querySelectorAll('use'))[0];
    const ref = use ? use.getAttribute('href') ?? use.getAttribute('xlink:href') : null;
    if (ref && ref.charAt(0) === '#' && ref.length > 1) return ref.slice(1);
    const label = clean(el.getAttribute('aria-label'));
    if (label) return label;
    const title = Array.from(el.querySelectorAll('title'))[0];
    const titled = title ? clean(title.textContent) : '';
    if (titled) return titled;
    const dataIcon = clean(el.getAttribute('data-icon'));
    if (dataIcon) return dataIcon;
    // A class list holds a pile of layout/utility classes and, IF the icon
    // library stamps one, the set's own id. Ranking by LENGTH — the original
    // rule here — was wrong: a utility framework's classes are routinely
    // LONGER than an icon id, not shorter. MEASURED on
    // modelcontextprotocol.io: the length rule picked
    // ["shrink-0", "text-current", "text-current"] off that page's four
    // icons — plain Tailwind utilities, none of which the mapper could ever
    // build. And it is not merely a miss: running ten plausible class tokens
    // through the mapper's lookup found six of ten resolve to a REAL icon
    // (arrow-right, arrow-left, search-line, menu-fold, user-add,
    // shopping-cart, close-circle all land) — so a class naming a wrapper's
    // purpose or a layout role, not the glyph, can become a CONFIDENT WRONG
    // icon, which this platform's own rule treats as worse than none.
    //
    // So a token is a candidate only when it carries a prefix a real icon
    // set actually stamps — RemixIcon `ri-`, Font Awesome `fa-`/`fas-`/
    // `far-`/`fal-`/`fab-`/`fad-`, Bootstrap Icons `bi-`, Lucide `lucide-`,
    // Material Design Icons `mdi-`, Feather `feather-`, Ionicons `ion-`, and
    // the generic icon-font convention `icon-`/`icons-` (Fontello, IcoMoon
    // ship exactly that prefix, and no utility framework seen here claims
    // it) — the same prefixes the mapper's own lookup already strips before
    // matching. No utility framework uses any of these as a prefix, so
    // requiring one costs nothing on a page that has a real icon set and
    // drops nothing but noise on one that does not. Ranked by length only
    // AMONG prefixed tokens, which is now just a tie-break rather than the
    // whole rule.
    // `getAttribute('class')`, NOT `className`: on an SVG element the property is
    // an SVGAnimatedString, so `String(el.className)` is the literal
    // "[object SVGAnimatedString]" and every class-named icon went unrecognised.
    const ICON_CLASS_PREFIX = /^(?:ri|fa[srlbd]?|lucide|bi|feather|icons?|material|mdi|ion|hero)[-_]/i;
    let best = '';
    for (const w of (el.getAttribute('class') ?? '').split(/\s+/)) {
      if (ICON_CLASS_PREFIX.test(w) && w.length > best.length) best = w;
    }
    return best;
  };

  const sectioning = Array.from(document.querySelectorAll('article, section, aside, nav'));
  // A CLASS NAME IS EVIDENCE FOR A FOOTER AND NOT FOR A HEADER, and the
  // asymmetry is the whole point. blender.org marks its site map
  // `<div class="footer-navigation">` — no `<footer>` tag anywhere near it — so
  // the spec rule alone let eleven sections of somebody else's links through as
  // the page a merchant asked for. The same trick on the header side would eat
  // HEROES: blender's own first band is `<div class="hero header-size-large">`,
  // and losing the first thing on a landing page costs more than a stray footer.
  // A header is caught by its tag or its ARIA role, and its links are `<nav>`,
  // which is ignored already.
  //
  // The token must START with `footer` (footer, footer-note, footer__inner) so
  // `card-footer` inside an ordinary div is not swept up with it.
  const footerish = (el: El): boolean => {
    const words = `${el.getAttribute('id') ?? ''} ${el.getAttribute('class') ?? ''}`.toLowerCase();
    for (const w of words.split(/[\s]+/)) {
      if (!w) continue;
      if (w === 'colophon' || w === 'site-footer' || w === 'page-footer') return true;
      if (w === 'footer' || w.indexOf('footer-') === 0 || w.indexOf('footer_') === 0) return true;
    }
    return false;
  };
  const pageChromeRoots: El[] = [];
  const chromeCandidates = Array.from(
    document.querySelectorAll('header, footer, [role="banner"], [role="contentinfo"], [class*="footer"], [id*="footer"]'),
  );
  for (const el of chromeCandidates) {
    const role = el.getAttribute('role');
    const isChrome =
      el.tagName === 'HEADER' ||
      el.tagName === 'FOOTER' ||
      role === 'banner' ||
      role === 'contentinfo' ||
      footerish(el);
    if (!isChrome) continue;
    if (sectioning.some((sec) => sec !== el && sec.contains(el))) continue;
    // A NESTED ONE ADDS NOTHING: the outer root already covers it, and keeping
    // both makes the containment test scan the same subtree twice.
    if (pageChromeRoots.some((c) => c.contains(el))) continue;
    pageChromeRoots.push(el);
  }
  // INSIDE the chrome, not equal to it. A real footer holds `<section>`s, and
  // the candidate walk deliberately takes the INNERMOST sections — so on
  // blender.org the candidates were the footer's own link columns, none of which
  // IS the footer, and eleven sections of somebody else's site map came through
  // as the page. Asking about containment is the same question the candidate
  // list already answers for nesting.
  const inPageChrome = (el: El): boolean =>
    pageChromeRoots.some((c) => c === el || c.contains(el));

  // TEXT THE WALK CAN NEVER TAKE, EVEN WHEN IT NEVER VISITS THE ELEMENT AT
  // ALL. `declinedChars` above only subtracts a decline the walk actually
  // MADE — it runs inside `walk`, so an element the walk never reaches
  // because it sits outside every section candidate AND outside
  // `pageChromeRoots` contributes nothing to it. MEASURED on rust-lang.org: a
  // bare top-level `<nav>` — not inside a `<header>`, so `inPageChrome`
  // correctly does not call it chrome, and not inside `main > section,
  // body > section, section, main > div` either, so the candidate scan never
  // reaches it — sat in `body.innerText` as 180 uncounted characters with an
  // EMPTY `skipped`, because nothing ever visited it to decline it. That is a
  // third kind of gap, distinct from both a decline and a budget failure: not
  // considered and rejected, simply never looked at.
  //
  // The walk's own `IGNORE` set already says which tags it will NEVER keep
  // regardless of where they sit, so summing THEIR text the same way
  // `chromeChars` sums `pageChromeRoots` closes this without waiting for a
  // visit that may never happen. Not every member of `IGNORE` earns a query
  // here: `SCRIPT`, `STYLE`, `NOSCRIPT` and `TEMPLATE` are never rendered (a
  // `<template>`'s content is not even in this tree — `querySelectorAll`
  // cannot reach into it), `CANVAS` and `PATH` carry no prose on any page
  // this file has measured, `INPUT` is a void element with no children and
  // so no text at all, and `SVG` is handled by its own branch above the
  // `IGNORE` check and — when the walk does reach one — accounted for through
  // `declinedChars` already. `NAV`, `SELECT` and `TEXTAREA` are the three
  // that actually carry text worth taking out: a nav's own links, a
  // `<select>`'s `<option>` text (rust-lang.org's own case names one: a
  // language switcher whose options still surface through `innerText` even
  // though the control itself shows only one at a time), a `<textarea>`'s
  // filled-in content.
  const ignoredTextRoots: El[] = [];
  // ANY DECLINE THAT SWALLOWS A WHOLE SUBTREE, computed the same way and at
  // the same time as `pageChromeRoots` — statically, before the walk runs —
  // rather than by asking the walk what it did. A `<form>` or an
  // `aria-hidden` block both return without recursing into their children
  // the moment the walk visits them (`skip('form', …)` / `skip('aria-hidden',
  // …)`), so `declinedChars` already carries the WHOLE subtree's text,
  // `<select>`/`<textarea>`/`<nav>` included, the moment either ancestor IS
  // visited — and this scan has no way to know in advance whether it will
  // be. Excluding anything nested under one here is what keeps the two
  // mechanisms from ever pricing the same characters twice.
  const declineAncestors = Array.from(document.querySelectorAll('form, [aria-hidden="true"]'));
  for (const el of Array.from(document.querySelectorAll('nav, select, textarea'))) {
    // INSIDE CHROME IS ALREADY SUBTRACTED, by `chromeChars` below — a nav
    // inside a `<header>` is counted once there and must not be counted
    // again here.
    if (inPageChrome(el)) continue;
    if (declineAncestors.some((d) => d.contains(el))) continue;
    // INSIDE ANOTHER IGNORED ROOT — a `<select>` inside a `<nav>` menu — is
    // the same hazard `pageChromeRoots` already guards against, and the same
    // fix applies: test against roots ADDED SO FAR ONLY, which is safe
    // because `querySelectorAll` returns matches in DOCUMENT ORDER, so a
    // parent is always pushed before any descendant that also matches.
    if (ignoredTextRoots.some((c) => c.contains(el))) continue;
    ignoredTextRoots.push(el);
  }
  let ignoredTextChars = 0;
  for (const el of ignoredTextRoots) ignoredTextChars += stripWs(el.innerText ?? el.textContent ?? '').length;

  const leaves = (root: El): Captured[] => {
    const walkChildren = (el: El): Captured[] => {
      const kids: Captured[] = [];
      for (const child of Array.from(el.children)) {
        for (const c of walk(child)) kids.push(c);
      }
      // CONSECUTIVE `<details>` ARE ONE ACCORDION. An FAQ is written as eight
      // siblings, and eight separate accordions is eight containers where the
      // author had one list — the same content, with seven wrappers nobody asked
      // for and no shared open/close behaviour.
      const merged: Captured[] = [];
      for (const c of kids) {
        const last = merged[merged.length - 1];
        if (c.kind === 'accordion' && last && last.kind === 'accordion') {
          last.children = (last.children ?? []).concat(c.children ?? []);
          continue;
        }
        merged.push(c);
      }
      return merged;
    };
    const walk = (el: El): Captured[] => {
      // ONE BOUND, on the whole import. There used to be a second, per section,
      // and it kept doing the same wrong job under a new number: a page whose
      // <body> has a single child is ONE section, so the per-section cap became
      // the page cap and truncated it — news.ycombinator.com captured 84 links
      // and 45 lines and lost the rest at exactly 120. Two limits for one
      // quantity means the tighter one is always the real limit, and nobody
      // remembers which that is.
      if (taken.nodes >= limits.maxNodes) {
        skip('over-node-limit');
        return [];
      }
      if (inPageChrome(el)) {
        skip('page-chrome');
        return [];
      }
      // UPPERCASED, because an SVG element's `tagName` is not.
      //
      // `tagName` preserves case for XML-namespaced elements, so an inline
      // `<svg>` reports "svg" while every HTML element reports "P", "DIV". The
      // ignore list had held 'SVG' and 'PATH' since it was written and neither
      // had ever matched — the icons were falling through to the text fallback,
      // contributing nothing because an svg's textContent is empty, which is why
      // it looked like the entry was working.
      const tag = el.tagName.toUpperCase();
      // AN ICON IS DECORATION, WHICH IS THE ONE THING `aria-hidden` MARKS AND
      // THIS PLATFORM HAS AN ELEMENT FOR. Almost every real icon carries the
      // attribute — that is correct authoring, the label beside it does the
      // talking — so testing it before this branch would mean the `icon` element
      // could never be reached from a real page. The attribute still governs
      // everything else, and an aria-hidden CONTAINER is skipped before the walk
      // ever descends to the svg inside it.
      if (tag === 'SVG') {
        const name = iconName(el);
        if (!name) {
          skip('svg', el);
          return [];
        }
        taken.nodes++;
        return [{ kind: 'icon', name }];
      }
      // WHAT THE PAGE ITSELF SAYS IS NOT CONTENT.
      //
      // `aria-hidden="true"` is the author's own mark for decoration and for
      // duplicates — a carousel's cloned slides, the mobile copy of a menu that
      // the desktop layout also carries, an icon that repeats the label beside
      // it. Measured on real pages before this: 53 such elements on one, 15 on
      // another, every one of them walked and some of them captured twice.
      // Nothing here reads the accessibility tree, so this attribute is the only
      // place that answer exists.
      if (el.getAttribute('aria-hidden') === 'true') {
        skip('aria-hidden', el);
        return [];
      }
      if (IGNORE.has(tag)) {
        skip(tag.toLowerCase(), el);
        return [];
      }
      if (!visible(el)) {
        skip('hidden', el);
        return [];
      }
      // A TAB SET, WHEN — AND ONLY WHEN — ITS LABELS CAN BE READ.
      //
      // The platform's `tab` synthesizes its whole button row from each
      // `tab-content` child's `specials.label` (render/nodes/tab/html.go), so a
      // tab with no labels is a stack of panels wearing a control nobody can
      // use. That makes "are there labels" the right question AND the right
      // discriminator: MEASURED on ttgshop.vn, the panel-set stamp also lands on
      // a `grid-cols-5` product grid that happens to hide one card, and a label
      // row is exactly what that grid does not have.
      //
      // Three pairings, strongest first, because a wrong label is worse than
      // none — it puts one collection's name over another's products:
      //   1. ARIA. `[role=tab][aria-controls=<panel id>]` says it outright.
      //   2. A SHARED data-* VALUE. `<button data-id="7">` beside
      //      `<div data-id="7">` is how most hand-rolled tab scripts wire
      //      themselves, and it survives reordering.
      //   3. POSITION, and only from a row that holds exactly as many
      //      clickable items as there are panels — anything else is a guess
      //      dressed as a match.
      //
      // Every panel must come out with a label or this is not a tab. ttgshop.vn
      // itself does NOT become one: its tab buttons are empty in the DOM and
      // filled by script, and its section titles are images. Deriving a label
      // from the `data-url` slug was available and refused — "hot-sale" is not
      // what the page says, and a Vietnamese slug comes back stripped of its
      // diacritics, which is the invented-copy defect this repo reports on
      // everybody else's seeds.
      const tabSetOf = (host: El): Captured | null => {
        const kids = Array.from(host.children);
        const revealed = kids.filter((c) => c.getAttribute('data-sb-panel') !== null);
        if (revealed.length === 0) return null;
        // THE BUTTON ROW IS A SIBLING OF THE PANELS, and it has to be taken out
        // of the set before anything is counted — it is a container of the same
        // shape, and leaving it in makes the panel count wrong and the pairing
        // meaningless. It is the child that holds the clickable words.
        // INNERMOST ONLY. `<li><button>Một</button></li>` is the ordinary way a
        // tab bar is written, and counting both gives four clickables for two
        // panels — which fails the count test that position pairing depends on,
        // so a perfectly labelled tab bar read as unlabelled.
        const clicksIn = (c: El): El[] => {
          const all = Array.from(c.querySelectorAll('button, a, li, [role="tab"]')).filter(
            (b) => clean(b.textContent).length > 0,
          );
          return all.filter((b) => !all.some((o) => o !== b && b.contains(o)));
        };
        let bar: El | null = null;
        for (const c of kids) {
          if (c.getAttribute('data-sb-panel') !== null) continue;
          if (clicksIn(c).length >= 2) { bar = c; break; }
        }
        const tagOf = revealed[0].tagName;
        const panels = kids.filter(
          (c) => c !== bar && c.tagName === tagOf && c.children.length > 0,
        );
        if (panels.length < 2) return null;
        const clickable = bar ? clicksIn(bar) : [];
        const labels: string[] = [];
        for (let i = 0; i < panels.length; i += 1) {
          const panel = panels[i];
          const id = panel.getAttribute('id');
          let label = '';
          if (id) {
            for (const b of Array.from(host.querySelectorAll(`[aria-controls="${id}"]`))) {
              const t = clean(b.textContent);
              if (t) { label = t; break; }
            }
          }
          if (!label) {
            for (const attr of Array.from(panel.attributes ?? [])) {
              if (attr.name.indexOf('data-') !== 0 || attr.name === 'data-sb-panel' || !attr.value) continue;
              for (const b of clickable) {
                if (b.getAttribute(attr.name) === attr.value) { label = clean(b.textContent); break; }
              }
              if (label) break;
            }
          }
          if (!label && clickable.length === panels.length) label = clean(clickable[i].textContent);
          if (!label) return null;
          labels.push(label);
        }
        const children: Captured[] = [];
        for (let i = 0; i < panels.length; i += 1) {
          const body = walk(panels[i]);
          if (body.length === 0) continue;
          children.push({ kind: 'tab-item', text: labels[i], children: body });
        }
        if (children.length < 2) return null;
        taken.nodes++;
        return { kind: 'tab', children };
      };
      if (el.getAttribute('data-sb-panelset') !== null) {
        const asTabs = tabSetOf(el);
        if (asTabs) return [asTabs];
        skip('panel-set-without-labels');
      }
      if (tag === 'DETAILS') {
        const kids2 = Array.from(el.children);
        const summary = kids2.filter((c) => c.tagName === 'SUMMARY')[0];
        const label = summary ? clean(summary.textContent) : '';
        const body: Captured[] = [];
        for (const child of kids2) {
          if (child.tagName === 'SUMMARY') continue;
          for (const c of walk(child)) body.push(c);
        }
        if (!label && body.length === 0) {
          skip('empty-details');
          return [];
        }
        taken.nodes++;
        return [{ kind: 'accordion', children: [{ kind: 'accordion-item', text: label, children: body }] }];
      }
      // A RULE BETWEEN SECTIONS IS A DESIGN DECISION, and it is one node.
      // A FORM IS SEEN AND NOT REBUILT. Its fields are a vocabulary the server
      // validates (`mapTo`), and `sb_store action:"form"` owns that; what this
      // walk can honestly do is say the page had one, so a contact page does not
      // arrive with no way to contact anybody and nothing saying why.
      if (tag === 'FORM') {
        const controls = Array.from(el.querySelectorAll('input, textarea, select'));
        const labels: string[] = [];
        for (const l of Array.from(el.querySelectorAll('label'))) {
          const t = clean(l.textContent);
          if (t && labels.length < 10) labels.push(t);
        }
        if (controls.length > 0) forms.push({ fields: controls.length, labels });
        skip('form', el);
        return [];
      }
      if (tag === 'HR') {
        taken.nodes++;
        return [{ kind: 'divider' }];
      }
      if (tag === 'VIDEO') {
        const direct = el.getAttribute('src');
        const source = Array.from(el.querySelectorAll('source'))[0];
        const src = direct || (source ? source.getAttribute('src') : null);
        if (!src) {
          skip('video-without-src');
          return [];
        }
        taken.nodes++;
        const poster = el.getAttribute('poster');
        return [{
          kind: 'video',
          src: abs(src),
          ...(poster ? { poster: abs(poster) } : {}),
        }];
      }
      if (tag === 'IFRAME') {
        const src = el.getAttribute('src');
        const embed = src ? embedOf(abs(src)) : null;
        if (!embed) {
          // An advert, a tracking pixel, a chat widget, a comment system: real
          // pages carry several, and this platform has an element for none of
          // them. Counted rather than guessed at.
          skip('iframe');
          return [];
        }
        taken.nodes++;
        return [{ kind: 'embed', ...embed } as Captured];
      }

      if (HEADINGS.has(tag)) {
        const text = clean(el.textContent);
        if (!text) return [];
        taken.nodes++;
        return [{ kind: 'heading', level: Number(tag.slice(1)), text, ...alignOf(el), ...sampleFor(el) }];
      }
      if (tag === 'IMG') {
        const src = realSrc(el);
        if (!src) {
          skip('image-without-src');
          return [];
        }
        if (taken.images >= limits.maxImages) {
          skip('over-image-limit');
          return [];
        }
        taken.images++;
        taken.nodes++;
        return [{ kind: 'image', src: abs(src), alt: clean(el.getAttribute('alt')) }];
      }
      if (tag === 'BUTTON') {
        // Read exactly as an `<a>` is, minus the href: painted is a call to
        // action, unpainted is a plain control, and the variant is what stops
        // every one of them arriving as a pink pill — the defect the anchor
        // branch below records from a documentation sidebar.
        const text = clean(el.textContent);
        // A BUTTON WITH MARKUP INSIDE IT IS A CARD, not a label — the same
        // reading the anchor branch below already applies, and taking the text
        // whole instead COST coverage rather than gaining it: a product tile
        // wrapped in a `<button>` came back as one run-on string with the name,
        // the price and the discount glued together, replacing three nodes that
        // had been captured separately. Measured: 89.7% down to 82.7% on
        // ttgshop.vn, recovered by descending first.
        if (el.children.length > 0) {
          const inner = walkChildren(el);
          if (inner.length > 0) return inner;
        }
        if (!text) {
          skip('button-without-words');
          return [];
        }
        taken.nodes++;
        return [{ kind: 'button', variant: looksLikeButton(el) ? 'cta' : 'link', text, ...sampleFor(el) }];
      }
      if (tag === 'A') {
        const text = clean(el.textContent);
        // A LINK THAT IS NOT A BUTTON IS STILL A LINK. It used to contribute
        // NOTHING, and on a page whose content IS a list of links that is the
        // whole page: news.ycombinator.com lost 1,595 characters of story titles
        // and bylines that way. The platform has no inline-link element — its
        // own idiom is a `button` carrying `href`, styled flat — so that is what
        // an unpainted link becomes, and the variant is what keeps it from
        // arriving as a call to action.
        if (text && el.children.length === 0) {
          const href = el.getAttribute('href');
          taken.nodes++;
          return [{
            kind: 'button',
            variant: looksLikeButton(el) ? 'cta' : 'link',
            text,
            ...(href ? { href: abs(href) } : {}),
            ...sampleFor(el),
          }];
        }
        if (looksLikeButton(el) && text) {
          const href = el.getAttribute('href');
          taken.nodes++;
          return [{
            kind: 'button',
            variant: 'cta',
            text,
            ...(href ? { href: abs(href) } : {}),
            ...sampleFor(el),
          }];
        }
        // A LINK WITH MARKUP INSIDE IT IS STILL A LINK. `<a><span>Docs</span></a>`
        // has children, so it fell through to the child walk — and when those
        // children produced nothing renderable (an icon font's ligature, a
        // decorative span) the link's words went with them. Same shape as the
        // text fallback below, and for the same reason: offer your own content
        // only when nothing inside offered any.
        const inner = walkChildren(el);
        if (inner.length > 0) return inner;
        if (text) {
          const href = el.getAttribute('href');
          taken.nodes++;
          return [{
            kind: 'button',
            variant: 'link',
            text,
            ...(href ? { href: abs(href) } : {}),
            ...sampleFor(el),
          }];
        }
        return [];
      }
      if (tag === 'UL' || tag === 'OL') {
        // A NESTED LIST WAS TAKEN TWICE, and the duplication reads as a page
        // that stutters. `querySelectorAll('li')` returns the nested items as
        // well as the outer ones, and an outer item's `textContent` ALREADY
        // contains its sublist — so every nested entry arrived once inside its
        // parent's line and once again on its own. Measured on a real import:
        // one section of blender.org repeated five sublists that way.
        //
        // Walked by DIRECT children instead, with each item's own words
        // separated from its sublist's and the sublist flattened after it. This
        // platform's `list` is flat, so flattening is the honest translation —
        // and the order a reader sees is preserved.
        const items: string[] = [];
        const collect = (list: El): void => {
          for (const li of Array.from(list.children)) {
            if (li.tagName !== 'LI') continue;
            const sublists = Array.from(li.children).filter(
              (c) => c.tagName === 'UL' || c.tagName === 'OL',
            );
            let text = clean(li.textContent);
            for (const sub of sublists) {
              const inner = clean(sub.textContent);
              // textContent runs in document order, so a sublist's words are the
              // tail of its parent's. Only strip what is actually there.
              if (inner && text.length > inner.length && text.slice(-inner.length) === inner) {
                text = clean(text.slice(0, text.length - inner.length));
              }
            }
            if (text) items.push(text);
            for (const sub of sublists) collect(sub);
          }
        };
        collect(el);
        if (!items.length) return [];
        taken.nodes++;
        return [{ kind: 'list', items }];
      }
      // A CODE BLOCK IS ONE THING, and walking into it produces rubble.
      //
      // Every syntax highlighter wraps each token in its own <span>, so the leaf
      // walk took them one at a time: a twenty-line JSON config arrived as forty
      // separate text nodes — `{`, `"mcpServers"`, `: {` — each its own block on
      // its own line. Measured on a real import; it also ate forty of the node
      // budget to say what one node says.
      //
      // Whitespace is collapsed like any other text because this platform has no
      // code element to preserve it in — the six kinds are what can cross — so
      // the honest translation is one paragraph the merchant can then restyle,
      // not a shredded imitation of a listing.
      if (tag === 'PRE' || tag === 'CODE') {
        const text = clean(el.textContent);
        if (!text) return [];
        taken.nodes++;
        return [{ kind: 'text', text, ...sampleFor(el) }];
      }
      if (tag === 'P' || tag === 'BLOCKQUOTE') {
        const text = clean(el.textContent);
        if (!text) return [];
        taken.nodes++;
        return [{ kind: 'text', text, ...alignOf(el), ...sampleFor(el) }];
      }

      const kids = walkChildren(el);

      if (kids.length > 0) {
        const cs = getComputedStyle(el);
        const lays = cs.display === 'flex' || cs.display === 'grid' ||
          cs.display === 'inline-flex' || cs.display === 'inline-grid';
        // A ROW is worth keeping; a column is what the page already is, so
        // wrapping one in a group would add a level that renders identically.
        const grid = cs.display.indexOf('grid') >= 0;
        const row = grid || cs.flexDirection === 'row' || cs.flexDirection === 'row-reverse';
        // A ROW OF 279 IS NOT A ROW.
        //
        // Measured on a real import of a documentation site: its content wrapper
        // is a GRID, every grid was read as a single row, and the whole page came
        // back as one flex row of 279 columns — each column a sliver, every line
        // of prose broken to one word, and 80 nodes hanging past the viewport.
        // The page was structurally perfect and visually destroyed.
        //
        // A design row is a feature trio, a card shelf, a logo wall: a handful of
        // columns, chosen. Past that the container is not arranging things side
        // by side, it is the page's own content column and the browser is
        // wrapping it — so the honest translation is the stack it already reads
        // as. Twelve is above any real row seen here and far below a content
        // grid.
        // THE CAP IS ABOUT SLIVERS, so it belongs on the containers that make
        // them. A NOWRAP row divides one width by its column count — that is
        // how 279 columns became 279 slivers — but a container that WRAPS never
        // does: it lays out as many as fit and starts a new line, which is the
        // same thing a twenty-card product shelf wants and exactly what the
        // source was already showing.
        //
        // Twelve on a wrapping shelf was a rule coercing the layout rather than
        // reading it: a shop's collection band came back as a vertical stack of
        // cards because it had more than a dozen. The bound that remains is the
        // whole-import node budget, which is the honest place for "this page is
        // enormous".
        // THE SOURCE'S OWN CROSS-AXIS ANSWER. A hero that centres its words
        // against a tall photograph is making a layout decision, and a copy
        // that top-aligns them is not the same band — the same reasoning the
        // `pinned` read already carries. Only the three values that mean
        // something here; `stretch` is the browser's default and saying it
        // would put a value in every imported row for nothing.
        const av = cs.alignItems;
        const align =
          av === 'center' ? ('center' as const)
          : av === 'flex-end' || av === 'end' ? ('end' as const)
          : undefined;
        const wraps = grid || cs.flexWrap === 'wrap';
        const ROW_MAX = wraps ? 60 : 12;
        if (lays && row && kids.length >= 2 && kids.length <= ROW_MAX) {
          taken.nodes++;
          return [{
            kind: 'group',
            direction: 'row',
            // A GRID ALWAYS WRAPS — that is what a grid IS — and `flexWrap` reads
            // `nowrap` on one because the property does not apply. Carrying that
            // literally gave the columns nowhere to go at any width.
            wrap: wraps,
            ...(align ? { align } : {}),
            ...sampleFor(el),
            children: kids,
          }];
        }
        return kids;
      }

      // THE TEXT FALLBACK, and it is most of the web. Capturing only <p> meant a
      // page whose prose sits in a <div>, a <td> or a <span> came back EMPTY:
      // measured, news.ycombinator.com (a table layout) and tailwindcss.com both
      // kept 0 of ~4,000 and ~6,000 characters.
      //
      // Safe because it only fires when nothing INSIDE offered anything, so a
      // paragraph is never taken twice — once through its <p> and again through
      // the <div> around it. Bounded because a fallback that fires high in the
      // tree would otherwise carry a whole page as one string.
      const own = clean(el.textContent);
      if (own && own.length <= limits.maxTextChars) {
        taken.nodes++;
        return [{ kind: 'text', text: own, ...sampleFor(el) }];
      }
      if (own) skip('text-too-long');
      return [];
    };
    return walk(root);
  };

  // AFTER `inPageChrome` exists, and that ordering is load-bearing: the reveal
  // asks whether a container is page chrome, and a `const` arrow read before
  // its own definition throws inside `evaluate`, which kills the whole capture.
  // The same class as the closure trap this file already carries — a name that
  // exists but is not yet initialised.
  revealPanels();

  // SECTION CANDIDATES, widest first: a page that marks its bands up
  // semantically is read that way, and one that does not falls back to the
  // top-level children of its main content, which is what a hand-written page
  // usually is.
  let candidates = Array.from(
    document.querySelectorAll('main > section, body > section, section, main > div'),
  );
  if (candidates.length === 0) {
    const main = document.querySelectorAll('main')[0] ?? document.body;
    candidates = Array.from(main.children);
  }
  // INNERMOST ONLY. `section` matches nested ones too, so an outer band and the
  // bands inside it were both taken — and the inner content came back TWICE,
  // once through its parent's leaf walk and once on its own. Measured: 15
  // duplicated strings out of 22 on one real page, 12 on another, which on an
  // imported page reads as a stutter nobody typed.
  //
  // Innermost rather than outermost because a `<section>` that wraps the whole
  // document is one candidate too, and keeping THAT would reduce every page to a
  // single band. The finest ones are the page's actual bands.
  candidates = candidates.filter((el) => !candidates.some((o) => o !== el && el.contains(o)));

  const build = (from: El[]): Captured[] => {
    const acc: Captured[] = [];
    for (const el of from) {
      if (inPageChrome(el)) {
        skip('page-chrome');
        continue;
      }
      if (acc.length >= limits.maxSections) {
        skip('over-section-limit');
        break;
      }
      if (!visible(el)) {
        skip('hidden', el);
        continue;
      }
      const children = leaves(el);
      if (children.length === 0) {
        skip('empty-section');
        continue;
      }
      // PINNING IS THE ONE BEHAVIOUR WORTH CARRYING OVER, and the only one this
      // importer reads off computed style rather than off the tree. A sticky
      // category bar or a fixed buy bar is a layout DECISION — the section is
      // there to stay in view — and a copy that scrolls away is not the same
      // section. Sticky and fixed only: `absolute` and `relative` describe where
      // a box sits inside a layout this import is not copying, so carrying them
      // would place a section against coordinates that no longer exist.
      const pos = getComputedStyle(el).position;
      const pinned = pos === 'sticky' || pos === 'fixed' ? pos : undefined;
      acc.push({ kind: 'section', children, ...(pinned ? { pinned } : {}), ...sampleFor(el) });
    }
    return acc;
  };

  let sections = build(candidates);

  // THE FALLBACK HAS TO FIRE ON A DERISORY RESULT, not only on an empty one —
  // and this entry has now been widened TWICE, each time by a real page.
  //
  // First it fired only on an empty candidate LIST, so a page offering
  // `<section>`s that hold nothing this platform renders came back empty
  // (tailwindcss.com: 0 of 6,004 characters, one skipped empty section). That
  // was fixed by firing on an empty RESULT.
  //
  // An empty result is still the wrong test, because it treats "we captured
  // something" as "we captured the page". MEASURED on ttgshop.vn, a shop with
  // 2,856 divs, 602 paragraphs, 110 headings and 100 images: the whole page
  // lives in `div.homepage`, and the document's only two `<section>` elements
  // are a BREADCRUMB and one more. The selector privileges `<section>`
  // absolutely, so the breadcrumb WAS the result — one section, one text node,
  // 34 of 4,993 characters — and because that is not empty, nothing fell back.
  // A shop imported as its own breadcrumb, with no error at any step.
  //
  // So the question is coverage, against the denominator this file already
  // records as the honest one: page chrome is skipped ON PURPOSE and must not
  // count against the result, or every correct import of a nav-heavy site would
  // look like a failure. Below half of the non-chrome text, the candidate set
  // was simply the wrong reading of the page, and the body walk is tried and
  // kept only if it does better — so a page where the sections really are the
  // content pays one comparison and keeps its own answer.
  // A LIST'S WORDS ARE WORDS, and counting only `text` said they were not.
  //
  // A list Captured carries `items: string[]` and NEVER a `text`, so every list
  // scored zero — and this measure does three jobs, so the zero did three kinds
  // of damage. MEASURED on ttgshop.vn/quy-dinh-bao-hanh: 800 characters counted
  // against 4,012 characters of list, on a capture that had taken the page
  // nearly whole.
  //
  //   - it REPORTS coverage, which read 28% for that page;
  //   - it decides whether the wider-root fallback runs at all, so a
  //     list-heavy page always tripped the 50% trigger and paid for a walk it
  //     did not need;
  //   - it picks WHICH OF THE TWO TREES WINS, and that is the half that loses
  //     content rather than merely miscounting it. Measured on a heading over a
  //     four-item list: the correct capture scored 0, the wider root scored the
  //     four items as four loose paragraphs and won, and the page came back with
  //     its heading GONE and each item its own section.
  //
  // THE TWO SIDES OF THIS RATIO ARE NOT THE SAME UNITS, and stripping ALL
  // whitespace before comparing is what makes them one. `kept` is every node's
  // own text CONCATENATED WITH NO SEPARATOR; `contentChars` is `innerText`,
  // which inserts a newline between every block-level element. So a page made
  // of many separate blocks — every one of them kept, nothing dropped — read
  // under 100% anyway, and the gap widened with the block count rather than
  // with anything actually missing: MEASURED against a whitespace-free ratio,
  // rust-lang.org read 90% while having lost nothing, and a 40-paragraph page
  // with every paragraph captured read 80%. Dropping every whitespace
  // character from BOTH sides — not collapsing it to one space, which would
  // still count the between-block gap as a character — removes exactly the
  // difference that was never about content. `stripWs` is declared near the
  // top of this function now, not here — `skip` needs it too.
  const textOf = (nodes: Captured[]): number => {
    let n = 0;
    const walk = (c: Captured): void => {
      if (typeof (c as { text?: string }).text === 'string') n += stripWs((c as { text: string }).text).length;
      const items = (c as { items?: string[] }).items;
      if (Array.isArray(items)) for (const it of items) n += stripWs(it).length;
      for (const k of (c as { children?: Captured[] }).children ?? []) walk(k);
    };
    for (const c of nodes) walk(c);
    return n;
  };
  // OFF `pageChromeRoots` ITSELF, not a re-derived `header, nav, footer` tag
  // query. `inPageChrome` recognises a footer by a class or id starting with
  // `footer` as well as by tag — deliberately, since blender.org's site map
  // carried no `<footer>` anywhere near it — and the walk above honours that.
  // A denominator built from tags alone kept counting a class-only footer as
  // lost content the walk had correctly skipped, which is what made
  // rust-lang.org read 92% while having lost nothing.
  //
  // No membership test is needed here: `pageChromeRoots` is built so that no
  // root it holds contains another (a nested candidate is dropped at
  // construction, right above), so summing every root's own `innerText`
  // double-counts nothing.
  let chromeChars = 0;
  for (const el of pageChromeRoots) chromeChars += stripWs(el.innerText ?? '').length;
  // A FUNCTION, NOT A CONSTANT, because `declinedChars` still moves below —
  // the fallback tries speculative rebuilds of its own, each with its own
  // declines, and `restore`/`bestState` settle on a final value only once
  // that block is done. Called once now for the trigger below and once more
  // after the fallback resolves, so the number this function eventually
  // REPORTS is never computed against a `sections`/`declinedChars` pair from
  // two different builds. `ignoredTextChars`, unlike `chromeChars`, is not
  // re-derived here: it was already computed once, above, from a static scan
  // of the document that runs before the walk and does not change while the
  // walk or its speculative rebuilds do — `declined` is the only side of this
  // subtraction that ever moves.
  const contentCharsFor = (declined: number): number =>
    Math.max(0, stripWs(document.body.innerText ?? '').length - chromeChars - ignoredTextChars - declined);
  // NO SIZE FLOOR ON THE CHECK. An earlier version only asked the question on
  // pages with more than 400 characters, which is the guard you write when you
  // fear a fallback firing too often — but the fallback cannot do harm here: it
  // BUILDS the alternative and keeps it only if it captured more, so the worst
  // case is one wasted walk on a page that was already right. A small page is
  // also exactly where one stray band is the whole import.
  if (
    sections.length === 0 ||
    (contentCharsFor(declinedChars) > 0 && textOf(sections) < contentCharsFor(declinedChars) * 0.5)
  ) {
    // THE CONTENT ROOT, not `body` — otherwise the whole page comes back as ONE
    // band and every arrangement the source had is gone. Measured on
    // ttgshop.vn: `body` yields `div.homepage`, one candidate holding 9,829px of
    // shop, so the import produced a single section with 467 text nodes in it.
    //
    // A real page wraps its content two or three deep before the bands start
    // (`body > div.homepage > div.container > div.section-collection…`), so the
    // root is found by DESCENDING while one child still holds nearly all the
    // text. That child is a wrapper by definition — it has siblings that are
    // scripts, chrome and empty slots — and its children are the bands.
    // Bounded, and it stops the moment the text spreads out, which is exactly
    // when the bands have been reached.
    const textLen = (el: El): number => (el.innerText ?? el.textContent ?? '').length;
    let root: El = document.querySelectorAll('main')[0] ?? document.body;
    for (let depth = 0; depth < 6; depth += 1) {
      const kids = Array.from(root.children).filter((k) => !inPageChrome(k));
      if (kids.length === 0) break;
      const total = textLen(root);
      let biggest = kids[0];
      for (const k of kids) if (textLen(k) > textLen(biggest)) biggest = k;
      if (total < 200 || textLen(biggest) < total * 0.7) break;
      root = biggest;
    }
    // BOTH READINGS, AND THE ONE THAT COVERS MORE WINS. Descending finds the
    // band split on a page that wraps its content; it LOSES material on a page
    // whose content is spread across two wrappers, because everything outside
    // the biggest one is left behind — measured here as 89.7% falling to 82.7%.
    // Neither rule is right for every page and the comparison costs one walk,
    // so the page decides rather than the heuristic.
    // A SPECULATIVE BUILD MUST LEAVE NO TRACE, and the first version of this
    // left three. `build` is not pure — it pushes every `<form>` it meets onto
    // the shared list, counts every skip, and spends the image and node budget
    // — so trying a second reading REPORTED a one-form page as having three and
    // trebled every skip count. Caught by two tests that were already there,
    // which is the argument for asserting side effects and not only results.
    // `declinedChars` is the same kind of side effect as `taken.nodes` and
    // needs the same care — a speculative build that turned away an
    // aria-hidden block would otherwise inflate the denominator's subtraction
    // even when that reading loses to the original and is discarded.
    const snap = (): {
      forms: number;
      skipped: Record<string, number>;
      taken: { images: number; nodes: number };
      declined: number;
    } => ({
      forms: forms.length,
      skipped: { ...skipped },
      taken: { ...taken },
      declined: declinedChars,
    });
    const restore = (was: ReturnType<typeof snap>): void => {
      forms.length = was.forms;
      for (const k of Object.keys(skipped)) delete skipped[k];
      Object.assign(skipped, was.skipped);
      taken.images = was.taken.images;
      taken.nodes = was.taken.nodes;
      declinedChars = was.declined;
    };
    const before = snap();
    let bestState = snap();
    const main = document.querySelectorAll('main')[0] ?? document.body;
    for (const from of [root, main]) {
      restore(before);
      const wider = build(Array.from(from.children));
      if (textOf(wider) > textOf(sections)) {
        sections = wider;
        bestState = snap();
      }
    }
    restore(bestState);
  }

  // WHAT FRACTION OF THE PAGE A READER SEES SURVIVED, reported rather than
  // assumed. Most of the work is already done above for the fallback
  // decision, so this costs nothing and closes the one failure a capture
  // cannot express: SETTLING IS NOT FAILING. MEASURED on ttgshop.vn while the
  // origin was taking 45s to answer — 6 text nodes and 114 characters of a
  // page holding 2,396, 4.8%, `skipped` empty, no error anywhere. A thin
  // import that says so is one a caller retries; a silent one ships.
  //
  // Against the honest denominator this file argues for: page chrome and
  // every OTHER considered decline are skipped ON PURPOSE, so counting either
  // would make every correct import of a nav-heavy or decoration-heavy site
  // look broken. RECOMPUTED here rather than reused from the trigger above,
  // because `declinedChars` — and `sections` with it — can still have moved
  // if the fallback ran a speculative rebuild: `kept` must be measured
  // against the SAME build's declines, never a stale pre-fallback figure.
  const kept = textOf(sections);
  const contentChars = contentCharsFor(declinedChars);
  // CLAMPED, because a caller reads this as a percentage and acts on it. The
  // whitespace strip above brings the two sides into the same units, but they
  // are still built by two different walks of the page — an `alt` attribute
  // folded into an image's own text on one side, a text node split across an
  // inline element's children on the other — so a small positive drift is
  // still possible on an unusual page. A number above 100 reads as a broken
  // measure and makes the honest ones untrustworthy too.
  const coverage = contentChars > 0 ? Math.min(100, Math.round((kept / contentChars) * 100)) : 100;

  const link = Array.from(document.querySelectorAll('link[rel="canonical"]'))[0];
  const canonical = link ? (link.getAttribute('href') ?? '') : '';
  return {
    url: here,
    title: clean(document.title),
    ...(canonical ? { canonical: abs(canonical) } : {}),
    ...(forms.length ? { forms } : {}),
    sections,
    skipped,
    coverage,
  };
}

/**
 * ONE BROWSER FOR THE WHOLE CALL.
 *
 * A site import reads a dozen pages, and launching Chrome once per page pays
 * the launch a dozen times for nothing. It is still a launch of its OWN rather
 * than `shoot.ts`'s pooled one, for the reason that module gives: an import is
 * rare, slow and runs untrusted script, and coupling that to the tool a vision
 * loop calls every few hundred milliseconds is how the fast path gets slow.
 *
 * Closed in a `finally`, always. `shoot()` pools for the process lifetime and a
 * caller that forgets `closeBrowser()` never exits — there is no `beforeExit`
 * rescue, because an open browser connection is precisely what stops the event
 * loop draining.
 */
async function withBrowser<T>(fn: (browser: Browser) => Promise<T>): Promise<T> {
  let browser: Browser | undefined;
  try {
    // shoot.ts's launcher (no Playwright signal handlers — `src/index.ts` owns
    // them), but a FRESH Chrome, never the pool, and bounded by `deadline`.
    browser = await launchChrome();
  } catch (e) {
    if (e instanceof ChromeStalled) throw e;
    throw new Error(
      'sbuilder: could not start Chrome to read that page. This server uses the SYSTEM ' +
        `browser (playwright-core, channel "chrome") and did not find one: ${(e as Error).message}`,
    );
  }
  try {
    return await fn(browser);
  } finally {
    // `release`, not `close`: the result is already in hand, and a busy machine
    // made the close alone cost 10-24s (see `release` in shoot.ts).
    await release(browser);
  }
}

/**
 * Open one URL in an existing browser, let it settle, and run one evaluate.
 *
 * `load` plus a short settle rather than `networkidle`, for the same reason
 * `shoot.ts` gives: a page with a poller never goes idle, and waiting for that
 * spends the whole budget on a timeout that cannot resolve.
 */
/**
 * How long to wait for a page to answer AT ALL, and why it is a knob.
 *
 * Thirty seconds is right for the web and wrong for one site on one afternoon.
 * MEASURED on ttgshop.vn, the same shop this importer was built against: it
 * answered in 4.6s all morning and then took 45 SECONDS for 151 KB, with the
 * next request not answering inside 45s at all. Nothing about the page changed
 * — the origin was simply having a bad day, which is the ordinary condition of
 * the sites a merchant actually asks to import.
 *
 * The default stays 30s, because a caller who says nothing wants a bound rather
 * than a hang. What was wrong was that the number could not be raised at all:
 * an import of your OWN slow site had no recourse, and the failure arrives as a
 * bare Playwright timeout that names the browser rather than the remedy.
 */
const NAV_TIMEOUT_MS = 30_000;

async function readPage<T>(
  browser: Browser,
  url: string,
  width: number,
  work: (page: Page) => Promise<T>,
  navMs = NAV_TIMEOUT_MS,
  settleMs?: number,
  allowPrivate = false,
): Promise<T> {
  let page: Page | undefined;
  try {
    // EVERY BYTE THROUGH THE EGRESS PROXY: the page belongs to someone else, so a
    // redirect or a script of theirs can aim this Chrome at the operator's network,
    // and what it lands on is stored as page content.
    page = await deadline(
      browser.newPage({ viewport: { width, height: 900 }, ...(allowPrivate ? {} : await guardedTab()) }),
      'open a tab',
    );
    // `domcontentloaded`, NOT `load`, and `settleDom` does the rest.
    //
    // `load` waits for every SUBRESOURCE — including third-party iframes, which
    // an import has no use for: this walk reads the iframe's `src` ATTRIBUTE and
    // never needs the frame to render. So a page carrying an ad frame, a chat
    // widget or a slow video embed stalled the whole capture for up to thirty
    // seconds and then THREW, losing an import whose DOM had been ready the
    // entire time. Caught by this repo's own test, whose fixture embeds real
    // YouTube, Vimeo and Google Maps frames: it started failing at exactly 30s
    // with nothing about the page having changed.
    //
    // The same lesson `sb_look` already paid for with `networkidle`, one wait
    // earlier: the right question is "has the DOM stopped changing", and
    // `settleDom` answers it directly and bounded. A page that genuinely needs
    // its images is the SHOOT path's problem, and that one still waits.
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: navMs });
    // THE SAME SETTLE `sb_look` USES, not a flat sleep. A fixed 600ms is wrong
    // at both ends: example.com is finished long before it, and a page that
    // builds itself with scripts is not finished after it — which is exactly the
    // page an import is most likely to be pointed at. `settleDom` asks the
    // question actually being asked (has the page stopped changing) and answers
    // when it becomes true, bounded so a page that never settles is still read.
    await settleDom(page, settleMs);
    // Bounded by the page's own budget: a dense page reads in seconds, and an
    // evaluate on a Chrome wedged after the tab opened never answers at all.
    const got = await deadline(work(page), 'read the page', navMs);
    // A script that walked the tab to a dead or refused address leaves CHROME'S OWN
    // error page there, which reads like any other page and is not the site's.
    if (page.url().startsWith('chrome-error:')) throw new Error('net::ERR_EMPTY_RESPONSE');
    return got;
  } catch (e) {
    throw allowPrivate ? e : await explainRefusal(url, e);
  } finally {
    if (page) await deadline(page.close(), 'close a tab').catch(() => undefined);
  }
}

function limitsFrom(opts: CaptureOpts) {
  return {
    maxSections: opts.maxSections ?? 24,
    maxImages: opts.maxImages ?? 24,
    maxTextChars: opts.maxTextChars ?? 1200,
    // NO CAP BY DEFAULT. A page's node count is bounded by its own DOM — the
    // walk is over a finite tree, so an absent ceiling cannot run away — and
    // 400 was truncating an ordinary dense page rather than guarding against a
    // pathological one: measured on a 2,400-product shop home, it cut a page
    // that needed 2,095 nodes off at 400, losing 81% of its text for a saving
    // that bought nothing (2,095 nodes captures in ~2.4s). A caller who wants a
    // bound still gets one by passing `maxNodes`; omitting it is the only way
    // to ask for none, because a numeric `0` reads as "keep nothing" everywhere
    // else a count appears in this file (`maxImages: 0`, `maxSections` never
    // goes below 1).
    maxNodes: opts.maxNodes ?? Infinity,
  };
}

export interface CaptureOpts {
  maxSections?: number;
  maxImages?: number;
  maxTextChars?: number;
  /** No cap by default — see `limitsFrom`. Pass a number to bound the whole import. */
  maxNodes?: number;
  width?: number;
  /** Milliseconds to wait for the page to answer at all. Default 30,000. */
  navTimeoutMs?: number;
  /**
   * How long to let the DOM keep changing before reading it. Default 2,000.
   *
   * Raise it for an origin that is slow to render: the walk reads whatever is
   * there when this expires, so a page still building itself is captured half
   * made — and that is not an error, which is why it needs saying out loud.
   */
  settleMs?: number;
  /** For a test's own local server only — NEVER a tool argument. */
  allowPrivate?: boolean;
}

/**
 * A read that failed, said in the caller's terms.
 *
 * Playwright's own timeout names the browser and the wait — "page.goto: Timeout
 * 30000ms exceeded" — which is true and tells a merchant nothing they can act
 * on. The remedy is a number they can raise, so the message carries it.
 */
function readFailure(e: unknown): string {
  const msg = (e as Error).message ?? String(e);
  // THE NUMBER COMES OUT OF THE ERROR, never out of the default. The first
  // version of this printed NAV_TIMEOUT_MS, so a caller who had already raised
  // the budget to 90s was told the page "did not answer within 30s" — a
  // confidently wrong number, and one that sends them to change a setting they
  // had just changed.
  const hit = /Timeout (\d+)ms exceeded/.exec(msg);
  if (hit) {
    const secs = Math.round(Number(hit[1]) / 1000);
    return (
      `the page did not answer within ${secs}s. A slow origin is ordinary — raise ` +
      'nav_timeout_ms and try again, or import fewer pages at once.'
    );
  }
  return msg.slice(0, 160);
}

/** Open a URL and capture it. */
export async function capture(url: string, opts: CaptureOpts = {}): Promise<CaptureResult> {
  const limits = limitsFrom(opts);
  const read = () =>
    withBrowser((browser) =>
      readPage(
        browser,
        url,
        opts.width ?? 1440,
        (page) => page.evaluate(capturePage, limits) as Promise<CaptureResult>,
        opts.navTimeoutMs,
        opts.settleMs,
        opts.allowPrivate,
      ),
    );
  // A wedged Chrome (see `deadline` in shoot.ts) is released by `withBrowser`;
  // a fresh one reads the page once more.
  return read().catch((e: unknown) => {
    if (e instanceof ChromeStalled) return read();
    throw e;
  });
}

/** One page's outcome in a multi-page read: what was captured, or why it was not. */
export type CaptureOutcome =
  | { url: string; ok: true; result: CaptureResult }
  | { url: string; ok: false; why: string };

/**
 * Capture several pages through one browser.
 *
 * A PAGE THAT FAILS MUST NOT END THE RUN. Half the reason to import a site
 * rather than a page is that the caller does not know what is at each URL: one
 * of them is behind a login, one 404s, one hangs. Throwing would discard the
 * eleven that read fine and give the caller nothing to act on, so each outcome
 * is carried and the tool reports the failures by reason.
 */
export async function captureMany(urls: string[], opts: CaptureOpts = {}): Promise<CaptureOutcome[]> {
  const limits = limitsFrom(opts);
  const out: CaptureOutcome[] = [];
  let i = 0;
  // A WEDGED CHROME IS REPLACED ONCE, MID-RUN, and the page it wedged on is read
  // again on the fresh one. If that one wedges too the machine is the problem,
  // and every remaining page fails AT ONCE with the reason — not after a
  // deadline each, which on a twelve-page import was three silent minutes.
  for (let attempt = 0; i < urls.length; attempt++) {
    try {
      await withBrowser(async (browser) => {
        for (; i < urls.length; i++) {
          try {
            const result = (await readPage(
              browser,
              urls[i],
              opts.width ?? 1440,
              (page) => page.evaluate(capturePage, limits),
              opts.navTimeoutMs,
              opts.settleMs,
              opts.allowPrivate,
            )) as CaptureResult;
            out.push({ url: urls[i], ok: true, result });
          } catch (e) {
            if (e instanceof ChromeStalled) throw e;
            out.push({ url: urls[i], ok: false, why: readFailure(e) });
          }
        }
      });
    } catch (e) {
      // The first browser not starting at all is no run to report on.
      if (attempt === 0 && !(e instanceof ChromeStalled)) throw e;
      if (attempt === 0) continue;
      for (; i < urls.length; i++) out.push({ url: urls[i], ok: false, why: readFailure(e) });
    }
  }
  return out;
}

/**
 * Every link on a page, absolute.
 *
 * A SECOND, TINY EVALUATE RATHER THAN A FIELD ON `capturePage`. Discovery
 * visits pages the import may never take — that is what a depth-2 crawl IS —
 * and running the whole leaf walk on each of them would pay for content that is
 * thrown away. This asks the one question discovery has.
 *
 * Everything it uses is declared INSIDE it: the function is serialized, so a
 * module-level constant it closes over simply is not there on the other side.
 */
function linksOnPage(): { title: string; canonical: string; links: string[] } {
  const here = location.href;
  const links: string[] = [];
  const anchors = Array.from(document.querySelectorAll('a[href]'));
  for (const a of anchors) {
    const h = a.getAttribute('href');
    if (!h) continue;
    try {
      links.push(new URL(h, here).href);
    } catch {
      // `new URL(rel, base)` THROWS on a non-hierarchical base (a data: page).
      // One unresolvable href must not kill the crawl.
    }
  }
  const link = Array.from(document.querySelectorAll('link[rel="canonical"]'))[0];
  let canonical = '';
  if (link) {
    const href = link.getAttribute('href');
    if (href) {
      try {
        canonical = new URL(href, here).href;
      } catch {
        canonical = '';
      }
    }
  }
  return { title: document.title, canonical, links };
}

/**
 * Walk a site's own links from one entry page, breadth first.
 *
 * THE FALLBACK, never the first choice — every step is a browser navigation, so
 * the sitemap path exists to avoid this entirely. Bounded on both axes: `depth`
 * limits how far from the entry a page may be, `maxVisits` limits how many
 * navigations the whole crawl may spend, and the queue is filtered by the
 * caller's own `keep` so the bound is spent on pages that could actually become
 * pages.
 */
export async function crawlLinks(
  entry: string,
  opts: {
    depth?: number;
    maxVisits?: number;
    /**
     * Called with a raw absolute href: returns its ONE canonical spelling, or
     * null to drop it before it costs a navigation.
     *
     * A predicate is not enough. `/a`, `/a/` and `/a#top` are one page under
     * three names, so a crawl that dedupes on the raw href visits it three times
     * and reports three pages — and the caller is the half that knows how this
     * platform folds them.
     */
    canon: (url: string) => string | null;
    /** For a test's own local server only — NEVER a tool argument. */
    allowPrivate?: boolean;
  },
): Promise<{
  urls: string[];
  titles: Map<string, string>;
  canonical: Map<string, string>;
  visited: number;
  /** Pages the crawl could not open, so whatever they link to was never found. */
  unread: Array<{ url: string; why: string }>;
}> {
  const depth = Math.max(0, opts.depth ?? 1);
  const maxVisits = opts.maxVisits ?? 24;
  const found = new Set<string>([entry]);
  const titles = new Map<string, string>();
  const canonical = new Map<string, string>();
  let visited = 0;
  const unread: Array<{ url: string; why: string }> = [];
  await withBrowser(async (browser) => {
    let frontier = [entry];
    // NAVIGATE ONLY WHILE THE LINKS CAN STILL BE USED. `depth` is how far from
    // the entry a discovered page may be, so the pages AT that distance are
    // results and are never opened: opening them would pay a navigation each for
    // links the bound has already ruled out. The import pass opens them anyway.
    for (let level = 0; level < depth && frontier.length > 0; level += 1) {
      const next: string[] = [];
      for (const url of frontier) {
        if (visited >= maxVisits) break;
        visited += 1;
        try {
          const got = await readPage(
            browser,
            url,
            1440,
            (page) => page.evaluate(linksOnPage),
            undefined,
            undefined,
            opts.allowPrivate,
          );
          if (got.title) titles.set(url, got.title);
          if (got.canonical) {
            const c = opts.canon(got.canonical);
            // A PAGE THAT NAMES ANOTHER ADDRESS AS ITS OWN is that page. Recorded
            // rather than acted on here: the crawl still walks this copy for its
            // links, and the caller folds the two when it builds the plan.
            if (c && c !== url) canonical.set(url, c);
          }
          // A LEVEL BELOW THE LAST IS WALKED FOR ITS LINKS AND NOT QUEUED: at
          // `depth` the crawl still wants what that page points at, it just
          // must not navigate any further.
          for (const raw of got.links) {
            const url2 = opts.canon(raw);
            if (!url2 || found.has(url2)) continue;
            found.add(url2);
            next.push(url2);
          }
        } catch (e) {
          // A page that will not open ends nothing, but it is SAID: its links
          // were never followed, so a thin plan has a reason a caller can read.
          unread.push({ url, why: readFailure(e) });
        }
      }
      frontier = next;
    }
  });
  return { urls: [...found], titles, canonical, visited, unread };
}
