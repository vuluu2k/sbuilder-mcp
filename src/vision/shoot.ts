import { setTimeout as sleep } from 'node:timers/promises';
import { explainRefusal, guardedTab, resolvePublic } from './egress.js';
import { chromium, type Browser, type Page } from 'playwright-core';

/**
 * The browser globals the `page.evaluate` body below uses.
 *
 * Declared here, module-scoped, rather than adding "DOM" to tsconfig's `lib`.
 * That would tell the WHOLE server it runs in a browser — it does not — and
 * would put DOM's `fetch`/`Response` types in conflict with @types/node's,
 * which every other file in this repo relies on. Narrow and local is the honest
 * shape: exactly the two calls that really do run in Chrome, type-checked, and
 * no claim beyond them.
 */
interface DomEl {
  id: string;
  parentElement: DomEl | null;
}
declare const document: {
  querySelectorAll(selector: string): Array<{
    id: string;
    className: string;
    parentElement: DomEl | null;
    getBoundingClientRect(): { x: number; y: number; width: number; height: number };
    closest(selector: string): unknown;
    textContent: string | null;
    complete?: boolean;
    naturalWidth?: number;
  }>;
  body: { scrollHeight: number };
  /** The MutationObserver root — the whole tree, so nothing that renders is missed. */
  documentElement: unknown;
};
declare function getComputedStyle(el: unknown): {
  fontSize: string;
  position: string;
  visibility: string;
  color: string;
  backgroundColor: string;
  overflowX: string;
  direction: string;
  translate: string;
  backgroundImage: string;
};
declare const window: {
  innerWidth: number;
  innerHeight: number;
  scrollTo(x: number, y: number): void;
};
declare function setTimeout(fn: () => void, ms: number): unknown;
declare function setInterval(fn: () => void, ms: number): unknown;
declare function clearInterval(handle: unknown): void;
declare class MutationObserver {
  constructor(cb: () => void);
  observe(target: unknown, opts: Record<string, boolean>): void;
  disconnect(): void;
}

export interface Box {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Computed font size in px — a rendered fact, not a stored style. */
  fontPx?: number;
  /** Whether this element carries visible text of its own. */
  hasText?: boolean;
  /**
   * The computed `position`, carried for ONE reason: `measure`'s overlap rule
   * has always said in its own comment that "an absolutely-positioned
   * decoration over a band is a design choice", and had no way to tell. Every
   * quickview badge, sale ribbon and wishlist heart on a product card is an
   * overlay by construction, so the rule reported a collision on storefronts
   * that were built correctly — measured on a live home page, a `collection-media`
   * against the `icon` sitting in its corner.
   */
  position?: string;
  /**
   * The nearest fixed/sticky/absolute self-or-ancestor (its `id`, or `@<n>` when
   * it has none); absent in the flow. A STATIC button inside a fixed floating
   * CTA sits over whatever is under the viewport corner on every page — not a
   * collision, and `position` alone could not say so (TTG gap #29).
   */
  layer?: string;
  /**
   * The browser paints nothing here: computed `visibility` is not `visible`
   * (it inherits, so a closed drawer's whole interior carries it). Painting
   * only — the box still takes part in layout, so a hidden ABSOLUTE panel still
   * widens the page. `aria-hidden` is not read: it hides from assistive tech,
   * not from the eye (review of v0.100.4).
   */
  hidden?: true;
  /**
   * Self or an ancestor is `position: fixed` — out of the page's scrollable
   * overflow. A closed drawer parked off-screen BY DESIGN is hidden AND here,
   * and only that pair is exempt from the width checks (TTG gap #60).
   */
  inFixed?: true;
  /**
   * The box around it that scrolls sideways and is itself on the screen (a
   * carousel's track): its span, and `from`..`to`, how far its scrolling reaches
   * from here. What waits in that reach is no page overflow. `hidden`/`clip` does
   * NOT count: what it cuts off is lost.
   */
  inTrack?: { x: number; w: number; from: number; to: number };
  /**
   * TEXT ELEMENTS ONLY (heading, text, button, text-dataset): the computed ink
   * and the ground it actually reads on — every translucent background up to
   * the first opaque one composited over white (TTG gap #65). `overImage`
   * instead when a background image, video, canvas or picture sits in that
   * chain: a picture has no one colour, so contrast is not judged there.
   */
  fg?: string;
  bg?: string;
  overImage?: true;
}

export type ShotFormat = 'jpeg' | 'png';

export interface Shot {
  width: number;
  /** Base64 of the encoded image; `mimeType` says which encoding. */
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png';
  boxes: Box[];
}

/** The three widths the platform's own breakpoints care about. */
export const DEFAULT_WIDTHS = [1440, 768, 390];

/**
 * JPEG at 80 by default. A full-page storefront screenshot is a third the
 * bytes as JPEG and encodes faster than PNG, and neither changes what the
 * agent pays for: the client prices an image by its PIXEL dimensions, not by
 * its byte size, so the format moves bytes on the wire and latency, not
 * tokens. PNG stays available for the one case JPEG is wrong — judging an
 * exact colour, where 8×8 block artefacts would put a tint on a flat fill.
 */
