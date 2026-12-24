"use client";

import { type ComponentProps, useMemo } from "react";

import { cn } from "@/lib/cn";

import { type ExpectationOptions, shortAnswerOf, useLook, Written } from "./look";
import { GroundLayer, LineLayer, MomentMark, NowMark } from "./marks";
import { momentOf, plotOf } from "./plot";

export type ExpectationRowProps = Omit<ComponentProps<"div">, "children"> & ExpectationOptions;

/** The height of its drawing, in px. */
const HEIGHT = 36;
/** How near to today a day has no room for its ring, as a share of a drawing in a narrow cell. */
const CLOSE = 7 / 116;

/**
 * An expectation in a row of a list or a cell of a table, whose title stands beside it: the picture of
 * an `Expectation` without its words, and how it stands in two or three of them. The ring is the day it
 * could be told, the disc is today. Up is always the way that was expected, so all rows are read alike.
 *
 * The room it is given decides how it stands: the answer beside the picture, narrower over it, and in a
 * cell as narrow as a small picture its first words alone (assistive tech hears all of them). It is
 * quiet, without a link of its own: the row leads where it leads. Say in the row what is expected
 * („Bestellungen, +12 % erwartet“), as the picture has no figure on it.
 */
export function ExpectationRow({
  from,
  days,
  expected,
  chance,
  judgedFrom,
  measured,
  needs,
  colors,
  better,
  format,
  unit,
  locale,
  masked,
  words,
  className,
  ...props
}: ExpectationRowProps) {
  const look = useLook({
    ...{ from, days, expected, chance, judgedFrom, measured, needs },
    ...{ colors, better, format, unit, locale, masked, words },
  });
  const { reading, paint } = look;
  const { now, stage } = reading;
  const plot = useMemo(() => plotOf(reading, 1.1, HEIGHT), [reading]);
  const moment = momentOf(reading, plot);
  // Under today's disc it would be no ring any more: a day in a cell is as narrow as 5px.
  const isClose = moment && now && Math.abs(moment.at.x - plot.x(now.n)) < CLOSE;
  const { lead, tone, rest } = shortAnswerOf(look);
  return (
    <div data-slot="expectation-row" className={cn("@container min-w-0", className)} {...props}>
      <div className="grid items-center gap-x-6 gap-y-1 @[24.5rem]:grid-cols-[minmax(0,1fr)_15.75rem]">
        <p
          data-slot="expectation-row-answer"
          className="flex flex-wrap justify-between gap-x-3 text-sm leading-5 @[24.5rem]:order-last @[24.5rem]:block @[24.5rem]:text-right"
        >
          <span className={cn("font-medium text-fg @[24.5rem]:block", tone)}>
            <Written look={look}>{lead}</Written>
          </span>{" "}
          {rest && (
            <span className="text-fg-muted @max-[14rem]:sr-only @[24.5rem]:block">
              <Written look={look}>{rest}</Written>
            </span>
          )}
        </p>
        <div
          aria-hidden
          data-slot="expectation-row-plot"
          // Its marks reach a little past the last day.
          className="relative mr-1"
          style={{ height: HEIGHT }}
        >
          <GroundLayer plot={plot} />
          <LineLayer reading={reading} plot={plot} paint={paint} isSmall />
          {moment?.standing === "within" && stage !== "done" && !isClose && (
            <MomentMark moment={moment} paint={paint} />
          )}
          {now && (
            <NowMark
              at={plot.at(now.n, now.change)}
              standing={now.standing}
              paint={paint}
              isSmall
            />
          )}
        </div>
      </div>
    </div>
  );
}
