import { describe, expect, it } from "vitest";

import type { DateRangeFieldProps } from "./date-range-field";

describe("the props of a DateRangeField", () => {
  it("take singleMonth with months only, and times with days only", () => {
    const fine: DateRangeFieldProps[] = [
      { granularity: "month", singleMonth: true },
      { granularity: "day", time: true, hourCycle: 12 },
      { time: true },
    ];
    // @ts-expect-error -- one month per press is a choice among months
    const days: DateRangeFieldProps = { singleMonth: true };
    // @ts-expect-error -- a time of day belongs to a day
    const months: DateRangeFieldProps = { granularity: "month", time: true };
    expect([...fine, days, months]).toHaveLength(5);
  });
});
