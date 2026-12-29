import { describe, it, expect, vi, afterAll, afterEach } from 'vitest';
import { spawn } from 'node:child_process';
import { chromium, type Browser } from 'playwright-core';
import { previewUrl } from '../src/vision/preview.js';
import { capture, captureMany, crawlLinks } from '../src/vision/capture.js';
import {
  shoot,
  closeBrowser,
  setLauncherForTest,
  setStallForTest,
  release,
  deadline,
  ChromeStalled,
} from '../src/vision/shoot.js';
import { Session } from '../src/transport/auth.js';
import { diffImages, closeDiffBrowser } from '../src/vision/imagediff.js';
import { measure } from '../src/vision/measure.js';

function ctxWith(f: typeof fetch) {
  const s = new Session('http://x', f);
  (s as unknown as { access: string }).access = 'jwt';
  return { base: 'http://x', session: s, fetchImpl: f };
}

describe('previewUrl()', () => {
  it('unwraps the preview envelope', async () => {
    const f = vi.fn(
      async () =>
        new Response(JSON.stringify({ preview: { url: 'http://store/_wb/preview?t=abc' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    ) as unknown as typeof fetch;
    expect(await previewUrl(ctxWith(f), 's1', 'pg_1')).toBe('http://store/_wb/preview?t=abc');
  });

  it('resolves a RELATIVE link against the API base - dev returns a path, not a url', async () => {
    const f = vi.fn(
      async () =>
        new Response(JSON.stringify({ preview: { url: '/_wb/preview?t=abc' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    ) as unknown as typeof fetch;
    expect(await previewUrl(ctxWith(f), 's1', 'pg_1')).toBe('http://x/_wb/preview?t=abc');
  });

  it('says what is missing when the server sends no url', async () => {
    const f = vi.fn(
      async () =>
        new Response(JSON.stringify({ preview: {} }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    ) as unknown as typeof fetch;
    await expect(previewUrl(ctxWith(f), 's1', 'pg_1')).rejects.toThrow(/no preview url/i);
  });
});

/**
 * A CHROME THAT STALLS ON THE WAY OUT IS KILLED, NOT WAITED OUT.
 *
 * Measured under a loaded machine (the full browser suite, ten vitest workers):
 * `browser.close()` sat 10.1s until Chrome's own "Teardown watchdog expired;
 * recording dump and terminating", then a crash dump, exit code 2 — 10-24s per
 * close, for a throwaway profile with nothing to save. No Chrome needed here: a
 * real child process stands in for it, and `close()` resolves when it exits,
 * which is what Playwright's does.
 */
describe('release()', () => {
  const fakeChrome = (closeExits: boolean) => {
    const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { detached: true });
    const exited = new Promise<void>((r) => child.once('exit', () => r()));
    const browser = {
      newBrowserCDPSession: async () => ({
        send: async () => ({ processInfo: [{ type: 'browser', id: child.pid, cpuTime: 0 }] }),
      }),
      close: async () => {
        if (closeExits) child.kill('SIGTERM');
        await exited;
      },
    } as unknown as Browser;
    return { child, exited, browser };
  };

  it('kills a Chrome whose teardown stalls once the grace runs out', async () => {
    const { child, browser } = fakeChrome(false);
    const t = Date.now();
    await release(browser, 200);
    expect(Date.now() - t).toBeLessThan(5_000);
    expect(child.signalCode).toBe('SIGKILL');
  }, 10_000);

  it('just waits for a Chrome that closes on its own', async () => {
    const { child, browser } = fakeChrome(true);
    await release(browser, 5_000);
    expect(child.signalCode).toBe('SIGTERM');
  }, 10_000);

  it('never signals pid 1 or below — kill(-1) is every process this user owns', async () => {
    // The spy never delivers anything: the unguarded code would SIGKILL -1.
    const kill = vi.spyOn(process, 'kill').mockImplementation(() => true);
    try {
      for (const id of [1, 0]) {
        const browser = {
          newBrowserCDPSession: async () => ({ send: async () => ({ processInfo: [{ type: 'browser', id }] }) }),
          close: () => new Promise(() => {}),
        } as unknown as Browser;
        await release(browser, 50);
      }
      expect(kill).not.toHaveBeenCalled();
    } finally {
      kill.mockRestore();
    }
  });
});

describe('the fidelity diff browser', () => {
  it('launches through launchChrome, so its pid is known and the test seam reaches it', async () => {
    let launches = 0;
    setLauncherForTest(async () => {
      launches++;
      return { newPage: () => Promise.reject(new Error('stub: no pages')), close: async () => {} } as unknown as Browser;
    });
    try {
      const shot = { imageBase64: '', mimeType: 'image/png' as const };
      await expect(diffImages(shot, shot)).rejects.toThrow(/stub/);
      expect(launches).toBe(1);
    } finally {
      setLauncherForTest();
      await closeDiffBrowser();
    }
  });
});

// Runs WITHOUT Chrome: the launcher is swapped for one that throws, which is
// what a machine with no Chrome looks like from here. The message must name
// Chrome — a blank image would have the agent judge a page it never saw.
describe('shoot() without Chrome', () => {
  afterEach(async () => {
    setLauncherForTest();
    await closeBrowser();
  });

  it('names Chrome when the launch fails, and tries again on the next call', async () => {
    await closeBrowser();
    let launches = 0;
    setLauncherForTest(async () => {
      launches++;
      throw new Error('ENOENT: no such browser');
    });
    await expect(shoot('data:text/html,hi', { widths: [1440] })).rejects.toThrow(
      /could not launch Google Chrome.*ENOENT/s,
    );
    // A failed launch is not cached as "the browser": the second call launches
    // again (and fails again) rather than replaying the first failure.
    await expect(shoot('data:text/html,hi', { widths: [1440] })).rejects.toThrow(/Google Chrome/);
    expect(launches).toBe(2);
  });
});

// Opt-in: launches the system Chrome. Kept out of the default run because a
// machine without Chrome must FAIL LOUDLY when sb_look is used, rather than have
// a test skip quietly and read as green.
describe.runIf(process.env.SB_BROWSER_TEST === '1')('shoot()', () => {
  afterAll(async () => {
    setLauncherForTest();
    await closeBrowser();
  });

  /**
   * FRAMING A NODE BELOW THE FOLD, which used to be impossible.
   *
   * A clip turned `fullPage` OFF, so the screenshot was of the VIEWPORT and a
   * clip was only satisfiable inside the first 900px. Anything further down
   * failed with Playwright's "Clipped area is either empty or outside the
   * resulting image", naming neither the node nor the reason — on a 4,051px
   * page that is most of the page.
   */
  /**
   * TTG GAP #65: the render-side contrast check. White type on the preset's
   * #f7f9fb ground is reported; the same white over a photo is not judged; dark
   * ink through a translucent veil over a light band reads fine.
   */
  it('measures contrast on the render, and skips text over a picture', async () => {
    const html =
      '<div id="fs_00000001" class="wb-flex-section" style="background:#f7f9fb;padding:20px">' +
      '<h2 id="he_00000001" class="wb-heading" style="color:#ffffff">Câu hỏi thường gặp</h2>' +
      '<p id="tx_00000001" class="wb-text" style="color:#191c1e">Đọc được</p></div>' +
      '<div id="fs_00000002" class="wb-flex-section" style="background:linear-gradient(#0008,#0008),#123;padding:20px">' +
      '<h1 id="he_00000002" class="wb-heading" style="color:#ffffff">Trên ảnh</h1></div>' +
      '<div id="fs_00000003" class="wb-flex-section" style="background:#ffffff;padding:20px">' +
      '<div style="background:rgba(0,0,0,0.05)"><p id="tx_00000003" class="wb-text" style="color:#222">Qua lớp phủ</p></div></div>';
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [800] });
    const box = (id: string) => shots[0].boxes.find((b) => b.id === id)!;
    expect(box('he_00000001').bg).toBe('rgb(247, 249, 251)');
    expect(box('he_00000002').overImage).toBe(true);
    const low = measure(shots).filter((f) => f.code === 'low_contrast').map((f) => f.nodeId);
    expect(low).toEqual(['he_00000001']);
  }, 60_000);

  it('frames a node that sits below the first viewport', async () => {
    const html =
      '<div style="height:1600px"></div>' +
      '<div id="fs_11111111" class="wb-flex-section" style="height:200px;background:#E8557A"></div>';
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, {
      widths: [800],
      node: 'fs_11111111',
    });
    expect(shots[0].imageBase64.length).toBeGreaterThan(0);
  }, 60_000);

  it('launches Chrome ONCE and reuses it across calls', async () => {
    // Proved by counting, not assumed: the real launcher is wrapped so every
    // launch is seen, then two looks are taken and only one launch happened.
    //
    // REUSE, NOT STALLS: under a loaded suite the 15s stall deadline once fired on
    // a merely slow Chrome, the retry launched a second one, and this read "2"
    // (review of v0.100.5). The stall path has its own stub tests; here a slow
    // Chrome is waited for, so the count measures pooling and nothing else.
    await closeBrowser();
    setStallForTest(60_000);
    let launches = 0;
    setLauncherForTest(async () => {
      launches++;
      return chromium.launch({ channel: 'chrome', headless: true });
    });
    try {
      const url = 'data:text/html,<p id="tx_00000001" class="wb-text">a</p>';
      await shoot(url, { widths: [390] });
      await shoot(url, { widths: [390] });
      expect(launches).toBe(1);
      // ...and once the browser is gone, the next call launches again rather
      // than failing on a dead handle.
      await closeBrowser();
      await shoot(url, { widths: [390] });
      expect(launches).toBe(2);
    } finally {
      setLauncherForTest();
      setStallForTest();
      await closeBrowser();
    }
  }, 240_000);

  it('shoots the widths in parallel and returns them in the order asked', async () => {
    const html = '<section id="fs_1a2b3c4d" class="wb-flex-section" style="width:200px;height:50px"></section>';
    // Deliberately NOT sorted, so an implementation that returned shots in
    // completion order (the narrow page tends to finish first) would fail.
    const widths = [1440, 390, 768, 1024];
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths });
    expect(shots.map((s) => s.width)).toEqual(widths);
    for (const s of shots) expect(s.boxes[0]).toMatchObject({ id: 'fs_1a2b3c4d', w: 200, h: 50 });
  }, 40_000);

  it('encodes JPEG by default and PNG when asked', async () => {
    const url = 'data:text/html,<p id="tx_00000001" class="wb-text">hello</p>';
    const [jpeg] = await shoot(url, { widths: [390] });
    expect(jpeg.mimeType).toBe('image/jpeg');
    // The bytes must match the label: a JPEG starts FF D8, a PNG with the
    // "\x89PNG" signature. A mimeType that lied would have the client decode
    // the wrong codec.
    expect(Buffer.from(jpeg.imageBase64, 'base64').subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
    const [png] = await shoot(url, { widths: [390], format: 'png' });
    expect(png.mimeType).toBe('image/png');
    expect(Buffer.from(png.imageBase64, 'base64').subarray(1, 4).toString('latin1')).toBe('PNG');
  }, 40_000);

  it('returns an image and the real bounding box of every node id', async () => {
    // Shaped like the RENDERER's own output: node id as the HTML id, type as a
    // leading wb- class. The `nope` div proves an arbitrary id is not a node.
    const html =
      '<section id="fs_1a2b3c4d" class="wb-flex-section" style="width:300px;height:120px"></section>' +
      '<div id="nope" style="width:10px;height:10px"></div>';
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [1440] });
    expect(shots.length).toBe(1);
    expect(shots[0].width).toBe(1440);
    expect(shots[0].imageBase64.length).toBeGreaterThan(100);
    // Asserted field by field rather than by whole-object equality: a box grew
    // fontPx and hasText for the layout measurements, and an exact match would
    // fail every time the shape usefully gains something.
    expect(shots[0].boxes.length).toBe(1);
    expect(shots[0].boxes[0]).toMatchObject({
      id: 'fs_1a2b3c4d',
      type: 'flex-section',
      x: 8,
      y: 8,
      w: 300,
      h: 120,
    });
  }, 30_000);

  const page =
    '<section id="fs_1a2b3c4d" class="wb-flex-section" style="width:300px;height:120px;background:#eee"></section>' +
    '<div id="sp_00000000" class="wb-spacer" style="height:2000px"></div>';

  it('frames ONE node, and the result is smaller than the whole page', async () => {
    const url = `data:text/html,${encodeURIComponent(page)}`;
    const full = await shoot(url, { widths: [1440] });
    const one = await shoot(url, { widths: [1440], node: 'fs_1a2b3c4d' });
    // A 2000px filler below makes the full-page shot much taller; the framed one
    // is the card plus padding. If clipping silently did nothing these would be
    // the same bytes.
    expect(one[0].imageBase64.length).toBeLessThan(full[0].imageBase64.length);
    // The boxes still come back — framing changes the picture, not the measurements.
    expect(one[0].boxes.map((b) => b.id)).toContain('fs_1a2b3c4d');
  }, 30_000);

  it('says the node is not on the page rather than returning the wrong picture', async () => {
    await expect(
      shoot(`data:text/html,${encodeURIComponent(page)}`, { widths: [1440], node: 'he_deadbeef' }),
    ).rejects.toThrow(/not on the rendered page/i);
  }, 30_000);

  it('refuses a node that renders with no size', async () => {
    const collapsed = '<div id="fs_1a2b3c4d" class="wb-flex-section"></div>';
    await expect(
      shoot(`data:text/html,${encodeURIComponent(collapsed)}`, { widths: [1440], node: 'fs_1a2b3c4d' }),
    ).rejects.toThrow(/no size/i);
  }, 30_000);

  /**
   * A REVEAL-ON-SCROLL SECTION PHOTOGRAPHED AS AN EMPTY BAND.
   *
   * `trigger: "view"` compiles to `animation-timeline: view()`, whose progress
   * is a function of where the element sits in the scrollport — and the lazy-
   * image walk scrolls and then RETURNS TO THE TOP, so a revealed section is
   * back at its `from` keyframe (`opacity: 0`) when the shutter opens. The walk
   * cannot fix it; the walk's own return is what causes it.
   *
   * MEASURED before the fix: a four-band page came back with the revealed band
   * entirely blank and the other three correct. The honest reading of that
   * picture is "this band is broken", which sends the caller to fix a page that
   * works — the same cost the lazy-image walk exists to prevent.
   *
   * ASSERTED BY DIFFING TWO SHOTS, which is what makes this able to fail. The
   * two pages are byte-for-byte identical apart from the `@supports` block that
   * turns the entrance into a reveal — so once animations are settled they must
   * PHOTOGRAPH identically. They do not when the band is invisible, and the
   * first version of this test missed that: it applied the override inside the
   * test and asserted on the result, which stays green with the fix removed
   * from `shoot.ts` entirely. An assertion that cannot go red is the "green
   * suite over a defect" this repo keeps closing.
   */
  it('settles a reveal-on-scroll band instead of photographing it blank', async () => {
    const body =
      '<div style="height:1200px"></div>' +
      '<section id="fs_5e5e5e5e" class="wb-flex-section" ' +
      'style="height:300px;background:#E8557A">revealed</section>';
    const keyframes = '<style>@keyframes fade_in{from{opacity:0}to{opacity:1}}' +
      '#fs_5e5e5e5e{animation:fade_in .5s ease both}';
    const plain = `${keyframes}</style>${body}`;
    const reveal =
      `${keyframes}@supports (animation-timeline: view()){#fs_5e5e5e5e{` +
      `animation-timeline:view();animation-range:entry 0% entry 60%}}</style>${body}`;

    const shotOf = async (html: string) =>
      (await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [1440] }))[0]
        .imageBase64;

    // A plain entrance has finished by the time the shutter opens, so it is the
    // control: whatever it looks like is what the revealed one must look like.
    expect(await shotOf(reveal)).toBe(await shotOf(plain));
  }, 40_000);
});

// Opt-in: the measurements only mean anything against a real layout engine.
describe.runIf(process.env.SB_BROWSER_TEST === '1')('measured against a real render', () => {
  afterAll(async () => {
    await closeBrowser();
  });

  it('catches a block that spills past a narrow viewport', async () => {
    const html =
      '<section id="fs_1a2b3c4d" class="wb-flex-section" style="width:900px;height:80px"></section>';
    const { measure } = await import('../src/vision/measure.js');
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [1440, 390] });
    const found = measure(shots);
    const spill = found.find((f) => f.code === 'off_canvas');
    expect(spill).toBeDefined();
    // Fine on desktop, broken on the phone — the widths ARE the diagnosis.
    expect(spill!.widths).toEqual([390]);
  }, 40_000);

  it('leaves a card waiting in a carousel alone, and still reports what a clipped box cuts off', async () => {
    const card = (id: string) => `<div id="${id}" style="flex:0 0 300px;height:80px"></div>`;
    const html =
      `<div id="li_1a2b3c4d" style="display:flex;overflow-x:auto;width:360px">${card('da_00000001')}${card('da_00000002')}</div>` +
      `<div id="fb_1a2b3c4d" style="display:flex;overflow:hidden;width:360px">${card('da_00000003')}${card('da_00000004')}</div>`;
    const { measure } = await import('../src/vision/measure.js');
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [390] });
    expect(measure(shots).filter((f) => f.code === 'off_canvas').map((f) => f.nodeId)).toEqual(['da_00000004']);
    // Beside a narrower track, the waiting card is "over" the panel and painted nowhere.
    const beside =
      `<div style="display:flex"><div id="li_1a2b3c4d" style="display:flex;overflow-x:auto;width:360px">${card('da_00000001')}${card('da_00000002')}</div>` +
      '<div id="fb_00000009" style="width:400px;height:60px"></div></div>';
    const wide = await shoot(`data:text/html,${encodeURIComponent(beside)}`, { widths: [1440] });
    expect(measure(wide)).toEqual([]);
  }, 40_000);

  it('photographs a scrolled carousel where it stands, without waking its script', async () => {
    // Sized by the window's height, like the focus list: that is what the camera upsets.
    const html = (onscroll: string) =>
      '<div id="li_1a2b3c4d" style="display:flex;overflow-x:auto;width:360px;height:200px">' +
      ['red', 'green', 'blue', 'gold', 'teal', 'pink']
        .map((c) => `<div style="flex:0 0 30vh;background:${c}"></div>`)
        .join('') +
      '</div><div style="height:3000px"></div>' +
      `<script>const t=document.getElementById('li_1a2b3c4d');t.scrollLeft=540;${onscroll}</script>`;
    const listening = "setTimeout(()=>t.addEventListener('scroll',()=>{t.style.opacity=0}),100);";
    const url = (h: string) => `data:text/html,${encodeURIComponent(h)}`;
    const shot = async (h: string) => (await shoot(url(h), { widths: [390], format: 'png' }))[0].imageBase64;
    const [woken, plain, first] = [
      await shot(html(listening)),
      await shot(html('')),
      await shot(html('t.scrollLeft=0;')),
    ];
    expect(woken).toBe(plain);
    expect(plain).not.toBe(first);
  }, 40_000);

  it('holding a carousel leaves what does not ride it, and a card\'s own translate', async () => {
    const page = (track: string, column: string, script: string) =>
      `<div style="${track};width:360px;height:200px;display:flex" id="li_1a2b3c4d">` +
      `<div style="${column};flex:0 0 50px;background:red;z-index:1"></div>` +
      '<div style="position:absolute;left:10px;top:150px;width:40px;height:40px;background:lime;z-index:2"></div>' +
      '<div style="flex:0 0 900px;background:linear-gradient(90deg,blue 400px,gold 400px);translate:0 20px"></div></div>' + script;
    const shot = async (h: string) =>
      (await shoot(`data:text/html,${encodeURIComponent(h)}`, { widths: [390], format: 'png' }))[0].imageBase64;
    const scrolled = page('overflow-x:auto', 'position:sticky;left:0', "<script>document.getElementById('li_1a2b3c4d').scrollLeft=300</script>");
    // The same picture with nothing to scroll: the wide card starts 300px further left.
    const drawn = page('overflow:hidden', 'position:relative;margin-right:-300px', '');
    expect(await shot(scrolled)).toBe(await shot(drawn));

    // Sticky and not stuck yet: it rides the track like any card.
    const riding = (track: string, wide: number, script: string) =>
      `<div style="${track};width:360px;height:200px;display:flex" id="li_1a2b3c4d"><div style="flex:0 0 ${wide}px;background:blue"></div>` +
      `<div style="position:sticky;left:0;flex:0 0 40px;background:red"></div><div style="flex:0 0 900px;background:gold"></div></div>${script}`;
    expect(await shot(riding('overflow-x:auto', 600, "<script>document.getElementById('li_1a2b3c4d').scrollLeft=300</script>"))).toBe(
      await shot(riding('overflow:hidden', 300, '')),
    );
  }, 40_000);

  it('reports what no scrolling of a carousel can show whole', async () => {
    const { measure } = await import('../src/vision/measure.js');
    const off = async (style: string, cards: string) => {
      const html = `<body style="margin:0"><div style="display:flex;overflow-x:auto;width:390px;${style}">${cards}</div>`;
      const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [390] });
      return measure(shots).filter((f) => f.code === 'off_canvas').map((f) => f.nodeId);
    };
    const card = (id: string, w: number, inner = '') => `<div id="${id}" style="flex:0 0 ${w}px;height:80px">${inner}</div>`;
    const three = card('da_00000001', 300) + card('da_00000002', 300) + card('da_00000003', 300);
    expect(await off('', card('da_00000001', 600)), 'wider than the track').toEqual(['da_00000001']);
    expect(await off('justify-content:center', three), 'before its start').toEqual(['da_00000001']);
    expect(await off('direction:rtl', three), 'right to left it starts at the right').toEqual([]);
    expect(await off('', card('fb_00000009', 900, `<div style="display:flex">${three}</div>`)), 'the row they stand in').toEqual([]);
    const badged = '<div style="position:relative"><div id="im_0000000a" style="height:80px"></div><div id="tx_0000000b" style="position:absolute;top:4px;left:4px;width:50px;height:20px"></div></div>';
    expect(await off('', card('da_00000001', 600, badged)), 'a badge does not make a wide card a row').toEqual(['da_00000001', 'im_0000000a']);
    expect(await off('box-sizing:border-box;border:6px solid', three), 'a border is not lost reach').toEqual([]);
    const inner = '<div style="overflow-y:auto;height:80px"><div id="fb_0000000c" style="height:200px"></div></div>';
    expect(await off('', three + card('da_00000004', 300, inner)), 'a scrolling box in a waiting card').toEqual([]);
  }, 40_000);

  it('catches text the browser renders too small to read', async () => {
    const html =
      '<p id="tx_1a2b3c4d" class="wb-text" style="font-size:9px">Terms and conditions apply</p>';
    const { measure } = await import('../src/vision/measure.js');
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [390] });
    expect(measure(shots).some((f) => f.code === 'text_too_small')).toBe(true);
  }, 40_000);

  // TTG gap #29: a static button inside a fixed floating CTA over page content.
  it('does not call a static child of a fixed CTA an overlap with the content under it', async () => {
    const html =
      '<div id="fb_0000c0de" style="height:400px;background:#eee">content</div>' +
      '<div id="fb_f1xed000" style="position:fixed;left:10px;top:10px;width:120px;height:48px">' +
      '<a id="bt_0000c7a0" style="display:block;width:120px;height:48px">Call</a></div>';
    const { measure } = await import('../src/vision/measure.js');
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [1440] });
    expect(shots[0].boxes.find((b) => b.id === 'bt_0000c7a0')?.layer).toBe('fb_f1xed000');
    expect(measure(shots).filter((f) => f.code === 'overlap')).toEqual([]);
  }, 40_000);

  // TTG gap #60: a 400px cart drawer on a 390px phone. Closed it is
  // visibility:hidden and parked off-screen BY DESIGN — silent; opened (the
  // platform's own `is-open`) it overhangs the left edge by 10px — reported.
  it('reports an OPEN fixed drawer wider than the phone, and not a closed one', async () => {
    const html =
      '<style>.wb-cart-drawer{position:fixed;top:0;right:0;width:400px;height:100%;padding:24px;' +
      'box-sizing:border-box;visibility:hidden;transform:translateX(105%)}' +
      '.wb-cart-drawer.is-open{visibility:visible;transform:none}</style>' +
      '<div id="ca_f29bbf6a" class="wb-cart-drawer"><h2 id="he_00000001" class="wb-heading">Giỏ hàng</h2></div>';
    const { measure } = await import('../src/vision/measure.js');
    const url = `data:text/html,${encodeURIComponent(html)}`;
    const closed = await shoot(url, { widths: [390] });
    expect(closed[0].boxes.find((b) => b.id === 'ca_f29bbf6a')?.hidden).toBe(true);
    expect(measure(closed)).toEqual([]);
    const open = await shoot(url, { widths: [390], open: 'ca_f29bbf6a' });
    const found = measure(open);
    expect(found.map((f) => [f.code, f.nodeId])).toEqual([['wider_than_viewport', 'ca_f29bbf6a']]);
    expect(found[0].problem).toContain('400px wide on a 390px viewport');
  }, 40_000);

  // Review of v0.100.4: hidden is not out of layout. A CLOSED absolute dropdown
  // panel overhanging a phone widens the page (scrollWidth 520 on 390) and is
  // reported; the closed FIXED drawer above stays silent. aria-hidden paints
  // anyway, so it no longer marks a box hidden.
  it('reports a closed absolute dropdown panel past a phone, and does not read aria-hidden as hidden', async () => {
    const html =
      '<style>body{margin:0}.wb-dropdown{position:relative;margin-left:200px;width:100px}' +
      '.wb-dropdown-panel{position:absolute;top:100%;left:0;width:320px;height:120px;visibility:hidden;opacity:0}</style>' +
      '<div id="dd_00000001" class="wb-dropdown"><button id="bt_00000001">Menu</button>' +
      '<div id="dp_00000001" class="wb-dropdown-panel">Panel</div></div>' +
      '<div aria-hidden="true"><div id="fb_000a1dde" style="width:100px;height:20px">x</div></div>';
    const { measure } = await import('../src/vision/measure.js');
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [390] });
    expect(shots[0].boxes.find((b) => b.id === 'dp_00000001')?.hidden).toBe(true);
    expect(shots[0].boxes.find((b) => b.id === 'fb_000a1dde')?.hidden).toBeUndefined();
    expect(measure(shots).map((f) => [f.code, f.nodeId])).toEqual([['off_canvas', 'dp_00000001']]);
  }, 40_000);

  // A transition is a moving box: opening the drawer with a slow transform
  // transition must still measure where it ENDS, not where it is mid-flight.
  it('measures an overlay opened under a transition at its settled position', async () => {
    const html =
      '<style>.wb-cart-drawer{position:fixed;top:0;right:0;width:400px;height:100%;' +
      'padding:24px;box-sizing:border-box;visibility:hidden;transform:translateX(105%);transition:transform 6s linear,visibility 0s linear 6s}' +
      '.wb-cart-drawer.is-open{visibility:visible;transform:none;transition:transform 6s linear}</style>' +
      '<div id="ca_f29bbf6a" class="wb-cart-drawer"><h2 id="he_00000001" class="wb-heading">Giỏ hàng</h2></div>';
    const { measure } = await import('../src/vision/measure.js');
    const open = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [390], open: 'ca_f29bbf6a' });
    expect(open[0].boxes.find((b) => b.id === 'ca_f29bbf6a')?.x).toBe(-10);
    expect(measure(open).map((f) => f.code)).toEqual(['wider_than_viewport']);
  }, 40_000);

  /**
   * THE SHOT MUST NOT PAY FOR A TIMEOUT IT KNOWS WILL NOT RESOLVE.
   *
   * `waitForLoadState('networkidle', { timeout: 2_500 })` ran to its cap on
   * every look of a real storefront — measured 2502 ms of a 2847 ms total, three
   * runs out of three — because a storefront never goes idle, which the code
   * that added it already said in its own comment. A DOM-quiet wait answers the
   * question actually being asked and answers it when it becomes true.
   *
   * A page that CANNOT settle is the case worth pinning: an animation that never
   * stops must not hold the shot forever.
   */
  it('photographs a page whose DOM never stops changing, without hanging', async () => {
    const html =
      '<div id="fs_1a2b3c4d" class="wb-flex-section" style="width:200px;height:40px">x</div>' +
      '<script>setInterval(() => { document.title = String(Date.now()); }, 10);</script>';
    const started = Date.now();
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [390] });
    const elapsed = Date.now() - started;
    expect(shots[0].imageBase64.length).toBeGreaterThan(0);
    // The settle caps at 2s; the whole shot must land well inside the old
    // networkidle budget rather than waiting on a page that never quiets.
    expect(elapsed).toBeLessThan(20_000);
  }, 40_000);

  it('waits long enough that a late-rendered element is in the picture', async () => {
    const html =
      '<div id="fs_00000001" class="wb-flex-section"></div>' +
      '<script>setTimeout(() => {' +
      'const d = document.createElement("div");' +
      'd.id = "fs_1a2b3c4d"; d.className = "wb-flex-section";' +
      'd.setAttribute("style", "width:900px;height:80px");' +
      'document.body.appendChild(d); }, 120);</script>';
    const { measure } = await import('../src/vision/measure.js');
    const shots = await shoot(`data:text/html,${encodeURIComponent(html)}`, { widths: [390] });
    // The late block is 900px wide in a 390px viewport. Seeing it at all proves
    // the shot did not fire before the page finished rendering.
    expect(measure(shots).some((f) => f.nodeId === 'fs_1a2b3c4d')).toBe(true);
  }, 40_000);
});

