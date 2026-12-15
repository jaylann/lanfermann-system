import { describe, expect, it } from "vitest";

import { arrange, type Leaver, leaversAfter } from "./presence";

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
