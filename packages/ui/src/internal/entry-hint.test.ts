import { runInNewContext } from "node:vm";

import { afterEach, describe, expect, it, vi } from "vitest";

import { entryHint } from "./entry-hint";

/** A page as the script sees it: the entries it has, the slots on it, a sheet still on its way. */
function page({ entries, slots }: { entries: string[]; slots: string[] }) {
  const state = { entries, slots, loading: false };
  const listeners: (() => void)[] = [];
  const observers: (() => void)[] = [];
  const document = {
    documentElement: {},
    querySelectorAll: () => (state.loading ? [{ sheet: null, disabled: false }] : [{ sheet: {} }]),
    querySelector: (selector: string) =>
      state.slots.some((slot) => selector === `[data-slot="${slot}"]`) ? {} : null,
  };
  runInNewContext(entryHint(), {
    document,
    getComputedStyle: () => ({
      getPropertyValue: (name: string) =>
        state.entries.some((entry) => name === `--lf-entry-${entry}`) ? "1" : "",
    }),
    MutationObserver: class {
      constructor(callback: () => void) {
        observers.push(callback);
      }
      observe() {}
    },
    addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
    setTimeout,
    console,
  });
  return {
    state,
    load: () => {
      for (const listener of listeners) listener();
      vi.advanceTimersByTime(1000);
    },
    change: () => {
      for (const observer of observers) observer();
      vi.advanceTimersByTime(1000);
    },
  };
}

describe("the hint for a missing stylesheet", () => {
  // First, so that the page is handed the timers of the test.
  vi.useFakeTimers();
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  afterEach(() => said.mockClear());

  it("names the part and the line, once a family", () => {
    const { load, change, state } = page({ entries: ["base"], slots: ["bar-chart"] });
    expect(said).not.toHaveBeenCalled();
    load();
    expect(said).toHaveBeenCalledTimes(1);
    expect(said).toHaveBeenCalledWith(
      expect.stringMatching(/"bar-chart".*@import "@lanfermann\/ui\/charts\.css";/),
    );
    state.slots.push("sankey", "prompt-input");
    change();
    change();
    expect(said).toHaveBeenCalledTimes(2);
    expect(said).toHaveBeenLastCalledWith(expect.stringContaining("assistant.css"));
  });

  it("says nothing where the styles are there, or all of them are", () => {
    page({ entries: ["base", "charts"], slots: ["bar-chart", "button"] }).load();
    page({ entries: [], slots: ["bar-chart", "sidebar"] }).load();
    expect(said).not.toHaveBeenCalled();
  });

  it("says nothing of a part that another family brings", () => {
    const { load, state, change } = page({
      entries: ["base", "database"],
      slots: ["database-view", "action-bar"],
    });
    load();
    expect(said).not.toHaveBeenCalled();
    state.slots.push("sidebar");
    change();
    expect(said).toHaveBeenCalledWith(expect.stringMatching(/"sidebar".*app\.css/));
  });

  it("names the family a part belongs to, not one that borrows it", () => {
    page({ entries: ["base"], slots: ["action-bar"] }).load();
    expect(said).toHaveBeenCalledTimes(1);
    expect(said).toHaveBeenCalledWith(expect.stringMatching(/"action-bar".*app\.css/));
  });

  it("names one family where it brings the other part along", () => {
    page({ entries: ["base"], slots: ["database-view", "action-bar"] }).load();
    expect(said).toHaveBeenCalledTimes(1);
    expect(said).toHaveBeenCalledWith(expect.stringMatching(/"database-view".*database\.css/));
  });

  it("waits for a stylesheet that is on its way", () => {
    const { load, state } = page({ entries: ["base"], slots: ["bar-chart"] });
    state.loading = true;
    load();
    vi.advanceTimersByTime(5000);
    expect(said).not.toHaveBeenCalled();
    state.loading = false;
    state.entries.push("charts");
    vi.advanceTimersByTime(5000);
    expect(said).not.toHaveBeenCalled();
  });
});
