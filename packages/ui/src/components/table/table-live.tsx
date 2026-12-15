"use client";

import {
  Children,
  cloneElement,
  Component,
  type ComponentProps,
  isValidElement,
  type ReactElement,
  type RefObject,
  type TransitionEvent,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  FADED_MS,
  Glide,
  GlideFrame,
  glidePlace,
  glidesArrive,
  onFaded,
  placesChange,
  useLeaveWhenFaded,
} from "@/internal/glide";
import { placeProps, useLive, usePresence } from "@/internal/presence";
import { cn } from "@/lib/cn";

type Row = ReactElement<Record<string, unknown>>;

const isRow = (child: unknown): child is Row => isValidElement<Record<string, unknown>>(child);
const keyOf = (row: Row) => String(row.key ?? "");

type Ended = (event: TransitionEvent<HTMLElement>) => void;

/** The row's own handler, then the body's: a row may listen to its transitions as well. */
function withOwn(theirs: unknown, ours: Ended): Ended {
  if (typeof theirs !== "function") return ours;
  return (event) => {
    (theirs as Ended)(event);
    ours(event);
  };
}

/**
 * The line under a row of a live body, drawn by the row itself. A table with collapsed borders
 * draws its lines where its rows are laid out, not with the rows: a row that glides is moved by
 * a transform, which takes its text and its wash along but leaves the lines at the places the
 * rows will end in, so the text slid through them. Here the table's line keeps its room but is
 * not drawn, and each cell draws it along its own foot (an inset shadow, as under a `Banner`),
 * so it glides and fades with its row. It stands in the row's last pixel, one higher than the
 * table's line between two rows. Without colours of its own (forced colours) the shadow is gone
 * and the transparent border shows in the system's colour, standing still as before.
 */
const ownLine = [
  "border-transparent",
  "*:shadow-[inset_0_-1px_0] *:shadow-hairline",
  // Rows chosen one after another are one wash (`TableRow`): the table draws nothing between
  // them either, or its tint line would stay behind while they glide.
  "data-selected:has-[+[data-selected]]:border-b-transparent",
  "data-selected:has-[+[data-selected]]:*:shadow-tint",
  // In a card the card's edge closes the table: no line under the last row (`TableBody`).
  "in-data-[slot=card]:last:*:shadow-none",
  // Stacked on a phone a row is a block, whose own border moves with it.
  "in-data-stack:max-sm:border-hairline in-data-stack:max-sm:*:shadow-none",
].join(" ");

const REDUCED = "(prefers-reduced-motion: reduce)";

/** How much larger an element is drawn than it is laid out: the `zoom` around it. */
function zoomOf(element: HTMLElement): number {
  const drawn =
    element.offsetWidth > 0 ? element.getBoundingClientRect().width / element.offsetWidth : 1;
  return drawn > 0 ? drawn : 1;
}

/** The rows of every live body of a table, which glide (`data-glide`), and none nested deeper. */
const LIVE_ROWS = ":scope > tbody > tr[data-glide]";

/** One room per table: the live bodies of a table (rows grouped by day) hold the same margin. */
const rooms = new WeakMap<HTMLTableElement, HeldRoom>();

/**
 * The room the rows of a live body leave when they are taken away. The body is shorter at once,
 * but the rows below glide up into the gap by a transform, from where they were seen: until they
 * have arrived they stand below the table's new foot, where the box that scrolls the table
 * sideways (and a card's edge) would cut them. So the table keeps its foot where it was seen, as
 * a margin under it, while any row is still drawn below that foot; once their glides look
 * finished (`glidesArrive`) and no row is still fading out, the room closes on `settle`, and
 * what stands below the table moves up with it. The margin is the table's own: the scrolling
 * box holds nothing else, a table with collapsed borders takes no padding, and a minimum height
 * on the table would stretch its rows. A margin the table has of its own is kept under the room,
 * and the table's own inline margin and transition come back once the room has closed.
 *
 * A change that leaves no row below the foot (the last row taken away, a row that joins) closes
 * what room is left at once, from where it stands. A change while the room is held or closing
 * holds it again from where it is seen, so the foot never jumps up; a row that joins takes the
 * room, and where it needs more the table grows at once, as without a room: the margin never
 * goes below 0, or the table would stand out of the box that scrolls it. Under reduced motion
 * nothing glides and nothing is held: the table's height changes at once.
 */
