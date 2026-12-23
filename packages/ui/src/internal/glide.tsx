"use client";

import { Component, type RefObject, type TransitionEvent, useEffect, useRef } from "react";

import { springs } from "@/motion/springs";

import type { Place } from "./presence";

/**
 * Where a part was seen, by its key: its corner relative to the box it glides in, and its size
 * (what a part that frees its place keeps while it leaves).
 */
export type Positions = ReadonlyMap<
  string,
  { x: number; y: number; width?: number; height?: number }
>;

/** How far a part has to be put back to stand where it was seen. */
export type Move = { key: string; x: number; y: number };

/**
 * The parts that changed place, and by how much: what was seen before less where it stands now.
 * A part that is new, or moved by less than half a pixel, does not glide.
 */
export function movesBetween(before: Positions, after: Positions): Move[] {
  const moves: Move[] = [];
  for (const [key, now] of after) {
    const was = before.get(key);
    if (!was) continue;
    const x = was.x - now.x;
    const y = was.y - now.y;
    if (Math.abs(x) >= 0.5 || Math.abs(y) >= 0.5) moves.push({ key, x, y });
  }
  return moves;
}

/**
 * Whether the groups of a box turned round: of those that stand before and after, some stand in
 * another order. A group that comes or goes turns nothing round.
 */
export function turnedRound(before: readonly string[], after: readonly string[]): boolean {
  const now = after.filter((group) => before.includes(group));
  return before.filter((group) => after.includes(group)).some((group, at) => group !== now[at]);
}

/** How a part glides, and how it fades on `leave` where it goes. */
const glideAndLeave = [
  "[transition:opacity_var(--transition-duration-spring-settle)_var(--ease-spring-settle),translate_var(--glide-duration,var(--transition-duration-spring-glide))_var(--glide-ease,var(--ease-spring-glide))]",
  "data-leaving:opacity-0",
  "data-leaving:[transition:opacity_var(--transition-duration-spring-leave)_var(--ease-spring-leave),translate_var(--glide-duration,var(--transition-duration-spring-glide))_var(--glide-ease,var(--ease-spring-glide))]",
].join(" ");

/**
 * The transitions of a part that joins, leaves and glides inside a box: it fades in on `settle`
 * where it joins (only once the box is live, so what is there on load stands still, and only
 * when it carries `data-joining`, so what React merely moves does not fade in again), fades on
 * `leave` where it goes, and glides to a new place on `glide`, without bounce or scale. Opacity
 * comes first in the list: while a part is being put back, only it keeps its transition.
 *
 * A box that moves its parts with something else for a while sets the glide's curve on itself:
 * `--glide-duration` and `--glide-ease` (a `FileGrid` whose columns change while a pane beside
 * it opens moves them on the pane's spring, `ColumnMove`).
 */
export const glidePlace = `${glideAndLeave} in-data-live:data-joining:starting:opacity-0`;

/**
 * A place in a row of chips: as wide as the chip it holds, which never shrinks in it. It glides
 * with the row and fades on `leave` where it was seen (played by a `Glide` whose leaving parts
 * free their place). It has no entrance of its own: the chip seats in (`chipMotion`), and one
 * fade on top of the other would make it come in twice.
 */
export const placeInRow = `flex *:shrink-0 ${glideAndLeave}`;

/**
 * What stands in a row beside its places and is moved by them (the input after a field's
 * chips): it only glides, with them. While a chip fades where it stood (`data-glide-freed` on
 * the box), it lies under that chip, so its words or placeholder never stand on the chip's.
 */
export const glideAlong = "transition-[translate] spring-glide in-data-glide-freed:-z-2";

/**
 * The box of a row of chips that glides (`leaving: "free"`, `wraps`). It is what a chip that
 * leaves is placed in (`relative`; a caller's `sticky` does as well), and a layer of its own
 * while a chip leaves under the others or travels over them, so neither reaches past the row.
 */
export const glideRow = "relative data-glide-freed:isolate has-[[data-glide-over]]:isolate";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** What a part that is taken out of the flow is given, and taken back when it returns. */
const FREED = ["position", "left", "top", "width", "height", "margin", "box-sizing", "z-index"];

