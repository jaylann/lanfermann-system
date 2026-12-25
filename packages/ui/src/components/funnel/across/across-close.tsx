import type { ReactNode } from "react";

import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";

import { RiverName } from "../river-name";
import { NEXT } from "./across-layout";
import { type Looks, passageTo } from "./across-lights";
import { fallsAt } from "./across-plan";
import { type LaneView, lossesAt, type LossView } from "./across-view";
import { Turn, WaitingDrop } from "./across-water";
import { Cell, Fault, type FigureProps, type LineProps, type orderOf } from "./across-words";

// What stands otherwise where the river runs across a narrower place (`AcrossWide` with a `close`
// layout): the words at its two ends, and those of who leaves.

/**
 * What a stream at either end of the river is: its name over its count, `beside` which stands a door's
 * share or what a part brings, and the small lines under them.
 */
export const Stack = ({
  lane: { of, count, tone, isWord, isUnknown, apart, remark },
  beside,
  className,
  ...props
}: LineProps & { lane: LaneView; beside?: ReactNode }) => (
  <div className={cn("flex flex-col justify-center text-sm leading-5", className)} {...props}>
    <span
      className={cn(
        "wrap-break-word",
        isUnknown ? "text-fg-muted italic" : "text-fg-body",
        tone && "flex items-baseline gap-1.5",
      )}
    >
      <Fault tone={tone} />
      {of && (
        <span className="min-w-0">
          <RiverName of={of} />
        </span>
      )}
    </span>
    <span className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
      <span className={isWord ? "text-fg-muted italic" : "font-medium whitespace-nowrap text-fg"}>
        {isWord ? count : <span dir="ltr">{count}</span>}
      </span>
      {drawn(beside) && (
        <span className="text-xs leading-4 whitespace-nowrap text-fg-muted">{beside}</span>
      )}
    </span>
    {drawn(apart) && <span className="text-xs leading-4 text-fg-muted">{apart}</span>}
    {drawn(remark) && <span className="text-xs leading-4 text-fg-muted">{remark}</span>}
  </div>
);

/** How many left and why, in one text: beside a stream there is room for two lines or three. */
const Drop = ({
  loss: { of, count, remark, tone },
  className,
  ...props
}: LineProps & { loss: LossView }) => (
  <div
    className={cn("text-sm leading-5 text-pretty wrap-break-word text-fg-muted", className)}
    {...props}
  >
    <Fault tone={tone} className="me-1.5 -mt-0.5 inline align-middle" />
    <span dir="ltr" className="font-medium whitespace-nowrap text-fg tabular-nums">
      {count}
    </span>{" "}
    {of && <RiverName of={of} />}
    {drawn(remark) && <span className="block text-xs leading-4">{remark}</span>}
  </div>
);

/**
 * Who left at a column's line, one under another: each stream comes down to its own words past those
 * of the ones behind it. The fewest leave first, so they fall the deepest and the largest the least.
 */
export function Drops({
  view,
  plan,
  looks,
  order,
  at,
  many,
  row,
}: Pick<FigureProps, "view" | "plan"> & {
  looks: Looks;
  order: ReturnType<typeof orderOf>;
  at: number;
  many: number;
  /** The row of the figure its water is in. */
  row: number;
}) {
  const losses = lossesAt(view, at);
  const falls = fallsAt(plan, at);
  if (!losses) return null;
  const bed = plan.beds.find(({ from }) => from === at);
  /** From the top: the one that leaves last lands first. */
  const rows = falls.map((each, i) => ({ ...each, next: falls[i + 1] })).toReversed();
  return (
    <ul
      data-slot="funnel-river-losses"
      aria-label={losses.label}
      className="grid content-start"
      style={{
        gridColumn: `1 / span ${many}`,
        gridRow: row,
        gridTemplateRows: `${plan.land}px repeat(${falls.length}, auto)`,
      }}
    >
      {rows.map(({ loss: index, room, waits, isDrawn, fall, next }, i) => {
        const loss = losses.losses[index]!;
        const look = looks.loss(at, index);
        return (
          <li
            key={loss.key}
            data-slot="funnel-river-loss"
            className="pointer-events-none col-start-1 grid grid-rows-subgrid"
            style={{ gridRow: `1 / ${i + 3}` }}
          >
            <Drop
              loss={loss}
              data-step={passageTo(view, at)}
              className="pointer-events-auto pt-1 pb-1.5"
              style={{
                gridRow: "-2",
                marginInlineStart: fall.at[1],
                marginInlineEnd: NEXT,
                minWidth: room,
              }}
            />
            {isDrawn && (
              <Cell
                pours={order.pours(at)}
                layer={order.layer(at) - (waits ? 2 : 1)}
                className="col-start-1"
                style={{ gridRow: "1 / -2" }}
              >
                {waits ? (
                  <WaitingDrop {...look} of={fall} along={next?.waits ?? bed !== undefined} />
                ) : (
                  <Turn {...look} of={{ ...fall, reach: { past: 0 } }} />
                )}
              </Cell>
            )}
          </li>
        );
      })}
    </ul>
  );
}
