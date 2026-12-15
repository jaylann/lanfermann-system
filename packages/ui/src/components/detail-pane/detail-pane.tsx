"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Card } from "@/components/card/card";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { WidthChangeContext, WidthChanges } from "@/internal/width-change";
import { cn } from "@/lib/cn";

const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * The layout's two columns at rest, written as its `grid-cols-[…]` classes below write them: the
 * content, and the pane with its gutter or nothing. Change them together.
 */
const COLUMNS = {
  open: "minmax(0,1fr) calc(var(--detail-pane-width) + var(--detail-pane-gap))",
  shut: "minmax(0,1fr) 0rem",
};

/** Whether the pane is open, and whether its column has come to rest. */
const PaneContext = createContext<{ open: boolean; resting: boolean }>({
  open: false,
  resting: true,
});

export type DetailPaneLayoutProps = ComponentProps<"div"> & {
  /** Something is chosen: the pane opens beside the content. */
  open: boolean;
};

/**
 * Content with a pane beside it that opens when something in it is chosen: the details of a
 * file, a row, a record. Closed, the content has the whole width; opening, the pane's column
 * widens on `settle` and pushes the content narrower while the pane slides in with its opening
 * edge and fades in; closing, it narrows on `leave` while the pane fades. Nothing is ever
 * covered. Under reduced motion the column changes at once and only the fade remains.
 *
 * Before the column moves, the layout tells the content on which spring and for how long, and
 * lets it look at how it will stand. A `FileGrid` in it that ends up with fewer or more columns
 * moves its tiles to their new rows in one movement with the pane's edge, instead of leaping a
 * row each time a column drops on the way.
 *
 * Put the content first and a `DetailPane` second. The pane is 20rem wide with a 1.5rem gutter
 * in front; `--detail-pane-width` and `--detail-pane-gap` change them. Only for a wide window: on
 * a narrow one the details belong in a `Drawer`.
 */
export function DetailPaneLayout({
  open,
  className,
  children,
  ref,
  ...props
}: DetailPaneLayoutProps) {
  const box = useRef<HTMLDivElement>(null);
  // The caller's ref is filled beside the layout's own, which stays one object on the element.
  useImperativeHandle(ref, () => box.current!, []);
  // The column clips what is in it only while it moves: at rest the pane's card keeps its
  // shadow on every side.
  const [resting, setResting] = useState(true);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    // Under reduced motion the column does not move, so it is at rest at once.
    setResting(window.matchMedia(REDUCED).matches);
  }

  // Tells the content, before its column starts to move, on which spring and for how long, and
  // lets it look at the page as it will stand, so a grid in it can move its tiles to their new
  // rows in one movement.
  const [changes] = useState(() => new WidthChanges());
  const shown = useRef(open);
  useLayoutEffect(() => {
    if (shown.current === open) return;
    shown.current = open;
    const layout = box.current;
    // A test's DOM without Web Animations: the column cannot be read, the content reflows.
    if (!layout || typeof layout.getAnimations !== "function") return;
    if (typeof layout.animate !== "function" || typeof CSSTransition === "undefined") return;
    // Read now, the column's transition starts from where it stands: at rest, or part way if it
    // was still moving. Under reduced motion there is none: the content reflows at once.
    const moving = layout
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === "grid-template-columns",
      );
    const duration = Number(moving?.effect?.getComputedTiming().duration);
    if (!moving || !(duration > 0)) return;
    changes.announce({
      spring: open ? "settle" : "leave",
      duration,
      ended: moving.finished,
      // The page as it will stand: the columns held at their end by an animation of their own,
      // which wins over the transition, and let go within the task. The transition itself is
      // not touched: one whose time a script has set no longer turns back when the pane does.
      atEnd: (read) => {
        const hold = layout.animate([{ gridTemplateColumns: open ? COLUMNS.open : COLUMNS.shut }], {
          duration: 0,
          fill: "forwards",
        });
        try {
          return read();
        } finally {
          hold.cancel();
        }
      },
    });
  }, [open, changes]);

  return (
    <PaneContext value={{ open, resting }}>
      <WidthChangeContext value={changes}>
        <div
          ref={box}
          data-slot="detail-pane-layout"
          data-open={open ? "" : undefined}
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget) setResting(true);
          }}
          className={cn(
            "grid items-start [--detail-pane-gap:1.5rem] [--detail-pane-width:20rem]",
            // The second column goes from nothing to the pane and its gutter. A layout property,
            // animated as a side column's width is (motion.md): the content beside it has to be
            // pushed.
            "grid-cols-[minmax(0,1fr)_0rem] transition-[grid-template-columns] spring-leave",
            "data-open:grid-cols-[minmax(0,1fr)_calc(var(--detail-pane-width)+var(--detail-pane-gap))] data-open:spring-settle",
            "motion-reduce:transition-none",
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </WidthChangeContext>
    </PaneContext>
  );
}

