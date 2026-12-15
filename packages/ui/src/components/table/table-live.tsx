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
import { springs } from "@/motion/springs";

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

/** When a row's fade on `leave` looks finished, and the row is taken out (`useLeaveWhenFaded`). */
const FADED_MS = springs.leave.visualDuration * 1000;

/** How much larger an element is drawn than it is laid out: the `zoom` around it. */
function zoomOf(element: HTMLElement): number {
  const drawn =
    element.offsetWidth > 0 ? element.getBoundingClientRect().width / element.offsetWidth : 1;
  return drawn > 0 ? drawn : 1;
}

/**
 * The room the rows of a live body leave when they are taken away. The body is shorter at once,
 * but the rows below glide up into the gap by a transform, from where they were seen: until they
 * have arrived they stand below the table's new foot, where the box that scrolls the table
 * sideways (and a card's edge) would cut them. So the table keeps its foot where it was seen, as
 * a margin under it, while any row is still drawn below that foot; once their glides look
 * finished (`glidesArrive`) and no row is still fading out, the room closes on `settle`, and
 * what stands below the table moves up with it. The margin is the table's own: the scrolling
 * box holds nothing else, a table with collapsed borders takes no padding, and a minimum height
 * on the table would stretch its rows.
 *
 * A change that leaves no row below the foot (the last row taken away, a row that joins and
 * takes the room) closes what room is left at once, from where it stands. A change while the
 * room is held or closing holds it again from where it is seen, so the foot never jumps; a row
 * that joins then takes the room, and where it needs more the foot opens on `settle`. Under
 * reduced motion nothing glides and nothing is held: the table's height changes at once.
 */
class HeldRoom {
  private timer = 0;
  /** The close that is running: only its own end lets the table rest. */
  private closing: Animation | null = null;
  /** The table a room is held or closing under, kept for when the body has already gone. */
  private holding: HTMLTableElement | null = null;

  constructor(private readonly body: RefObject<HTMLElement | null>) {}

  private table(): HTMLTableElement | null {
    return this.body.current?.closest("table") ?? null;
  }

  /** The table's height with the room under it, in its own pixels, as seen now. */
  read(): number | null {
    const table = this.table();
    if (!table || window.matchMedia(REDUCED).matches) return null;
    const height = table.getBoundingClientRect().height / zoomOf(table);
    return height + Number.parseFloat(getComputedStyle(table).marginBottom);
  }

  /**
   * After the change is written and the rows are put back where they were seen (`Glide.play`):
   * the table keeps the foot it was `seen` with, or a lower one where a row is drawn lower (one
   * that joined at the end), and lets it go once no row is drawn below its new foot.
   */
  hold(seen: number): void {
    const table = this.table();
    const body = this.body.current;
    if (!table || !body) return;
    const zoom = zoomOf(table);
    const box = table.getBoundingClientRect();
    const drawn = Math.max(
      box.top,
      ...[...body.querySelectorAll<HTMLElement>("[data-glide]")].map(
        (row) => row.getBoundingClientRect().bottom,
      ),
    );
    // The margin that keeps the foot where it was seen. A room that is held or closing is kept
    // even where a row joined and the table grew past it (the margin is then below 0): the rows
    // below the new one still stand where they were, and the foot opens on `settle`, ahead of
    // them gliding down. Where nothing is held, the table grows at once, as before.
    const room = Math.max(seen, (drawn - box.top) / zoom) - box.height / zoom;
    if (!this.holding && room < 0.5) return;
    window.clearTimeout(this.timer);
    this.closing = null;
    this.holding = table;
    table.style.transition = "none";
    table.style.marginBottom = `${room}px`;
    // A row that still glides up from below the new foot is waited for.
    if (drawn > box.bottom + 0.5) this.later(glidesArrive(body));
    else this.close();
  }

  private later(wait: number): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      // A row that is still fading will be taken out and leave a room of its own: wait for it,
      // so the foot moves once. If it comes back instead, the room closes after this wait.
      if (this.body.current?.querySelector("[data-leaving]")) this.later(FADED_MS);
      else this.close();
    }, wait);
  }

  /** Lets the margin go on `settle`, from where it stands to the table's own. */
  private close(): void {
    const table = this.holding;
    if (!table) return;
    // The margin it stands at has to be in the page's style, or there is nothing to close from.
    void getComputedStyle(table).marginBottom;
    table.style.transition =
      "margin-bottom var(--transition-duration-spring-settle) var(--ease-spring-settle)";
    table.style.marginBottom = "";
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
    // Cancelled when the room is held again, which then owns the table.
    closing.finished.then(
      () => {
        if (this.closing === closing) this.rest();
      },
      () => {},
    );
  }

  /** Leaves the table as it was before anything was held. */
  rest(): void {
    window.clearTimeout(this.timer);
    this.closing = null;
    const table = this.holding;
    this.holding = null;
    if (!table) return;
    table.style.transition = "";
    table.style.marginBottom = "";
  }
}

type RoomFrameProps = {
  room: HeldRoom;
  /** As the `GlideFrame`'s beside it: changes when a row joins, leaves or moves. */
  change: string;
};

/**
 * Tells a `HeldRoom` about a change, as a `GlideFrame` tells its `Glide`: it reads the table's
 * height before React writes the change and holds the room after. Put it after the `GlideFrame`,
 * so the rows already stand where they were seen when it looks for one below the foot.
 */
class RoomFrame extends Component<RoomFrameProps> {
  override getSnapshotBeforeUpdate(previous: RoomFrameProps): number | null {
    return previous.change === this.props.change ? null : this.props.room.read();
  }

  override componentDidUpdate(
    _previous: RoomFrameProps,
    _state: unknown,
    seen: number | null,
  ): void {
    if (seen !== null) this.props.room.hold(seen);
  }

  override componentWillUnmount(): void {
    this.props.room.rest();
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
  const [room] = useState(() => new HeldRoom(box));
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
      <RoomFrame room={room} change={placesChange(places)} />
    </tbody>
  );
}
