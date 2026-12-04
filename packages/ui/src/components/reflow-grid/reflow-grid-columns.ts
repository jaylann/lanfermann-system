import { cn } from "@/lib/cn";

/**
 * The columns and gaps of a `ReflowGrid`, as class names: one column, two from `sm`, three from
 * `lg`, 1rem apart. Outside the grid, which is a client part, so that what stands in for its
 * tiles while they load lays itself out on the very same grid, from a Server Component too: a
 * `ReflowGridSkeleton`, or blocks of its own.
 *
 *   <div className={reflowGridColumns("lg:grid-cols-4")}>…</div>
 *
 * Give it the `className` the grid gets: it is merged in the same way, so the two keep the same
 * columns, and a release that changes the grid's changes both.
 */
export function reflowGridColumns(className?: string): string {
  return cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3", className);
}
