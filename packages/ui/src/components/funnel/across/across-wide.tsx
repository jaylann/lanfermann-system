import { ArrowRight02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/icon/icon";
import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";

import { RiverName } from "../river-name";
import { Drops, Stack } from "./across-close";
import { DOORS_GAP, ENDS_GAP, fallsWide, type Layout, stretchWide, THIN } from "./across-layout";
import { type Looks, looksOf, passageTo } from "./across-lights";
import { BESIDE, fallsAt, INNER, threadOf } from "./across-plan";
import { type Band, banksOf, past, px, reachOf, wideOf } from "./across-shape";
import { lossesAt, stretchAt, wayAt } from "./across-view";
import { Bed, Mouth, Stream, Turn, Waiting, WaitingArm } from "./across-water";
import {
  Cell,
  Count,
  type FigureProps,
  Kept,
  Lane,
  Loss,
  Notes,
  orderOf,
  Share,
} from "./across-words";

/** The figure's rows: a step's name, count and remarks, a share over a stretch, then the water. */
const [NAME, COUNT, NOTES, OVER, WATER] = [1, 2, 3, 4, 5];
type WideProps = FigureProps & { layout: Layout };
type PartProps = WideProps & { looks: Looks; order: ReturnType<typeof orderOf> };

/**
 * The river from left to right: its upper bank is straight, with the steps over it. Who leaves falls
 * out of its lower one and lands on their words. How high a row of words is, is estimated for the
 * stream that leads to it, never measured; where the words need more, the rows after it move down
 * and their streams with them.
 */
export function AcrossWide(props: WideProps) {
  const { id, view, plan, layout, lit, chosen, choose, hasColours, className } = props;
  const n = view.steps.length;
  const hasDoors = view.doors.length > 0;
  const hasEnds = view.ends.length > 0;
  const looks = looksOf(view, plan, lit, chosen, hasColours);
  const part = { ...props, looks, order: orderOf(view) };

  const columns = [
    ...(hasDoors
      ? [
          `fit-content(${layout.lanes.doors.wide}px)`,
          ...(layout.close ? [] : ["max-content"]),
          `${layout.joins}px`,
        ]
      : []),
    ...view.steps.map((_, at) => {
      // What stands over several columns is estimated: engines share it out among them differently.
      const stretch = stretchAt(view, at);
      if (stretch) {
        return `minmax(${stretchWide(view, plan, stretch, choose !== undefined, layout.close)}px, 0.45fr)`;
      }
      // The last step's words may reach over the arms, but not those of who left there.
      if (at === n - 1 && layout.lastSpan > 1) {
        return `minmax(max(4.75rem, ${fallsWide(plan, at, layout.close)}px), 1fr)`;
      }
      return "minmax(min-content, 1fr)";
    }),
    ...(hasEnds
      ? [
          `${layout.arms}px`,
          `fit-content(${layout.lanes.ends.wide}px)`,
          ...(layout.close ? [] : ["max-content"]),
        ]
      : []),
    ...(!layout.close && view.ends.some(({ figure }) => drawn(figure)) ? ["max-content"] : []),
  ];
  const high = Math.max(0, ...plan.wide, plan.mouth ? plan.mouth.band[1] : 0);

  return (
    <div
      data-slot={layout.close ? "funnel-river-close" : "funnel-river-wide"}
      className={cn("relative isolate", className)}
      style={{
        gridTemplateColumns: columns.join(" "),
        gridTemplateRows: `repeat(3, auto) minmax(0.625rem, auto) minmax(${high}px, auto)`,
      }}
    >
      {hasDoors && <Doors {...part} />}
      <ol
        data-slot="funnel-river-steps"
        className="grid grid-cols-subgrid grid-rows-subgrid"
        style={{
          gridColumn: `${layout.first} / span ${n - 1 + layout.lastSpan}`,
          gridRow: "1 / -1",
        }}
      >
        {view.steps.map(({ key }, at) => (
          <Step key={key} {...part} at={at} />
        ))}
      </ol>
      {view.endsHead && (
        <div
          data-slot="funnel-river-ends-name"
          className="grid grid-rows-subgrid text-end"
          style={{ gridColumn: `${layout.after + 1} / -1`, gridRow: `${NAME} / span 2` }}
        >
          <span id={`${id}-ends`} className="self-end pb-0.5 text-sm text-fg-muted">
            {view.endsHead.name}
          </span>
          <span className="text-lg leading-7 font-medium text-fg tabular-nums">
            {view.endsHead.figure}
          </span>
        </div>
      )}
      {hasEnds && <Ends {...part} />}
    </div>
  );
}

/** The doors, each beside its stream, and where they come together. */
function Doors({ view, plan, layout, looks, order }: PartProps) {
  const { joins, close } = layout;
  const pours = order.pours(-1);
  /** The column in which they come together, after that of their words. */
  const last = layout.first - 1;
  return (
    <>
      {view.through !== null && (
        // As wide as the doors' words and no wider, however long the step's name is; over the shares.
        <span
          aria-hidden
          data-slot="funnel-river-through"
          className={cn(
            "col-start-1 flex w-0 min-w-full items-start gap-0.5 self-end pe-2.5 text-xs leading-4 text-fg-muted",
            close ? "pb-1 text-balance" : "justify-end text-end",
          )}
          style={{ gridRow: `${NAME} / ${WATER}`, gridColumnEnd: last }}
        >
          <Icon icon={ArrowRight02Icon} size={12} className="mt-0.5 shrink-0 rtl:-scale-x-100" />
          {view.through}
        </span>
      )}
      <ul
        data-slot="funnel-river-doors"
        aria-label={view.labels.doors}
        className="col-start-1 grid grid-cols-subgrid content-start"
        style={{
          gridColumnEnd: layout.first,
          gridRow: WATER,
          gridTemplateRows: `0 repeat(${view.doors.length}, auto)`,
        }}
      >
        {view.doors.map((door, at) => {
          const { high, top, lift, stream } = layout.doors[at]!;
          const wide = plan.ways[at]!;
          const slice = plan.mouth?.slices[at];
          const band: Band = [stream, stream + wide];
          const isIn = door.apart === undefined && slice !== undefined;
          const kept = typeof door.kept === "string" && <Kept kept={door.kept} view={view} />;
          const row = {
            gridRow: "-2",
            minHeight: high,
            marginTop: at === 0 ? layout.doorsLead - lift : undefined,
            marginBottom: at < view.doors.length - 1 ? DOORS_GAP : 0,
          };
          return (
            // It spans the rows over its own, in which its stream comes up to the river.
            <li
              key={door.key}
              data-slot="funnel-river-door"
              className="pointer-events-none col-span-full grid grid-cols-subgrid grid-rows-subgrid"
              style={{ gridRow: `1 / ${at + 3}` }}
            >
              {close ? (
                <Stack
                  lane={door}
                  beside={kept}
                  data-step={door.part}
                  className="pointer-events-auto col-start-1 pe-2.5"
                  style={row}
                />
              ) : (
                <Lane
                  lane={door}
                  under={kept}
                  data-step={door.part}
                  className="pointer-events-auto col-start-1 col-end-3 grid grid-cols-subgrid gap-x-3 pe-2.5"
                  style={row}
                />
              )}
              {wide > 0 && (
                <Cell
                  pours={pours}
                  layer={order.layer(-1)}
                  style={{ gridColumn: last, gridRow: "1 / -2" }}
                >
                  <Stream
                    {...looks.door(at)}
                    of={{
                      from: band,
                      to: isIn ? slice : band,
                      start: px(0),
                      end: isIn ? past(0) : [0.4, 0],
                      bend: isIn ? [px(8), past(-4)] : undefined,
                      long: joins - 12,
                      even: wide <= THIN,
                      head: "round",
                      foot: isIn ? "open" : "round",
                      hangs: isIn ? "from" : "both",
                      tall: top,
                      reach: reachOf(top, band, isIn ? slice : band),
                    }}
                  />
                </Cell>
              )}
            </li>
          );
        })}
      </ul>
      {plan.mouth && (
        <Cell
          pours={pours}
          layer={order.layer(-1) + 1}
          style={{ gridColumn: last, gridRow: WATER }}
        >
          <Mouth of={plan.mouth} looks={looks} />
        </Cell>
      )}
    </>
  );
}

/** A step's column: its words over the water, the water up to the next line, and who left there. */
function Step({
  view,
  plan,
  layout,
  looks,
  at,
  lit,
  chosen,
  choose,
  numbers,
  order,
}: PartProps & { at: number }) {
  const step = view.steps[at]!;
  const stretch = stretchAt(view, at);
  const opens = stretch?.from === at;
  const isSilent = stretch !== undefined;
  const silent = view.silent.find(({ from }) => from === at);
  /** What stands in the last column may reach over the arms. */
  const wide = at === view.steps.length - 1 && layout.lastSpan > 1 ? "-col-end-1" : undefined;
  const many = opens ? stretch.many : 1;
  const span = opens ? many : (silent?.many ?? (wide ? layout.lastSpan : 1));

  const way = wayAt(view, at);
  const share = way && <Share {...{ way, view, chosen, choose }} part={step.part} />;
  // Beside the count, under it where the columns are narrow, and at the end of a stretch.
  const place = opens ? "over" : layout.dense ? "low" : "beside";
  const hasNotes = view.steps.slice(at, at + many).some(({ notes }) => notes.length > 0);

  return (
    <li
      data-slot="funnel-river-step"
      className="pointer-events-none grid grid-cols-subgrid grid-rows-subgrid"
      style={{ gridColumn: `${at + 1} / span ${span}`, gridRow: "1 / -1" }}
    >
      {(!isSilent || opens) && (
        <span
          aria-hidden
          data-slot="funnel-river-line"
          className={cn(
            "relative col-start-1 w-px bg-hairline forced-colors:bg-[GrayText]",
            // In one line with the edge of what ends there, which is the last pixel before it.
            (at > 0 ? plan.sections[at - 1] : plan.mouth) && "-start-px",
            // As far as the edge is straight: past the round corner of what begins or ends there.
            (plan.sections[at]?.head === "round" || plan.sections[at - 1]?.foot === "round") &&
              "-mb-1",
          )}
          style={{ gridRow: `${NAME} / ${WATER}` }}
        />
      )}
      <span
        data-slot="funnel-river-step-name"
        data-step={step.part}
        className={cn(
          "pointer-events-auto col-start-1 self-end ps-3 pe-2.5 pb-0.5 text-sm text-balance wrap-break-word text-fg-muted transition-colors spring-settle",
          lit === step.part && "text-fg",
          wide,
        )}
        style={{ gridRow: NAME }}
      >
        <RiverName of={step.of} />
      </span>
      <span
        data-slot="funnel-river-step-figures"
        data-step={isSilent ? `step ${stretch.from}` : step.part}
        className={cn(
          "pointer-events-auto flex",
          silent
            ? "items-center gap-2.5 ps-2.5 pe-1 before:flex-1 before:border-t before:border-dashed before:border-line after:flex-1 after:border-t after:border-dashed after:border-line"
            : "items-baseline justify-between gap-2 ps-3 pe-2.5",
          // A key is higher than its words, and what is said under it stands clear of it.
          choose && step.notes.length > 0 && "pb-1.5",
          // What nobody has counted is said once over its columns, and heard at each.
          isSilent && !silent && "sr-only",
        )}
        style={{ gridColumn: `1 / span ${silent?.many ?? 1}`, gridRow: COUNT }}
      >
        <Count step={step} numbers={numbers} />
        {place === "beside" && share}
      </span>
      {(step.notes.length > 0 || (place === "low" && share)) && (
        <div
          data-step={step.part}
          className={cn(
            "pointer-events-auto col-start-1 flex flex-wrap items-start justify-between gap-x-2 ps-3 pe-2.5",
            // A key under a remark stands clear of it.
            layout.close && "gap-y-1",
            wide,
          )}
          style={{ gridRow: NOTES }}
        >
          {step.notes.length > 0 && (
            <div className="flex min-w-0 flex-col gap-0.5">
              <Notes notes={step.notes} />
            </div>
          )}
          {place === "low" && share && <span className="ms-auto inline-flex">{share}</span>}
        </div>
      )}
      {place === "over" && share && (
        <span
          className="pointer-events-auto col-span-full flex justify-end ps-3 pe-2.5"
          style={{ gridRow: hasNotes ? OVER : NOTES }}
        >
          {share}
        </span>
      )}
      <StepWater {...{ view, plan, layout, looks, order, at, many }} />
      {layout.close ? (
        <Drops {...{ view, plan, looks, order, at, many }} row={WATER} />
      ) : (
        <Losses {...{ view, plan, at, many }} />
      )}
    </li>
  );
}

function StepWater({
  view,
  plan,
  layout,
  looks,
  order,
  at,
  many,
}: Pick<PartProps, "view" | "plan" | "layout" | "looks" | "order"> & {
  at: number;
  many: number;
}) {
  const section = plan.sections[at];
  const bed = plan.beds.find(({ from }) => from === at);
  // Standing closer, each is drawn with its own row of words (`Drops`).
  const falls = layout.close ? [] : fallsAt(plan, at);
  // Nothing stands after the last column without an end: a box that went past it would scroll.
  const isLast = at + many === view.steps.length && view.ends.length === 0;
  return (
    <Cell
      pours={order.pours(at)}
      layer={order.layer(at)}
      style={{ gridColumn: `1 / span ${many}`, gridRow: WATER }}
    >
      {bed && (
        <Bed
          look={looks.step(at)}
          band={bed.band}
          is={bed.is}
          opens={at > 0 ? stretchAt(view, at - 1) === undefined : plan.mouth !== null}
        />
      )}
      {falls.map(({ loss, waits, isDrawn, fall }, i) =>
        !isDrawn ? null : waits ? (
          <Waiting
            key={loss}
            {...looks.loss(at, loss)}
            of={fall}
            along={falls[i + 1]?.waits ?? bed !== undefined}
          />
        ) : (
          <Turn
            key={loss}
            {...looks.loss(at, loss)}
            of={isLast ? { ...fall, reach: { past: 0 } } : fall}
            layer={1}
          />
        ),
      )}
      {section && (
        <Stream
          {...looks.step(at)}
          layer={2}
          of={{
            from: section.from,
            to: section.to,
            start: px(0),
            end: past(0),
            bend: section.bends ? [[0.3, 0], past(0)] : undefined,
            head: section.head,
            foot: section.foot,
            // Only a tongue goes on past the line; the last step's is the figure's own edge.
            reach: section.foot === "tongue" ? undefined : { past: 0 },
          }}
          lights={looks.lights(at + 1, section.under)}
        />
      )}
    </Cell>
  );
}

/** Who left at a column's line, each under their stream. */
function Losses({
  view,
  plan,
  at,
  many,
}: Pick<PartProps, "view" | "plan"> & { at: number; many: number }) {
  const losses = lossesAt(view, at);
  const falls = fallsAt(plan, at);
  if (!losses) return null;
  return (
    <ul
      data-slot="funnel-river-losses"
      aria-label={losses.label}
      className="flex"
      style={{
        gridColumn: `1 / span ${many}`,
        gridRow: WATER,
        paddingTop: plan.land + 8,
        paddingInline: INNER,
        gap: BESIDE,
      }}
    >
      {falls.map(({ loss: index, room }, i) => {
        const loss = losses.losses[index]!;
        const isLast = i === falls.length - 1;
        return (
          <li
            key={loss.key}
            data-slot="funnel-river-loss"
            // In larger type its words may need more than was reckoned for them.
            className={isLast ? "flex-1" : "min-w-min shrink-0"}
            style={isLast ? { minWidth: room } : { width: room }}
          >
            <Loss loss={loss} data-step={passageTo(view, at)} className="pointer-events-auto" />
          </li>
        );
      })}
    </ul>
  );
}

/** What the last step falls into: an arm to each part, as wide as it is. */
function Ends({ id, view, plan, layout, looks, order }: PartProps) {
  const { arms, after } = layout;
  const name = view.endsHead?.name ? `${id}-ends` : undefined;
  const bend = [6, arms - 12] as const;
  return (
    <ul
      data-slot="funnel-river-ends"
      aria-label={name === undefined ? view.labels.ends : undefined}
      aria-labelledby={name}
      className="grid grid-cols-subgrid content-start"
      style={{
        gridColumn: `${after} / -1`,
        gridRow: WATER,
        gridTemplateRows: `0 repeat(${view.ends.length}, auto)`,
      }}
    >
      {view.ends.map((end, at) => {
        const { high, top, lift, stream } = layout.ends[at]!;
        const wide = plan.parts[at]!;
        const from = threadOf(plan.opens[at]!, wide);
        const band: Band = [stream, stream + wide];
        const row = {
          gridRow: "-2",
          minHeight: high,
          marginTop: -lift,
          marginBottom: at < view.ends.length - 1 ? ENDS_GAP : 0,
        };
        /** Where the water right over it ends, if there is any. */
        const over =
          plan.parts[at - 1] && !view.ends[at - 1]!.isUnknown
            ? layout.ends[at - 1]!.band
            : undefined;
        return (
          <li
            key={end.key}
            data-slot="funnel-river-end"
            className="pointer-events-none col-span-full grid grid-cols-subgrid grid-rows-subgrid"
            style={{ gridRow: `1 / ${at + 3}` }}
          >
            {layout.close ? (
              <Stack
                lane={end}
                beside={end.figure}
                data-step={end.part}
                className="pointer-events-auto col-start-2 ps-2.5"
                style={row}
              />
            ) : (
              <Lane
                lane={end}
                figure={end.figure}
                data-step={end.part}
                className="pointer-events-auto col-start-2 -col-end-1 grid grid-cols-subgrid gap-x-4 ps-2.5"
                style={row}
              />
            )}
            {wide > 0 && (
              <Cell
                pours={order.pours(view.steps.length)}
                layer={end.isUnknown ? 0 : 1}
                style={{ gridColumn: 1, gridRow: "1 / -2" }}
              >
                {end.isUnknown ? (
                  <WaitingArm
                    {...looks.end(at)}
                    from={from}
                    to={band}
                    tall={top}
                    long={arms}
                    bend={bend}
                    beside={
                      over && banksOf(plan.opens[at - 1]!, over, bend, wideOf(over) <= THIN)[1]
                    }
                  />
                ) : (
                  <Stream
                    {...looks.end(at)}
                    of={{
                      from,
                      to: band,
                      start: px(0),
                      end: past(0),
                      bend: [px(bend[0]), px(bend[1])],
                      long: bend[1] - bend[0],
                      even: wide <= THIN,
                      head: "flat",
                      foot: "round",
                      hangs: "to",
                      tall: top,
                      reach: reachOf(top, band, from),
                    }}
                  />
                )}
              </Cell>
            )}
          </li>
        );
      })}
    </ul>
  );
}
