"use client";

import { type ComponentProps, useState } from "react";

import { EditableName } from "@/components/editable-name/editable-name";
import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { may } from "./abilities";
import { useDatabaseView } from "./database-view-context";
import { showsValue } from "./database-view-value";
import { changeOf } from "./model";
import { titleLangOf } from "./parts";
import { PropertyEditor } from "./property-editor";
import { propertyIcon } from "./property-icon";
import type { DatabaseItem, DatabaseProperty } from "./types";

/** A property's change context, where its record shows a change at all. */
function contextOf(property: DatabaseProperty | undefined, item: DatabaseItem): string | undefined {
  if (!property || property.type !== "number" || !changeOf(property, item.values)) return undefined;
  return property.change?.context;
}

/**
 * The context to write under the property at `index`: its own, unless the last property before
 * it that shows a change already said the same.
 */
function contextAt(
  properties: readonly DatabaseProperty[],
  item: DatabaseItem,
  index: number,
): string | undefined {
  const own = contextOf(properties[index], item);
  if (own === undefined) return undefined;
  const before = properties
    .slice(0, index)
    .map((property) => contextOf(property, item))
    .findLast((context) => context !== undefined);
  return before === own ? undefined : own;
}

export type DatabaseViewDetailsProps = Omit<ComponentProps<"div">, "children"> & {
  /** The record whose details are shown. */
  id: string;
};

/**
 * Everything one record holds, each value changed where it stands, the empty ones too
 * („Termin hinzufügen“): what opens beside the view when a record is opened. Each label stands
 * after its property's symbol. A press on the title changes it (unless `can.rename` is off).
 * An empty read-only value is left out. Put it inside the `DatabaseView`, so it reads and writes
 * the same records.
 *
 * It brings no spacing of its own: what holds it gives it. Beside the view that is a
 * `StickyDetailPane padded` in a `DetailPaneLayout` with `onOpenChange`, which gives it the
 * card's inner spacing and, on a phone, draws it in a sheet from the bottom instead of a pane.
 */
export function DatabaseViewDetails({ id, className, ...props }: DatabaseViewDetailsProps) {
  const { items, properties, commit, can } = useDatabaseView("DatabaseViewDetails");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const [renaming, setRenaming] = useState(false);
  const item = items.find((entry) => entry.id === id);
  if (!item) return null;
  const titleLang = titleLangOf(item);
  return (
    <div
      data-slot="database-view-details"
      className={cn("flex min-w-0 flex-col gap-5", className)}
      {...props}
    >
      <h2 className="text-xl leading-snug font-semibold text-balance text-fg">
        {!may(can, "rename", item) ? (
          <span lang={titleLang} className={cn(!item.title && "text-fg-muted")}>
            {item.title || words.untitled}
          </span>
        ) : renaming ? (
          <EditableName
            value={item.title}
            editing
            multiline
            label={words.title}
            lang={item.titleLang}
            placeholder={words.titlePlaceholder}
            onEditingChange={setRenaming}
            onRename={(title) => {
              commit({ type: "update", ids: [item.id], patch: { title } });
              return undefined;
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => setRenaming(true)}
            lang={titleLang}
            className={cn(
              "-mx-1 cursor-text rounded-sm px-1 text-left hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
              !item.title && "text-fg-muted",
            )}
          >
            {item.title || words.untitled}
          </button>
        )}
      </h2>
      <dl
        aria-label={words.details.replace("{title}", item.title || words.untitled)}
        className="grid grid-cols-[minmax(6rem,auto)_minmax(0,1fr)] items-center gap-x-4 gap-y-0.5"
      >
        {properties.map((property, index) =>
          // An empty value nobody may set here says nothing.
          property.readOnly && !showsValue(property, item.values[property.id]) ? null : (
            <div key={property.id} className="contents">
              <dt className="flex min-h-(--control-md) items-center gap-2 text-sm text-fg-muted">
                <Icon icon={propertyIcon(property)} size={16} />
                {property.label}
              </dt>
              <dd className="flex min-w-0 items-center">
                <PropertyEditor item={item} property={property} place="details" />
              </dd>
              {/* What the changes are held against, said once under the first of a run of
                  values that share it, not under each. */}
              {contextAt(properties, item, index) !== undefined && (
                <dd
                  data-slot="database-view-change-context"
                  className="col-start-2 -mt-1 px-2 pb-1 text-sm text-fg-muted"
                >
                  {contextAt(properties, item, index)}
                </dd>
              )}
            </div>
          ),
        )}
      </dl>
    </div>
  );
}