export type GlideOptions = {
  /**
   * What a part that leaves does with its place.
   *
   * `hold` (the default): it keeps the place while it fades, and the rest glide into it once
   * it has gone. For a grid's tiles and a table's rows, which close up in lines.
   *
   * `free`: its place is gone at once. It stands where it was seen, out of the flow, at its
   * size, while it fades, and the rest glide into its place at the same moment, diagonally
   * where one wraps back into the line above. For a row of chips, where a place that closes
   * by its width would move every chip after it by layout. What leaves lies under what glides
   * over it (`z-index: -1`). The box is where it is placed, so the box is positioned, and a
   * layer of its own while something leaves (`glideRow`; the box carries `data-glide-freed`
   * meanwhile). Its frame counts a leave as a change (`placesChange(places, { leaving: true })`).
   * The box keeps its height until the last part that left has gone (`min-height`), so what
   * stands below a line that empties does not jump up while that line still fades. A part that
   * comes back while it leaves takes its place in the flow again and glides there from where
   * it stood. Under reduced motion it is freed all the same; nothing glides.
   */
  leaving?: "hold" | "free";
  /**
   * The box is a row that wraps. A part that moves to another line crosses the parts that close
   * up along the line it leaves and the one it joins; it rides over them for its glide
   * (`z-index: 1`, `data-glide-over`; the box is a layer of its own meanwhile, `glideRow`), so
   * it reads as one part that travels. Otherwise the later part in the page lies on top, and a
   * traveller would dip under one neighbour and come up over the next.
   */
  wraps?: boolean;
};

/**
 * The glide of the parts of one box (a grid of tiles, the rows of a table, a row of chips) when
 * what it holds changes: what stays closes up or makes room by moving to its new place with a
 * transform, so nothing is laid out while it moves. Every part carries `data-glide` with a key
 * of its own. A part inside another box that glides on its own (`data-glide-box`, a row of
 * chips in a table's row) is that box's, not this one's.
 *
 * It is told about a change twice by a `GlideFrame`: once before React writes the change into
 * the page (`read`, where each part is seen, its running glide included) and once after it
 * (`play`). Several frames in one box share one reading per change, and the first to play it
 * plays it for all. Under reduced motion nothing glides: parts stand in their new place at once.
 */
export class Glide {
  private taken: Positions | null = null;
  /** The parts taken out of the flow while they leave (`leaving: "free"`). */
  private readonly freed = new Set<HTMLElement>();
  private readonly leaving: "hold" | "free";
  private readonly wraps: boolean;
  /** The box's height when the parts that fade now were freed (`hold`). */
  private height = 0;
  /** The parts riding over the others to another line (`wraps`), with what lowers them. */
  private readonly over = new WeakMap<HTMLElement, (event: Event) => void>();

  constructor(
    private readonly box: RefObject<HTMLElement | null>,
    options: GlideOptions = {},
  ) {
    this.leaving = options.leaving ?? "hold";
    this.wraps = options.wraps ?? false;
  }

  /**
   * Lets a part to another line ride over the others until its glide has ended or was called
   * off (Escape mid-glide, a box that is hidden). The glide it is given replaces one that was
   * still running, whose cancel comes a frame later: only a part with no glide left is lowered.
   */
  private raise(part: HTMLElement): void {
    const lower = (event: Event) => {
      const ended = event as globalThis.TransitionEvent;
      if (ended.target !== part || ended.propertyName !== "translate") return;
      const gliding = part
        .getAnimations()
        .some((animation) => (animation as CSSTransition).transitionProperty === "translate");
      if (!gliding) this.lower(part);
    };
    this.over.set(part, lower);
    part.addEventListener("transitionend", lower);
    part.addEventListener("transitioncancel", lower);
    part.dataset.glideOver = "";
    part.style.zIndex = "1";
  }

  private lower(part: HTMLElement): void {
    const lower = this.over.get(part);
    if (!lower) return;
    this.over.delete(part);
    part.removeEventListener("transitionend", lower);
    part.removeEventListener("transitioncancel", lower);
    delete part.dataset.glideOver;
    if (!this.freed.has(part)) part.style.removeProperty("z-index");
  }

  private parts(): HTMLElement[] {
    const box = this.box.current;
    if (!box) return [];
    return [...box.querySelectorAll<HTMLElement>("[data-glide]")].filter((part) => {
      const owner = part.parentElement?.closest("[data-glide-box]");
      return !owner || owner === box || !box.contains(owner);
    });
  }

