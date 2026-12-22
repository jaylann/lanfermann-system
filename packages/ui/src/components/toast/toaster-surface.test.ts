import { describe, expect, it } from "vitest";

import { liftOverSheet } from "./toaster-surface";

/** A phone's window, 800px high, all of it the toasts' column; a toast 60px high, 16px up. */
const HEIGHT = 800;
const stack = { height: 60, behind: 0, foot: 16 };
const lift = (
  sheet: { top: number; bottom: number; right?: number },
  keys?: { top: number; bottom: number } | { top: number; bottom: number }[],
  over: Partial<Parameters<typeof liftOverSheet>[2]> = {},
  columnLeft = 4,
) =>
  liftOverSheet(
    { right: 390, ...sheet },
    keys ? [keys].flat() : [],
    { ...stack, ...over },
    HEIGHT,
    columnLeft,
  );

describe("liftOverSheet", () => {
  it("stands above a sheet from the bottom", () => {
    expect(lift({ top: 400, bottom: 848 }, { top: 740, bottom: 776 })).toBe(400);
  });

  it("stands above the tallest one, closer where the window has little room over it", () => {
    expect(lift({ top: 120, bottom: 848 })).toBe(680);
    // 68px over the sheet: the toast stands on its edge, 8px off the window's top.
    expect(lift({ top: 68, bottom: 848 })).toBe(720);
    expect(lift({ top: 67, bottom: 848 }, { top: 740, bottom: 776 })).toBe(60);
  });

  it("keeps what peeks out behind the newest in the window", () => {
    expect(lift({ top: 70, bottom: 848 }, undefined, { behind: 20 })).toBe(708);
  });

  it("stands above the keys of a sheet as tall as the window", () => {
    expect(lift({ top: 0, bottom: 800 }, { top: 740, bottom: 776 })).toBe(60);
    expect(lift({ top: 0, bottom: 800 })).toBe(0);
  });

  it("stands above every row of keys it would touch, and no further", () => {
    const footer = { top: 740, bottom: 776 };
    expect(lift({ top: 0, bottom: 800 }, [{ top: 676, bottom: 720 }, footer])).toBe(124);
    expect(lift({ top: 0, bottom: 800 }, [{ top: 100, bottom: 144 }, footer])).toBe(60);
  });

  it("stays in its corner under a dialog it does not reach", () => {
    expect(lift({ top: 250, bottom: 550 }, { top: 500, bottom: 536 })).toBe(0);
    // One px further and the toast would touch it.
    expect(lift({ top: 250, bottom: 712 })).toBe(0);
    expect(lift({ top: 250, bottom: 713 })).toBe(550);
  });

  it("stays under the keys where only the sheet's own margin reaches it", () => {
    expect(lift({ top: 40, bottom: 760 }, { top: 670, bottom: 706 })).toBe(0);
  });

  it("stays in its corner beside a sheet in the middle of a wide window", () => {
    expect(lift({ top: 300, bottom: 848, right: 869 }, undefined, {}, 894)).toBe(0);
  });

  it("comes down as far as a spread stack needs to stay in the window", () => {
    expect(lift({ top: 120, bottom: 848 }, undefined, { spread: 200 })).toBe(580);
    expect(lift({ top: 400, bottom: 848 }, undefined, { spread: 200 })).toBe(400);
  });
});
