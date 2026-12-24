"use client";

import { type RefObject, useLayoutEffect, useMemo, useRef, useState } from "react";

import { movedByScript } from "./stuck-header";

const TABLE = '[data-slot="database-view-table"]';
const GROUP = '[data-slot="database-view-group"]';
const KEY = '[data-slot="database-view-header-key"]';

/** Where a pressed head stood, and the table's groups as they were then. */
type Stood = { box: DOMRect; groups: readonly Element[] };

const groupsAround = (key: Element | null): Element[] => [
  ...(key?.closest(TABLE)?.querySelectorAll(GROUP) ?? []),
];

/**
 * The head of a column (its place among the keys, the title's being 0) in the group that stands now
 * where the pressed head stood: the first that reaches a row below that place, whose head is stuck
 * above its rows or stands there itself. Past a folded group, whose head cannot be reached. None
 * while the groups stand as they stood.
 */
function headThere(key: Element | null, column: number, { box, groups }: Stood) {
  const now = groupsAround(key);
  if (now.every((group, index) => group === groups[index])) return null;
  const open = now.filter((group) => !group.querySelector("[data-folded]"));
  const there =
    open.find((group) => group.getBoundingClientRect().bottom > box.bottom + box.height) ??
    open.at(-1);
  return there?.querySelectorAll<HTMLElement>(KEY)[column] ?? null;
}

/**
 * Where a head's menu closes and where the focus goes after a sort. A sort by the stars a table is
 * grouped by turns its groups round, and the pressed head goes away with its group, perhaps
 * thousands of pixels down. The reader stays where they are: the menu fades where it stood
 * (`anchor`), and the focus goes to the same head in the group that stands there now
 * (`finalFocus`), which is in sight. After any other sort it goes back to the pressed one.
 *
 * `hold` before the choice is written into the view, `letGo` as the menu opens again.
 */
export function useHeaderHome(key: RefObject<HTMLElement | null>, column: number) {
  const [stood, setStood] = useState<Stood | null>(null);
  const home = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    home.current = stood && headThere(key.current, column, stood);
    const table = home.current?.closest<HTMLElement>(TABLE);
    // A head that sticks is in sight. One that leaves with the page (a table that scrolls
    // sideways) may stand above the window: the page then moves up to it with the turn, and not
    // under the reader's hand at the next Tab.
    if (table && !movedByScript(table)) {
      home.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [stood, key, column]);

  return useMemo(
    () => ({
      hold: () => {
        if (!key.current) return;
        setStood({ box: key.current.getBoundingClientRect(), groups: groupsAround(key.current) });
      },
      letGo: () => setStood(null),
      anchor: stood ? { getBoundingClientRect: () => stood.box } : undefined,
      finalFocus: stood
        ? () => {
            const active = document.activeElement;
            // Asked once the menu has faded: the reader may have gone on to something else.
            if (active && active !== document.body && !active.closest("[role=menu]")) return false;
            return home.current ?? true;
          }
        : undefined,
    }),
    [key, stood],
  );
}
