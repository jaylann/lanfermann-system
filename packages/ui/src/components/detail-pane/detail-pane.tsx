"use client";

import {
  type ComponentProps,
  createContext,
  type ReactNode,
  type Ref,
  use,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Card } from "@/components/card/card";
import { Drawer, DrawerBody, DrawerContent, DrawerTitle } from "@/components/drawer/drawer";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { useOwnScroller } from "@/internal/own-scroller";
import { WidthChangeContext, WidthChanges } from "@/internal/width-change";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";

import { type DetailPaneResize, PaneGrip, type PaneGripProps, usePaneResize } from "./pane-resize";

const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * A window too narrow for a pane beside the content: under 48rem, where a `Sidebar` gives way
 * as well. There a layout that can be closed (`onOpenChange`) draws its pane as a `Drawer`.
 */
const NARROW = "(max-width: 47.98rem)";

/**
 * The layout's two columns at rest, written as its `grid-cols-[…]` classes below write them: the
 * content, and the pane with its gutter or nothing. Change them together.
 */
const COLUMNS = {
  open: "minmax(0,1fr) calc(var(--detail-pane-width) + var(--detail-pane-gap))",
  shut: "minmax(0,1fr) 0rem",
};

type PaneState = {
  /** Something is chosen: the pane shows it. */
  open: boolean;
  /** The pane's column has come to rest. */
  resting: boolean;
  /** The window is narrow and the layout can be closed: the pane is a `Drawer`. */
  drawer: boolean;
  /** Asks the page to close the pane (the drawer was dismissed). */
  onOpenChange: ((open: boolean) => void) | undefined;
  /** The grip of a pane the reader resizes, if it has one. */
  grip?: PaneGripProps;
};

const PaneContext = createContext<PaneState>({
  open: false,
  resting: true,
  drawer: false,
  onOpenChange: undefined,
});

