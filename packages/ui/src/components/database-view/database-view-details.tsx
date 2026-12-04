"use client";

import { type ComponentProps, useState } from "react";

import { EditableName } from "@/components/editable-name/editable-name";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { useDatabaseView } from "./database-view-context";
import { PropertyEditor } from "./property-editor";

export type DatabaseViewDetailsProps = Omit<ComponentProps<"div">, "children"> & {
  /** The record whose details are shown. */
  id: string;
};

/**
 * Everything one record holds, each value changed where it stands, the empty ones too
 * („Termin hinzufügen“): what opens beside the view (in a `DetailPane`, or a `Drawer` on a
 * phone) when a record is opened. A press on the title changes it. Put it inside the
 * `DatabaseView`, so it reads and writes the same records.
 */
export function DatabaseViewDetails({ id, className, ...props }: DatabaseViewDetailsProps) {
  const { items, properties, commit } = useDatabaseView("DatabaseViewDetails");
  const { messages } = useLocale();
  const words = messages.databaseView;
  const [renaming, setRenaming] = useState(false);
  const item = items.find((entry) => entry.id === id);
  if (!item) return null;
  return (
    <div
      data-slot="database-view-details"
      className={cn("flex min-w-0 flex-col gap-5", className)}
      {...props}
    >
      <h2 className="text-xl leading-snug font-semibold text-balance text-fg">
        {renaming ? (
          <EditableName
            value={item.title}
            editing
            multiline
            label={words.title}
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
        {properties.map((property) => (
          <div key={property.id} className="contents">
            <dt className="flex min-h-(--control-md) items-center text-sm text-fg-muted">
              {property.label}
            </dt>
            <dd className="flex min-w-0 items-center">
              <PropertyEditor item={item} property={property} place="details" />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
