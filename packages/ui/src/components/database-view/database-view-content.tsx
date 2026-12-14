"use client";

import { useLive } from "@/internal/presence";
import { cn } from "@/lib/cn";

import { DatabaseViewBoard } from "./database-view-board";
import { useDatabaseView } from "./database-view-context";
import { DatabaseViewList, DatabaseViewTable } from "./database-view-list";
import type { DatabaseViewType } from "./types";

export type DatabaseViewContentProps = {
  className?: string;
  /** Classes for the board alone: a height (`h-[70vh]`) keeps its columns' heads in sight. */
  boardClassName?: string;
};

/** The part that lays out a view of each type. */
function Layout({ type, boardClassName }: { type: DatabaseViewType; boardClassName?: string }) {
  switch (type) {
    case "board":
      return <DatabaseViewBoard className={boardClassName} />;
    case "table":
      return <DatabaseViewTable />;
    case "list":
      return <DatabaseViewList />;
    default: {
      const never: never = type;
      return never;
    }
  }
}

/**
 * The view that is shown: the list, the board or the table. A switch, or a view laid out anew,
 * fades the new one in where the old one stood (only once the page stands: on load it is simply
 * there).
 */
export function DatabaseViewContent({ className, boardClassName }: DatabaseViewContentProps) {
  const { view } = useDatabaseView("DatabaseViewContent");
  const live = useLive();
  return (
    <div
      key={`${view.id}\n${view.type}`}
      data-slot="database-view-content"
      data-live={live ? "" : undefined}
      className={cn(
        "min-w-0 transition-[opacity,translate] spring-settle",
        "data-live:starting:translate-y-(--motion-enter-offset) data-live:starting:opacity-0",
        className,
      )}
    >
      <Layout type={view.type} boardClassName={boardClassName} />
    </div>
  );
}
