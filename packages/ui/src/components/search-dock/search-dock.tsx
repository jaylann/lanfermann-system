"use client";

import { Autocomplete as AutocompletePrimitive } from "@base-ui/react/autocomplete";
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { Clock01Icon, FilterHorizontalIcon, Search01Icon } from "@hugeicons/core-free-icons";
import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { Chip } from "@/components/chip/chip";
import { chipShape } from "@/components/chip/chip-variants";
import { dockStackRow, useDockStack } from "@/components/dock-stack/dock-stack";
import { FileThumb } from "@/components/file-thumb/file-thumb";
import { Grow } from "@/components/grow/grow";
import { Icon } from "@/components/icon/icon";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { Shortcut, usePlatform } from "@/components/shortcut/shortcut";
import { Spinner } from "@/components/spinner/spinner";
import { measureDocked, useToasterLift } from "@/components/toast/toaster-lift";
import { dockPlace, dockPlaces, type DockPosition, dockRoom } from "@/internal/dock";
import { useDockColumn, useDockPosition } from "@/internal/dock-column";
import {
  Glide,
  glideAlong,
  GlideFrame,
  glideRow,
  onFaded,
  placeInRow,
  placesChange,
  useLeaveWhenFaded,
} from "@/internal/glide";
import { CloseGlyph } from "@/internal/glyphs";
import { useKeyboardInset } from "@/internal/keyboard-inset";
import { listGroupLabel, listItem } from "@/internal/popup";
import { placeProps, useLive, usePresence } from "@/internal/presence";
import { useTravellingMark } from "@/internal/travelling-mark";
import { cn } from "@/lib/cn";
import { isTypingTarget, matchesShortcut } from "@/lib/shortcut";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale, useProvidedTag } from "@/locale/locale";

import { useDockMorph } from "./search-dock-morph";
import {
  apply,
  completion,
  isSearching,
  type Matcher,
  parseTyped,
  removeToken,
  type SearchDockFilter,
  type SearchDockItem,
  type SearchDockRecent,
  type SearchDockToken,
  type SearchDockValue,
  suggest,
  type Suggestion,
  type SuggestionGroup,
  summary,
  toggleToken,
  tokenKey,
  tokenLabel,
  tokenText,
} from "./search-dock-query";

export type {
  SearchDockFilter,
  SearchDockFilterOption,
  SearchDockItem,
  SearchDockRecent,
  SearchDockThumb,
  SearchDockToken,
  SearchDockValue,
} from "./search-dock-query";

/** Why the search changed. */
export type SearchDockChangeReason =
  "input" | "token-add" | "token-remove" | "recent" | "escape" | "clear";

/** Why the dock opened or closed. */
export type SearchDockOpenReason =
  "shortcut" | "trigger" | "pill" | "escape" | "focus-out" | "submit" | "item-pick";

/** The words of the dock, where a page wants other ones than the locale table's. */
export type SearchDockWords = {
  /** The name of the search as a landmark: „Suche“. */
  label: string;
  /** The name of the round key that opens it on a touch screen. */
  open: string;
  /** The name of the cross in the field, which clears what is typed. */
  clearText: string;
  /** The name of the cross on the closed pill, which clears the words and every filter. */
  clearAll: string;
  /** The word after the count: „gefunden“. */
  found: (count: number) => string;
  groupFilters: string;
  groupRecent: string;
  groupItems: string;
  quickFilters: string;
  filters: string;
  filtersHint: (count: number) => string;
  quote: (text: string) => string;
  pill: (search: string) => string;
};

export type SearchDockProps = Omit<
  ComponentProps<"div">,
  "children" | "onSubmit" | "defaultValue" | "onChange"
> & {
  /** What is searched for: the words and the filters that are on. */
  value?: SearchDockValue;
  defaultValue?: SearchDockValue;
  onValueChange?: (value: SearchDockValue, details: { reason: SearchDockChangeReason }) => void;
  /** Whether the dock is open. It opens by itself on its keys, its key and its pill. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: { reason: SearchDockOpenReason }) => void;
  /** The filters the page offers. Each can be typed (`ordner:test`) and picked. */
  filters?: readonly SearchDockFilter[];
  /** Filters offered as keys under the field, to switch on and off with one press. */
  quickFilters?: readonly SearchDockToken[];
  /** Searches made before, newest first. The page keeps them (from `onSubmit`). */
  recent?: readonly SearchDockRecent[];
  /** What the page found for the words, already matched by the page, best first. */
  items?: readonly SearchDockItem[];
  /** Called when one of the `items` is taken. The dock closes. */
  onItemPick?: (item: SearchDockItem) => void;
  /** Called by Enter on the words: the place to remember the search. */
  onSubmit?: (value: SearchDockValue) => void;
  /**
   * How many the list shows for the search, once it has caught up with it. Leave it out while
   * the list is still on its way: the count is said when it changes.
   */
  count?: number;
  /** The list is on its way: the search symbol gives way to the system's arc. */
  busy?: boolean;
  /**
   * The keys that open it from anywhere on the page: F and `/` by default. They rest while
   * something else is typed into, while a dialog or a menu holds the focus, and with ⌘, Strg
   * or Alt held. `false` turns them off, for a page whose readers need single keys free.
   */
  shortcut?: readonly string[] | false;
  /**
   * The round key at the foot that opens it: on a touch screen (`coarse`, the default), which
   * has no F, `always`, or `none`.
   */
  trigger?: "coarse" | "always" | "none";
  /**
   * Where that key stands at the foot: in its `center` (the default), where the dock rises and
   * grows out of it, or at its `end`, in reach of a right thumb.
   */
  triggerAlign?: "center" | "end";
  /**
   * Closed while something is searched for, it leaves its pill (the default). `false` for a
   * page that says the search elsewhere, once (a `DatabaseView`'s toolbar chip): it then rests
   * as its round key, or not at all, as with nothing searched.
   */
  pill?: boolean;
  /**
   * Where it stands, as an `ActionBar` does: `fixed` by default, `column` inside a
   * `DatabaseView`. In a `DockStack` the stack decides.
   */
  position?: DockPosition;
  /**
   * What it is cut from: `paper` (the default), a light sheet over a light page, or `ink`, the
   * dark sheet the system speaks on. In dark mode both are a sheet of the page.
   */
  ground?: "ink" | "paper";
  /**
   * Where the suggestions stand: `detached` (the default), on a sheet of their own above the
   * dock, or `attached`, in the dock itself, which then grows upward from its field.
   */
  suggestions?: "detached" | "attached";
  /**
   * How the highlighted suggestion is marked: `wash` (the default), at once, as in every list
   * of the kit, or `travel`, one wash that glides from row to row.
   */
  highlight?: "wash" | "travel";
  /** An example of what can be typed. */
  placeholder?: string;
  /** The language letters are compared in. The page's by default. */
  locale?: string;
  words?: Partial<SearchDockWords>;
  "aria-label"?: string;
};

