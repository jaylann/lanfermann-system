import { Fragment } from "react";

import { BreakAt, breakPieces } from "@/components/break-at/break-at";
import { Icon } from "@/components/icon/icon";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { statusIcons, statusIconTone } from "@/internal/status-icon";
import { cn } from "@/lib/cn";

import { type ReadoutDetail, type ReadoutWidest, standsAcross } from "./details";

/** Where a name without spaces may break as well: an address before its host, a path at a slash. */
const breaks = /(?=@)|(?<=\/)/;

/**
 * A line of the caller's own in a readout, in the columns of the values above it: its figure
 * under theirs, in the plain weight, and its name after it. One that says something is wrong has
 * the status symbol where a series has its swatch, and its name in the text colour. A name without
 * a figure stands with the names; after a symbol it follows that, as a marker's words follow its
 * disc. 6px part the lines from the values, and what is wrong from the plain lines before it:
 * no part of the sum.
 */
export function DetailLine({
  line,
  after,
}: {
  line: ReadoutDetail;
  /** The line it follows; none for the first. */
  after: ReadoutDetail | undefined;
}) {
  const { label, value, masked, tone } = line;
  return (
    <li
      data-slot="chart-readout-detail"
      className={cn(
        "col-span-3 grid grid-cols-subgrid items-start",
        (!after || (tone && !after.tone)) && "mt-1.5",
      )}
    >
      {tone && (
        // As wide as a swatch, so the figures keep their column; the symbol reaches a little past.
        <span
          aria-hidden
          className="flex h-lh w-2.5 items-center justify-center justify-self-center"
        >
          <Icon icon={statusIcons[tone]} size={14} className={statusIconTone[tone]} />
        </span>
      )}
      {value !== undefined && (
        <span className="col-start-2 text-right tabular-nums">
          {masked ? <MaskedValue unit={masked} /> : value}
        </span>
      )}
      <span
        className={cn(
          standsAcross(line) ? "col-span-2 col-start-2" : "col-start-3",
          tone ? "text-fg" : "text-fg-muted",
        )}
      >
        <BreakAt at={breaks} text={label} />
      </span>
    </li>
  );
}

/** Texts one below the other that only take up room. CSS writes them, so no one finds them here. */
function Unseen({
  texts,
  className = "wrap-anywhere",
}: {
  texts: readonly string[];
  className?: string;
}) {
  return texts.map((text) => (
    <span key={text} className="block">
      <span data-room="" className={className}>
        {breakPieces(text, breaks).map((piece, index) => (
          <Fragment key={index}>
            {index > 0 && <wbr />}
            <span data-text={piece} className="before:content-[attr(data-text)]" />
          </Fragment>
        ))}
      </span>
    </span>
  ));
}

/**
 * The room a readout keeps in its columns for the longest texts of all its places, as a row of no
 * height at the end of its grid. `fitNames` reads the names' column from it.
 */
export function ReadoutRoom({ widest }: { widest: ReadoutWidest }) {
  return (
    <li
      aria-hidden
      data-slot="chart-readout-room"
      className="invisible col-span-3 -mt-0.5 grid h-0 grid-cols-subgrid overflow-hidden"
    >
      <span className={cn("col-start-1 row-start-1", widest.lines ? "w-3" : "w-2.5")} />
      <span className="col-start-2 row-start-1 font-medium tabular-nums">
        <Unseen texts={widest.values} className="wrap-normal" />
        {widest.masked.map((unit, index) => (
          <MaskedValue key={index} unit={unit} className="flex" />
        ))}
      </span>
      <span data-names="" className="col-start-3 row-start-1">
        <Unseen texts={widest.names} />
      </span>
      <span className="col-span-2 col-start-2 row-start-1">
        <Unseen texts={widest.across} />
      </span>
    </li>
  );
}

/** The same for its title and its marks, which stand across the columns. */
export function ReadoutTextRoom({ widest }: { widest: ReadoutWidest }) {
  return (
    <div aria-hidden className="invisible h-0 overflow-hidden">
      <div className="text-xs">
        <Unseen texts={widest.titles} />
      </div>
      <div className="max-w-60 pl-4">
        <Unseen texts={widest.notes} />
      </div>
    </div>
  );
}

/**
 * Makes the names' column (`--readout-names`) as wide as the widest line of a name, once those too
 * long for the readout are wrapped: a box around wrapped text is otherwise as wide as it may be,
 * and the readout kept an empty strip at its end. Read before it is painted, from the unseen room.
 */
export function fitNames(content: HTMLElement): void {
  content.style.removeProperty("--readout-names");
  const room = content.querySelector('[data-slot="chart-readout-room"]');
  const names = room?.querySelector("[data-names]");
  if (!room || !names || content.offsetWidth === 0) return;
  // Boxes are given in px of the window, which differ from the page's own under `zoom`.
  const zoom = content.getBoundingClientRect().width / content.offsetWidth;
  const start = names.getBoundingClientRect().left;
  let width = 0;
  for (const text of room.querySelectorAll(
    "[data-names] [data-room], [data-names] ~ * [data-room]",
  ))
    for (const line of text.getClientRects()) width = Math.max(width, line.right - start);
  content.style.setProperty("--readout-names", `${Math.ceil(width / zoom)}px`);
}
