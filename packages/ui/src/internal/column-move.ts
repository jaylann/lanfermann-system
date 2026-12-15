"use client";

import type { RefObject } from "react";

import { type Glide, seenIn, zoomOf } from "./glide";
import type { WidthChange } from "./width-change";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** The grid's own styles a move sets, taken away together when it ends. */
const LAID_OVER = [
  "transition",
  "grid-template-columns",
  "padding-bottom",
  "margin-bottom",
  "overflow",
  "overflow-clip-margin",
  "--glide-duration",
  "--glide-ease",
] as const;

/**
 * The tracks of a grid as it lays them out, from its computed `grid-template-columns` (one
 * length per track, `176px 176px 176px`): how many, never less than one, and how wide the first
 * is. In a grid of `auto-fill` and `1fr` every track is as wide.
 */
export function tracksOf(template: string): { count: number; width: number } {
  const tracks = template
    .trim()
    .split(/\s+/)
    .filter((track) => track && track !== "none");
  return { count: Math.max(1, tracks.length), width: Number.parseFloat(tracks[0] ?? "") || 0 };
}

/** `count` tracks of `width` px, written out: two such lists of one length interpolate. */
const tracks = (count: number, width: number) => Array(count).fill(`${width}px`).join(" ");

/**
 * The tiles of an `auto-fill` grid (`FileGrid`) while the box around it eases to another width:
 * one movement to where they will stand, instead of a leap at every width where a column drops.
 *
 * Followed frame by frame, such a grid jumps: each time a column drops, every tile after the
 * first changes row in one frame, and the tracks, sharing what is left over, widen at once and
 * narrow again until the next drop. Told before the box moves (`WidthChange`), the grid instead
 * lays itself out once at its final width to learn how many tracks it will have and how wide,
 * then lays its tracks out at that count but at the width they have now, puts each part back
 * where it was seen, and lets go in one style change: the tracks' width, every part's offset
 * and the difference between the height the grid had and the height it now has move on the
 * box's own spring and for as long as the box does. They share one progress with the box's
 * edge, so each part travels one straight line, once fast and once slow, its size changes in
 * one direction only, the grid's foot moves as one with them, and no tile stands outside the
 * grid. When the box has come to rest, the grid's own `auto-fill` lays out the same tracks and
 * what was laid over goes.
 *
 * The height is the grid's own all the while; only the difference is laid over, as room under
 * it while it gets shorter and as a margin that pulls up what follows while it gets taller. So a
 * change of what the grid holds meanwhile (a file that joins) changes the height at once by just
 * as much as it does at rest, and the rest of the move goes on. Tracks wider than the grid (it
 * widens to more columns) would let a section and its label stand out past it: the grid clips
 * while it moves, far enough out for its parts' shadows and focus rings.
 *
 * Nothing happens when the count does not change (the tracks simply follow the width) and under
 * reduced motion (the box does not ease there either). A new change while one runs starts again
 * from what is seen. It expects the grid to follow the box's width one to one, as a grid that
 * fills its column does; where it did not (the window was resized meanwhile), the parts glide
 * from the end of the move to where they stand, instead of leaping.
 */
export class ColumnMove {
  /** The move that runs, counted from one; zero while none does. */
  private running = 0;
  private moves = 0;

  /** `glide` is the one the grid's parts glide with when what it holds changes. */
  constructor(
    private readonly box: RefObject<HTMLElement | null>,
    private readonly glide: Glide,
  ) {}

  /** The box around will change the grid's width by `by`, starting this frame. */
  start({ by, spring, duration, ended }: WidthChange): void {
    const move = this.plan(by, spring, duration);
    if (!move) return;
    // It ends with the box's own motion: a change of what the grid holds meanwhile may take its
    // parts' transitions over, and the tracks may not have had to change width at all.
    void ended.then(
      () => {
        if (this.running === move) this.end();
      },
      () => {
        // Taken back with nothing new told: the box had not moved yet, and now stays. The grid
        // goes back from where it is seen to how it stands at this width, on its own.
        if (this.running !== move) return;
        const back = this.plan(0, spring, duration);
        if (back) this.endWhenStill(back);
      },
    );
  }