const EMPTY: SearchDockValue = { text: "", tokens: [] };
const DEFAULT_KEYS = ["f", "/"] as const;

/**
 * The roles of what holds the focus over a page: a page's single key rests while one is open,
 * and no longer once it is on its way out.
 * The dock keeps its own listener rather than `useShortcuts`, which rests in fewer of them (no
 * menubar, no tree) and does not yet stand aside while an input method is composing.
 */
const OVERLAYS =
  ':is([role="dialog"],[role="alertdialog"],[role="menu"],[role="menubar"],[role="listbox"],[role="tree"]):not([data-closed])';

/** The row of a suggestion, as Base UI's items are drawn. */
function rowIcon(suggestion: Suggestion) {
  switch (suggestion.kind) {
    case "recent":
      return Clock01Icon;
    case "item":
      return suggestion.item.icon;
    default:
      return suggestion.filter.icon ?? FilterHorizontalIcon;
  }
}

/**
 * The words of a label with the part that matches what is typed set apart: in the text's own
 * colour and weight, the rest a step quieter. Letters are compared as the page compares them.
 */
function Marked({ text, query, m }: { text: string; query: string; m: Matcher }) {
  const typed = query.trim();
  if (typed !== "") {
    for (let at = 0; at + typed.length <= text.length; at += 1) {
      if (m.startsWith(text.slice(at, at + typed.length), typed)) {
        return (
          <>
            {text.slice(0, at)}
            <span data-slot="search-dock-match" className="font-semibold text-fg">
              {text.slice(at, at + typed.length)}
            </span>
            {text.slice(at + typed.length)}
          </>
        );
      }
    }
  }
  return <>{text}</>;
}

/** The pieces of the dock's name for a moment of a search: „„mimi“, Ordner Test, 3 gefunden“. */
function searchName(parts: readonly string[], count: string | undefined) {
  return [...parts, ...(count ? [count] : [])].join(", ");
}

/**
 * A list's search that floats at the foot of the window, cut like an `ActionBar`: F (or `/`)
 * raises it from anywhere on the page and it takes the focus; on a touch screen a round key at
 * the foot does. What is typed filters the list, and filters ride along as chips in the field:
 * typed as their name and a colon (`ordner:te`), taken from the suggestions above the field, or
 * switched with the keys under it.
 *
 * The suggestions are the filters that match what is typed, the searches made before (the page
 * keeps them, from `onSubmit`) and what the page found (`items`, with `onItemPick`). The arrows
 * move through them, Enter takes one, and Tab completes a filter. Enter on the words alone is
 * the search, Backspace at the start of the field takes the last filter back, and Escape clears
 * what is typed and, pressed again, closes the dock.
 *
 * Closed while something is searched for, it leaves a pill at the foot that says what („„mimi“ ·
 * Ordner Test · 3 gefunden“): a list is never filtered without saying so. A press on the pill,
 * or F, opens the dock again; its cross clears the search.
 *
 * It knows nothing of addresses: the page keeps the search where it keeps it (`?q=`), and says
 * how many it found (`count`) once the list has caught up. With an `ActionBar` at the same time,
 * put both into a `DockStack`.
 */
