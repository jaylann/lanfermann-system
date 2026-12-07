"use client";

import { Delete02Icon, Download01Icon, Invoice01Icon, SentIcon } from "@hugeicons/core-free-icons";
import { type ReactNode, useMemo, useState } from "react";

import { ActionBar, ActionBarButton } from "@/components/action-bar/action-bar";
import { Badge } from "@/components/badge/badge";
import { Card } from "@/components/card/card";
import { Checkbox } from "@/components/checkbox/checkbox";
import { DockStack } from "@/components/dock-stack/dock-stack";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import { cn } from "@/lib/cn";

import {
  SearchDock,
  type SearchDockFilter,
  type SearchDockItem,
  type SearchDockProps,
  type SearchDockRecent,
  type SearchDockToken,
  type SearchDockValue,
} from "./search-dock";

/**
 * The quotes of a joinery's office, for the stories and the lab board: a list searched by its
 * dock. Not exported from the library.
 */
type Quote = {
  id: string;
  customer: string;
  job: string;
  amount: number;
  status: "offen" | "angenommen" | "abgelehnt";
  overdue?: boolean;
  archived?: boolean;
};

export const sampleQuotes: readonly Quote[] = [
  {
    id: "2026-0421",
    customer: "Schreinerei Mustermann",
    job: "Küche Eiche massiv",
    amount: 2780,
    status: "offen",
  },
  {
    id: "2026-0418",
    customer: "Bäckerei Kornprobst",
    job: "Ladentheke mit Glasaufsatz",
    amount: 4280,
    status: "angenommen",
  },
  {
    id: "2026-0412",
    customer: "Friseursalon Haarscharf",
    job: "Spiegelwand",
    amount: 1950,
    status: "offen",
    overdue: true,
  },
  {
    id: "2026-0397",
    customer: "Elektro Wagner",
    job: "Werkbank mit Schubladen",
    amount: 3120,
    status: "abgelehnt",
  },
  {
    id: "2026-0391",
    customer: "Gärtnerei Weiß",
    job: "Pflanztische",
    amount: 860,
    status: "offen",
  },
  {
    id: "2026-0388",
    customer: "Metzgerei Huber",
    job: "Verkleidung der Kühltheke",
    amount: 5400,
    status: "angenommen",
  },
  {
    id: "2026-0379",
    customer: "Café Mimi",
    job: "Sitzbank am Fenster",
    amount: 2150,
    status: "offen",
    overdue: true,
  },
  {
    id: "2026-0371",
    customer: "Brauerei Moser",
    job: "Schanktresen",
    amount: 7900,
    status: "offen",
  },
  {
    id: "2026-0360",
    customer: "Blumen Blütezeit",
    job: "Regal im Verkaufsraum",
    amount: 1240,
    status: "angenommen",
    archived: true,
  },
  {
    id: "2026-0355",
    customer: "Schreinerei Mustermann",
    job: "Garderobe im Flur",
    amount: 1680,
    status: "angenommen",
  },
];

const statusWords = { offen: "Offen", angenommen: "Angenommen", abgelehnt: "Abgelehnt" } as const;

/** The columns a phone leaves out: the list keeps who and where it stands, what the dock filters. */
const wide = "max-sm:hidden";

export const sampleFilters: readonly SearchDockFilter[] = [
  {
    key: "status",
    label: "Status",
    options: [
      { value: "offen", label: "Offen" },
      { value: "angenommen", label: "Angenommen" },
      { value: "abgelehnt", label: "Abgelehnt" },
    ],
  },
  {
    key: "kunde",
    label: "Kunde",
    options: [...new Set(sampleQuotes.map((quote) => quote.customer))].map((customer) => ({
      value: customer.toLowerCase().replaceAll(" ", "-"),
      label: customer,
    })),
  },
  { key: "overdue", label: "Überfällig" },
  { key: "archive", label: "Archiv" },
];

export const sampleQuickFilters: readonly SearchDockToken[] = [
  { key: "overdue" },
  { key: "status", value: "offen" },
  { key: "archive" },
];

export const sampleRecent: readonly SearchDockRecent[] = [
  { id: "r1", text: "mimi", tokens: [] },
  { id: "r2", text: "theke", tokens: [{ key: "status", value: "offen" }] },
  { id: "r3", text: "Mustermann", tokens: [] },
];

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const collator = new Intl.Collator("de", { usage: "search", sensitivity: "base" });

function has(text: string, typed: string) {
  for (let at = 0; at + typed.length <= text.length; at += 1) {
    if (collator.compare(text.slice(at, at + typed.length), typed) === 0) return true;
  }
  return false;
}

/** The quotes a search leaves, as the page would ask its server. */
export function searchQuotes(value: SearchDockValue): Quote[] {
  // A filter's name being typed (`status:`) is no words yet.
  const words = /^[^\s:]+:/.test(value.text) ? "" : value.text.trim();
  const of = (key: string) => value.tokens.filter((token) => token.key === key);
  const archive = of("archive").length > 0;
  return sampleQuotes.filter((quote) => {
    if (Boolean(quote.archived) !== archive) return false;
    if (of("overdue").length > 0 && !quote.overdue) return false;
    const statuses = of("status").map((token) => token.value);
    if (statuses.length > 0 && !statuses.includes(quote.status)) return false;
    const customers = of("kunde").map((token) => token.value);
    if (
      customers.length > 0 &&
      !customers.includes(quote.customer.toLowerCase().replaceAll(" ", "-"))
    ) {
      return false;
    }
    return (
      words === "" ||
      has(quote.customer, words) ||
      has(quote.job, words) ||
      quote.id.includes(words)
    );
  });
}

