"use client";

import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible";
import type { Menu as MenuPrimitive } from "@base-ui/react/menu";
import type { useRender } from "@base-ui/react/use-render";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import {
  type ComponentProps,
  createContext,
  isValidElement,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button, type ButtonProps } from "@/components/button/button";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "@/components/drawer/drawer";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { Logomark } from "@/components/logo/logomark";
import { Wordmark } from "@/components/logo/wordmark";
import { Menu, MenuContent, MenuTrigger } from "@/components/menu/menu";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { Shortcut } from "@/components/shortcut/shortcut";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/tooltip/tooltip";
import { disclosureChevron, disclosurePanel } from "@/internal/disclosure";
import { ChevronRightGlyph } from "@/internal/glyphs";
import { onceStill, placeProps, usePresence } from "@/internal/presence";
import { renderAs } from "@/internal/render-as";
import { useTravellingMark } from "@/internal/travelling-mark";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { SidebarDrawerContext, SidebarStateContext, useWideWindow } from "./sidebar-context";

/** What the parts need to know of the sidebar they stand in. */
type SidebarLayout = {
  /** Collapsed to the rail: only the symbols show. */
  rail: boolean;
  /** The sidebar's name, which names its navigation. */
  label: string;
  /** Called when an entry is pressed, inside the drawer: the drawer closes. */
  onNavigate?: () => void;
};

const SidebarLayoutContext = createContext<SidebarLayout>({ rail: false, label: "" });

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/**
 * The lengths every part is cut from.
 *
 *   --sidebar-width    the open sidebar
 *   --sidebar-rail     the collapsed one: a row's height, and the gutter to both sides
 *   --sidebar-pad      what a row keeps to the left of its symbol, so that a 16px symbol stands
 *                      in the middle of a row that is as wide as it is tall
 *   --sidebar-row      the width a row's content is laid out at, whatever the row's own width
 *   --sidebar-current  the tint of the current entry, taken away once the travelling tint has
 *                      taken over (and given back inside a group that is folding)
 */
const lengths = [
  "[--sidebar-width:15rem]",
  "[--sidebar-rail:calc(var(--control-md)+1rem)]",
  "[--sidebar-pad:calc((var(--control-md)-1rem)/2)]",
  "[--sidebar-row:calc(var(--sidebar-width)-1rem-1px)]",
  "[--sidebar-current:var(--lf-tint)]",
].join(" ");

/** What the rail puts out of the keyboard's reach: the subpages, and the name a group folds under. */
const foldedOnRail = '[data-slot="sidebar-sub"], [data-slot="sidebar-group-title"]';

export type SidebarProps = Omit<ComponentProps<"div">, "aria-label"> & {
  /** The name of the navigation for assistive tech ("Hauptnavigation"). */
  "aria-label": string;
  /**
   * What is left of it when it is collapsed. `rail` (the default): the symbols stay, each named
   * by a tooltip. `hidden`: nothing, and the page has the whole window.
   */
  collapse?: "rail" | "hidden";
  /**
   * A sidebar that is shown, not used as the app's own: a specimen on a design page, a preview
   * in the settings, a figure in the docs. It ignores the `AppShell` around it (it neither
   * collapses with the real sidebar nor waits in a drawer on a phone), does not stick to the
   * window and is as tall as its content, or as its place makes it. `collapsed` shows its rail.
   */
  inline?: boolean;
  /** With `inline`: show it collapsed, as `collapse` says. An inline sidebar holds no state. */
  collapsed?: boolean;
  /** The way out of the phone's drawer, as assistive tech hears it. */
  closeLabel?: string;
};

/**
 * The navigation of an app, beside its pages: the places one works in, in groups, each with a
 * symbol. It is read and it leads somewhere, so it is flat: no shadow, a hairline to the page.
 * The page one is on stands on the tint, and the tint travels there when the page changes; on a
 * subpage it goes down to the subpage. By default it stands on the page's ground; `bg-well` as
 * its class makes it a plate of its own beside the page.
 *
 * Put a `SidebarHeader`, a `SidebarContent` with the entries and a `SidebarFooter` inside, and
 * the sidebar inside an `AppShell`. The shell keeps whether it is open; a `SidebarTrigger`
 * anywhere in the shell collapses it, and so does ⌘B. Collapsed, the symbols stay where they
 * are and what stands to their right leaves. On a narrow window the same sidebar comes in from
 * the left as a drawer that can be swiped back.
 *
 * Word an entry as the place, a noun of one or two words ("Angebote", "Einstellungen"). An
 * entry that does something instead of leading somewhere belongs in a menu or the page.
 */
