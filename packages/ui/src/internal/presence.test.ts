import type { TransitionEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { arrange, type Leaver, leaversAfter, onceStill, placeProps } from "./presence";

const keys = (items: readonly string[]) => [...items];
const drawn = (items: readonly string[], leavers: readonly Leaver<string>[]) =>
  arrange(items, keys(items), leavers)
    .map((place) => (place.leaving ? `(${place.key})` : place.key))
    .join(" ");

/** The leavers once the owner holds `next`, from what was drawn with `items` and `leavers`. */
function change(items: readonly string[], leavers: readonly Leaver<string>[], next: string[]) {
  return leaversAfter(arrange(items, keys(items), leavers), new Set(next));
}

describe("usePresence order", () => {
  it("keeps a leaver where it stood", () => {
    const leavers = change(["a", "b", "c"], [], ["a", "c"]);
    expect(drawn(["a", "c"], leavers)).toBe("a (b) c");
  });

  it("keeps two that leave one after the other in their order", () => {
    const first = change(["a", "b", "c", "d"], [], ["a", "c", "d"]);
    const second = change(["a", "c", "d"], first, ["a", "d"]);
    expect(drawn(["a", "d"], second)).toBe("a (b) (c) d");
  });

  it("keeps the second where it stood once the first has left", () => {
    const first = change(["a", "b", "c", "d"], [], ["a", "c", "d"]);
    const second = change(["a", "c", "d"], first, ["a", "d"]);
    const rest = second.filter((leaver) => leaver.key !== "b");
    expect(drawn(["a", "d"], rest)).toBe("a (c) d");
  });

  it("puts what leaves first before everything", () => {
    const leavers = change(["a", "b", "c"], [], ["b", "c"]);
    expect(drawn(["b", "c"], leavers)).toBe("(a) b c");
  });

  it("lets what joins before a leaver stand before it", () => {
    const leavers = change(["a", "b", "c"], [], ["a", "c"]);
    const joined = change(["a", "c"], leavers, ["x", "a", "c"]);
    expect(drawn(["x", "a", "c"], joined)).toBe("x a (b) c");
  });

  it("takes back what returns while it leaves, and moves the leaver after it", () => {
    const first = change(["a", "b", "c"], [], ["c"]);
    expect(drawn(["c"], first)).toBe("(a) (b) c");
    const back = change(["c"], first, ["a", "c"]);
    expect(drawn(["a", "c"], back)).toBe("a (b) c");
  });
});

describe("placeProps", () => {
  /**
   * A transition's end on a place where those of `running` still run. As React hands it over:
   * only the browser's own event names the property of a transition that was cancelled.
   */
  const end = (propertyName: string, running: string[]) => {
    const place = {
      getAnimations: () => running.map((transitionProperty) => ({ transitionProperty })),
    };
    return {
      nativeEvent: { propertyName },
      target: place,
      currentTarget: place,
    } as unknown as TransitionEvent<HTMLElement>;
  };
  const leaving = (left: (key: string) => void) =>
    placeProps({ item: "a", key: "a", leaving: true, joining: false }, left);

  it("lets a place go when its transition has ended or was given up", () => {
    const left = vi.fn();
    leaving(left).onTransitionEnd(end("opacity", []));
    leaving(left).onTransitionCancel(end("opacity", []));
    expect(left).toHaveBeenCalledTimes(2);
    expect(left).toHaveBeenCalledWith("a");
  });

  it("keeps a place whose entrance was cut short by its way out", () => {
    const left = vi.fn();
    leaving(left).onTransitionCancel(end("grid-template-rows", ["grid-template-rows", "opacity"]));
    expect(left).not.toHaveBeenCalled();
  });

  it("does not wait for a glide that outlasts the fade", () => {
    const left = vi.fn();
    leaving(left).onTransitionEnd(end("opacity", ["translate"]));
    expect(left).toHaveBeenCalledOnce();
  });

  it("waits for the one property that says a place has left, whichever ends", () => {
    const left = vi.fn();
    const ended = onceStill("grid-template-rows", leaving(left).onTransitionEnd);
    ended(end("opacity", ["grid-template-rows", "visibility"]));
    expect(left).not.toHaveBeenCalled();
    ended(end("grid-template-rows", ["visibility"]));
    expect(left).toHaveBeenCalledOnce();
  });

  it("lets a place go that had closed before it was taken out", () => {
    // Its height arrived earlier: only what still ran then is left to say so.
    const left = vi.fn();
    onceStill("grid-template-rows", leaving(left).onTransitionEnd)(end("visibility", []));
    expect(left).toHaveBeenCalledOnce();
  });
});
