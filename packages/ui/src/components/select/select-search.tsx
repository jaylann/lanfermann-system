"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Search01Icon } from "@hugeicons/core-free-icons";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Grow } from "@/components/grow/grow";
import { Icon } from "@/components/icon/icon";
import { fieldText } from "@/internal/field";
import { CloseGlyph } from "@/internal/glyphs";
import { listScroll } from "@/internal/popup";
import { cn } from "@/lib/cn";
import { useLocale, useProvidedTag } from "@/locale/locale";

/*
 * The search in a select's sheet (`<Select search>`), on Base UI's filterable select. Base UI
 * calls that part a preview: it may change in a minor version. So nothing of it shows in the
 * kit's props (no query, no filter, no mark, and none of its types): what is built here can
 * be replaced behind `search`, `searchLabel`, `searchPlaceholder` and `empty`.
 *
 * One rule for the sheet: the search stands at the key. Opened downwards it is the sheet's
 * first line, opened upwards its last, so the typed words stay beside the key that was pressed
 * while the list grows and shrinks on the far side of them.
 */

type Side = NonNullable<SelectPrimitive.Positioner.Props["side"]>;

type Search = {
  /** What is typed. */
  query: string;
  /** Whether the text went because a row was taken with it (several can be chosen). */
  taken: boolean;
  open: boolean;
  /** The side the sheet has taken, held until it has faded out. `null` while it has none. */
  side: Side | null;
  holdSide: (side: Side) => void;
};

/** Set inside a `<Select search>`. */
const SearchContext = createContext<Search | null>(null);

const useSelectSearch = () => useContext(SearchContext);

type OpenWith = (trigger: HTMLElement, letter: string) => void;

/** On its own, so that the trigger and the rows are not drawn again with every letter. */
const OpenWithContext = createContext<OpenWith | null>(null);

/** Whether the select is one that is searched, for a part that needs no more than that. */
export const useIsSearched = () => useContext(OpenWithContext) !== null;

/** Base UI's root, made one that is searched. */
export function SelectSearchRoot<Value, Multiple extends boolean | undefined = false>({
  onOpenChange,
  onOpenChangeComplete,
  ...props
}: SelectPrimitive.Root.Props<Value, Multiple>) {
  const locale = useProvidedTag();
  // As a `Combobox` compares: letters by their base, so "gart" finds "Gärtnerei". The German
  // search collation, Base UI's default, keeps "ä" apart from "a".
  const { contains } = SelectPrimitive.useFilter({ locale, usage: "sort", sensitivity: "base" });
  const [query, setQuery] = useState("");
  const [taken, setTaken] = useState(false);
  const [ownOpen, setOwnOpen] = useState(props.defaultOpen ?? false);
  const open = props.open ?? ownOpen;
  const [side, holdSide] = useState<Side | null>(null);
  const letter = useRef("");
  // Through a press of the trigger, as Enter on it is one: Base UI opens the sheet itself, and
  // a caller who holds `open` or refuses it is asked as always.
  const openWith = useCallback<OpenWith>((trigger, typed) => {
    letter.current = typed;
    trigger.click();
    letter.current = "";
  }, []);
  const search = useMemo(
    () => ({ query, taken, open, side, holdSide }),
    [query, taken, open, side],
  );
  return (
    <OpenWithContext value={openWith}>
      <SearchContext value={search}>
        <SelectPrimitive.FilterProvider
          // A row is always marked, also once the pointer has left the list, so Enter always
          // has something to take.
          autoHighlight="always"
          filter={contains}
          value={query}
          onValueChange={(next, event) => {
            setQuery(next);
            setTaken(event.isItemPress === true);
          }}
        >
          <SelectPrimitive.Root
            {...props}
            onOpenChange={(next, event) => {
              onOpenChange?.(next, event);
              if (event.isCanceled) return;
              setOwnOpen(next);
              if (next) setQuery(letter.current);
            }}
            onOpenChangeComplete={(next) => {
              onOpenChangeComplete?.(next);
              if (!next) holdSide(null);
            }}
          />
        </SelectPrimitive.FilterProvider>
      </SearchContext>
    </OpenWithContext>
  );
}

