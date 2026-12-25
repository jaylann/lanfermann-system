import { describe, expect, it } from "vitest";

import { roomOf, usualOf, verdictOf } from "./chance";

describe("the room chance gives a share", () => {
  it("lies around the usual and closes as more is counted", () => {
    let before = Infinity;
    for (const whole of [40, 400, 4000, 40_000, 4_000_000]) {
      const { low, high } = roomOf(0.08, whole);
      expect(low).toBeLessThan(0.08);
      expect(high).toBeGreaterThan(0.08);
      expect(high - low).toBeLessThan(before);
      before = high - low;
    }
    // A hundred times as many, a tenth as wide.
    const width = (whole: number) => {
      const { low, high } = roomOf(0.08, whole);
      return high - low;
    };
    expect(width(1000) / width(100_000)).toBeCloseTo(10, 1);
  });

  it("holds about nineteen of twenty counts that are as usual", () => {
    // The binomial itself, added up over the counts whose share lies in the room.
    const inside = (usual: number, whole: number, confidence?: 0.9 | 0.95 | 0.99) => {
      const { low, high } = roomOf(usual, whole, confidence);
      let chance = (1 - usual) ** whole;
      let sum = 0;
      for (let part = 0; part <= whole; part++) {
        if (part / whole >= low && part / whole <= high) sum += chance;
        chance *= ((whole - part) / (part + 1)) * (usual / (1 - usual));
      }
      return sum;
    };
    for (const [usual, whole] of [
      [0.08, 200],
      [0.08, 900],
      [0.3, 60],
      [0.02, 600],
    ] as const) {
      expect(inside(usual, whole)).toBeGreaterThan(0.92);
      expect(inside(usual, whole)).toBeLessThan(0.98);
      expect(inside(usual, whole, 0.99)).toBeGreaterThan(0.975);
      expect(inside(usual, whole, 0.9)).toBeLessThan(0.94);
    }
  });

  it("is lopsided near none and near all, and never leaves 0 to 1", () => {
    const { low, high } = roomOf(0.01, 500);
    expect(high - 0.01).toBeGreaterThan(0.01 - low);
    for (const usual of [0, 0.001, 0.5, 0.999, 1]) {
      for (const whole of [1, 3, 50, 1e7]) {
        const room = roomOf(usual, whole);
        expect(room.low).toBeGreaterThanOrEqual(0);
        expect(room.high).toBeLessThanOrEqual(1);
        expect(room.low).toBeLessThanOrEqual(usual + 1e-12);
        expect(room.high).toBeGreaterThanOrEqual(usual - 1e-12);
      }
    }
  });

  it("is everything where nothing was counted", () => {
    expect(roomOf(0.08, 0)).toEqual({ low: 0, high: 1 });
  });
});