export type QuoteListProps = Pick<
  SearchDockProps,
  | "triggerAlign"
  | "ground"
  | "suggestions"
  | "highlight"
  | "busy"
  | "trigger"
  | "defaultOpen"
  | "onSubmit"
  | "onItemPick"
  | "shortcut"
  | "aria-label"
  // `absolute` in the list's frame unless a story places it as an app does (`fixed`).
  | "position"
> & {
  /** The search the list opens with. */
  start?: SearchDockValue;
  /** Rows ticked when it opens; with any, an `ActionBar` stands under the dock in a stack. */
  selectable?: boolean;
  startSelected?: readonly string[];
  /** Classes for the frame: its height, a border on the lab board. */
  className?: string;
  /** Something above the list: a heading on the lab board. */
  caption?: ReactNode;
};

/**
 * A list of quotes searched by a `SearchDock` at its foot, filtered as the dock changes, with
 * the count, the searches made before and the matching quotes to open. With `selectable` the
 * rows can be ticked and an `ActionBar` joins the dock in a `DockStack`.
 */
export function QuoteList({
  start = { text: "", tokens: [] },
  selectable = false,
  startSelected = [],
  className,
  caption,
  onSubmit,
  onItemPick,
  position = "absolute",
  ...dock
}: QuoteListProps) {
  const [value, setValue] = useState<SearchDockValue>(start);
  const [recent, setRecent] = useState<readonly SearchDockRecent[]>(sampleRecent);
  const [opened, setOpened] = useState<string | null>(null);
  const [selected, setSelected] = useState<readonly string[]>(startSelected);
  const found = useMemo(() => searchQuotes(value), [value]);
  const items = useMemo<SearchDockItem[]>(
    () =>
      value.text.trim() === ""
        ? []
        : found.map((quote) => ({
            value: quote.id,
            label: quote.customer,
            prefix: `${quote.id} `,
            icon: Invoice01Icon,
            detail: euro.format(quote.amount),
            action: "Öffnen",
          })),
    [found, value.text],
  );

  const search = (
    <SearchDock
      position={position}
      value={value}
      onValueChange={setValue}
      filters={sampleFilters}
      quickFilters={sampleQuickFilters}
      recent={recent}
      items={items}
      count={found.length}
      placeholder="Angebote durchsuchen"
      onSubmit={(submitted) => {
        onSubmit?.(submitted);
        if (submitted.text.trim() === "") return;
        setRecent((before) => [
          { id: `${Date.now()}`, ...submitted },
          ...before.filter((each) => each.text !== submitted.text),
        ]);
      }}
      onItemPick={(item) => {
        onItemPick?.(item);
        setOpened(item.value);
      }}
      {...dock}
    />
  );

  return (
    <div className={cn("relative h-dvh overflow-hidden bg-ground p-6", className)}>
      {caption}
      <Card>
        <Table aria-label={dock["aria-label"] ? `Angebote (${dock["aria-label"]})` : "Angebote"}>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead className="w-0">
                  <span className="sr-only">Auswahl</span>
                </TableHead>
              )}
              <TableHead>Kunde</TableHead>
              <TableHead className={wide}>Auftrag</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className={wide} numeric>
                Betrag
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {found.map((quote) => (
              <TableRow
                key={quote.id}
                selected={selected.includes(quote.id) || opened === quote.id}
              >
                {selectable && (
                  <TableCell className="w-0">
                    <Checkbox
                      aria-label={`Angebot für ${quote.customer} auswählen`}
                      checked={selected.includes(quote.id)}
                      onCheckedChange={() =>
                        setSelected((now) =>
                          now.includes(quote.id)
                            ? now.filter((each) => each !== quote.id)
                            : [...now, quote.id],
                        )
                      }
                    />
                  </TableCell>
                )}
                <TableCell className="font-medium text-fg">{quote.customer}</TableCell>
                <TableCell className={wide}>{quote.job}</TableCell>
                <TableCell>
                  <Badge
                    dot
                    tone={
                      quote.status === "angenommen"
                        ? "success"
                        : quote.status === "abgelehnt"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {statusWords[quote.status]}
                  </Badge>
                </TableCell>
                <TableCell className={wide} numeric>
                  {euro.format(quote.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {selectable ? (
        <DockStack position={position}>
          {search}
          <ActionBar
            open={selected.length > 0}
            count={selected.length}
            onClear={() => setSelected([])}
            ground={dock.ground}
          >
            <ActionBarButton icon={SentIcon} label="Senden" />
            <ActionBarButton icon={Download01Icon} label="Als PDF herunterladen" />
            <ActionBarButton icon={Delete02Icon} label="Löschen" />
          </ActionBar>
        </DockStack>
      ) : (
        search
      )}
    </div>
  );
}
