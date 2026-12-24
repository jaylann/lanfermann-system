"use client";

import { type ComponentProps, createContext, type ReactNode, useContext, useMemo } from "react";

import { cn } from "@/lib/cn";

/** What a `Stat` has to know of the `StatGroup` it stands in. */
type Group = {
  /** Whether the group is a list to assistive tech, and the figure an entry of it. */
  list: boolean;
  /** Whether the figures of a row share the row of their labels, and so stand on one line. */
  lined: boolean;
};

const GroupContext = createContext<Group | null>(null);

/** Tells the figures inside how their group is laid out and read. Internal to `StatGroup`. */
export function StatGroupScope({ list, lined, children }: Group & { children: ReactNode }) {
  const group = useMemo(() => ({ list, lined }), [list, lined]);
  return <GroupContext value={group}>{children}</GroupContext>;
}

/** A figure's parts one under the other. A bar or a line under the figure has more room over it. */
const column = "flex min-w-0 flex-col [&>[data-slot=meter]]:mt-2 [&>[data-slot=sparkline]]:mt-2";

/**
 * One of the two boxes of a lined figure. It is laid out as the figure is where it has none, with
 * the figure's own gap and alignment, so a class on the `Stat` (`gap-2`, `items-end`,
 * `justify-center`) says the same in both, each within its own row.
 */
const share = [
  column,
  "gap-[inherit] self-stretch [align-items:inherit] [justify-content:inherit]",
];

/**
 * A lined figure: two rows of the group's grid, and one column as wide as the figure. Without the
 * column `justify-*` would draw the boxes together sideways, which in a column of flex it never does.
 */
const linedUp = "grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid";

/**
 * The box of a `Stat`. In a lined group it takes two rows of the group's grid (`subgrid`), one
 * for the label and one for the figure with what stands under it. The label's row is as high as
 * the highest label in it, so the figures of a row stand on one line however many lines a label
 * takes. It is an entry of the group's list, and has no role where it stands alone, where there is
 * no list to be an entry of. Internal to `Stat`, which stays server-safe.
 */
export function StatBox({
  label,
  role,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { label?: ReactNode }) {
  const group = useContext(GroupContext);
  const lined = group?.lined === true;
  return (
    <div
      role={role ?? (group?.list ? "listitem" : undefined)}
      data-slot="stat"
      className={cn(column, "gap-1", lined && linedUp, className)}
      {...props}
    >
      {/* What stands in a figure is not in its group: a second figure in its tooltip is an entry
          of nothing. */}
      <GroupContext value={null}>
        {lined ? (
          <>
            {label !== undefined && <div className={cn(share)}>{label}</div>}
            <div className={cn(share, "only:row-span-2")}>{children}</div>
          </>
        ) : (
          <>
            {label}
            {children}
          </>
        )}
      </GroupContext>
    </div>
  );
}