describe("a usual that was counted itself", () => {
  /** How many standard deviations two shares lie apart, by the textbook: with the share of both. */
  const apart = (part: number, whole: number, usualPart: number, usualOn: number) => {
    const both = (part + usualPart) / (whole + usualOn);
    return (
      (part / whole - usualPart / usualOn) /
      Math.sqrt(both * (1 - both) * (1 / whole + 1 / usualOn))
    );
  };

  it("widens the room by what it was counted on", () => {
    // By hand: 20 % is 0.46365 on the angle scale, 1.96 / 2 · √(1/400 + 1/400) is 0.06930, and the
    // squared sines of 0.39435 and 0.53294 are the two ends.
    const { low, high } = roomOf(0.2, 400, 0.95, { on: 400 });
    expect(low).toBeCloseTo(0.1476, 4);
    expect(high).toBeCloseTo(0.2581, 4);
    // As wide as that of one share on half as many, and no wider than before on a sea of them.
    expect(roomOf(0.2, 400, 0.95, { on: 400 }).low).toBeCloseTo(roomOf(0.2, 200).low, 12);
    expect(roomOf(0.2, 400, 0.95, { on: 1e12 }).low).toBeCloseTo(roomOf(0.2, 400).low, 6);
    expect(roomOf(0.2, 400, 0.95, { on: Infinity })).toEqual(roomOf(0.2, 400));
  });

  it("is a difference where a comparison of the two finds one, and nowhere else", () => {
    for (const [usualPart, usualOn] of [
      [80, 400],
      [800, 4000],
      [40, 150],
      [55, 90],
    ] as const) {
      for (let part = 20; part < 380; part++) {
        const z = apart(part, 400, usualPart, usualOn);
        // Two ways to reckon a border differ by a hair on it.
        if (Math.abs(Math.abs(z) - 1.96) < 0.06) continue;
        const verdict = z > 1.96 ? "above" : z < -1.96 ? "below" : "within";
        expect(verdictOf({ part, whole: 400 }, usualPart / usualOn, 0.95, { on: usualOn })).toBe(
          verdict,
        );
      }
    }
  });

  it("counts whole cases of a usual that is only known on about so many", () => {
    // 5 % of about 30 are 1.5 cases, and nobody has half a one: it says what two of 30 say, and the
    // other way round what 1.4 say is what one says.
    const own = { part: 7, whole: 30 };
    const about = (cases: number, one = own) =>
      verdictOf(one, cases / 30, 0.95, { on: 30, about: true });
    const counted = (cases: number, one = own) => verdictOf(one, cases / 30, 0.95, { on: 30 });
    for (let part = 0; part <= 30; part++) {
      const one = { part, whole: 30 };
      for (const cases of [0, 1, 2, 5, 12, 28, 30])
        expect(about(cases, one)).toBe(counted(cases, one));
    }
    // Never does a little more of the usual make a higher share clearer.
    const clear = [0.6, 0.9, 1, 1.4, 1.6, 2, 2.4].map((cases) => about(cases) === "above");
    expect(clear).toEqual([...clear].sort().reverse());
    // None of the few that were as good as seen is no sign that there are none.
    expect(about(0.3, { part: 0, whole: 40 })).toBe("few");
  });

  it("makes chance of what an exact usual called clear, where both are few", () => {
    const one = { part: 58, whole: 400 };
    // 2.92 deviations from an exact 20 %, 2.06 from one that was counted on 400 as well.
    expect(verdictOf(one, 0.2, 0.99)).toBe("below");
    expect(apart(58, 400, 80, 400)).toBeCloseTo(-2.06, 2);
    expect(verdictOf(one, 0.2, 0.95, { on: 400 })).toBe("below");
    expect(verdictOf(one, 0.2, 0.99, { on: 400 })).toBe("within");
    expect(verdictOf({ part: 60, whole: 400 }, 0.2)).toBe("below");
    expect(verdictOf({ part: 60, whole: 400 }, 0.2, 0.95, { on: 400 })).toBe("within");
  });

  it("says the same of the two whichever is held against the other", () => {
    const other = { above: "below", below: "above", within: "within", few: "few", unknown: "" };
    for (const whole of [5, 30, 170, 900, 20_000]) {
      for (const on of [4, 25, 210, 1100, 60_000]) {
        for (const share of [0, 0.003, 0.04, 0.3, 0.8, 0.99, 1]) {
          for (const usual of [0, 0.004, 0.05, 0.35, 0.77, 1]) {
            const [part, theirs] = [Math.round(share * whole), Math.round(usual * on)];
            const one = verdictOf({ part, whole }, theirs / on, 0.95, { on });
            const back = verdictOf({ part: theirs, whole: on }, part / whole, 0.95, { on: whole });
            expect([part, whole, theirs, on, back]).toEqual([part, whole, theirs, on, other[one]]);
          }
        }
      }
    }
  });

  it("lets about one in twenty stand out that are alike", () => {
    const chances = (whole: number, share: number) => {
      const all = [(1 - share) ** whole];
      for (let part = 0; part < whole; part++)
        all.push(all[part]! * ((whole - part) / (part + 1)) * (share / (1 - share)));
      return all;
    };
    for (const [whole, on, share] of [
      [200, 200, 0.2],
      [120, 400, 0.1],
      [300, 90, 0.35],
    ] as const) {
      let clear = 0;
      const [own, theirs] = [chances(whole, share), chances(on, share)];
      own.forEach((one, part) =>
        theirs.forEach((two, usual) => {
          const verdict = verdictOf({ part, whole }, usual / on, 0.95, { on });
          if (verdict === "above" || verdict === "below") clear += one * two;
        }),
      );
      expect(clear).toBeGreaterThan(0.035);
      expect(clear).toBeLessThan(0.065);
    }
  });

  it("never says less of a share that lies further away", () => {
    // Beside 83 of 200, one of ten is clear, and none at all is too: ten drawn from 210 are all among
    // the other 127 once in 170 times.
    expect(verdictOf({ part: 1, whole: 10 }, 83 / 200, 0.95, { on: 200 })).toBe("below");
    expect(verdictOf({ part: 0, whole: 10 }, 83 / 200, 0.95, { on: 200 })).toBe("below");
    // The other way round, and beside 9 of 20 at the upper end: ten of ten once in 325 times.
    expect(verdictOf({ part: 83, whole: 200 }, 0, 0.95, { on: 10 })).toBe("above");
    expect(verdictOf({ part: 10, whole: 10 }, 9 / 20, 0.95, { on: 20 })).toBe("above");
    for (const share of [true, false])
      for (const whole of [6, 10, 17, 40, 90])
        for (const on of [12, 20, 47, 200])
          for (let usual = 0; usual <= on; usual += 3) {
            const told = Array.from({ length: whole + 1 }, (_, part) =>
              verdictOf({ part, whole }, usual / on, 0.95, { on, share }),
            );
            const [below, above] = [told.lastIndexOf("below"), told.indexOf("above")];
            expect(told.slice(0, below + 1).every((one) => one === "below")).toBe(true);
            expect(above < 0 || told.slice(above).every((one) => one === "above")).toBe(true);
          }
  });

  it("goes on saying it where the counting out would begin again", () => {
    // Beside 20 % of nine, 355 of 700 are clear by the room alone, since half of both together are
    // enough of either kind. Beyond half there are fewer of the other kind again.
    for (const against of [
      { usual: 0.2, on: 9, about: true },
      { usual: 2 / 9, on: 9 },
      { usual: 0.3, on: 10 },
      { usual: 0.67, on: 11, about: true },
      { usual: 0.7, on: 25, about: true },
      { usual: 0.246, on: 30, about: true },
    ])
      for (const whole of [40, 200, 450, 700])
        for (const confidence of [0.9, 0.95, 0.99] as const) {
          const told = Array.from({ length: whole + 1 }, (_, part) =>
            verdictOf({ part, whole }, against.usual, confidence, against),
          );
          const [below, above] = [told.lastIndexOf("below"), told.indexOf("above")];
          expect(told.slice(0, below + 1).filter((one) => one !== "below")).toEqual([]);
          expect(above < 0 ? [] : told.slice(above).filter((one) => one !== "above")).toEqual([]);
        }
    const nine = { on: 9, about: true };
    expect(verdictOf({ part: 355, whole: 700 }, 0.2, 0.95, nine)).toBe("above");
    expect(verdictOf({ part: 394, whole: 700 }, 0.2, 0.95, nine)).toBe("above");
  });

  it("counts whole cases, also of a share that does not multiply back to them", () => {
    // 4 / 49 * 49 is a hair less than 4, which would be too few of them to say anything. That all four
    // fall to the smaller one is 49 * 48 * 47 * 46 of 294 * 293 * 292 * 291: 0.0007.
    expect(verdictOf({ part: 0, whole: 245 }, 4 / 49, 0.95, { on: 49 })).toBe("below");
  });

  it("says nothing where the usual was counted on too few, unless no chance brings it about", () => {
    expect(verdictOf({ part: 240, whole: 3000 }, 2 / 14, 0.95, { on: 14 })).toBe("few");
    // Half of forty, and hardly any of three thousand since.
    expect(verdictOf({ part: 6, whole: 3000 }, 0.5, 0.95, { on: 40 })).toBe("below");
    expect(verdictOf({ part: 2994, whole: 3000 }, 0.5, 0.95, { on: 40 })).toBe("above");
    expect(verdictOf({ part: 0, whole: 300 }, 0, 0.95, { on: 40 })).toBe("within");
  });
});

