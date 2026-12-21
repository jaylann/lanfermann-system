"use client";

import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { type ComponentProps, type ReactNode, useRef, useState } from "react";

import { Button, type ButtonProps } from "@/components/button/button";
import { dockStackRow, useDockStack } from "@/components/dock-stack/dock-stack";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { useToasterLift } from "@/components/toast/toaster-lift";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip/tooltip";
import { dockPlace, dockPlaces, type DockPosition, dockRoom } from "@/internal/dock";
import { useDockColumn, useDockPosition } from "@/internal/dock-column";
import { CloseGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";

export type ActionBarProps = Omit<ComponentProps<"div">, "children"> & {
  /** There is a selection: the bar shows. */
  open: boolean;
  /** How many are selected. */
  count: number;
  /** The word after the count: "ausgewählt". */
  countLabel?: (count: number) => ReactNode;
  /** Called by the cross and by Escape. Take the selection back here. */
  onClear: () => void;
  /** The name of the cross. */
  clearLabel?: string;
  /** The name of the bar for assistive tech. */
  "aria-label"?: string;
  /**
   * Where it stands. `fixed` (the default; `column` inside a `DatabaseView`): at the foot of the
   * window, in its middle. `column`: at the foot of the window, in the middle of the box it
   * stands in and no wider (beside a sidebar, and clear of a `DetailPane` in that box), while
   * that box is in the window; what the box holds never moves it, and it keeps a place of its own
   * at the box's end, so scrolled to the end it stands under the list and not on its last row.
   * `sticky`: at the foot of the box it is the last child of, and of the window while that box
   * is taller; it rides up with the box's end when the box gets shorter. `absolute`: at the foot
   * of its nearest positioned box. In a `DockStack` the stack stands there instead, and this is
   * not read.
   */
  position?: DockPosition;
  /**
   * What it is cut from. `ink` (the default): a dark sheet, the way a toast speaks. `paper`: a
   * light one. Take the one that stands apart from the page it floats over: the dark sheet
   * over a light page, the light sheet over a dark one.
   */
  ground?: "ink" | "paper";
  /** The actions: `ActionBarButton`s. */
  children: ReactNode;
};

/**
 * What can be done with the rows that are selected in a list: it rises at the foot of the
 * window with the first row that is ticked, counts them, and leaves with the last. It is the
 * system speaking about the selection, so by default it speaks on Ink, as a toast does; over a
 * dark section of a light page it can be the light one instead (`ground="paper"`). In dark mode
 * both grounds are a sheet of the page, set off by its edge and shadow. It is cut like a key that
 * floats: a key's glossy face, light edge and lip, over a long, wide shadow (`depth-dock`).
 *
 * Put the actions inside as `ActionBarButton`s, worded like buttons ("Als PDF herunterladen").
 * Two or three; what is rare belongs in a `Menu` behind the last one. The bar is one stop for
 * the Tab key, and the arrow keys move between its actions. Escape, pressed inside it, takes
 * the selection back, and so does the cross.
 *
 * It does not take the focus when it appears: whoever is ticking rows keeps doing that. A toast
 * that shows meanwhile stands above the bar, not on it.
 */
export function ActionBar({
  open,
  count,
  countLabel,
  onClear,
  clearLabel,
  "aria-label": label,
  position: positionProp,
  ground = "ink",
  className,
  children,
  ref,
  onFocus,
  onKeyDown,
  ...props
}: ActionBarProps) {
  const { messages } = useLocale();
  // A toast must not cover the bar: while it is open at the window's foot, the stack of the
  // `Toaster` stands above it. In a `DockStack` the stack measures it with the parts above it.
  const stacked = useDockStack();
  const position = useDockPosition(positionProp);
  const bar = useRef<HTMLDivElement>(null);
  useToasterLift(bar, open && !stacked);
  // In its column's place: kept across the column at the window's foot, its room at the end.
  const place = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const inColumn = !stacked && position === "column";
  const away = useDockColumn(place, room, inColumn);

  // While it leaves it still says how many there were, not "0". And each time it arrives it
  // brings a count of its own (`key`): a number that is not seen yet has nothing to roll from.
  const [last, setLast] = useState(count);
  const [was, setWas] = useState(open);
  const [arrivals, setArrivals] = useState(0);
  if (open && count !== last) setLast(count);
  if (open !== was) {
    setWas(open);
    if (open) setArrivals(arrivals + 1);
  }

  // Where the keyboard was before it came into the bar: it goes back there when the selection
  // is taken back from inside the bar, which would otherwise leave the focus on nothing.
  const cameFrom = useRef<HTMLElement | null>(null);
  const clear = (bar: HTMLElement | null) => {
    if (bar?.contains(document.activeElement) && cameFrom.current?.isConnected) {
      cameFrom.current.focus();
    }
    onClear();
  };
  const docked = (
    <div
      ref={place}
      data-slot="action-bar-place"
      data-dock-away={inColumn && away ? "" : undefined}
      // Across the foot, but only the bar itself takes the pointer: the page beside it stays
      // in reach. Above the home indicator on a phone, and 8px off the edges like the site bar.
      // In a stack, the stack is that place and this is one row of it.
      className={stacked ? dockStackRow : cn(dockPlace, dockPlaces[position])}
    >
      <ToolbarPrimitive.Root
        ref={mergeRefs(bar, ref)}
        data-slot="action-bar"
        data-dock-face=""
        data-theme={ground}
        data-open={open ? "" : undefined}
        aria-label={label ?? messages.actionBar.label}
        // Unseen, it is out of reach of the keyboard and of assistive tech as well.
        inert={!open}
        // The caller's own handlers run beside the bar's, never in their place.
        onFocus={(event) => {
          onFocus?.(event);
          const from = event.relatedTarget;
          if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
            cameFrom.current = from;
          }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key === "Escape") clear(event.currentTarget);
        }}
        className={cn(
          "pointer-events-auto dock-motion flex max-w-full items-center gap-1 rounded-xl bg-raised depth-dock py-1.5 pr-1.5 pl-3.5 text-control text-fg",
          // On a touch screen the cross's target lies under the last action's face, 8px away
          // (touch.css). The count and the line before the actions are beyond its reach.
          "touch-row",
          className,
        )}
        {...props}
      >
        <p
          data-slot="action-bar-count"
          // Said when it changes, politely: the count is the news here.
          aria-live="polite"
          aria-atomic="true"
          className="flex shrink-0 items-center gap-1.5 pr-2 font-medium whitespace-nowrap"
        >
          <RollingNumber key={arrivals} value={open ? count : last} />
          <span className="text-fg-body">
            {countLabel ? countLabel(open ? count : last) : messages.actionBar.count}
          </span>
        </p>
        <ToolbarPrimitive.Separator
          data-slot="action-bar-separator"
          className="mx-1 h-5 w-px shrink-0 bg-hairline forced-colors:bg-[CanvasText]"
        />
        {/* Where the bar is too narrow for its actions they scroll inside it, and the edge that
            has more fades instead of cutting a word in two. The box clips, so it is 4px larger
            than its buttons on every side: the focus outline of a button is whole. On a touch
            screen the keys stand 2px apart and their targets lie under their faces, or the
            right third of one key would press the next (touch.css). */}
        <ScrollFade
          axis="x"
          data-slot="action-bar-actions"
          className="touch-row -m-1 flex min-w-0 [scrollbar-width:none] items-center gap-0.5 p-1"
        >
          {children}
        </ScrollFade>
        <ToolbarPrimitive.Button
          data-slot="action-bar-clear"
          render={
            <Button
              iconOnly
              size="sm"
              variant="quiet"
              aria-label={clearLabel ?? messages.actionBar.clear}
              className="ml-1 shrink-0 text-fg-muted"
            />
          }
          onClick={(event) => clear(event.currentTarget.closest('[data-slot="action-bar"]'))}
        >
          <CloseGlyph />
        </ToolbarPrimitive.Button>
      </ToolbarPrimitive.Root>
    </div>
  );
  if (!inColumn) return docked;
  return (
    <>
      {docked}
      <div ref={room} aria-hidden data-slot="action-bar-room" className={dockRoom} />
    </>
  );
}

