/**
 * Motion audit: plays every transition the stories declare in `parameters.visual.motion` in real
 * time and measures how it ran. capture.ts draws a motion as frames to look at; this says what
 * the browser did meanwhile, so a change to a component can be measured before and after.
 *
 *   node scripts/visual/motion.ts [options]
 *
 * Options
 *   --static <dir>   a `storybook build` to serve from disk (default storybook-static)
 *   --only a,b       keep stories whose id or title contains one of these
 *   --reduce         as someone who asked for less motion (`prefers-reduced-motion: reduce`)
 *   --interrupt      turn each motion round 90ms in: the pointer leaves, the press lets go, a
 *                    popup is closed with Escape (its trigger has `aria-haspopup`, or a popup
 *                    appeared), anything else is clicked again (or `then` is clicked). The
 *                    result says how (`turned`: leave, release, escape, click, then, or none
 *                    when the part had gone or the click did not land)
 *   --mode dark      the page in dark mode (default light)
 *   --repeat <n>     play each motion n times: the numbers are those of the run with the longest
 *                    frame, the flags those of every run (default 1)
 *   --specs <file>   JSON of further specs by story id ({ "components-tabs--default": [{ name,
 *                    click }] }), to measure a motion no story declares
 *   --out <path>     where the results go: <path>.json, beside it the flags by kind (.txt) and
 *                    one table row per motion (.md, for a pull request); an extension given is
 *                    dropped. Default .visual/motion-audit/<run>, where <run> is light or dark,
 *                    then -reduce and -interrupt: the next run of that kind overwrites it, so
 *                    numbers before and after a change need --out
 *
 * Environment: VISUAL_BROWSER=chrome measures in the system's Chrome, which is also taken when
 * Playwright's Chromium is not installed (as in capture.ts). Other engines are left out.
 *
 * The specs are read from Storybook's store in one page load, so only the stories that declare
 * motion are opened. Every motion opens its story afresh, scrolls its target into view, waits
 * 150ms, starts a recorder on requestAnimationFrame, triggers the spec (`hover`, `press`,
 * `click`, `context`, then `type` or `paste`, and `then` at its time) and records until no
 * finite animation has run for four polls of 50ms (at most 3.5s); after a `hover` or `press`,
 * for at least 1s, since Base UI opens a tooltip or preview card 600ms after the pointer comes
 * and repeats a held number field key after 400ms. Specs with `clock` (motion stepped by hand)
 * are left out: they run on frames that a real-time recorder does not see as animations.
 *
 * What it reports per motion: the frames (count, longest, how many over 34 and 50ms), the long
 * animation frames, the layout shift, and every animation that ran (target, property, duration,
 * curve by its spring name). What it flags:
 *
 *   long-frame             a frame over 50ms, with the long animation frame's scripts
 *   layout-shift           cumulative layout shift over 0.02
 *   layout-property        a transition of a property that lays the page out (a width, an
 *                          inset, a padding, grid tracks): DESIGN.md wants a transform
 *   off-token-easing       a transition whose curve is none of the springs (with --reduce,
 *                          the 100ms ease-out every spring becomes counts as one)
 *   off-token-duration     a spring's curve run for longer than the spring's duration
 *   keyframes              a keyframe animation that ends (what a person starts is a transition)
 *   reduced-motion-moves   with --reduce: a transform or layout property still transitions
 *   reduced-motion-travel  with --reduce: an animated element's box travels or resizes over
 *                          two or more frames (in one frame it is the jump reduced motion asks for)
 *   snap                   an element covers over 70% of its way in one frame (with --reduce,
 *                          only its opacity is looked at)
 *   jump                   over 45% of its way in one frame, late in the motion (likewise)
 *   scroll-jump            the page scrolled
 *   no-motion              nothing animated at all: the spec missed its part, the part stands
 *                          still (rightly, perhaps, with --reduce), or a script steps its motion
 *                          by hand. An empty row is not a clean one
 *
 * Chromium only: long animation frames and layout shifts are Chromium's APIs. Measure on a quiet
 * machine, one run at a time; a busy one adds long frames that are not the component's. Two
 * costs are Storybook's, not the kit's: its a11y addon runs axe about a second after a story
 * renders (switched off here through the `a11y.manual` global), and its highlight feature calls
 * `getComputedStyle` on every element of the page after each change of the story's DOM, inside
 * the same task as the click that changed it. On a large page (Patterns/Analytics) that alone is
 * a long frame; profile before blaming a component.
 * Runs under Node's type stripping (not bun), which is what Playwright supports.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";

import { type BrowserContext, chromium, type ElementHandle, type Page } from "playwright";

type MotionSpec = {
  name: string;
  click?: string;
  hover?: string;
  press?: string;
  context?: string;
  type?: string;
  paste?: string;
  then?: { click: string; at: number };
  clock?: number;
};
type VisualParams = { viewport?: { width: number; height: number }; motion?: MotionSpec[] };
type IndexEntry = { id: string; title: string; type: string; tags?: string[] };

/** One animation as the recorder first saw it. */
type Seen = {
  kind: "transition" | "animation" | "waapi";
  name: string;
  target: string;
  pseudo: string;
  duration: number;
  iterations: number;
  easing: string;
  from?: string;
  to?: string;
  props?: string[];
};
/** [ms since start, x, y, width, height, opacity] of one tracked element, or null when gone or hidden. */
type Sample = [number, number, number, number, number, number] | null;
type LongFrame = {
  start: number;
  duration: number;
  layout: number;
  scripts: { f: string; d: number; l: number }[];
};
type Run = {
  frames: number[];
  anims: Seen[];
  loafs: LongFrame[];
  shifts: { t: number; v: number }[];
  tracks: { name: string; samples: Sample[] }[];
  scroll: [number, number];
};
/**
 * `subject` is what a flag is about (a part and a property, or the page): `--repeat` keeps one
 * flag per kind and subject.
 */
