"use client";

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  FilterHorizontalIcon,
  MinusSignCircleIcon,
  Search01Icon,
  SlidersHorizontalIcon,
  SortingIcon,
} from "@hugeicons/core-free-icons";
import {
  type ComponentProps,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { Avatar, AvatarImage } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { Chip } from "@/components/chip/chip";
import { ChipGroup } from "@/components/chip/chip-group";
import { chipFace, chipMotion, chipRemoveKey, chipShape } from "@/components/chip/chip-variants";
import { Icon } from "@/components/icon/icon";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/menu/menu";
import { SearchField } from "@/components/search-field/search-field";
import { Shortcut, useShortcuts } from "@/components/shortcut/shortcut";
import { CloseGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { alternatives } from "@/lib/shortcut";
import { useLocale } from "@/locale/locale";

import { mayCreate, newSection } from "./abilities";
import { inSight } from "./calendar/calendar-time";
import { useCalendar } from "./calendar/use-calendar";
import { calendarSpans } from "./database-view-calendar-nav";
import {
  CALENDAR_SECTION,
  DatabaseSearchDockContext,
  DEFAULT_DOCK_KEYS,
  searchKeyOf,
  useDatabaseView,
  useRecordWords,
  useSearchDock,
} from "./database-view-context";
import {
  RenameViewPopover,
  useViewActions,
  type ViewAction,
  ViewMenuEntries,
} from "./database-view-switch";
import {
  alwaysSet,
  calendarOf,
  canDateBy,
  canGroupBy,
  heldKeys,
  hideProperty,
  type KeyedUnknown,
  layoutPatch,
  NO_VALUE,
  numberFilter,
  onTheirWay,
  propertyById,
  shownProperties,
  showProperty,
  starsOf,
  unknownsOf,
  unknownWordOf,
  unnamed,
  withoutHidden,
} from "./model";
import { OptionChip, type OptionChipLook } from "./option-chip";
import {
  BandChoice,
  type GroupWords,
  keyName,
  nonModal,
  sectionName,
  starChoices,
  StarCount,
} from "./parts";
import { ownOrderIcon, propertyIcon, titleIcon, viewIcons, viewLayouts } from "./property-icon";
import type { DatabaseFilter, DatabaseItem, DatabaseProperty, DatabaseViewType } from "./types";

/** The quiet key of the toolbar: a symbol and a word, a count beside it where something is set. */
const toolKey =
  "gap-1.5 text-fg-body hover:text-fg data-popup-open:bg-hover data-popup-open:text-fg";

function Count({ value }: { value: number }) {
  return value > 0 ? (
    <span className="rounded-xs bg-surface-quiet px-1 text-xs font-semibold text-fg tabular-nums">
      {value}
    </span>
  ) : null;
}

/** What the keys of the toolbar that open a list (Filter, Sort, View) take. */
type ToolbarListProps = {
  className?: string;
  /** Open from the start, for a still picture. */
  defaultOpen?: boolean;
};

export type DatabaseViewFilterProps = ToolbarListProps;
export type DatabaseViewSortProps = ToolbarListProps;
export type DatabaseViewOptionsProps = ToolbarListProps;

/** Whether a property can be filtered by a list of values. */
const filterable = (property: DatabaseProperty) =>
  canGroupBy(property) || property.type === "checkbox";

export type DatabaseViewToolbarProps = ComponentProps<"div">;

/**
 * The row above the records: the switch between the views at the start, the keys that shape
 * the view and the search at the end. Under it, what is filtered and sorted stands as chips
 * that take it away again.
 */
export function DatabaseViewToolbar({ className, children, ...props }: DatabaseViewToolbarProps) {
  return (
    <div
      data-slot="database-view-toolbar"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    >
      <div
        data-slot="database-view-toolbar-row"
        className="flex min-w-0 flex-wrap items-center gap-x-(--database-view-toolbar-gap) gap-y-2 [--database-view-toolbar-gap:--spacing(2)]"
      >
        {children}
      </div>
      <AppliedChips />
    </div>
  );
}

/** Pushes what follows it in the toolbar to the end. */
export function DatabaseViewToolbarSpacer() {
  return (
    <span
      aria-hidden
      data-slot="database-view-toolbar-spacer"
      // A switch of several databases takes this room itself (`database-switch.css`).
      className="flex-1 [[data-fitted]:not([data-slot=database-view-toolbar-spacer]~*)+&]:grow-0"
    />
  );
}

/**
 * What a filter's value is called: an option's or a person's name, „4 Sterne“, Ja and Nein, or
 * none. Stars too in words: a chip under the toolbar is one line of text.
 */
function valueName(
  property: DatabaseProperty,
  value: string | boolean | null,
  messages: GroupWords,
  unknowns: readonly KeyedUnknown[],
): string {
  const words = messages.databaseView;
  if (value === null) return words.noValue;
  if (typeof value === "boolean") return value ? words.yes : words.no;
  return keyName(property, value, messages, unknowns);
}

function AppliedChips() {
  const { view, properties, items, loading, updateView, query, setQuery } =
    useDatabaseView("DatabaseViewToolbar");
  const host = useContext(DatabaseSearchDockContext);
  const dock = host?.dock ?? null;
  const attach = host?.attach;
  // Here a kept search can be said: a dock that asks for the chip leaves out its pill.
  useLayoutEffect(() => attach?.("chips"), [attach]);
  const { messages } = useLocale();
  const words = useRecordWords();
  // A search kept while its dock is closed is said here, once, where the dock asks for the chip
  // (`keptSearch`); by default its own pill says it.
  const kept =
    dock !== null && dock.keptSearch === "chip" && !dock.open && query.trim() !== "" ? dock : null;
  const filters = (view.filters ?? []).filter((filter) => filter.values.length > 0);
  // The words of the numbers nobody knows that a filter asks for: the records say them.
  const unknowns = useMemo(
    () =>
      new Map(
        (view.filters ?? []).flatMap(({ property: id, values }) => {
          const property = propertyById(properties, id);
          const asks = values.some(
            (value) => typeof value === "string" && unknownWordOf(value) !== undefined,
          );
          return property?.type === "number" && asks ? [[id, unknownsOf(property, items)]] : [];
        }),
      ),
    [view.filters, properties, items],
  );
  const sortProperty =
    view.sort && view.sort.property !== "title"
      ? propertyById(properties, view.sort.property)
      : undefined;
  const sortName = view.sort
    ? view.sort.property === "title"
      ? words.title
      : sortProperty?.label
    : undefined;
  if (filters.length === 0 && !sortName && !kept) return null;
  return (
    <ChipGroup aria-label={words.applied} className="flex flex-wrap items-center gap-1.5">
      {kept && (
        <SearchChip
          key="search"
          query={query.trim()}
          onRaise={kept.raise}
          onClear={() => setQuery("")}
        />
      )}
      {view.sort && sortName && (
        <Chip
          key="sort"
          icon={view.sort.direction === "asc" ? ArrowUp01Icon : ArrowDown01Icon}
          onRemove={() => updateView({ sort: null })}
        >
          {sortName}
        </Chip>
      )}
      {filters.map((filter) => {
        const property = propertyById(properties, filter.property);
        if (!property) return null;
        const said = unknowns.get(property.id) ?? [];
        // What no record names yet may be an `id`: left out until they are there.
        const waiting = onTheirWay(property, items, loading);
        const named = filter.values.filter((value) => !(waiting && unnamed(value, said)));
        const each = named.map((value) => valueName(property, value, messages, said));
        // A word and the `id` it has got since are one name.
        const names = (property.type === "number" ? [...new Set(each)] : each).join(", ");
        return (
          <Chip
            key={filter.property}
            icon={propertyIcon(property)}
            removeName={names ? `${property.label}: ${names}` : property.label}
            onRemove={() =>
              updateView({
                filters: (view.filters ?? []).filter((other) => other.property !== filter.property),
              })
            }
          >
            {names ? (
              <>
                <span className="text-fg-muted">{property.label}:</span> {names}
              </>
            ) : (
              property.label
            )}
          </Chip>
        );
      })}
    </ChipGroup>
  );
}

/**
 * The chip of a search kept while its dock is closed (`keptSearch="chip"`): „Suche: tisch“. Drawn from the chip's
 * recipe rather than as a `Chip`, whose label clips: here the whole face is a key that raises
 * the dock (its focus ring, its hover, a finger's full target), and the cross beside it clears
 * the search. The two stand in a `touch-row`, so each keeps its own press.
 */
function SearchChip({
  query,
  onRaise,
  onClear,
}: {
  query: string;
  onRaise: () => void;
  onClear: () => void;
}) {
  const { messages } = useLocale();
  const words = messages.searchDock;
  return (
    <span
      data-slot="database-view-search-chip"
      className={cn(chipShape, chipFace.plug, chipMotion, "touch-row gap-0 p-0")}
    >
      <button
        type="button"
        data-slot="database-view-search-chip-open"
        aria-description={words.open}
        onClick={onRaise}
        className={cn(
          "touch-target relative flex h-full min-w-0 items-center gap-1 rounded-sm ps-2 pe-1",
          "transition-colors spring-seat hover:bg-hover hover:spring-snap",
          "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
        )}
      >
        <Icon icon={Search01Icon} size={12} className="-ml-0.5 text-fg-muted" />
        <span className="text-fg-muted">{words.label}:</span>
        <span className="max-w-48 truncate">{query}</span>
      </button>
      <button
        type="button"
        data-slot="chip-remove"
        aria-label={words.clearAll}
        onClick={(event) => {
          // The chip leaves: the keyboard goes to the toolbar's key, where the search lives on.
          if (event.currentTarget === document.activeElement) {
            searchKeyOf(event.currentTarget)?.focus();
          }
          onClear();
        }}
        className={cn(chipRemoveKey, "me-0.5")}
      >
        <CloseGlyph width={8} height={8} />
      </button>
    </span>
  );
}

export type DatabaseViewSearchProps = {
  className?: string;
  /**
   * The keys that reach the field from anywhere on the page, as a `Shortcut`'s: one (`"/"`) or
   * several (`["/", "mod+k"]`). The field shows the first.
   */
  shortcut?: string | readonly string[];
};

/**
 * Finds records by their title, their texts, and the names of their options and people.
 *
 * A view searches in this field or in a dock (`DatabaseViewSearchDock`, with
 * `DatabaseViewSearchKey` in its place here), not both.
 *
 * Below 40rem it takes what is left of its row, but not less than the 11rem it has in a wide
 * window (or the whole row, where the row is narrower): where a row leaves it less, it goes to
 * the next one. Without that floor it has no width of its own, stays on a row that has a few
 * pixels left, and its parts stand outside it.
 */
export function DatabaseViewSearch({ className, shortcut }: DatabaseViewSearchProps) {
  const { query, setQuery, visible } = useDatabaseView("DatabaseViewSearch");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const field = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const docked = useSearchDock() !== null;
  useEffect(() => {
    // Guarded: a page loaded without a bundler has no `process`.
    if (docked && typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
      console.warn(
        "A DatabaseView holds both <DatabaseViewSearch> and <DatabaseViewSearchDock>. Use one form of the search; with the dock, put <DatabaseViewSearchKey> in the toolbar.",
      );
    }
  }, [docked]);
  // The field binds and shows the first key; the others are bound here, and rest as its own
  // does while it has the focus.
  const [first, ...more] = shortcut === undefined ? [] : alternatives(shortcut);
  useShortcuts(
    [
      {
        keys: more,
        onPress: () => {
          field.current?.focus();
          field.current?.select();
        },
      },
    ],
    { enabled: more.length > 0 && !focused, owner: field },
  );
  return (
    <SearchField
      ref={field}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      size="sm"
      value={query}
      onValueChange={setQuery}
      aria-label={words.search}
      placeholder={words.searchPlaceholder}
      shortcut={first}
      count={query.trim() ? words.found(visible.length) : undefined}
      className={cn("w-44 max-sm:w-auto max-sm:min-w-[min(100%,11rem)] max-sm:flex-1", className)}
    />
  );
}

export type DatabaseViewSearchKeyProps = {
  /**
   * `false` leaves the letter of the shortcut out, for a toolbar that shows the magnifier
   * alone. The key and the shortcut itself keep working.
   */
  shortcut?: boolean;
  className?: string;
};

/**
 * The search's key in the toolbar, where the view searches in a dock (`DatabaseViewSearchDock`):
 * the magnifier and the key that raises the dock from anywhere (F). A press raises it. Put it
 * where `DatabaseViewSearch` would stand; with it there, the dock leaves out its own round key.
 *
 * Without a dock in the view it draws nothing. The server cannot know the dock yet: its page
 * shows the key with F until the browser has taken over, and then the dock's own first key.
 */
export function DatabaseViewSearchKey({ shortcut = true, className }: DatabaseViewSearchKeyProps) {
  const host = useContext(DatabaseSearchDockContext);
  const dock = host?.dock ?? null;
  const attach = host?.attach;
  const { messages } = useLocale();
  useLayoutEffect(() => attach?.("key"), [attach]);
  const hydrated = useSyncExternalStore(subscribeNever, isClient, isServer);
  if (dock === null && hydrated) return null;
  // Before the dock has said its keys (on the server), its default.
  const first = dock ? dock.keys[0] : DEFAULT_DOCK_KEYS[0];
  return (
    <Button
      variant="quiet"
      size="sm"
      data-slot="database-view-search-key"
      aria-label={messages.databaseView.search}
      data-popup-open={dock?.open ? "" : undefined}
      // While the dock is open the press keeps the focus in its field: taken away, the dock
      // would close and the press open it again, the search's pill or chip flashing between.
      onMouseDown={dock?.open ? (event) => event.preventDefault() : undefined}
      onClick={dock?.raise}
      className={cn(toolKey, className)}
    >
      <Icon icon={Search01Icon} size={16} />
      {shortcut && first !== undefined && (
        <Shortcut keys={first} className="pointer-coarse:hidden" />
      )}
    </Button>
  );
}

const subscribeNever = () => () => {};
const isClient = () => true;
const isServer = () => false;

/** A person's face before their name in a menu. */
function Face({ name, src }: { name: string; src?: string }) {
  return (
    <Avatar size="sm" name={name} className="-my-0.5 size-5 text-[0.5625rem]">
      {src ? <AvatarImage src={src} alt="" /> : undefined}
    </Avatar>
  );
}

/**
 * The values one can filter a property by, each with what it shows in the menu. A rating's
 * „under one star“ is offered only where a record has it or the filter asks for it already. A
 * number's come from `numberFilter`.
 */
function choicesOf(
  property: Exclude<DatabaseProperty, { type: "number" }>,
  items: readonly DatabaseItem[],
  held: DatabaseFilter["values"],
  messages: GroupWords,
  look: OptionChipLook,
): { value: string | boolean | null; label: ReactNode }[] {
  const words = messages.databaseView;
  if (property.type === "checkbox") {
    return [
      { value: true, label: words.yes },
      { value: false, label: words.no },
    ];
  }
  const empty = { value: null, label: <span className="text-fg-muted">{words.noValue}</span> };
  if ("options" in property) {
    return [
      ...property.options.map((option) => ({
        value: option.id,
        label: <OptionChip option={option} look={look} />,
      })),
      // Asked for already (a view kept from before), it stays, to be taken away.
      ...(alwaysSet(property) && !held.includes(null) ? [] : [empty]),
    ];
  }
  if (property.type === "person") {
    return [
      ...property.people.map((person) => ({
        value: person.id,
        label: (
          <span className="flex items-center gap-2">
            <Face name={person.name} src={person.src} />
            {person.name}
          </span>
        ),
      })),
      empty,
    ];
  }
  if (property.type === "rating") {
    // What is chosen here are values, not the view's groups: the most stars first, whatever way
    // the view goes, so the list does not turn round under a hand that knows it.
    const none = held.includes("0") || items.some((item) => heldKeys(property, item)[0] === "0");
    return [
      ...starChoices(property).map(({ id, label }) => ({ value: id, label })),
      ...(none ? [{ value: "0", label: <StarCount count={0} max={starsOf(property)} /> }] : []),
      empty,
    ];
  }
  return [];
}

/**
 * The entries of one property in the filter. Only drawn, and its records only asked, while its list
 * is open.
 */
function FilterChoices({
  property,
  asked,
  onChange,
}: {
  property: DatabaseProperty;
  asked: DatabaseFilter["values"];
  onChange: (values: DatabaseFilter["values"]) => void;
}) {
  const { items, loading, look } = useDatabaseView("DatabaseViewFilter");
  const { messages } = useLocale();
  let held = asked;
  let choices: ReturnType<typeof choicesOf>;
  if (property.type === "number") {
    const waiting = onTheirWay(property, items, loading);
    const numbers = numberFilter(property, items, asked, waiting);
    // A value kept by a word that has an `id` by now is the `id`'s, and with a change kept as that.
    held = numbers.asked;
    choices = numbers.groups.map((group) => ({
      value: group.key === NO_VALUE ? null : group.key,
      label: <BandChoice section={group} property={property} />,
    }));
  } else choices = choicesOf(property, items, asked, messages, look.chips);
  return choices.map((choice) => (
    <MenuCheckboxItem
      key={String(choice.value)}
      checked={held.includes(choice.value)}
      onCheckedChange={(checked) =>
        onChange(checked ? [...held, choice.value] : held.filter((value) => value !== choice.value))
      }
    >
      {choice.label}
    </MenuCheckboxItem>
  ));
}

/**
 * „Filter“: for each property of options, people, stars, banded numbers or a tick, the values a
 * record must hold one of. Applied, each stands as a chip under the toolbar.
 */
export function DatabaseViewFilter({ className, defaultOpen }: DatabaseViewFilterProps) {
  const { view, properties, updateView } = useDatabaseView("DatabaseViewFilter");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const filters = view.filters ?? [];
  const active = filters.filter((filter) => filter.values.length > 0).length;
  const setFilter = (property: string, values: DatabaseFilter["values"]) => {
    const rest = filters.filter((filter) => filter.property !== property);
    updateView({ filters: values.length > 0 ? [...rest, { property, values }] : rest });
  };
  return (
    <Menu defaultOpen={defaultOpen} {...nonModal}>
      <MenuTrigger render={<Button variant="quiet" size="sm" className={cn(toolKey, className)} />}>
        <Icon icon={FilterHorizontalIcon} size={16} />
        <span className="max-sm:sr-only">{words.filter}</span>
        <Count value={active} />
      </MenuTrigger>
      <MenuContent align="end">
        {properties.filter(filterable).map((property) => {
          const held = filters.find((filter) => filter.property === property.id)?.values ?? [];
          return (
            <MenuSub key={property.id}>
              <MenuSubTrigger
                icon={propertyIcon(property)}
                detail={held.length > 0 ? held.length : undefined}
              >
                {property.label}
              </MenuSubTrigger>
              <MenuSubContent>
                <FilterChoices
                  property={property}
                  asked={held}
                  onChange={(values) => setFilter(property.id, values)}
                />
              </MenuSubContent>
            </MenuSub>
          );
        })}
        {active > 0 && (
          <>
            <MenuSeparator />
            <MenuItem onClick={() => updateView({ filters: [] })}>{words.clearFilters}</MenuItem>
          </>
        )}
      </MenuContent>
    </Menu>
  );
}

const MANUAL = "__manual__";

/** „Sortieren“: the records' own order (which dragging changes), or by a property, either way. */
export function DatabaseViewSort({ className, defaultOpen }: DatabaseViewSortProps) {
  const { view, properties, updateView } = useDatabaseView("DatabaseViewSort");
  const words = useRecordWords();
  const sort = view.sort ?? null;
  return (
    <Menu defaultOpen={defaultOpen} {...nonModal}>
      <MenuTrigger render={<Button variant="quiet" size="sm" className={cn(toolKey, className)} />}>
        <Icon icon={SortingIcon} size={16} />
        <span className="max-sm:sr-only">{words.sort}</span>
      </MenuTrigger>
      <MenuContent align="end">
        <MenuRadioGroup
          value={sort?.property ?? MANUAL}
          onValueChange={(value: string) =>
            updateView({
              sort:
                value === MANUAL ? null : { property: value, direction: sort?.direction ?? "asc" },
            })
          }
        >
          <MenuRadioItem value={MANUAL} icon={ownOrderIcon}>
            {words.manual}
          </MenuRadioItem>
          <MenuRadioItem value="title" icon={titleIcon}>
            {words.title}
          </MenuRadioItem>
          {properties.map((property) => (
            <MenuRadioItem key={property.id} value={property.id} icon={propertyIcon(property)}>
              {property.label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuRadioGroup
          value={sort?.direction ?? "asc"}
          onValueChange={(value: string) =>
            sort && updateView({ sort: { ...sort, direction: value === "desc" ? "desc" : "asc" } })
          }
        >
          <MenuRadioItem value="asc" icon={ArrowUp01Icon} disabled={!sort}>
            {words.ascending}
          </MenuRadioItem>
          <MenuRadioItem value="desc" icon={ArrowDown01Icon} disabled={!sort}>
            {words.descending}
          </MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

const NO_GROUPS = "__none__";

/** The hidden groups of the view in „Ansicht“: pressed, one is shown again. */
function HiddenGroups({ group }: { group: DatabaseProperty | undefined }) {
  const { view, items, loading, updateView, hiddenSections } =
    useDatabaseView("DatabaseViewOptions");
  const { messages } = useLocale();
  const said = group?.type === "number" ? unknownsOf(group, items) : [];
  const waiting = group !== undefined && onTheirWay(group, items, loading);
  const hidden = hiddenSections.filter(({ key }) => !(waiting && unnamed(key, said)));
  if (hidden.length === 0) return null;
  return (
    <>
      <MenuSeparator />
      <MenuGroup>
        <MenuGroupLabel>{messages.databaseView.hiddenGroups}</MenuGroupLabel>
        {hidden.map((section) => (
          <MenuCheckboxItem
            key={section.key}
            checked={false}
            onCheckedChange={() =>
              updateView({ hiddenGroups: withoutHidden(view.hiddenGroups, section.key, said) })
            }
          >
            {sectionName(section, group, messages)}
            <span className="ms-auto ps-3 text-fg-muted tabular-nums">{section.items.length}</span>
          </MenuCheckboxItem>
        ))}
      </MenuGroup>
    </>
  );
}

/**
 * „Ansicht“: how the view is laid out (list, board or table, in a submenu that shows the one it
 * is now), what the records are grouped by (a board's columns), which properties a row or a card
 * shows, and the groups that are hidden. Where views may be edited (`can.views`), the view
 * itself at its foot: rename, duplicate, delete, as its menu in the switch has them (and the only
 * way to them where the switch stands in a card's corner).
 */
export function DatabaseViewOptions({ className, defaultOpen }: DatabaseViewOptionsProps) {
  const { view, properties, updateView, can } = useDatabaseView("DatabaseViewOptions");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const actions = useViewActions();
  const [renaming, setRenaming] = useState(false);
  // The rename's popover takes the focus as the menu closes; the key does not take it back.
  const keepFocus = useRef(false);
  const act = (action: ViewAction) => {
    keepFocus.current = actions.run(view.id, action, () => setRenaming(true)) === false;
  };
  const shown = new Set(shownProperties(properties, view).map((property) => property.id));
  const groupable = properties.filter(canGroupBy);
  const group = propertyById(properties, view.groupBy);
  // A calendar is made of a span and a date property, not of groups.
  const calendar = useCalendar("DatabaseViewOptions");
  return (
    <>
      <Menu defaultOpen={defaultOpen} {...nonModal}>
        <MenuTrigger
          render={
            <Button ref={triggerRef} variant="quiet" size="sm" className={cn(toolKey, className)} />
          }
        >
          <Icon icon={SlidersHorizontalIcon} size={16} />
          <span className="max-sm:sr-only">{words.options}</span>
        </MenuTrigger>
        <MenuContent
          align="end"
          finalFocus={() => {
            const keep = keepFocus.current;
            keepFocus.current = false;
            // It is asked once the menu has faded out: by then a letter may have taken the focus
            // on (F, into the search), and there it stays.
            const now = document.activeElement;
            const moved = now !== null && now !== document.body && !now.closest("[data-closed]");
            return !keep && !moved;
          }}
        >
          <MenuSub>
            <MenuSubTrigger icon={viewIcons[view.type]} detail={words.layouts[view.type]}>
              {words.layout}
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuRadioGroup
                value={view.type}
                onValueChange={(value: DatabaseViewType) => {
                  const patch = layoutPatch(properties, view, value);
                  if (patch) updateView(patch);
                }}
              >
                {viewLayouts.map((type) => (
                  <MenuRadioItem
                    key={type}
                    value={type}
                    icon={viewIcons[type]}
                    // A board needs a property to make its columns of, a calendar one of dates.
                    disabled={!layoutPatch(properties, view, type)}
                  >
                    {words.layouts[type]}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuSubContent>
          </MenuSub>
          <MenuSeparator />
          {calendar ? (
            <>
              <MenuGroup>
                <MenuGroupLabel>{words.calendar.span}</MenuGroupLabel>
                <MenuRadioGroup value={calendar.span} onValueChange={calendar.setSpan}>
                  {calendarSpans.map((value) => (
                    <MenuRadioItem key={value} value={value}>
                      {words.calendar.spans[value]}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuGroup>
              <MenuSeparator />
              <MenuGroup>
                <MenuGroupLabel>{words.calendar.dateBy}</MenuGroupLabel>
                <MenuRadioGroup
                  value={calendar.property.id}
                  onValueChange={(value: string) =>
                    updateView({ calendar: { date: value, span: calendar.span } })
                  }
                >
                  {properties.filter(canDateBy).map((property) => (
                    <MenuRadioItem
                      key={property.id}
                      value={property.id}
                      icon={propertyIcon(property)}
                    >
                      {property.label}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuGroup>
            </>
          ) : (
            <MenuGroup>
              <MenuGroupLabel>{words.groupBy}</MenuGroupLabel>
              <MenuRadioGroup
                value={view.groupBy ?? NO_GROUPS}
                onValueChange={(value: string) =>
                  updateView({ groupBy: value === NO_GROUPS ? null : value, hiddenGroups: [] })
                }
              >
                {view.type !== "board" && (
                  <MenuRadioItem value={NO_GROUPS} icon={MinusSignCircleIcon}>
                    {words.noGroups}
                  </MenuRadioItem>
                )}
                {groupable.map((property) => (
                  <MenuRadioItem
                    key={property.id}
                    value={property.id}
                    icon={propertyIcon(property)}
                  >
                    {property.label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuGroup>
          )}
          <MenuSeparator />
          <MenuGroup>
            <MenuGroupLabel>{words.properties}</MenuGroupLabel>
            {properties.map((property) => (
              <MenuCheckboxItem
                key={property.id}
                icon={propertyIcon(property)}
                checked={shown.has(property.id)}
                onCheckedChange={(checked) =>
                  updateView({
                    shown: (checked ? showProperty : hideProperty)(properties, view, property.id),
                  })
                }
              >
                {property.label}
              </MenuCheckboxItem>
            ))}
          </MenuGroup>
          {!calendar && <HiddenGroups group={group} />}
          {can.views && (
            <>
              <MenuSeparator />
              <MenuGroup>
                <MenuGroupLabel>{words.viewMenu(view.label)}</MenuGroupLabel>
                {/* „Darstellung“ stands at the menu's top already. */}
                <ViewMenuEntries id={view.id} layout={false} onSelect={act} />
              </MenuGroup>
            </>
          )}
        </MenuContent>
      </Menu>
      <RenameViewPopover
        id={renaming ? view.id : null}
        anchor={() => triggerRef.current}
        onClose={() => setRenaming(false)}
      />
    </>
  );
}

export type DatabaseViewNewProps = {
  /**
   * The key's words, the view's `newLabel` (else „Neu“) unless given: „Auftrag anlegen“ where
   * the toolbar says more than the group's foot.
   */
  children?: ReactNode;
  /** `primary` (the default) where it is the view's committed action, else `secondary`. */
  variant?: "primary" | "secondary" | "quiet";
  className?: string;
};

/**
 * „Neu“: a new record at the top of the first group, its title field open. Enter there starts
 * the next one below it. Where the page makes records itself (`onCreate`), it calls that
 * instead. Where only some groups take a new record (`can.create` as a test), it goes into the
 * first of them, and is left out while none in sight does. In a view by a rating it goes into the
 * group without one, since nobody has given its stars yet; „Neu“ in a group takes that group's.
 */
export function DatabaseViewNew({
  children,
  variant = "primary",
  className,
}: DatabaseViewNewProps) {
  const { sections, startNew, newLabel, view, can, calendar, properties, groupProperty } =
    useDatabaseView("DatabaseViewNew");
  // In a calendar it is written on today where today is in sight, else on the day shown.
  const made = view.type === "calendar" ? calendarOf(properties, view) : null;
  const onDay =
    made && calendar.date !== ""
      ? calendar.today !== "" &&
        inSight(made.span, calendar.date, calendar.today, calendar.first, calendar.weeks)
        ? calendar.today
        : calendar.date
      : null;
  // The first group that takes a new record: on a board its first column, in a list or a table
  // the first group that is shown (or the whole run).
  const start = newSection(can, sections, groupProperty, view.hiddenGroups, (section) =>
    view.type === "board" ? section.key !== NO_VALUE : section.items.length > 0,
  );
  if (view.type === "calendar") {
    if (!made || made.property.readOnly || !mayCreate(can, null)) return null;
  } else if (start === undefined && (can.create !== true || groupProperty?.type === "rating")) {
    return null;
  }
  return (
    <Button
      variant={variant}
      size="sm"
      // Below 40rem the search may take the rest of a row and leave „Neu“ to the next one alone:
      // it then stands at that row's end, where it stood before. Beside the search the margin is 0.
      className={cn("max-sm:ms-auto", className)}
      onClick={() => {
        if (onDay !== null) startNew({ section: CALENDAR_SECTION, index: 0, at: onDay });
        else if (view.type !== "calendar" && start !== undefined) {
          startNew({ section: start, index: 0 });
        }
      }}
    >
      <Icon icon={Add01Icon} size={16} />
      {children ?? newLabel}
    </Button>
  );
}