/** `Omit` that keeps a union a union: a button is named either by its words or by `aria-label`. */
type Without<Props, Key extends PropertyKey> = Props extends unknown ? Omit<Props, Key> : never;

/** An action given as its symbol and words, which the button lays out itself. */
type Labelled = {
  /** The action's symbol: 14px before the words, 16px alone where the bar is narrow. */
  icon: IconSvgElement;
  /** The action's words ("Als PDF herunterladen"); its name and tooltip where the bar is narrow. */
  label: string;
  children?: never;
  iconOnly?: never;
  "aria-label"?: never;
};

export type ActionBarButtonProps =
  | Without<ButtonProps, "variant" | "size">
  | (Without<ButtonProps, "variant" | "size" | "children" | "iconOnly" | "aria-label"> & Labelled);

/** Below this width the bar is narrow: Tailwind's `sm`, where a phone ends. */
const NARROW = "(max-width: 39.98rem)";

/**
 * One action on the selection: a quiet button on the bar. Give it `icon` and `label` and it
 * lays itself out: the 14px symbol before the words, and where the bar is narrow (a phone) the
 * symbol alone, named by the words for assistive tech and in a tooltip. Or compose it yourself:
 * the words, with a 14px symbol before them if it helps, or `iconOnly` with `aria-label`.
 * The one that cannot be undone goes last, and is confirmed in an `AlertDialog`.
 */
export function ActionBarButton(props: ActionBarButtonProps) {
  if ("label" in props && props.label !== undefined) return <LabelledButton {...props} />;
  const { className, disabled, ...rest } = props;
  return (
    <ToolbarPrimitive.Button
      data-slot="action-bar-button"
      // The toolbar keeps a disabled action in reach of the arrow keys and says that it is one.
      disabled={disabled}
      render={<Button size="sm" variant="quiet" {...rest} className={cn("shrink-0", className)} />}
    />
  );
}

/**
 * The laid-out form. Before the window is known (on the server, while hydrating) it has the
 * words: most windows are wide, and a phone swaps to the symbol as soon as it hydrates.
 */
function LabelledButton({
  icon,
  label,
  ...props
}: Without<ButtonProps, "variant" | "size" | "children" | "iconOnly" | "aria-label"> & Labelled) {
  const narrow = useMediaQuery(NARROW);
  if (!narrow) {
    return (
      <ActionBarButton {...props}>
        <Icon icon={icon} size={14} />
        {label}
      </ActionBarButton>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger render={<ActionBarButton {...props} iconOnly aria-label={label} />}>
        <Icon icon={icon} size={16} />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