export type DetailPaneLayoutProps = ComponentProps<"div"> & {
  /** Something is chosen: the pane opens beside the content. */
  open: boolean;
  /**
   * The pane asks to be closed: call it with what `open` should become, and take the choice
   * back. Given, the layout draws its pane as a `Drawer` from the bottom in a window narrower
   * than 48rem, since there is no room beside the content there: the sheet is closed with its
   * key, Escape, a press beside it or a swipe down, and each of them calls this with `false`.
   * Without it the pane stands beside the content at every width, as a pane that always shows
   * something has to (a sheet nobody could close would lock the page).
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * The reader may set the pane's width: a grip stands in the gutter in front of the pane,
   * dragged, moved by the arrow keys (a rem, four with Shift), Home and End, and reset to the
   * pane's own width with Enter or a double press. The bounds and the room the content keeps
   * are in rem; the width is the app's to keep (`onWidthChange`), or the layout's own. Not
   * where the pane is a sheet.
   */
  resize?: DetailPaneResize;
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
 * in front; `--detail-pane-width` and `--detail-pane-gap` change them.
 *
 * A window narrower than 48rem has no room for both. With `onOpenChange` the layout then keeps
 * the content at its whole width and draws the pane as a `Drawer` from the bottom, named as
 * the pane is for assistive tech (the name is not drawn: the sheet opens on the content's own
 * title), which the page closes when it is dismissed. A server cannot know the window, so
 * a pane that is open on load is drawn beside the content first and becomes the sheet once the
 * page has hydrated.
 *
 * With `resize` the reader sets the pane's width, which the layout writes as
 * `--detail-pane-width`. While the width follows the grip, and for the moment a key, a reset or
 * a narrower window changes it, the layout carries `data-resizing` and its column does not
 * glide: content that follows its own width can read that and stand still as well.
 */
export function DetailPaneLayout({
  open: shows,
  onOpenChange,
  resize,
  className,
  style,
  children,
  ref,
  ...props
}: DetailPaneLayoutProps) {
  const box = useRef<HTMLDivElement>(null);
  const { messages } = useLocale();
  const resized = usePaneResize(resize, box, messages.detailPane.resize);
  // The caller's ref is filled beside the layout's own, which stays one object on the element.
  useImperativeHandle(ref, () => box.current!, []);
  const drawer = useMediaQuery(NARROW) && onOpenChange !== undefined;
  // The column opens only for a pane that stands in it: a sheet leaves the content its width.
  const open = shows && !drawer;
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
    <PaneContext value={{ open: shows, resting, drawer, onOpenChange, grip: resized.grip }}>
      <WidthChangeContext value={changes}>
        <div
          ref={box}
          data-slot="detail-pane-layout"
          data-open={open ? "" : undefined}
          data-drawer={drawer ? "" : undefined}
          data-resizing={resized.resizing ? "" : undefined}
          style={{ ...resized.style, ...style }}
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
            // A width the reader sets is drawn at once: the pane follows the hand (motion.md).
            "data-resizing:transition-none",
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

/**
 * What a pane shows: its content, or, while it closes, what it showed last, so it leaves with
 * its content rather than empty. State that follows a prop, compared while rendering.
 */
function useShown(children: ReactNode): ReactNode {
  const { open } = use(PaneContext);
  const [kept, setKept] = useState<ReactNode>(children);
  if (open && children !== kept) setKept(children);
  return open ? children : kept;
}

type PaneDrawerProps = {
  /** The sheet's name for assistive tech, never drawn; „Details“ where the pane has none. */
  label: string | undefined;
  /**
   * What it holds brings its own spacing at the sides (a `CardContent`): the sheet's body adds
   * none, so it stands 1.5rem from the sheet's edge as it does from a card's.
   */
  bleed?: boolean;
  /** The box that scrolls when the content is taller than the sheet. */
  bodyRef?: Ref<HTMLDivElement>;
  children: ReactNode;
};

/**
 * The pane on a narrow window: a `Drawer` from the bottom, open while the layout is, which asks
 * the page to close it when it is dismissed.
 *
 * The sheet opens straight on what the pane holds (a record's own title): the pane's name is
 * the sheet's name for assistive tech only, a title that is not drawn (Justin, 2026-12-15), so
 * no second heading stands over the content's.
 */
function PaneDrawer({ label, bleed = false, bodyRef, children }: PaneDrawerProps) {
  const { open, onOpenChange } = use(PaneContext);
  const { messages } = useLocale();
  return (
    <Drawer side="bottom" open={open} onOpenChange={(next) => onOpenChange?.(next)}>
      <DrawerContent data-detail-pane="">
        {/* Out of the flow: it takes no room and no gap before the body. */}
        <DrawerTitle className="sr-only">{label ?? messages.detailPane.label}</DrawerTitle>
        <DrawerBody
          ref={bodyRef}
          // Without a title's line the content would start beside the close key in the corner
          // (12px from the top, a small control high) and a long first line would run under
          // it: 12px more (8px here in place of the body's own -4px) puts its top under the
          // key. Content with spacing of its own (`bleed`, a `CardContent`'s 20px) is clear of
          // it already.
          className={bleed ? "px-0" : "mt-2"}
        >
          {children}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

export type DetailPaneProps = ComponentProps<"aside">;

/**
 * The pane of a `DetailPaneLayout`. While it closes it keeps showing what it showed last, so it
 * fades with its content rather than empty. Out of reach of the keyboard while it is closed.
 * `className` places it in the column (a sticky offset under an app's bar); what it holds is
 * laid out at the pane's full width, so it never reflows while the column moves.
 *
 * Where the layout draws it as a `Drawer` (a narrow window, see `DetailPaneLayout`), what it
 * holds stands on the sheet, the pane's `aria-label` is the sheet's name for assistive tech (it
 * is not drawn), and `className` and the other props of the `aside` are not used.
 */
export function DetailPane({ className, children, ...props }: DetailPaneProps) {
  const { open, resting, drawer, grip } = use(PaneContext);
  const shown = useShown(children);
  if (drawer) return <PaneDrawer label={props["aria-label"]}>{shown}</PaneDrawer>;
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
          grip && "relative",
          open ? "opacity-100 spring-settle" : "opacity-0 spring-leave",
        )}
      >
        {grip && <PaneGrip {...grip} />}
        {/* Laid out at the pane's full width: what it holds never follows the column. */}
        <WidthChangeContext value={null}>{shown}</WidthChangeContext>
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
  /**
   * Gives what the pane holds the card's inner spacing, as a `CardContent` has it (1.5rem at
   * the sides, 1.25rem above and below): for content that brings none, such as a
   * `DatabaseViewDetails`. Leave it off where the content is a `CardContent` (or several parts
   * of a card) itself.
   */
  padded?: boolean;
};

/**
 * The pane of a `DetailPaneLayout` beside a list that is longer than the window: its content
 * stands on one `Card`, which stays in view under the app's bar while the page scrolls. It is
 * never taller than the window; content that is scrolls inside the card and fades at the edge
 * where more waits. It is a part of the page: over a pane that fits, and from the end of a longer
 * one on, the wheel and a swipe move the page.
 *
 * Under an `AppShellBar` it finds the bar's height by itself (`--app-shell-top`). The room between the
 * bar and the card is `--detail-pane-top` (1.5rem, the page's own gutter, so a pane that starts at
 * the top of the page does not move before it sticks). In a box of the page's that scrolls by
 * itself it keeps to that box: on the same line under the box's top, and no taller than the box.
 * Rendered on the server it stands as on the page until the script runs; a page that sets
 * `--app-shell-top: 0px` on the box itself has it clear of the bar's height from the start. A pane
 * that always shows something keeps its layout `open` and swaps its content instead of closing.
 *
 * Where the layout draws it as a `Drawer` (a narrow window, see `DetailPaneLayout`), the sheet
 * takes the card's place: `label` is its name for assistive tech (not drawn: the sheet opens on
 * the content's own title), the content keeps its spacing from the sheet's edge, and it scrolls
 * inside the sheet.
 */
export function StickyDetailPane(props: StickyDetailPaneProps) {
  const { drawer } = use(PaneContext);
  return drawer ? <StickySheet {...props} /> : <StickyCard {...props} />;
}

/** The box a pane's content scrolls in, back at its top whenever `scrollKey` changes. */
function useScrollerFrom(scrollKey: string | number | undefined) {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [scrollKey]);
  return scroller;
}

/**
 * A sticky pane as the sheet of a narrow window. The sheet's body has the card's spacing at its
 * sides; content that brings its own (not `padded`) reaches to the sheet's edge instead.
 */
function StickySheet({ label, scrollKey, padded = false, children }: StickyDetailPaneProps) {
  const scroller = useScrollerFrom(scrollKey);
  const shown = useShown(children);
  return (
    <PaneDrawer label={label} bleed={!padded} bodyRef={scroller}>
      {shown}
    </PaneDrawer>
  );
}

/** A sticky pane beside the content: its card under the app's bar. */
function StickyCard({
  label,
  scrollKey,
  padded = false,
  className,
  children,
  ref,
  ...props
}: StickyDetailPaneProps) {
  const scroller = useScrollerFrom(scrollKey);
  const column = useRef<HTMLElement>(null);
  useOwnScroller(column);
  return (
    <DetailPane
      ref={mergeRefs(column, ref)}
      aria-label={label}
      data-sticky=""
      className={cn(
        "[--detail-pane-stuck:calc(var(--app-shell-top,0px)+var(--detail-pane-top,1.5rem))]",
        "data-own-scroller:[--app-shell-top:0px]",
        "sticky top-[calc(var(--detail-pane-stuck)-var(--own-scroller-inset,0px))] flex max-h-[calc(min(100svh,var(--own-scroller-height,100svh))-var(--detail-pane-stuck)-1.5rem)] flex-col",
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
          data-scroll-ring={undefined}
          className="min-h-0 scroll-py-10 [scrollbar-width:thin] rounded-[inherit] focus-visible:outline-hidden"
        >
          {padded ? (
            <div data-slot="detail-pane-body" className="px-6 py-5">
              {children}
            </div>
          ) : (
            children
          )}
        </ScrollFade>
      </Card>
    </DetailPane>
  );
}
