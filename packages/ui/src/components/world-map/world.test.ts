import { describe, expect, it } from "vitest";

import { outlines, points } from "./outlines.generated";
import {
  type Box,
  codeOf,
  countryName,
  countryUnder,
  frameOf,
  HEIGHT,
  PLACES,
  stepsOf,
  tallyOf,
  transformOf,
  WIDTH,
} from "./world";

const inside = (x: number, y: number) => x >= 0 && x <= WIDTH && y >= 0 && y <= HEIGHT;
const place = (code: string) => {
  const found = PLACES.get(code);
  if (!found) throw new Error(`no place for ${code}`);
  return found;
};

/** The frame for countries given as amounts by code. */
const framed = (amounts: Record<string, number>) => {
  const { ranked, rows } = tallyOf(
    Object.entries(amounts).map(([code, value]) => ({ code, value })),
  );
  return frameOf(ranked, (code) => rows.get(code)?.value ?? 0);
};
const holds = ([left, top, right, bottom]: Box, [l, t, r, b]: Box) =>
  left <= l && top <= t && right >= r && bottom >= b;

describe("the world's places", () => {
  it("has every country ISO 3166 lists, and Kosovo, once each", () => {
    // Every pair of letters `Intl` has a name for, less those that are no country of today:
    // reserved ones (Ascension, Diego Garcia, …), withdrawn ones (the Soviet Union, Zaire, …),
    // groups (the EU, the UN) and what stands for none.
    const others = new Set(
      (
        "AC CP CQ DG EA IC TA AN BU CS DD DY FX HV NH RH SU TP UK VD YD YU ZR EU EZ UN QO XA " +
        "XB ZZ"
      ).split(" "),
    );
    const names = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
    const letters = Array.from({ length: 26 }, (_, at) => String.fromCharCode(65 + at));
    const countries = letters
      .flatMap((first) => letters.map((second) => first + second))
      .filter((code) => names.of(code) !== undefined && !others.has(code));
    expect([...PLACES.keys()].sort()).toEqual(countries);
    expect(outlines.length + points.length).toBe(PLACES.size);
  });

  it("draws every outline and every point inside the map", () => {
    for (const { code, d, box, at } of PLACES.values()) {
      expect(inside(box[0], box[1]) && inside(box[2], box[3]) && inside(...at), code).toBe(true);
      if (d !== undefined) expect(d, code).toMatch(/^(M[-\d. ]+l[-\d. ]+z)+$/);
    }
  });

  it("marks a country too small to see, with an outline or without", () => {
    for (const code of ["SG", "MT", "HK", "LI", "BB", "LU", "LB"]) {
      expect(place(code).marked, code).toBe(true);
    }
    for (const code of ["DE", "BE", "CH", "SI"]) expect(place(code).marked, code).toBe(false);
  });
});

describe("the amounts", () => {
  it("ranks the countries that have one, equal ones by code", () => {
    const { ranked } = tallyOf([
      { code: "FR", value: 3 },
      { code: "AT", value: 1 },
      { code: "DE", value: 8 },
      { code: "BE", value: 3 },
      { code: "IT", value: 0 },
      { code: "ES", value: null },
      { code: "PT", value: Number.NaN },
    ]);
    expect(ranked).toEqual(["DE", "BE", "FR", "AT"]);
  });

  it("keeps an amount below zero, after all others", () => {
    const { ranked, rows } = tallyOf([
      { code: "CH", value: -12 },
      { code: "DE", value: 4 },
    ]);
    expect(ranked).toEqual(["DE", "CH"]);
    expect(rows.get("CH")?.value).toBe(-12);
  });

  it("reads a code in any case, and one given twice as one country", () => {
    expect(codeOf(" de")).toBe("DE");
    const first = { code: "de", value: 2, name: "zuerst" };
    const { ranked, rows } = tallyOf([first, { code: "DE", value: 3, name: "danach" }]);
    expect(ranked).toEqual(["DE"]);
    expect(rows.get("DE")).toEqual({ row: first, value: 5 });
  });

  it("sets apart what the map has no place for, and what is named like an object's own", () => {
    const { ranked, elsewhere } = tallyOf([
      { code: "DE", value: 1 },
      { code: "", value: 4 },
      { code: "T1", value: 2 },
      { code: "constructor", value: 9 },
      { code: "__proto__", value: 8 },
      { code: "QQ", value: 0 },
    ]);
    expect(ranked).toEqual(["DE"]);
    expect(elsewhere).toEqual(["CONSTRUCTOR", "__PROTO__", "", "T1"]);
  });
});

describe("the step of an amount", () => {
  it("is the strongest for the most, however few there are", () => {
    expect(stepsOf([1])).toEqual([4]);
    expect(stepsOf([1_000_000, 1])).toEqual([4, 1]);
    expect(stepsOf([1200, 40, 1])).toEqual([4, 2, 1]);
    expect(stepsOf([3, 3])).toEqual([4, 4]);
  });

  it("is its quarter among many, and none for a refund", () => {
    expect(stepsOf([412, 96, 58, 20, 12, 9, 4])).toEqual([4, 3, 3, 2, 2, 1, 1]);
    expect(stepsOf([1_000_000, 1, 1, 1, 1, 1])).toEqual([4, 1, 1, 1, 1, 1]);
    expect(stepsOf([5, -2])).toEqual([4, 0]);
    expect(stepsOf([-2])).toEqual([0]);
    expect(stepsOf([])).toEqual([]);
  });
});

