import { liftBeside, liftWatchers, setLift, toastColumnLeft } from "./toaster-lift";

/** Between a toast and what it stands above, as `Toaster` adds it to `--toaster-lift`. */
const GAP = 12;
/** The least a stack keeps from the window's top. */
const MARGIN = 8;
/** How far each older toast peeks out above the one before, and how far apart they stand spread. */
const STEP = 10;

type Span = { top: number; bottom: number };

/** The stack as it stands at the window's foot: its heights, and how far it is off the foot. */
export type ToastStack = {
  /** The newest toast's. */
  height: number;
  /** What peeks out behind it, while the stack is collapsed. */
  behind: number;
  /** Spread into a list, while it is. */
  spread?: number;
  /** Its own distance, or above what is docked there behind the sheet. */
  foot: number;
};

/**
 * How far the toasts rise over an open sheet, as `--toaster-lift` says it: the distance from the
 * window's foot to what they stand above. A stack that reaches neither the sheet nor its keys
 * stays in its corner; one that does stands above the whole sheet where the window has room
 * there, and above the sheet's keys where it has not (a drawer from the side, a dialog as tall
 * as the window). Several rows of keys stand over one another (a `SaveBar` over a footer): it
 * stands above the last one it would touch.
 */
export function liftOverSheet(
  sheet: Span & { right: number },
  keys: readonly Span[],
  stack: ToastStack,
  windowHeight: number,
  columnLeft: number,
): number {
  if (sheet.right <= columnLeft) return 0;
  let reach = windowHeight - stack.foot - stack.height - stack.behind - GAP;
  const fitsOver = (top: number) => top - stack.height >= MARGIN;
  let lift = 0;
  if (sheet.bottom > reach && fitsOver(sheet.top)) lift = windowHeight - sheet.top;
  else {
    for (const row of keys.toSorted((a, b) => b.bottom - a.bottom)) {
      if (row.bottom <= reach || !fitsOver(row.top)) continue;
      lift = Math.max(lift, windowHeight - row.top);
      reach = Math.min(reach, row.top - 2 * GAP - stack.height - stack.behind);
    }
  }
  // It stays in the window: the gap gives way, and spread, the stack comes down over the sheet.
  const tall = stack.spread ? stack.spread + MARGIN : stack.height + Math.max(MARGIN, stack.behind);
  return Math.max(0, Math.min(lift, windowHeight - GAP - tall));
}

/** The boxes the sheets stand in, in the order they were mounted, which is when they opened. */
const surfaces = new Set<HTMLElement>();
const KEY = Symbol("sheet");
/** Whether the stack holds toasts. One for the page, as there is one `Toaster` in an app. */
let shown = false;
let unwatch: (() => void) | undefined;

const findViewport = () => document.querySelector<HTMLElement>('[data-slot="toast-viewport"]');

/**
 * Where the element stands at rest: by layout, without the transform it arrives or is held by.
 * `down` is how far a sheet that stops part way (`snapPoints`) stands under that.
 */
function restingBox(element: HTMLElement, down: number) {
  let node = element;
  let top = down;
  let left = 0;
  while (node.offsetParent instanceof HTMLElement) {
    top += node.offsetTop;
    left += node.offsetLeft;
    node = node.offsetParent;
  }
  // Every box in between may be scrolled, also one that is no offset parent (a `DialogBody`).
  for (let box = element.parentElement; box; box = box === node ? null : box.parentElement) {
    top -= box.scrollTop;
    left -= box.scrollLeft;
  }
  const origin = node.getBoundingClientRect();
  top += origin.top;
  left += origin.left;
  return { top, bottom: top + element.offsetHeight, right: left + element.offsetWidth };
}

function measureStack(viewport: HTMLElement, items: HTMLElement[], foot: number): ToastStack {
  const behind = STEP * Math.max(0, items.length - 1);
  const natural = (item: HTMLElement) =>
    Number.parseFloat(item.style.getPropertyValue("--toast-height")) || item.offsetHeight;
  const beside = liftBeside(KEY);
  return {
    height: items[0] ? natural(items[0]) : 0,
    behind,
    spread: viewport.hasAttribute("data-expanded")
      ? items.reduce((sum, item) => sum + natural(item), behind)
      : undefined,
    foot: Math.max(foot, beside && beside + GAP),
  };
}

/** What holds the keys of a sheet: its footer, and the bars that stand at its foot while open. */
const KEYS = [
  ...["dialog", "alert-dialog", "drawer", "sidebar", "consent"].map(
    (name) => `[data-slot="${name}-footer"]`,
  ),
  ...["save-bar", "action-bar"].map((name) => `[data-slot="${name}"][data-open]`),
].join();