const DEFAULT_FORMAT: ShotFormat = 'jpeg';
const JPEG_QUALITY = 80;

/**
 * Launch the SYSTEM Chrome — `channel: 'chrome'`, not a bundled browser.
 *
 * `playwright-core` ships no browsers, so installing this package downloads
 * nothing. When Chrome is absent the launch throws, and this re-throws NAMING
 * it: a vision loop that quietly returns a blank image is worse than one that
 * refuses, because the agent would go on to judge a page it never saw.
 */
async function launch(): Promise<Browser> {
  try {
    return await launchChrome();
  } catch (err) {
    if (err instanceof ChromeStalled) throw err;
    throw new Error(
      'sbuilder: could not launch Google Chrome for the screenshot. sb_look needs Chrome ' +
        `installed — playwright-core bundles no browser. Underlying error: ${String(err)}`,
    );
  }
}

type Launcher = () => Promise<Browser>;
// Playwright installs its OWN SIGINT/SIGTERM/SIGHUP handlers by default, and
// its SIGTERM handler closes browsers without exiting. Its handlers live until
// the browser process closes, so a signal re-raised by this module could land
// while Playwright is still listening and the server would survive a signal it
// should die on. `src/index.ts` owns the handlers; Playwright gets none.
const realLauncher: Launcher = () =>
  chromium.launch({
    channel: 'chrome',
    headless: true,
    // WebRTC is UDP and would walk past the egress proxy (egress.ts): 4 packets → 0.
    args: ['--webrtc-ip-handling-policy=disable_non_proxied_udp'],
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
  });
let launcher: Launcher = realLauncher;

/**
 * Tests only: swap the thing that launches Chrome. A throwing launcher
 * exercises the missing-Chrome message without uninstalling Chrome, and a
 * counting one proves the browser is reused rather than assumed to be.
 * Pass nothing to restore the real one.
 */
export function setLauncherForTest(fn?: Launcher): void {
  launcher = fn ?? realLauncher;
}

/**
 * A FRESH Chrome — not the pool — bounded by `deadline`, its pid noted while it
 * still answers. `capture.ts` launches through this too, so one launcher (and
 * one test seam) serves both, while each keeps a browser of its own.
 */
export async function launchChrome(): Promise<Browser> {
  const launching = launcher();
  try {
    const b = await deadline(launching, 'start', stallMs * 2);
    void pidOf(b);
    return b;
  } catch (e) {
    // The deadline lost the race, not the launch: a Chrome that answers late is
    // still a process nobody holds. Release it when it arrives (review of v0.100.5).
    if (e instanceof ChromeStalled) void launching.then((late) => release(late), () => {});
    throw e;
  }
}

/**
 * A CHROME STEP THAT NEVER ANSWERS MEANS A WEDGED CHROME, and nothing else bounds it.
 *
 * MEASURED in the full browser suite on a busy machine: a `launch` that never
 * returned, and a `newPage` that never answered — not one stderr line from that
 * Chrome afterwards — while a fresh Chrome a moment later answered at once.
 * `newPage` takes no timeout and `launch` defaults to 180s, so the caller simply
 * hung: a test to its 60s limit, the pool's every later shot behind the same
 * handle, and in the server every later tool call, because calls run one at a
 * time. Healthy, the same steps took ≤3.7s at a load average of 47; the deadline
 * is four times that, and missing it costs a relaunch, not a failure.
 *
 * A LAUNCH GETS TWICE THAT (30s). It is the heaviest step under CPU contention
 * (process spawn, profile, CDP handshake) and the review of v0.100.5 saw 15s
 * expire on a launch that was merely slow — and a missed launch deadline spends
 * a SECOND launch on the same overloaded machine, the opposite of relief. A tab
 * or an evaluate is cheap, so it keeps 15s: there a miss really means a wedge.
 */
let stallMs = 15_000;

/** Tests only: shorten the stall deadline. Pass nothing to restore it. */
export function setStallForTest(ms = 15_000): void {
  stallMs = ms;
}

export class ChromeStalled extends Error {}

/** `step`, or `ChromeStalled` once it has not answered for `ms`. */
export function deadline<T>(step: Promise<T>, what: string, ms = stallMs): Promise<T> {
  return Promise.race([
    step,
    // `ref: false`: a pending deadline never keeps a finished process alive.
    sleep(ms, undefined, { ref: false }).then((): never => {
      throw new ChromeStalled(
        `sbuilder: Chrome did not ${what} within ${ms / 1000}s. A busy machine can wedge one, ` +
          'and a fresh one usually answers at once: repeat the call.',
      );
    }),
  ]);
}

/**
 * A BEST-EFFORT page step: its own failure is swallowed (a page that refuses a
 * stylesheet is still worth photographing), a STALL is not — a wedged Chrome
 * answers no later step either, and swallowing it here would only move the
 * hang to the next unbounded call.
 */
function soft<T>(step: Promise<T>, what: string, fallback: T, ms?: number): Promise<T> {
  return deadline(step, what, ms).catch((e: unknown) => {
    if (e instanceof ChromeStalled) throw e;
    return fallback;
  });
}

