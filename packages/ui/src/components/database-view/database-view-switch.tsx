"use client";

import {
  Add01Icon,
  Copy01Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/button/button";
import { buttonVariants } from "@/components/button/button-variants";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { nameToTake } from "@/components/editable-name/editable-name";
import { Field, FieldLabel } from "@/components/field/field";
import { Form } from "@/components/form/form";
import { Icon } from "@/components/icon/icon";
import { Input } from "@/components/input/input";
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/menu/menu";
import { MenuEntries, type MenuEntry } from "@/components/menu/menu-entries";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { keepInView } from "@/components/scroll-fade/clear-of-fade";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { SectionSelect } from "@/components/section-select/section-select";
import {
  Segment,
  SegmentedControl,
  SegmentRoom,
} from "@/components/segmented-control/segmented-control";
import { SelectField } from "@/components/select-field/select-field";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { listScroll } from "@/internal/popup";
import { useReducedMotion } from "@/internal/reduced-motion";
import { WRITTEN } from "@/internal/word-change";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";

import {
  type DatabaseSummary,
  type DatabaseViewState,
  useDatabaseView,
} from "./database-view-context";
import {
  calendarOf,
  canDateBy,
  canGroupBy,
  duplicateView,
  layoutPatch,
  newView,
  patchView,
  removeView,
} from "./model";
import { nonModal } from "./parts";
import { propertyIcon, viewIcons, viewLayouts } from "./property-icon";
import type { DatabaseProperty, DatabaseViewConfig, DatabaseViewType } from "./types";

/** What a view's menu does. */
export type ViewAction = "rename" | "duplicate" | "layout" | "delete";

/** The views of one database as the switch edits them: the one on screen, or another. */
type ViewScope = {
  /** The database's id (`""` where the view holds one). */
  database: string;
  /** It is the database on screen. */
  active: boolean;
  /** Its views may be made and edited (`can.views`). */
  edits: boolean;
  views: readonly DatabaseViewConfig[];
  /** The view it shows: a new view starts from it. */
  view: DatabaseViewConfig;
  properties: readonly DatabaseProperty[];
  /** Writes its views as a whole; with `show`, that view is shown after it. */
  write: (views: readonly DatabaseViewConfig[], show?: string) => void;
};

/** The view shown where a database has none. */
const NO_VIEW: DatabaseViewConfig = { id: "", label: "", type: "list" };

/** The views of `database`, the one on screen unless given. */
function scopeOf(state: DatabaseViewState, database?: string): ViewScope {
  const entry =
    database === undefined || database === state.database
      ? undefined
      : state.databases.find((each) => each.id === database);
  if (!entry) {
    return {
      database: state.database,
      active: true,
      edits: state.can.views,
      views: state.views,
      view: state.view,
      properties: state.properties,
      write: state.writeViews,
    };
  }
  return {
    database: entry.id,
    active: false,
    edits: entry.editsViews,
    views: entry.views,
    view: entry.views.find((each) => each.id === entry.view) ?? entry.views[0] ?? NO_VIEW,
    properties: entry.properties,
    write: (views, show) => state.writeDatabaseViews(entry.id, views, show),
  };
}

/**
 * What can be done to the views from the switch, each written through `onViewsChange`: a new
 * one shown at once, a copy shown at once, and where the view shown is deleted, its neighbour.
 * Another database's views (`database`) are written to it; a new view or a copy shows it.
 */
export function useViewActions(database?: string) {
  const state = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  return viewActionsOf(state, scopeOf(state, database), messages.databaseView);
}

type SwitchWords = ReturnType<typeof useLocale>["messages"]["databaseView"];

function viewActionsOf(state: DatabaseViewState, scope: ViewScope, words: SwitchWords) {
  const { views, view, properties, write } = scope;
  const { createViewId, announce } = state;
  const byId = (id: string) => views.find((entry) => entry.id === id);
  const actions = {
    add: (made: {
      label: string;
      type: DatabaseViewType;
      groupBy: string | null;
      date?: string | null;
    }) => {
      const label = made.label.trim() || words.newView;
      const next = newView(properties, view, { ...made, id: createViewId(), label });
      if (!next) return;
      write([...views, next], next.id);
      announce(words.viewCreated(label));
    },
    rename: (id: string, typed: string) => {
      // As a record's title is renamed: trimmed, on one line, and never to nothing.
      const label = nameToTake(typed, byId(id)?.label ?? "", false);
      if (label !== undefined) write(patchView(views, id, { label }));
    },
    /** Returns the copy's id. */
    duplicate: (id: string): string | undefined => {
      const original = byId(id);
      if (!original) return undefined;
      const copy = { id: createViewId(), label: words.viewCopy(original.label) };
      write(duplicateView(views, id, copy), copy.id);
      return copy.id;
    },
    layout: (id: string, type: DatabaseViewType) => {
      const target = byId(id);
      const patch = target && target.type !== type ? layoutPatch(properties, target, type) : null;
      // The view shown is drawn anew in its new layout; another database's stays where it is.
      if (patch)
        write(patchView(views, id, patch), scope.active && id === view.id ? id : undefined);
    },
    /** Returns its neighbour, which is shown in its place where it was the view shown. */
    remove: (id: string): string | undefined => {
      const target = byId(id);
      const left = removeView(views, id);
      if (!target || !left) return undefined;
      write(left.views, scope.active && id === view.id ? left.neighbour : undefined);
      announce(words.viewDeleted(target.label));
      return left.neighbour;
    },
    /**
     * Does what a row of a view's menu asks (`rename` opens the caller's rename). Returns where
     * the focus goes as the menu closes: to another view (a copy, a neighbour), nowhere
     * (`false`: the rename's popover takes it), or back where it came from (`null`).
     */
    run: (id: string, action: ViewAction, rename: () => void): string | false | null => {
      switch (action) {
        case "rename":
          rename();
          return false;
        case "duplicate":
          return actions.duplicate(id) ?? null;
        case "delete":
          return actions.remove(id) ?? null;
        case "layout":
          // A submenu: its rows act for themselves.
          return null;
        default: {
          const never: never = action;
          return never;
        }
      }
    },
  };
  return actions;
}

/**
 * The rows of a view's menu: „Umbenennen“, „Duplizieren“, „Darstellung“ (its layouts) and
 * „Löschen“, which the last view refuses with its reason. `layout={false}` leaves „Darstellung“
 * out where the menu has its own (`DatabaseViewOptions`). Drawn inside the menu's sheet, so a
 * closed menu builds none. `database` names the database the view is of, where it is another
 * than the one on screen. A database whose views may not be edited gets no rows.
 */
export function ViewMenuEntries({
  id,
  database,
  layout = true,
  onSelect,
}: {
  id: string;
  database?: string;
  layout?: boolean;
  onSelect: (action: ViewAction) => void;
}) {
  const state = useDatabaseView("DatabaseViewSwitch");
  const { views, properties, edits } = scopeOf(state, database);
  const { messages } = useLocale();
  const words = messages.databaseView;
  const actions = useViewActions(database);
  const target = views.find((entry) => entry.id === id);
  if (!target || !edits) return null;
  const boards = properties.some(canGroupBy);
  const dates = properties.some(canDateBy);
  const entries: MenuEntry<ViewAction>[] = [
    { id: "rename", label: words.rename, icon: PencilEdit02Icon, group: "edit" },
    { id: "duplicate", label: words.duplicate, icon: Copy01Icon, group: "edit" },
    {
      id: "delete",
      label: words.delete,
      remove: true,
      group: "remove",
      refused: views.length < 2 ? words.lastView : undefined,
    },
  ];
  if (layout) {
    const layoutEntry: MenuEntry<ViewAction> = {
      id: "layout",
      kind: "submenu",
      label: words.layout,
      icon: viewIcons[target.type],
      value: words.layouts[target.type],
      group: "edit",
      render: () => (
        <MenuRadioGroup
          value={target.type}
          onValueChange={(value: DatabaseViewType) => actions.layout(id, value)}
        >
          {viewLayouts.map((type) => (
            <MenuRadioItem
              key={type}
              value={type}
              icon={viewIcons[type]}
              closeOnClick
              // A board needs a property to make its columns of, a calendar one of dates.
              disabled={(type === "board" && !boards) || (type === "calendar" && !dates)}
            >
              {words.layouts[type]}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      ),
    };
    entries.splice(2, 0, layoutEntry);
  }
  return <MenuEntries entries={entries} onSelect={onSelect} />;
}

/** Selects what a name field holds as it takes the focus, so typing replaces it. */
const selectAll = (event: FocusEvent<HTMLInputElement>) => event.currentTarget.select();

/** The name field of the new-view form and of a rename. */
function NameField({
  defaultValue,
  inputRef,
}: {
  defaultValue: string;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const { messages } = useLocale();
  return (
    <Field name="label" className="min-w-0 flex-1">
      <FieldLabel>{messages.databaseView.viewName}</FieldLabel>
      <Input
        ref={inputRef}
        defaultValue={defaultValue}
        autoComplete="off"
        onFocus={selectAll}
        size="sm"
      />
    </Field>
  );
}

/** What the view forms send: the name typed. */
type NameValues = { label: string };

/**
 * The new-view form: its name („Neue Ansicht“, selected, so typing replaces it), its layout,
 * and for a board what its columns are made of, for a calendar the date it stands on. Enter in
 * the name makes it.
 */
function NewViewForm({
  inputRef,
  database,
  onDone,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  database?: string;
  onDone: () => void;
}) {
  const state = useDatabaseView("DatabaseViewSwitch");
  const { view, properties } = scopeOf(state, database);
  const { messages } = useLocale();
  const words = messages.databaseView;
  const actions = useViewActions(database);
  const groupable = properties.filter(canGroupBy);
  const datable = properties.filter(canDateBy);
  // It starts as the view shown is laid out, and a board by the grouping „Darstellung“ would
  // give it: the view's own where that can make columns, else the first property that can.
  const [type, setType] = useState<DatabaseViewType>(
    (view.type === "board" && groupable.length === 0) ||
      (view.type === "calendar" && datable.length === 0)
      ? "list"
      : view.type,
  );
  // A calendar stands on the view's own date property, else on the first.
  const [date, setDate] = useState<string | null>(
    calendarOf(properties, view)?.property.id ?? null,
  );
  const [groupBy, setGroupBy] = useState<string | null>(
    layoutPatch(properties, view, "board")?.groupBy ?? view.groupBy ?? null,
  );
  return (
    <Form<NameValues>
      data-slot="database-view-new-view"
      className="gap-3"
      onFormSubmit={({ label }) => {
        actions.add({ label, type, groupBy, date });
        onDone();
      }}
    >
      <NameField defaultValue={words.newView} inputRef={inputRef} />
      {/* A select: four layouts side by side are wider than the form. */}
      <SelectField
        name="layout"
        label={words.layout}
        size="sm"
        modal={false}
        items={viewLayouts.map((layout) => ({
          value: layout,
          label: words.layouts[layout],
          icon: viewIcons[layout],
          // A board needs a property to make its columns of, a calendar one of dates.
          disabled:
            (layout === "board" && groupable.length === 0) ||
            (layout === "calendar" && datable.length === 0),
        }))}
        value={type}
        onValueChange={(value) => {
          const next = viewLayouts.find((layout) => layout === value);
          if (next) setType(next);
        }}
      />
      {type === "board" && (
        <SelectField
          name="groupBy"
          label={words.groupBy}
          size="sm"
          modal={false}
          items={groupable.map((property) => ({
            value: property.id,
            label: property.label,
            icon: propertyIcon(property),
          }))}
          value={groupBy}
          onValueChange={(value) => setGroupBy(value)}
        />
      )}
      {type === "calendar" && datable.length > 1 && (
        <SelectField
          name="date"
          label={words.calendar.dateBy}
          size="sm"
          modal={false}
          items={datable.map((property) => ({
            value: property.id,
            label: property.label,
            icon: propertyIcon(property),
          }))}
          value={date}
          onValueChange={(value) => setDate(value)}
        />
      )}
      <Button type="submit" variant="primary" size="sm" className="self-end">
        {words.createView}
      </Button>
    </Form>
  );
}

/**
 * A view's form in a popover hung from `anchor` (or from its trigger, given as `trigger`): the
 * focus goes to its name field as it opens.
 */
function ViewPopover({
  open,
  onOpenChange,
  label,
  anchor,
  align = "start",
  finalFocus,
  trigger,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the popover holds, for assistive tech. */
  label: string;
  anchor?: RefObject<HTMLElement | null> | (() => HTMLElement | null);
  align?: "start" | "end";
  finalFocus?: () => HTMLElement | null;
  trigger?: ReactNode;
  className?: string;
  children: (inputRef: RefObject<HTMLInputElement | null>) => ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {trigger}
      <PopoverContent
        anchor={anchor}
        align={align}
        aria-label={label}
        initialFocus={inputRef}
        finalFocus={finalFocus}
        className={className}
      >
        {children(inputRef)}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The popover that renames a view, hung from what opened it (its segment, the key of
 * „Ansicht“): its name, selected, and the key that keeps it. Escape or a press beside it keeps
 * the old name. `database` names the database the view is of, where it is not the one on screen.
 */
export function RenameViewPopover({
  id,
  database,
  anchor,
  onClose,
}: {
  /** The view being renamed; `null` while none is. */
  id: string | null;
  database?: string;
  anchor: () => HTMLElement | null;
  onClose: () => void;
}) {
  const state = useDatabaseView("DatabaseViewSwitch");
  const { views } = scopeOf(state, database);
  const { messages } = useLocale();
  const actions = useViewActions(database);
  const target = views.find((entry) => entry.id === id);
  return (
    <ViewPopover
      open={target !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      label={messages.databaseView.renameView}
      anchor={anchor}
      finalFocus={anchor}
      className="w-80"
    >
      {(inputRef) =>
        target && (
          <Form<NameValues>
            key={target.id}
            data-slot="database-view-rename-view"
            className="flex-row items-end gap-2"
            onFormSubmit={({ label }) => {
              actions.rename(target.id, label);
              onClose();
            }}
          >
            <NameField defaultValue={target.label} inputRef={inputRef} />
            <Button type="submit" variant="primary" size="sm">
              {messages.databaseView.rename}
            </Button>
          </Form>
        )
      }
    </ViewPopover>
  );
}

export type DatabaseViewSwitchProps = {
  className?: string;
  /**
   * `segmented` (the default): the views side by side, the thumb on the one shown, „+“ at the
   * end. `corner`: the view shown as a quiet label in a corner of a `CardBar` (a
   * `SectionSelect`), which opens the list of every view, „Neue Ansicht“ at its foot: where a
   * row of segments would take up the bar.
   */
  variant?: "segmented" | "corner";
  /** In the corner: the end of the card's bar it sits at, as `SectionSelect`'s `corner`. */
  corner?: "start" | "end";
  /**
   * With several databases, how the segmented switch lays them out. `groups`: every
   * database's views in the one trough, each run under its database's symbol and name, a
   * hairline between them, so the thumb travels across all of them. `menu`: one key that says
   * the database and the view („Läufe / Alle“) and opens every view, grouped by database.
   * `auto` (the default): the groups where they fit in the toolbar's row beside its other
   * parts, else the menu (a phone, a narrow window, many views). The corner variant always
   * lists them grouped.
   *
   * With `auto`, a page from a server is painted in the form it keeps where one
   * `DatabaseViewToolbarSpacer` stands in the toolbar, right after the switch, or nothing else
   * does. Where other parts follow the switch directly, or a spacer stands before it, only a
   * script can tell what fits: the groups are painted, and the toolbar may move as the page
   * wakes. There, name a form or use the corner variant. The toolbar has to be given its width: in
   * a box as wide as its content (`w-fit`), or with a class that keeps the switch from growing
   * (`flex-none`), it is always the menu. Groups so small that they fit beside what is left of a
   * wrapped toolbar's first row stand there as well.
   */
  databases?: "auto" | "groups" | "menu";
  /**
   * Open from the start, for a still picture: the new-view form (`new`), or the menu of the
   * view shown (`menu`; in the corner, the list of views).
   */
  defaultOpen?: "new" | "menu";
};

/**
 * The switch between the views, each with its symbol and name. Where views may be made and
 * edited (`can.views`, on where the page keeps them), „+“ makes one (a name, a layout, for a
 * board its grouping), starting from the filters, the sort and the properties of the view shown,
 * and each view has a menu: a right click on it or a long press, the ⋯ that takes its symbol's
 * place under the pointer, a tap on the view shown on a touch screen, or F2 to rename it. Name
 * views by what they show („Offene Berichte“, „Nach Gerät“). More of them than there is room for
 * scroll sideways inside the switch, the view shown in sight.
 *
 * In a `DatabaseView` of several databases it chooses both: every database's views under its
 * name, and a view of another database shows that database. „+“ makes a view in the database on
 * screen; a view's menu edits the view where it stands.
 */
export function DatabaseViewSwitch({
  className,
  variant = "segmented",
  corner = "start",
  databases = "auto",
  defaultOpen,
}: DatabaseViewSwitchProps) {
  const several = useDatabaseView("DatabaseViewSwitch").databases.length > 0;
  if (variant === "corner") {
    return <CornerSwitch className={className} corner={corner} defaultOpen={defaultOpen} />;
  }
  if (several && databases === "auto") {
    return <FittedSwitch className={className} defaultOpen={defaultOpen} />;
  }
  if (several && databases === "menu") {
    return (
      <div data-slot="database-view-switch" data-form="menu" className="min-w-0">
        <DatabasesMenu className={className} defaultOpen={defaultOpen} />
      </div>
    );
  }
  return <SegmentedSwitch className={className} defaultOpen={defaultOpen} />;
}

/** The new-view form in a popover. */
function NewViewPopover({
  open,
  onOpenChange,
  anchor,
  align,
  trigger,
  label,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor?: RefObject<HTMLElement | null>;
  align: "start" | "end";
  trigger?: ReactNode;
  /** Its name: „Neue Ansicht“, or which database it is made in. */
  label?: string;
}) {
  const { messages } = useLocale();
  return (
    <ViewPopover
      open={open}
      onOpenChange={onOpenChange}
      label={label ?? messages.databaseView.newView}
      anchor={anchor}
      align={align}
      trigger={trigger}
    >
      {(inputRef) => <NewViewForm inputRef={inputRef} onDone={() => onOpenChange(false)} />}
    </ViewPopover>
  );
}

/** Between a database's id and its view's id in a segment's value. */
const SEPARATOR = "\u001f";

/** One database's run of views in the switch; with one database, the only run, unnamed. */
type Run = Pick<DatabaseSummary, "id" | "name" | "icon" | "views" | "editsViews">;

/** Where a choice of the switch leads: a view, and with several databases its database. */
type Choice = { database: string; view: string };

/**
 * The value of a view in the switch: its id, and with several databases its database's id
 * before it, since two databases may hold a view of one id.
 */
function choiceValue(several: boolean, database: string, view: string): string {
  return several ? `${database}${SEPARATOR}${view}` : view;
}

function choiceOf(value: string, database: string): Choice {
  const at = value.indexOf(SEPARATOR);
  return at === -1
    ? { database, view: value }
    : { database: value.slice(0, at), view: value.slice(at + SEPARATOR.length) };
}

/** How the switch lays out several databases. */
type Form = "groups" | "menu";

/**
 * A run's parts and their gaps: the switch's own, and the room it is known to take. As tall as the
 * trough, so its segments are: the chosen one is its thumb's seat until the page is awake.
 */
const runBox = "inline-flex h-full items-center gap-0.5";
const runDivider = "mx-1.5 h-4 w-px shrink-0";
const runName =
  "inline-flex items-center gap-1.5 ps-2 pe-1.5 text-control font-semibold whitespace-nowrap";
const segmentLabel = "inline-flex items-center gap-1.5";
const symbolBox = "inline-flex size-4 items-center justify-center";

/** A word's width without the word: no reader, no search and no test finds it a second time. */
function WordRoom({ children }: { children: string }) {
  return <span data-word-text={children} className={WRITTEN} />;
}

/** The groups' width, laid out as `SegmentedSwitch` lays them out. */
function GroupsRoom({ runs, adds }: { runs: readonly Run[]; adds: boolean }) {
  return (
    <span className="flex w-max items-center gap-1">
      <span className="inline-flex">
        {runs.map((run, index) => (
          <span key={run.id} className={runBox}>
            {index > 0 && <span className={runDivider} />}
            <span className={runName}>
              {run.icon && <span className={symbolBox} />}
              <WordRoom>{run.name}</WordRoom>
            </span>
            {run.views.map((entry) => (
              <SegmentRoom key={entry.id} shape="round">
                <span className={segmentLabel}>
                  <span className={symbolBox} />
                  <WordRoom>{entry.label}</WordRoom>
                </span>
              </SegmentRoom>
            ))}
          </span>
        ))}
      </span>
      {adds && <span className={buttonVariants({ size: "sm", iconOnly: true })} />}
    </span>
  );
}

/** The key's width, laid out as `DatabasesMenu` lays it out. */
function MenuRoom({ run, view }: { run: Run | undefined; view: DatabaseViewConfig }) {
  return (
    <span className={cn(buttonVariants({ size: "sm" }), "flex w-max")}>
      {run?.icon && <span className={symbolBox} />}
      <WordRoom>{run?.name ?? ""}</WordRoom>
      <WordRoom>/</WordRoom>
      <WordRoom>{view.label}</WordRoom>
      <ChevronDownGlyph className="shrink-0" />
    </span>
  );
}

/**
 * Which form of a `FittedSwitch` stands. Before the first look `null`: the stylesheet shows the
 * one that fits. In a row where it can tell (`database-switch.css`), its answer is read back;
 * elsewhere the groups' width with the rest of the row beside it (its spacer left out) is held
 * against the row's.
 */
function useShownForm(box: RefObject<HTMLElement | null>): Form | null {
  const [form, setForm] = useState<Form | null>(null);
  useLayoutEffect(() => {
    const element = box.current;
    const row = element?.parentElement;
    const room = element?.querySelector<HTMLElement>('[data-slot="database-view-switch-room"]');
    const groups = element?.querySelector<HTMLElement>(
      '[data-slot="database-view-switch-groups-room"] > *',
    );
    if (!element || !row || !room || !groups) return;
    /** The stylesheet's answer, which it gives to what stands in the room. */
    const told = (): Form | null => {
      const answer = getComputedStyle(room.firstElementChild ?? room)
        .getPropertyValue("--database-switch-form")
        .trim();
      return answer === "groups" || answer === "menu" ? answer : null;
    };
    const others = [...row.children].filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        child !== element &&
        !child.matches('[data-slot="database-view-toolbar-spacer"]'),
    );
    const measured = (): Form => {
      const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
      const beside = others.reduce((sum, child) => sum + child.offsetWidth + gap, 0);
      return groups.offsetWidth + beside <= row.clientWidth ? "groups" : "menu";
    };
    const check = () => {
      // Put away with the page around it (a tab's kept panel), it has no width to be judged by: it
      // stays as it is until it is shown.
      if (element.checkVisibility?.() === false) return;
      // Drawn for paper, the rules that tell what fits are off: the form that stands is printed.
      if (window.matchMedia("print").matches) return;
      setForm(told() ?? measured());
    };
    const observer = new ResizeObserver(check);
    // Where the stylesheet tells, the room it tells it by says enough, and the switch itself, which
    // alone hears of being shown again.
    const heard = told() ? [element, room] : [element, row, groups, ...others];
    for (const each of heard) observer.observe(each);
    check();
    return () => observer.disconnect();
  }, [box]);
  return form;
}

/**
 * The switch of several databases in the form that fits: the groups where they fit in the
 * toolbar's row beside its other parts, else the key. Which one, the stylesheet decides
 * (`database-switch.css`), so a page from a server is painted as it will stand: both forms are in
 * its markup, the one that does not fit put away (`display: none`). Once the page is awake only
 * the form that stands is kept, and the stylesheet hides nothing more: what is mounted shows.
 */
function FittedSwitch({
  className,
  defaultOpen,
}: Pick<DatabaseViewSwitchProps, "className" | "defaultOpen">) {
  const { databases, database, view } = useDatabaseView("DatabaseViewSwitch");
  const boxRef = useRef<HTMLDivElement>(null);
  const form = useShownForm(boxRef);
  const onScreen = databases.find((entry) => entry.id === database);
  return (
    <div
      ref={boxRef}
      data-slot="database-view-switch"
      data-fitted=""
      data-form={form ?? undefined}
      className={cn("min-w-0", className)}
    >
      {/* A box of its own: a page's class may lay out the outer one as it likes. */}
      <div className="w-full min-w-0">
        <div aria-hidden data-slot="database-view-switch-menu-room">
          <MenuRoom run={onScreen} view={view} />
        </div>
        <div data-slot="database-view-switch-measure">
          <div data-slot="database-view-switch-room">
            {form !== "menu" && (
              <div data-slot="database-view-switch-groups">
                <SegmentedSwitch defaultOpen={defaultOpen} fitted />
              </div>
            )}
            {form !== "groups" && (
              <div data-slot="database-view-switch-key">
                <DatabasesMenu defaultOpen={defaultOpen} />
              </div>
            )}
          </div>
          <div aria-hidden data-slot="database-view-switch-groups-room">
            <GroupsRoom runs={databases} adds={onScreen?.editsViews ?? false} />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The place of the segments: a row wider than it scrolls sideways inside itself and fades where
 * more views wait, as a row of tabs does. The view shown is brought into sight when the row first
 * shows, when another is chosen and when the room changes, and so is the one the keys reach. Where the views fit it is not seen: its
 * padding, taken back by the margin, is what the thumb's shadow and a segment's focus outline reach
 * past the trough, since a box that scrolls clips.
 */
function SegmentsRow({ value, children }: { value: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const glide = reduced ? "instant" : "smooth";
  const seen = useRef(value);
  const revealShown = (behavior: ScrollBehavior) => {
    const row = box.current;
    const segment = row?.querySelector<HTMLElement>('[data-slot="segment"][data-pressed]');
    if (row && segment) keepInView(row, segment, { behavior });
  };
  useEffect(() => {
    if (seen.current === value) return;
    seen.current = value;
    revealShown(glide);
  }, [value, glide]);
  useEffect(() => {
    const row = box.current;
    if (!row) return;
    // It reports once as it begins, which places the view shown at first.
    const observer = new ResizeObserver(() => revealShown("instant"));
    observer.observe(row);
    for (const child of row.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);
  return (
    <ScrollFade
      ref={box}
      axis="x"
      data-scroll-focus="own"
      // `static`: over what follows it, the padding would take presses that are not its own.
      // The browser scrolls to what takes the focus only where none of it was in sight.
      onFocus={({ currentTarget, target }) => {
        if (target.matches(":focus-visible"))
          keepInView(currentTarget, target, { behavior: glide });
      }}
      className="static -mx-2 -mt-1.5 -mb-3 flex max-w-[calc(100%+1rem)] [scrollbar-width:none] px-2 pt-1.5 pb-3"
    >
      {children}
    </ScrollFade>
  );
}

/** The views as segments, „+“ after them; with several databases, a run per database. */
function SegmentedSwitch({
  className,
  defaultOpen,
  fitted = false,
}: Pick<DatabaseViewSwitchProps, "className" | "defaultOpen"> & {
  /** It stands in a `FittedSwitch`, which is the switch to the page. */
  fitted?: boolean;
}) {
  const state = useDatabaseView("DatabaseViewSwitch");
  const { views, view, setView, setDatabase, can, database, databases } = state;
  const { messages } = useLocale();
  const words = messages.databaseView;
  const several = databases.length > 0;
  const coarse = useMediaQuery("(pointer: coarse)");
  const boxRef = useRef<HTMLDivElement>(null);
  const current = choiceValue(several, database, view.id);
  // The view whose ⋯ shows (under a fine pointer or the keyboard's focus), whose ⋯ menu is
  // open, whose context menu is open, and which is being renamed: by their values.
  const [hot, setHot] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(defaultOpen === "menu" ? current : null);
  const [contextFor, setContextFor] = useState(current);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [adding, setAdding] = useState(defaultOpen === "new");
  // Where the focus goes as a menu closes: the view renamed keeps none (its popover takes it),
  // a copy or a neighbour takes it from the view that left.
  const focusNext = useRef<string | false | null>(null);
  // Whether the press began on a ⋯, and whether that ⋯'s menu was open: then it closes it.
  const pressedKey = useRef(false);
  const pressedOpen = useRef(false);
  // The view whose ⋯ menu opened last, which the focus goes back to as it closes.
  const lastMenu = useRef<string | null>(null);
  // Whether the context menu is open: a long press opens it, and the tap that ends the press
  // does not open the ⋯ menu as well.
  const contextOpen = useRef(false);
  // The context menu is shown by the view the press began on, decided in that press: the state
  // of the render before it names the view pressed last.
  const [contextShown, setContextShown] = useState(false);
  const contextAim = useRef(current);

  const runs: readonly Run[] = several
    ? databases
    : [{ id: database, name: "", views, editsViews: can.views }];
  const onScreen = runs.find((run) => run.id === database);
  const edits = runs.some((run) => run.editsViews);
  const editsAt = (value: string) =>
    runs.find((run) => run.id === choiceOf(value, database).database)?.editsViews ?? false;

  const choose = (value: string) => {
    const choice = choiceOf(value, database);
    if (choice.database === database) setView(choice.view);
    else setDatabase(choice.database, choice.view);
  };

  // A menu opened from inside the segment has no trigger of its own, so the press that opens it
  // would count as one outside it, and close it again as it ends: it opens once the press is over.
  const openMenu = (value: string | null) => {
    if (value !== null) lastMenu.current = value;
    setTimeout(() => setMenuFor(value), 0);
  };

  /** Whether a press on a segment is on its ⋯. */
  const onMenuKey = (event: MouseEvent<HTMLElement>) => {
    const key = event.currentTarget.querySelector('[data-slot="database-view-switch-menu-key"]');
    if (!key) return false;
    const box = key.getBoundingClientRect();
    return (
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom
    );
  };

  const segmentOf = (value: string | null) =>
    value === null
      ? null
      : (boxRef.current?.querySelector<HTMLElement>(
          `[data-slot="segment"][data-value="${CSS.escape(value)}"]`,
        ) ?? null);

  /** The view a press on the switch is on, for its context menu: the one shown off a segment. */
  const aimContext = (target: EventTarget) => {
    const segment =
      target instanceof Element ? target.closest<HTMLElement>('[data-slot="segment"]') : null;
    const value = segment?.dataset.value ?? current;
    contextAim.current = value;
    setContextFor(value);
  };

  const act = (value: string, action: ViewAction) => {
    const choice = choiceOf(value, database);
    const actions = viewActionsOf(state, scopeOf(state, choice.database), words);
    const next = actions.run(choice.view, action, () => setRenaming(value));
    focusNext.current =
      typeof next === "string" ? choiceValue(several, choice.database, next) : next;
  };

  /** Where the focus goes as a view's menu closes. */
  const focusAfter = (value: string) => {
    const next = focusNext.current;
    focusNext.current = null;
    if (next === false) return false;
    // A view that is not drawn yet (a copy) takes it a frame later.
    if (next !== null && !segmentOf(next)) {
      requestAnimationFrame(() => segmentOf(next)?.focus());
      return false;
    }
    // A view deleted from its own menu has no segment left: the view shown takes it.
    return segmentOf(next ?? value) ?? segmentOf(current) ?? true;
  };

  const segmentsOf = (run: Run) =>
    run.views.map((entry: DatabaseViewConfig) => {
      const value = choiceValue(several, run.id, entry.id);
      const symbol = entry.icon ?? <Icon icon={viewIcons[entry.type]} size={16} />;
      const showsKey = hot === value;
      return (
        <Segment
          key={value}
          value={value}
          {...(run.editsViews && {
            onPointerEnter: (event: PointerEvent<HTMLElement>) => {
              if (event.pointerType !== "touch") setHot(value);
            },
            onPointerLeave: () => setHot((now) => (now === value ? null : now)),
            onFocus: (event: FocusEvent<HTMLElement>) => {
              if (event.currentTarget.matches(":focus-visible")) setHot(value);
            },
            onBlur: () => setHot((now) => (now === value ? null : now)),
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
              if (event.key !== "F2") return;
              event.preventDefault();
              setRenaming(value);
            },
          })}
          // A press on the ⋯ opens the view's menu, and neither chooses the view nor pulls the
          // thumb. The ⋯ is a pointer's way in (the keyboard has F2 and the context menu key, a
          // touch screen the long press and a tap on the view shown), not a button inside the
          // segment's button. The segment's label lies under the button (the thumb's copy of
          // it covers it), so a press lands on the button and is matched to the ⋯ by place.
          onPointerDownCapture={(event) => {
            pressedKey.current = showsKey && onMenuKey(event);
            if (!pressedKey.current) return;
            event.stopPropagation();
            pressedOpen.current = menuFor === value;
          }}
          onClickCapture={(event) => {
            const fromKey = pressedKey.current;
            pressedKey.current = false;
            // A click of the keys (Space, Enter) chooses the view, also after a press on the ⋯
            // that was let go elsewhere.
            if (!fromKey || event.detail === 0) return;
            event.stopPropagation();
            event.preventDefault();
            openMenu(pressedOpen.current ? null : value);
          }}
          onClick={() => {
            // A touch screen has no pointer to show the ⋯: a tap on the view shown opens it.
            if (coarse && run.editsViews && value === current && !contextOpen.current) {
              openMenu(value);
            }
          }}
        >
          <span className={segmentLabel}>
            <span className={cn(symbolBox, "relative")}>
              {/* The view's symbol gives way to the ⋯ under the pointer and comes back after it:
                  the two cross over, each fading and drawing in a little, never a cut. */}
              <span
                className={cn(
                  "inline-flex items-center justify-center transition-[opacity,scale] spring-snap motion-reduce:scale-100",
                  showsKey && "scale-75 opacity-0",
                )}
              >
                {symbol}
              </span>
              {run.editsViews && (
                <span
                  aria-hidden
                  // Named only while it shows: it is the ⋯ of the view under the pointer.
                  data-slot={showsKey ? "database-view-switch-menu-key" : undefined}
                  className={cn(
                    "absolute inset-0 inline-flex items-center justify-center text-fg-muted transition-[opacity,scale] spring-snap motion-reduce:scale-100",
                    !showsKey && "scale-75 opacity-0",
                  )}
                >
                  <Icon icon={MoreHorizontalIcon} size={16} />
                </span>
              )}
            </span>
            {entry.label}
          </span>
        </Segment>
      );
    });

  const control = (
    <SegmentedControl
      aria-label={words.views}
      // A pill (Justin, 2026-12-21): a choice of what is seen. Each view's symbol is its mark.
      shape="round"
      marks={false}
      value={current}
      onValueChange={choose}
      // While the row scrolls, a finger's sideways pull is the row's and not the thumb's: else the
      // views past its edge could not be reached.
      className="shrink-0 [[data-overflow]>&]:touch-auto"
    >
      {several
        ? runs.map((run, index) => (
            // A database's views, named by it for assistive tech: two may hold an „Alle“.
            <span
              key={run.id}
              role="group"
              aria-label={run.name}
              data-slot="database-view-switch-database"
              className={runBox}
            >
              {index > 0 && (
                <span
                  aria-hidden
                  data-slot="database-view-switch-divider"
                  className={cn(runDivider, "bg-hairline forced-colors:bg-[CanvasText]")}
                />
              )}
              {/* Its symbol and name head its views as a heading does, set apart from them by
                  weight and ink: a view is muted until chosen, the heading never is a choice. */}
              <span
                aria-hidden
                data-slot="database-view-switch-database-name"
                className={cn(runName, "text-fg select-none")}
              >
                {run.icon && <Icon icon={run.icon} size={16} className="text-accent" />}
                {run.name}
              </span>
              {segmentsOf(run)}
            </span>
          ))
        : runs.flatMap(segmentsOf)}
    </SegmentedControl>
  );

  const row = <SegmentsRow value={current}>{control}</SegmentsRow>;

  if (!edits && !several) {
    return <div className={cn("inline-flex max-w-full min-w-0", className)}>{row}</div>;
  }

  const menuTarget = menuFor === null ? null : choiceOf(menuFor, database);
  const menuView = menuTarget
    ? runs
        .find((run) => run.id === menuTarget.database)
        ?.views.find((entry) => entry.id === menuTarget.view)
    : undefined;
  const contextTarget = choiceOf(contextFor, database);
  const contextView = runs
    .find((run) => run.id === contextTarget.database)
    ?.views.find((entry) => entry.id === contextTarget.view);
  const renameTarget = renaming === null ? null : choiceOf(renaming, database);
  const addLabel = several && onScreen ? words.newViewIn(onScreen.name) : words.newView;
  return (
    <div
      data-slot={fitted ? undefined : "database-view-switch"}
      data-form={several && !fitted ? "groups" : undefined}
      className={cn("flex min-w-0 items-center gap-1", className)}
    >
      <ContextMenu
        open={contextShown}
        onOpenChange={(open) => {
          // Only a view that may be edited has a menu of its own: the view the press is on
          // decides, read from this press (a right click, a long press), not the last render.
          if (open && !editsAt(contextAim.current)) return;
          contextOpen.current = open;
          setContextShown(open);
        }}
      >
        <ContextMenuTrigger
          ref={boxRef}
          render={<div />}
          className="inline-flex min-w-0"
          // A long press opens without a `contextmenu` on some phones: the press aims as well.
          onPointerDownCapture={(event) => aimContext(event.target)}
          onContextMenuCapture={(event) => aimContext(event.target)}
        >
          {row}
        </ContextMenuTrigger>
        <ContextMenuContent
          aria-label={contextView ? words.viewMenu(contextView.label) : undefined}
          finalFocus={() => focusAfter(contextFor)}
        >
          <ViewMenuEntries
            id={contextTarget.view}
            database={contextTarget.database}
            onSelect={(action) => act(contextFor, action)}
          />
        </ContextMenuContent>
      </ContextMenu>
      {edits && (
        <Menu
          open={menuView !== undefined}
          onOpenChange={(open) => {
            if (!open) setMenuFor(null);
          }}
          {...nonModal}
        >
          <MenuContent
            anchor={() => segmentOf(menuFor)}
            aria-label={menuView ? words.viewMenu(menuView.label) : undefined}
            finalFocus={() => focusAfter(lastMenu.current ?? current)}
          >
            {menuTarget && menuView && menuFor !== null && (
              <ViewMenuEntries
                id={menuTarget.view}
                database={menuTarget.database}
                onSelect={(action) => act(menuFor, action)}
              />
            )}
          </MenuContent>
        </Menu>
      )}
      {onScreen?.editsViews && (
        <NewViewPopover
          open={adding}
          onOpenChange={setAdding}
          align="start"
          label={addLabel}
          trigger={
            <PopoverTrigger
              render={<Button variant="quiet" size="sm" iconOnly aria-label={addLabel} />}
            >
              <Icon icon={Add01Icon} size={16} />
            </PopoverTrigger>
          }
        />
      )}
      {edits && (
        <RenameViewPopover
          id={renameTarget?.view ?? null}
          database={renameTarget?.database}
          anchor={() => segmentOf(renaming)}
          onClose={() => setRenaming(null)}
        />
      )}
    </div>
  );
}

/**
 * Several databases in one key: the database and the view it shows („Läufe / Alle“), which opens
 * every view grouped under its database's symbol and name, „Neue Ansicht“ at the foot. Where the
 * groups of segments have no room: a phone, or many views.
 */
function DatabasesMenu({
  className,
  defaultOpen,
}: Pick<DatabaseViewSwitchProps, "className" | "defaultOpen">) {
  const { databases, database, view, setView, setDatabase } = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [adding, setAdding] = useState(defaultOpen === "new");
  const onScreen = databases.find((entry) => entry.id === database);
  const current = choiceValue(true, database, view.id);
  const choose = (value: unknown) => {
    if (typeof value !== "string") return;
    const choice = choiceOf(value, database);
    if (choice.database === database) setView(choice.view);
    else setDatabase(choice.database, choice.view);
  };
  const addLabel = onScreen ? words.newViewIn(onScreen.name) : words.newView;
  return (
    <span ref={anchorRef} className="inline-flex max-w-full min-w-0">
      <Menu defaultOpen={defaultOpen === "menu"} {...nonModal}>
        <MenuTrigger
          render={
            <Button
              variant="secondary"
              size="sm"
              data-slot="database-view-switch-menu"
              className={cn("group max-w-full min-w-0", className)}
            />
          }
        >
          {/* Named as it reads, „Ansichten: Läufe, Alle“; the slash is only seen. */}
          <span className="sr-only">{`${words.views}: `}</span>
          {onScreen?.icon && (
            <Icon icon={onScreen.icon} size={16} className="shrink-0 text-fg-muted" />
          )}
          <span className="shrink-0 text-fg-muted">{onScreen?.name}</span>
          <span aria-hidden className="shrink-0 text-fg-muted">
            /
          </span>
          <span className="sr-only">, </span>
          <span className="truncate">{view.label}</span>
          <ChevronDownGlyph className="shrink-0 text-fg-muted transition-[rotate] spring-seat group-data-popup-open:rotate-180 motion-reduce:transition-none" />
        </MenuTrigger>
        <MenuContent align="start" aria-label={words.views} className={listScroll}>
          {/* One radio group per database, each with the current value: the arrows and
              typeahead run on across them. */}
          {databases.map((entry) => (
            <MenuRadioGroup key={entry.id} value={current} onValueChange={choose}>
              <MenuGroupLabel className="flex items-center gap-1.5">
                {entry.icon && <Icon icon={entry.icon} size={14} />}
                {entry.name}
              </MenuGroupLabel>
              {entry.views.map((each) => (
                <MenuRadioItem
                  key={each.id}
                  value={choiceValue(true, entry.id, each.id)}
                  label={each.label}
                  closeOnClick
                  {...(each.icon === undefined && { icon: viewIcons[each.type] })}
                >
                  {each.icon}
                  {each.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          ))}
          {onScreen?.editsViews && (
            <>
              <MenuSeparator />
              <MenuItem icon={Add01Icon} onClick={() => setAdding(true)}>
                {addLabel}
              </MenuItem>
            </>
          )}
        </MenuContent>
      </Menu>
      {onScreen?.editsViews && (
        <NewViewPopover
          open={adding}
          onOpenChange={setAdding}
          anchor={anchorRef}
          align="start"
          label={addLabel}
        />
      )}
    </span>
  );
}

/**
 * The view shown as a `SectionSelect` in a card's corner; „Neue Ansicht“ at the list's foot.
 * With several databases its list groups the views under their databases' names, and the label
 * says the database before the view („Läufe / Alle“).
 */
function CornerSwitch({
  className,
  corner,
  defaultOpen,
}: Pick<DatabaseViewSwitchProps, "className" | "defaultOpen"> & { corner: "start" | "end" }) {
  const { views, view, setView, setDatabase, can, database, databases } =
    useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [adding, setAdding] = useState(defaultOpen === "new");
  const several = databases.length > 0;
  const onScreen = databases.find((entry) => entry.id === database);
  const editsViews = several ? (onScreen?.editsViews ?? false) : can.views;
  const sectionOf = (run: string, entry: DatabaseViewConfig) => ({
    value: choiceValue(several, run, entry.id),
    label: entry.label,
    // The view's own symbol where it names one, as in the segments.
    ...(entry.icon === undefined ? { icon: viewIcons[entry.type] } : { mark: entry.icon }),
  });
  const addLabel = several && onScreen ? words.newViewIn(onScreen.name) : words.newView;
  return (
    <span ref={anchorRef} data-slot="database-view-switch" className="inline-flex min-w-0">
      <SectionSelect
        value={choiceValue(several, database, view.id)}
        onValueChange={(value) => {
          const choice = choiceOf(value, database);
          if (choice.database === database) setView(choice.view);
          else setDatabase(choice.database, choice.view);
        }}
        label={words.views}
        corner={corner}
        defaultOpen={defaultOpen === "menu"}
        {...nonModal}
        className={className}
        groupInTrigger={several}
        sections={
          several
            ? databases.map((entry) => ({
                label: entry.name,
                sections: entry.views.map((each) => sectionOf(entry.id, each)),
              }))
            : views.map((entry) => sectionOf(database, entry))
        }
        footer={
          editsViews ? (
            <MenuItem icon={Add01Icon} onClick={() => setAdding(true)}>
              {addLabel}
            </MenuItem>
          ) : undefined
        }
      />
      {editsViews && (
        <NewViewPopover
          open={adding}
          onOpenChange={setAdding}
          anchor={anchorRef}
          align={corner}
          label={addLabel}
        />
      )}
    </span>
  );
}