describe('shoot() page hygiene', () => {
  it('closes every tab it opened even when the first width fails before the second opens', async () => {
    await closeBrowser();
    let closed = 0;
    const page = (delay: number) =>
      new Promise((resolve) =>
        setTimeout(
          () =>
            resolve({
              goto: async () => {
                throw new Error('boom');
              },
              close: async () => {
                closed++;
              },
            }),
          delay,
        ),
      );
    let n = 0;
    setLauncherForTest(async () =>
      ({
        isConnected: () => true,
        newPage: () => page(n++ === 0 ? 0 : 30),
        close: async () => {},
      }) as unknown as import('playwright-core').Browser,
    );
    try {
      await expect(shoot('data:text/html,x', { widths: [1440, 390] })).rejects.toThrow(/boom/);
      await new Promise((r) => setTimeout(r, 80));
      expect(closed).toBe(2);
    } finally {
      setLauncherForTest();
      await closeBrowser();
    }
  });
});

describe('browser reuse, without needing Chrome', () => {
  it('launches once and reuses the browser across calls', async () => {
    // Proved in the DEFAULT suite with a stub: the gated tests prove it with a
    // real Chrome, but a claim only checked behind SB_BROWSER_TEST=1 is a claim
    // most runs never check. newPage throws, so no page work is stubbed — the
    // point is only how many times the launcher ran.
    await closeBrowser();
    let launches = 0;
    setLauncherForTest(async () => {
      launches++;
      return {
        isConnected: () => true,
        newPage: async () => {
          throw new Error('stub: no pages');
        },
        close: async () => {},
      } as unknown as import('playwright-core').Browser;
    });
    try {
      await expect(shoot('data:text/html,x', { widths: [390] })).rejects.toThrow(/stub/);
      await expect(shoot('data:text/html,x', { widths: [390] })).rejects.toThrow(/stub/);
      expect(launches).toBe(1);
      await closeBrowser();
      await expect(shoot('data:text/html,x', { widths: [390] })).rejects.toThrow(/stub/);
      expect(launches).toBe(2);
    } finally {
      setLauncherForTest();
      await closeBrowser();
    }
  });
});

