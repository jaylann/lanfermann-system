import { Skeleton, SkeletonGroup, type SkeletonGroupProps } from "@/components/skeleton/skeleton";
import { cn } from "@/lib/cn";

import { reflowGridColumns } from "./reflow-grid-columns";

export type ReflowGridSkeletonProps = Omit<SkeletonGroupProps, "as" | "children"> & {
  /**
   * How many tiles are on their way: one block for each, in the place its tile will take. The
   * number of pinned figures, not a guess: a block too many leaves a gap when the tiles come.
   */
  count: number;
  /**
   * The size and corners of every block, as tall as the tile it stands for: `h-40 rounded-xl`
   * (a card's corners) unless set. It is merged, so `h-56` keeps the corners.
   */
  tileClassName?: string;
};

/**
 * A `ReflowGrid` whose tiles are still on their way: a block for each on the grid's own columns
 * (`reflowGridColumns`), so the tiles take the blocks' places when they come and nothing moves
 * sideways. `className` goes to the grid, as on a `ReflowGrid`: give the two the same one.
 *
 * `label` says what is on its way („Die angehefteten Kennzahlen werden geladen.“). To fade the
 * tiles in over it, hand it to a `Loaded` as its `skeleton`. For tiles whose inside is worth
 * showing as shapes, lay `Skeleton`s of your own on `reflowGridColumns()` in a `SkeletonGroup`.
 * Server-safe.
 */
export function ReflowGridSkeleton({
  count,
  tileClassName,
  className,
  ...props
}: ReflowGridSkeletonProps) {
  return (
    <SkeletonGroup data-slot="reflow-grid-skeleton" {...props}>
      <div data-slot="reflow-grid-skeleton-grid" className={reflowGridColumns(className)}>
        {Array.from({ length: count }, (_, index) => (
          <Skeleton key={index} shape="block" className={cn("h-40 rounded-xl", tileClassName)} />
        ))}
      </div>
    </SkeletonGroup>
  );
}
