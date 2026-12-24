"use client";

import { Collapsible } from "@base-ui/react/collapsible";
import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/button/button";
import { MASK_LENGTH, MaskedValue } from "@/components/masked/masked-glyphs";
import { forcedChance } from "@/internal/chart/forced-colors";
import { disclosurePanel, disclosureUnfold } from "@/internal/disclosure";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";

import { type Held, isJudged, isOutside, leads, type OutlierPart } from "./outliers";
import type { OutlierFigures } from "./use-outliers";

// What an `OutlierPlot` and an `OutlierList` share of their drawing: the row of a part, its figures in
// words, the key to those that don't differ, and the swatch of the ground of chance.

/**
 * The ground of what chance allows, as a box. It is opaque and hardly stronger than the wash of a
 * hovered row, on which it would be gone: so it takes the same wash (`--wash`) over itself.
 */
export const chanceBox = cn(
  "bg-chance bg-[linear-gradient(var(--wash,transparent),var(--wash,transparent))] forced-colors:bg-none",
  forcedChance,
);

/** Glyphs in the place of a hidden figure are as wide as this. */
export const HIDDEN = "0".repeat(MASK_LENGTH);

/** A row, or a name in the plot, that leads somewhere. */
const link = cn(
  "bg-(--wash) transition-colors spring-snap [--wash:transparent]",
  "hover:[--wash:var(--lf-hover)] aria-[current]:[--wash:var(--lf-hover)] data-current:[--wash:var(--lf-hover)]",
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
);

/**
 * The figure around either of them: the sentence for one in which nobody differs, and what stands in
 * its place for a single part and for none.
 */
export function OutlierFrame({
  label,
  figures,
  empty,
  className,
  children,
  ...props
}: ComponentProps<"figure"> & { label: string; figures: OutlierFigures; empty: ReactNode }) {
  const { rows, words } = figures;
  // One of several that a page filtered down to one still has the others it was held against.
  const [first] = rows;
  const alone = rows.length === 1 && first!.others === null ? first : undefined;
  return (
    <figure aria-label={label} className={cn("@container/outliers min-w-0", className)} {...props}>
      {rows.length === 0 && empty}
      {alone && <Alone held={alone} figures={figures} />}
      {rows.length > 0 && !alone && (
        <>
          {rows.some(isJudged) && !rows.some(isOutside) && (
            <p className="pb-4 text-sm text-fg-muted">{words.nobody}</p>
          )}
          {children}
        </>
      )}
    </figure>
  );
}

/** A part's row or name: its link where it leads somewhere, a plain box where it doesn't. */
export function PartBox({
  part,
  hidden = false,
  className,
  children,
  ...props
}: Omit<ComponentProps<"a">, "part" | "hidden"> & {
  part: OutlierPart;
  /** Something else says the same to the keyboard and to assistive tech. */
  hidden?: boolean;
}) {
  const box = { ...props, "data-part": part.key ?? part.name, "aria-hidden": hidden || undefined };
  if (!leads(part)) {
    return (
      <span {...box} className={className}>
        {children}
      </span>
    );
  }
  return renderAs(
    "a",
    part.render,
    { ...box, href: part.href, className: cn(link, className), children },
    hidden ? { tabIndex: -1 } : undefined,
  );
}

/** A word in the place of a value there is none of. */
const NoValue = ({ children }: { children: ReactNode }) => (
  <span className="text-fg-muted italic">{children}</span>
);

/** What assistive tech hears before a figure whose head stands elsewhere: „, Belegt: “. */
export const Said = ({ children }: { children: ReactNode }) => (
  <span className="sr-only">, {children}: </span>
);

/**
 * What stands in the place of a rate where the scale is hidden (`maskScale`): on which side of the
 * others the part is, or glyphs where that says nothing. They keep it apart from a rate nobody knows.
 */
export function HiddenRate({
  held,
  figures: { side, hidden, rateMask },
}: {
  held: Held;
  figures: OutlierFigures;
}) {
  return (
    side(held) ?? (
      <>
        <span className="sr-only">{hidden}</span>
        <MaskedValue unit={rateMask} />
      </>
    )
  );
}