export function Sidebar({
  "aria-label": label,
  collapse = "rail",
  inline = false,
  collapsed = false,
  closeLabel,
  className,
  children,
  ...props
}: SidebarProps) {
  const { messages } = useLocale();
  const shell = useContext(SidebarStateContext);
  const drawerSheet = useContext(SidebarDrawerContext);
  // Inline, the shell around it is not its own: it stands as a sidebar without one does.
  const state = inline ? null : shell;
  const box = useRef<HTMLDivElement>(null);
  const open = inline ? !collapsed : (state?.open ?? true);
  const rail = !open && collapse === "rail";
  const gone = !open && collapse === "hidden";

  // A sidebar that leaves entirely takes the keyboard focus with it: hand it to the trigger.
  // The rail takes it from what it folds away (a subpage) or switches off (a group's name).
  useEffect(() => {
    const sidebar = box.current;
    const focused = document.activeElement;
    if (!(gone || rail) || !sidebar?.contains(focused)) return;
    if (!gone && !focused?.closest(foldedOnRail)) return;
    sidebar
      .closest('[data-slot="app-shell"]')
      ?.querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')
      ?.focus();
  }, [gone, rail]);

  const layout = useMemo(() => ({ rail, label }), [rail, label]);
  const closeDrawer = state?.setDrawerOpen;
  const drawerLayout = useMemo(
    () => ({ rail: false, label, onNavigate: () => closeDrawer?.(false) }),
    [label, closeDrawer],
  );

  const standing = (
    // Once one entry of the rail has named itself, its neighbours do so without the wait.
    <TooltipProvider>
      <SidebarLayoutContext value={layout}>
        <div
          ref={box}
          id={state?.id}
          data-slot="sidebar"
          data-state={open ? "expanded" : "collapsed"}
          data-collapse={collapse}
          data-rail={rail ? "" : undefined}
          data-inline={inline ? "" : undefined}
          inert={gone}
          className={cn(
            lengths,
            "shrink-0 justify-end overflow-hidden border-r border-hairline bg-ground text-control",
            // The app's own sidebar stays in the window while the page scrolls; a specimen is
            // part of the page and scrolls with it.
            inline ? "relative" : "sticky top-0 z-10 h-dvh self-start",
            // Width is laid out on every frame, which the rule against it is about. Here the
            // page beside it has to be pushed, and it never happens on a phone.
            "w-(--sidebar-width) transition-[width,border-color] spring-settle",
            "data-rail:w-(--sidebar-rail)",
            "data-[collapse=hidden]:data-[state=collapsed]:w-0 data-[collapse=hidden]:data-[state=collapsed]:border-transparent",
            // Inside a shell it stands beside the page only on a wide window.
            state ? "hidden md:flex" : "flex",
            className,
          )}
          {...props}
        >
          <div
            data-slot="sidebar-inner"
            className={cn(
              "flex min-h-0 flex-col",
              // Leaving entirely, it keeps its width and goes out with the edge, like a drawer.
              collapse === "hidden" ? "w-[calc(var(--sidebar-width)-1px)] shrink-0" : "w-full",
            )}
          >
            {children}
          </div>
        </div>
      </SidebarLayoutContext>
      {state ? (
        <Drawer side="left" open={state.drawerOpen} onOpenChange={state.setDrawerOpen}>
          <DrawerContent
            ref={drawerSheet}
            hideClose
            className="w-[calc(18rem+var(--bleed))] rounded-r-xl py-0 pr-0 pl-(--bleed)"
          >
            <DrawerTitle className="sr-only">{label}</DrawerTitle>
            <SidebarLayoutContext value={drawerLayout}>
              <div
                data-slot="sidebar"
                data-drawer=""
                className={cn(
                  lengths,
                  "flex min-h-0 flex-1 flex-col text-control [--sidebar-row:calc(var(--sidebar-width)-1rem)] [--sidebar-width:18rem]",
                )}
              >
                {children}
              </div>
            </SidebarLayoutContext>
            {/* The scrim and a swipe close it too; this is the way out for assistive tech. It is
                not a stop for Tab: it cannot be seen, so the focus would be nowhere to the eye,
                and the keyboard has Escape. */}
            <DrawerClose tabIndex={-1} className="sr-only">
              {closeLabel ?? messages.sidebar.close}
            </DrawerClose>
          </DrawerContent>
        </Drawer>
      ) : null}
    </TooltipProvider>
  );
  // A trigger or entry inside a specimen must not reach the real shell either.
  return inline ? <SidebarStateContext value={null}>{standing}</SidebarStateContext> : standing;
}

/** What stands above the entries and stays there: the workspace, the product's mark. */
export function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-header"
      // As tall as the page's bar beside it, so the two stand on one line.
      className={cn("flex h-12 shrink-0 items-center px-2", className)}
      {...props}
    />
  );
}

export type SidebarBrandProps = Omit<useRender.ComponentProps<"a">, "children"> & {
  /** The brand as a word, shown while the sidebar is open and in the phone's drawer. */
  wordmark?: ReactNode;
  /** The brand as a symbol, shown on the rail, where the word does not fit. */
  mark?: ReactNode;
  /** The brand's name for assistive tech: the two drawings are one thing and are named once. */
  label?: string;
};

/**
 * The product's mark in a `SidebarHeader`, usually as the link home. It starts where the
 * entries' symbols start. On the rail the word gives its place to the symbol, which stands in
 * the symbols' column: the word leaves as the entries' names do and the symbol comes in its
 * stead, a plain crossfade, so the header is never a word cut off at the rail's edge.
 *
 * Without `wordmark` and `mark` it is Lanfermann's own. Give it an `href`, or `render` a
 * router's link.
 */
export function SidebarBrand({
  wordmark = <Wordmark variant="short" size={20} aria-hidden />,
  mark = <Logomark size={20} aria-hidden />,
  label = "Lanfermann",
  render,
  className,
  ...props
}: SidebarBrandProps) {
  return renderAs("a", render, {
    ...props,
    "data-slot": "sidebar-brand",
    "aria-label": label,
    className: cn(
      "relative flex h-(--control-md) w-(--sidebar-row) shrink-0 items-center rounded-md ps-(--sidebar-pad)",
      focusRing,
      className,
    ),
    children: (
      <>
        <span data-slot="sidebar-brand-wordmark" className={brandWordmark}>
          {wordmark}
        </span>
        <span data-slot="sidebar-brand-mark" className={brandMark}>
          {mark}
        </span>
      </>
    ),
  });
}

/** What stands below the entries and stays there: the person who is signed in. */
export function SidebarFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sidebar-footer"
      className={cn("flex shrink-0 flex-col gap-0.5 p-2", className)}
      {...props}
    />
  );
}

/** Whichever entry wears the tint (`useTravellingMark`'s `current`). */
const CURRENT_ENTRY =
  ':is([data-slot="sidebar-item"], [data-slot="sidebar-sub-item"], [data-slot="sidebar-menu"])[data-current]';
/** Any entry a level can hand the focus to. */
const ANY_ENTRY =
  ':is([data-slot="sidebar-item"], [data-slot="sidebar-sub-item"], [data-slot="sidebar-menu"])';

export type SidebarContentProps = ComponentProps<"nav"> & {
  /**
   * Which level of the navigation the entries are: 0 the app's places, 1 a list of its own that
   * takes their place (the settings, with a `SidebarBack` on top), and so on. When it changes,
   * the new entries are pushed in: a deeper level from the end, the way back from the start.
   * Give the entries of that level as `children` in the same render.
   */
  level?: number;
};

/**
 * The entries: `SidebarGroup`s, or `SidebarItem`s without a group. It is the navigation, named
 * by the sidebar's `aria-label`, and it scrolls inside itself when the entries do not fit,
 * fading at the end that has more.
 *
 * With `level` it shows one level of several at a time. A change of level pushes the new list
 * in on `settle` (it slides 24px by direction and fades in; under reduced motion it only
 * fades), starts at its top, and places the travelling tint anew on it. A page that loads on a
 * level shows it still. Where the focus stood on an entry that leaves, it goes to the new
 * level's current entry, or its first; to the name of its group where the group is folded.
 */
export function SidebarContent({ level = 0, className, children, ...props }: SidebarContentProps) {
  const { label } = useContext(SidebarLayoutContext);
  // The side the shown level came in from; none while it is the one the sidebar mounted on.
  // State that follows a prop, compared while rendering, so the level and its entrance change
  // in one render.
  const [was, setWas] = useState(level);
  const [from, setFrom] = useState<"start" | "end" | null>(null);
  if (level !== was) {
    setWas(level);
    setFrom(level > was ? "end" : "start");
  }
  const scroller = useRef<HTMLDivElement>(null);
  // Whether the focus stands in the navigation. An entry that is taken out of the page with
  // the focus on it says nothing: this still knows.
  const focusWithin = useRef(false);
  return (
    <nav
      data-slot="sidebar-content"
      aria-label={label}
      className={cn("flex min-h-0 flex-1 flex-col", className)}
      {...props}
      onFocus={(event) => {
        focusWithin.current = true;
        props.onFocus?.(event);
      }}
      onBlur={(event) => {
        focusWithin.current = event.currentTarget.contains(event.relatedTarget);
        props.onBlur?.(event);
      }}
    >
      <ScrollFade
        ref={scroller}
        axis="y"
        className="min-h-0 flex-1 [scrollbar-width:none] overscroll-contain px-2 py-2"
      >
        {/* A new level is a new list: it mounts, so its entrance runs and the tint is placed anew. */}
        <SidebarLevel key={level} from={from} scroller={scroller} focusWithin={focusWithin}>
          {children}
        </SidebarLevel>
      </ScrollFade>
    </nav>
  );
}