type TriggerKeyDown = NonNullable<SelectPrimitive.Trigger.Props["onKeyDown"]>;

/**
 * What a key pressed on the trigger does. On a closed select Base UI chooses the first option
 * that starts with the letter, and with the next letter another one. In a list too long to scan
 * that is a choice nobody has seen, made by whoever goes on writing with the focus still on the
 * key. So where the select is searched, a letter opens the sheet with that letter typed, and
 * chooses nothing. A plain select keeps Base UI's way.
 */
export function useTriggerKeys(own: TriggerKeyDown | undefined): TriggerKeyDown | undefined {
  const openWith = useContext(OpenWithContext);
  if (!openWith) return own;
  return (event) => {
    own?.(event);
    if (event.defaultPrevented) return;
    const trigger = event.currentTarget;
    if (trigger.getAttribute("aria-expanded") === "true") return;
    // One character, and not the space that presses the key. A command (⌘C) is not text.
    if (event.key.length !== 1 || event.key === " ") return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventBaseUIHandler();
    event.preventDefault();
    openWith(trigger, event.key);
  };
}

/**
 * How the sheet is placed. It takes its side as it opens and keeps it: with the few rows that
 * are left while something is typed there would be room on the other side too, and the sheet
 * would jump across the key. Above the key its box is then as tall as the room there, with the
 * sheet at its foot, so the search keeps its pixel while the list changes its height. The free
 * room lets a press through: it closes the sheet, as anywhere outside of it.
 */
export function useSearchPlacement(
  side: Side | undefined,
): Pick<SelectPrimitive.Positioner.Props, "side" | "collisionAvoidance"> & { className?: string } {
  const search = useSelectSearch();
  if (!search) return { side };
  const box = "pointer-events-none flex flex-col *:pointer-events-auto data-[side=top]:justify-end";
  if (search.side === null) return { side, className: box };
  return {
    side: search.side,
    collisionAvoidance: { side: "none", align: "shift", fallbackAxisSide: "none" },
    className: cn(box, "data-[side=top]:min-h-(--available-height)"),
  };
}

/** Scrolls the list so that the row stands in its middle. */
function toMiddle(list: HTMLElement, row: HTMLElement) {
  const view = list.getBoundingClientRect();
  const at = row.getBoundingClientRect();
  list.scrollTop += at.top - view.top - (view.height - at.height) / 2;
}

export type SelectSearchSheetProps = {
  label: string | undefined;
  placeholder: string | undefined;
  empty: ReactNode;
  children: ReactNode;
};

