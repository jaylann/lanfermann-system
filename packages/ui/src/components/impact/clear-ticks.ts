import { textWidth } from "@/internal/chart/mark-names";
import type { TimeTick } from "@/internal/chart/time";

/** The least width of a plot whose marks of time show each level (`chart-ticks`), in px. */
export const SHOWN_FROM = [280, 352, 576] as const;

/**
 * Marks of time that stand clear of each other: the first and the last are held inside the plot, off
 * their day, so of two that would meet the finer one, or the later, shows only where the plot is wide
 * enough for both.
 */
export function clearTicks(
  ticks: readonly TimeTick[],
  at: (time: number) => number,
  write: (tick: TimeTick) => string,
): TimeTick[] {
  type Written = { tick: TimeTick; level: number; x: number; half: number };
  const own = ticks.map((tick): Written => ({
    ...{ tick, level: tick.level, x: at(tick.time) },
    // They are written smaller than what is measured here.
    half: (textWidth(write(tick)) * 6) / 14,
  }));
  SHOWN_FROM.forEach((width, shown) => {
    const middle = ({ x, half }: Written) => Math.min(width - half, Math.max(half, x * width));
    let before: Written | undefined;
    for (const next of own) {
      if (next.level > shown) continue;
      if (before && middle(next) - next.half < middle(before) + before.half + 6) {
        const finer = before.level > next.level ? before : next;
        finer.level = shown + 1;
        if (finer === next) continue;
      }
      before = next;
    }
  });
  return own.flatMap(({ tick, level }) =>
    // One that is clear of the others at no width is left out.
    ([0, 1, 2] as const).filter((one) => one === level).map((one) => ({ ...tick, level: one })),
  );
}