/** One level's list of entries, with the tint that travels on it. */
function SidebarLevel({
  from,
  scroller,
  focusWithin,
  children,
}: {
  from: "start" | "end" | null;
  scroller: RefObject<HTMLDivElement | null>;
  focusWithin: RefObject<boolean>;
  children: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const mark = useRef<HTMLLIElement>(null);
  useTravellingMark(list, mark, {
    // Whichever entry wears the tint says so with `data-current`: a page, a subpage, or the
    // page above a subpage that cannot wear it (`SidebarItem`). Of a page and its subpage the
    // page comes first.
    current: CURRENT_ENTRY,
    attribute: "data-current",
    still: "data-folding",
    folds: '[data-slot="sidebar-sub"]',
  });
  useLayoutEffect(() => {
    // The level the sidebar mounted on: nothing to do.
    if (from === null) return;
    scroller.current?.scrollTo({ top: 0 });
    if (!focusWithin.current) return;
    // The entry that had the focus has left with its level, and the focus fell to the page.
    const active = document.activeElement;
    if (active !== null && active !== document.body) return;
    const entry =
      list.current?.querySelector<HTMLElement>(CURRENT_ENTRY) ??
      list.current?.querySelector<HTMLElement>(ANY_ENTRY);
    // In a folded group the entry is hidden and takes no focus: the group's name stands for it.
    const folded = entry
      ?.closest('[data-slot="sidebar-group-panel"][hidden]')
      ?.closest('[data-slot="sidebar-group"]')
      ?.querySelector<HTMLElement>('[data-slot="sidebar-group-title"]');
    (folded ?? entry)?.focus({ preventScroll: true });
  }, [from, scroller, focusWithin]);
  return (
    <ul
      ref={list}
      data-slot="sidebar-list"
      data-from={from ?? undefined}
      className={cn(
        "relative isolate flex flex-col gap-4 data-placed:[--sidebar-current:transparent]",
        // Pushed in: only a level that took another's place, never the one a page loads on.
        from !== null && "transition-[translate,opacity] spring-settle starting:opacity-0",
        from === "end" &&
          "motion-safe:starting:translate-x-6 rtl:motion-safe:starting:-translate-x-6",
        from === "start" &&
          "motion-safe:starting:-translate-x-6 rtl:motion-safe:starting:translate-x-6",
      )}
    >
      {children}
      <li
        ref={mark}
        aria-hidden
        role="presentation"
        data-slot="sidebar-mark"
        className="travels -z-10 rounded-md bg-tint"
      />
    </ul>
  );
}

/** Text that leaves when the sidebar collapses to its rail, and comes back with it. */
const leaves = "transition-opacity spring-settle in-data-rail:opacity-0 in-data-rail:spring-leave";

/**
 * The brand's word, which leaves on the rail as the entries' names do (`SidebarBrand`, and a
 * `SidebarButton` with a `wordmark`).
 */
const brandWordmark = cn("flex", leaves);

/**
 * The brand's symbol, which comes in on the rail as the word leaves: a plain crossfade. It
 * stands in the symbols' column, as wide as a symbol with the mark centred in it, placed on the
 * row (which is positioned and centres it).
 */
const brandMark = cn(
  "pointer-events-none absolute left-(--sidebar-pad) flex w-4 justify-center",
  "opacity-0 transition-opacity spring-leave",
  "in-data-rail:opacity-100 in-data-rail:delay-75 in-data-rail:spring-settle",
);

const groupTitle = [
  "relative flex h-7 w-full shrink-0 items-center overflow-hidden rounded-md text-left text-sm text-fg-muted",
  // On the rail a short hairline stands where the name was: the groups stay apart. It comes
  // once the name has gone, or it would strike the name through for a moment, and it is the
  // first to go when the name comes back.
  "after:absolute after:top-1/2 after:left-(--sidebar-pad) after:h-px after:w-4 after:bg-hairline after:opacity-0 after:transition-opacity after:spring-leave",
  "in-data-rail:after:opacity-100 in-data-rail:after:delay-150 in-data-rail:after:spring-settle",
].join(" ");

const groupTitleStrip = cn(
  "flex w-(--sidebar-row) shrink-0 items-center gap-2 px-(--sidebar-pad) whitespace-nowrap",
  leaves,
);

const groupList = "flex flex-col gap-0.5";

/**
 * The chevron of a group that folds. While the group is open it is quiet until its name is
 * pointed at, then it comes in on `settle` and goes on `leave`, as the names do on the rail.
 * Keyboard focus on the name brings it out as well. A finger has no pointer to bring it out, so
 * on touch it always stands. Over the name only, not the whole group: chosen by Justin
 * (DESIGN.md, "Folding groups").
 *
 * While the group is folded it stands: nothing else says that there is something under the name
 * (#556). Told from the name by its own group (`group/title`): any `group` an app has around its
 * sidebar is without the attribute as well, and would have every chevron stand.
 */
const groupChevron = [
  "ml-auto flex opacity-0 transition-opacity spring-leave",
  "group-hover:opacity-100 group-hover:spring-settle",
  "group-focus-visible:opacity-100 group-focus-visible:spring-settle",
  "group-not-data-panel-open/title:opacity-100 group-not-data-panel-open/title:spring-settle",
  "in-data-[pointer=coarse]:opacity-100 pointer-coarse:opacity-100",
].join(" ");

export type SidebarGroupProps = Omit<ComponentProps<"li">, "title"> & {
  /** What the entries below have in common: a noun ("Arbeit", "Verwaltung"). */
  title?: ReactNode;
  /**
   * The group can be folded under its name. A chevron comes out at the end of the name under
   * the pointer (while the group is folded, and on touch, it always stands), and a press on the name folds the entries away or
   * brings them back. To keep it folded from one visit to the next, the app keeps the state
   * (`open`, `onOpenChange`), best in a cookie the server reads, so the page arrives folded and
   * nothing folds after it has loaded.
   */
  collapsible?: boolean;
  /** Whether a group that folds is open (controlled). */
  open?: boolean;
  /** Whether a group that folds is open at first. Open unless said otherwise. */
  defaultOpen?: boolean;
  /** Called when the name is pressed. Not when the rail opens a folded group by itself. */
  onOpenChange?: (open: boolean) => void;
};

/**
 * Entries that belong together, under their name. Without a `title` they simply stand apart
 * from the group before. A group that is `collapsible` folds under its name; use it for a
 * group that is long and not needed every day, and leave the main one alone.
 *
 * A folded group that holds the page being read keeps its name in the text colour, as the page
 * above a subpage does: the part of the app one is in can still be told. It stays folded; only
 * the reader opens it. On the rail there are no names to fold under, so there every group shows
 * its symbols, and a folded one folds again under its name when the sidebar expands.
 */
export function SidebarGroup({
  title,
  collapsible = false,
  open,
  defaultOpen = true,
  onOpenChange,
  className,
  children,
  ...props
}: SidebarGroupProps) {
  const id = useId();
  const { rail } = useContext(SidebarLayoutContext);
  const [kept, setKept] = useState(defaultOpen);
  const shown = (open ?? kept) || rail;
  // While the panel moves it clips its entries, and the travelling tint is not inside it: for
  // that time the current entry wears the tint itself (`useTravellingMark`, `still`). It moves
  // when the name is pressed and when the rail opens a folded group. State that follows the
  // open state, compared while rendering, so the panel and the tint change in one render.
  const [was, setWas] = useState(shown);
  const [folding, setFolding] = useState(false);
  if (shown !== was) {
    setWas(shown);
    setFolding(true);
  }
  // Should the panel never say that it has arrived (no transition at all).
  useEffect(() => {
    if (!folding) return;
    const timer = setTimeout(() => setFolding(false), 900);
    return () => clearTimeout(timer);
  }, [folding, shown]);

  if (!collapsible || title === undefined) {
    return (
      <li data-slot="sidebar-group" className={cn("flex flex-col gap-0.5", className)} {...props}>
        {title !== undefined && (
          <p id={id} data-slot="sidebar-group-title" className={groupTitle}>
            <span className={groupTitleStrip}>{title}</span>
          </p>
        )}
        <ul aria-labelledby={title !== undefined ? id : undefined} className={groupList}>
          {children}
        </ul>
      </li>
    );
  }

  return (
    <CollapsiblePrimitive.Root
      render={<li {...props} />}
      data-slot="sidebar-group"
      data-folding={folding ? "" : undefined}
      open={shown}
      // On the rail the name is not there to be pressed.
      disabled={rail}
      onOpenChange={(next) => {
        setKept(next);
        onOpenChange?.(next);
      }}
      className={cn(
        // No gap between the name and the panel: it is the list's own padding, inside what the
        // panel measures, or it would vanish in one step as the panel is hidden.
        "group/section flex flex-col data-folding:[--sidebar-current:var(--lf-tint)]",
        className,
      )}
    >
      <CollapsiblePrimitive.Trigger
        id={id}
        data-slot="sidebar-group-title"
        className={cn(
          groupTitle,
          "group group/title select-none hover:text-fg",
          // Folded over the page being read (its entries stay in the page, hidden): the name
          // stays in the text colour, as the page above a subpage does.
          "not-data-panel-open:group-has-[[aria-current]]/section:text-fg",
          focusRing,
        )}
      >
        <span className={groupTitleStrip}>
          {title}
          <span data-slot="sidebar-group-chevron" className={groupChevron}>
            <ChevronRightGlyph
              width={10}
              height={10}
              className={cn(disclosureChevron, "group-data-panel-open:rotate-90")}
            />
          </span>
        </span>
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Panel
        data-slot="sidebar-group-panel"
        // Folded, the entries stay in the page, hidden: so the name can tell that the page being
        // read is among them, and the tint, which does not stand on a hidden entry, comes back
        // to it when the group opens.
        keepMounted
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && event.propertyName === "height") {
            setFolding(false);
          }
        }}
        // It clips only while it moves (`data-folding`), so at rest the focus outline of an entry
        // at its edge is whole without a padding. A padding would keep the panel that tall while
        // its height goes on to 0: what stands below would stop short and move on at the end.
        className={cn(
          "h-(--collapsible-panel-height)",
          disclosurePanel,
          // Closed it clips as well, should it stop moving a frame before it is hidden.
          "overflow-visible group-data-folding/section:overflow-hidden data-closed:overflow-hidden",
        )}
      >
        <ul aria-labelledby={id} className={cn(groupList, "pt-0.5")}>
          {children}
        </ul>
      </CollapsiblePrimitive.Panel>
    </CollapsiblePrimitive.Root>
  );
}

