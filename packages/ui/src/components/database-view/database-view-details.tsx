"use client";

import { type ComponentProps, useState } from "react";

import { EditableName } from "@/components/editable-name/editable-name";
import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { useDatabaseView } from "./database-view-context";
import { showsValue } from "./database-view-value";
import { titleLangOf } from "./parts";
import { PropertyEditor } from "./property-editor";
import { propertyIcon } from "./property-icon";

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
        {!can.rename ? (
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
        {properties.map((property) =>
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
            </div>
          ),
        )}
      </dl>
    </div>
  );
}
