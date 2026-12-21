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
  useRef,
  useState,
} from "react";

import { Button } from "@/components/button/button";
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
import { Menu, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem } from "@/components/menu/menu";
import { MenuEntries, type MenuEntry } from "@/components/menu/menu-entries";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/popover/popover";
import { SectionSelect } from "@/components/section-select/section-select";
import { Segment, SegmentedControl } from "@/components/segmented-control/segmented-control";
import { SelectField } from "@/components/select-field/select-field";
import { cn } from "@/lib/cn";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";

import { useDatabaseView } from "./database-view-context";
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
import type { DatabaseViewConfig, DatabaseViewType } from "./types";

/** What a view's menu does. */
export type ViewAction = "rename" | "duplicate" | "layout" | "delete";

/**
 * What can be done to the views from the switch, each written through `onViewsChange`: a new
 * one shown at once, a copy shown at once, and where the view shown is deleted, its neighbour.
 */
export function useViewActions() {
  const { views, view, properties, writeViews, createViewId, announce } =
    useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const words = messages.databaseView;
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
      writeViews([...views, next], next.id);
      announce(words.viewCreated(label));
    },
    rename: (id: string, typed: string) => {
      // As a record's title is renamed: trimmed, on one line, and never to nothing.
      const label = nameToTake(typed, byId(id)?.label ?? "", false);
      if (label !== undefined) writeViews(patchView(views, id, { label }));
    },
    /** Returns the copy's id. */
    duplicate: (id: string): string | undefined => {
      const original = byId(id);
      if (!original) return undefined;
      const copy = { id: createViewId(), label: words.viewCopy(original.label) };
      writeViews(duplicateView(views, id, copy), copy.id);
      return copy.id;
    },
    layout: (id: string, type: DatabaseViewType) => {
      const target = byId(id);
      const patch = target && target.type !== type ? layoutPatch(properties, target, type) : null;
      // The view shown is drawn anew in its new layout.
      if (patch) writeViews(patchView(views, id, patch), id === view.id ? id : undefined);
    },
    /** Returns its neighbour, which is shown in its place where it was the view shown. */
    remove: (id: string): string | undefined => {
      const target = byId(id);
      const left = removeView(views, id);
      if (!target || !left) return undefined;
      writeViews(left.views, id === view.id ? left.neighbour : undefined);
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
 * closed menu builds none.
 */
export function ViewMenuEntries({
  id,
  layout = true,
  onSelect,
}: {
  id: string;
  layout?: boolean;
  onSelect: (action: ViewAction) => void;
}) {
  const { views, properties } = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const actions = useViewActions();
  const target = views.find((entry) => entry.id === id);
  if (!target) return null;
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
  onDone,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  onDone: () => void;
}) {
  const { view, properties } = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const actions = useViewActions();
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
 * the old name.
 */
export function RenameViewPopover({
  id,
  anchor,
  onClose,
}: {
  /** The view being renamed; `null` while none is. */
  id: string | null;
  anchor: () => HTMLElement | null;
  onClose: () => void;
}) {
  const { views } = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const actions = useViewActions();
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
 * views by what they show („Offene Berichte“, „Nach Gerät“).
 */
export function DatabaseViewSwitch({
  className,
  variant = "segmented",
  corner = "start",
  defaultOpen,
}: DatabaseViewSwitchProps) {
  return variant === "corner" ? (
    <CornerSwitch className={className} corner={corner} defaultOpen={defaultOpen} />
  ) : (
    <SegmentedSwitch className={className} defaultOpen={defaultOpen} />
  );
}

/** The new-view form in a popover. */
function NewViewPopover({
  open,
  onOpenChange,
  anchor,
  align,
  trigger,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor?: RefObject<HTMLElement | null>;
  align: "start" | "end";
  trigger?: ReactNode;
}) {
  const { messages } = useLocale();
  return (
    <ViewPopover
      open={open}
      onOpenChange={onOpenChange}
      label={messages.databaseView.newView}
      anchor={anchor}
      align={align}
      trigger={trigger}
    >
      {(inputRef) => <NewViewForm inputRef={inputRef} onDone={() => onOpenChange(false)} />}
    </ViewPopover>
  );
}

/** The views as segments, „+“ after them. */
function SegmentedSwitch({
  className,
  defaultOpen,
}: Pick<DatabaseViewSwitchProps, "className" | "defaultOpen">) {
  const { views, view, setView, can } = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const actions = useViewActions();
  const coarse = useMediaQuery("(pointer: coarse)");
  const boxRef = useRef<HTMLDivElement>(null);
  // The view whose ⋯ shows (under a fine pointer or the keyboard's focus), whose ⋯ menu is
  // open, whose context menu is open, and which is being renamed.
  const [hot, setHot] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(defaultOpen === "menu" ? view.id : null);
  const [contextFor, setContextFor] = useState(view.id);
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

  // A menu opened from inside the segment has no trigger of its own, so the press that opens it
  // would count as one outside it, and close it again as it ends: it opens once the press is over.
  const openMenu = (id: string | null) => {
    if (id !== null) lastMenu.current = id;
    setTimeout(() => setMenuFor(id), 0);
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

  const segmentOf = (id: string | null) =>
    id === null
      ? null
      : (boxRef.current?.querySelector<HTMLElement>(
          `[data-slot="segment"][data-value="${CSS.escape(id)}"]`,
        ) ?? null);

  const act = (id: string, action: ViewAction) => {
    focusNext.current = actions.run(id, action, () => setRenaming(id));
  };

  /** Where the focus goes as a view's menu closes. */
  const focusAfter = (id: string) => {
    const next = focusNext.current;
    focusNext.current = null;
    if (next === false) return false;
    // A view that is not drawn yet (a copy) takes it a frame later.
    if (next !== null && !segmentOf(next)) {
      requestAnimationFrame(() => segmentOf(next)?.focus());
      return false;
    }
    // A view deleted from its own menu has no segment left: the view shown takes it.
    return segmentOf(next ?? id) ?? segmentOf(view.id) ?? true;
  };

  const control = (
    <SegmentedControl
      aria-label={words.views}
      value={view.id}
      onValueChange={setView}
      // On the outermost part: the segments alone, or the box that holds them and „+“.
      className={can.views ? undefined : className}
    >
      {views.map((entry: DatabaseViewConfig) => {
        const symbol = entry.icon ?? <Icon icon={viewIcons[entry.type]} size={16} />;
        const showsKey = hot === entry.id;
        return (
          <Segment
            key={entry.id}
            value={entry.id}
            {...(can.views && {
              onPointerEnter: (event: PointerEvent<HTMLElement>) => {
                if (event.pointerType !== "touch") setHot(entry.id);
              },
              onPointerLeave: () => setHot((now) => (now === entry.id ? null : now)),
              onFocus: (event: FocusEvent<HTMLElement>) => {
                if (event.currentTarget.matches(":focus-visible")) setHot(entry.id);
              },
              onBlur: () => setHot((now) => (now === entry.id ? null : now)),
              onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                if (event.key !== "F2") return;
                event.preventDefault();
                setRenaming(entry.id);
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
              pressedOpen.current = menuFor === entry.id;
            }}
            onClickCapture={(event) => {
              const fromKey = pressedKey.current;
              pressedKey.current = false;
              // A click of the keys (Space, Enter) chooses the view, also after a press on the ⋯
              // that was let go elsewhere.
              if (!fromKey || event.detail === 0) return;
              event.stopPropagation();
              event.preventDefault();
              openMenu(pressedOpen.current ? null : entry.id);
            }}
            onClick={() => {
              // A touch screen has no pointer to show the ⋯: a tap on the view shown opens it.
              if (coarse && can.views && entry.id === view.id && !contextOpen.current) {
                openMenu(entry.id);
              }
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="relative inline-flex size-4 items-center justify-center">
                <span className={showsKey ? "invisible" : "contents"}>{symbol}</span>
                {showsKey && (
                  <span
                    aria-hidden
                    data-slot="database-view-switch-menu-key"
                    className="absolute inset-0 inline-flex items-center justify-center text-fg-muted"
                  >
                    <Icon icon={MoreHorizontalIcon} size={16} />
                  </span>
                )}
              </span>
              {entry.label}
            </span>
          </Segment>
        );
      })}
    </SegmentedControl>
  );

  if (!can.views) return control;

  const menuTarget = views.find((entry) => entry.id === menuFor);
  const contextTarget = views.find((entry) => entry.id === contextFor);
  return (
    <div
      data-slot="database-view-switch"
      className={cn("flex min-w-0 items-center gap-1", className)}
    >
      <ContextMenu
        onOpenChange={(open) => {
          contextOpen.current = open;
        }}
      >
        <ContextMenuTrigger
          ref={boxRef}
          render={<div />}
          className="inline-flex min-w-0"
          onContextMenuCapture={(event) => {
            const segment =
              event.target instanceof Element
                ? event.target.closest<HTMLElement>('[data-slot="segment"]')
                : null;
            setContextFor(segment?.dataset.value ?? view.id);
          }}
        >
          {control}
        </ContextMenuTrigger>
        <ContextMenuContent
          aria-label={contextTarget ? words.viewMenu(contextTarget.label) : undefined}
          finalFocus={() => focusAfter(contextFor)}
        >
          <ViewMenuEntries id={contextFor} onSelect={(action) => act(contextFor, action)} />
        </ContextMenuContent>
      </ContextMenu>
      <Menu
        open={menuTarget !== undefined}
        onOpenChange={(open) => {
          if (!open) setMenuFor(null);
        }}
        {...nonModal}
      >
        <MenuContent
          anchor={() => segmentOf(menuFor)}
          aria-label={menuTarget ? words.viewMenu(menuTarget.label) : undefined}
          finalFocus={() => focusAfter(lastMenu.current ?? view.id)}
        >
          {menuTarget && (
            <ViewMenuEntries id={menuTarget.id} onSelect={(action) => act(menuTarget.id, action)} />
          )}
        </MenuContent>
      </Menu>
      <NewViewPopover
        open={adding}
        onOpenChange={setAdding}
        align="start"
        trigger={
          <PopoverTrigger
            render={<Button variant="quiet" size="sm" iconOnly aria-label={words.newView} />}
          >
            <Icon icon={Add01Icon} size={16} />
          </PopoverTrigger>
        }
      />
      <RenameViewPopover
        id={renaming}
        anchor={() => segmentOf(renaming)}
        onClose={() => setRenaming(null)}
      />
    </div>
  );
}

/** The view shown as a `SectionSelect` in a card's corner; „Neue Ansicht“ at the list's foot. */
function CornerSwitch({
  className,
  corner,
  defaultOpen,
}: Pick<DatabaseViewSwitchProps, "className" | "defaultOpen"> & { corner: "start" | "end" }) {
  const { views, view, setView, can } = useDatabaseView("DatabaseViewSwitch");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [adding, setAdding] = useState(defaultOpen === "new");
  return (
    <span ref={anchorRef} data-slot="database-view-switch" className="inline-flex min-w-0">
      <SectionSelect
        value={view.id}
        onValueChange={setView}
        label={words.views}
        corner={corner}
        defaultOpen={defaultOpen === "menu"}
        {...nonModal}
        className={className}
        sections={views.map((entry) => ({
          value: entry.id,
          label: entry.label,
          // The view's own symbol where it names one, as in the segments.
          ...(entry.icon === undefined ? { icon: viewIcons[entry.type] } : { mark: entry.icon }),
        }))}
        footer={
          can.views ? (
            <MenuItem icon={Add01Icon} onClick={() => setAdding(true)}>
              {words.newView}
            </MenuItem>
          ) : undefined
        }
      />
      {can.views && (
        <NewViewPopover open={adding} onOpenChange={setAdding} anchor={anchorRef} align={corner} />
      )}
    </span>
  );
}