/**
 * A row. It is as wide as the sidebar lets it be, and it clips: what it holds is laid out at
 * the sidebar's full width and never reflows. So when the sidebar collapses, the symbol stays
 * exactly where it is and the row's edge takes away what stands to its right.
 */
const row = [
  "group/row relative flex h-(--control-md) w-full shrink-0 items-center overflow-hidden rounded-md text-left text-control text-fg-body select-none",
  // Instant, like the highlight of a menu: it follows the pointer without lag.
  "not-data-current:hover:bg-hover hover:text-fg data-popup-open:text-fg not-data-current:data-popup-open:bg-hover",
  // `data-current`: this row wears the tint. That is the current page, and it is also the page
  // above a subpage that cannot wear it; `aria-current` is said by the current page alone.
  "data-current:bg-(--sidebar-current) data-current:font-medium data-current:text-fg",
  // The page above the subpage one is on stays in the text colour: the part of the app one is in.
  "data-within:text-fg",
  "forced-colors:data-current:outline forced-colors:data-current:-outline-offset-1",
  focusRing,
].join(" ");

const rowStrip = "flex w-(--sidebar-row) shrink-0 items-center gap-2.5 px-(--sidebar-pad)";
// A 24px picture in place of the 16px symbol stands in the middle of the rail too, and the
// name after it starts where the names after a symbol start.
const rowStripMedia = "gap-1.5 px-[calc((var(--control-md)-1.5rem)/2)]";
const rowLabel = cn("min-w-0 flex-1 truncate", leaves);
const rowDetail = cn("flex shrink-0 items-center text-sm text-fg-muted tabular-nums", leaves);
/**
 * The symbol answers the hand. Under the pointer it darkens, from muted to the text colour, and
 * that is all most symbols do. Under a press it dips and, let go, seats back with the small
 * bounce a button has (`seat`). A symbol that has a motion of its own in it (a gear turns, a
 * sheet is picked up) may show it under the pointer: `iconMotion`. The motions are transforms,
 * and none of them runs under reduced motion.
 */
const rowSymbol = [
  "text-fg-muted transition-[color,scale,rotate] spring-seat",
  "group-hover/row:text-fg group-hover/row:spring-snap group-data-popup-open/row:text-fg",
  "group-data-current/row:text-fg group-data-within/row:text-fg group-aria-[current=page]/row:text-fg",
  "motion-safe:group-active/row:scale-90 group-active/row:spring-snap",
].join(" ");

