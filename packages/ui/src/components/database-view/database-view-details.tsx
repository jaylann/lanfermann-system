"use client";

import { type ComponentProps, useState } from "react";

import { EditableName } from "@/components/editable-name/editable-name";
import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

import { may } from "./abilities";
import { useDatabaseView, useRecordWords } from "./database-view-context";
import { showsValue } from "./database-view-value";
import { changeOf, unknownOf } from "./model";
import { titleLangOf } from "./parts";
import { PropertyEditor } from "./property-editor";
import { propertyIcon } from "./property-icon";
import type { DatabaseItem, DatabaseProperty } from "./types";
import { hintOf } from "./value-details";

/** A property's change context, where its record shows a change and the hint says it not already. */
function contextOf(property: DatabaseProperty | undefined, item: DatabaseItem): string | undefined {
  if (!property || property.type !== "number" || !changeOf(property, item.values)) return undefined;
  const context = property.change?.context;
  return context === property.hint ? undefined : context;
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

/**
 * Why the value at `index` is not known, unless the one right above it says the same: said once for
 * a run of them, and again after a value that is known.
 */
function reasonAt(
  properties: readonly DatabaseProperty[],
  item: DatabaseItem,
  index: number,
): string | undefined {
  const [before, own] = [index - 1, index].map((at) => {
    const property = properties[at];
    return (property && unknownOf(property, item)?.reason.trim()) || undefined;
  });
  return own === before ? undefined : own;
}

/** Words under a value, which start where it does. */
const noteUnder = "col-start-2 -mt-1 min-w-0 px-2 pb-1 text-sm wrap-break-word text-fg-muted";

export type DatabaseViewDetailsProps = Omit<ComponentProps<"div">, "children"> & {
  /** The record whose details are shown. */
  id: string;
};

/**
 * Everything one record holds, each value changed where it stands, the empty ones too
 * („Termin hinzufügen“): what opens beside the view when a record is opened. Each label stands
 * after its property's symbol. A press on the title changes it (unless `can.rename` is off).
 * An empty read-only value is left out, unless its property says why it is missing (`unknown`).
 * Put it inside the `DatabaseView`, so it reads and writes the same records.
 *
 * It brings no spacing of its own: what holds it gives it. Beside the view that is a
 * `StickyDetailPane padded` in a `DetailPaneLayout` with `onOpenChange`, which gives it the
 * card's inner spacing and, on a phone, draws it in a sheet from the bottom instead of a pane.
 */
export function DatabaseViewDetails({ id, className, ...props }: DatabaseViewDetailsProps) {
  const { items, properties, commit, can } = useDatabaseView("DatabaseViewDetails");
  const words = useRecordWords();
  const [renaming, setRenaming] = useState(false);
  const item = items.find((entry) => entry.id === id);
  if (!item) return null;
  const titleLang = titleLangOf(item);
  // An empty value nobody may set here says nothing, unless the page says why it is missing.
  const drawn = properties.filter(
    (property) =>
      !property.readOnly ||
      showsValue(property, item.values[property.id]) ||
      unknownOf(property, item) !== undefined,
  );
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
        {drawn.map((property, index) => {
          const context = contextAt(drawn, item, index);
          const reason = reasonAt(drawn, item, index);
          const hint = hintOf(property, item);
          const details = hint && "details" in hint ? hint.details : null;
          return (
            <div key={property.id} className="contents">
              <dt className="flex min-h-(--control-md) items-center gap-2 text-sm text-fg-muted">
                <Icon icon={propertyIcon(property)} size={16} />
                {property.label}
              </dt>
              <dd className="flex min-w-0 items-center">
                <PropertyEditor item={item} property={property} place="details" />
              </dd>
              {/* The value's words are followed by it for assistive tech (`DatabaseViewValue`). */}
              {reason !== undefined && (
                <dd aria-hidden data-slot="database-view-reason" className={noteUnder}>
                  {reason}
                </dd>
              )}
              {/* What values count and what their changes are held against is said once, under the
                  first of a run that shares it, not under each. */}
              {property.hint && property.hint !== drawn[index - 1]?.hint && (
                <dd data-slot="database-view-hint" className={noteUnder}>
                  {property.hint}
                </dd>
              )}
              {context !== undefined && (
                <dd data-slot="database-view-change-context" className={noteUnder}>
                  {context}
                </dd>
              )}
              {details !== null && (
                <dd
                  data-slot="database-view-value-details"
                  className="col-span-2 min-w-0 ps-6 pb-2 text-sm wrap-break-word"
                >
                  {details}
                </dd>
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