/**
 * A WEDGED CHROME IS REPLACED, NEVER WAITED ON.
 *
 * Measured in the full browser suite: a launch that never returned, and a
 * `newPage` that never answered — not one stderr line from that Chrome after it —
 * while a fresh Chrome a moment later worked at once. `newPage` has no timeout of
 * its own, and the pool hands EVERY later shot the same wedged handle, so one
 * stall failed a whole describe at 30s apiece (and in the server, every later
 * call, because tool calls run one at a time).
 */
describe('a Chrome that stalls, without needing Chrome', () => {
  afterEach(async () => {
    setLauncherForTest();
    setStallForTest();
    await closeBrowser();
  });

  it('gives up on a tab that never opens, and retries ONCE on a fresh Chrome', async () => {
    await closeBrowser();
    setStallForTest(100);
    let launches = 0;
    setLauncherForTest(async () => {
      const n = ++launches;
      return {
        isConnected: () => true,
        newPage: () =>
          n === 1 ? new Promise(() => {}) : Promise.reject(new Error('stub: the fresh Chrome answered')),
        close: async () => {},
      } as unknown as Browser;
    });
    await expect(shoot('data:text/html,x', { widths: [390] })).rejects.toThrow(/fresh Chrome answered/);
    expect(launches).toBe(2);
  });

  it('says Chrome stalled when the fresh one stalls too, instead of hanging', async () => {
    await closeBrowser();
    setStallForTest(100);
    setLauncherForTest(async () =>
      ({ isConnected: () => true, newPage: () => new Promise(() => {}), close: async () => {} }) as unknown as Browser,
    );
    await expect(shoot('data:text/html,x', { widths: [390] })).rejects.toThrow(/Chrome did not open a tab within/);
  });

  it('an import gives up on a wedged Chrome too, and reads once more on a fresh one', async () => {
    setStallForTest(100);
    let launches = 0;
    setLauncherForTest(async () => {
      const n = ++launches;
      return {
        newPage: () =>
          n === 1 ? new Promise(() => {}) : Promise.reject(new Error('stub: the fresh Chrome answered')),
        close: async () => {},
      } as unknown as Browser;
    });
    await expect(capture('data:text/html,x')).rejects.toThrow(/fresh Chrome answered/);
    expect(launches).toBe(2);
  });

  /** A stub browser counting its closes; `newPage` is the per-browser behaviour. */
  const stub = (newPage: () => Promise<unknown>, closed: { n: number }) =>
    ({
      isConnected: () => true,
      newPage,
      close: async () => {
        closed.n++;
      },
    }) as unknown as Browser;

  it('a launch that answers AFTER its deadline is released, never orphaned — pool and import alike', async () => {
    // Review of v0.100.5: the losing launch promise resolved into a Chrome nobody held.
    setStallForTest(50);
    let launched = 0;
    const closed = { n: 0 };
    setLauncherForTest(async () => {
      await new Promise((r) => setTimeout(r, 300));
      launched++;
      return stub(() => Promise.reject(new Error('stub')), closed);
    });
    await expect(shoot('data:text/html,x', { widths: [390] })).rejects.toThrow(/did not start/);
    await expect(capture('data:text/html,x')).rejects.toThrow(/did not start/);
    await new Promise((r) => setTimeout(r, 500));
    expect(launched).toBe(4); // each path retries once on a fresh Chrome
    expect(closed.n).toBe(launched);
  });

  /** A tab that opens, then never answers anything — goto aside — not even its own close. */
  const wedgedTab = () => ({
    goto: async () => null,
    evaluate: () => new Promise(() => {}),
    addStyleTag: () => new Promise(() => {}),
    waitForFunction: () => new Promise(() => {}),
    screenshot: () => new Promise(() => {}),
    close: () => new Promise(() => {}),
  });

  it('a Chrome that wedges AFTER the tab opened is given up on, and retried once', async () => {
    setStallForTest(100);
    let launches = 0;
    const closed = { n: 0 };
    setLauncherForTest(async () => {
      launches++;
      return stub(async () => wedgedTab(), closed);
    });
    await expect(shoot('data:text/html,x', { widths: [390], open: 'cd_00000001' })).rejects.toThrow(/Chrome did not/);
    expect(launches).toBe(2);
    await closeBrowser();
    await expect(shoot('data:text/html,x', { widths: [390] })).rejects.toThrow(/Chrome did not/);
    await expect(capture('data:text/html,x')).rejects.toThrow(/Chrome did not/);
    expect(launches).toBe(6);
  }, 30_000);

  it('a site import replaces a wedged Chrome ONCE mid-run', async () => {
    setStallForTest(100);
    let launches = 0;
    const closed = { n: 0 };
    setLauncherForTest(async () => {
      const n = ++launches;
      let tabs = 0;
      return stub(
        () =>
          n === 1
            ? tabs++ === 0
              ? Promise.reject(new Error('boom'))
              : new Promise(() => {})
            : Promise.reject(new Error('fresh')),
        closed,
      );
    });
    const out = await captureMany(['https://a.example/1', 'https://a.example/2', 'https://a.example/3']);
    expect(out.map((o) => (o.ok ? 'ok' : o.why))).toEqual(['boom', 'fresh', 'fresh']);
    expect(launches).toBe(2);
    expect(closed.n).toBe(2);
  });

  it('when the fresh Chrome wedges too, the rest of a site import fails at once, not a deadline each', async () => {
    setStallForTest(100);
    let launches = 0;
    setLauncherForTest(async () => {
      launches++;
      return stub(() => new Promise(() => {}), { n: 0 });
    });
    const urls = Array.from({ length: 10 }, (_, i) => `https://a.example/${i}`);
    const t0 = Date.now();
    const out = await captureMany(urls);
    expect(Date.now() - t0).toBeLessThan(700);
    expect(out).toHaveLength(10);
    for (const o of out) expect(o.ok ? '' : o.why).toMatch(/Chrome did not open a tab/);
    expect(launches).toBe(2);
  });

  it('a discovery crawl reports the pages it could not open', async () => {
    setLauncherForTest(async () => stub(() => Promise.reject(new Error('boom')), { n: 0 }));
    const r = await crawlLinks('https://a.example/', { depth: 1, canon: (u) => u });
    expect(r.unread).toEqual([{ url: 'https://a.example/', why: 'boom' }]);
  });

  it('deadline() rejects a step that never settles, as ChromeStalled', async () => {
    await expect(deadline(new Promise(() => {}), 'start', 50)).rejects.toBeInstanceOf(ChromeStalled);
    await expect(deadline(Promise.resolve(7), 'start', 50)).resolves.toBe(7);
  });
});

describe('sb_look targets', () => {
  it('shoots the address it was given instead of minting a preview', async () => {
    // The escape hatch that closes the vision loop: a draft preview threads no
    // store data, so a product grid is empty there however correct it is. It is
    // also the way out when the minted preview origin is unreachable.
    await closeBrowser();
    const seen: string[] = [];
    setLauncherForTest(async () =>
      ({
        isConnected: () => true,
        newPage: async () => ({
          goto: async (u: string) => {
            seen.push(u);
            throw new Error('stub: no rendering');
          },
          close: async () => {},
        }),
        close: async () => {},
      }) as unknown as import('playwright-core').Browser,
    );
    try {
      await expect(
        shoot('https://shop.example/ca-phe', { widths: [1440] }),
      ).rejects.toThrow(/stub/);
      expect(seen).toEqual(['https://shop.example/ca-phe']);
    } finally {
      setLauncherForTest();
      await closeBrowser();
    }
  });
});
