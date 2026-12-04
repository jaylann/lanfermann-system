"use client";

import { useLive } from "@/internal/presence";
import { cn } from "@/lib/cn";

import { DatabaseViewBoard } from "./database-view-board";
import { useDatabaseView } from "./database-view-context";
import { DatabaseViewList } from "./database-view-list";

export type DatabaseViewContentProps = {
  className?: string;
  /** Classes for the board alone: a height (`h-[70vh]`) keeps its columns' heads in sight. */
  boardClassName?: string;
};

/**
 * The view that is shown: the list or the board. A switch fades the new one in where the old
 * one stood (only once the page stands: on load it is simply there).
 */
export function DatabaseViewContent({ className, boardClassName }: DatabaseViewContentProps) {
  const { view } = useDatabaseView("DatabaseViewContent");
  const live = useLive();
  return (
    <div
      key={view.id}
      data-slot="database-view-content"
      data-live={live ? "" : undefined}
      className={cn(
        "min-w-0 transition-[opacity,translate] spring-settle",
        "data-live:starting:translate-y-(--motion-enter-offset) data-live:starting:opacity-0",
        className,
      )}
    >
      {view.type === "board" ? (
        <DatabaseViewBoard className={boardClassName} />
      ) : (
        <DatabaseViewList />
      )}
    </div>
  );
}