  /** Lays the move over the grid and lets it go. Its count, or zero when nothing moves. */
  private plan(by: number, spring: WidthChange["spring"], duration: number): number {
    const grid = this.box.current;
    if (!grid || grid.offsetWidth === 0 || window.matchMedia(REDUCED).matches) return 0;
    const style = grid.style;
    const parts = [...grid.querySelectorAll<HTMLElement>("[data-glide]")];
    const zoom = zoomOf(grid);
    // Where everything is seen now, with a move or a glide that is still running, and where the
    // grid's foot is seen: its height and any margin a running move has laid under it.
    const seen = seenIn(grid, parts);
    const drawn = grid.getBoundingClientRect();
    const before = getComputedStyle(grid);
    const from = tracksOf(before.gridTemplateColumns);
    let foot = drawn.height / zoom + Number.parseFloat(before.marginBottom);

    // The grid as it will stand, laid out once at its final width: the count and the width of
    // its tracks are then the browser's own (auto-fill, the tile's least width, the gap).
    style.transition = "none";
    for (const property of LAID_OVER) if (property !== "transition") style.removeProperty(property);
    const own = getComputedStyle(grid);
    const rest = {
      padding: Number.parseFloat(own.paddingBottom) || 0,
      margin: Number.parseFloat(own.marginBottom) || 0,
    };
    foot -= rest.margin;
    const width = style.width;
    // In layout units (1/64px), as the box will be laid out: a width a hair short of where a
    // column fits would lose that column.
    style.width = `${Math.round((drawn.width / zoom + by) * 64) / 64}px`;
    const to = tracksOf(own.gridTemplateColumns);
    style.width = width;
    if (!this.running && to.count === from.count) {
      style.removeProperty("transition");
      return 0;
    }

    const move = ++this.moves;
    this.running = move;
    const curve = `${duration}ms var(--ease-spring-${spring})`;
    // The start: the final count of tracks at the width the tracks have now.
    style.gridTemplateColumns = tracks(to.count, from.width);
    style.setProperty("--glide-duration", `${duration}ms`);
    style.setProperty("--glide-ease", `var(--ease-spring-${spring})`);
    // Each part where it is laid out, without what is still running.
    for (const part of parts) {
      part.style.transitionProperty = "opacity";
      part.style.translate = "none";
    }
    if (grid.scrollWidth > grid.clientWidth + 1) {
      style.overflow = "clip";
      style.setProperty("overflow-clip-margin", "1.5rem");
    }
    // How much shorter or taller the grid now is than it was seen: room under it, or a margin
    // that pulls up what follows.
    const short = foot - grid.getBoundingClientRect().height / zoom;
    const side = short >= 0 ? "padding-bottom" : "margin-bottom";
    const base = short >= 0 ? rest.padding : rest.margin;
    style.setProperty(side, `${base + short}px`);
    const laid = seenIn(grid, parts);
    for (const part of parts) {
      const key = part.dataset.glide ?? "";
      const was = seen.get(key);
      const is = laid.get(key);
      if (was && is) part.style.translate = `${(was.x - is.x) / zoom}px ${(was.y - is.y) / zoom}px`;
    }
    // The page has to stand there for a frame's style, or there is nothing to move from.
    void grid.offsetWidth;
    style.transition = `grid-template-columns ${curve}, ${side} ${curve}`;
    style.gridTemplateColumns = tracks(to.count, to.width);
    style.setProperty(side, `${base}px`);
    for (const part of parts) {
      part.style.transitionProperty = "";
      part.style.translate = "";
    }
    return move;
  }

  /** Ends a move that no box times once what it set moving has come to rest. */
  private endWhenStill(move: number): void {
    const grid = this.box.current;
    if (!grid) return;
    const moving = [grid, ...grid.querySelectorAll<HTMLElement>("[data-glide]")].flatMap((part) =>
      part.getAnimations().filter((animation) => animation instanceof CSSTransition),
    );
    void Promise.allSettled(moving.map((animation) => animation.finished)).then(() => {
      if (this.running === move) this.end();
    });
  }

  private end(): void {
    this.running = 0;
    const grid = this.box.current;
    if (!grid) return;
    // The grid's own auto-fill lays out the same tracks: nothing moves as this goes. Should it
    // not (the window changed meanwhile), what moved glides there. Whatever of the move still
    // runs stops first: a transition whose end is the grid's own value would otherwise go on.
    const seen = this.glide.read();
    grid.style.transition = "none";
    void grid.offsetWidth;
    for (const property of LAID_OVER) grid.style.removeProperty(property);
    if (seen) this.glide.play(seen);
  }
}