  private where(parts: readonly HTMLElement[]): Seen {
    const box = this.box.current;
    return box ? seenIn(box, parts) : new Map<string, SeenPart>();
  }

  /** Where every part is seen now. Called before a change is written into the page. */
  read(): Positions | null {
    // A part that frees its place still has to be seen, to be left where it was.
    if (this.leaving === "hold" && window.matchMedia(REDUCED).matches) return null;
    this.taken ??= this.where(this.parts());
    return this.taken;
  }

  /**
   * Keeps the page where it is scrolled while the groups of the box turn round, until `unpin`. A
   * browser that anchors its scroll holds on to a part it saw and scrolls after it, here to
   * wherever the one group went that React left in its place, thousands of pixels off.
   */
  pin(): void {
    this.box.current?.style.setProperty("overflow-anchor", "none");
  }

  /** Once the box is laid out in its new order, the browser may look for a new hold. */
  unpin(): void {
    const box = this.box.current;
    if (!box) return;
    void box.offsetWidth;
    box.style.removeProperty("overflow-anchor");
  }

  /**
   * After the change: every part that was seen elsewhere is put back there at once and let go,
   * so it glides to its new place. A part that is leaving keeps its fade and does not move (with
   * `leaving: "free"` it is taken out of the flow where it was seen); one that is new fades in
   * where it belongs. With `still` nothing glides: every part stands in its new place at once,
   * also one whose last glide was still running.
   */
  play(before: Positions, { still = false }: { still?: boolean } = {}): void {
    if (before !== this.taken) return;
    this.taken = null;
    const all = this.parts();
    const seen = (part: HTMLElement) =>
      part.dataset.glide ? before.get(part.dataset.glide) : undefined;
    const leaves = (part: HTMLElement) => "leaving" in part.dataset;
    // What has left the page is no longer held for.
    for (const part of this.freed) if (!part.isConnected) this.freed.delete(part);
    const freeing =
      this.leaving === "free"
        ? all.filter((part) => leaves(part) && !this.freed.has(part) && seen(part))
        : [];
    const parts = all.filter((part) => seen(part) && !leaves(part));
    const glides = !still && !window.matchMedia(REDUCED).matches;
    if (parts.length === 0 && freeing.length === 0) {
      this.hold();
      return;
    }
    // Lift each glide that is still running, so the new places are read as they are laid out.
    for (const part of [...parts, ...freeing]) {
      part.style.transitionProperty = "opacity";
      part.style.translate = "none";
      this.lower(part);
    }
    // One that comes back while it leaves takes its place in the flow again.
    for (const part of parts) {
      if (!this.freed.delete(part)) continue;
      for (const property of FREED) part.style.removeProperty(property);
    }
    // What was seen is in the window's pixels; a length in the page is in the box's own, which a
    // CSS `zoom` or a scale around it enlarges. Divided by that, a part is put back where it was
    // seen.
    const zoom = this.box.current ? zoomOf(this.box.current) : 1;
    this.free(freeing, seen, zoom);
    this.hold();
    if (glides) {
      const moves = new Map(
        movesBetween(before, this.where(parts)).map((move) => [move.key, move]),
      );
      // Put each part back where it was seen, at once.
      for (const part of parts) {
        const move = moves.get(part.dataset.glide ?? "");
        if (!move) continue;
        part.style.translate = `${move.x / zoom}px ${move.y / zoom}px`;
        if (this.wraps && Math.abs(move.y) >= 0.5) this.raise(part);
      }
    }
    // Standing still, a part has the translate of its own back (a board's `--room`) before its
    // transition is, or it would run one from nowhere to the same place.
    if (still) for (const part of parts) part.style.translate = "";
    // The page has to stand there for a frame's style, or there is nothing to glide from.
    void this.box.current?.offsetWidth;
    for (const part of [...parts, ...freeing]) {
      part.style.transitionProperty = "";
      part.style.translate = "";
    }
  }

