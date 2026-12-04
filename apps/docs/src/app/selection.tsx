"use client";

import {
  ActionBar,
  ActionBarButton,
  Checkbox,
  DockStack,
  SearchDock,
  type SearchDockFilter,
  type SearchDockToken,
  type SearchDockValue,
} from "@lanfermann/ui";
import { useState } from "react";

const QUOTES = [
  { customer: "Schreinerei Mustermann", open: true },
  { customer: "Bäckerei Huber", open: false },
  { customer: "Café Mimi", open: true },
];

// A filter without choices is only on or off: typed as „offen:“, or switched under the field.
const FILTERS: SearchDockFilter[] = [{ key: "offen", label: "Offen" }];
const QUICK_FILTERS: SearchDockToken[] = [{ key: "offen" }];

/** The quotes a search leaves, as the page would ask its server. */
function searchQuotes(search: SearchDockValue) {
  // A filter's name being typed („offen:“) is no words yet.
  const words = /^[^\s:]+:/.test(search.text) ? "" : search.text.trim().toLocaleLowerCase("de");
  const openOnly = search.tokens.some((token) => token.key === "offen");
  return QUOTES.filter((quote) => {
    if (openOnly && !quote.open) return false;
    return quote.customer.toLocaleLowerCase("de").includes(words);
  });
}

/**
 * Rows that can be searched and ticked, and what docks at their foot: the `SearchDock` that
 * filters them over the `ActionBar` that acts on the ticked ones, both in a `DockStack`. A client
 * component: the search and what is ticked are state, and both parts take functions.
 *
 * In an app the stack is `fixed` at the window's foot and F raises the search. Here it stands at
 * the foot of this box (`position="absolute"`), the search opens from its round key, and its
 * keys are off, because the page draws the list once for every ground.
 *
 * The box is the stack's window: it clips what docks in it (`overflow-hidden`), keeps the
 * stack's layer to itself (`isolate`), and reaches through the page's side padding (`-mx-6`,
 * given back as `px-6`), so on a phone the dock has the window's width as it would in an app.
 */
export function Selection({ ground }: { ground: string }) {
  const [selected, setSelected] = useState<readonly string[]>(["Schreinerei Mustermann"]);
  const [search, setSearch] = useState<SearchDockValue>({ text: "", tokens: [] });
  const found = searchQuotes(search);
  return (
    <div className="relative isolate -mx-6 flex min-h-96 flex-col gap-2 overflow-hidden px-6 pb-48">
      {found.map(({ customer }) => (
        <label key={customer} className="flex items-center gap-2.5 text-control text-fg-body">
          <Checkbox
            checked={selected.includes(customer)}
            onCheckedChange={(checked) =>
              setSelected((now) =>
                checked ? [...now, customer] : now.filter((each) => each !== customer),
              )
            }
          />
          {customer}
        </label>
      ))}
      <DockStack position="absolute">
        <SearchDock
          aria-label={`Angebote durchsuchen (${ground})`}
          placeholder="z. B. Mimi"
          value={search}
          onValueChange={setSearch}
          filters={FILTERS}
          quickFilters={QUICK_FILTERS}
          count={found.length}
          shortcut={false}
          trigger="always"
        />
        <ActionBar
          open={selected.length > 0}
          count={selected.length}
          onClear={() => setSelected([])}
        >
          <ActionBarButton>Senden</ActionBarButton>
          <ActionBarButton>Löschen</ActionBarButton>
        </ActionBar>
      </DockStack>
    </div>
  );
}