/** What the symbol does under the pointer, besides darkening. */
const symbolMotion = {
  /** Nothing. The default: a symbol is not sized up just so that something happens. */
  none: "",
  /** It turns by a sixth: for what turns, a gear, a wheel, something that reloads. */
  turn: "motion-safe:group-hover/row:rotate-60",
  /** It leans, the way a sheet is picked up by its corner: for a page, a note, a letter. */
  tilt: "motion-safe:group-hover/row:-rotate-8",
} as const;

/** Two chevrons that part a little: the row opens a menu. */
function UnfoldGlyph() {
  const part = "transition-[translate] spring-seat group-hover/row:spring-snap";
  return (
    <svg
      data-slot="glyph"
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0 overflow-visible"
    >
      <path
        d="M3.5 4.5 6 2l2.5 2.5"
        className={cn(
          part,
          "motion-safe:group-hover/row:-translate-y-px motion-safe:group-data-popup-open/row:-translate-y-px",
        )}
      />
      <path
        d="M3.5 7.5 6 10l2.5-2.5"
        className={cn(
          part,
          "motion-safe:group-hover/row:translate-y-px motion-safe:group-data-popup-open/row:translate-y-px",
        )}
      />
    </svg>
  );
}

/**
 * One chevron that points to where the menu opens: beside the sidebar. It leans there by a
 * pixel under the pointer and while the menu is open. In the drawer the menu opens below.
 */
function AsideGlyph() {
  return (
    <ChevronRightGlyph
      className={cn(
        "shrink-0 transition-[translate] spring-seat group-hover/row:spring-snap in-data-drawer:rotate-90",
        "motion-safe:group-hover/row:translate-x-px motion-safe:group-data-popup-open/row:translate-x-px",
        "motion-safe:in-data-drawer:group-hover/row:translate-x-0 motion-safe:in-data-drawer:group-hover/row:translate-y-px",
        "motion-safe:in-data-drawer:group-data-popup-open/row:translate-x-0 motion-safe:in-data-drawer:group-data-popup-open/row:translate-y-px",
      )}
    />
  );
}

type RowParts = {
  /** The symbol in front of the name, from `@hugeicons/core-free-icons`. */
  icon?: IconSvgElement;
  /**
   * What the symbol does under the pointer besides darkening: `none` (the default), `turn` for
   * what turns (a gear), `tilt` for a sheet or a note. Give it only to a symbol that has such a
   * motion in it. A press makes every symbol dip and seat back.
   */
  iconMotion?: keyof typeof symbolMotion;
  /**
   * A picture in place of the symbol: an `Avatar size="sm"`, a project's icon. It is not read:
   * the name beside it says who or what it is, and its initials would stand before the name
   * („DL Dev Login“). What it says beyond the name goes into `srSuffix`.
   */
  media?: ReactNode;
  /** A quiet fact at the end of the row: how many wait there (a number), a `Shortcut`. */
  detail?: ReactNode;
  /**
   * A word assistive tech hears after the name, in brackets, and that is not shown: what the
   * row is, where its name alone does not say it. „Konto“ on the person's row is read „Dev Login
   * (Konto)“, „Arbeitsbereich“ on the workspace's „NeatPass (Arbeitsbereich)“. The name still
   * starts with what is seen, so voice control finds the row by it, and the rail's tooltip shows
   * the name alone. Use it in place of an `aria-label`, which would have to repeat the row's text.
   */
  srSuffix?: string;
};

function RowContent({
  icon,
  iconMotion = "none",
  media,
  detail,
  srSuffix,
  wordmark,
  children,
}: RowParts & {
  /** A brand's word in place of the symbol and the name, which is then read but not shown. */
  wordmark?: ReactNode;
  children?: ReactNode;
}) {
  const brand = wordmark !== undefined;
  return (
    <span className={cn(rowStrip, !brand && media !== undefined && rowStripMedia)}>
      {brand ? (
        <span
          data-slot="sidebar-brand-wordmark"
          // The word and the name are one thing, said once: by the name.
          aria-hidden
          // A word wider than the row is cut, not pushed into the chevrons.
          className={cn(brandWordmark, "min-w-0 flex-1 overflow-hidden")}
        >
          {wordmark}
        </span>
      ) : media !== undefined ? (
        <span
          data-slot="sidebar-media"
          // The name beside it says who or what it is, as the brand's word above.
          aria-hidden
          className="flex size-6 shrink-0 items-center justify-center transition-[scale] spring-seat group-active/row:spring-snap motion-safe:group-active/row:scale-92"
        >
          {media}
        </span>
      ) : icon ? (
        <Icon icon={icon} size={16} className={cn(rowSymbol, symbolMotion[iconMotion])} />
      ) : null}
      <span data-slot="sidebar-label" className={brand ? "sr-only" : rowLabel}>
        {children}
      </span>
      {/* Out of the row's flow: it takes no gap and never pushes the detail aside. */}
      {srSuffix ? (
        <span data-slot="sidebar-sr-suffix" className="sr-only">
          {` (${srSuffix})`}
        </span>
      ) : null}
      {detail !== undefined && (
        <span data-slot="sidebar-detail" className={rowDetail}>
          {detail}
        </span>
      )}
    </span>
  );
}

/**
 * How an entry shows where the reader is, a page (`SidebarItem`) and a menu (`SidebarMenu`)
 * alike: on the entry itself (`current`), or on one of the subpages under it (`within`).
 */
function standing({ current, within, rail }: { current: boolean; within: boolean; rail: boolean }) {
  const inside = within && !current;
  // The tint is the subpage's to wear. Where it cannot be seen there (folded away on the rail),
  // the entry above wears it.
  const tinted = current || (inside && rail);
  return {
    // On the rail there is no room for subpages: they fold away, and come back with it.
    unfolded: (current || within) && !rail,
    tinted,
    marks: {
      "data-current": tinted ? "" : undefined,
      "data-within": inside ? "" : undefined,
    },
  };
}

/**
 * The subpages under an entry. They fold open and shut, and what stands below moves with them.
 * One that comes in while the entry stands is `joining`; what is there on load is not.
 */