  /**
   * Takes the parts that start to leave out of the flow, each where it was seen and at its
   * size, under what will glide over it. The box is their containing block (`glideRow`), so a
   * place is what was seen less the box's border, plus how far the box is scrolled.
   */
  private free(
    parts: readonly HTMLElement[],
    seen: (
      part: HTMLElement,
    ) => { x: number; y: number; width?: number; height?: number } | undefined,
    zoom: number,
  ): void {
    const box = this.box.current;
    if (!box || parts.length === 0) return;
    // The height the box has while they still stand in it, kept while they fade (`hold`).
    this.height = box.offsetHeight;
    for (const part of parts) {
      const was = seen(part);
      if (!was) continue;
      this.freed.add(part);
      Object.assign(part.style, {
        position: "absolute",
        left: `${was.x / zoom - box.clientLeft + box.scrollLeft}px`,
        top: `${was.y / zoom - box.clientTop + box.scrollTop}px`,
        margin: "0px",
        boxSizing: "border-box",
        width: `${(was.width ?? part.offsetWidth * zoom) / zoom}px`,
        height: `${(was.height ?? part.offsetHeight * zoom) / zoom}px`,
        zIndex: "-1",
      });
    }
  }

  /**
   * While a freed part fades, the box keeps the height it had with it (a line that empties
   * stays until it has faded) and says so (`data-glide-freed`); once the last has gone, both
   * are let go. Its lines stay packed at the top meanwhile: a wrapping row spreads its lines
   * over a height they do not fill (`align-content: normal`), and they would drift apart.
   */
  private hold(): void {
    const box = this.box.current;
    if (!box) return;
    if (this.freed.size > 0) {
      box.style.minHeight = `${this.height}px`;
      box.style.alignContent = "flex-start";
      box.dataset.glideFreed = "";
    } else if ("glideFreed" in box.dataset) {
      box.style.removeProperty("min-height");
      box.style.removeProperty("align-content");
      delete box.dataset.glideFreed;
    }
  }
}

/** Where a part is seen, and how large (`seenIn`). */
type SeenPart = { x: number; y: number; width: number; height: number };

/** Where each part is seen, by its key. */
type Seen = Map<string, SeenPart>;

/**
 * Where each part is seen, by its `data-glide` key: its corner relative to the box, in the
 * window's pixels, a transform that is still running included, and its size there (what a part
 * that frees its place keeps while it leaves).
 */
export function seenIn(box: HTMLElement, parts: readonly HTMLElement[]): Seen {
  const origin = box.getBoundingClientRect();
  const seen = new Map<string, SeenPart>();
  for (const part of parts) {
    const key = part.dataset.glide;
    if (!key) continue;
    const drawn = part.getBoundingClientRect();
    seen.set(key, {
      x: drawn.left - origin.left,
      y: drawn.top - origin.top,
      width: drawn.width,
      height: drawn.height,
    });
  }
  return seen;
}

/** The computed style a box's laid-out width is read from. */
type WidthStyle = Pick<
  CSSStyleDeclaration,
  "width" | "boxSizing" | "paddingLeft" | "paddingRight" | "borderLeftWidth" | "borderRightWidth"
>;

/**
 * How wide a box is laid out, border to border, in its own CSS pixels and to the fraction (an
 * `offsetWidth` is rounded to whole pixels): its computed width, with padding and borders where
 * that is the content's. Not a number where it has none (`auto` on a box that is not drawn).
 */
export function laidWidth(style: WidthStyle): number {
  const width = Number.parseFloat(style.width);
  if (style.boxSizing === "border-box") return width;
  const around = [
    style.paddingLeft,
    style.paddingRight,
    style.borderLeftWidth,
    style.borderRightWidth,
  ].reduce((sum, length) => sum + (Number.parseFloat(length) || 0), 0);
  return width + around;
}

/**
 * How much larger a box is drawn than it is laid out: a CSS `zoom` around it times any
 * `transform: scale` of what holds it (a popup scaling in, a scaled preview). A translate is in
 * the box's own pixels, what is seen in the window's; divided by this, a part is put back where
 * it was seen. One where the box is not drawn.
 */
export function zoomOf(box: HTMLElement): number {
  const ratio = box.getBoundingClientRect().width / laidWidth(getComputedStyle(box));
  return Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
}

