import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SCROLLING_HOLD, scrollingFlag } from "./use-scroll-edges";

/** A box's `dataset` that counts how often it is written to. */
function fakeBox() {
  const writes: string[] = [];
  const dataset = new Proxy<DOMStringMap>(
    {},
    {
      set(target, key, value) {
        writes.push(String(key));
        return Reflect.set(target, key, value);
      },
      deleteProperty(target, key) {
        writes.push(`-${String(key)}`);
        return Reflect.deleteProperty(target, key);
      },
    },
  );
  return { box: { dataset }, writes };
}

describe("scrollingFlag", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("marks the box on a scroll and lets go once the hold has passed without another", () => {
    const { box } = fakeBox();
    const flag = scrollingFlag(box);
    expect(box.dataset.scrolling).toBeUndefined();

    flag.mark();
    expect(box.dataset.scrolling).toBe("");
    vi.advanceTimersByTime(SCROLLING_HOLD - 1);
    expect(box.dataset.scrolling).toBe("");
    vi.advanceTimersByTime(1);
    expect("scrolling" in box.dataset).toBe(false);
  });

  it("counts the hold again from every scroll, on one timer", () => {
    const { box } = fakeBox();
    const flag = scrollingFlag(box);
    flag.mark();
    vi.advanceTimersByTime(400);
    flag.mark();
    flag.mark();
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(SCROLLING_HOLD - 1);
    expect(box.dataset.scrolling).toBe("");
    vi.advanceTimersByTime(1);
    expect(box.dataset.scrolling).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("writes the attribute only when it comes and when it goes", () => {
    const { box, writes } = fakeBox();
    const flag = scrollingFlag(box);
    for (let event = 0; event < 20; event++) {
      flag.mark();
      vi.advanceTimersByTime(16);
    }
    expect(writes).toEqual(["scrolling"]);
    vi.advanceTimersByTime(SCROLLING_HOLD);
    expect(writes).toEqual(["scrolling", "-scrolling"]);
  });

  it("marks the box again when it scrolls after it has let go", () => {
    const { box } = fakeBox();
    const flag = scrollingFlag(box, 100);
    flag.mark();
    vi.advanceTimersByTime(100);
    expect(box.dataset.scrolling).toBeUndefined();
    flag.mark();
    expect(box.dataset.scrolling).toBe("");
    vi.advanceTimersByTime(100);
    expect(box.dataset.scrolling).toBeUndefined();
  });

  it("clears the mark and its timer when let go while it scrolls", () => {
    const { box } = fakeBox();
    const flag = scrollingFlag(box);
    flag.mark();
    flag.stop();
    expect(box.dataset.scrolling).toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("says once that the box has come to rest, and not that it was let go", () => {
    const { box } = fakeBox();
    const marked: boolean[] = [];
    const flag = scrollingFlag(box, 100, () => marked.push("scrolling" in box.dataset));
    flag.mark();
    flag.mark();
    vi.advanceTimersByTime(100);
    expect(marked).toEqual([false]);
    flag.mark();
    flag.stop();
    vi.advanceTimersByTime(200);
    expect(marked).toEqual([false]);
  });

  it("leaves the box as it was when let go before any scroll", () => {
    const { box, writes } = fakeBox();
    scrollingFlag(box).stop();
    expect(writes).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
