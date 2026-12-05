import { type ReactNode, type TransitionEvent, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from "@/components/table/table";

import { DecisionBoard, type DecisionCell, type DecisionOption } from "./story-decision-board";

import "./story-table-divider.css";

/**
 * kit#170, PR #180: a row of a `TableBody live` that leaves fades, then the rows below glide up
 * by `translate`, but the lines between the rows are the table's collapsed borders, which stay
 * where the rows are laid out: the text slid through them. The PR has each live row's cells draw
 * the line at their foot (an inset shadow), so it glides with its row, one pixel higher than a
 * plain table's. Drawn here on stage's own live body by `story-table-divider.css`:
 *
 * - A, the PR as built: the rows of a live body draw their line, a plain body keeps the table's.
 * - B: every body draws it so, plain and live alike.
 * - C, the issue's other idea: the leaving row closes its own height, line and all, so the rows
 *   below are laid out into its place and nothing is moved by a transform.
 *
 * Every cell holds a live table whose second row the replay key takes away and brings back, and
 * a loupe that draws the line under a row four times larger (`Loupe`).
 */
const options: DecisionOption[] = [
  {
    letter: "A",
    name: "Nur Live-Tabellen",
    note: "Die Zeilen einer Live-Tabelle zeichnen ihre Linie selbst und nehmen sie mit; schlichte Tabellen bleiben, wie sie sind. Die Linie einer Live-Tabelle steht 1 px höher.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Jede Tabelle",
    note: "Jede Tabelle zeichnet ihre Linien so: Live und schlicht stehen auf das Pixel gleich, jede Linie rückt 1 px nach oben.",
  },
  {
    letter: "C",
    name: "Zeile schließt sich",
    note: "Die Zeile blendet aus und schließt dann ihre Höhe samt Linie; die Zeilen darunter rücken mit ihren Linien nach. Die Linien stehen, wo sie heute stehen.",
  },
];

type Invoice = { id: string; number: string; customer: string; amount: number };

const INVOICES: readonly Invoice[] = [
  { id: "re-118", number: "RE-118", customer: "Schreinerei Huber", amount: 2380 },
  { id: "re-117", number: "RE-117", customer: "Bäckerei Kornprobst", amount: 4165 },
  { id: "re-116", number: "RE-116", customer: "Friseursalon Haarscharf", amount: 892.5 },
  { id: "re-115", number: "RE-115", customer: "Brauerei Giesinger Hof", amount: 6902 },
  { id: "re-114", number: "RE-114", customer: "Metzgerei Obermaier", amount: 1547 },
];

/** The row the replay key takes away and brings back: the second, so rows below it move. */
const LEAVING = "re-117";

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/**
 * A cell's value in a box of its own. It changes nothing in A and B; in C the box is what
 * closes, clipped, while the row folds (`[data-review-box]` in the stylesheet).
 */
function Box({ children }: { children: ReactNode }) {
  return <div data-review-box="">{children}</div>;
}

function invoiceCells(invoice: Invoice) {
  return (
    <>
      <TableCell nowrap>
        <Box>{invoice.number}</Box>
      </TableCell>
      <TableCell className="w-full max-w-0">
        <Box>
          <span className="block truncate font-medium text-fg">{invoice.customer}</span>
        </Box>
      </TableCell>
      <TableCell numeric>
        <Box>{euro.format(invoice.amount)}</Box>
      </TableCell>
    </>
  );
}

/**
 * The invoices in a card, as an app's table stands, on a live body. `data-review-drawn` marks
 * what the option's stylesheet draws (the loupe's "today" table stands outside it).
 */
function InvoiceCard({ cell, children }: { cell: DecisionCell; children: ReactNode }) {
  return (
    <div data-review-drawn="">
      <Card>
        <CardBar>
          <Heading level={4}>Rechnungen</Heading>
        </CardBar>
        <Table aria-label={`Rechnungen, ${cell.label}`}>
          <TableHeader>
            <TableRow>
              <TableHead>Nummer</TableHead>
              <TableHead className="w-full">Kunde</TableHead>
              <TableHead numeric>Betrag</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody live>{children}</TableBody>
        </Table>
      </Card>
    </div>
  );
}

/** A and B: the leaving row is simply taken out of the list, and the live body does the rest. */
function LiveInvoices({ cell, removed }: { cell: DecisionCell; removed: boolean }) {
  const rows = removed ? INVOICES.filter((invoice) => invoice.id !== LEAVING) : INVOICES;
  return (
    <InvoiceCard cell={cell}>
      {rows.map((invoice) => (
        <TableRow key={invoice.id}>{invoiceCells(invoice)}</TableRow>
      ))}
    </InvoiceCard>
  );
}

/**
 * Where C's leaving row stands: `open`; `closing` (faded, then folding its height); `gone` (out
 * of the list); `folded` (back in the list for a frame at no height, before it opens again).
 */
type Phase = "open" | "closing" | "gone" | "folded";

/**
 * C: the row closes before the live body is told it has gone. Stage's live body takes a faded
 * row out after the leave spring's 160ms, too soon for a height to close, so the story folds the
 * row while it is still in the list and takes it out once its boxes have closed: the live body
 * then has nothing left to glide. Coming back, it joins at no height (the live body fades it in)
 * and opens two frames later, so the folded height has been drawn to open from.
 */
function FoldingInvoices({ cell, removed }: { cell: DecisionCell; removed: boolean }) {
  const [phase, setPhase] = useState<Phase>("open");
  const [seen, setSeen] = useState(removed);
  // Compared while rendering, as React asks for state that follows a prop. A press while the
  // row still closes turns it round where it stands.
  if (seen !== removed) {
    setSeen(removed);
    setPhase(removed ? "closing" : phase === "closing" ? "open" : "folded");
  }

  useEffect(() => {
    if (phase !== "folded") return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPhase("open"));
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const closed = (event: TransitionEvent<HTMLTableRowElement>) => {
    if (event.propertyName === "max-height" && phase === "closing") setPhase("gone");
  };
  const rows = phase === "gone" ? INVOICES.filter((invoice) => invoice.id !== LEAVING) : INVOICES;
  return (
    <InvoiceCard cell={cell}>
      {rows.map((invoice) =>
        invoice.id === LEAVING ? (
          <TableRow
            key={invoice.id}
            data-review-row={phase === "closing" || phase === "folded" ? phase : undefined}
            onTransitionEnd={closed}
          >
            {invoiceCells(invoice)}
          </TableRow>
        ) : (
          <TableRow key={invoice.id}>{invoiceCells(invoice)}</TableRow>
        ),
      )}
    </InvoiceCard>
  );
}

/**
 * Two empty rows, the first chosen, so its wash shows where the row ends and the line stands
 * against it. Empty cells keep a large control's height and need no more than their padding
 * across, so the table never scrolls (and fades) in its 28px. A `TableSkeleton` is the same box,
 * rule and cells as a `Table`, but no region and hidden from assistive tech: the loupe is a
 * picture.
 */
function LoupeTable({ live }: { live: boolean }) {
  return (
    <div className="w-7">
      <TableSkeleton>
        <TableBody live={live}>
          <TableRow key="erste" selected>
            <TableCell />
          </TableRow>
          <TableRow key="zweite">
            <TableCell />
          </TableRow>
        </TableBody>
      </TableSkeleton>
    </div>
  );
}

/**
 * The line under a row, four times larger: a crop around the foot of the first row of three
 * small tables side by side, scaled by a transform, so each is laid out and drawn as at 1x and
 * only then enlarged. "Heute" is stage's plain table, outside what the option draws; "Schlicht"
 * and "Live" are a plain and a live body as the option draws them.
 */
function Loupe() {
  return (
    <figure className="m-0 flex flex-col gap-1.5">
      <div data-review-loupe-labels="" className="text-sm text-fg-muted">
        <span>Heute</span>
        <span>Schlicht</span>
        <span>Live</span>
      </div>
      <div data-review-loupe="" className="rounded-md border border-hairline bg-ground">
        <div data-review-loupe-content="">
          <LoupeTable live={false} />
          <div data-review-drawn="" className="contents">
            <LoupeTable live={false} />
            <LoupeTable live />
          </div>
        </div>
      </div>
      <figcaption className="text-sm text-pretty text-fg-muted">
        Lupe, 4-fach: die Linie unter einer gewählten Zeile.
      </figcaption>
    </figure>
  );
}

function Cell({ cell, removed }: { cell: DecisionCell; removed: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      {cell.option.letter === "C" ? (
        <FoldingInvoices cell={cell} removed={removed} />
      ) : (
        <LiveInvoices cell={cell} removed={removed} />
      )}
      <Loupe />
    </div>
  );
}

export function TableDividerBoard() {
  const [removed, setRemoved] = useState(false);
  return (
    <DecisionBoard
      decision="table-divider"
      source="kit#170, PR #180"
      question="Wie wandern die Trennlinien mit, wenn eine Zeile eine Live-Tabelle verlässt?"
      hint="Der Knopf nimmt in jeder Spalte die Rechnung RE-117 heraus und holt sie beim zweiten Druck zurück: Kein Text darf durch eine Linie gleiten. Die Lupe zeigt, wo die Linie unter einer Zeile steht, heute und in der Option."
      options={options}
      cellClassName="p-5"
      toolbar={
        <Button
          size="sm"
          className="self-start"
          data-replay=""
          onClick={() => setRemoved((was) => !was)}
        >
          {removed ? "Rechnung zurückholen" : "Rechnung entfernen"}
        </Button>
      }
    >
      {(cell) => <Cell cell={cell} removed={removed} />}
    </DecisionBoard>
  );
}

export const tableDividerParameters = {
  layout: "padded",
  visual: {
    viewport: { width: 1290, height: 1320 },
    grounds: ["paper"],
    motion: [{ name: "leave", click: "[data-replay]", frames: 10 }],
  },
};