type Flag = { kind: string; subject: string; detail: string };
/** How `--interrupt` turned a motion round; `none` when the part had gone or a click missed. */
type Turn = "leave" | "release" | "escape" | "click" | "then" | "none";
type Result = {
  story: string;
  spec?: string;
  trigger?: string;
  /** The turns of every repeat, joined by `/` where they differ. */
  turned?: string;
  stats?: Record<string, number>;
  flags?: Flag[];
  animations?: string[];
  skipped?: string;
  error?: string;
};

const ORIGIN = "http://localhost";
const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
  ".map": "application/json",
};
/** Properties whose change lays the page out again on every frame. */
const LAYOUT =
  /^(width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset.*|margin.*|padding.*|grid-template.*|flex-basis|gap|font-size|line-height|border.*-width)$/;
const MOVE = /^(translate|scale|rotate|transform)$/;
const INTERRUPT_AT = 90;
/** How long a recording runs at least after a `hover` or `press`, for Base UI's delays. */
const POINTER_WAIT = 1000;
/** What `--interrupt` closes with Escape when one appeared after the click. */
const POPUPS = '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]';

// --- arguments -----------------------------------------------------------------------------------

function parseArgs(argv: string[]) {
  const options = {
    staticDir: "storybook-static",
    only: [] as string[],
    reduce: false,
    interrupt: false,
    mode: "light" as "light" | "dark",
    repeat: 1,
    specs: "",
    out: "",
  };
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index];
    const value = () => {
      const next = argv[++index];
      if (next === undefined) throw new Error(`${flag} needs a value`);
      return next;
    };
    if (flag === "--static") options.staticDir = value();
    else if (flag === "--only") options.only = value().split(",").filter(Boolean);
    else if (flag === "--reduce") options.reduce = true;
    else if (flag === "--interrupt") options.interrupt = true;
    else if (flag === "--mode") options.mode = value() === "dark" ? "dark" : "light";
    else if (flag === "--repeat") options.repeat = Math.max(1, Number(value()) || 1);
    else if (flag === "--specs") options.specs = value();
    else if (flag === "--out") options.out = value();
    else throw new Error(`unknown option ${flag}`);
  }
  const run = `${options.mode}${options.reduce ? "-reduce" : ""}${options.interrupt ? "-interrupt" : ""}`;
  const out = resolve(options.out || join(".visual", "motion-audit", run));
  // The three files share a stem, so that none of them is written over another's path.
  options.out = out.slice(0, out.length - extname(out).length);
  return options;
}

// --- the spring table, as CSS has it -------------------------------------------------------------

const numbers = (text: string) => (text.match(/-?\d*\.?\d+/g) ?? []).map(Number);

async function readSprings() {
  const css = await readFile(
    new URL("../../src/styles/motion.generated.css", import.meta.url),
    "utf8",
  );
  const springs = new Map<string, { stops: number[]; duration: number }>();
  const pattern =
    /--ease-spring-(\w+): (linear\([^;]+\));\s*--transition-duration-spring-\w+: (\d+)ms;/g;
  for (const [, name, easing, duration] of css.matchAll(pattern)) {
    springs.set(name!, { stops: numbers(easing!), duration: Number(duration) });
  }
  if (springs.size === 0) throw new Error("no springs found in motion.generated.css");
  return springs;
}

const springs = await readSprings();

/** Under reduced motion every spring becomes this curve (motion.generated.css). */
const REDUCED = { curve: "ease-out", duration: 100 };

const tokens = (value: string) =>
  value
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean);
/** One entry of a value list as a number: a length by its number, a percentage as a fraction. */
const factor = (token: string) => Number.parseFloat(token) / (token.endsWith("%") ? 100 : 1);
const allOf = (value: string, rest: number) => {
  const list = tokens(value);
  return list.length > 0 && list.every((token) => factor(token) === rest);
};
const IDENTITY: Record<string, string> = {
  matrix: "1,0,0,1,0,0",
  matrix3d: "1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1",
};

/**
 * The rest value of the properties that write it more than one way (`none`, `0px 0px`, `1`).
 * Each knows its own: zero is no move for `translate` but a vanished part for `scale`.
 */