/** A part's rate and the others': „31,0 % statt 48,5 %“, or the word for one nobody knows. */
export function Rates({
  held,
  figures,
  quiet = false,
}: {
  held: Held;
  figures: OutlierFigures;
  /** Both in the muted colour, where the rate is not what is looked up. */
  quiet?: boolean;
}) {
  const { rate, others } = held;
  const { words, rate: written, scaleless } = figures;
  if (rate === null) return <NoValue>{words.unknown}</NoValue>;
  return (
    <span className={quiet ? "text-fg-muted" : "text-fg-body"}>
      {scaleless ? (
        <HiddenRate held={held} figures={figures} />
      ) : (
        <>
          {written(rate)}
          {others !== null && (
            <>
              {" "}
              <span className="text-sm text-fg-muted">{words.instead(written(others))}</span>
            </>
          )}
        </>
      )}
    </span>
  );
}

/** What a part's distance to the others is worth; the unit's word after it on request. */
export function Worth({
  held,
  figures: { words, worth, worthUnit, units, masked, mask, hidden },
  unit = false,
}: {
  held: Held;
  figures: OutlierFigures;
  unit?: boolean;
}) {
  if (held.worth !== null) {
    const after = unit && worthUnit(held.worth);
    return (
      <>
        {masked ? (
          <>
            <span className="sr-only">{hidden}</span>
            <MaskedValue unit={mask} />
          </>
        ) : (
          worth(held.worth)
        )}
        {after && ` ${after}`}
      </>
    );
  }
  if (isOutside(held)) return <NoValue>{words.unknown}</NoValue>;
  // Too few only where there are others: one alone is not judged for want of them.
  return held.stand === "few" && held.others !== null ? (
    <NoValue>{words.tooFew(units)}</NoValue>
  ) : null;
}

/** A part's name, and a word where it is still being counted. */
export function Name({ held: { part }, figures }: { held: Held; figures: OutlierFigures }) {
  return (
    <>
      {part.name}
      {part.incomplete && <span className="text-fg-muted">, {figures.words.incomplete}</span>}
    </>
  );
}

/** What is folded away, over the key that unfolds it. */
export function FoldPanel({ className, children, ...props }: Collapsible.Panel.Props) {
  return (
    <Collapsible.Panel
      data-slot="outliers-rest"
      className={cn("h-(--collapsible-panel-height)", disclosurePanel, disclosureUnfold, className)}
      {...props}
    >
      {children}
    </Collapsible.Panel>
  );
}

/** The key that unfolds the rest, and beside it what the rest is while it is folded away. */
export function FoldKey({
  open,
  hidden,
  none,
  figures: { words },
  children,
}: {
  open: boolean;
  /** How many rows are folded away. */
  hidden: number;
  /** Whether no row stands yet, so there are no further ones. */
  none: boolean;
  figures: OutlierFigures;
  children?: ReactNode;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-0.5">
      <Collapsible.Trigger
        render={<Button variant="quiet" size="sm" className="-ml-(--control-pad-sm)" />}
      >
        {open ? words.fewer : (none ? words.all : words.more)(hidden)}
      </Collapsible.Trigger>
      {!open && children !== undefined && <span className="text-sm text-fg-muted">{children}</span>}
    </div>
  );
}

/**
 * What the key shows beside the first mark: the first one on the other side, or where all stand on
 * one, the last, which is worth the least.
 */
export function keyPair<Mark>(marks: readonly Mark[], sideOf: (mark: Mark) => string) {
  const [first] = marks;
  if (first === undefined) return undefined;
  const other = marks.find((mark) => sideOf(mark) !== sideOf(first)) ?? marks.at(-1)!;
  return other === first ? undefined : other;
}

/** The figure of one part alone, which has nothing to be held against: its rate, and why no more. */
function Alone({ held, figures }: { held: Held; figures: OutlierFigures }) {
  return (
    <>
      <PartBox
        part={held.part}
        className="-mx-2 flex justify-between gap-4 rounded-md px-2 py-1 text-control"
      >
        <span className="min-w-0 text-fg-body">
          <Name held={held} figures={figures} />
        </span>
        <Said>{figures.words.rate}</Said>
        <span className="whitespace-nowrap text-fg tabular-nums">
          {held.rate === null ? (
            <NoValue>{figures.words.unknown}</NoValue>
          ) : figures.scaleless ? (
            <HiddenRate held={held} figures={figures} />
          ) : (
            figures.rate(held.rate)
          )}
        </span>
      </PartBox>
      <p className="mt-1 text-sm text-fg-muted">{figures.words.alone}</p>
    </>
  );
}