export type DetailPaneProps = ComponentProps<"aside">;

/**
 * The pane of a `DetailPaneLayout`. While it closes it keeps showing what it showed last, so it
 * fades with its content rather than empty. Out of reach of the keyboard while it is closed.
 * `className` places it in the column (a sticky offset under an app's bar); what it holds is
 * laid out at the pane's full width, so it never reflows while the column moves.
 */
export function DetailPane({ className, children, ...props }: DetailPaneProps) {
  const { open, resting } = use(PaneContext);
  // What it showed last, kept while it leaves. State that follows a prop, compared while
  // rendering.
  const [kept, setKept] = useState<ReactNode>(children);
  if (open && children !== kept) setKept(children);
  return (
    <aside
      data-slot="detail-pane"
      data-open={open ? "" : undefined}
      inert={!open}
      className={cn("min-w-0", !(open && resting) && "overflow-x-clip", className)}
      {...props}
    >
      <div
        data-slot="detail-pane-content"
        className={cn(
          "flex max-h-full min-h-0 w-[calc(var(--detail-pane-width)+var(--detail-pane-gap))] flex-col pl-(--detail-pane-gap)",
          "transition-opacity",
          open ? "opacity-100 spring-settle" : "opacity-0 spring-leave",
        )}
      >
        {/* Laid out at the pane's full width: what it holds never follows the column. */}
        <WidthChangeContext value={null}>{open ? children : kept}</WidthChangeContext>
      </div>
    </aside>
  );
}

export type StickyDetailPaneProps = Omit<DetailPaneProps, "aria-label"> & {
  /** The pane's name as a landmark: "Details", or what it is about ("Rechnung RE-2026-118"). */
  label: string;
  /**
   * What the pane is about, where its content can be longer than the window: when it changes,
   * the pane starts at its top again instead of where the last one was left.
   */
  scrollKey?: string | number;
};

/**
 * The pane of a `DetailPaneLayout` beside a list that is longer than the window: its content
 * stands on one `Card`, which stays in view under the app's bar while the page scrolls. It is
 * never taller than the window; content that is scrolls inside the card and fades at the edge
 * where more waits, and its scrolling does not carry on into the page.
 *
 * Under an `AppShellBar` it finds the bar's height by itself (`--app-shell-top`). The room
 * between the bar and the card is `--detail-pane-top` (1.5rem, the page's own gutter, so a pane
 * that starts at the top of the page does not move before it sticks). A pane that always shows
 * something keeps its layout `open` and swaps its content instead of closing.
 */
export function StickyDetailPane({
  label,
  scrollKey,
  className,
  children,
  ...props
}: StickyDetailPaneProps) {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [scrollKey]);
  return (
    <DetailPane
      aria-label={label}
      data-sticky=""
      className={cn(
        "[--detail-pane-stuck:calc(var(--app-shell-top,0px)+var(--detail-pane-top,1.5rem))]",
        "sticky top-(--detail-pane-stuck) flex max-h-[calc(100svh-var(--detail-pane-stuck)-1.5rem)] flex-col",
        className,
      )}
      {...props}
    >
      <Card
        // The scrolling box's focus ring stands on the card: the box's own would fade with it.
        className={cn(
          "min-h-0",
          "has-[>[data-slot=detail-pane-scroll]:focus-visible]:outline-2",
          "has-[>[data-slot=detail-pane-scroll]:focus-visible]:outline-offset-2",
          "has-[>[data-slot=detail-pane-scroll]:focus-visible]:outline-accent",
        )}
      >
        {/* Reachable by the keyboard while it scrolls: what it holds may have nothing that takes
            the focus, and the arrow keys have to scroll it all the same. A pane whose content
            fits is no stop. Its name is the pane's: it gets no second one. */}
        <ScrollFade
          ref={scroller}
          data-slot="detail-pane-scroll"
          focusable
          className="min-h-0 scroll-py-10 [scrollbar-width:thin] overscroll-contain rounded-[inherit] focus-visible:outline-hidden"
        >
          {children}
        </ScrollFade>
      </Card>
    </DetailPane>
  );
}