describe("the part of the world a narrow map frames", () => {
  it("is where most of the amount comes from, in the map's proportions", () => {
    const frame = framed({ DE: 700, AT: 100, US: 50, JP: 20 });
    if (!frame) throw new Error("no frame");
    expect(holds(frame, place("DE").box)).toBe(true);
    expect(holds(frame, place("US").box)).toBe(false);
    const [left, top, right, bottom] = frame;
    expect((right - left) / (bottom - top)).toBeCloseTo(WIDTH / HEIGHT, 5);
  });

  it("keeps the neighbours of one country, however small, and stays inside the world", () => {
    for (const code of ["DE", "SG", "MT", "NZ", "FJ", "IS", "AQ", "TK"]) {
      const frame = framed({ [code]: 1 });
      if (!frame) throw new Error(`no frame for ${code}`);
      const [left, top, right, bottom] = frame;
      expect(right - left, code).toBeGreaterThanOrEqual(240);
      expect(inside(left, top) && inside(right, bottom), code).toBe(true);
      expect(holds(frame, place(code).box), code).toBe(true);
    }
  });

  it("is the whole world where that is most of it, or nothing has an amount", () => {
    expect(framed({ US: 40, AU: 40, DE: 20 })).toBeNull();
    expect(framed({ US: 1, RU: 1 })).toBeNull();
    expect(framed({})).toBeNull();
    expect(framed({ QQ: 9 })).toBeNull();
    expect(framed({ DE: -3 })).toBeNull();
  });

  it("does not let one refund move it", () => {
    expect(framed({ DE: 700, AU: -500 })).toEqual(framed({ DE: 700 }));
  });

  it("fills the map's box with the frame", () => {
    expect(transformOf([500, 100, 750, 210.5])).toBe("scale(4) translate(-500px, -100px)");
    expect(transformOf([0, 0, WIDTH, HEIGHT])).toMatch(/^scale\(1\) translate\(-?0px, -?0px\)$/);
  });
});

describe("the country a finger meant", () => {
  const counted = ["DE", "FR", "BE", "LU", "MT", "SG"];

  it("is a small one beside it, in the sea or over a country without an amount", () => {
    const [x, y] = place("MT").at;
    expect(countryUnder([x + 10, y], null, 1.4, counted)).toBe("MT");
    expect(countryUnder([x + 10, y], "IT", 1.4, counted)).toBe("MT");
    expect(countryUnder([x + 30, y], null, 1.4, counted)).toBeNull();
  });

  it("is the large one it stands on, unless it is all but on a small one", () => {
    const [x, y] = place("LU").at;
    expect(countryUnder([x + 2, y], "DE", 1.4, counted)).toBe("LU");
    expect(countryUnder([x + 12, y], "DE", 1.4, counted)).toBe("DE");
  });

  it("is the one it hit, not a neighbour of its size whose middle is close by", () => {
    // Austria and Czechia as a phone frames them: each about 20px wide, their middles 7px apart.
    const [x, y] = place("AT").at;
    for (const scale of [1.1, 1.3, 1.4, 2]) {
      expect(countryUnder([x, y], "AT", scale, ["DE", "AT", "CZ"]), String(scale)).toBe("AT");
      expect(countryUnder([x, y - 3], "AT", scale, ["DE", "AT", "CZ"]), String(scale)).toBe("AT");
      expect(countryUnder(place("CZ").at, "CZ", scale, ["DE", "AT", "CZ"])).toBe("CZ");
    }
  });

  it("is the nearest of several small ones", () => {
    const islands = ["GP", "DM", "MQ", "LC", "VC", "GD", "BB"];
    for (const code of islands) {
      expect(countryUnder(place(code).at, null, 1.4, islands), code).toBe(code);
    }
  });

  it("is a small one only where it has an amount", () => {
    expect(countryUnder(place("LU").at, "LU", 1.4, ["DE"])).toBe("LU");
    expect(countryUnder(place("LI").at, "CH", 1.4, ["DE"])).toBe("CH");
  });

  it("on a map so small that a country is no wider than a finger, is the one nearest to it", () => {
    expect(countryUnder(place("BE").at, null, 0.35, counted)).toBe("BE");
  });
});

describe("a country's name", () => {
  it("is the everyday one, in the reader's language", () => {
    expect(countryName("US", "de-DE")).toBe("USA");
    expect(countryName("HK", "de-DE")).toBe("Hongkong");
    expect(countryName("DE", "en-US")).toBe("Germany");
  });

  it("is never an error: a code without a country stands as it is, none is not known", () => {
    expect(countryName("QQ", "de-DE")).toBe("QQ");
    for (const code of ["", "T1", "CONSTRUCTOR", "D"]) {
      expect(countryName(code, "de-DE"), code).toBe("Unbekannte Region");
    }
  });
});