function SubpageList({
  open,
  joining = false,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { open: boolean; joining?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  // Only as it comes in. A list that kept its mark would open from nothing each time it is drawn
  // again (its group unfolds, the sidebar is back from the drawer), and the group measures it
  // while it is still shut. Asking for what runs lets the browser take the start up; the mark has
  // done its work then.
  useLayoutEffect(() => {
    if (!joining) return;
    box.current?.getAnimations();
    box.current?.removeAttribute("data-joining");
  }, [joining]);
  return (
    <div
      {...props}
      ref={box}
      data-slot="sidebar-sub"
      data-open={open ? "" : undefined}
      data-joining={joining ? "" : undefined}
      // Folded away they are still in the page, so they can fold open and shut; nothing in
      // them can be reached then.
      inert={!open}
      // A row that opens from nothing (`0fr`) on `settle` and closes on the faster `leave`.
      // The box clips; what it holds overflows its row on the way, which is what a row of a
      // fraction needs (motion.md).
      className={cn(
        "grid grid-rows-[0fr] overflow-hidden opacity-0 transition-[grid-template-rows,opacity,visibility] spring-leave",
        "invisible data-open:visible data-open:grid-rows-[1fr] data-open:opacity-100 data-open:spring-settle",
        // It clips, so it is 4px wider than its entries to both sides: the focus outline of
        // a subpage is whole.
        "-mx-1 px-1",
        className,
      )}
    >
      <div className="min-h-0">
        {/* The space around the list is a padding, not the list's margin: a margin is not
            part of what the box says it holds, and the tint asks it how tall it will be
            (`folds` in `useTravellingMark`). */}
        <div className="pt-1 pb-1.5">
          {/* The hairline runs down from the middle of the symbol above it, and the list
              ends where the rows end. Its width is a length, not what is left: nothing in
              it reflows while the sidebar collapses. */}
          <ul className="ml-[calc(var(--sidebar-pad)+0.5rem-0.5px)] flex w-[calc(var(--sidebar-row)-var(--sidebar-pad)-0.5rem+0.5px)] flex-col gap-0.5 border-l border-hairline">
            {children}
          </ul>
        </div>
      </div>
    </div>
  );
}

// A link's own `media` (the media query of what it leads to, a string) gives way to the row's.
export type SidebarItemProps = Omit<useRender.ComponentProps<"a">, "className" | "media"> &
  RowParts & {
    className?: string;
    /** The page this entry leads to is the one being worked on. */
    current?: boolean;
    /**
     * What lies under this page, as `SidebarSubItem`s. Shown under the current page, or under
     * any page that is `open`. They fold open under their page and fold away again, and what
     * stands below moves with them.
     */
    sub?: ReactNode;
    /**
     * The reader is on one of its subpages, which then wears `current` itself: `sub` shows
     * although this page is not the current one, and the page stays in the text colour. Say it
     * only then. Where the subpage cannot wear the tint (folded away on the rail), this page
     * wears it in its place.
     */
    open?: boolean;
  };

/**
 * One place of the app: a symbol and its name. For a router's link, pass it as `render`. On
 * the rail the name is a tooltip beside the symbol.
 */
export function SidebarItem({
  icon,
  iconMotion,
  media,
  detail,
  srSuffix,
  current = false,
  sub,
  open = false,
  render,
  className,
  children,
  onClick,
  ...props
}: SidebarItemProps) {
  const { rail, onNavigate } = useContext(SidebarLayoutContext);
  const { unfolded, marks } = standing({ current, within: open, rail });
  const link = renderAs("a", render, {
    ...props,
    "data-slot": "sidebar-item",
    "aria-current": current ? "page" : undefined,
    ...marks,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      onNavigate?.();
    },
    className: cn(row, className),
    children: (
      <RowContent
        icon={icon}
        iconMotion={iconMotion}
        media={media}
        detail={detail}
        srSuffix={srSuffix}
      >
        {children}
      </RowContent>
    ),
  });
  return (
    <li data-slot="sidebar-entry" className="flex flex-col">
      <Tooltip disabled={!rail}>
        <TooltipTrigger render={link} />
        {/* 8px to the sidebar's edge, and the tooltip's own 6px beyond it. */}
        <TooltipContent side="right" sideOffset={14}>
          {children}
        </TooltipContent>
      </Tooltip>
      {sub ? <SubpageList open={unfolded}>{sub}</SubpageList> : null}
    </li>
  );
}

export type SidebarBackProps = Omit<
  SidebarItemProps,
  "icon" | "iconMotion" | "media" | "current" | "sub" | "open"
>;

/**
 * The way back on an inner level of the navigation (`SidebarContent`'s `level`): the first
 * entry there, an arrow and „Zurück“ unless it is given other words. Pass the router's link to
 * where the reader came from as `render`; the app changes the `level` when it has gone there.
 */
export function SidebarBack({ children, ...props }: SidebarBackProps) {
  const { messages } = useLocale();
  return (
    <SidebarItem icon={ArrowLeft02Icon} data-back="" {...props}>
      {children ?? messages.sidebar.back}
    </SidebarItem>
  );
}

export type SidebarSubItemProps = Omit<useRender.ComponentProps<"a">, "className"> &
  Pick<RowParts, "icon" | "iconMotion"> & {
    className?: string;
    /** The subpage this entry leads to is the one being worked on. */
    current?: boolean;
  };

/**
 * The subpages an entry holds are those of a place the reader has left, and only stay until they
 * have folded away (`SidebarMenu`): none of them is the page being read any more.
 */
const SubpagesLeftContext = createContext(false);

/**
 * The tint's own shape on a subpage, set in from the hairline. The hairline stands on a half
 * pixel (the middle of the symbol above); the half pixel here puts the shape back on whole
 * ones, where the travelling tint is measured, and its name on the line of the names above.
 */
const subItemShape = [
  "ml-[7.5px] rounded-md pl-2.5 not-aria-[current=page]:hover:bg-hover data-current:bg-(--sidebar-current)",
  "forced-colors:aria-[current=page]:outline forced-colors:aria-[current=page]:-outline-offset-1",
].join(" ");

/**
 * A subpage under an entry, with a 14px symbol if the subpages have them (all of them, or none:
 * the names should start on one line). The one being worked on stands on the tint, which comes
 * down to it from the page above; that page stays in the text colour, so the part of the app
 * one is in can still be told.
 */
export function SidebarSubItem({
  icon,
  iconMotion = "none",
  current: said = false,
  render,
  className,
  onClick,
  children,
  ...props
}: SidebarSubItemProps) {
  const { rail, onNavigate } = useContext(SidebarLayoutContext);
  const left = useContext(SubpagesLeftContext);
  const current = said && !left;
  const link = renderAs("a", render, {
    ...props,
    "data-slot": "sidebar-sub-item",
    "aria-current": current ? "page" : undefined,
    // The tint is this entry's to wear while it can be seen. Folded away on the rail, the page
    // above wears it (`SidebarItem`).
    "data-current": current && !rail ? "" : undefined,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      onNavigate?.();
    },
    className: cn(
      "group/row flex min-h-7 items-center gap-2 py-0.5 pr-2 text-sm text-fg-muted select-none hover:text-fg",
      "aria-[current=page]:font-medium aria-[current=page]:text-fg",
      subItemShape,
      focusRing,
      className,
    ),
    children: (
      <>
        {icon ? (
          <Icon icon={icon} size={14} className={cn(rowSymbol, symbolMotion[iconMotion])} />
        ) : null}
        <span data-slot="sidebar-label" className="min-w-0 flex-1 truncate">
          {children}
        </span>
      </>
    ),
  });
  return <li data-slot="sidebar-sub-entry">{link}</li>;
}

