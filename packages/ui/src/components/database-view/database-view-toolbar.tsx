"use client";

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  FilterHorizontalIcon,
  KanbanIcon,
  LeftToRightListBulletIcon,
  MinusSignCircleIcon,
  SlidersHorizontalIcon,
  SortingIcon,
  TableIcon,
} from "@hugeicons/core-free-icons";
import type { ComponentProps, ReactNode } from "react";

import { Avatar, AvatarImage } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { Chip } from "@/components/chip/chip";
import { ChipGroup } from "@/components/chip/chip-group";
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
import { Segment, SegmentedControl } from "@/components/segmented-control/segmented-control";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { useDatabaseView } from "./database-view-context";
import { canGroupBy, layoutPatch, NO_VALUE, optionById, personById, propertyById } from "./model";
import { OptionChip, type OptionChipLook } from "./option-chip";
import { nonModal } from "./parts";
import { ownOrderIcon, propertyIcon, titleIcon } from "./property-icon";
import type {
  DatabaseFilter,
  DatabaseProperty,
  DatabaseViewConfig,
  DatabaseViewType,
} from "./types";

/** The symbol each type of view brings, where the view names none. */
const viewIcons = {
  list: LeftToRightListBulletIcon,
  board: KanbanIcon,
  table: TableIcon,
} as const;

/** The layouts in the order „Darstellung“ offers them. */
const layouts: readonly DatabaseViewType[] = ["list", "board", "table"];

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
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2">{children}</div>
      <AppliedChips />
    </div>
  );
}

/** Pushes what follows it in the toolbar to the end. */
export function DatabaseViewToolbarSpacer() {
  return <span aria-hidden data-slot="database-view-toolbar-spacer" className="flex-1" />;
}

/** What a filter's value is called: an option's or a person's name, Ja and Nein, or none. */
function valueName(
  property: DatabaseProperty,
  value: string | boolean | null,
  words: { yes: string; no: string; noValue: string },
): string {
  if (value === null) return words.noValue;
  if (typeof value === "boolean") return value ? words.yes : words.no;
  return optionById(property, value)?.label ?? personById(property, value)?.name ?? value;
}

function AppliedChips() {
  const { view, properties, updateView } = useDatabaseView("DatabaseViewToolbar");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const filters = (view.filters ?? []).filter((filter) => filter.values.length > 0);
  const sortProperty =
    view.sort && view.sort.property !== "title"
      ? propertyById(properties, view.sort.property)
      : undefined;
  const sortName = view.sort
    ? view.sort.property === "title"
      ? words.title
      : sortProperty?.label
    : undefined;
  if (filters.length === 0 && !sortName) return null;
  return (
    <ChipGroup
      aria-label={`${words.filter}, ${words.sort}`}
      className="flex flex-wrap items-center gap-1.5"
    >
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
        const names = filter.values.map((value) => valueName(property, value, words)).join(", ");
        return (
          <Chip
            key={filter.property}
            icon={propertyIcon(property)}
            removeName={`${property.label}: ${names}`}
            onRemove={() =>
              updateView({
                filters: (view.filters ?? []).filter((other) => other.property !== filter.property),
              })
            }
          >
            <span className="text-fg-muted">{property.label}:</span> {names}
          </Chip>
        );
      })}
    </ChipGroup>
  );
}

export type DatabaseViewSwitchProps = {
  className?: string;
};

/**
 * The switch between the views, each with its symbol and name. The thumb travels to the view
 * that is shown.
 */
export function DatabaseViewSwitch({ className }: DatabaseViewSwitchProps) {
  const { views, view, setView } = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  return (
    <SegmentedControl
      aria-label={messages.databaseView.views}
      value={view.id}
      onValueChange={setView}
      className={className}
    >
      {views.map((entry: DatabaseViewConfig) => (
        <Segment key={entry.id} value={entry.id}>
          <span className="inline-flex items-center gap-1.5">
            {entry.icon ?? <Icon icon={viewIcons[entry.type]} size={16} />}
            {entry.label}
          </span>
        </Segment>
      ))}
    </SegmentedControl>
  );
}

export type DatabaseViewSearchProps = {
  className?: string;
  /** The keys that reach the field from anywhere on the page, as a `Shortcut`'s. */
  shortcut?: string;
};

/**
 * Finds records by their title, their texts, and the names of their options and people.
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
  return (
    <SearchField
      size="sm"
      value={query}
      onValueChange={setQuery}
      aria-label={words.search}
      placeholder={words.searchPlaceholder}
      shortcut={shortcut}
      count={query.trim() ? words.found(visible.length) : undefined}
      className={cn("w-44 max-sm:w-auto max-sm:min-w-[min(100%,11rem)] max-sm:flex-1", className)}
    />
  );
}

/** A person's face before their name in a menu. */
function Face({ name, src }: { name: string; src?: string }) {
  return (
    <Avatar size="sm" name={name} className="-my-0.5 size-5 text-[0.5625rem]">
      {src ? <AvatarImage src={src} alt="" /> : undefined}
    </Avatar>
  );
}

/** The values one can filter a property by, each with what it shows in the menu. */
function choicesOf(
  property: DatabaseProperty,
  words: { yes: string; no: string; noValue: string },
  look: OptionChipLook,
): { value: string | boolean | null; label: ReactNode }[] {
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
      empty,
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
  return [];
}