/**
 * ONE Chrome per process, launched on first use and kept.
 *
 * Launching Chrome was the largest fixed cost of every `sb_look` — roughly a
 * second before a single pixel is drawn — and a vision loop calls it after
 * every edit. The browser is process state, not call state: it is launched
 * lazily, reused while it is still connected, and relaunched if Chrome went
 * away underneath (crashed, was killed, closed by a test). `browserPromise`
 * rather than `browser` so two concurrent first calls share one launch instead
 * of racing to start two.
 */
let browserPromise: Promise<Browser> | undefined;

async function browser(): Promise<Browser> {
  if (browserPromise) {
    const b = await browserPromise.catch(() => undefined);
    if (b?.isConnected()) return b;
    browserPromise = undefined;
  }
  const p = launch();
  browserPromise = p;
  // A failed launch must not be cached as "the browser": the next call has to
  // try again, and report again, rather than replay the first failure forever.
  p.catch(() => {
    if (browserPromise === p) browserPromise = undefined;
  });
  return p;
}

/** Close the shared Chrome, if one is open. Idempotent; never throws. */
export async function closeBrowser(): Promise<void> {
  const p = browserPromise;
  browserPromise = undefined;
  if (!p) return;
  const b = await p.catch(() => undefined);
  if (b) await release(b);
}

/**
 * The OS pid of a launched Chrome, asked ONCE and kept — ideally right after the
 * launch, while it still answers; the one that needs killing is the one that has
 * stopped answering. `launch()` has no `browser.process()`, and CDP's
 * `SystemInfo.getProcessInfo` is the door.
 */
const pids = new WeakMap<Browser, Promise<number | undefined>>();

export function pidOf(b: Browser): Promise<number | undefined> {
  let pid = pids.get(b);
  if (!pid) {
    // Inside `then`, so a handle that cannot open a CDP session (a test double, a
    // non-Chromium browser) rejects into the catch rather than throwing past it.
    pid = Promise.resolve()
      .then(() => b.newBrowserCDPSession())
      .then((s) => s.send('SystemInfo.getProcessInfo'))
      .then((r) => r.processInfo.find((p) => p.type === 'browser')?.id)
      .catch(() => undefined);
    pids.set(b, pid);
  }
  return pid;
}

/**
 * CLOSE A THROWAWAY CHROME WITHOUT WAITING OUT ITS TEARDOWN.
 *
 * `browser.close()` waits for Chrome to EXIT, with no deadline of its own. On a
 * busy machine Chrome's graceful shutdown stalls until its own watchdog fires —
 * MEASURED in the full browser suite: "Teardown watchdog expired; recording dump
 * and terminating" exactly 10.1s after the close, then a crash dump, exit code 2,
 * 10-24s per close. Every import paid it after its result was already in hand,
 * and a 10s test hook could never outlast it. Unloaded, the same close is 0.25s.
 *
 * Every Chrome here runs on a temporary profile Playwright deletes afterwards, so
 * a graceful exit saves nothing. A healthy close is still waited for; one that
 * outlives `graceMs` is SIGKILLed as a process GROUP (Playwright spawns Chrome
 * detached, so its pid leads the group and the helpers go with it), and
 * Playwright's own exit handler then removes the profile.
 */
export async function release(b: Browser, graceMs = 3_000): Promise<void> {
  // Bounded too: a wedged Chrome may not answer the question either.
  const pid = await Promise.race([pidOf(b), sleep(graceMs, undefined, { ref: false })]);
  const closing = b.close().catch(() => {});
  const stalled = await Promise.race([closing.then(() => false), sleep(graceMs, true, { ref: false })]);
  // No pid, no kill: Chrome's own watchdog still ends it, just not on our clock.
  // `pid > 1` before `kill(-pid)`: -1 is EVERY process this user may signal.
  // CDP only ever answers a real pid; this guards the day it does not.
  if (!stalled || !pid || pid <= 1) return;
  for (const target of [-pid, pid]) {
    try {
      process.kill(target, 'SIGKILL');
      break;
    } catch {
      // Not a group leader (or Windows, which has no groups): the pid alone.
    }
  }
  await closing;
}

/**
 * A kept browser is a child process, and a child process outlives a parent that
 * forgets it. The MCP server closes it on every way out (stdin close, SIGINT,
 * SIGTERM) in `src/index.ts`, which owns the signal handlers: a second handler
 * here re-raised the signal the moment Chrome was closed — at once when none was
 * open — and killed the process before the server signed its device session out.
 *
 * THERE USED TO BE A `beforeExit` HANDLER HERE TOO, and it could never fire.
 * `beforeExit` runs when the event loop DRAINS, and an open browser connection
 * is exactly what keeps it from draining — so in the one situation the handler
 * described (a caller that finished and forgot to close) it was unreachable, and
 * in the other (nothing open) it had nothing to do. Proved by measurement: a
 * script that took one screenshot and returned was still alive twenty seconds
 * later, and two of them were killed by the OS for memory during this repo's own
 * development. `playwright-core` exposes no `browser.process()` for `launch()`,
 * so there is nothing to `unref` and no way to make it reachable.
 *
 * SO THE CONTRACT IS EXPLICIT: a caller that is not a long-running server must
 * call `closeBrowser()` when it is done — a `finally` block, not a hope. The
 * pooling is deliberate (a vision loop shoots constantly and must not pay a
 * launch each time); the cost of it is this one line at every other call site.
 */