export type SidebarMenuProps = Omit<useRender.ComponentProps<"button">, "className"> &
  Omit<RowParts, "detail"> &
  Pick<MenuPrimitive.Root.Props, "open" | "defaultOpen" | "onOpenChange" | "modal"> & {
    className?: string;
    /**
     * What the menu holds: a `MenuLinkItem` for each place, with its 16px symbol before the
     * name, or `MenuItem`s for things to do.
     */
    items: ReactNode;
    /** One of the places in the menu is the page being worked on: the entry stands on the tint. */
    current?: boolean;
    /**
     * What lies under the place in the menu that is being read, as `SidebarSubItem`s: shown under
     * the entry as they are under a `SidebarItem`, while the entry is `current` or the reader is
     * `within`. Give them only while their place is read, if that is simpler: they still fold
     * open when they come and fold away when they go. Where several places have subpages, give
     * each place's list a `key` (`<Fragment key="artikel">`): one then folds away while the
     * next one opens. Without a `key` one place's rows replace the other's at once.
     */
    sub?: ReactNode;
    /**
     * The reader is on a subpage of one of the places in the menu, which then wears `current`
     * itself: `sub` shows and the entry stays in the text colour. On the rail, where the subpage
     * is folded away, the entry wears the tint in its place. What `open` says on a
     * `SidebarItem`; here `open` is the menu's own state.
     */
    within?: boolean;
  };

/** The subpages of one place in a menu, told from those of another by the `key` they were given. */
type Subpages = { key: string; sub: ReactNode };
const keyOfSubpages = (subpages: Subpages) => subpages.key;

function subpagesOf(sub: ReactNode): Subpages[] {
  if (!sub) return [];
  return [{ key: (isValidElement(sub) ? sub.key : null) ?? "subpages", sub }];
}

/** A list that comes in while the entry stands: it opens from nothing. */
const joins =
  "data-joining:data-open:starting:grid-rows-[0fr] data-joining:data-open:starting:opacity-0";

/**
 * A list that gives way to another one: its place closes on the spring the other opens on, so
 * what stands below goes straight to where it will stand. On its own `leave`, which is faster, it
 * would dip and come back. The names still fade on `leave`. One duration for each property of
 * `SubpageList`'s transition: height, opacity, visibility.
 */
const givesWay = [
  "data-leaving:[transition-duration:var(--transition-duration-spring-settle),var(--transition-duration-spring-leave),var(--transition-duration-spring-settle)]",
  "data-leaving:[transition-timing-function:var(--ease-spring-settle),var(--ease-spring-leave),var(--ease-spring-settle)]",
].join(" ");

/** How a menu that opens beside the sidebar avoids the window's edge: see `SidebarMenu`. */
const MENU_BESIDE = { fallbackAxisSide: "end" } as const;

/**
 * An entry that opens a menu beside the sidebar instead of leading somewhere: the places that
 * are needed now and then and would make the list too long ("Mehr"). A chevron at its end
 * points to where the menu opens. On the rail the menu opens from the symbol alone, and in the
 * drawer of a narrow window it opens below the entry. So it does beside a sidebar that stands in
 * a window with no room for the menu on either side (a specimen on a phone's page).
 *
 * Name it as what the menu holds, a noun, and put the places inside as `items`, the one being
 * read marked with `current`. What is needed every day stays in the list as a `SidebarItem`.
 *
 * A place in the menu may have subpages (`sub`): while it is read they stand under the entry,
 * and fold, take the tint and give way on the rail as those of a `SidebarItem` do.
 *
 * While one of its places is read, keep the symbol and add the place's name: „Mehr · Artikel“.
 * Do not give the entry the place's own symbol and name: it would look like a page and open a
 * menu. About 15 characters fit after „Mehr · “; a longer name is cut and stands whole in the
 * menu and in the rail's tooltip. The entry only opens the menu, so the place's own page is
 * reached by its row there.
 */
export function SidebarMenu({
  icon,
  iconMotion,
  media,
  srSuffix,
  items,
  current = false,
  sub,
  within = false,
  open,
  defaultOpen = false,
  onOpenChange,
  modal,
  render,
  className,
  children,
  ...props
}: SidebarMenuProps) {
  const { rail, onNavigate } = useContext(SidebarLayoutContext);
  const drawer = onNavigate !== undefined;
  // Kept here as well, so the tooltip of the rail gives way to the menu while that is open.
  const [menuOpen, setMenuOpen] = useState(defaultOpen);
  const shown = open ?? menuOpen;
  // In the drawer the menu lies over the subpages: as wide as the entry, so that no tint of
  // theirs sticks out beside it. Asked while it is open, so that a choice, which brings or takes
  // subpages, does not change the width of the sheet that is closing.
  const [overSub, setOverSub] = useState(Boolean(sub));
  if (shown && overSub !== Boolean(sub)) setOverSub(Boolean(sub));
  const { unfolded, tinted, marks } = standing({ current, within, rail });
  // The subpages belong to whichever place is read, so they come and go with it. Those the
  // reader leaves stay until they have folded away, and those that come open from nothing.
  const entry = useRef<HTMLLIElement>(null);
  const { places, left } = usePresence(
    useMemo(() => subpagesOf(sub), [sub]),
    keyOfSubpages,
    entry,
  );
  const trigger = renderAs("button", render, {
    type: "button",
    ...props,
    "data-slot": "sidebar-menu",
    // Not a page itself, so not `page`: the current one is among what it holds. On the rail it
    // says so for a subpage too, which is folded away there and cannot say it itself.
    "aria-current": tinted ? "true" : undefined,
    ...marks,
    className: cn(row, className),
    children: (
      <RowContent
        icon={icon}
        iconMotion={iconMotion}
        media={media}
        detail={<AsideGlyph />}
        srSuffix={srSuffix}
      >
        {children}
      </RowContent>
    ),
  });
  return (
    <li ref={entry} data-slot="sidebar-entry" className="flex flex-col">
      <Menu
        open={open}
        defaultOpen={defaultOpen}
        modal={modal}
        onOpenChange={(next, details) => {
          setMenuOpen(next);
          onOpenChange?.(next, details);
        }}
      >
        <Tooltip disabled={!rail || shown}>
          <TooltipTrigger render={<MenuTrigger render={trigger} />} />
          <TooltipContent side="right" sideOffset={14}>
            {children}
          </TooltipContent>
        </Tooltip>
        <MenuContent
          side={drawer ? "bottom" : "right"}
          align="start"
          // Beside the sidebar: 8px to its edge and 6px beyond it, and up by the sheet's own
          // padding, so its first row stands level with the entry. Under the entry, in the
          // drawer or where no side has room, it stands as any menu under its trigger.
          sideOffset={({ side }) => (side === "top" || side === "bottom" ? 4 : 14)}
          alignOffset={({ side }) => (side === "top" || side === "bottom" ? 0 : -4)}
          // A standing sidebar takes most of a narrow window: the menu fits neither beside it
          // nor on its other side, and would leave the window. It goes under the entry then.
          collisionAvoidance={drawer ? undefined : MENU_BESIDE}
          className={drawer && overSub ? "min-w-(--anchor-width)" : undefined}
          // A place was chosen: the drawer has done its work. A press on the sheet itself, on a
          // group's name or on a row that is disabled chooses nothing.
          onClick={(event) => {
            const chosen = (event.target as Element).closest('[role^="menuitem"]');
            if (chosen && chosen.getAttribute("aria-disabled") !== "true") onNavigate?.();
          }}
        >
          {items}
        </MenuContent>
      </Menu>
      {places.map((place) => {
        const own = placeProps(place, left);
        return (
          <SubpagesLeftContext key={place.key} value={place.leaving}>
            <SubpageList
              {...own}
              // Only its closed place says that it has left: where it gives way, its names have
              // faded before.
              onTransitionEnd={onceStill("grid-template-rows", own.onTransitionEnd)}
              onTransitionCancel={onceStill("grid-template-rows", own.onTransitionCancel)}
              open={unfolded && !place.leaving}
              joining={place.joining}
              className={cn(place.joining && joins, place.leaving && sub ? givesWay : undefined)}
            >
              {place.item.sub}
            </SubpageList>
          </SubpagesLeftContext>
        );
      })}
    </li>
  );
}