/** How far the sheet on top lifts the stack; `undefined` leaves it where it is. */
function measure(viewport: HTMLElement): number | undefined {
  const items = [...viewport.querySelectorAll<HTMLElement>('[data-slot="toast"]')].filter(
    (item) => !item.matches("[data-limited], [data-ending-style]"),
  );
  // The last one fades where it stands.
  if (items.length === 0) return undefined;
  const foot = Number.parseFloat(getComputedStyle(viewport).bottom) || 0;
  // A page that moved the stack up the window has it clear of the sheet's foot already.
  if (foot > window.innerHeight / 2) return 0;
  // Only the sheet on top is spoken to; what lies under it cannot be pressed.
  const sheet = [...surfaces]
    .map((surface) => surface.querySelector<HTMLElement>(':scope > [role$="dialog"]'))
    .findLast((popup) => popup && !popup.hasAttribute("data-closed"));
  if (!sheet) return 0;
  const snap = getComputedStyle(sheet).getPropertyValue("--drawer-snap-point-offset");
  const down = Number.parseFloat(snap) || 0;
  return liftOverSheet(
    restingBox(sheet, down),
    [...sheet.querySelectorAll<HTMLElement>(KEYS)].map((row) => restingBox(row, down)),
    measureStack(viewport, items, foot),
    window.innerHeight,
    toastColumnLeft(),
  );
}

/**
 * A modal sheet hides everything else from assistive tech but live regions, which the stack is.
 * A failure's words stand beside it, in an `alert` Base UI draws, and are spared only if they
 * came after the sheet: one that stood there already is taken back out of hiding.
 */
function keepHeard(): void {
  for (const alert of document.querySelectorAll(
    '[data-slot="toast-viewport"] ~ [aria-hidden="true"]:has(> [role="alert"])',
  ))
    alert.removeAttribute("aria-hidden");
}

/**
 * Whether a sheet is asked to close by a press in a toast, or by the focus going there: a toast
 * over the sheet is no place beside it. A modal one is not asked; one that leaves the page
 * alone (`modal={false}`) is.
 */
export function comesFromToast(event: Event): boolean {
  const target = event instanceof FocusEvent ? event.relatedTarget : event.target;
  return target instanceof Element && target.closest('[data-slot="toast-viewport"]') !== null;
}

const isMoving = (surface: HTMLElement) =>
  // A test's DOM has no Web Animations.
  typeof surface.getAnimations === "function" &&
  surface
    .getAnimations({ subtree: true })
    .some((each) => each instanceof CSSTransition && each.playState === "running");

/**
 * Places the stack whenever the sheets, the toasts or the window change, and on every frame only
 * while a transition runs in a sheet, which may be its height. Not from a `ResizeObserver`: one
 * around a `Grow` ends each of its changes in an undelivered notification (`useToasterLift`).
 */
function watch(viewport: HTMLElement): () => void {
  // Over all that opens, for as long as there is a sheet it may answer.
  viewport.toggleAttribute("data-over-sheet", true);
  const watched = [...surfaces];
  let frame = 0;
  const update = () => {
    frame = 0;
    const lift = measure(viewport);
    if (lift !== undefined) setLift(KEY, lift);
    if (watched.some(isMoving)) schedule();
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(update);
  };

  const sheets = new MutationObserver(schedule);
  const events = ["transitionrun", "transitionend", "transitioncancel", "input", "load", "scroll"];
  for (const surface of watched) {
    sheets.observe(surface, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
    for (const event of events) surface.addEventListener(event, schedule, true);
  }
  const toasts = new MutationObserver(schedule);
  toasts.observe(viewport, {
    childList: true,
    subtree: true,
    attributeFilter: ["data-expanded", "data-limited", "data-ending-style", "style"],
  });
  // An alert is drawn beside the stack.
  const alerts = new MutationObserver(keepHeard);
  if (viewport.parentElement) {
    alerts.observe(viewport.parentElement, {
      childList: true,
      subtree: true,
      attributeFilter: ["aria-hidden"],
    });
  }
  liftWatchers.add(schedule);
  window.addEventListener("resize", schedule);
  window.visualViewport?.addEventListener("resize", schedule);
  keepHeard();
  update();

  return () => {
    viewport.removeAttribute("data-over-sheet");
    cancelAnimationFrame(frame);
    for (const observer of [sheets, toasts, alerts]) observer.disconnect();
    for (const surface of watched) {
      for (const event of events) surface.removeEventListener(event, schedule, true);
    }
    liftWatchers.delete(schedule);
    window.removeEventListener("resize", schedule);
    window.visualViewport?.removeEventListener("resize", schedule);
  };
}

/** Watches for as long as there is a sheet and a toast to place. */
function follow(): void {
  unwatch?.();
  const viewport = shown && surfaces.size > 0 ? findViewport() : null;
  unwatch = viewport ? watch(viewport) : undefined;
  if (!viewport) setLift(KEY, 0);
}

/**
 * The ref of the box a modal sheet stands in (Base UI's `Viewport`): while it is there, the
 * `Toaster`'s stack keeps clear of the sheet, or at least of its keys.
 */
export function toasterSurface(element: HTMLElement | null) {
  if (!element) return;
  surfaces.add(element);
  follow();
  return () => {
    surfaces.delete(element);
    follow();
  };
}

/**
 * Says that the stack holds toasts, until the returned function is called. Called before the
 * first one is painted: it comes in where it is to stand, and does not travel there.
 */
export function placeToasts(): () => void {
  shown = true;
  const viewport = surfaces.size > 0 ? findViewport() : null;
  if (viewport) {
    viewport.style.transition = "none";
    follow();
    // Read, so the place is taken before the transition is back.
    void viewport.offsetWidth;
    viewport.style.transition = "";
  }
  return () => {
    shown = false;
    follow();
  };
}