export function SearchDock({
  value: valueProp,
  defaultValue = EMPTY,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  filters = [],
  quickFilters = [],
  recent,
  items,
  onItemPick,
  onSubmit,
  count,
  busy = false,
  shortcut = DEFAULT_KEYS,
  trigger = "coarse",
  triggerAlign = "center",
  pill = true,
  position: positionProp,
  ground = "paper",
  suggestions: suggestionsLook = "detached",
  highlight = "wash",
  placeholder,
  locale: localeProp,
  words: wordsProp,
  "aria-label": label,
  className,
  ref,
  ...props
}: SearchDockProps) {
  const { messages } = useLocale();
  const providedTag = useProvidedTag();
  const locale = localeProp ?? providedTag;
  const platform = usePlatform();
  const stacked = useDockStack();
  const position = useDockPosition(positionProp);
  const words: SearchDockWords = {
    label: messages.searchDock.label,
    open: messages.searchDock.open,
    clearText: messages.searchDock.clearText,
    clearAll: messages.searchDock.clearAll,
    found: () => messages.searchDock.found,
    groupFilters: messages.searchDock.groupFilters,
    groupRecent: messages.searchDock.groupRecent,
    groupItems: messages.searchDock.groupItems,
    quickFilters: messages.searchDock.quickFilters,
    filters: messages.searchDock.filters,
    filtersHint: messages.searchDock.filtersHint,
    quote: messages.searchDock.quote,
    pill: messages.searchDock.pill,
    ...wordsProp,
  };

  // Base UI's own matcher, set to compare letters by their base: "gart" finds "Gärtnerei".
  const filter = AutocompletePrimitive.useFilter({ locale, usage: "sort", sensitivity: "base" });
  const m: Matcher = useMemo(
    () => ({
      contains: (item, query) => filter.contains(item, query),
      startsWith: (item, query) => filter.startsWith(item, query),
    }),
    [filter],
  );

  const [ownValue, setOwnValue] = useState(defaultValue);
  const value = valueProp ?? ownValue;
  const change = (next: SearchDockValue, reason: SearchDockChangeReason) => {
    if (valueProp === undefined) setOwnValue(next);
    onValueChange?.(next, { reason });
  };
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = (next: boolean, reason: SearchDockOpenReason) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next, { reason });
  };

  const searching = isSearching(value);
  const place = useRef<HTMLDivElement>(null);
  // In its column's place: kept across the column at the window's foot, its room at the end.
  const room = useRef<HTMLDivElement>(null);
  const inColumn = !stacked && position === "column";
  const away = useDockColumn(place, room, inColumn);
  const cell = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const chipsRow = useRef<HTMLDivElement>(null);
  const listBox = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const highlighted = useRef<Suggestion | undefined>(undefined);
  const listId = useId();

  // Where the keyboard was before the dock opened: Escape, the search and a picked item give it
  // back there. A press elsewhere does not: the reader went there.
  const cameFrom = useRef<HTMLElement | null>(null);
  const openDock = (reason: SearchDockOpenReason) => {
    if (open) {
      input.current?.focus({ preventScroll: true });
      return;
    }
    const active = document.activeElement;
    cameFrom.current =
      active instanceof HTMLElement && !place.current?.contains(active) ? active : null;
    // Seen and in reach in this very commit, so the focus can go in now: within the key press
    // the letter is not typed, and within the tap iOS raises its keyboard.
    flushSync(() => setOpen(true, reason));
    input.current?.focus({ preventScroll: true });
  };
  const giveBack = () => {
    const back = cameFrom.current;
    cameFrom.current = null;
    if (back?.isConnected && !back.closest("[inert]")) back.focus({ preventScroll: true });
    else if (place.current?.contains(document.activeElement)) {
      (document.activeElement as HTMLElement | null)?.blur();
    }
  };
  // The memory is one opening's: once the dock is closed, by any way (a press elsewhere, or a
  // page that holds `open`), it is gone, so a later press on the pill's cross does not send the
  // focus to where an earlier opening began.
  useEffect(() => {
    if (!open) cameFrom.current = null;
  }, [open]);
  const close = (reason: SearchDockOpenReason, returnFocus: boolean) => {
    if (!open) return;
    if (returnFocus) giveBack();
    setOpen(false, reason);
  };

  // F and `/` from anywhere on the page.
  const keys = shortcut === false ? [] : shortcut;
  const keysId = keys.join(" ");
  const pressed = useEffectEvent(() => openDock("shortcut"));
  useEffect(() => {
    if (keysId === "") return;
    const listed = keysId.split(" ");
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229) {
        return;
      }
      if (!listed.some((each) => matchesShortcut(event, each, platform))) return;
      if (isTypingTarget(event.target)) return;
      if (event.target instanceof Element && event.target.closest(OVERLAYS)) return;
      event.preventDefault();
      pressed();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keysId, platform]);

  // Toasts stand above whichever face is there. In a stack, the stack measures.
  useToasterLift(cell, !stacked, (box) => {
    const face = box.querySelector<HTMLElement>("[data-dock-face][data-open]");
    return face ? measureDocked(face) : 0;
  });
  // On a phone, above the keyboard while the field is typed into.
  useKeyboardInset(cell, open && position !== "absolute");
  // The dock becomes the pill it leaves behind (or the key it came from), as one shape. Without
  // either in sight (a desktop with nothing searched) it fades.
  const coarse = useMediaQuery("(pointer: coarse)");
  const keyShown = trigger === "always" || (trigger === "coarse" && coarse);
  useDockMorph(cell, shell, open, pill && isSearching(value) ? "pill" : keyShown ? "key" : null);

  // Laid out while the dock is closed as well, unseen: it rises as one piece at its full height,
  // and only what changes while it is open grows it.
  const groups = useMemo(
    () => suggest({ value, filters, recent, items, m }),
    [value, filters, recent, items, m],
  );
  // The DOM's order is the arrows' order: the group nearest the field is the last. What was
  // found stands there, where the eye is and where ↑ goes first; the filters stand furthest up
  // (Justin, 2026-12-04).
  const shownGroups = useMemo(() => {
    const rank = { filters: 0, recent: 1, items: 2 } as const;
    return [...groups].sort((a, b) => rank[a.value] - rank[b.value]);
  }, [groups]);
  const listed = shownGroups.length > 0;
  // What assistive tech hears: a list only while the dock is open.
  const expanded = open && listed;
  const typed = parseTyped(value.text, filters, m);
  const matchText = typed ? typed.partial : value.text;

  useTravellingMark(listBox, mark, {
    current: '[data-slot="search-dock-item"][data-highlighted]',
    attribute: "data-highlighted",
    enabled: highlight === "travel",
  });

  const reasonOf = (suggestion: Suggestion): SearchDockChangeReason =>
    suggestion.kind === "recent" ? "recent" : suggestion.kind === "filter" ? "input" : "token-add";
  const take = (suggestion: Suggestion) => {
    if (suggestion.kind === "item") {
      onItemPick?.(suggestion.item);
      close("item-pick", true);
      return;
    }
    const next = apply(suggestion, value, filters);
    if (next) change(next, reasonOf(suggestion));
    input.current?.focus({ preventScroll: true });
  };

  const submit = () => {
    onSubmit?.(value);
    close("submit", true);
  };

  const focusChip = (index: number) => {
    const keysInRow = chipsRow.current?.querySelectorAll<HTMLElement>(
      '[data-slot="chip-place"]:not([data-leaving]) [data-slot="chip-remove"]',
    );
    if (!keysInRow || keysInRow.length === 0) return false;
    const at = Math.max(0, Math.min(index, keysInRow.length - 1));
    keysInRow[at]?.focus();
    return true;
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const field = event.currentTarget;
    const atStart = field.selectionStart === 0 && field.selectionEnd === 0;
    switch (event.key) {
      case "Enter": {
        // A highlighted row is Base UI's to take: it presses the row.
        if (highlighted.current) return;
        event.preventDefault();
        const only = typed ? completion(undefined, value, filters, m) : null;
        if (only) change(only, "token-add");
        else submit();
        return;
      }
      case "Tab": {
        if (event.shiftKey) return;
        const next = completion(highlighted.current, value, filters, m);
        if (!next) return;
        event.preventDefault();
        change(next, next.tokens === value.tokens ? "input" : "token-add");
        return;
      }
      case "Backspace": {
        if (!atStart || value.tokens.length === 0) return;
        event.preventDefault();
        change({ ...value, tokens: value.tokens.slice(0, -1) }, "token-remove");
        return;
      }
      case "ArrowLeft": {
        if (!atStart || value.tokens.length === 0) return;
        event.preventDefault();
        focusChip(Number.POSITIVE_INFINITY);
        return;
      }
      case "Escape": {
        // Escape here belongs to the dock, not to a dialog or a selection around it.
        event.preventDefault();
        event.stopPropagation();
        if (value.text !== "") change({ ...value, text: "" }, "escape");
        else close("escape", true);
        return;
      }
    }
  };

  // The chips are reached with Arrow left from the start of the field, walked with the arrows,
  // and taken away with Backspace or Delete; Arrow right past the last goes back to the field.
  const onChipsKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.dataset.slot !== "chip-remove") return;
    const all = [
      ...(chipsRow.current?.querySelectorAll<HTMLElement>(
        '[data-slot="chip-place"]:not([data-leaving]) [data-slot="chip-remove"]',
      ) ?? []),
    ];
    const at = all.indexOf(target);
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusChip(at - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (at >= all.length - 1) input.current?.focus();
      else focusChip(at + 1);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      target.click();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      input.current?.focus();
    }
  };

  // The chips that leave fade where they stood while the chips after them and the words glide
  // into their place; only those that join after the dock stood seat in.
  const live = useLive();
  const [chipsGlide] = useState(() => new Glide(chipsRow, { leaving: "free", wraps: true }));
  const { places, left } = usePresence(value.tokens, tokenKey, chipsRow);
  // Gone once its fade looks finished: the row keeps its height until then.
  useLeaveWhenFaded(places, left);
  const removeChip = (token: SearchDockToken, key: string) => {
    const holding = document.activeElement?.closest('[data-slot="chip-place"]');
    change({ ...value, tokens: removeToken(value.tokens, token) }, "token-remove");
    // The last chip had the keyboard and there is none beside it: the field takes it back.
    if (holding instanceof HTMLElement && holding.dataset.key === key) {
      input.current?.focus({ preventScroll: true });
    }
  };

  // While it leaves, the count still says what it said; each time it arrives it brings a count
  // of its own (`key`): a number that is not seen yet has nothing to roll from. A filter's name
  // being typed (`status:`) is no search yet, and the list has nothing to count for it.
  const counted = searching && !busy && count !== undefined && typed === null;
  const [lastCount, setLastCount] = useState(count ?? 0);
  const [wasCounted, setWasCounted] = useState(counted);
  const [arrivals, setArrivals] = useState(0);
  if (counted && count !== lastCount) setLastCount(count);
  if (counted !== wasCounted) {
    setWasCounted(counted);
    if (counted) setArrivals(arrivals + 1);
  }
  const countWords = `${lastCount.toLocaleString(locale ?? "de-DE")} ${words.found(lastCount)}`;

  const parts = summary(value, filters, words.quote);
  const showPill = pill && !open && searching;
  const showKey = !open && !showPill && trigger !== "none";

  // A press on the dock's own surface, a group's label or the gap between rows would take the
  // focus from the field, and the dock would close as if the reader had gone elsewhere.
  const keepCaret = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("input, [role='option']")) return;
    event.preventDefault();
  };

  const list = (
    <ScrollFade
      axis="y"
      data-slot="search-dock-scroll"
      // Up to a third of the window's height, and never under the keyboard.
      className="max-h-[min(20rem,calc(100dvh-14rem-var(--keyboard-inset,0px)))] scroll-py-1 overscroll-contain"
    >
      <div ref={listBox} data-slot="search-dock-list-box" className="relative isolate p-1">
        {highlight === "travel" && (
          <div
            ref={mark}
            aria-hidden
            role="presentation"
            data-slot="search-dock-mark"
            className="travels -z-10 rounded-[calc(var(--radius-xl)-4px)] bg-hover"
          />
        )}
        <AutocompletePrimitive.List
          id={listId}
          data-slot="search-dock-list"
          className="isolate outline-hidden"
        >
          {(group: SuggestionGroup) => (
            <AutocompletePrimitive.Group
              key={group.value}
              items={group.items}
              data-slot="search-dock-group"
              className="not-first:mt-1"
            >
              <AutocompletePrimitive.GroupLabel
                data-slot="search-dock-group-label"
                className={listGroupLabel}
              >
                {group.value === "filters"
                  ? words.groupFilters
                  : group.value === "recent"
                    ? words.groupRecent
                    : words.groupItems}
              </AutocompletePrimitive.GroupLabel>
              <AutocompletePrimitive.Collection>
                {(suggestion: Suggestion) => (
                  <SuggestionRow
                    key={suggestion.id}
                    suggestion={suggestion}
                    query={suggestion.kind === "recent" ? value.text : matchText}
                    m={m}
                    filters={filters}
                    travel={highlight === "travel"}
                    onTake={() => take(suggestion)}
                  />
                )}
              </AutocompletePrimitive.Collection>
            </AutocompletePrimitive.Group>
          )}
        </AutocompletePrimitive.List>
      </div>
    </ScrollFade>
  );

  const docked = (
    <div
      ref={place}
      data-slot="search-dock-place"
      data-dock-away={inColumn && away ? "" : undefined}
      className={cn(
        stacked ? dockStackRow : cn(dockPlace, dockPlaces[position]),
        // It keeps the room of its field at the foot; what opens above (the suggestions, the
        // quick filters) floats over the page and moves nothing.
        "h-[calc(var(--search-dock-field)+2px+max(1rem,env(safe-area-inset-bottom)))] [--search-dock-field:var(--control-lg)]",
        stacked &&
          "relative h-[calc(var(--search-dock-field)+2px)] transition-[translate] spring-glide group-has-[[data-slot=action-bar]:not([data-open])]/dock-stack:translate-y-(--dock-stack-bar) motion-reduce:transition-none",
      )}
    >
      {/* One column exactly as wide as the cell (`grid-cols-1`, `minmax(0, 1fr)`). An implicit
          column would be `auto` and grow to the widest unbroken row inside (a suggestion's name
          with its amount, a long chip), carrying the dock past the window's edge on a phone;
          this way those rows shorten their text instead. */}
      <div
        ref={cell}
        data-slot="search-dock-cell"
        className={cn(
          "absolute inset-x-2 mx-auto grid max-w-[38rem] dock-keyboard grid-cols-1 items-end *:col-start-1 *:row-start-1",
          stacked ? "bottom-0" : "bottom-[max(1rem,env(safe-area-inset-bottom))]",
        )}
      >
        {/* The one shape the dock and its closed form share while one becomes the other: its
            long float on two layers that only move and fade, its face drawn anew each frame. */}
        {(["from", "to"] as const).map((end) => (
          <div
            key={end}
            aria-hidden
            data-slot="search-dock-float"
            data-float={end}
            data-theme={ground}
            className="pointer-events-none absolute top-0 left-0 origin-top-left bg-transparent depth-dock-float"
          />
        ))}
        <div
          ref={shell}
          aria-hidden
          data-slot="search-dock-shell"
          data-theme={ground}
          className="pointer-events-none absolute top-0 left-0 bg-raised depth-dock-shape"
        />
        {trigger !== "none" && (
          <button
            type="button"
            data-slot="search-dock-key"
            data-dock-face=""
            data-morph-surface="key"
            data-theme={ground}
            data-open={showKey ? "" : undefined}
            inert={!showKey}
            aria-label={words.open}
            onClick={() => openDock("trigger")}
            className={cn(
              "group/key pointer-events-auto dock-motion relative size-11 items-center justify-center rounded-full bg-raised depth-dock text-fg",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              trigger === "coarse" ? "hidden pointer-coarse:flex" : "flex",
              triggerAlign === "end" ? "justify-self-end" : "justify-self-center",
            )}
          >
            {/* The symbol dips under the press; the key itself keeps its shape for the morph. */}
            <Icon
              icon={Search01Icon}
              size={18}
              className="transition-[scale] spring-seat group-active/key:spring-snap motion-safe:group-active/key:scale-90"
            />
          </button>
        )}

        <div
          data-slot="search-dock-pill"
          data-dock-face=""
          data-morph-surface="pill"
          data-theme={ground}
          data-open={showPill ? "" : undefined}
          inert={!showPill}
          className={cn(
            "pointer-events-auto dock-motion relative flex h-9 max-w-full items-center justify-self-center rounded-full bg-raised depth-dock text-sm text-fg",
            // The face's keyboard focus is shown by the whole pill: one ring along its outline,
            // round at both ends. The face's own box ends square where the cross begins
            // (Justin, 2026-12-16, #345). The cross keeps a ring of its own.
            "has-[[data-slot=search-dock-pill-open]:focus-visible]:outline-2 has-[[data-slot=search-dock-pill-open]:focus-visible]:outline-offset-2 has-[[data-slot=search-dock-pill-open]:focus-visible]:outline-accent",
          )}
        >
          <button
            type="button"
            data-slot="search-dock-pill-open"
            aria-label={words.pill(searchName(parts, counted ? countWords : undefined))}
            onClick={() => openDock("pill")}
            // As tall as the pill, 36px: a finger's 44px reaches above and below it. The cross
            // after it keeps its own target, which lies over this key's end (later in the tree).
            className={cn(
              "group/pill touch-target relative flex h-full min-w-0 items-center gap-2 pr-1.5 pl-3.5 font-medium",
              "rounded-l-full",
              // No ring of its own: the pill draws it, as a real outline. A zero width, since
              // `outline-hidden` would leave a second, square ring here in forced colours.
              "focus-visible:outline-0",
            )}
          >
            <Icon
              icon={Search01Icon}
              size={14}
              className="text-fg-muted transition-colors spring-seat group-hover/pill:text-fg group-hover/pill:spring-snap"
            />
            <span className="flex min-w-0 items-center gap-1.5">
              {parts.map((part, index) => (
                <span key={`${index}:${part}`} className="flex min-w-0 items-center gap-1.5">
                  {index > 0 && (
                    <span aria-hidden className="text-fg-muted">
                      ·
                    </span>
                  )}
                  <span className={cn("truncate", index === 0 ? "max-w-48" : "max-w-32")}>
                    {part}
                  </span>
                </span>
              ))}
              {counted && (
                <span className="flex shrink-0 items-center gap-1.5 font-normal whitespace-nowrap text-fg-body tabular-nums">
                  <span aria-hidden className="text-fg-muted">
                    ·
                  </span>
                  {countWords}
                </span>
              )}
            </span>
          </button>
          <button
            type="button"
            data-slot="search-dock-pill-clear"
            aria-label={words.clearAll}
            onClick={() => {
              change(EMPTY, "clear");
              giveBack();
            }}
            className={cn(
              "touch-target relative mr-1.5 flex size-6 shrink-0 items-center justify-center text-fg-muted",
              "rounded-full",
              "transition-colors spring-seat hover:bg-hover hover:text-fg hover:spring-snap",
              "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
            )}
          >
            <CloseGlyph width={10} height={10} />
          </button>
        </div>

        <div
          ref={ref}
          role="search"
          aria-label={label ?? words.label}
          data-slot="search-dock"
          data-dock-face=""
          data-theme={ground}
          data-open={open ? "" : undefined}
          data-listed={listed ? "" : undefined}
          inert={!open}
          onMouseDown={keepCaret}
          onBlur={(event) => {
            const to = event.relatedTarget;
            if (to instanceof Node && event.currentTarget.contains(to)) return;
            // Another window or tab took the focus: the dock is still where it was.
            if (!document.hasFocus()) return;
            close("focus-out", false);
          }}
          // A ground paints its box (`data-theme`); this one is only the frame of the rounded
          // surfaces inside, so it stays clear.
          className={cn(
            "pointer-events-auto dock-motion relative w-full bg-transparent",
            className,
          )}
          {...props}
        >
          <AutocompletePrimitive.Root
            inline
            open={open}
            items={shownGroups}
            filter={null}
            itemToStringValue={(suggestion: Suggestion) => suggestion.label}
            locale={locale}
            value={value.text}
            onValueChange={(text, details) => {
              // Taking a row writes nothing into the field by itself: the row decides.
              if (details.reason === "item-press" || details.reason === "escape-key") return;
              change({ ...value, text }, "input");
            }}
            onItemHighlighted={(suggestion: Suggestion | undefined) => {
              highlighted.current = suggestion;
            }}
            // A wash that travels needs a row to leave from: the pointer crossing a group's
            // label or the gap between rows would otherwise clear the highlight, and the wash
            // would vanish and reappear instead of gliding.
            keepHighlight={highlight === "travel"}
          >
            {suggestionsLook === "detached" && (
              <div
                data-slot="search-dock-sheet"
                data-open={listed ? "" : undefined}
                className={cn(
                  "absolute inset-x-0 bottom-full mb-2 rounded-xl bg-raised depth-dock text-fg",
                  "opacity-0 transition-[opacity,translate] spring-leave data-open:opacity-100 data-open:spring-settle",
                  "translate-y-(--motion-enter-offset) data-open:translate-y-0",
                  !listed && "invisible",
                )}
              >
                <Grow data-slot="search-dock-sheet-grow">{list}</Grow>
              </div>
            )}
            <Grow
              data-slot="search-dock-grow"
              data-morph-surface="dock"
              // It grows upward with the field held at its foot: what joins above is uncovered
              // from the top while the line being typed stays where the eye is.
              className="flex flex-col justify-end rounded-xl bg-raised depth-dock text-control text-fg"
            >
              {suggestionsLook === "attached" && (
                <div data-slot="search-dock-suggestions" hidden={!listed}>
                  {list}
                  <div aria-hidden className="mx-3 h-px bg-hairline" />
                </div>
              )}
              <div
                data-slot="search-dock-field"
                className="flex min-h-(--search-dock-field) items-center pr-1.5 pl-3.5"
              >
                <span
                  data-slot="search-dock-glyph"
                  className="grid shrink-0 place-items-center text-fg-muted *:col-start-1 *:row-start-1"
                >
                  <Icon
                    icon={Search01Icon}
                    size={16}
                    className={cn(
                      "transition-[opacity,scale] motion-reduce:scale-100",
                      busy
                        ? "scale-80 opacity-0 spring-leave"
                        : "scale-100 opacity-100 spring-settle",
                    )}
                  />
                  <Spinner
                    size={16}
                    className={cn(
                      "transition-[opacity,scale] motion-reduce:scale-100",
                      busy
                        ? "scale-100 opacity-100 spring-settle"
                        : "scale-80 opacity-0 spring-leave",
                    )}
                  />
                </span>
                <div
                  ref={chipsRow}
                  data-slot="search-dock-chips"
                  data-glide-box=""
                  data-live={live ? "" : undefined}
                  role={value.tokens.length > 0 ? "group" : undefined}
                  aria-label={value.tokens.length > 0 ? words.filters : undefined}
                  onKeyDown={onChipsKeyDown}
                  className={cn(
                    "flex min-w-0 flex-1 flex-wrap items-center gap-1 py-[calc((var(--search-dock-field)-1.375rem)/2)] pl-2.5",
                    glideRow,
                  )}
                >
                  {places.map((chipPlace) => {
                    const token = chipPlace.item;
                    const { name, value: shown } = tokenLabel(token, filters);
                    const own = placeProps(chipPlace, left);
                    return (
                      <span
                        key={chipPlace.key}
                        data-slot="chip-place"
                        data-glide={`chip:${chipPlace.key}`}
                        {...own}
                        onTransitionEnd={onFaded(own.onTransitionEnd)}
                        onTransitionCancel={onFaded(own.onTransitionCancel)}
                        className={placeInRow}
                      >
                        <Chip
                          data-slot="search-dock-chip"
                          variant="plug"
                          onRemove={() => removeChip(token, chipPlace.key)}
                          className="max-w-56"
                        >
                          {name !== undefined && (
                            <span className="font-normal text-fg-muted">{name} </span>
                          )}
                          {shown}
                        </Chip>
                      </span>
                    );
                  })}
                  <AutocompletePrimitive.Input
                    ref={input}
                    data-slot="search-dock-input"
                    // It moves with the chips before it.
                    data-glide="input"
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={
                      value.tokens.length > 0
                        ? undefined
                        : (placeholder ?? messages.searchDock.placeholder)
                    }
                    aria-label={placeholder ?? label ?? words.label}
                    aria-expanded={expanded}
                    aria-controls={expanded ? listId : undefined}
                    aria-description={
                      value.tokens.length > 0 ? words.filtersHint(value.tokens.length) : undefined
                    }
                    onKeyDown={onInputKeyDown}
                    className={cn(
                      "h-[1.375rem] min-w-24 flex-1 bg-transparent pr-1 text-control text-fg focus:outline-hidden",
                      "placeholder:text-fg-muted placeholder:italic pointer-coarse:text-base",
                      // Alone in the field its text starts where the chips would. Told by the
                      // filters, not by its place: a chip that leaves stands before it until it
                      // has faded, and the text would move after the glide had settled.
                      value.tokens.length === 0 ? "pl-0" : "pl-1",
                      // Positioned where a finger's targets are, and later than the chips: where
                      // a chip's cross reaches its target into the words, the words win, so a
                      // tap at their start puts the caret there instead of taking the filter
                      // away. Not at a fine pointer, where positioned it is drawn a little
                      // differently (touch.css).
                      "in-data-[pointer=coarse]:relative pointer-coarse:relative",
                      glideAlong,
                    )}
                  />
                  <GlideFrame glide={chipsGlide} change={placesChange(places, { leaving: true })} />
                </div>
                <p
                  data-slot="search-dock-count"
                  // Said when it changes, politely: the count is the news here. It stands empty
                  // before there is one: a status that only arrives with its words is not read.
                  aria-live="polite"
                  aria-atomic="true"
                  className={cn(
                    "flex shrink-0 items-center gap-1 pr-1.5 pl-2 text-sm whitespace-nowrap text-fg-muted tabular-nums",
                    "transition-opacity motion-reduce:transition-none",
                    counted ? "opacity-100 spring-settle" : "opacity-0 spring-leave",
                  )}
                >
                  {counted || lastCount > 0 ? (
                    <>
                      <RollingNumber key={arrivals} value={lastCount} className="text-fg-body" />
                      <span>{words.found(lastCount)}</span>
                    </>
                  ) : null}
                </p>
                <span
                  data-slot="search-dock-end"
                  className="grid shrink-0 items-center justify-items-end *:col-start-1 *:row-start-1"
                >
                  <span
                    data-slot="search-dock-escape"
                    aria-hidden
                    className={cn(
                      "flex pr-1.5 transition-[opacity,scale] motion-reduce:scale-100 pointer-coarse:hidden",
                      value.text !== ""
                        ? "scale-92 opacity-0 spring-snap"
                        : "scale-100 opacity-100 spring-seat",
                    )}
                  >
                    <Shortcut keys="esc" />
                  </span>
                  <button
                    type="button"
                    data-slot="search-dock-clear"
                    aria-label={words.clearText}
                    inert={value.text === ""}
                    onClick={() => {
                      change({ ...value, text: "" }, "clear");
                      input.current?.focus({ preventScroll: true });
                    }}
                    className={cn(
                      "touch-target relative flex size-7 items-center justify-center rounded-md text-fg-muted",
                      "transition-[opacity,scale,color,background-color] hover:bg-hover hover:text-fg motion-reduce:scale-100",
                      "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
                      value.text !== ""
                        ? "scale-100 opacity-100 spring-settle"
                        : "pointer-events-none scale-80 opacity-0 spring-leave",
                    )}
                  >
                    <CloseGlyph />
                  </button>
                </span>
              </div>
              {quickFilters.length > 0 && (
                <QuickFilters
                  quickFilters={quickFilters}
                  tokens={value.tokens}
                  filters={filters}
                  label={words.quickFilters}
                  onToggle={(token) =>
                    change(
                      { ...value, tokens: toggleToken(value.tokens, token, filters) },
                      value.tokens.some((each) => tokenKey(each) === tokenKey(token))
                        ? "token-remove"
                        : "token-add",
                    )
                  }
                />
              )}
            </Grow>
          </AutocompletePrimitive.Root>
        </div>
      </div>
    </div>
  );
  if (!inColumn) return docked;
  return (
    <>
      {docked}
      <div ref={room} aria-hidden data-slot="search-dock-room" className={dockRoom} />
    </>
  );
}