class HeldRoom {
  /** The room of a table, shared by all of its live bodies. */
  static of(table: HTMLTableElement): HeldRoom {
    let room = rooms.get(table);
    if (!room) {
      room = new HeldRoom(table);
      rooms.set(table, room);
    }
    return room;
  }

  private timer = 0;
  /** The close that is running: only its own end lets the table rest. */
  private closing: Animation | null = null;
  /**
   * While a room is held or closing: the margin the table has of its own, and its inline margin
   * and transition from before, which come back when it rests.
   */
  private own: { margin: number; marginBottom: string; transition: string } | null = null;

  private constructor(private readonly table: HTMLTableElement) {}

  /** The table's height with the margin under it, in its own pixels, as seen now. */
  read(): number | null {
    if (window.matchMedia(REDUCED).matches) return null;
    const height = this.table.getBoundingClientRect().height / zoomOf(this.table);
    return height + Number.parseFloat(getComputedStyle(this.table).marginBottom);
  }

  /**
   * After the change is written and the rows are put back where they were seen (`Glide.play`):
   * the table keeps the foot it was `seen` with, or a lower one where a row is drawn lower (one
   * that joined at the end), and lets it go once no row is drawn below its new foot.
   */
  hold(seen: number): void {
    const table = this.table;
    const zoom = zoomOf(table);
    const box = table.getBoundingClientRect();
    const drawn = Math.max(
      box.top,
      ...[...table.querySelectorAll<HTMLElement>(LIVE_ROWS)].map(
        (row) => row.getBoundingClientRect().bottom,
      ),
    );
    const own = this.own?.margin ?? Number.parseFloat(getComputedStyle(table).marginBottom);
    // The margin that keeps the foot where it was seen, never below 0.
    const margin = Math.max(0, Math.max(seen, (drawn - box.top) / zoom) - box.height / zoom);
    // Nothing held and nothing to hold: the table is as tall as it was, or taller (a row joined).
    if (!this.own && margin - own < 0.5) return;
    this.own ??= {
      margin: own,
      marginBottom: table.style.marginBottom,
      transition: table.style.transition,
    };
    window.clearTimeout(this.timer);
    this.closing = null;
    table.style.transition = "none";
    table.style.marginBottom = `${margin}px`;
    // A row that still glides up from below the new foot is waited for.
    if (drawn > box.bottom + 0.5) this.later(glidesArrive(table));
    else this.close();
  }

  private later(wait: number): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      // A row that is still fading will be taken out and leave a room of its own: wait for it,
      // so the foot moves once. If it comes back instead, the room closes after this wait.
      if (this.table.querySelector(":scope > tbody > [data-leaving]")) this.later(FADED_MS);
      else this.close();
    }, wait);
  }

  /** Lets the margin go on `settle`, from where it stands to the table's own. */
  private close(): void {
    const table = this.table;
    if (!this.own) return;
    window.clearTimeout(this.timer);
    // The margin it stands at has to be in the page's style, or there is nothing to close from.
    void getComputedStyle(table).marginBottom;
    table.style.transition =
      "margin-bottom var(--transition-duration-spring-settle) var(--ease-spring-settle)";
    table.style.marginBottom = this.own.marginBottom;
    const closing = table
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition && animation.transitionProperty === "margin-bottom",
      );
    if (!closing) {
      this.rest();
      return;
    }
    this.closing = closing;
    // Ended, or cancelled where the table stopped being drawn (a hidden tab's panel): the table
    // rests either way. A close cancelled because the room is held again is no longer this one.
    const ended = () => {
      if (this.closing === closing) this.rest();
    };
    closing.finished.then(ended, ended);
  }

  /** A live body leaves: what it held closes from where it stands. */
  release(): void {
    if (this.own && !this.closing) this.close();
  }

  /** Leaves the table as it was before anything was held. */
  private rest(): void {
    window.clearTimeout(this.timer);
    this.closing = null;
    if (!this.own) return;
    this.table.style.marginBottom = this.own.marginBottom;
    this.table.style.transition = this.own.transition;
    this.own = null;
  }
}

