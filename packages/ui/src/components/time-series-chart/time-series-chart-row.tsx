import type { ComponentProps } from "react";

import { RowPart } from "./row-part";

export type TimeSeriesChartRowProps = ComponentProps<"div"> & {
  /** What stands in it, in a word or two, where the names of the charts stand: „Rundbriefe“. */
  label: string;
};

/**
 * A row of one's own in a `TimeSeriesChartGroup`, after its charts: signs on their days, a strip of
 * weeks, whatever is read against the lanes. It is exactly as wide as the plots, on a server too, with
 * its name in the column of theirs, or over it where the group is narrow. The pointer reads the day
 * under it as it does on a plot; a link or a button in it keeps its own press.
 *
 * ```tsx
 * <TimeSeriesChartGroup label="Bestellungen nach Weg" stretches={stretches}>
 *   <TimeSeriesChart label="Suche" data={search} x="woche" series={orders} />
 *   <TimeSeriesChartRow label="Rundbriefe">
 *     <TimeSeriesChartRowItem at="2026-03-04">
 *       <a
 *         href="#maerz"
 *         aria-label="Rundbrief vom 4. März"
 *         className="touch-target relative grid size-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
 *       >
 *         <Icon icon={Mail01Icon} size={16} />
 *       </a>
 *     </TimeSeriesChartRowItem>
 *   </TimeSeriesChartRow>
 * </TimeSeriesChartGroup>
 * ```
 *
 * Write it among the charts itself. Of a component of your own that renders it a server cannot say
 * whether it brings another chart, and leaves empty what one more would change.
 *
 * What belongs to a day stands in a `TimeSeriesChartRowItem`; anything else fills the row as it does
 * any box, and a share of its width is the same share of the plots'.
 *
 * In a narrow group with `stretches` the list of them stands over it, under the first chart, and the
 * keyboard comes to the list first only in a browser that knows `reading-flow`; elsewhere it comes to
 * the links of the row first.
 */
export function TimeSeriesChartRow(props: TimeSeriesChartRowProps) {
  return <RowPart {...props} groupRow />;
}

export { TimeSeriesChartRowItem, type TimeSeriesChartRowItemProps } from "./row-part";