/**
 * Photograph a rendered page at several widths, and measure every node.
 *
 * The boxes are the load-bearing half. `cursor` frames on the live-edit socket
 * carry LAYOUT pixels — the canvas is zoomed per viewer, so a screen coordinate
 * lands somewhere else on a peer with a different window — and nothing else in
 * this server knows where a node ended up. Measured here, the agent's cursor
 * moves to the element it is about to change instead of to a made-up number.
 *
 * The widths are shot IN PARALLEL, each in its own page of the one shared
 * browser, and the array comes back in the order `widths` was given — the
 * caller reads `shots[0]` as `widths[0]`. If a width fails, the error thrown is
 * whichever failed FIRST IN TIME, not first in `widths`: with parallel pages
 * those differ, so an error naming a width names the one that actually failed,
 * and a second failing width may go unmentioned.
 */
export async function shoot(
  url: string,
  opts: ShootOpts = {},
): Promise<Shot[]> {
  try {
    return await shootWith(await browser(), url, opts);
  } catch (e) {
    if (!(e instanceof ChromeStalled)) throw e;
    // The pool would hand every later call this same wedged handle: replace it, once.
    // CAVEAT: this closes the SHARED Chrome, so a second shoot() running at the same
    // moment loses its tabs mid-shot. In the server sb_look is the only caller and
    // runs on the serial queue (src/mcp/serial.ts — it is not in SESSION_FREE), so
    // two shots never overlap; a script calling shoot() in parallel owns that risk.
    await closeBrowser();
    return shootWith(await browser(), url, opts);
  }
}

interface ShootOpts {
  widths?: number[];
  node?: string;
  pad?: number;
  format?: ShotFormat;
  open?: string;
  /** Send every byte through the egress proxy: for an address a tool argument chose. */
  publicOnly?: boolean;
}

async function shootWith(
  b: Browser,
  url: string,
  opts: ShootOpts,
): Promise<Shot[]> {
  const widths = opts.widths ?? DEFAULT_WIDTHS;
  const format = opts.format ?? DEFAULT_FORMAT;
  // Each page closes in ITS OWN finally. A list of pages closed after
  // Promise.all would miss a page whose `newPage` resolved after the first
  // rejection — and now that the browser lives for the whole process, a leaked
  // tab is leaked forever rather than until the next call.
  return Promise.all(
    widths.map(async (width) => {
      const page = await deadline(
        b.newPage({ viewport: { width, height: 900 }, ...(opts.publicOnly ? await guardedTab() : {}) }),
        'open a tab',
      );
      try {
        return await shootOne(page, url, width, format, opts);
      } catch (e) {
        throw opts.publicOnly ? await explainRefusal(url, e) : e;
      } finally {
        // Bounded: a wedged Chrome does not answer a close either, and an
        // unbounded one here would hang the stall it is unwinding from. Swallowed
        // whole, so the error that brought us here is the one reported.
        await deadline(page.close(), 'close a tab').catch(() => undefined);
      }
    }),
  );
}

/**
 * Why `url` may not be photographed from this machine, or undefined. The cheap
 * up-front answer for a clear error; the ENFORCEMENT is the egress proxy, which
 * re-checks the address it actually dials for every request (egress.ts).
 */
export async function blockedUrl(url: string): Promise<string | undefined> {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return 'not a URL';
  }
  if (u.protocol !== 'https:') return `scheme ${u.protocol} (only https is photographed)`;
  const r = await resolvePublic(u.hostname);
  return 'refused' in r ? r.refused : undefined;
}

/**
 * ONE VIEWPORT of a page as JPEG — the dashboard/gallery thumbnail shape (the top
 * of the homepage, not the whole scroll), small enough for the 2 MB preview cap.
 * Same pooled browser, same bounded settle, same stall recovery as `shoot`.
 */
