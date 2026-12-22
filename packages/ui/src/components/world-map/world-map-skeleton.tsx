import type { ComponentProps } from "react";

import { Skeleton } from "@/components/skeleton/skeleton";
import { cn } from "@/lib/cn";

export type WorldMapSkeletonProps = Omit<ComponentProps<"div">, "children">;

/**
 * The shape of a `WorldMap` that is still on its way: its line above and the map in the world's
 * proportions, so nothing moves when it arrives. For the time its amounts are read, and for the
 * time its script is, where a page loads the map only when it shows one. It holds no outlines, and
 * comes from the library's main entry: from the map's own it would bring them along. Put it inside
 * a `SkeletonGroup`, which says what is being waited for.
 */
export function WorldMapSkeleton({ className, ...props }: WorldMapSkeletonProps) {
  return (
    <div
      data-slot="world-map-skeleton"
      className={cn("@container flex min-w-0 flex-col gap-3", className)}
      {...props}
    >
      <div className="flex flex-col items-start gap-x-4 gap-y-1 @lg:flex-row @lg:justify-between">
        <span className="block min-h-5 text-sm">
          <Skeleton className="w-52" />
        </span>
        {/* The scale, on a line of its own where the map is narrow, as in the map itself. */}
        <span className="block text-xs">
          <Skeleton className="w-36" />
        </span>
      </div>
      <Skeleton shape="block" className="aspect-[1000/442] w-full" />
    </div>
  );
}