describe("counts that are no share", () => {
  const counts = { share: false };

  it("have a wider room than a share, on the scale of the root, and no upper end", () => {
    // By hand: the root of 0.8 is 0.89443, 1.96 / 2 / √500 is 0.04383: 0.85060² and 0.93825².
    const { low, high } = roomOf(0.8, 500, 0.95, counts);
    expect(low).toBeCloseTo(0.7235, 4);
    expect(high).toBeCloseTo(0.8803, 4);
    // Down to 10 points at 0.99, where a share has not half of it.
    expect(0.8 - roomOf(0.8, 500, 0.99, counts).low).toBeCloseTo(0.0997, 3);
    expect(0.8 - roomOf(0.8, 500, 0.99).low).toBeCloseTo(0.048, 3);
    // Few of many are the same either way: hardly any of them could have been two.
    expect(roomOf(0.004, 90_000, 0.95, counts).high).toBeCloseTo(roomOf(0.004, 90_000).high, 5);
    const over = roomOf(1.4, 300, 0.95, counts);
    expect(over.low).toBeLessThan(1.4);
    expect(over.high).toBeGreaterThan(1.4);
    expect(roomOf(0, 300, 0.95, counts).low).toBe(0);
  });

  it("have a verdict however high the rate is", () => {
    const usual = 1.2;
    expect(verdictOf({ part: 360, whole: 300 }, usual, 0.95, counts)).toBe("within");
    expect(verdictOf({ part: 390, whole: 300 }, usual, 0.95, counts)).toBe("within");
    expect(verdictOf({ part: 402, whole: 300 }, usual, 0.95, counts)).toBe("above");
    expect(verdictOf({ part: 320, whole: 300 }, usual, 0.95, counts)).toBe("below");
    // Counted itself, on as many, the usual gives them more room.
    expect(verdictOf({ part: 402, whole: 300 }, usual, 0.95, { ...counts, on: 300 })).toBe(
      "within",
    );
  });

  it("are few where few are expected, whether above 100 % or near it", () => {
    expect(verdictOf({ part: 5, whole: 3 }, 1.2, 0.95, counts)).toBe("few");
    expect(verdictOf({ part: 0, whole: 3 }, 1.2, 0.95, counts)).toBe("few");
    expect(verdictOf({ part: 14, whole: 3 }, 1.2, 0.95, counts)).toBe("above");
    // Nearly all of a share are few that did not; of counts nothing is missing.
    expect(verdictOf({ part: 60, whole: 60 }, 0.98)).toBe("few");
    expect(verdictOf({ part: 60, whole: 60 }, 0.98, 0.95, counts)).toBe("within");
  });

  it("stand out about once in twenty where nothing changed", () => {
    for (const [usual, whole] of [
      [1.2, 60],
      [0.8, 250],
      [3.4, 12],
    ] as const) {
      const expected = usual * whole;
      let [one, clear] = [Math.exp(-expected), 0];
      for (let part = 0; part < 4 * expected; part++) {
        if (verdictOf({ part, whole }, usual, 0.95, counts) !== "within") clear += one;
        one *= expected / (part + 1);
      }
      expect(clear).toBeGreaterThan(0.035);
      expect(clear).toBeLessThan(0.065);
    }
  });

  it("differ where a comparison of two such rates finds it, whichever is held against the other", () => {
    const other = { above: "below", below: "above", within: "within", few: "few", unknown: "" };
    for (const [theirs, on] of [
      [260, 210],
      [48, 60],
      [900, 1400],
    ] as const) {
      for (let part = 60; part < 420; part += 3) {
        const [whole, against] = [220, { on, share: false }];
        const both = (part + theirs) / (whole + on);
        const z = (part / whole - theirs / on) / Math.sqrt(both * (1 / whole + 1 / on));
        const verdict = verdictOf({ part, whole }, theirs / on, 0.95, against);
        const back = verdictOf({ part: theirs, whole: on }, part / whole, 0.95, {
          on: whole,
          share: false,
        });
        expect(back).toBe(other[verdict]);
        // The most the two ways to reckon a border differ on so few.
        if (Math.abs(Math.abs(z) - 1.96) < 0.08) continue;
        expect(verdict).toBe(z > 1.96 ? "above" : z < -1.96 ? "below" : "within");
      }
    }
  });
});