function SuggestionRow({
  suggestion,
  query,
  m,
  filters,
  travel,
  onTake,
}: {
  suggestion: Suggestion;
  query: string;
  m: Matcher;
  filters: readonly SearchDockFilter[];
  travel: boolean;
  onTake: () => void;
}) {
  const icon = rowIcon(suggestion);
  const thumb = suggestion.kind === "item" ? suggestion.item.thumb : undefined;
  const hint = suggestion.kind === "filter" ? "tab" : "enter";
  return (
    <AutocompletePrimitive.Item
      value={suggestion}
      onClick={onTake}
      data-slot="search-dock-item"
      data-kind={suggestion.kind}
      className={cn(
        listItem,
        "group/row relative min-h-(--control-md) scroll-my-1",
        // The travelling wash stands under the row; until it has taken over, the row wears it.
        travel && "in-data-placed:data-highlighted:bg-transparent",
      )}
    >
      {thumb ? (
        <FileThumb
          kind={thumb.kind}
          src={thumb.src}
          name={thumb.name}
          type={thumb.type}
          size="sm"
          fit="cover"
          selectable={false}
          // Centred on the symbols' column, over the row's padding and the gap, so its label
          // starts where every other row's does and the row keeps its height. In forced colours
          // a highlighted row paints its own colours (`listItem`) and its symbol turns
          // HighlightText, which the well's authored colour would hide: the well goes there, so
          // the symbol stands on Highlight as the other rows' symbols do.
          className="-mx-1 forced-colors:in-data-highlighted:**:data-[slot=file-thumb-picture]:bg-transparent"
        />
      ) : icon ? (
        <Icon
          icon={icon}
          size={16}
          className="text-fg-muted transition-colors spring-seat group-data-highlighted/row:text-fg group-data-highlighted/row:spring-snap"
        />
      ) : (
        <span aria-hidden className="size-4 shrink-0" />
      )}
      <span className="flex min-w-0 flex-1 items-baseline gap-1.5 overflow-hidden text-fg-body">
        {suggestion.kind === "option" && (
          <span className="shrink-0 text-fg-muted">{suggestion.filter.label}</span>
        )}
        {suggestion.kind === "item" && suggestion.item.prefix && (
          <span className="min-w-0 truncate text-fg-muted">{suggestion.item.prefix}</span>
        )}
        <span
          lang={suggestion.kind === "item" ? suggestion.item.lang : undefined}
          className="min-w-0 truncate"
        >
          <Marked text={suggestion.label} query={query} m={m} />
          {suggestion.kind === "filter" && <span className="text-fg-muted">:</span>}
        </span>
        {suggestion.kind === "recent" && suggestion.recent.tokens.length > 0 && (
          <span className="min-w-0 truncate text-sm text-fg-muted">
            {suggestion.recent.tokens.map((token) => tokenText(token, filters)).join(" · ")}
          </span>
        )}
      </span>
      {suggestion.kind === "item" && suggestion.item.detail !== undefined && (
        // In the highlighted row the action takes its place on the screen only: the row is what a
        // screen reader says just then, and it says its second fact as well.
        <span className="ml-auto shrink-0 pl-3 text-sm whitespace-nowrap text-fg-muted tabular-nums not-pointer-coarse:group-data-highlighted/row:sr-only">
          {suggestion.item.detail}
        </span>
      )}
      <span
        data-slot="search-dock-item-action"
        aria-hidden
        className="ml-auto hidden shrink-0 items-center gap-1.5 pl-3 text-sm text-fg-muted group-data-highlighted/row:flex pointer-coarse:hidden!"
      >
        {suggestion.kind === "item" && suggestion.item.action}
        <Shortcut keys={hint} />
      </span>
    </AutocompletePrimitive.Item>
  );
}

