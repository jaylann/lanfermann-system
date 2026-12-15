// Issue #313: records, frame by frame, what a dropped DatabaseView card does after the release.
// Real pointer input (Playwright's page.mouse / touchscreen through CDP), Chromium, static build.
//
// node drop.mjs --static <storybook-static> --scenario <name> [--mode dark] [--reduce]
//   [--out <dir>] [--viewport 1290x860] [--touch]
// Scenarios: across (a3 above a7), home-same (let go where it stood), home-outside (let go far
// outside the board), escape (Escape while carried), stack (a8 + a11 chosen, carried above a13),
// press-during (a new press while the copy is landing), refused-sort (a drop the view refuses).
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { chromium } from "/home/agent/work/wt/313/packages/ui/node_modules/playwright/index.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 ? fallback : args[at + 1];
};
const flag = (name) => args.includes(`--${name}`);
const dir = resolve(opt("static", "storybook-static"));
const scenario = opt("scenario", "across");
const mode = opt("mode", "light");
const reduce = flag("reduce");
const touch = flag("touch");
const out = resolve(opt("out", "/tmp/313-drop"));
const [vw, vh] = opt("viewport", touch ? "390x844" : "1290x860").split("x").map(Number);
const story = opt("story", "components-databaseview--board");

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};

const browser = await chromium.launch({ args: ["--disable-gpu", "--no-sandbox"] });
const context = await browser.newContext({
  viewport: { width: vw, height: vh },
  reducedMotion: reduce ? "reduce" : "no-preference",
  locale: "de-DE",
  timezoneId: "Europe/Berlin",
  ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : {}),
});
await context.route("http://localhost/**", async (route) => {
  const { pathname } = new URL(route.request().url());
  const file = join(dir, pathname === "/" ? "index.html" : decodeURIComponent(pathname));
  if (!existsSync(file)) return route.fulfill({ status: 404, body: "not found" });
  return route.fulfill({
    status: 200,
    contentType: MIME[extname(file)] ?? "application/octet-stream",
    body: await readFile(file),
  });
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));
const globals = `ground:paper;mode:${mode}`;
await page.goto(
  `http://localhost/iframe.html?id=${story}&viewMode=story&globals=${encodeURIComponent(globals)}`,
);
await page.waitForSelector('[data-board-place="a3"]');
await page.waitForTimeout(600);

const centreOf = async (selector, dx = 30, dy = 16) => {
  const box = await page.locator(selector).first().boundingBox();
  return { x: box.x + dx, y: box.y + dy };
};

/** Starts sampling every animation frame in the page: the watched places and the copy. */
const strip = flag("strip");
const shots = [];
let cast = null;
const startRecorder = async (keys) => {
  if (strip) {
    cast = await context.newCDPSession(page);
    cast.on("Page.screencastFrame", (frame) => {
      shots.push({ wall: frame.metadata.timestamp * 1000, data: frame.data });
      cast.send("Page.screencastFrameAck", { sessionId: frame.sessionId }).catch(() => {});
    });
    await cast.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
  }
  await record(keys);
  // A few frames before the release, so the card's node and column before it are on record.
  await page.waitForTimeout(50);
};
const record = (keys) =>
  page.evaluate((watched) => {
    const log = [];
    window.__log = log;
    window.__recording = true;
    const t0 = performance.now();
    const sample = (time) => {
      const carry = document.querySelector('[data-slot="database-view-carry"]');
      const copies = carry
        ? [...carry.querySelectorAll('[data-slot="database-view-carry-card"]')].map((copy) => {
            const style = getComputedStyle(copy);
            return {
              depth: copy.dataset.depth,
              opacity: Number(style.opacity),
              scale: style.scale,
              shadow: Number(getComputedStyle(copy, "::after").opacity),
            };
          })
        : [];
      const places = {};
      for (const key of watched) {
        const el = document.querySelector(`[data-board-place="${CSS.escape(key)}"]`);
        if (!el) {
          places[key] = null;
          continue;
        }
        const style = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        places[key] = {
          opacity: Number(style.opacity),
          carried: el.hasAttribute("data-carried"),
          landing: el.hasAttribute("data-landing"),
          glide: el.hasAttribute("data-glide"),
          column: el.closest("[data-board-column]")?.getAttribute("data-board-column"),
          x: Math.round(r.left * 10) / 10,
          y: Math.round(r.top * 10) / 10,
          anims: el
            .getAnimations()
            .map(
              (a) =>
                `${a.transitionProperty ?? a.animationName ?? "?"}:${a.playState}:${Math.round(Number(a.currentTime ?? 0))}`,
            ),
          node: el.__probe ?? (el.__probe = Math.random().toString(36).slice(2, 6)),
        };
      }
      const style = carry ? getComputedStyle(carry) : null;
      log.push({
        wall: Date.now(),
        t: Math.round((time - t0) * 10) / 10,
        carry: carry
          ? {
              translate: style.translate,
              lifted: carry.hasAttribute("data-lifted"),
              landing: carry.hasAttribute("data-landing"),
              copies,
            }
          : null,
        places,
      });
      if (window.__recording) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }, keys);

const stopRecorder = () =>
  page.evaluate(() => {
    window.__recording = false;
    return window.__log;
  });

const down = async (at) => {
  if (touch) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: at.x, y: at.y }],
    });
    return {
      move: (p) =>
        cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: p.x, y: p.y }],
        }),
      up: () => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
    };
  }
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  return { move: (p) => page.mouse.move(p.x, p.y), up: () => page.mouse.up() };
};

