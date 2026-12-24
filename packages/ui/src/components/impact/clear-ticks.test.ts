import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { tickLabel, timeTicks } from "@/internal/chart/time";
import { tabular, textWidth } from "@/internal/text-width";

import { clearTicks, SHOWN_FROM } from "./clear-ticks";

const DAY = 86_400_000;

describe("clearTicks", () => {
  it("keeps marks of time clear of each other in any span of days, at any width", () => {
    const met: string[] = [];
    for (const days of [14, 30, 45, 60, 91, 120, 182, 250, 365])
      for (let from = 0; from < 365; from += 11) {
        const start = Date.UTC(2026, 0, 1 + from);
        const end = start + days * DAY;
        const write = (tick: Parameters<typeof tickLabel>[0]) => tickLabel(tick, "de", "UTC");
        const at = (time: number) => (time - start) / (end - start);
        const all = timeTicks(start, end - 1, { interval: "day", zone: "UTC", counts: [12, 6, 4] });
        const ticks = clearTicks(all, at, write);
        for (const width of [280, 310, 352, 420, 576, 688, 868, 1128]) {
          const shown = SHOWN_FROM.findLastIndex((least) => least <= width);
          let before = -Infinity;
          for (const tick of ticks.filter(({ level }) => level <= shown)) {
            const wide = textWidth(tabular(write(tick)), 12);
            const middle = Math.min(width - wide / 2, Math.max(wide / 2, at(tick.time) * width));
            if (middle - wide / 2 < before + 5) met.push(`${days} from ${from} at ${width}`);
            before = middle + wide / 2;
          }
        }
      }
    expect(met).toEqual([]);
  });

  it("knows the widths the stylesheet shows its levels from", () => {
    const css = readFileSync(join(import.meta.dirname, "../../styles/chart.css"), "utf8");
    const own = css.slice(css.indexOf("@utility chart-ticks"));
    const widths = [...own.matchAll(/@container \(width >= (\d+)rem\)/g)].slice(0, 2);
    expect(widths.map(([, rem]) => Number(rem) * 16)).toEqual(SHOWN_FROM.slice(1));
  });
});