export async function snapshot(
  url: string,
  opts: { width?: number; height?: number; allowPrivate?: boolean } = {},
): Promise<Uint8Array> {
  if (!opts.allowPrivate) {
    const why = await blockedUrl(url);
    if (why) throw new Error(`refusing to photograph ${why}`);
  }
  const once = async (b: Browser) => {
    // ITS OWN CONTEXT, every byte through the egress proxy: redirects, frames,
    // images, sockets and re-resolved names all meet the address check at the
    // moment of the connect (measured: a local server saw 0 hits from 127.0.0.1,
    // localhost, [::1], <img>, <iframe> and fetch; 1 hit with no proxy).
    // `<-loopback>` is belt and braces: Chrome documents an implicit "never proxy
    // localhost" rule, which this Chromium did NOT apply to a context proxy
    // (also measured) — the flag keeps it that way if a version starts to. A
    // service worker could fetch outside the page's view, so none may register.
    const context = await deadline(
      b.newContext({
        viewport: { width: opts.width ?? 1440, height: opts.height ?? 1080 },
        serviceWorkers: 'block',
        ...(opts.allowPrivate ? {} : await guardedTab()),
      }),
      'open a context',
    );
    const page = await deadline(context.newPage(), 'open a tab');
    try {
      // A 404/500 page is not the site — photographing it would make a broken
      // card look like a real one.
      const res = await page.goto(url, { waitUntil: 'load', timeout: 30_000 });
      if (res && !res.ok()) throw new Error(`the page answered HTTP ${res.status()}`);
      await settleDom(page);
      // A blank page photographs as a white card, which hides the "no picture"
      // gap an operator would otherwise see. Refuse it instead.
      const shows = await deadline(
        page.evaluate(() => {
          const d = document as unknown as { body?: { innerText: string }; querySelector(sel: string): unknown };
          return !!d.body && (d.body.innerText.trim().length > 0 || d.querySelector('img,picture,video,svg,canvas') !== null);
        }),
        'read the page',
      );
      if (!shows) throw new Error('the page shows nothing yet');
      return new Uint8Array(await deadline(page.screenshot({ type: 'jpeg', quality: JPEG_QUALITY }), 'take the screenshot'));
    } finally {
      await deadline(context.close(), 'close a tab').catch(() => undefined);
    }
  };
  try {
    return await once(await browser());
  } catch (e) {
    if (!(e instanceof ChromeStalled)) throw e;
    await closeBrowser();
    return once(await browser());
  }
}

/**
 * WAIT FOR THE PAGE TO STOP CHANGING, not for the network to go quiet.
 *
 * This used to be `waitForLoadState('networkidle', { timeout: 2_500 })`, with a
 * comment explaining that a storefront never goes idle — the cart island polls,
 * a session endpoint answers 401 forever. That was correct, and it meant the
 * wait ALWAYS ran to its cap: measured at 2502 ms on every single look, three
 * runs out of three, against a 2847 ms total. Eighty-eight per cent of a
 * screenshot was a timeout the code already knew would never resolve, paid after
 * every edit of a vision loop.
 *
 * A MutationObserver answers the question actually being asked — has the page
 * finished rendering — and answers it the moment it is true. Measured on the
 * same three pages: 400-460 ms, with identical content on screen (images,
 * prices, no empty states). The storefront renders its lists SERVER-side, so
 * everything is present a few hundred ms after `load`; the old wait bought
 * nothing but latency.
 *
 * Bounded twice over, and both bounds matter: `quiet` is how long nothing may
 * change before the page counts as settled, and `cap` stops an animation or a
 * polling widget from holding the shot forever. A page that never settles is
 * photographed anyway — a late picture beats none.
 */
export async function settleDom(page: Page, capMs = 2_000): Promise<void> {
  await soft(
    page.evaluate(
      ({ quiet, cap }) =>
        new Promise<void>((resolve) => {
          const start = Date.now();
          let last = Date.now();
          const mo = new MutationObserver(() => {
            last = Date.now();
          });
          mo.observe(document.documentElement, {
            subtree: true,
            childList: true,
            attributes: true,
            characterData: true,
          });
          const tick = setInterval(() => {
            const now = Date.now();
            if (now - last >= quiet || now - start >= cap) {
              clearInterval(tick);
              mo.disconnect();
              resolve();
            }
          }, 50);
        }),
      // The CAP is a knob because 2,000 ms is right for a healthy origin and
      // wrong for a struggling one. MEASURED on ttgshop.vn while it was taking
      // 45s to answer: the capture returned 6 text nodes and 114 characters of
      // a page that holds 2,396 — 4.8% — and reported NO error, because
      // settling is not failing. A silent thin import is worse than a refused
      // one, and the shoot path keeps the default it was tuned for.
      { quiet: 250, cap: capMs },
    ),
    'settle',
    undefined,
    // The in-page cap bounds a page that keeps changing; this bounds a Chrome
    // that stopped answering altogether.
    capMs + stallMs,
  );
}

/**
 * WALK THE PAGE so its lazy images load, then come back to the top.
 *
 * `fullPage: true` does NOT scroll: Playwright resizes the capture, and an
 * `<img loading="lazy">` below the fold never enters the viewport, never
 * fetches, and photographs as an empty box. The renderer marks every image
 * below the first screen lazy, so this hit the one thing the vision loop exists
 * to judge — measured on a real storefront: 4 of the page's images unloaded
 * before the walk, 0 after. The agent saw four blank product cards on a page a
 * shopper sees four photos on, and the honest reading of that picture is "the
 * images are broken", which would send it to fix something that works.
 *
 * BOUNDED at every step, because a shot that never happens is worse than one
 * taken a beat early: the walk is capped, and the wait for decoding gives up
 * rather than hanging on an image the server will never send.
 */