type GlideFrameProps = {
  glide: Glide;
  /** What the box holds, as one string that changes when a part joins, leaves or moves. */
  change: string;
  /**
   * The groups the parts stand in, in order, where the box has several. When they turn round
   * (`turnedRound`) nothing glides: the parts change place with their group, whose head stands in
   * its new place at once, and would travel across the other groups to get back under it. The page
   * does not scroll after any of them either.
   */
  groups?: readonly string[];
};

const NO_GROUPS: readonly string[] = [];

/** What a frame sees before a change: where the parts are, and whether their groups turn round. */
type Told = { before: Positions | null; turned: boolean };

/**
 * Tells a `Glide` about a change of what a box holds: it reads the parts before React writes
 * the change (`getSnapshotBeforeUpdate`, which runs before any of the page is changed) and lets
 * them glide after. A class, because only a class can look at the page before an update. Put it
 * anywhere inside the part of the tree that re-renders with the change; it draws nothing.
 */
export class GlideFrame extends Component<GlideFrameProps> {
  override getSnapshotBeforeUpdate(previous: GlideFrameProps): Told | null {
    const { glide, change, groups = NO_GROUPS } = this.props;
    if (previous.change === change) return null;
    const turned = turnedRound(previous.groups ?? NO_GROUPS, groups);
    if (turned) glide.pin();
    return { before: glide.read(), turned };
  }

  override componentDidUpdate(
    _previous: GlideFrameProps,
    _state: unknown,
    told: Told | null,
  ): void {
    if (!told) return;
    const { glide } = this.props;
    if (told.before) glide.play(told.before, { still: told.turned });
    if (told.turned) glide.unpin();
  }

  override render(): null {
    return null;
  }
}

/**
 * The order of the places of a box, as a `GlideFrame`'s `change`. With `leaving`, a place that
 * starts to leave (or comes back while it leaves) is a change too: in a box whose parts free
 * their place (`leaving: "free"`) the rest glide the moment one starts to leave.
 */
export function placesChange(
  places: readonly Place<unknown>[],
  { leaving = false }: { leaving?: boolean } = {},
): string {
  return places
    .map((place) => (leaving ? `${place.leaving ? "-" : "+"}${place.key}` : place.key))
    .join("\n");
}

/**
 * Only the fade says a place has left: a glide that ends on a place that is leaving (it was
 * still moving when it was taken out) must not drop it before it has faded.
 */
export function onFaded(
  handler: (event: TransitionEvent<HTMLElement>) => void,
): (event: TransitionEvent<HTMLElement>) => void {
  return (event) => {
    if (event.propertyName === "opacity") handler(event);
  };
}

/** When a fade on `leave` looks finished: its curve settles for twice as long, unseen. */
export const FADED_MS = springs.leave.visualDuration * 1000;

/** When a glide looks finished: its curve creeps on for almost as long again, unseen. */
const ARRIVED_MS = springs.glide.visualDuration * 1000;

/**
 * How long until the parts gliding in a box look arrived, in ms from now: read from each part's
 * own running glide (`Glide.play`), so a glide that was taken up again counts from where it was
 * taken up. 0 when nothing glides. For what has to wait for the parts to arrive before it moves
 * itself (a live table's held room).
 */
export function glidesArrive(box: HTMLElement): number {
  let left = 0;
  for (const part of box.querySelectorAll<HTMLElement>("[data-glide]")) {
    for (const animation of part.getAnimations()) {
      if (
        !(animation instanceof CSSTransition) ||
        animation.transitionProperty !== "translate" ||
        animation.playState === "finished"
      ) {
        continue;
      }
      left = Math.max(left, ARRIVED_MS - Number(animation.currentTime ?? 0));
    }
  }
  return left;
}

/**
 * Takes the places that are leaving out once their fade looks finished, not when its unseen
 * tail ends: the rest can only glide into a place once it is empty, and waiting for the tail
 * left the gap standing for a moment with nothing in it. Their own `transitionend` still takes
 * them out if it comes first.
 */
export function useLeaveWhenFaded(
  places: readonly Place<unknown>[],
  left: (key: string) => void,
): void {
  const leave = useRef(left);
  useEffect(() => {
    leave.current = left;
  });
  const leaving = places
    .filter((place) => place.leaving)
    .map((place) => place.key)
    .join("\n");
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => {
      for (const key of leaving.split("\n")) leave.current(key);
    }, FADED_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);
}