const travel = async (hand, from, to, steps = 14) => {
  for (let i = 1; i <= steps; i += 1) {
    await hand.move({
      x: from.x + ((to.x - from.x) * i) / steps,
      y: from.y + ((to.y - from.y) * i) / steps,
    });
    await page.waitForTimeout(16);
  }
};

let watched = ["a3"];
let note = "";
const run = async () => {
  if (scenario === "across" || scenario === "press-during") {
    const from = await centreOf('[data-board-place="a3"]');
    const to = await centreOf('[data-board-place="a7"]', 30, 8);
    const hand = await down(from);
    if (touch) await page.waitForTimeout(450);
    await travel(hand, from, to);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await hand.up();
    if (scenario === "press-during") {
      await page.waitForTimeout(90);
      const other = await centreOf('[data-board-place="a1"]');
      await page.mouse.move(other.x, other.y);
      await page.mouse.down();
      await page.waitForTimeout(40);
      await page.mouse.up();
      note = "new press on a1 90ms after the release";
    }
  } else if (scenario === "home-same") {
    const from = await centreOf('[data-board-place="a3"]');
    const hand = await down(from);
    if (touch) await page.waitForTimeout(450);
    const far = { x: from.x + 60, y: from.y + 30 };
    await travel(hand, from, far, 6);
    await travel(hand, far, { x: from.x + 4, y: from.y + 2 }, 6);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await hand.up();
  } else if (scenario === "home-outside") {
    const from = await centreOf('[data-board-place="a3"]');
    const hand = await down(from);
    if (touch) await page.waitForTimeout(450);
    const board = await page.locator('[data-slot="database-view-board"]').boundingBox();
    await travel(hand, from, { x: from.x + 80, y: board.y + board.height + 120 }, 14);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await hand.up();
  } else if (scenario === "escape") {
    const from = await centreOf('[data-board-place="a3"]');
    const hand = await down(from);
    const to = await centreOf('[data-board-place="a7"]', 30, 8);
    await travel(hand, from, to);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1600);
    await hand.up();
  } else if (scenario === "within") {
    // Inside its own column: the card keeps its element (React only moves it).
    const from = await centreOf('[data-board-place="a3"]');
    const to = await centreOf('[data-board-place="a11"]', 30, 8);
    const hand = await down(from);
    if (touch) await page.waitForTimeout(450);
    await travel(hand, from, to);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await hand.up();
  } else if (scenario === "refused-order") {
    // Story read-only: `can.reorder` is false, so a place inside the card's own column is refused.
    const from = await centreOf('[data-board-place="a3"]');
    const to = await centreOf('[data-board-place="a11"]', 30, 8);
    const hand = await down(from);
    await travel(hand, from, to);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await hand.up();
  } else if (scenario === "refused-save") {
    // Story refused: its own play drags once; then the page refuses this drop 150ms after it.
    await page.waitForTimeout(4000);
    const from = await centreOf('[data-board-place="a3"]');
    const to = await centreOf('[data-board-place="a7"]', 30, 8);
    const hand = await down(from);
    await travel(hand, from, to);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await hand.up();
  } else if (scenario === "stack") {
    watched = ["a11", "a8"];
    const a11 = await centreOf('[data-board-place="a11"]');
    const a8 = await centreOf('[data-board-place="a8"]');
    await page.mouse.click(a11.x, a11.y);
    await page.keyboard.down("Meta");
    await page.mouse.click(a8.x, a8.y);
    await page.keyboard.up("Meta");
    await page.waitForTimeout(400);
    const to = await centreOf('[data-board-place="a13"]', 30, 8);
    const hand = await down(a11);
    await travel(hand, a11, to);
    await page.waitForTimeout(150);
    await startRecorder(watched);
    await hand.up();
  }
  await page.waitForTimeout(1600);
  if (cast) await cast.send("Page.stopScreencast");
  return stopRecorder();
};

const log = await run();
await mkdir(out, { recursive: true });
const name = `${scenario}-${mode}${reduce ? "-reduce" : ""}${touch ? "-touch" : ""}`;
await writeFile(join(out, `${name}.json`), JSON.stringify({ note, errors, log }, null, 1));