async function settleLazyImages(page: Page): Promise<void> {
  // A page with nothing lazy has nothing to walk for, and the walk is 60 ms a
  // screen. Checked rather than assumed: the renderer marks images below the
  // first screen lazy, so a short page legitimately has none.
  const lazy = await soft(
    page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').length),
    'count images',
    1,
  );
  if (!lazy) return;
  await soft(
    page.evaluate(async () => {
      const step = window.innerHeight || 900;
      const end = document.body.scrollHeight;
      // A very long page is walked in bigger strides rather than not at all.
      const stride = Math.max(step, Math.ceil(end / 40));
      for (let y = 0; y < end; y += stride) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(() => r(undefined), 60));
      }
      window.scrollTo(0, 0);
    }),
    'walk the page',
    undefined,
  );
  // Give what the walk started a chance to arrive. `complete` is false while a
  // fetch is in flight; a decoded-but-broken image reports complete with a zero
  // natural width, and that is a REAL defect the shot should show, so it is not
  // waited on.
  await soft(
    page.waitForFunction(
      () => [...document.querySelectorAll('img')].every((i) => i.complete === true),
      undefined,
      { timeout: 3_000 },
    ),
    'load images',
    undefined,
  );
}

/**
 * SETTLE EVERY ENTRANCE ANIMATION, or photograph a band that is not there.
 *
 * A still picture wants the page a visitor ends up looking at, and the settled
 * state of every entrance animation is "visible". Two ways a correct page
 * photographs BLANK without this, both of them new since the platform shipped
 * 46 effects and a scroll trigger, and both silent:
 *
 *   - `trigger: "view"` compiles to `animation-timeline: view()`, whose progress
 *     is a function of where the element sits in the scrollport. The walk above
 *     scrolls and then RETURNS TO THE TOP, so every revealed section is back at
 *     its `from` keyframe — `opacity: 0` — at the moment the shutter opens.
 *     MEASURED: a four-band page photographed with the third band entirely
 *     empty, the other three correct.
 *   - `fill: both` applies the `from` keyframe during a `delay`, so a section
 *     with a delay long enough to outlast the settle photographs blank too.
 *
 * The honest reading of either picture is "this band is broken", which sends
 * the caller to fix a page that works — the same failure the lazy-image walk
 * above exists to prevent, arriving by a different route that the walk cannot
 * fix because the walk's own return to the top is what causes it.
 *
 * `animation: none` rather than forcing the timeline to `auto`: that one
 * RESTARTS the animation against the document timeline and the shot catches it
 * mid-flight (measured at opacity 0.317). Removing the animation drops the
 * element to its own declared style, which for every entrance effect here is
 * exactly the end state — measured back at opacity 1, with the band's text on
 * screen.
 *
 * Best-effort: a page that refuses a stylesheet is still worth photographing.
 */
async function settleAnimations(page: Page): Promise<void> {
  // TRANSITION TOO: an overlay opened just before measuring slides in under
  // its own transition (cart drawer `transform .25s`), and a shot mid-slide
  // measures a box that is not where it ends. `none` jumps to the end value.
  // KNOWN GAP: a reveal chained to ANOTHER element's `transitionend` stays at its
  // start — with no transition, `transitioncancel` fires instead. web_builder's
  // own runtime never listens for `transitionend`; hand-written custom-code can.
  await soft(
    page.addStyleTag({ content: '*,*::before,*::after{animation:none !important;transition:none !important}' }),
    'settle animations',
    undefined,
  );
}

/**
 * STAND EVERY SCROLLED CAROUSEL STILL, or the camera moves it.
 *
 * A full-page capture of a page taller than the window changes `vh` for a
 * moment. Cards sized by it collapse, the track is clamped off its position and
 * put back, and the scroll event reaches the page: a carousel that marks the card in the middle marked its NEIGHBOUR, and
 * was photographed showing look 2's pieces under "1 / 4" (measured 2026-12-26,
 * about one shot in four; a real window resize moves nothing). So the offset
 * becomes a `translate` on the cards, the scroller has no position left to
 * lose, and no scroll event gets past the window. After measuring, last thing.
 */
async function holdTracks(page: Page): Promise<void> {
  await soft(
    page.evaluate(() => {
      const win = window as unknown as {
        addEventListener(t: string, f: (e: { stopImmediatePropagation(): void }) => void, capture: boolean): void;
      };
      for (const t of ['scroll', 'scrollend']) win.addEventListener(t, (e) => e.stopImmediatePropagation(), true);
      type Track = { scrollLeft: number; children: Iterable<Styled> } & Styled;
      type Styled = { getBoundingClientRect(): { x: number }; style: { setProperty(k: string, v: string, p: string): void } };
      for (const el of document.querySelectorAll('body *') as unknown as Iterable<Track>) {
        const x = el.scrollLeft;
        if (!x) continue;
        el.style.setProperty('scroll-snap-type', 'none', 'important');
        el.style.setProperty('scroll-behavior', 'auto', 'important');
        // By how far each one MOVED, not by the offset: a stuck column and a box placed
        // from outside the track do not ride it.
        const stood = [...el.children].map((c) => ({ c, x: c.getBoundingClientRect().x }));
        el.scrollLeft = 0;
        for (const { c, x: was } of stood) {
          const by = was - c.getBoundingClientRect().x;
          if (!by) continue;
          const { translate } = getComputedStyle(c);
          const [across, ...rest] = translate === 'none' ? ['0px'] : translate.split(' ');
          c.style.setProperty('translate', [`calc(${across} + ${by}px)`, ...rest].join(' '), 'important');
        }
      }
    }),
    'hold the carousels',
    undefined,
  );
}

