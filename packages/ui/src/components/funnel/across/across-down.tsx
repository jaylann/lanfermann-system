import { ArrowDown02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/icon/icon";
import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";

import { RiverName } from "../river-name";
import { CORNER } from "../river-shape";
import { type Looks, looksOf, passageTo } from "./across-lights";
import { fallsAt, LEAVES, REACH, ROW, rowOf, TURN, WIDE } from "./across-plan";
import { type Fall, past, pieceBox, px } from "./across-shape";
import { countWide, wordsHigh } from "./across-text";
import { type LaneView, lossesAt, stretchAt, wayAt } from "./across-view";
import { Bed, Mouth, Stream, Turn, Waiting } from "./across-water";
import { Cell, Count, type FigureProps, Kept, Lane, Notes, orderOf, Share } from "./across-words";

/** Beside the water, where a stream that turns off to its words ends (`REACH`): in px, as that is. */
const WORDS = "ps-[108px]";
/** Under the doors, where the last of them has turned into the river, in px. */
const JOIN = 18;
/** So wide are a name and its count beside the water of a card on a phone, in px. */
const LANE = 192;
/** The least of it a name has, beside words in the place of a count. */
const NAME = 48;
/** How much of a row its words leave free. */
const ROOM = 12;
/** So long is the stream of a door that does not join: it ends before the river, in px. */
const STUB = REACH - WIDE - 4;

/** As high as a row's words are, with the room around them. */
export const laneHigh = (lane: LaneView) =>
  // Here a part's figure stands under its count, as the share of a door does.
  wordsHigh(lane, Math.max(NAME, LANE - countWide(lane)), lane.kept || drawn(lane.figure) ? 1 : 0) +
  ROOM;

const lane = "pointer-events-auto col-start-1 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-1";

/** The line of a step: `from` the bank of what ends there, where no water goes on under it. */
const Line = ({ from = 0 }: { from?: number | undefined }) => (
  <span
    aria-hidden
    data-slot="funnel-river-line"
    className="absolute end-0 top-0 h-px bg-hairline forced-colors:bg-[GrayText]"
    style={{ insetInlineStart: from }}
  />
);

/** How far under its cell, which ends where its own row begins, such a stream reaches. */
const reachOf = ({ at, wide }: Fall) => Math.max(pieceBox.past, at[1] + wide);
/**
 * The streams that leave at one line, each drawn over the rows above its own (`Cell`). A dashed
 * bank lies under the water it runs along, whose edge is then the line between them.
 */
const Off = ({
  fall,
  waits,
  along,
  look,
}: {
  fall: Fall;
  waits: boolean;
  /** Whether a dashed line runs along its outer bank. */
  along: boolean;
  look: ReturnType<Looks["end"]>;
}) => {
  const of = { ...fall, turned: true, reach: { past: reachOf(fall) } };
  return waits ? <Waiting {...look} of={of} along={along} /> : <Turn {...look} of={of} />;
};

/**
 * The same river where there is no room across: it runs down, its straight bank away from the words,
 * and who leaves turns off to them on a row of their own. In a wide box it stays as narrow as a
 * name and its number can be read as one line.
 */
export function AcrossDown(props: FigureProps) {
  const { id, view, plan, lit, chosen, hasColours, numbers, className } = props;
  const looks = looksOf(view, plan, lit, chosen, hasColours);
  const n = view.steps.length;
  const hasDoors = view.doors.length > 0;
  const hasEnds = view.ends.length > 0;
  const { pours, layer } = orderOf(view);

  return (
    <div data-slot="funnel-river-down" className={cn("relative isolate max-w-xl", className)}>
      {hasDoors && (
        <div className="relative">
          {view.through !== null && (
            <span
              aria-hidden
              data-slot="funnel-river-through"
              className="flex h-6 items-start justify-end gap-0.5 text-xs leading-4 text-fg-muted"
            >
              <Icon icon={ArrowDown02Icon} size={12} className="mt-0.5" />
              {view.through}
            </span>
          )}
          <ul
            data-slot="funnel-river-doors"
            aria-label={view.labels.doors}
            className="grid"
            style={{ gridTemplateRows: `repeat(${view.doors.length}, auto) ${JOIN}px` }}
          >
            {view.doors.map((door, at) => {
              const wide = plan.ways[at]!;
              const { high, stream } = rowOf(wide, laneHigh(door), ROW);
              const slice = plan.mouth?.slices[at];
              const isIn = door.apart === undefined && slice !== undefined;
              return (
                <li
                  key={door.key}
                  data-slot="funnel-river-door"
                  className="pointer-events-none relative col-start-1 grid grid-rows-subgrid"
                  style={{ gridRow: `${at + 1} / -1` }}
                >
                  <Lane
                    lane={door}
                    under={
                      typeof door.kept === "string" && <Kept kept={door.kept} view={view} turned />
                    }
                    data-step={door.part}
                    className={cn(lane, WORDS)}
                    style={{ gridRow: 1, minHeight: high }}
                  />
                  {wide > 0 && isIn && (
                    <Cell
                      turned
                      pours={pours(-1)}
                      layer={layer(-1)}
                      className="col-start-1 row-span-full row-start-1"
                    >
                      <Turn
                        {...looks.door(at)}
                        of={{
                          from: slice,
                          at: px(stream),
                          wide,
                          to: REACH,
                          inner: TURN,
                          joins: true,
                          turned: true,
                        }}
                      />
                    </Cell>
                  )}
                  {wide > 0 && !isIn && (
                    <Cell
                      pours={pours(-1)}
                      layer={layer(-1)}
                      className="col-start-1 row-start-1"
                      style={{ width: STUB, marginInlineStart: REACH - STUB }}
                    >
                      <Stream
                        {...looks.door(at)}
                        of={{
                          from: [stream, stream + wide],
                          to: [stream, stream + wide],
                          start: px(0),
                          end: past(0),
                          head: "round",
                          foot: "round",
                        }}
                      />
                    </Cell>
                  )}
                </li>
              );
            })}
          </ul>
          {plan.mouth && (
            <Cell turned pours={pours(-1)} layer={layer(-1) + 1} className="absolute! inset-0">
              <Mouth of={plan.mouth} looks={looks} turned />
            </Cell>
          )}
        </div>
      )}
      <ol data-slot="funnel-river-steps" className="flex flex-col">
        {view.steps.map((step, at) => {
          const stretch = stretchAt(view, at);
          // Steps in a row that nobody has counted are one row, and what they wait for is said once.
          if (stretch && stretch.from !== at) return null;
          const all = view.steps.slice(at, at + (stretch?.many ?? 1));
          const section = plan.sections[at];
          const bed = plan.beds.find(({ from }) => from === at);
          const way = wayAt(view, at);
          const losses = lossesAt(view, at);
          const falls = fallsAt(plan, at);
          return (
            <li
              key={step.key}
              data-slot="funnel-river-step"
              className={cn("relative", at === n - 1 && "pb-2", section?.bends && "pb-6")}
            >
              <Line
                from={
                  section
                    ? section.head === "round"
                      ? CORNER
                      : 0
                    : (at > 0 ? plan.sections[at - 1]?.to : plan.mouth?.band)?.[1]
                }
              />
              <Cell turned pours={pours(at)} layer={layer(at)} className="absolute! inset-0">
                {bed && (
                  <Bed
                    look={looks.step(at)}
                    band={bed.band}
                    is={bed.is}
                    opens={at > 0 || plan.mouth !== null}
                    turned
                  />
                )}
                {section && (
                  <Stream
                    {...looks.step(at)}
                    of={{
                      from: section.from,
                      to: section.to,
                      start: px(0),
                      end: past(0),
                      bend: section.bends ? [px(TURN), past(-TURN)] : undefined,
                      long: 70,
                      head: section.head,
                      foot: section.foot,
                      turned: true,
                    }}
                    lights={looks.lights(at + 1, section.under)}
                  />
                )}
              </Cell>
              {losses && (
                <ul
                  data-slot="funnel-river-losses"
                  aria-label={losses.label}
                  className="grid"
                  style={{ gridTemplateRows: `${LEAVES}px repeat(${falls.length}, auto)` }}
                >
                  {falls.map((each, i) => {
                    const loss = losses.losses[each.loss]!;
                    return (
                      <li
                        key={loss.key}
                        data-slot="funnel-river-loss"
                        className="pointer-events-none col-start-1 grid grid-rows-subgrid"
                        style={{ gridRow: `1 / ${i + 3}` }}
                      >
                        <Lane
                          lane={loss}
                          isGone
                          data-step={passageTo(view, at)}
                          className={cn(lane, WORDS)}
                          style={{ gridRow: "-2", minHeight: each.room }}
                        />
                        {each.isDrawn && (
                          <Cell
                            turned
                            pours={pours(at)}
                            past={reachOf(each.fall)}
                            layer={each.waits ? 0 : 1}
                            className="col-start-1"
                            style={{ gridRow: "1 / -2" }}
                          >
                            <Off
                              fall={each.fall}
                              waits={each.waits}
                              along={falls[i + 1]?.waits ?? bed !== undefined}
                              look={looks.loss(at, each.loss)}
                            />
                          </Cell>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              <div
                data-step={step.part}
                className={cn("flex items-baseline justify-between gap-3 pt-2 pb-1", WORDS)}
              >
                <span
                  data-slot="funnel-river-step-name"
                  className={cn(
                    "min-w-0 text-sm wrap-break-word text-fg-muted transition-colors spring-settle",
                    lit === step.part && "text-fg",
                  )}
                >
                  {all.map((one, i) => (
                    <span key={one.key}>
                      {i > 0 && ", "}
                      <RiverName of={one.of} />
                    </span>
                  ))}
                </span>
                <span className="flex flex-col items-end">
                  {(stretch
                    ? view.silent.filter(({ from }) => from >= at && from < at + stretch.many)
                    : [{ from: at }]
                  ).map(({ from }) => (
                    <Count key={from} step={view.steps[from]!} numbers={numbers} />
                  ))}
                </span>
              </div>
              {all.some(({ notes }) => notes.length > 0) && (
                <div data-step={step.part} className={cn("flex flex-col gap-0.5 pb-1", WORDS)}>
                  {all.map(({ key, notes }) => (
                    <Notes key={key} notes={notes} />
                  ))}
                </div>
              )}
              {way && (
                <Share
                  {...{ way, view, chosen, choose: props.choose }}
                  part={step.part}
                  turned
                  className={cn("flex min-h-7.5", props.choose && "pb-2", WORDS)}
                />
              )}
            </li>
          );
        })}
      </ol>
      {hasEnds && (
        <ul
          data-slot="funnel-river-ends"
          aria-label={view.endsHead?.name ? undefined : view.labels.ends}
          aria-labelledby={view.endsHead?.name ? `${id}-ends` : undefined}
          className="grid pb-2"
          style={{ gridTemplateRows: `${LEAVES}px repeat(${view.ends.length}, auto)` }}
        >
          {view.ends.map((end, at) => {
            const wide = plan.parts[at]!;
            const { high, stream } = rowOf(wide, laneHigh(end), ROW);
            const fall = {
              from: plan.opens[at]!,
              at: past(stream),
              wide,
              to: REACH,
              inner: TURN,
            };
            return (
              <li
                key={end.key}
                data-slot="funnel-river-end"
                className="pointer-events-none col-start-1 grid grid-rows-subgrid"
                style={{ gridRow: `1 / ${at + 3}` }}
              >
                <Lane
                  lane={end}
                  under={end.figure}
                  data-step={end.part}
                  className={cn(lane, WORDS)}
                  style={{ gridRow: "-2", minHeight: high }}
                />
                {wide > 0 && (
                  <Cell
                    turned
                    pours={pours(n)}
                    past={reachOf(fall)}
                    layer={end.isUnknown ? 0 : 1}
                    className="col-start-1"
                    style={{ gridRow: "1 / -2" }}
                  >
                    <Off
                      fall={fall}
                      waits={end.isUnknown === true}
                      along={view.ends[at + 1]?.isUnknown === true}
                      look={looks.end(at)}
                    />
                  </Cell>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {view.endsHead && (
        <div
          data-slot="funnel-river-ends-name"
          className={cn("relative flex items-baseline justify-between gap-3 pt-2", WORDS)}
        >
          <Line />
          <span id={`${id}-ends`} className="text-sm text-fg-muted">
            {view.endsHead.name}
          </span>
          <span className="font-medium text-fg tabular-nums">{view.endsHead.figure}</span>
        </div>
      )}
    </div>
  );
}