/** What stands in the sheet of a select that is searched: the search, and the list. */
export function SelectSearchSheet({ label, placeholder, empty, children }: SelectSearchSheetProps) {
  const { messages } = useLocale();
  const words = messages.select;
  const line = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useSelectSearch();
  const query = search?.query ?? "";
  const open = search?.open ?? false;
  const taken = search?.taken ?? false;
  const holdSide = search?.holdSide;
  /** What was typed before the last change. */
  const before = useRef(query);

  // Once the open sheet has its place: it holds the side it took, and its list stands with the
  // chosen row in the middle, as a `SectionSelect`'s does.
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const placed = () => {
      const box = line.current?.closest<HTMLElement>('[data-slot="select-positioner"]');
      // Base UI keeps it unseen until it has found the side with room.
      if (box?.style.opacity === "0") {
        frame = requestAnimationFrame(placed);
        return;
      }
      if (box?.dataset.side) holdSide?.(box.dataset.side as Side);
      const chosen = list.current?.querySelector<HTMLElement>("[data-selected]");
      if (list.current && chosen && before.current === "") toMiddle(list.current, chosen);
    };
    frame = requestAnimationFrame(placed);
    return () => cancelAnimationFrame(frame);
  }, [open, holdSide]);

  /*
   * With every letter typed the list stands at its first match. Once the text is gone the whole
   * list is back, and Base UI marks its first row: the chosen one is pointed at instead, in the
   * middle, so that Enter still changes nothing. (A pointer moving onto a row is how Base UI sets
   * the mark, and it has no prop for it; `Command` does the same.) Where a row was just taken out
   * of several, Base UI's mark is on that row, and stays.
   */
  useLayoutEffect(() => {
    const wasTyped = before.current !== "";
    before.current = query;
    const element = list.current;
    if (!open || !element) return;
    if (query !== "") element.scrollTop = 0;
    if (query !== "" || !wasTyped) return;
    // After this commit, and before it is painted: Base UI numbers the rows of a new list in a
    // commit of its own.
    queueMicrotask(() => {
      const row = element.querySelector<HTMLElement>(
        taken ? "[data-highlighted]" : "[data-selected]",
      );
      if (!row) return;
      toMiddle(element, row);
      if (taken) return;
      // WebKit takes a pointer to have moved only if the event says by how much.
      row.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, movementX: 1 }));
    });
  }, [open, query, taken]);

  return (
    <>
      <div
        ref={line}
        data-slot="select-search"
        className={cn(
          // The symbol stands where the rows' pictures and words start (the list's 4px and a
          // row's 10px), and the cross over the rows' discs.
          "flex h-(--control-lg) shrink-0 items-center gap-2.5 border-b border-hairline pr-2 pl-3.5",
          "group-data-[side=top]/sheet:order-1 group-data-[side=top]/sheet:border-t group-data-[side=top]/sheet:border-b-0",
        )}
      >
        <Icon icon={Search01Icon} size={16} className="shrink-0 text-fg-muted" />
        <SelectPrimitive.Input
          data-slot="select-search-input"
          aria-label={label ?? words.search}
          placeholder={placeholder ?? words.searchPlaceholder}
          enterKeyHint="done"
          autoComplete="off"
          spellCheck={false}
          className={cn(
            // The caret says that it is typed into. In forced colours its ring stands inside the
            // line, clear of the sheet's edge, and of the first letter by the 4px before it.
            "-ml-1 h-full min-w-0 flex-1 bg-transparent pl-1 text-control text-fg focus:outline-hidden focus:-outline-offset-2",
            fieldText,
          )}
        />
        <SelectPrimitive.Clear
          data-slot="select-search-clear"
          className={cn(
            "touch-target relative flex size-7 shrink-0 items-center justify-center rounded-md text-fg-muted select-none hover:bg-hover hover:text-fg",
            // It comes and goes as the cross of a `Combobox` does.
            "transition-[opacity,scale] spring-snap data-starting-style:scale-75 data-starting-style:opacity-0 motion-reduce:data-starting-style:scale-100",
            "data-ending-style:opacity-0 data-ending-style:spring-leave",
          )}
        >
          <CloseGlyph />
        </SelectPrimitive.Clear>
      </div>
      <Grow data-slot="select-list-grow">
        {/* Stays mounted, so a screen reader hears it; it only takes room when it speaks. */}
        <SelectPrimitive.Empty
          data-slot="select-empty"
          className="text-control text-fg-muted not-empty:px-3.5 not-empty:py-2.5"
        >
          {empty ?? words.empty}
        </SelectPrimitive.Empty>
        <SelectPrimitive.List
          ref={list}
          data-slot="select-list"
          aria-label={words.list}
          className={cn(
            listScroll,
            // 20rem of rows and the padding around them, and never past the room beside the key.
            "max-h-[min(20.5rem,calc(var(--available-height)-var(--control-lg)))] p-1 outline-none",
            // Nothing found: the words stand alone.
            "not-has-[[role=option]]:hidden",
            // A rule between rows that are written out means nothing among what was found.
            query !== "" && "**:data-[slot=select-separator]:hidden",
          )}
        >
          {children}
        </SelectPrimitive.List>
      </Grow>
    </>
  );
}

/**
 * The face of a searched sheet, over `listSheet`; the line and the list bring their own padding.
 * As wide whatever is found: rows that come and go do not move its edge. It clips, so a marked
 * row that is scrolled half under the edge does not poke out of the round corner.
 */
export const searchSheet =
  "group/sheet flex w-72 max-w-(--available-width) min-w-(--anchor-width) flex-col overflow-hidden p-0";