export type SidebarButtonProps = Omit<useRender.ComponentProps<"button">, "className"> &
  RowParts & {
    className?: string;
    /**
     * The row opens a menu: two small chevrons at its end say so. They part a little under the
     * pointer, and stay parted while the menu is open. Takes the place of `detail`.
     */
    menu?: boolean;
    /**
     * The brand as a word: the row becomes the brand's, as a `SidebarBrand` is, for a
     * workspace that is switched with a menu (Lanfermann's own, or a project's). The word
     * stands where the symbol and the name stood, from where the entries' symbols start, and
     * on the rail it gives its place to `mark`, the same crossfade. `children` stay the row's
     * name: the word and the mark are not read, so assistive tech hears the name once
     * (`srSuffix` may say more after it, „Lanfermann (Arbeitsbereich)“), and the rail's tooltip
     * shows it. `icon` and `media` are not shown then.
     */
    wordmark?: ReactNode;
    /**
     * With `wordmark`: the brand as a symbol, shown on the rail in the symbols' column (a
     * `Logomark size={20}`, a project's icon). Without it, `media` stands there, so the rail
     * never shows an empty row.
     */
    mark?: ReactNode;
  };

/**
 * A row that is pressed instead of leading somewhere, for the header and the footer: the
 * workspace or the person, as the trigger of a `Menu`
 * (`<MenuTrigger render={<SidebarButton menu media={…}>…</SidebarButton>} />`). Not for the
 * list of places: those are `SidebarItem`s. With `wordmark` and `mark` it is the brand's row
 * of a workspace switcher, where a `SidebarBrand` would only lead home.
 *
 * It is named by what it shows, the name, with what it is after it for assistive tech alone
 * (`srSuffix="Konto"`: „Dev Login (Konto)“), never by an `aria-label`: a label that leaves out
 * the row's text fails voice control and axe's „label in name“.
 */
export function SidebarButton({
  icon,
  iconMotion,
  media,
  detail,
  srSuffix,
  menu = false,
  wordmark,
  mark,
  render,
  className,
  children,
  ...props
}: SidebarButtonProps) {
  const { rail } = useContext(SidebarLayoutContext);
  const brand = wordmark !== undefined && wordmark !== null && wordmark !== false;
  const button = renderAs("button", render, {
    type: "button",
    ...props,
    "data-slot": "sidebar-button",
    "data-brand": brand ? "" : undefined,
    className: cn(row, className),
    children: (
      <>
        <RowContent
          icon={icon}
          iconMotion={iconMotion}
          media={media}
          detail={menu ? <UnfoldGlyph /> : detail}
          srSuffix={srSuffix}
          wordmark={brand ? wordmark : undefined}
        >
          {children}
        </RowContent>
        {brand ? (
          <span data-slot="sidebar-brand-mark" aria-hidden className={brandMark}>
            {mark ?? media}
          </span>
        ) : null}
      </>
    ),
  });
  // On the rail only the symbol or the avatar is left, so the row names itself beside it, as an
  // entry does. As the trigger of a menu it gives way while that menu is open.
  const expanded = (props as { "aria-expanded"?: boolean | "true" | "false" })["aria-expanded"];
  return (
    <Tooltip disabled={!rail || expanded === true || expanded === "true"}>
      <TooltipTrigger render={button} />
      <TooltipContent side="right" sideOffset={14}>
        {children}
      </TooltipContent>
    </Tooltip>
  );
}

/** A window with its side panel. The dividing line steps aside while the sidebar is collapsed. */
function SidebarGlyph() {
  return (
    <svg
      data-slot="glyph"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2.5" />
      <path
        d="M6.25 3v10"
        className="transition-[translate] spring-seat group-aria-[expanded=false]/trigger:-translate-x-[1.5px]"
      />
    </svg>
  );
}

export type SidebarTriggerProps = Omit<ButtonProps, "iconOnly" | "aria-label" | "children"> & {
  /** The accessible name. It names the thing; whether it is open is said separately. */
  "aria-label"?: string;
};

/**
 * The button that collapses and expands the sidebar, usually the first thing in the page's bar.
 * On a narrow window it opens the sidebar as a drawer. Its tooltip names the shortcut.
 */
export function SidebarTrigger({
  "aria-label": label,
  className,
  onClick,
  ...props
}: SidebarTriggerProps) {
  const { messages } = useLocale();
  const state = useContext(SidebarStateContext);
  const wide = useWideWindow();
  const expanded = state ? (wide ? state.open : state.drawerOpen) : true;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="quiet"
            {...props}
            iconOnly
            aria-label={label ?? messages.sidebar.trigger}
            aria-expanded={expanded}
            aria-controls={wide ? state?.id : undefined}
            data-slot="sidebar-trigger"
            className={cn("group/trigger text-fg-muted hover:text-fg", className)}
            onClick={(event) => {
              onClick?.(event);
              state?.toggle();
            }}
          />
        }
      >
        <SidebarGlyph />
      </TooltipTrigger>
      <TooltipContent side="bottom" className="flex items-center gap-2">
        {label ?? messages.sidebar.trigger}
        {state?.shortcut ? <Shortcut keys={state.shortcut} /> : null}
      </TooltipContent>
    </Tooltip>
  );
}
