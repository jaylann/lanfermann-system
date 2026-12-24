import { describe, expect, it } from "vitest";

import { countOf, judge, likelyShare, outcomeOf, type TrackRecordKind } from "./judge";
import { drives, unsettled } from "./story-data";

const more = { chance: [-10, 10], better: "more" } as const;
const tried = { name: "Versuch", value: 12 };
const kind = (name: string, values: readonly (number | null)[]): TrackRecordKind => ({
  name,
  tries: values.map((value, index) => ({ name: `Versuch ${index}`, value })),
});
const order = (data: readonly TrackRecordKind[], minTries = 3) =>
  judge(data, { ...more, minTries }).map(({ kind: { name } }) => name);

describe("what came of a try", () => {
  it("is chance up to both ends of the range, and beyond it worked or did the contrary", () => {
    expect([-11, -10, 0, 10, 11].map((value) => outcomeOf({ ...tried, value }, more))).toEqual([
      "worse",
      "chance",
      "chance",
      "chance",
      "worked",
    ]);
  });

  it("changes sides where less is the good news", () => {
    const less = { ...more, better: "less" } as const;
    expect(outcomeOf({ ...tried, value: -11 }, less)).toBe("worked");
    expect(outcomeOf({ ...tried, value: 11 }, less)).toBe("worse");
  });

  it("is judged by the try's own range where it has one, and not at all where that is null", () => {
    expect(outcomeOf({ ...tried, value: 8, chance: [-5, 5] }, more)).toBe("worked");
    expect(outcomeOf({ ...tried, value: 40, chance: [-50, 50] }, more)).toBe("chance");
    expect(outcomeOf({ ...tried, value: 40, chance: null }, more)).toBe("few");
    expect(outcomeOf({ ...tried, value: 40, chance: [NaN, 5] }, more)).toBe("few");
  });

  it("is open while it is counted, whatever is known by then, and unknown without a value", () => {
    expect(outcomeOf({ ...tried, value: 40, incomplete: true }, more)).toBe("open");
    expect(outcomeOf({ ...tried, value: null, incomplete: true }, more)).toBe("open");
    expect(outcomeOf({ ...tried, value: null }, more)).toBe("unknown");
    expect(outcomeOf({ ...tried, value: NaN }, more)).toBe("unknown");
  });
});

describe("the order of the kinds", () => {
  it("is how sure one can be: many good tries stand before a few perfect ones", () => {
    const [many, few] = [likelyShare(11, 13), likelyShare(3, 3)];
    expect(many[0]).toBeGreaterThan(few[0]);
    const eleven = kind("elf von dreizehn", [...Array<number>(11).fill(20), 0, 0]);
    expect(order([kind("drei von drei", [20, 20, 20]), eleven])).toEqual([
      "elf von dreizehn",
      "drei von drei",
    ]);
  });

  it("puts the one last that failed most often", () => {
    const failed = (name: string, times: number) => kind(name, Array<number>(times).fill(0));
    expect(
      order([failed("achtmal", 8), failed("dreimal", 3), kind("einmal gut", [20, 0, 0])]),
    ).toEqual(["einmal gut", "dreimal", "achtmal"]);
    // However many it were: a rounding error must not decide.
    for (let times = 4; times < 60; times++)
      expect(order([failed("oft", times), failed("dreimal", 3)])).toEqual(["dreimal", "oft"]);
  });

  it("keeps the order given among equals", () => {
    const same = ["b", "a", "c"].map((name) => kind(name, [20, 0, 20]));
    expect(order(same)).toEqual(["b", "a", "c"]);
  });

  it("sets apart what was tried too rarely, and what has no place at all last", () => {
    const data = [
      kind("nie", []),
      kind("unbekannt", [null, null]),
      kind("einmal", [90]),
      kind("dreimal", [0, 0, 0]),
    ];
    expect(order(data)).toEqual(["dreimal", "einmal", "nie", "unbekannt"]);
    expect(order(data, 1)).toEqual(["einmal", "dreimal", "nie", "unbekannt"]);
    expect(judge(data, { ...more, minTries: 1 }).map(({ sure }) => sure)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it("keeps what is no kind of its own under all others, whatever its tries say", () => {
    const rest = { ...kind("Alles andere", [90, 80, 70, 60]), last: true };
    const others = [kind("dreimal", [0, 0, 0]), kind("einmal", [90]), kind("nie", [])];
    expect(order([rest, ...others])).toEqual(["dreimal", "einmal", "nie", "Alles andere"]);
    expect(judge([rest, ...others], { ...more, minTries: 3 }).at(-1)?.sure).toBe(true);
    expect(order([{ ...rest, last: false }, ...others])[0]).toBe("Alles andere");
  });

  it("never calls a kind sure of which nothing could be judged", () => {
    const [open] = judge([kind("unbekannt", [null])], { ...more, minTries: 0 });
    expect(open?.sure).toBe(false);
  });
});

describe("the counts of a kind", () => {
  it("leave out what can't be judged, and every try is in one of them", () => {
    for (const judged of judge([...drives, ...unsettled], { ...more, minTries: 3 })) {
      const left = ["open", "few", "unknown"] as const;
      const out = left.reduce((sum, outcome) => sum + countOf(judged, outcome), 0);
      expect(judged.judged + out).toBe(judged.kind.tries.length);
      expect(judged.worked).toBeLessThanOrEqual(judged.judged);
    }
  });

  it("gives every try a key of its own, the caller's where there is one", () => {
    const [judged] = judge([{ name: "Brief", tries: [{ ...tried, key: "mai" }, tried, tried] }], {
      ...more,
      minTries: 3,
    });
    expect(judged?.tries.map(({ key }) => key)).toEqual(["mai", "Brief/1", "Brief/2"]);
  });
});