async function shootOne(
  page: Page,
  url: string,
  width: number,
  format: ShotFormat,
  opts: { node?: string; pad?: number; open?: string },
): Promise<Shot> {
  // LOAD, then a BOUNDED settle — never `networkidle` alone.
  //
  // A storefront keeps connections open: the cart island polls, a customer
  // session endpoint answers 401 forever for a visitor. `networkidle` waits for
  // a quiet moment that never comes and the whole look times out, so a
  // published page — the only place store data renders — could not be
  // photographed at all. Found the first time sb_look was aimed at a real
  // storefront. The settle is best-effort: if the page does go quiet, the shot
  // waits for it; if it never does, the shot happens anyway.
  await page.goto(url, { waitUntil: 'load', timeout: 30_000 });

  // OPEN THE OVERLAY BEFORE MEASURING, or it cannot be photographed at all.
  //
  // A closed drawer is `visibility:hidden` and translated 105% off-screen
  // (`render/nodes/cart-drawer/css.go`), so it measures at x=1461 on a 1440
  // viewport and `page.screenshot({clip})` fails outright: "Clipped area is
  // either empty or outside the resulting image". That made the ONE surface this
  // repo's own guidance insists you look at — "open the cart drawer and look,
  // before calling a site done" — the one surface `sb_look` could not show.
  //
  // `is-open` is the platform's OWN mechanism, not a hack around it: the same
  // class the storefront's cart button toggles, whose rule is `transform:none`
  // plus `visibility:visible`. The scrim takes it too, so the shot matches what
  // a shopper sees rather than a panel floating over bare page.
  if (opts.open) {
    await deadline(page.evaluate((id) => {
      // The narrow `document` shim this file declares is for the MEASUREMENT
      // pass; here the real DOM is what runs, so reach it through the cast
      // rather than widening a shim that exists to keep that pass honest.
      const d = document as unknown as {
        getElementById(id: string): { classList: { add(c: string): void } } | null;
        querySelectorAll(sel: string): Array<{ classList: { add(c: string): void } }>;
      };
      d.getElementById(id)?.classList.add('is-open');
      for (const s of d.querySelectorAll('.wb-cart-scrim')) s.classList.add('is-open');
    }, opts.open), 'open the overlay');
  }

  await settleDom(page);
  await settleLazyImages(page);
  await settleAnimations(page);
  // A RENDERED page carries its node ids as the HTML `id` attribute — not as
  // `data-node-id`, which is the editor CANVAS's hook and never reaches the
  // renderer. Selecting the canvas attribute here returned an empty box list
  // on every real page, silently: the screenshots looked fine, and the half
  // of this function that exists to place the presence cursor did nothing.
  // Found by running it against the Go renderer.
  //
  // Ids are filtered by SHAPE (`xx_8hex`, plus ROOT) rather than taken from
  // every `[id]`, so a wrapper or an anchor target cannot be mistaken for a
  // node. `type` is read off the leading `wb-` class, which is the only type
  // signal the render emits; the caller already knows the real types from
  // sb_outline, so this is a convenience, not a contract.
  const boxes = (await deadline(page.evaluate(() => {
    // No named inner function: a transpiler's `__name` wrapper would not exist
    // in the page (the vision skill's evaluate trap).
    const anon = new Map<unknown, string>();
    return [...document.querySelectorAll('[id]')]
      .filter((el) => el.id === 'ROOT' || /^[a-z]{2}_[0-9a-f]{8}$/.test(el.id))
      .map((el) => {
        const r = el.getBoundingClientRect();
        const wb = String(el.className || '')
          .split(/\s+/)
          .find((c) => c.startsWith('wb-'));
        const cs = getComputedStyle(el);
        const own = (el.textContent ?? '').trim();
        // THE GROUND TEXT READS ON (TTG gap #65). Inline, no helper functions:
        // the evaluate trap. Self upward to the first opaque background,
        // translucent layers kept to composite; a picture anywhere stops it.
        let ink: { fg: string; bg: string } | undefined;
        let overImage = false;
        if (own && ['heading', 'text', 'button', 'text-dataset'].includes(wb ? wb.slice(3) : '')) {
          const layers: number[][] = [];
          for (let e: DomEl | null = el; e; e = e.parentElement) {
            const s = getComputedStyle(e);
            const media = (e as unknown as { querySelector(q: string): unknown }).querySelector(
              ':scope > video, :scope > canvas, :scope > picture, :scope > iframe',
            );
            if ((s.backgroundImage && s.backgroundImage !== 'none') || media) {
              overImage = true;
              break;
            }
            const m = /rgba?\(([^)]+)\)/.exec(s.backgroundColor);
            const p = m ? m[1].split(/[\s,/]+/).filter(Boolean).map(Number) : [];
            const a = p.length > 3 ? p[3] : p.length ? 1 : 0;
            if (a > 0) layers.push([p[0], p[1], p[2], a]);
            if (a >= 1) break;
          }
          if (!overImage) {
            let base = [255, 255, 255];
            for (let i = layers.length - 1; i >= 0; i--) {
              const [r, g, b, a] = layers[i];
              base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), b * a + base[2] * (1 - a)];
            }
            ink = { fg: cs.color, bg: `rgb(${base.map((c) => Math.round(c)).join(', ')})` };
          }
        }
        let layer: string | undefined;
        let inFixed = false;
        for (let e: DomEl | null = el; e && !inFixed; e = e.parentElement) {
          const p = getComputedStyle(e).position;
          inFixed = p === 'fixed';
          if (layer !== undefined || !['absolute', 'fixed', 'sticky'].includes(p)) continue;
          if (!e.id && !anon.has(e)) anon.set(e, `@${anon.size}`);
          layer = e.id || anon.get(e);
        }
        // Up the CONTAINING blocks: an absolute child is not clipped by a scroller
        // between it and its positioned ancestor.
        let inTrack: { x: number; w: number; from: number; to: number } | undefined;
        for (let e: DomEl | null = inFixed ? null : el; e; ) {
          // Inline on purpose: a named helper here is a `__name` call in the browser.
          e = getComputedStyle(e).position === 'absolute' ? (e as unknown as { offsetParent: DomEl | null }).offsetParent : e.parentElement;
          if (!e?.parentElement?.parentElement) break; // body scrolls the page, not a track
          if (!['auto', 'scroll'].includes(getComputedStyle(e).overflowX)) continue;
          const track = e as unknown as {
            scrollLeft: number;
            scrollWidth: number;
            clientLeft: number;
            clientWidth: number;
            getBoundingClientRect(): { x: number; width: number };
          };
          const t = track.getBoundingClientRect();
          if (t.x >= -1 && t.x + t.width <= window.innerWidth + 1) {
            // Right to left the scroll starts at the right edge and counts down from 0.
            const rtl = getComputedStyle(e).direction === 'rtl';
            const from = t.x + track.clientLeft + (rtl ? track.clientWidth - track.scrollLeft - track.scrollWidth : -track.scrollLeft);
            inTrack = { x: Math.round(t.x), w: Math.round(t.width), from: Math.round(from), to: Math.round(from + track.scrollWidth) };
            break;
          }
          // Off the screen itself: a scrolling box in a card that waits. Its track is further up.
        }
        return {
          id: el.id,
          type: wb ? wb.slice(3) : '',
          x: Math.round(r.x),
          y: Math.round(r.y),
          w: Math.round(r.width),
          h: Math.round(r.height),
          fontPx: Math.round(parseFloat(cs.fontSize) || 0),
          hasText: own.length > 0,
          position: cs.position,
          ...(layer ? { layer } : {}),
          ...(cs.visibility !== 'visible' ? { hidden: true } : {}),
          ...(inFixed ? { inFixed: true } : {}),
          ...(inTrack ? { inTrack } : {}),
          ...(ink ?? {}),
          ...(overImage ? { overImage: true } : {}),
        };
      });
  }), 'measure the page')) as Box[];

  // ZOOM. A designer does not judge a card by looking at the whole page, and
  // a full-page shot of a long storefront makes one card a few pixels tall.
  // The clip comes from the SAME measurement pass the boxes do, so what is
  // framed is exactly what `sb_set` addresses.
  let clip: { x: number; y: number; width: number; height: number } | undefined;
  if (opts.node) {
    const box = boxes.find((b) => b.id === opts.node);
    if (!box) {
      throw new Error(
        `sbuilder: node "${opts.node}" is not on the rendered page at ${width}px. It may be ` +
          'hidden at this breakpoint, or not saved yet — sb_look renders the STORED draft.',
      );
    }
    if (box.w === 0 || box.h === 0) {
      throw new Error(
        `sbuilder: node "${opts.node}" renders with no size at ${width}px (${box.w}×${box.h}) — ` +
          'nothing to photograph. It is collapsed or empty; sb_review will say which.',
      );
    }
    const pad = opts.pad ?? 16;
    clip = {
      x: Math.max(0, box.x - pad),
      y: Math.max(0, box.y - pad),
      width: Math.min(width, box.w + pad * 2),
      height: box.h + pad * 2,
    };
  }

  await holdTracks(page);

  // `fullPage` STAYS ON WITH A CLIP, and dropping it was a real bug: without it
  // the screenshot is of the VIEWPORT, so a clip is only satisfiable inside the
  // first 900px and framing anything further down failed outright with
  // "Clipped area is either empty or outside the resulting image" — naming
  // neither the node nor the reason. Measured on a 4,051px page: framing a
  // section at y=2000 was impossible, which is most of any real page. With
  // fullPage on, the clip is in PAGE coordinates, which is what the boxes the
  // clip is computed from are already in.
  const bytes = await page.screenshot({
    ...(format === 'jpeg' ? { type: 'jpeg', quality: JPEG_QUALITY } : { type: 'png' }),
    fullPage: true,
    ...(clip ? { clip } : {}),
  });
  return {
    width,
    imageBase64: bytes.toString('base64'),
    mimeType: format === 'jpeg' ? 'image/jpeg' : 'image/png',
    boxes,
  };
}