/**
 * „Filter“: for each property of options, people or a tick, the values a record must hold one
 * of. Applied, each stands as a chip under the toolbar.
 */
export function DatabaseViewFilter({ className, defaultOpen }: DatabaseViewFilterProps) {
  const { view, properties, updateView, look } = useDatabaseView("DatabaseViewFilter");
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
                {choicesOf(property, words, look.chips).map((choice) => (
                  <MenuCheckboxItem
                    key={String(choice.value)}
                    checked={held.includes(choice.value)}
                    onCheckedChange={(checked) =>
                      setFilter(
                        property.id,
                        checked
                          ? [...held, choice.value]
                          : held.filter((value) => value !== choice.value),
                      )
                    }
                  >
                    {choice.label}
                  </MenuCheckboxItem>
                ))}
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
  const { messages } = useLocale();
  const words = messages.databaseView;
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

/**
 * „Ansicht“: how the view is laid out (list, board or table, in a submenu that shows the one it
 * is now), what the records are grouped by (a board's columns), which properties a row or a card
 * shows, and the groups that are hidden.
 */
export function DatabaseViewOptions({ className, defaultOpen }: DatabaseViewOptionsProps) {
  const { view, properties, updateView, hiddenSections } = useDatabaseView("DatabaseViewOptions");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const shown = view.shown ?? properties.filter((p) => p.id !== view.groupBy).map((p) => p.id);
  const groupable = properties.filter(canGroupBy);
  const group = propertyById(properties, view.groupBy);
  const nameOf = (key: string) => {
    if (!group) return key;
    if (key === NO_VALUE) return words.noValue;
    return optionById(group, key)?.label ?? personById(group, key)?.name ?? key;
  };
  return (
    <Menu defaultOpen={defaultOpen} {...nonModal}>
      <MenuTrigger render={<Button variant="quiet" size="sm" className={cn(toolKey, className)} />}>
        <Icon icon={SlidersHorizontalIcon} size={16} />
        <span className="max-sm:sr-only">{words.options}</span>
      </MenuTrigger>
      <MenuContent align="end">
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
              {layouts.map((type) => (
                <MenuRadioItem
                  key={type}
                  value={type}
                  icon={viewIcons[type]}
                  // A board needs a property to make its columns of.
                  disabled={type === "board" && !properties.some(canGroupBy)}
                >
                  {words.layouts[type]}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuSubContent>
        </MenuSub>
        <MenuSeparator />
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
              <MenuRadioItem key={property.id} value={property.id} icon={propertyIcon(property)}>
                {property.label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuGroup>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>{words.properties}</MenuGroupLabel>
          {properties.map((property) => (
            <MenuCheckboxItem
              key={property.id}
              icon={propertyIcon(property)}
              checked={shown.includes(property.id)}
              onCheckedChange={(checked) =>
                updateView({
                  shown: checked
                    ? properties
                        .map((p) => p.id)
                        .filter((id) => id === property.id || shown.includes(id))
                    : shown.filter((id) => id !== property.id),
                })
              }
            >
              {property.label}
            </MenuCheckboxItem>
          ))}
        </MenuGroup>
        {hiddenSections.length > 0 && (
          <>
            <MenuSeparator />
            <MenuGroup>
              <MenuGroupLabel>{words.hiddenGroups}</MenuGroupLabel>
              {hiddenSections.map((section) => (
                <MenuCheckboxItem
                  key={section.key}
                  checked={false}
                  onCheckedChange={() =>
                    updateView({
                      hiddenGroups: (view.hiddenGroups ?? []).filter((key) => key !== section.key),
                    })
                  }
                >
                  {nameOf(section.key)}
                  <span className="ms-auto ps-3 text-fg-muted tabular-nums">
                    {section.items.length}
                  </span>
                </MenuCheckboxItem>
              ))}
            </MenuGroup>
          </>
        )}
      </MenuContent>
    </Menu>
  );
}

export type DatabaseViewNewProps = {
  /** The key's word, „Neu“ unless given: „Auftrag anlegen“. */
  children?: ReactNode;
  /** `primary` (the default) where it is the view's committed action, else `secondary`. */
  variant?: "primary" | "secondary" | "quiet";
  className?: string;
};

/**
 * „Neu“: a new record at the top of the first group, its title field open. Enter there starts
 * the next one below it.
 */
export function DatabaseViewNew({
  children,
  variant = "primary",
  className,
}: DatabaseViewNewProps) {
  const { sections, setDraft, view, can } = useDatabaseView("DatabaseViewNew");
  const { messages } = useLocale();
  if (!can.create) return null;
  // The first group a record can be written into: on a board its first column, in a list or a
  // table the first group that is shown (or the whole run).
  const first =
    view.type === "board"
      ? (sections.find((section) => section.key !== NO_VALUE) ?? sections[0])
      : (sections.find((section) => section.items.length > 0) ?? sections[0]);
  return (
    <Button
      variant={variant}
      size="sm"
      // Below 40rem the search may take the rest of a row and leave „Neu“ to the next one alone:
      // it then stands at that row's end, where it stood before. Beside the search the margin is 0.
      className={cn("max-sm:ms-auto", className)}
      onClick={() => first && setDraft({ section: first.key, index: 0 })}
    >
      <Icon icon={Add01Icon} size={16} />
      {children ?? messages.databaseView.new}
    </Button>
  );
}
