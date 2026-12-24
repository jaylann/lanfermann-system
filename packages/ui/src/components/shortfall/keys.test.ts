import { describe, expect, it } from "vitest";

import { seenKey } from "./keys";

/** A key that stands for these steps, and whether it is there at the width there is. */
const key = (steps: string, seen = true) =>
  [
    { steps, getClientRects: () => (seen ? [{}] : []) } as unknown as HTMLElement,
    steps.split(" "),
  ] as const;
const next = (keys: readonly (readonly [HTMLElement, readonly string[]])[], steps: string) =>
  (seenKey(new Map(keys), steps.split(" ")) as unknown as { steps: string } | undefined)?.steps;

describe("where the focus goes when its key does", () => {
  it("is the key that is there for the step", () => {
    expect(next([key("a"), key("b", false), key("b c d")], "b")).toBe("b c d");
  });

  it("is the one with most of several steps, and with the fewest others", () => {
    expect(next([key("a"), key("b c")], "a b c")).toBe("b c");
    expect(next([key("b c d e"), key("b c")], "b c")).toBe("b c");
  });

  it("is nowhere without such a key", () => {
    expect(next([key("a"), key("b", false)], "b")).toBeUndefined();
  });
});
