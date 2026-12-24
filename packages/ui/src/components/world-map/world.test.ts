import { describe, expect, it } from "vitest";

import { outlines, points } from "./outlines.generated";
import {
  type Box,
  codeOf,
  countryAt,
  countryName,
  countryNear,
  frameOf,
  HEIGHT,
  leads,
  PLACES,
  roomOf,
  standsIn,
  stepsOf,
  tallyOf,
  transformOf,
  underAMark,
  viewOf,
  WIDTH,
  zoomOf,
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

  it("knows a small country by its area, however long it is", () => {
    for (const code of ["SG", "MT", "HK", "LI", "BB", "LU", "LB", "JM", "PR", "GM"]) {
      expect(place(code).small, code).toBe(true);
    }
    for (const code of ["DE", "BE", "CH", "HT", "DK"]) expect(place(code).small, code).toBe(false);
  });
});

describe("the room a small country's mark has", () => {
  /** The room beside the others given, by code and amount. */
  const room = (code: string, amounts: Record<string, number>) =>
    roomOf(code, (each) => amounts[each] ?? 0);

  it("is held back by a neighbour that brings more, and by no other", () => {
    // Liechtenstein's mark lay over all of Switzerland, which brought twenty times as much.
    const beside = room("LI", { LI: 9, CH: 188 });
    expect(beside).toBeLessThan(3);
    expect(room("LI", { LI: 9, CH: 5 })).toBeNull();
    expect(room("LI", { LI: 9, CH: 9 })).toBeNull();
    expect(room("LI", { LI: 9 })).toBeNull();
    // Of several, by the one that leaves the least.
    expect(room("LI", { LI: 9, DE: 1284, CH: 188 })).toBe(beside);
    expect(room("LI", { LI: 9, DE: 1284 })).toBeGreaterThan(beside ?? 0);
  });

  it("covers no more than an eighth of a neighbour it lies against", () => {
    for (const [small, large] of [
      ["LI", "CH"],
      ["LU", "BE"],
      ["GM", "SN"],
    ] as const) {
      const wide = room(small, { [small]: 1, [large]: 2 }) ?? Infinity;
      expect(Math.PI * (wide / 2) ** 2, small).toBeLessThanOrEqual(place(large).side ** 2 / 8);
    }
  });

  it("is free at sea", () => {
    expect(room("MU", { MU: 1, MG: 99, IN: 99 })).toBeNull();
  });
});

describe("a country that leads somewhere", () => {
  it("has an address or a link of its caller's", () => {
    expect(leads({ href: "/de" })).toBe(true);
    expect(leads({ render: () => null })).toBe(true);
    expect(leads({ href: "" })).toBe(false);
    expect(leads({})).toBe(false);
  });
});