describe("the usual of a course", () => {
  it("is the share all make together, not the middle of their shares", () => {
    expect(
      usualOf([
        { part: 1, whole: 10 },
        { part: 50, whole: 990 },
      ]),
    ).toBeCloseTo(0.051);
  });

  it("leaves out what nobody knows, and is not known without any", () => {
    expect(
      usualOf([
        { part: null, whole: null },
        { part: 3, whole: 30 },
      ]),
    ).toBeCloseTo(0.1);
    expect(usualOf([{ part: null, whole: null }])).toBeNull();
    expect(usualOf([{ part: 0, whole: 0 }])).toBeNull();
    expect(usualOf([])).toBeNull();
  });
});

describe("a verdict", () => {
  it("needs more of a difference the fewer were counted", () => {
    expect(verdictOf({ part: 11, whole: 100 }, 0.08)).toBe("within");
    expect(verdictOf({ part: 1100, whole: 10_000 }, 0.08)).toBe("above");
    expect(verdictOf({ part: 500, whole: 10_000 }, 0.08)).toBe("below");
  });

  it("needs more of it the surer it has to be", () => {
    const one = { part: 106, whole: 1000 };
    expect(verdictOf(one, 0.08, 0.95)).toBe("above");
    expect(verdictOf(one, 0.08, 0.99)).toBe("above");
    expect(verdictOf({ part: 99, whole: 1000 }, 0.08, 0.95)).toBe("above");
    expect(verdictOf({ part: 99, whole: 1000 }, 0.08, 0.99)).toBe("within");
  });

  it("tells nought, too few and not known apart", () => {
    expect(verdictOf({ part: 0, whole: 164 }, 0.08)).toBe("below");
    expect(verdictOf({ part: 0, whole: 9 }, 0.08)).toBe("few");
    expect(verdictOf({ part: 0, whole: 0 }, 0.08)).toBe("few");
    expect(verdictOf({ part: null, whole: null }, 0.08)).toBe("unknown");
    expect(verdictOf({ part: null, whole: 900 }, 0.08)).toBe("unknown");
  });

  it("says a jump of a rare kind that chance cannot bring about, however few were expected", () => {
    expect(verdictOf({ part: 50, whole: 1000 }, 0.001)).toBe("above");
    expect(verdictOf({ part: 950, whole: 1000 }, 0.999)).toBe("below");
    expect(verdictOf({ part: 9000, whole: 200_000 }, 0.00001)).toBe("above");
    // One where a tenth was expected is a single case, and a few more than usual are chance.
    expect(verdictOf({ part: 1, whole: 100 }, 0.001)).toBe("few");
    expect(verdictOf({ part: 7, whole: 1000 }, 0.003)).toBe("few");
    expect(verdictOf({ part: 9, whole: 1000 }, 0.003)).toBe("above");
    expect(verdictOf({ part: 9, whole: 1000 }, 0.003, 0.99)).toBe("few");
  });

  it("is few at either end: too few that did, too few that did not", () => {
    expect(verdictOf({ part: 2, whole: 1000 }, 0.002)).toBe("few");
    expect(verdictOf({ part: 998, whole: 1000 }, 0.998)).toBe("few");
  });

  it("finds nothing unusual where none did, or all", () => {
    expect(verdictOf({ part: 0, whole: 5000 }, 0)).toBe("within");
    expect(verdictOf({ part: 5000, whole: 5000 }, 1)).toBe("within");
  });
});
