import { memo } from "react";

import { cn } from "@/lib/cn";

import { type Figure, ground, groundOfItsOwn, looks } from "./figure";
import { countOf } from "./judge";

const swatch = cn("flex h-3 w-6 items-center justify-center rounded-[3px]", ground);
const chance = <span className={cn("rounded-full", looks.chance)} />;
const entry = "flex items-center gap-2";

/** What the ground and the marks mean, under the rows. What worked is named over the counts. */
export const Key = memo(function Key({ figure: { words, layout } }: { figure: Figure }) {
  const own = new Set(
    layout.rows.flatMap(({ marks }) => marks.map((one) => groundOfItsOwn(one, layout))),
  );
  return (
    <div
      aria-hidden
      className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-fg-muted [--disc:10px]"
    >
      <span className={entry}>
        <span className={swatch}>{chance}</span>
        {words.chance}
      </span>
      {layout.rows.some(({ judged }) => countOf(judged, "worse") > 0) && (
        <span className={entry}>
          <span className={cn("rounded-full", looks.worse)} />
          {words.worse}
        </span>
      )}
      {(own.has("gap") || own.has("piece")) && (
        <span className={entry}>
          {own.has("gap") && (
            <span className={swatch}>
              {/* What it lies in keeps its own colours in forced ones (`forcedChance`). */}
              <span className="grid size-3.5 shrink-0 place-items-center rounded-full bg-(--surface-below) forced-colors:bg-[Canvas]">
                <span className={cn("rounded-full", looks.worked)} />
              </span>
            </span>
          )}
          {own.has("piece") && (
            <span className={cn("grid size-3.5 place-items-center rounded-full", ground)}>
              {chance}
            </span>
          )}
          {words.ownRange}
        </span>
      )}
    </div>
  );
});