const REST: Record<string, (value: string) => boolean> = {
  translate: (value) => value === "none" || allOf(value, 0),
  // `rotate: x 0deg` or `1 0 0 0deg`: no turn, whatever the axis.
  rotate: (value) => value === "none" || factor(tokens(value).at(-1) ?? "") === 0,
  scale: (value) => value === "none" || allOf(value, 1),
  transform: (value) => {
    const matrix = /^(matrix(?:3d)?)\(([^)]*)\)$/.exec(value);
    return (
      value === "none" ||
      (matrix !== null && numbers(matrix[2] ?? "").join(",") === IDENTITY[matrix[1] ?? ""])
    );
  },
};

/**
 * Whether a transition's two ends are the same. A transform property's rest written two ways
 * (`none` and `0px`) is; any other property compares exactly, so opacity 0 to 1 is a change.
 */
function sameValue(property: string, from = "", to = "") {
  const rest = REST[property];
  return from === to || (rest !== undefined && rest(from) && rest(to));
}

/** The spring a curve is, by its stops, or the curve as written. */
function easingName(easing: string) {
  if (!easing.startsWith("linear(")) return easing.replace(/\s+/g, "");
  // Chromium writes linear() with a percentage after every stop: keep the stops only.
  const stops = numbers(easing.replace(/\s-?\d*\.?\d+%/g, ""));
  for (const [name, spring] of springs) {
    if (
      spring.stops.length === stops.length &&
      spring.stops.every((value, index) => Math.abs(value - stops[index]!) < 0.0006)
    ) {
      return name;
    }
  }
  return `linear(${stops.length} stops)`;
}

// --- the recorder, in the page -------------------------------------------------------------------

type Recorder = {
  on: boolean;
  t0: number;
  scroll: [number, number];
  frames: number[];
  anims: Seen[];
  loafs: LongFrame[];
  shifts: { t: number; v: number }[];
  seen: WeakMap<Animation, number>;
  tracks: Map<Element, { name: string; samples: Sample[] }>;
};
type RecorderWindow = Window & {
  __rec: Recorder;
  __start: () => void;
  __busy: () => boolean;
  __stop: () => Run;
};
type LongAnimationFrame = PerformanceEntry & {
  forcedStyleAndLayoutDuration?: number;
  scripts?: {
    sourceFunctionName: string;
    duration: number;
    forcedStyleAndLayoutDuration: number;
  }[];
};

