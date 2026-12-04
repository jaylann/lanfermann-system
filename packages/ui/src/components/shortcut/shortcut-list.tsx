import { type ComponentProps, Fragment, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { alternatives, type Platform } from "@/lib/shortcut";
import { Localized } from "@/locale/localized";
import { getMessages, type Locale } from "@/locale/messages";

import { Shortcut } from "./shortcut";

/** One row of a `ShortcutList`: what the keys do, and the keys. */
export type ShortcutListItem = {
  /** What the keys do, worded like the menu entry or the button they stand for: „Neuer Ordner“. */
  label: ReactNode;
  /**
   * The shortcut, written like the `keys` of a `Shortcut`, or several that do the same
   * (`["j", "down"]`): they stand side by side with „oder“ between them.
   */
  keys: string | readonly string[];
};

/** The rows of a `ShortcutList` that act on one thing. */
export type ShortcutListGroup = {
  /** What its keys act on, a noun: „Ordner“, „Auswahl“. Left out for a list of one group. */
  title?: ReactNode;
  items: readonly ShortcutListItem[];
};

export type ShortcutListProps = Omit<ComponentProps<"div">, "children"> & {
  groups: readonly ShortcutListGroup[];
  /** The outline level of the group titles. `3`, under the title of the dialog it stands in. */
  level?: 2 | 3 | 4;
  /** Draw the keys for this keyboard, whatever the reader has: for a page that documents both. */
  platform?: Platform;
  /**
   * The language of the keys' words and of „oder“. Left out, the one of the nearest
   * `LocaleProvider` (German without one).
   */
  locale?: Locale;
  /** The word between two shortcuts that do the same. „oder“ unless said otherwise. */
  orLabel?: string;
};

/**
 * The keys of a page, listed by what they act on: the sheet a `?` key opens, or a page of help.
 * Each row says what its keys do and shows them on the reader's keyboard. Put it into a
 * `Dialog` of the page's own („Tastenkürzel“), and build it from the same table the page binds
 * with `useShortcuts`, so the sheet lists every key that answers and none that does not.
 *
 * Word a row like the entry it stands for, the thing first („Ordner darüber“, „Auswahl
 * aufheben“), and a group by what its keys act on. Server-safe.
 */
export function ShortcutList({
  groups,
  level = 3,
  platform,
  locale,
  orLabel,
  className,
  ...props
}: ShortcutListProps) {
  const Title = `h${level}` as const;
  const or =
    orLabel ??
    (locale ? getMessages(locale).shortcutList.or : <Localized ns="shortcutList" name="or" />);
  return (
    <div data-slot="shortcut-list" className={cn("flex flex-col gap-6", className)} {...props}>
      {groups.map((group, index) => (
        <div key={index} data-slot="shortcut-list-group" className="flex flex-col">
          {group.title !== undefined && (
            <Title data-slot="shortcut-list-title" className="pb-1 text-sm text-fg-muted">
              {group.title}
            </Title>
          )}
          <dl data-slot="shortcut-list-items" className="flex flex-col">
            {group.items.map((item, row) => (
              <div
                key={row}
                data-slot="shortcut-list-item"
                className="flex items-center justify-between gap-6 border-b border-hairline py-2 last:border-b-0"
              >
                <dt data-slot="shortcut-list-label" className="min-w-0 text-control text-fg">
                  {item.label}
                </dt>
                <dd data-slot="shortcut-list-keys" className="flex shrink-0 items-center gap-2">
                  {alternatives(item.keys).map((keys, alternative) => (
                    <Fragment key={`${alternative}:${keys}`}>
                      {alternative > 0 && (
                        <span data-slot="shortcut-list-or" className="text-sm text-fg-muted">
                          {or}
                        </span>
                      )}
                      <Shortcut keys={keys} platform={platform} locale={locale} />
                    </Fragment>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
