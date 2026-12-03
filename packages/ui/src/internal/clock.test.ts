import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A page that can be listened to, and hidden and shown again, as far as the clock asks. */
function fakePage() {
  const visible: { visibilityState: DocumentVisibilityState } = { visibilityState: "visible" };
  const page = Object.assign(new EventTarget(), visible);
  vi.stubGlobal("document", page);
  return {
    hide() {
      page.visibilityState = "hidden";
      page.dispatchEvent(new Event("visibilitychange"));
    },
    show() {
      page.visibilityState = "visible";
      page.dispatchEvent(new Event("visibilitychange"));
    },
  };
}

describe("the shared clock", () => {
  let page: ReturnType<typeof fakePage>;
  beforeEach(() => {
    // The module afresh, so no test finds a clock another one started.
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-27T12:00:00Z"));
    page = fakePage();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("reads the present for the first listener, not the moment it was loaded", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(15_000);
    // The page was rendered on the server and read the clock there long ago, or never.
    vi.setSystemTime(new Date("2026-11-27T12:05:00Z"));
    const stop = clock.subscribe(() => {});
    // What React reads right after subscribing, before any tick.
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:05:00Z"));
    stop();
  });

  it("gives every reader the same moment between two ticks", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(15_000);
    const stop = clock.subscribe(() => {});
    const first = clock.read();
    vi.advanceTimersByTime(5_000);
    expect(clock.read()).toBe(first);
    stop();
  });

  it("ticks every quarter of a minute and tells its listeners", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(15_000);
    const heard = vi.fn();
    const stop = clock.subscribe(heard);
    const first = clock.read();
    vi.advanceTimersByTime(15_000);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(clock.read()).toBe(first + 15_000);
    stop();
  });

  it("ticks on the whole period, also for a listener that came in between", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(1_000);
    vi.setSystemTime(new Date("2026-11-27T12:00:00.250Z"));
    const heard = vi.fn();
    const stop = clock.subscribe(heard);

    vi.advanceTimersByTime(749);
    expect(heard).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:00:01Z"));
    vi.advanceTimersByTime(1_000);
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:00:02Z"));
    stop();
  });

  it("is one clock with one timer for everyone who reads a period", async () => {
    const { clockOf } = await import("./clock");
    expect(clockOf(1_000)).toBe(clockOf(1_000));

    const one = vi.fn();
    const other = vi.fn();
    const stopOne = clockOf(1_000).subscribe(one);
    const stopOther = clockOf(1_000).subscribe(other);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(1_000);
    expect(one).toHaveBeenCalledTimes(1);
    expect(other).toHaveBeenCalledTimes(1);
    stopOne();
    stopOther();
  });

  it("keeps a clock of its own for another period", async () => {
    const { clockOf } = await import("./clock");
    const seconds = vi.fn();
    const minutes = vi.fn();
    const stopSeconds = clockOf(1_000).subscribe(seconds);
    const stopMinutes = clockOf(60_000).subscribe(minutes);
    expect(vi.getTimerCount()).toBe(2);

    vi.advanceTimersByTime(60_000);
    expect(seconds).toHaveBeenCalledTimes(60);
    expect(minutes).toHaveBeenCalledTimes(1);
    stopSeconds();
    stopMinutes();
  });

  it("reads the new period for a listener that comes back after the boundary", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(60_000);
    vi.setSystemTime(new Date("2026-11-27T12:00:00.500Z"));
    const stop = clock.subscribe(() => {});
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:00:00.500Z"));
    stop();
    // Less than a whole period later, but in the next minute.
    vi.setSystemTime(new Date("2026-11-27T12:01:00.300Z"));
    const again = clock.subscribe(() => {});
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:01:00.300Z"));
    again();
  });

  it("keeps the moment for a listener that comes back within the period", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(60_000);
    vi.setSystemTime(new Date("2026-11-27T12:00:10Z"));
    const stop = clock.subscribe(() => {});
    stop();
    vi.setSystemTime(new Date("2026-11-27T12:00:40Z"));
    const again = clock.subscribe(() => {});
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:00:10Z"));
    again();
  });

  it("clears its timer when the last listener leaves, and not before", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(1_000);
    const heard = vi.fn();
    const stopOne = clock.subscribe(heard);
    const stopOther = clock.subscribe(() => {});

    stopOther();
    expect(vi.getTimerCount()).toBe(1);
    stopOne();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5_000);
    expect(heard).not.toHaveBeenCalled();
  });

  it("stands still while the tab is hidden and ticks at once when it comes back", async () => {
    const { clockOf } = await import("./clock");
    const clock = clockOf(1_000);
    const heard = vi.fn();
    const stop = clock.subscribe(heard);

    page.hide();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(10_000);
    expect(heard).not.toHaveBeenCalled();

    vi.setSystemTime(new Date("2026-11-27T12:00:30.400Z"));
    page.show();
    expect(heard).toHaveBeenCalledTimes(1);
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:00:30.400Z"));
    // And from there on the whole seconds again.
    vi.advanceTimersByTime(600);
    expect(heard).toHaveBeenCalledTimes(2);
    expect(clock.read()).toBe(Date.parse("2026-11-27T12:00:31Z"));
    stop();
  });

  it("does not start in a tab that is hidden", async () => {
    page.hide();
    const { clockOf } = await import("./clock");
    const clock = clockOf(1_000);
    const stop = clock.subscribe(() => {});
    expect(vi.getTimerCount()).toBe(0);
    stop();
  });

  it("refuses a period no timer can keep", async () => {
    const { clockOf } = await import("./clock");
    for (const every of [0, 0.5, -1_000, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 31]) {
      expect(() => clockOf(every)).toThrow(RangeError);
    }
  });
});