/** Installed before every page: samples every animation and its target on each frame. */
function installRecorder() {
  const scope = window as unknown as RecorderWindow;
  /** A short, stable name for an element: its slot, else its role or tag, up to three deep. */
  const nameOf = (element: Element | null): string => {
    if (!element || element === document.body) return "body";
    const parts: string[] = [];
    let each: Element | null = element;
    for (let depth = 0; each && each !== document.body && depth < 3; depth++) {
      const slot = each.getAttribute("data-slot");
      const role = each.getAttribute("role");
      let part = each.tagName.toLowerCase();
      if (slot) part += `[${slot}]`;
      else if (role) part += `(${role})`;
      else if (each.id && !/^(_r_|:r|base-ui|storybook)/.test(each.id)) part += `#${each.id}`;
      parts.unshift(part);
      if (slot) break;
      each = each.parentElement;
    }
    return parts.join(">");
  };
  const rec: Recorder = {
    on: false,
    t0: 0,
    scroll: [0, 0],
    frames: [],
    anims: [],
    loafs: [],
    shifts: [],
    seen: new WeakMap(),
    tracks: new Map(),
  };
  scope.__rec = rec;
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LongAnimationFrame[]) {
        rec.loafs.push({
          start: entry.startTime,
          duration: entry.duration,
          layout: entry.forcedStyleAndLayoutDuration ?? 0,
          scripts: (entry.scripts ?? []).slice(0, 3).map((script) => ({
            f: script.sourceFunctionName,
            d: Math.round(script.duration),
            l: Math.round(script.forcedStyleAndLayoutDuration),
          })),
        });
      }
    }).observe({ type: "long-animation-frame" });
  } catch {
    // Not in this engine.
  }
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      })[]) {
        if (!entry.hadRecentInput) rec.shifts.push({ t: entry.startTime, v: entry.value });
      }
    }).observe({ type: "layout-shift" });
  } catch {
    // Not in this engine.
  }
  const note = (animation: Animation) => {
    const effect = animation.effect as KeyframeEffect | null;
    const target = effect?.target;
    if (!effect || !target || rec.seen.has(animation)) return;
    rec.seen.set(animation, rec.anims.length);
    const timing = effect.getComputedTiming();
    const keyframes = effect.getKeyframes();
    const property = (animation as CSSTransition).transitionProperty;
    const name = (animation as CSSAnimation).animationName;
    const timingEasing = String(timing.easing ?? "linear");
    const info: Seen = {
      kind: property ? "transition" : name ? "animation" : "waapi",
      name: property ?? name ?? "",
      target: nameOf(target),
      pseudo: effect.pseudoElement ?? "",
      duration: Number(timing.duration),
      iterations: Number(timing.iterations),
      // A transition's curve is on its keyframe; an animation's on its timing.
      easing:
        timingEasing !== "linear" ? timingEasing : String(keyframes[0]?.easing ?? timingEasing),
    };
    const ignored = new Set(["offset", "easing", "composite", "computedOffset"]);
    if (property && keyframes.length > 0) {
      const camel = property.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
      info.from = String(keyframes[0]![camel] ?? "");
      info.to = String(keyframes[keyframes.length - 1]![camel] ?? "");
    } else if (keyframes.length > 0) {
      info.props = [...new Set(keyframes.flatMap((frame) => Object.keys(frame)))].filter(
        (key) => !ignored.has(key),
      );
    }
    rec.anims.push(info);
    if (!rec.tracks.has(target)) rec.tracks.set(target, { name: info.target, samples: [] });
  };
  scope.__start = () => {
    rec.on = true;
    rec.t0 = performance.now();
    rec.scroll = [scrollX, scrollY];
    const tick = (t: number) => {
      if (!rec.on) return;
      rec.frames.push(t);
      for (const animation of document.getAnimations()) note(animation);
      for (const [element, track] of rec.tracks) {
        const box = element.isConnected ? element.getBoundingClientRect() : null;
        // Gone, hidden with no box (a closed popup kept in the page), or not seen at all (faded
        // to nothing or `visibility: hidden`, itself or a parent): where it is then is no place
        // it jumped to. A bar that fades out and is put back at its start unseen is no snap.
        const unseen =
          !box ||
          (box.width === 0 && box.height === 0) ||
          !element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        if (unseen) {
          track.samples.push(null);
          continue;
        }
        const opacity = Number(getComputedStyle(element).opacity);
        track.samples.push([t - rec.t0, box.x, box.y, box.width, box.height, opacity]);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  scope.__busy = () =>
    document
      .getAnimations()
      .some(
        (animation) =>
          animation.playState === "running" &&
          Number.isFinite(Number(animation.effect?.getComputedTiming().endTime ?? Infinity)),
      );
  scope.__stop = () => {
    rec.on = false;
    return {
      frames: rec.frames.map((frame) => frame - rec.t0),
      anims: rec.anims,
      loafs: rec.loafs.filter((frame) => frame.start >= rec.t0),
      shifts: rec.shifts.filter((shift) => shift.t >= rec.t0),
      tracks: [...rec.tracks.values()],
      scroll: [scrollX - rec.scroll[0], scrollY - rec.scroll[1]],
    };
  };
}

// --- page helpers --------------------------------------------------------------------------------

/** Serves a static Storybook build by intercepting requests, so no port has to be opened. */
async function serveStatic(context: BrowserContext, dir: string) {
  await context.route(`${ORIGIN}/**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    const file = join(dir, pathname === "/" ? "index.html" : decodeURIComponent(pathname));
    if (!existsSync(file)) return route.fulfill({ status: 404, body: "not found" });
    return route.fulfill({
      status: 200,
      contentType: MIME[extname(file)] ?? "application/octet-stream",
      body: await readFile(file),
    });
  });
}

/** Loads a story on Paper, waits for it and its fonts, and sizes the window to its viewport. */
async function openStory(page: Page, id: string, mode: string): Promise<VisualParams> {
  // `a11y.manual` keeps the accessibility addon from loading and running axe about a second
  // after the story renders: that frame (170 to 250ms) would land in whatever motion is measured.
  const globals = encodeURIComponent(`ground:paper;mode:${mode};a11y.manual:!true`);
  await page.goto(`${ORIGIN}/iframe.html?id=${id}&viewMode=story&globals=${globals}`, {
    waitUntil: "load",
  });
  await page.waitForFunction(
    () =>
      document.body.classList.contains("sb-show-errordisplay") ||
      (document.body.classList.contains("sb-show-main") &&
        (document.getElementById("storybook-root")?.childElementCount ?? 0) > 0),
    undefined,
    { timeout: 20_000 },
  );
  if (await page.evaluate(() => document.body.classList.contains("sb-show-errordisplay"))) {
    throw new Error("story failed to render");
  }
  const visual = await page.evaluate(
    () => JSON.parse(document.documentElement.dataset.visual ?? "{}") as VisualParams,
  );
  await page.setViewportSize(visual.viewport ?? { width: 720, height: 480 });
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('500 16px "Sofia Sans Variable"'),
      document.fonts.load('400 13px "JetBrains Mono Variable"'),
    ]);
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  return visual;
}

/**
 * Starts the spec. Returns the element it clicked, so that turning round clicks the same one: a
 * selector such as `[aria-expanded="false"]` or a list's first remove key finds another element
 * once the first click has changed the page.
 */
async function trigger(page: Page, spec: MotionSpec) {
  let clicked: ElementHandle | null = null;
  if (spec.hover) await page.locator(spec.hover).first().hover();
  if (spec.press) {
    await page.locator(spec.press).first().hover();
    await page.mouse.down();
  }
  if (spec.click) {
    const control = page.locator(spec.click).first();
    clicked = await control.elementHandle();
    await control.click();
  }
  if (spec.context) await page.locator(spec.context).first().click({ button: "right" });
  if (spec.type) await page.keyboard.type(spec.type);
  if (spec.paste) {
    await page.evaluate((text) => {
      const data = new DataTransfer();
      data.setData("text/plain", text);
      document.activeElement?.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
      );
    }, spec.paste);
  }
  return clicked;
}

/** How many popups are on screen: one that is closed but kept in the page has no box. */
function visiblePopups(page: Page) {
  return page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].filter((element) => element.checkVisibility())
        .length,
    POPUPS,
  );
}

/** Whether a click landed: the part may have gone, or something may cover it now. */
const landed = (click: Promise<void>) =>
  click.then(
    () => true,
    () => false,
  );

/**
 * Turns the motion round: the opposite of what started it, and says how. A popup is closed the
 * way a person closes it, with Escape: its trigger says it opens one (`aria-haspopup`, which Base
 * UI sets on the triggers of Dialog, Popover, Menu, Select and Combobox), or one came up after the
 * click. Anything else is clicked once more, a disclosure too: Accordion and Collapsible set
 * `aria-expanded` but open no popup, and Escape does not close them.
 */
async function turnRound(
  page: Page,
  spec: MotionSpec,
  clicked: ElementHandle | null,
  popupsBefore: number,
): Promise<Turn> {
  if (spec.then) {
    return (await landed(page.locator(spec.then.click).first().click({ timeout: 1500 })))
      ? "then"
      : "none";
  }
  if (spec.click) {
    const haspopup = await clicked?.getAttribute("aria-haspopup").catch(() => null);
    if ((haspopup ?? "false") !== "false" || (await visiblePopups(page)) > popupsBefore) {
      await page.keyboard.press("Escape");
      return "escape";
    }
    const there = await clicked?.evaluate((element) => element.isConnected).catch(() => false);
    if (!clicked || !there) return "none";
    return (await landed(clicked.click({ timeout: 1500, force: true }))) ? "click" : "none";
  }
  if (spec.context) {
    await page.keyboard.press("Escape");
    return "escape";
  }
  if (spec.hover) {
    await page.mouse.move(0, 0);
    return "leave";
  }
  if (spec.press) {
    await page.mouse.up();
    return "release";
  }
  return "none";
}

// --- analysis ------------------------------------------------------------------------------------

const round = (value: number, places = 0) => Math.round(value * 10 ** places) / 10 ** places;

function analyse(run: Run, reduce: boolean) {
  const flags: Flag[] = [];
  const deltas = run.frames.slice(1).map((frame, index) => frame - run.frames[index]!);
  const stats = {
    frames: run.frames.length,
    maxFrame: round(Math.max(0, ...deltas), 1),
    over34: deltas.filter((delta) => delta > 34).length,
    over50: deltas.filter((delta) => delta > 50).length,
    loafs: run.loafs.length,
    loafMax: round(Math.max(0, ...run.loafs.map((frame) => frame.duration))),
    shift: round(
      run.shifts.reduce((sum, shift) => sum + shift.v, 0),
      3,
    ),
  };
  if (stats.over50 > 0) {
    const frames = run.loafs.slice(0, 2).map((frame) => ({
      d: round(frame.duration),
      layout: round(frame.layout),
      s: frame.scripts,
    }));
    flags.push({
      kind: "long-frame",
      subject: "page",
      detail: `${stats.over50} frame(s) over 50ms, max ${stats.maxFrame}ms; LoAF max ${stats.loafMax}ms ${JSON.stringify(frames)}`,
    });
  }
  if (stats.shift > 0.02) {
    flags.push({ kind: "layout-shift", subject: "page", detail: `cumulative ${stats.shift}` });
  }

  const animations = new Map<string, Seen>();
  for (const seen of run.anims) {
    if (seen.iterations === Infinity) continue;
    const curve = easingName(seen.easing);
    const spring = springs.get(curve);
    const key = `${seen.target}${seen.pseudo} ${seen.kind}:${seen.name} ${seen.duration}ms ${curve}`;
    if (animations.has(key)) continue;
    animations.set(key, seen);
    const changes = !sameValue(seen.name, seen.from, seen.to);
    const what = `${seen.target}${seen.pseudo}`;
    // Not the key: a transition reversed part way runs shorter, by how far it had got.
    const subject = `${what} ${seen.name}`;
    if (seen.kind === "transition" && LAYOUT.test(seen.name) && changes) {
      flags.push({
        kind: "layout-property",
        subject,
        detail: `${what} transitions ${seen.name} ${seen.from} → ${seen.to} (${seen.duration}ms ${curve})`,
      });
    }
    const reducedSpring = reduce && curve === REDUCED.curve && seen.duration <= REDUCED.duration;
    if (seen.kind === "transition" && seen.duration > 0 && changes && !reducedSpring) {
      if (!spring) {
        flags.push({
          kind: "off-token-easing",
          subject,
          detail: `${what} ${seen.name}: ${seen.duration}ms ${curve}`,
        });
      } else if (seen.duration > spring.duration + 1) {
        flags.push({
          kind: "off-token-duration",
          subject,
          detail: `${what} ${seen.name}: ${curve} at ${seen.duration}ms (spring ${spring.duration}ms)`,
        });
      }
    }
    if (seen.kind !== "transition" && seen.duration > 0) {
      flags.push({
        kind: "keyframes",
        subject,
        detail: `${what} ${seen.kind} ${seen.name} ${seen.duration}ms ${curve} props=${(seen.props ?? []).join(",")}`,
      });
    }
    if (reduce) {
      const moves =
        seen.kind === "transition"
          ? (MOVE.test(seen.name) || LAYOUT.test(seen.name)) && changes && seen.duration > 0
          : (seen.props ?? []).some((prop) => MOVE.test(prop) || LAYOUT.test(prop));
      if (moves) {
        flags.push({
          kind: "reduced-motion-moves",
          subject,
          detail:
            seen.kind === "transition"
              ? `${what} still transitions ${seen.name} ${seen.from} → ${seen.to} over ${seen.duration}ms`
              : `${what} ${seen.kind} ${seen.name} animates ${(seen.props ?? []).join(",")}`,
        });
      }
    }
  }
  if (animations.size === 0) {
    flags.push({
      kind: "no-motion",
      subject: "page",
      detail: "no animation ran: the spec missed its part, it stands still, or a script moves it",
    });
  }

  const axes = [
    [1, "x"],
    [2, "y"],
    [3, "width"],
    [4, "height"],
    [5, "opacity"],
  ] as const;
  for (const track of run.tracks) {
    const samples = track.samples.filter((sample) => sample !== null);
    if (samples.length < 5) continue;
    for (const [axis, label] of axes) {
      const values = samples.map((sample) => sample[axis]);
      const range = Math.max(...values) - Math.min(...values);
      const steps = values.slice(1).map((value, index) => Math.abs(value - (values[index] ?? 0)));
      const subject = `${track.name} ${label}`;
      const box = axis !== 5;
      // Reduced motion asks a part to change place in one frame and fade: that is no snap. A box
      // that changes over more frames than one still travels.
      if (reduce && box) {
        const moving = steps.filter((step) => step > 0.5).length;
        if (range > 2 && moving > 1) {
          flags.push({
            kind: "reduced-motion-travel",
            subject,
            detail: `${subject} travels ${round(range)}px over ${moving} frames`,
          });
        }
        continue;
      }
      if (range < (box ? 6 : 0.3)) continue;
      const worst = Math.max(...steps);
      const at = steps.indexOf(worst) + 1;
      const time = samples[at]?.[0] ?? 0;
      const dt = time - (samples[at - 1]?.[0] ?? 0);
      const share = worst / range;
      const where = `(frame ${at}/${values.length}, at ${round(time)}ms)`;
      // A spring's first frame may cover a lot; nearly all the way in one frame, or a big step
      // late in the run, is a snap.
      if (share > 0.7 && dt < 40 && samples.length > 6) {
        flags.push({
          kind: "snap",
          subject,
          detail: `${subject} jumps ${round(worst, 2)} of ${round(range, 2)} in one frame ${where}`,
        });
      } else if (at > 2 && share > 0.45 && dt < 40) {
        flags.push({
          kind: "jump",
          subject,
          detail: `${subject} jumps ${round(worst, 2)} of ${round(range, 2)} mid-run ${where}`,
        });
      }
    }
  }
  if (Math.abs(run.scroll[0]) + Math.abs(run.scroll[1]) > 1) {
    flags.push({
      kind: "scroll-jump",
      subject: "page",
      detail: `page scrolled by ${run.scroll.join(",")}`,
    });
  }
  return { stats, flags, animations: [...animations.keys()] };
}

type Measured = ReturnType<typeof analyse> & { turned?: Turn };

/**
 * The runs of one motion (`--repeat`) as one result: the numbers of the run with the longest
 * frame, and the flags and animations of every run, each flag once per kind and subject. A snap
 * or a jump needs frames under 40ms, so the slowest run is the likeliest to miss one.
 */
function combine(runs: [Measured, ...Measured[]]) {
  const worst = runs.reduce((slowest, run) =>
    run.stats.maxFrame > slowest.stats.maxFrame ? run : slowest,
  );
  const flags = [...worst.flags];
  const known = new Set(flags.map((flag) => `${flag.kind} ${flag.subject}`));
  for (const flag of runs.flatMap((run) => run.flags)) {
    const key = `${flag.kind} ${flag.subject}`;
    if (known.has(key)) continue;
    known.add(key);
    flags.push(flag);
  }
  const turns = [...new Set(runs.flatMap((run) => (run.turned ? [run.turned] : [])))];
  return {
    ...(turns.length > 0 ? { turned: turns.join("/") } : {}),
    stats: worst.stats,
    flags,
    animations: [...new Set(runs.flatMap((run) => run.animations))],
  };
}

// --- main ----------------------------------------------------------------------------------------

const options = parseArgs(process.argv.slice(2));
const indexFile = join(options.staticDir, "index.json");
if (!existsSync(indexFile)) {
  throw new Error(`no Storybook build in ${options.staticDir} (run \`bun run build-storybook\`)`);
}
const index = JSON.parse(await readFile(indexFile, "utf8")) as {
  entries: Record<string, IndexEntry>;
};
const extra = options.specs
  ? (JSON.parse(await readFile(options.specs, "utf8")) as Record<string, MotionSpec[]>)
  : {};
const stories = Object.values(index.entries).filter(
  (entry) =>
    entry.type === "story" &&
    !entry.tags?.includes("visual-skip") &&
    !entry.tags?.includes("play-fn") &&
    (options.only.length === 0 ||
      options.only.some((needle) =>
        `${entry.id} ${entry.title}`.toLowerCase().includes(needle.toLowerCase()),
      )),
);

/**
 * Chromium, whatever VISUAL_BROWSER says of other engines: the long-animation-frame and
 * layout-shift APIs are its own. Chrome is chosen as capture.ts chooses it, where it is asked for
 * or where Playwright's build is not installed (on a Mac the cached one is the wrong revision).
 */
async function launchChromium() {
  const engines = (process.env.VISUAL_BROWSER ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const others = engines.filter((name) => name !== "chromium" && name !== "chrome");
  if (others.length > 0) {
    console.error(`VISUAL_BROWSER: measuring in Chromium only, not in ${others.join(", ")}`);
  }
  const chrome = engines.includes("chrome") || !existsSync(chromium.executablePath());
  const browser = await chromium.launch({ channel: chrome ? "chrome" : undefined });
  // Numbers before and after a change compare only when the same browser took both.
  console.error(`measuring in ${chrome ? "Chrome" : "Playwright's Chromium"} ${browser.version()}`);
  return browser;
}

const browser = await launchChromium();
const context = await browser.newContext({
  viewport: { width: 720, height: 480 },
  deviceScaleFactor: 1,
  locale: "de-DE",
  timezoneId: "Europe/Berlin",
  permissions: ["clipboard-read", "clipboard-write"],
  reducedMotion: options.reduce ? "reduce" : "no-preference",
  colorScheme: options.mode,
});
await serveStatic(context, options.staticDir);

/** Every story's `parameters.visual.motion`, from Storybook's store, without rendering a story. */
async function declaredMotion() {
  const page = await context.newPage();
  await page.goto(`${ORIGIN}/iframe.html`, { waitUntil: "load" });
  const declared = await page.evaluate(async () => {
    type Store = {
      cacheAllCSFFiles: () => Promise<void>;
      extract: () => Record<
        string,
        { parameters?: { visual?: VisualParams & { skip?: boolean } } }
      >;
    };
    const preview = (window as unknown as { __STORYBOOK_PREVIEW__: { storyStoreValue?: Store } })
      .__STORYBOOK_PREVIEW__;
    for (let wait = 0; wait < 100 && !preview.storyStoreValue; wait++) {
      await new Promise((done) => setTimeout(done, 100));
    }
    const store = preview.storyStoreValue;
    if (!store) throw new Error("Storybook's store did not load");
    await store.cacheAllCSFFiles();
    const motion: Record<string, MotionSpec[]> = {};
    for (const [id, story] of Object.entries(store.extract())) {
      const visual = story.parameters?.visual;
      if (visual?.motion?.length && !visual.skip) motion[id] = visual.motion;
    }
    return motion;
  });
  await page.close();
  return declared;
}

const declared = await declaredMotion();
const moving = stories.filter((story) => declared[story.id] || extra[story.id]);
if (moving.length === 0) throw new Error("no story with motion matches");
console.error(`${moving.length} stories with motion`);
await context.addInitScript(installRecorder);

/** Plays one spec once and measures it. */
async function play(page: Page, id: string, spec: MotionSpec): Promise<Measured> {
  await openStory(page, id, options.mode);
  // Playwright scrolls a target into view as it acts on it. Inside the recording that scroll
  // would read as a scroll jump, and every tracked part would snap with the page. The first
  // step's target only: a later one may not be there before the first has acted.
  const first = spec.hover ?? spec.press ?? spec.click ?? spec.context;
  if (first) await page.locator(first).first().scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(150);
  const popupsBefore = options.interrupt && spec.click ? await visiblePopups(page) : 0;
  await page.evaluate(() => (window as unknown as RecorderWindow).__start());
  const clicked = await trigger(page, spec);
  const triggered = Date.now();
  let turned: Turn | undefined;
  if (options.interrupt) {
    await page.waitForTimeout(INTERRUPT_AT);
    turned = await turnRound(page, spec, clicked, popupsBefore);
  } else if (spec.then) {
    await page.waitForTimeout(spec.then.at);
    await page
      .locator(spec.then.click)
      .first()
      .click({ timeout: 1500 })
      .catch(() => {});
  }
  // A pointer that rests starts what Base UI delays (a tooltip, a held key's repeat): four quiet
  // polls would end the recording before it.
  const earliest = triggered + (spec.hover || spec.press ? POINTER_WAIT : 0);
  const deadline = Date.now() + 3500;
  for (let quiet = 0; Date.now() < deadline && (quiet < 4 || Date.now() < earliest);) {
    await page.waitForTimeout(50);
    const busy = await page.evaluate(() => (window as unknown as RecorderWindow).__busy());
    quiet = busy ? 0 : quiet + 1;
  }
  if (spec.press && !options.interrupt) await page.mouse.up();
  const run = await page.evaluate(() => (window as unknown as RecorderWindow).__stop());
  return { ...analyse(run, options.reduce), ...(turned ? { turned } : {}) };
}

const results: Result[] = [];
const page = await context.newPage();
// A spec whose target is missing or disabled is reported as an error, not waited on for 30s.
page.setDefaultTimeout(8000);
for (const [done, story] of moving.entries()) {
  try {
    for (const spec of [...(declared[story.id] ?? []), ...(extra[story.id] ?? [])]) {
      if (spec.clock) {
        results.push({ story: story.id, spec: spec.name, skipped: "stepped by hand (clock)" });
        continue;
      }
      try {
        const runs: [Measured, ...Measured[]] = [await play(page, story.id, spec)];
        for (let time = 1; time < options.repeat; time++) {
          runs.push(await play(page, story.id, spec));
        }
        results.push({
          story: story.id,
          spec: spec.name,
          trigger: spec.click ?? spec.hover ?? spec.press ?? spec.context,
          ...combine(runs),
        });
      } catch (error) {
        results.push({ story: story.id, spec: spec.name, error: String(error).slice(0, 300) });
      }
    }
  } catch (error) {
    results.push({ story: story.id, error: String(error).slice(0, 300) });
  }
  if ((done + 1) % 50 === 0) console.error(`${done + 1}/${moving.length} stories`);
}
await browser.close();

const json = `${options.out}.json`;
await mkdir(dirname(json), { recursive: true });
await writeFile(json, JSON.stringify(results, null, 1));
const measured = results.filter((result) => result.spec && !result.skipped && !result.error);
/** A motion's name, with how it was turned round where it was. */
const motionName = (result: Result) =>
  `${result.story} · ${result.spec}${result.turned ? ` (turned: ${result.turned})` : ""}`;
const byKind = new Map<string, string[]>();
for (const result of measured) {
  for (const flag of result.flags ?? []) {
    const lines = byKind.get(flag.kind) ?? [];
    lines.push(`${motionName(result)}: ${flag.detail}`);
    byKind.set(flag.kind, lines);
  }
}
const list = `${options.out}.txt`;
await writeFile(
  list,
  [...byKind]
    .map(([kind, lines]) => `## ${kind} (${lines.length})\n${lines.join("\n")}`)
    .join("\n\n") + "\n",
);
/** One row per motion, for a pull request: before and after a change, side by side. */
const table = `${options.out}.md`;
const tableRow = (cells: (string | number | undefined)[]) => `| ${cells.join(" | ")} |`;
const row = (result: Result) => {
  const stats = result.stats ?? {};
  const kinds = [...new Set((result.flags ?? []).map((flag) => flag.kind))].join(", ");
  return tableRow([
    `${result.story} · ${result.spec}`,
    stats.frames,
    stats.maxFrame,
    stats.over50,
    stats.loafMax,
    stats.shift,
    ...(options.interrupt ? [result.turned ?? ""] : []),
    kinds,
  ]);
};
const turnedColumn = options.interrupt ? ["Turned"] : [];
const numberColumns = ["Frames", "Longest (ms)", "Over 50ms", "Longest LoAF (ms)", "Shift"];
await writeFile(
  table,
  [
    tableRow(["Motion", ...numberColumns, ...turnedColumn, "Flags"]),
    tableRow(["---", ...numberColumns.map(() => "--:"), ...turnedColumn.map(() => "---"), "---"]),
    ...measured.map(row),
  ].join("\n") + "\n",
);
console.log(
  `${measured.length} motions in ${new Set(measured.map((result) => result.story)).size} stories; ` +
    `errors ${results.filter((result) => result.error).length}; skipped ${results.filter((result) => result.skipped).length}`,
);
for (const [kind, lines] of byKind) console.log(`${kind}: ${lines.length}`);
if (options.interrupt) {
  const turns = new Map<string, number>();
  for (const result of measured) {
    if (result.turned) turns.set(result.turned, (turns.get(result.turned) ?? 0) + 1);
  }
  console.log(`turned: ${[...turns].map(([turn, count]) => `${turn} ${count}`).join(", ")}`);
}
for (const result of results.filter((each) => each.error)) {
  console.log(`error ${result.story}${result.spec ? ` · ${result.spec}` : ""}: ${result.error}`);
}
console.log(`wrote ${json}, ${list} and ${table}`);