// A readable table: one line per frame until everything has been at rest for a while.
const lines = [];
let goneAt = null;
let worst = 1;
let dipFrames = 0;
let holeFrames = 0;
let released = false;
log.forEach((frame, index) => {
  if (frame.carry === null && goneAt === null) goneAt = index;
  if (frame.carry === null || frame.carry.landing) released = true;
  // A hole: a place under the grabbed one (watched[1..]) unseen after the release.
  if (released && watched.slice(1).some((key) => frame.places[key] && frame.places[key].opacity < 1))
    holeFrames += 1;
  const parts = watched.map((key) => {
    const p = frame.places[key];
    if (!p) return `${key}:-`;
    const marks = `${p.carried ? "C" : ""}${p.landing ? "L" : ""}`;
    const anims = p.anims.filter((a) => a.startsWith("opacity")).join(",");
    return `${key}[${p.node}@${p.column}] op=${p.opacity.toFixed(3)} ${marks}${anims ? " " + anims : ""}`;
  });
  if (goneAt !== null) {
    for (const key of watched) {
      const p = frame.places[key];
      if (p && p.opacity < 1) {
        worst = Math.min(worst, p.opacity);
        dipFrames += 1;
      }
    }
  }
  const c = frame.carry;
  const copy = c
    ? `copy ${c.translate} ${c.landing ? "landing" : ""}${c.lifted ? "lifted" : ""} ` +
      c.copies.map((x) => `d${x.depth}:op${x.opacity.toFixed(2)}/sc${x.scale}/sh${x.shadow.toFixed(2)}`).join(" ")
    : "copy GONE";
  lines.push(`${String(index).padStart(3)} ${String(frame.t).padStart(7)}ms | ${parts.join(" | ")} | ${copy}`);
});
const summary =
  `${name}: ${log.length} frames, copy gone at frame ${goneAt}` +
  (goneAt !== null ? ` (${log[goneAt].t}ms)` : "") +
  `; after it: ${dipFrames} place-frames below opacity 1, lowest ${worst.toFixed(3)}` +
  (watched.length > 1 ? `; frames after the release with a lower card unseen: ${holeFrames}` : "") +
  (errors.length ? `; page errors: ${errors.join(" / ")}` : "") +
  (note ? `; ${note}` : "");
await writeFile(join(out, `${name}.txt`), `${summary}\n\n${lines.join("\n")}\n`);
console.log(summary);

if (strip && goneAt !== null) {
  // The region of the watched cards where they end, padded: every tile is that crop.
  const boxes = [];
  for (const key of watched) {
    const box = await page.locator(`[data-board-place="${key}"]`).first().boundingBox();
    if (box) boxes.push(box);
  }
  const pad = 36;
  if (opt("crop", "") === "board") {
    // The window's top-left corner and the first two columns: where a lost copy flew to.
    boxes.length = 0;
    boxes.push({ x: 36, y: 36, width: 640, height: 400 });
  }
  const left = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const top = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const right = Math.min(vw, Math.max(...boxes.map((b) => b.x + b.width)) + pad);
  const bottom = Math.min(vh, Math.max(...boxes.map((b) => b.y + b.height)) + pad);
  const releaseWall = log.find((f) => f.carry === null || f.carry.landing)?.wall ?? log[0].wall;
  const goneWall = log[goneAt].wall;
  const from = Number(opt("strip-from", -1e9));
  const picked = shots.filter((shot) => shot.wall >= releaseWall - 40 && shot.wall <= goneWall + Number(opt("strip-after", 260)) && shot.wall - goneWall >= from);
  const tiles = picked.map((shot) => {
    const at = Math.round(shot.wall - goneWall);
    return `<figure><div class="crop" style="width:${right - left}px;height:${bottom - top}px"><img src="data:image/png;base64,${shot.data}" style="left:${-left}px;top:${-top}px"></div><figcaption>${at >= 0 ? "+" : ""}${at} ms${at >= 0 && at < 17 ? " (copy gone)" : ""}</figcaption></figure>`;
  });
  const sheet = await browser.newPage({ viewport: { width: 1600, height: 400 } });
  const scale = Number(opt("tile-scale", 1));
  const columns = Math.max(1, Math.min(6, Math.floor(1560 / ((right - left) * scale + 12))));
  await sheet.setContent(`<style>body{margin:12px;font:13px system-ui;background:#fff}h1{font-size:14px;margin:0 0 8px}
  .grid{display:grid;grid-template-columns:repeat(${columns},max-content);gap:12px}figure{margin:0}
  .crop{position:relative;overflow:hidden;outline:1px solid #ccc;zoom:${scale}}.crop img{position:absolute}figcaption{margin-top:3px;color:#333}</style>
  <h1>${opt("title", name)}: times from the frame the copy is gone</h1><div class="grid">${tiles.join("")}</div>`);
  await sheet.waitForTimeout(200);
  const file = join(out, `${name}-strip.png`);
  await sheet.screenshot({ path: file, fullPage: true });
  console.log(`strip: ${file} (${picked.length} frames of ${shots.length})`);
}
await browser.close();