type RoomFrameProps = {
  /** The live body, whose table holds the room. */
  body: RefObject<HTMLElement | null>;
  /** As the `GlideFrame`'s beside it: changes when a row joins, leaves or moves. */
  change: string;
};

/**
 * Tells the `HeldRoom` of the body's table about a change, as a `GlideFrame` tells its `Glide`:
 * it reads the table's height before React writes the change and holds the room after. Put it
 * after the `GlideFrame`, so the rows already stand where they were seen when it looks for one
 * below the foot (React runs the updates of siblings in their order).
 */
class RoomFrame extends Component<RoomFrameProps> {
  /** Kept for when the body leaves, by which time its ref is already empty. */
  private room: HeldRoom | null = null;

  override getSnapshotBeforeUpdate(previous: RoomFrameProps): number | null {
    if (previous.change === this.props.change) return null;
    const table = this.props.body.current?.closest("table");
    if (!table) return null;
    this.room = HeldRoom.of(table);
    return this.room.read();
  }

  override componentDidUpdate(
    _previous: RoomFrameProps,
    _state: unknown,
    seen: number | null,
  ): void {
    if (seen !== null) this.room?.hold(seen);
  }

  override componentWillUnmount(): void {
    this.room?.release();
  }

  override render(): null {
    return null;
  }
}

/**
 * The body of a table whose rows come and go while it is read (`TableBody live`): a file
 * browser's list, a queue. What is there on load stands still; a row that joins fades in at its
 * place and the rows below glide down to make room; one that is taken away fades, and the rows
 * below glide up into its place, as the tiles of a `FileGrid` do. Unlike a grid, the table keeps
 * its height while they do (`HeldRoom`) and closes on `settle` once they have arrived, so the
 * box it scrolls in and a card's edge cut none of them on its way. Each row needs a `key` that
 * stays its own.
 */
export function LiveTableBody({ className, children, ref, ...props }: ComponentProps<"tbody">) {
  const box = useRef<HTMLTableSectionElement>(null);
  // The caller's ref is filled from the body's own, which stays one object: the glide reads it
  // while React writes a change (`GlideFrame`), when a ref that was merged anew is still empty.
  useImperativeHandle(ref, () => box.current!, []);
  const live = useLive();
  const [glide] = useState(() => new Glide(box));
  // One array for as long as the children are the same (`usePresence`).
  const rows = useMemo(() => Children.toArray(children).filter(isRow), [children]);
  const { places, left } = usePresence(rows, keyOf, box);
  useLeaveWhenFaded(places, left);
  return (
    <tbody
      ref={box}
      data-slot="table-body"
      data-live={live ? "" : undefined}
      role="rowgroup"
      className={className}
      {...props}
    >
      {places.map((place) => {
        const own = placeProps(place, left);
        const row = place.item.props;
        const rowClass = row.className;
        // A row is its own place: a table row cannot be wrapped.
        return cloneElement(place.item, {
          key: place.key,
          "data-glide": place.key,
          "data-joining": place.joining ? "" : undefined,
          ...own,
          onTransitionEnd: withOwn(row.onTransitionEnd, onFaded(own.onTransitionEnd)),
          onTransitionCancel: withOwn(row.onTransitionCancel, onFaded(own.onTransitionCancel)),
          className: cn(ownLine, typeof rowClass === "string" ? rowClass : undefined, glidePlace),
        });
      })}
      <GlideFrame glide={glide} change={placesChange(places)} />
      <RoomFrame body={box} change={placesChange(places)} />
    </tbody>
  );
}
