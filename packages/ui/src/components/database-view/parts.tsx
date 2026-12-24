"use client";

import {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { Avatar, AvatarImage } from "@/components/avatar/avatar";
import { EditableName } from "@/components/editable-name/editable-name";
import { Rating } from "@/components/rating/rating";
import { type ItemBox, useSelection } from "@/components/selection/use-selection";
import { TickGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";
import type { Messages } from "@/locale/messages";

import { mayCreate } from "./abilities";
import {
  type DatabaseDraft,
  itemOfPlace,
  useDatabaseView,
  useRecordWords,
} from "./database-view-context";
import { BandDot } from "./database-view-value";
import {
  bandsOf,
  type DatabaseSection,
  type DatabaseSectionHead,
  type KeyedUnknown,
  NO_BAND,
  NO_VALUE,
  optionById,
  personById,
  starsOf,
  starsOrder,
  unknownWordOf,
} from "./model";
import { OptionChip, type OptionChipLook } from "./option-chip";
import type {
  DatabaseGroup,
  DatabaseItem,
  DatabaseNumberProperty,
  DatabaseProperty,
  DatabaseRatingProperty,
  DatabaseSort,
} from "./types";

/**
 * What the root of a `Menu` in a DatabaseView takes. A modal menu lays a backdrop over the page
 * that takes a press only to close itself, so among the view's many menu keys the next one
 * wanted a second press. Not modal, a press outside closes the open menu and also does what it
 * does where it lands (DESIGN.md, DatabaseView); Escape and the focus's way back stay the same.
 *
 * Left out: the menus of the bar of what is chosen (`DatabaseViewSelectionBar`) stay modal. The
 * bar is there only for what is chosen, and a press beside its menus meant to close one would
 * throw that away (a row pressed chooses that row alone, a tap on a phone opens it) or act at
 * once („Löschen“ in the same bar). A `ContextMenu` is always modal in Base UI and takes no such
 * prop.
 */
export const nonModal = { modal: false } as const;

/**
 * The `lang` of a record's title wherever it is drawn: its own language, or nothing while it has
 * no title (the stand-in „Ohne Titel“ is the page's word). The field that renames it takes
 * `titleLang` as it is: `EditableName` leaves an empty field in the page's language itself.
 */
export function titleLangOf(item: DatabaseItem): string | undefined {
  return item.title === "" ? undefined : item.titleLang;
}

/**
 * What a group is called, in words: its option's, its person's, „4 Sterne“, its band's, the word
 * for a number nobody knows, or „Ohne Angabe“. `property` is the one the view is grouped by.
 */
export function sectionName(
  { key, group, unknown }: DatabaseSectionHead,
  property: DatabaseProperty | undefined,
  messages: GroupWords,
): string {
  if (unknown !== undefined) return unknown;
  return property && group && group.value !== null
    ? keyName(property, key, messages)
    : messages.databaseView.noValue;
}

/** The words a group or a filter's value is named with. */
export type GroupWords = Pick<Messages, "databaseView" | "bands">;

/**
 * What a group or a filter's value is called by its key alone: its option's, its person's, its
 * band's (the band's own word, else its tone's) or „4 Sterne“. The key itself where the property no
 * longer has it. The word of a number nobody knows by its `id` is the records' to say (`unknowns`);
 * where none has it, the `id` stands there (not while they are on their way: `unnamed`).
 */
export function keyName(
  property: DatabaseProperty,
  key: string,
  messages: GroupWords,
  unknowns: readonly KeyedUnknown[] = [],
): string {
  const words = messages.databaseView;
  if (property.type === "rating" && key !== "" && !Number.isNaN(Number(key))) {
    return words.stars(Number(key));
  }
  if (property.type === "number") {
    const bands = bandsOf(property);
    const band = bands.find((entry) => entry.key === key)?.band;
    if (band) return band.label ?? messages.bands[band.tone];
    if (key === NO_BAND) return bands.length > 0 ? words.noBand : words.known;
    return unknowns.find((entry) => entry.key === key)?.word ?? unknownWordOf(key) ?? key;
  }
  return optionById(property, key)?.label ?? personById(property, key)?.name ?? key;
}

/**
 * A number of stars as a choice in a menu and as a group's name: the row of stars itself. It is
 * said as „4 Sterne“, what is asked for, not „4 von 5 Sternen“, what somebody gave.
 */
export function StarCount({ count, max }: { count: number; max: number }) {
  const { messages } = useLocale();
  return <Rating value={count} max={max} label={messages.databaseView.stars(count)} />;
}

/**
 * A number's group as a choice in the filter: the dot its numbers have in their cells, and its
 * word. What has no dot keeps its place empty beside the bands, so that the words stand in a line.
 */
export function BandChoice({
  section,
  property,
}: {
  section: DatabaseSectionHead;
  property: DatabaseNumberProperty;
}) {
  const { messages } = useLocale();
  const { key, band, unknown } = section;
  return (
    <span className="flex min-w-0 items-center gap-2">
      {band && band.tone !== "neutral" ? (
        <BandDot tone={band.tone} />
      ) : (
        bandsOf(property).length > 0 && <span aria-hidden className="size-1.5 shrink-0" />
      )}
      <span
        className={cn(
          "truncate",
          (unknown !== undefined || key === NO_VALUE) && "text-fg-muted",
          unknown !== undefined && "italic",
        )}
      >
        {sectionName(section, property, messages)}
      </span>
    </span>
  );
}

/** What a record can be moved to or filtered by, drawn as it stands in a menu. */
type GroupChoice = { id: string; label: ReactNode };

/**
 * The numbers of stars one can choose, each drawn as it stands in a menu: the most first, or the
 * fewest (`asc`) where the menu stands for groups that go that way.
 */
export function starChoices(
  property: DatabaseRatingProperty,
  order: DatabaseSort["direction"] = "desc",
): GroupChoice[] {
  const max = starsOf(property);
  return Array.from({ length: max }, (_, index) => (order === "asc" ? index + 1 : max - index)).map(
    (count) => ({
      id: String(count),
      label: <StarCount count={count} max={max} />,
    }),
  );
}

/**
 * The groups a record can be moved to by a menu: a property's options, people or stars, in the
 * order the groups have in a view with this `sort`.
 */
export function groupChoices(
  property: DatabaseProperty,
  look: OptionChipLook,
  sort: DatabaseSort | null | undefined,
): GroupChoice[] {
  if ("options" in property) {
    return property.options.map((option) => ({
      id: option.id,
      label: <OptionChip option={option} look={look} />,
    }));
  }
  if (property.type === "person") {
    return property.people.map((person) => ({ id: person.id, label: person.name }));
  }
  return property.type === "rating" ? starChoices(property, starsOrder(property, sort)) : [];
}

/**
 * A group's name as it heads its rows or its column: the option's chip, a person's face, a row
 * of stars, a band's dot (none for a neutral one, as in a cell) and word, and in italics the word for a number nobody knows.
 *
 * In a header narrower than its parts the name gives way and is cut with an ellipsis, so the
 * count and the keys after it stay inside the list or the column. (A chip among a record's
 * values keeps its width; here it may shrink.)
 */
export function GroupName({ section }: { section: DatabaseSection }) {
  const { look, groupProperty } = useDatabaseView("GroupName");
  const { messages } = useLocale();
  if (section.option) {
    return <OptionChip option={section.option} look={look.chips} className="shrink" />;
  }
  if (section.person) {
    return (
      <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-fg">
        <Avatar size="sm" name={section.person.name} className="size-5 text-[0.5625rem]">
          {section.person.src ? <AvatarImage src={section.person.src} alt="" /> : undefined}
        </Avatar>
        <span className="truncate">{section.person.name}</span>
      </span>
    );
  }
  if (section.stars) return <StarCount {...section.stars} />;
  const name = sectionName(section, groupProperty, messages);
  if (section.band) {
    return (
      <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-fg">
        {section.band.tone !== "neutral" && <BandDot tone={section.band.tone} />}
        <span className="truncate">{name}</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "min-w-0 truncate text-sm font-medium text-fg-muted",
        section.unknown !== undefined && "italic",
      )}
    >
      {name}
    </span>
  );
}

/**
 * The selection's mark on a row or a card: the checkbox's own socket, which takes the accent
 * plug and its tick when the record is chosen. A press on it adds the record to what is chosen
 * or takes it away (`data-selection-toggle`). It shows under the pointer, with the keyboard on
 * the record, and while anything is chosen; where the record has a symbol, the mark takes its
 * place then.
 */
export function ItemMark({ icon, scope }: { icon?: ReactNode; scope: "row" | "card" }) {
  const shown =
    scope === "row"
      ? "group-hover/row:opacity-100 group-focus-visible/row:opacity-100 group-data-selected/row:opacity-100 group-data-popup-open/row:opacity-100 group-data-[choosing]/view:opacity-100"
      : "group-hover/card:opacity-100 group-focus-visible/card:opacity-100 group-data-selected/card:opacity-100 group-data-popup-open/card:opacity-100 group-data-[choosing]/view:opacity-100";
  const hides =
    scope === "row"
      ? "group-hover/row:opacity-0 group-focus-visible/row:opacity-0 group-data-selected/row:opacity-0 group-data-popup-open/row:opacity-0 group-data-[choosing]/view:opacity-0"
      : "group-hover/card:opacity-0 group-focus-visible/card:opacity-0 group-data-selected/card:opacity-0 group-data-popup-open/card:opacity-0 group-data-[choosing]/view:opacity-0";
  const chosen =
    scope === "row"
      ? "group-data-selected/row:bg-accent group-data-selected/row:depth-plug group-data-selected/row:depth-tone-accent"
      : "group-data-selected/card:bg-accent group-data-selected/card:depth-plug group-data-selected/card:depth-tone-accent";
  const tick =
    scope === "row"
      ? "group-data-selected/row:opacity-100 group-data-selected/row:[stroke-dashoffset:0]"
      : "group-data-selected/card:opacity-100 group-data-selected/card:[stroke-dashoffset:0]";
  return (
    <span className="relative flex size-(--check-size) shrink-0 items-center justify-center">
      {icon !== undefined && (
        <span
          aria-hidden
          className={cn(
            "flex items-center justify-center text-fg-muted transition-opacity spring-snap",
            hides,
          )}
        >
          {icon}
        </span>
      )}
      <span
        aria-hidden
        data-slot="database-view-mark-toggle"
        data-selection-toggle=""
        className={cn(
          "touch-target absolute inset-0 flex items-center justify-center rounded-xs bg-surface text-on-accent opacity-0 depth-socket",
          "[transition:opacity_var(--transition-duration-spring-snap)_var(--ease-spring-snap),box-shadow_var(--transition-duration-spring-seat)_var(--ease-spring-seat),background-color_var(--transition-duration-spring-seat)_var(--ease-spring-seat)]",
          shown,
          chosen,
        )}
      >
        <TickGlyph
          className={cn(
            "opacity-0 transition-[stroke-dashoffset,opacity] spring-snap [stroke-dasharray:1] [stroke-dashoffset:1]",
            tick,
          )}
        />
      </span>
    </span>
  );
}

/**
 * The unread mark's own place, before a row's mark (a card stands its dot before its title, only
 * where unread): a small dot in the accent where the record is unread, the same room left empty
 * where it is read, so the marks after it line up. It stands apart from the symbol and the selection's checkbox, which take
 * turns in their place, so it stays while records are chosen. Only drawn while the view marks
 * unread at all (`marksUnread`). The dot never says it alone: the title's weight and the word
 * for assistive tech (`UnreadWord`) do as well.
 */
export function UnreadMark({ unread }: { unread: boolean }) {
  const { marksUnread } = useDatabaseView("UnreadMark");
  if (!marksUnread) return null;
  return (
    <span
      aria-hidden
      data-slot="database-view-unread"
      data-unread={unread ? "" : undefined}
      // 6px, and 6px to what follows in a row's 10px gap.
      className="-me-1 flex w-1.5 shrink-0 items-center justify-center"
    >
      {unread && <UnreadDot />}
    </span>
  );
}

/** The unread dot itself: 6px in the accent, the text's colour in forced colours. */
export function UnreadDot() {
  return <span className="size-1.5 rounded-full bg-accent forced-colors:bg-[CanvasText]" />;
}

/**
 * A card's title is medium, except a read one in a view that marks unread, which is regular, so
 * the unread ones stand out by their weight, as rows' titles do.
 */
export function cardTitleWeight(item: { unread?: boolean }, marksUnread: boolean): string {
  return marksUnread && item.unread !== true ? "font-normal" : "font-medium";
}

/**
 * How a row or a card is named: by its title element (`titleId`), which carries the title's
 * language (a string would be read in the page's), and an unread one by „Ungelesen“ first
 * (`UnreadWord` with `unreadId`, beside the title, so the title's `lang` does not take it in).
 * While the title is being changed the field takes its place, and the record is named by its
 * title as written. Spread `nameProps` on the row or card.
 */
export function useRecordName(item: { title: string; unread?: boolean }, renaming: boolean) {
  const words = useRecordWords();
  const titleId = useId();
  const unreadId = useId();
  const unread = item.unread === true;
  return {
    unread,
    titleId,
    unreadId,
    nameProps: {
      "data-unread": unread ? "" : undefined,
      "aria-label": renaming ? item.title || words.untitled : undefined,
      "aria-labelledby": renaming ? undefined : unread ? `${unreadId} ${titleId}` : titleId,
    },
  };
}

/**
 * The keys of a row that show with it (the ⋯ key, the quick keys before it): their opacity is
 * the row's `--row-keys`, which goes to 1 on `snap` under the pointer, while the row has the
 * keyboard's focus and while one of its menus is open (`row-keys.css`), and a key the keyboard
 * reached shows at once.
 */
export const rowKeyShown = "opacity-(--row-keys) focus-visible:opacity-100";

/**
 * A quick key's opacity, on the same `--row-keys` as ⋯: it comes in the movement's second half,
 * once what lies under it has gone (its mask takes the first half), and leaves in the first, so
 * the key and the date under it never stand over each other (`row-keys.css`).
 */
export const rowQuickKeyShown = "opacity-[calc(2*var(--row-keys)-1)] focus-visible:opacity-100";

/**
 * „Ungelesen“ right before an unread record's title, for assistive tech only. It stands beside
 * the title's element, not in it, since the title may carry a `lang` of its own.
 */
export function UnreadWord({ unread, id }: { unread: boolean; id: string }) {
  const { messages } = useLocale();
  return unread ? (
    <span id={id} className="sr-only">{`${messages.databaseView.unread}, `}</span>
  ) : null;
}

export type DraftFieldProps = {
  section: string;
  group: DatabaseGroup | null;
  /** The records of the section as they are shown, without the draft. */
  sectionIds: readonly string[];
  index: number;
  /** A card's title wraps; a row's stays one line. */
  multiline?: boolean;
  className?: string;
};

/**
 * Where a draft goes on once its field closes: to `next`, where the page still takes a new record
 * in `group`, else nowhere. The page is asked as it stands then, with the record just made among
 * its own (a limit it has reached), not as it stood when the field was drawn.
 */
export function useNextDraft(group: DatabaseGroup | null): (next: DatabaseDraft | null) => void {
  const { can, setDraft } = useDatabaseView("DraftField");
  const latest = useRef(can);
  useLayoutEffect(() => {
    latest.current = can;
  }, [can]);
  return (next) => setDraft(next && mayCreate(latest.current, group) ? next : null);
}

/** A box around a field, and how far it was scrolled. */
type Scrolled = { box: Element; left: number; top: number };

/**
 * Takes the reader back where they were when a new record is given up from the keyboard: „Neu“ may
 * open its field a long way off (in a view by a rating, in the last group), and the focus would be
 * left on nothing down there. The page goes back to where it was scrolled, and the focus to the key
 * that was pressed.
 *
 * It stands before the field, whose focus scrolls what is around it: its effect runs first.
 */
function DraftHome({ givenUp }: { givenUp: RefObject<boolean> }) {
  const place = useRef<HTMLSpanElement>(null);
  const start = useRef<{ key: Element | null; around: Scrolled[] } | null>(null);
  useLayoutEffect(() => {
    if (start.current) return;
    const around: Scrolled[] = [];
    for (let box = place.current?.parentElement; box; box = box.parentElement) {
      around.push({ box, left: box.scrollLeft, top: box.scrollTop });
    }
    start.current = { key: document.activeElement, around };
  }, []);
  // As an effect, whose end comes once the field has left the page.
  useEffect(
    () => () => {
      if (!givenUp.current || !start.current) return;
      const { key, around } = start.current;
      for (const { box, left, top } of around) box.scrollTo({ left, top, behavior: "instant" });
      if (key instanceof HTMLElement && document.activeElement === document.body) {
        key.focus({ preventScroll: true });
      }
    },
    [givenUp],
  );
  return <span ref={place} hidden />;
}

/**
 * The title field of a record that is being written into a group. Enter makes it and opens the
 * next field right under it; Escape, or leaving it empty, drops it; leaving it with a title makes
 * it. Dropped from the keyboard, the reader is back at the key that was pressed (`DraftHome`).
 */
export function DraftField({
  section,
  group,
  sectionIds,
  index,
  multiline,
  className,
}: DraftFieldProps) {
  const { create } = useDatabaseView("DraftField");
  const goOn = useNextDraft(group);
  const words = useRecordWords();
  // The key the field closes by, if any (after Enter the next one opens), and whether it made a
  // record.
  const closedBy = useRef<"Enter" | "Escape" | null>(null);
  const made = useRef(false);
  const givenUp = useRef(false);
  return (
    <div
      data-slot="database-view-draft"
      className={className}
      onKeyDownCapture={(event) => {
        if (event.nativeEvent.isComposing) return;
        closedBy.current = event.key === "Enter" || event.key === "Escape" ? event.key : null;
      }}
    >
      <DraftHome givenUp={givenUp} />
      <EditableName
        value=""
        editing
        multiline={multiline}
        select="all"
        label={words.titlePlaceholder}
        placeholder={words.titlePlaceholder}
        onEditingChange={(editing) => {
          if (editing) return;
          const next = closedBy.current === "Enter" && made.current;
          givenUp.current = closedBy.current !== null && !made.current;
          closedBy.current = null;
          made.current = false;
          goOn(next ? { section, index: index + 1 } : null);
        }}
        onRename={(title) => {
          create(title, group, sectionIds, index);
          made.current = true;
          return undefined;
        }}
        className="w-full"
      />
    </div>
  );
}

/** Whether a click on a record opens it: a tap does, and a mouse's where the page asks for it. */
export function useOpensOnClick(): boolean {
  const { open, opensOnClick } = useDatabaseView("useOpensOnClick");
  const coarse = useMediaQuery("(pointer: coarse)");
  return (coarse || opensOnClick) && open !== null;
}

/**
 * The selection of a view's places: `useSelection` over their keys, read and written as the
 * records' ids the `DatabaseView` keeps. On a touch screen a tap opens a record.
 */
export function useViewSelection({
  keys,
  layout,
  across,
  beside,
}: {
  keys: readonly string[];
  layout: "list" | "grid";
  across?: (boxes: readonly ItemBox[], from: string, direction: "up" | "down") => string | null;
  beside?: (boxes: readonly ItemBox[], from: string, direction: "left" | "right") => string | null;
}) {
  const { selected, setSelected, open } = useDatabaseView("useViewSelection");
  const openOnClick = useOpensOnClick();
  const chosenKeys = useMemo(
    () => keys.filter((key) => selected.has(itemOfPlace(key))),
    [keys, selected],
  );
  return useSelection({
    ids: keys,
    selected: chosenKeys,
    onSelectedChange: (next) => setSelected([...new Set(next.map(itemOfPlace))]),
    layout,
    across,
    beside,
    onOpen: open ? (key) => open(itemOfPlace(key)) : undefined,
    openOnClick,
  });
}
