import type { TableShowFrom } from "@/components/table/table";

/**
 * From what width of its own on an `OutlierPlot` draws its plot, by the names a table's columns go by
 * (`TableShowFrom`): `"@sm"` (24rem) to `"@4xl"` (56rem), and two smaller ones, since a plot needs less
 * room than a column: `"@2xs"` (18rem) and `"@xs"` (20rem). The screen's sizes are not among them, as
 * the figure follows its card.
 */
export type OutlierPlotFrom = "@2xs" | "@xs" | Extract<TableShowFrom, `@${string}`>;

/**
 * The classes of the two forms, of which a container query shows one: the other is not there at all,
 * for the eye, the Tab key or assistive tech. Whole class names, written out, or an app's Tailwind
 * would not find them.
 */
export const plotFromClasses: Record<OutlierPlotFrom, { list: string; plot: string }> = {
  "@2xs": { list: "@2xs/outliers:hidden", plot: "hidden @2xs/outliers:block" },
  "@xs": { list: "@xs/outliers:hidden", plot: "hidden @xs/outliers:block" },
  "@sm": { list: "@sm/outliers:hidden", plot: "hidden @sm/outliers:block" },
  "@md": { list: "@md/outliers:hidden", plot: "hidden @md/outliers:block" },
  "@lg": { list: "@lg/outliers:hidden", plot: "hidden @lg/outliers:block" },
  "@xl": { list: "@xl/outliers:hidden", plot: "hidden @xl/outliers:block" },
  "@2xl": { list: "@2xl/outliers:hidden", plot: "hidden @2xl/outliers:block" },
  "@3xl": { list: "@3xl/outliers:hidden", plot: "hidden @3xl/outliers:block" },
  "@4xl": { list: "@4xl/outliers:hidden", plot: "hidden @4xl/outliers:block" },
};
