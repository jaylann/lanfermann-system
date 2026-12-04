import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type ActivityOptions, activityStore, useActivity } from "./use-activity";

const IDLE = 2_500;

/** A window that can be told a pointer moved, something was pressed or a key went down. */
function fakeWindow() {
  const target = new EventTarget();
  vi.stubGlobal("window", target);
  return {
    send(name: "pointermove" | "pointerdown" | "keydown") {
      target.dispatchEvent(new Event(name));
    },
  };
}

describe("activityStore", () => {
  let page: ReturnType<typeof fakeWindow>;
  beforeEach(() => {
    vi.useFakeTimers();
    page = fakeWindow();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("is active at first and rests once `ms` have passed without input", () => {
    const store = activityStore(IDLE);
    const notify = vi.fn();
    const stop = store.subscribe(notify);
    expect(store.getSnapshot()).toBe(true);

    vi.advanceTimersByTime(IDLE - 1);
    expect(store.getSnapshot()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(store.getSnapshot()).toBe(false);
    expect(notify).toHaveBeenCalledTimes(1);
    stop();
  });

  it("counts nothing down before a component listens", () => {
    const store = activityStore(IDLE);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(IDLE * 2);
    expect(store.getSnapshot()).toBe(true);
  });

  it.each(["pointermove", "pointerdown", "keydown"] as const)(
    "wakes on %s and counts again from there",
    (name) => {
      const store = activityStore(IDLE);
      const stop = store.subscribe(() => {});
      vi.advanceTimersByTime(IDLE);
      expect(store.getSnapshot()).toBe(false);

      page.send(name);
      expect(store.getSnapshot()).toBe(true);
      vi.advanceTimersByTime(IDLE - 1);
      page.send(name);
      vi.advanceTimersByTime(IDLE - 1);
      expect(store.getSnapshot()).toBe(true);
      vi.advanceTimersByTime(1);
      expect(store.getSnapshot()).toBe(false);
      stop();
    },
  );

  it("wakes when told to and counts again from there", () => {
    const store = activityStore(IDLE);
    const notify = vi.fn();
    const stop = store.subscribe(notify);
    vi.advanceTimersByTime(IDLE);
    expect(store.getSnapshot()).toBe(false);

    store.wake();
    expect(store.getSnapshot()).toBe(true);
    expect(notify).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(IDLE - 1);
    store.wake();
    // Still active: the count starts again, and nothing renders for it.
    expect(notify).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(IDLE - 1);
    expect(store.getSnapshot()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(store.getSnapshot()).toBe(false);
    stop();
  });

  it("clears its timer and stops listening when the component goes", () => {
    const store = activityStore(IDLE);
    const notify = vi.fn();
    const stop = store.subscribe(notify);
    expect(vi.getTimerCount()).toBe(1);

    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(IDLE);
    page.send("pointermove");
    expect(notify).not.toHaveBeenCalled();
    // A late wake starts no timer for a component that is gone.
    store.wake();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("counts from the moment it is back, when it is listened to again", () => {
    const store = activityStore(IDLE);
    store.subscribe(() => {})();
    vi.advanceTimersByTime(IDLE * 2);

    const stop = store.subscribe(() => {});
    expect(store.getSnapshot()).toBe(true);
    vi.advanceTimersByTime(IDLE);
    expect(store.getSnapshot()).toBe(false);
    stop();
  });

  it("leaves it to wake alone when it does not listen", () => {
    const store = activityStore(IDLE, { listen: false });
    const stop = store.subscribe(() => {});
    vi.advanceTimersByTime(IDLE);

    page.send("keydown");
    page.send("pointermove");
    expect(store.getSnapshot()).toBe(false);
    store.wake();
    expect(store.getSnapshot()).toBe(true);
    stop();
  });

  it("waits hidden for the first move when it starts inactive, with no timer", () => {
    const store = activityStore(IDLE, { initial: false });
    const stop = store.subscribe(() => {});
    expect(store.getSnapshot()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);

    page.send("pointermove");
    expect(store.getSnapshot()).toBe(true);
    vi.advanceTimersByTime(IDLE);
    expect(store.getSnapshot()).toBe(false);
    stop();
  });
});

describe("useActivity on a server", () => {
  function Controls(options: ActivityOptions) {
    const [active] = useActivity(IDLE, options);
    return <output>{active ? "sichtbar" : "verborgen"}</output>;
  }

  // No window here: a hook that reached for one would throw.
  it("draws the controls, as the browser's first render does", () => {
    expect(renderToString(<Controls />)).toBe("<output>sichtbar</output>");
  });

  it("draws them hidden when they start inactive", () => {
    expect(renderToString(<Controls initial={false} />)).toBe("<output>verborgen</output>");
  });
});