describe("a country in a frame", () => {
  const stands = (code: string, frame: Box) => standsIn(place(code), frame);

  it("stands clear of the fade where the frame was made for it", () => {
    for (const codes of ["DE AT CH", "JP", "ES", "MY SG", "NZ FJ", "RU", "MT"]) {
      const amounts = Object.fromEntries(codes.split(" ").map((code) => [code, 1]));
      const frame = framed(amounts);
      if (!frame) throw new Error(`no frame for ${codes}`);
      for (const code of codes.split(" ")) expect(stands(code, frame), code).toBe(true);
    }
  });

  it("does not where the frame cuts it or it lies in the fade", () => {
    const spain = framed({ ES: 900, LU: 5 });
    if (!spain) throw new Error("no frame for Spain");
    // Inside the frame, but where a cut side is see-through.
    expect(place("LU").at[1]).toBeGreaterThan(spain[1]);
    for (const code of ["LU", "DE", "US"]) expect(stands(code, spain), code).toBe(false);
    expect(stands("PT", spain)).toBe(true);
  });

  it("does at the edge of the world, where nothing is cut", () => {
    for (const code of PLACES.keys()) {
      expect(stands(code, [0, 0, WIDTH, HEIGHT]), code).toBe(true);
    }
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
    // Its words are about its own amount and not about the sum.
    expect(rows.get("DE")).toEqual({ row: first, value: 5, several: true });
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

describe("a view that goes by the map's own width", () => {
  /** A `calc()` of the view, worked out for a map that shows its frame (0) or the whole world (1). */
  const worked = (value: number | string, whole: 0 | 1) => {
    const found = /^calc\((-?[\d.]+)(px)?(?: \+ (-?[\d.]+))? \* \(1 - var\(--map-whole\)\)\)$/.exec(
      String(value),
    );
    if (!found) throw new Error(`Not by the width: ${value}`);
    const [, first, , more] = found;
    return more === undefined
      ? Number(first) * (1 - whole)
      : Number(first) + Number(more) * (1 - whole);
  };
  const frame = [500, 100, 750, 210.5] as const;
  const wide = viewOf(frame, true);

  it("is the frame's below it and the world's from it on", () => {
    for (const [whole, view] of [
      [0, viewOf(frame)],
      [1, viewOf(null)],
    ] as const) {
      expect(worked(wide.zoom, whole)).toBe(view.zoom);
      for (const side of ["left", "top", "right", "bottom"] as const)
        expect(worked(wide.cut[side], whole), side).toBe(view.cut[side]);
      const [x, y, scale] = [
        ...wide.transform.matchAll(/calc\((?:[^()]|\([^()]*(?:\([^()]*\))?\))*\)/g),
      ];
      expect([x, y, scale].map((each) => worked(each![0], whole) + 0)).toEqual(
        [...view.transform.matchAll(/-?[\d.]+/g)].map((each) => Number(each[0]) + 0),
      );
    }
  });

  it("is the frame's own where nothing goes by the width", () => {
    expect(viewOf(frame).transform).toBe(transformOf(frame));
    expect(viewOf(frame).zoom).toBe(zoomOf(frame));
  });
});

describe("a country with a text and no amount", () => {
  it("comes after every amount, by its code, on the map and off it", () => {
    const { ranked, worded, elsewhere } = tallyOf([
      { code: "NO", value: null, text: "310 NOK" },
      { code: "CH", value: Number.NaN, text: "12,50 CHF" },
      { code: "DE", value: 8 },
      { code: "AT", value: -3 },
      { code: "EU", value: null, text: "4 CHF" },
      { code: "", value: 2 },
    ]);
    expect(ranked).toEqual(["DE", "AT"]);
    expect(worded).toEqual(["CH", "NO"]);
    expect(elsewhere).toEqual(["", "EU"]);
  });

  it("is none where the amount is known, where the text is empty or where the code came twice", () => {
    const { ranked, worded } = tallyOf([
      { code: "DE", value: 8, text: "8 Euro" },
      { code: "FR", value: 0, text: "0 Euro" },
      { code: "IT", value: null, text: "" },
      { code: "ES", value: null },
      { code: "CH", value: null, text: "12,50 CHF" },
      { code: "ch", value: null, text: "3,00 $" },
    ]);
    expect(ranked).toEqual(["DE"]);
    expect(worded).toEqual([]);
  });

  it("takes no part in the frame", () => {
    const only = tallyOf([{ code: "CH", value: null, text: "12,50 CHF" }]);
    expect(frameOf(only.ranked, () => 0)).toBeNull();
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

describe("the part of the world the map opens on", () => {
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
      expect(right - left, code).toBeGreaterThanOrEqual(140);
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

  it("shows every part of a country that lies near its largest, clear of what fades", () => {
    // What fades at a cut side, as a share of the map's width, where that is most: 16px of 240px.
    const fade = 0.067;
    const parts = ["JP", "ID", "PH", "NZ", "MY", "PG", "SB", "GB", "DK", "IT", "CL", "FR", "RU"];
    for (const code of parts) {
      const frame = framed({ [code]: 1 });
      if (!frame) throw new Error(`no frame for ${code}`);
      const [left, top, right, bottom] = frame;
      const room = (right - left) * fade;
      // A side that ends where the world does fades nothing.
      const clear: Box = [
        left > 0 ? left + room : left,
        top > 0 ? top + room : top,
        right < WIDTH ? right - room : right,
        bottom < HEIGHT ? bottom - room : bottom,
      ];
      expect(holds(clear, place(code).whole), code).toBe(true);
    }
  });

  it("does not let one refund move it", () => {
    expect(framed({ DE: 700, AU: -500 })).toEqual(framed({ DE: 700 }));
  });

  it("fills the map's box with the frame", () => {
    expect(transformOf([500, 100, 750, 210.5])).toBe("translate(-2000px, -400px) scale(4)");
    expect(transformOf([0, 0, WIDTH, HEIGHT])).toMatch(/^translate\(-?0px, -?0px\) scale\(1\)$/);
  });

  it("moves a country straight from its place in the frame to its place in the world", () => {
    const frame = framed({ DE: 700, AT: 100 });
    if (!frame) throw new Error("no frame");
    // As a transition runs: each number of the two transforms by the same share.
    const numbers = (box: Box) => [...transformOf(box).matchAll(/-?[\d.]+/g)].map(Number);
    const [from, to] = [numbers(frame), numbers([0, 0, WIDTH, HEIGHT])];
    const [x, y] = place("DE").at;
    const at = (share: number) => {
      const [moveX = 0, moveY = 0, zoom = 1] = from.map((v, i) => v + ((to[i] ?? 0) - v) * share);
      return [x * zoom + moveX, y * zoom + moveY] as const;
    };
    const [[startX, startY], [endX, endY]] = [at(0), at(1)];
    for (const share of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      const [nowX, nowY] = at(share);
      expect(nowX).toBeCloseTo(startX + (endX - startX) * share, 3);
      expect(nowY).toBeCloseTo(startY + (endY - startY) * share, 3);
      expect(inside(nowX, nowY)).toBe(true);
    }
  });
});

describe("the country drawn at a point", () => {
  it("is the nearest of the marks that cover one another, whichever lies on top", () => {
    const islands = ["GP", "DM", "MQ", "LC", "VC", "GD", "BB"];
    for (const code of islands) {
      expect(countryAt(place(code).at, islands, "GP"), code).toBe(code);
      expect(countryAt(place(code).at, islands.toReversed(), null), code).toBe(code);
    }
  });

  it("is the outline where no mark lies, and none at sea", () => {
    expect(countryAt(place("DE").at, [], "DE")).toBe("DE");
    expect(countryAt([0, 0], [], null)).toBeNull();
  });
});

describe("the country a finger meant", () => {
  const counted = ["DE", "FR", "AT", "CZ", "BE", "NL", "LU", "MT", "SG"];

  it("is the one with an amount that is drawn under it, whatever lies close by", () => {
    // All over Germany a tap read Luxembourg, in the middle of Austria Czechia.
    const [x, y] = place("LU").at;
    for (const scale of [0.3, 1.3, 2.2, 6]) {
      expect(countryNear([x + 2, y], "DE", scale, counted), String(scale)).toBe("DE");
      expect(countryNear(place("AT").at, "AT", scale, counted), String(scale)).toBe("AT");
      expect(countryNear(place("BE").at, "BE", scale, counted), String(scale)).toBe("BE");
    }
  });

  it("is a small one beside it, in the sea or over a country without an amount", () => {
    const [x, y] = place("MT").at;
    expect(countryNear([x + 10, y], null, 1.4, counted)).toBe("MT");
    expect(countryNear([x + 10, y], "IT", 1.4, counted)).toBe("MT");
    expect(countryNear([x + 30, y], null, 1.4, counted)).toBeNull();
    expect(countryNear([x + 30, y], "TN", 1.4, counted)).toBe("TN");
  });

  it("is a small one only where it has an amount", () => {
    expect(countryNear(place("LU").at, "LU", 1.4, ["DE"])).toBe("LU");
    expect(countryNear(place("LI").at, "CH", 1.4, ["DE"])).toBe("CH");
  });

  it("on a map so small that a country is no wider than a finger, is the one nearest to it", () => {
    expect(countryNear(place("BE").at, null, 0.35, counted)).toBe("BE");
  });
});

/** The point of a country's largest part that is farthest from its border, on a grid of its box. */
function heartOf(code: string): readonly [number, number] {
  const { box, d = "" } = place(code);
  const [left, top, right, bottom] = box;
  const edges = d.split("z").flatMap((ring) => {
    let [x, y] = [0, 0];
    const corners = [...ring.matchAll(/(-?\d*\.?\d+) ?(-?\d*\.?\d+)/g)].map(([, dx, dy]) => {
      x += Number(dx);
      y += Number(dy);
      return [x, y] as const;
    });
    return corners.map((corner, at) => [corners.at(at - 1) ?? corner, corner] as const);
  });
  let heart = [left, top] as const;
  let most = 0;
  for (let step = 0; step < 900; step++) {
    const x = left + ((right - left) * ((step % 30) + 0.5)) / 30;
    const y = top + ((bottom - top) * (Math.floor(step / 30) + 0.5)) / 30;
    let holds = false;
    let away = Infinity;
    for (const [[ax, ay], [bx, by]] of edges) {
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) holds = !holds;
      const long = (bx - ax) ** 2 + (by - ay) ** 2;
      const along =
        long && Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long));
      away = Math.min(away, Math.hypot(ax + along * (bx - ax) - x, ay + along * (by - ay) - y));
    }
    if (!holds || away <= most) continue;
    most = away;
    heart = [x, y];
  }
  return heart;
}

/** How wide the map is in a card on a phone of 390px and of 320px. */
const PHONES = [326, 256];

describe("a tap on a country without an amount, while every other one has one", () => {
  const everyOther = (code: string) => [...PLACES.keys()].filter((each) => each !== code);
  const land = [...PLACES.values()].filter(({ d }) => d !== undefined);
  /** The size of a country, in px, on a map `width` px wide: of the whole world, or framed on it. */
  const views = ({ code }: { code: string }) =>
    PHONES.flatMap((width) => {
      const frame = framed({ [code]: 1 });
      if (!frame) return [width / WIDTH];
      return [width / WIDTH, (width / WIDTH) * zoomOf(frame)];
    });

  it("reads that country in its heart, wherever it is wide enough to hit", () => {
    let checked = 0;
    const others: string[] = [];
    for (const { code, box } of land) {
      const heart = heartOf(code);
      for (const scale of views({ code })) {
        const size = Math.max(box[2] - box[0], box[3] - box[1]) * scale;
        if (size < 7) continue;
        checked++;
        const read = countryNear(heart, code, scale, everyOther(code));
        if (read !== code) others.push(`${code}, ${Math.round(size)}px: ${read}`);
      }
    }
    // Italy is long and not wide: on a phone's whole world San Marino is 2px from its heart.
    expect(others).toEqual(["IT, 10px: SM", "IT, 8px: SM"]);
    // Most countries in their frame at both widths, the large ones on the whole world as well.
    expect(checked).toBeGreaterThan(300);
  });

  it("says France at 26px, not Belgium", () => {
    const { at, box } = place("FR");
    const scale = 26 / (box[2] - box[0]);
    expect(countryNear(at, "FR", scale, ["DE", "BE", "LU", "NL", "CH"])).toBe("FR");
    // Beside Belgium as well, which is large enough to be hit itself.
    expect(countryNear([504, 69], "FR", scale, ["DE", "BE", "NL", "CH"])).toBe("FR");
  });

  it("still reads a small one right beside the finger", () => {
    for (const { code, at, small } of PLACES.values()) {
      if (!small) continue;
      for (const width of PHONES) {
        for (const zoom of [1, 3]) {
          const scale = (width / WIDTH) * zoom;
          for (const { code: under } of land) {
            if (under === code) continue;
            // On its place, whatever is drawn there, and 1px beside it.
            expect(countryNear(at, under, scale, [code]), `${code} on ${under}`).toBe(code);
            expect(countryNear([at[0] + 1 / scale, at[1]], under, scale, [code])).toBe(code);
          }
        }
      }
    }
  });

  it("reads one a finger's width away from the sea, as before", () => {
    const [x, y] = place("MT").at;
    expect(countryNear([x + 20, y], null, 1, ["MT"])).toBe("MT");
    expect(countryNear([x + 23, y], null, 1, ["MT"])).toBeNull();
  });
});

describe("a country a mark may cover whole", () => {
  it("is one no larger than the mark", () => {
    expect(underAMark(place("CH"), 0.8)).toBe(true);
    expect(underAMark(place("CH"), 1.2)).toBe(false);
    expect(underAMark(place("IT"), 0.8)).toBe(false);
  });

  it("shares the place with it: whichever has its middle nearer", () => {
    expect(countryAt(place("CH").at, ["LI", "CH"], null)).toBe("CH");
    expect(countryAt(place("LI").at, ["LI", "CH"], null)).toBe("LI");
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