function QuickFilters({
  quickFilters,
  tokens,
  filters,
  label,
  onToggle,
}: {
  quickFilters: readonly SearchDockToken[];
  tokens: readonly SearchDockToken[];
  filters: readonly SearchDockFilter[];
  label: string;
  onToggle: (token: SearchDockToken) => void;
}) {
  const on = quickFilters
    .filter((token) => tokens.some((each) => tokenKey(each) === tokenKey(token)))
    .map(tokenKey);
  return (
    <>
      {/* Inset as the line above the field is: the dock's edge alone runs to its corners. */}
      <div aria-hidden className="mx-3 h-px bg-hairline" />
      <ToggleGroupPrimitive
        multiple
        value={on}
        aria-label={label}
        data-slot="search-dock-quick"
        // The chips wrap, and a target reaches 7px into the line above, where a later chip
        // would take the press on the face of the one above it. Where a finger's targets are,
        // the row is a layer of its own with the targets under the chips, and every face takes
        // its own press (`touch-row`, touch.css). Without that layer the targets would fall
        // through to the dock's (its `translate` makes one), under its raised face, and take no
        // press at all. Nothing of it at a fine pointer, where it would change how the chips
        // are drawn.
        className="touch-row flex flex-wrap items-center gap-1 px-2 py-1.5"
      >
        {quickFilters.map((token) => {
          const key = tokenKey(token);
          return (
            <TogglePrimitive
              key={key}
              value={key}
              data-slot="search-dock-quick-filter"
              onPressedChange={() => onToggle(token)}
              // A press keeps the caret in the field: the dock stays open and typing goes on.
              onMouseDown={(event) => event.preventDefault()}
              className={cn(
                chipShape,
                // 22px tall: a finger's 44px around it, laid under the chips by the row, which
                // also positions the chip where the targets are (above).
                "touch-target",
                "cursor-default gap-1.5 text-fg-body transition-[background-color,color,box-shadow] spring-seat select-none",
                "hover:bg-hover hover:text-fg hover:spring-snap",
                "data-pressed:bg-surface data-pressed:depth-plug data-pressed:text-fg",
                "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
              )}
            >
              <span
                aria-hidden
                className="size-1.5 rounded-full bg-current opacity-35 transition-[opacity,scale] spring-seat in-data-pressed:scale-125 in-data-pressed:bg-accent in-data-pressed:opacity-100"
              />
              {tokenText(token, filters)}
            </TogglePrimitive>
          );
        })}
      </ToggleGroupPrimitive>
    </>
  );
}
