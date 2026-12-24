import { describe, expect, it } from "vitest";

import { datesShown, keyColumns, leftOver, pinPlaces, ringShown, shownIn, wideOf } from "./room";

const day = "24. Nov.";
const sentence = (before: string, after: string) => ({
  ...{ before, day, after },
  widths: [wideOf(before), wideOf(day), wideOf(after)] as const,
});
const sentences = [
  sentence("+12 % wären ab ", " erkennbar, in 7 Tagen"),
  sentence("+12 % wären ab ", " erkennbar"),
  sentence("ab ", " wären +12 % erkennbar"),
  sentence("+12 % wären erkennbar ab ", ""),
  sentence("", ""),
];

describe("pinPlaces", () => {
  it("shows exactly one sentence at every width, wherever the pin stands", () => {
    for (let x = 0; x <= 1; x += 0.01) {
      const places = pinPlaces(x, sentences);
      for (const tier of [0, 1, 2, 3] as const)
        expect(places.filter(({ shown }) => shown[tier])).toHaveLength(1);
    }
  });

  it("says more where there is room, and turns the sentence at the edges", () => {
    const widest = (x: number) => pinPlaces(x, sentences).find(({ shown }) => shown[3])!;
    expect(widest(0.5).sentence).toBe(sentences[0]);
    expect(widest(0.1).sentence).toBe(sentences[2]);
    expect(widest(0.95).sentence).toBe(sentences[3]);
    // Too close to an end for any of them: the nearest date, and of those the one that says the most.
    expect(widest(0.01).sentence).toBe(sentences[2]);
    expect(widest(1).sentence).toBe(sentences[3]);
  });

  it("gives up the figure rather than the place of the date", () => {
    const long = [
      sentence("+184.250,00 € wären ab ", " erkennbar"),
      sentence("ab ", " wären +184.250,00 € erkennbar"),
      sentence("+184.250,00 € wären erkennbar ab ", ""),
      sentence("+184.250,00 € ab ", " erkennbar"),
      sentence("", ""),
    ];
    const narrow = pinPlaces(0.5, long).find(({ shown }) => shown[1])!;
    expect(narrow.sentence).toBe(long[3]);
  });
});

describe("keyColumns", () => {
  it("puts the marks into two columns from the width on that holds them, or into none", () => {
    const columnsOf = (...texts: string[]) => keyColumns(texts.map(wideOf));
    const german = ["+12 % erwartet", "wie davor", "Zufall bis +8,9 %", "+7 %, bleibt es so"];
    expect(columnsOf(...german)).toBe("@[18rem]/expectation:grid-cols-[auto_auto]");
    const english = ["+12% expected", "as before", "by chance up to +8.9%", "+7% if this holds"];
    expect(columnsOf(...english)).toBe("@[19.75rem]/expectation:grid-cols-[auto_auto]");
    expect(columnsOf("m".repeat(60), "wie davor")).toBe("");
  });
});

describe("datesShown", () => {
  const row = { start: "9. Nov.", end: "6. Dez." };
  const today = (x: number) => ({ x, text: "Heute" });

  it("names the last day in a narrow plot only, where today is not in its way", () => {
    expect(datesShown({ ...row, today: null, cut: null }).end).toEqual([true, true, false, false]);
    expect(datesShown({ ...row, today: today(0.95), cut: null }).end).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it("gives way to today at the start", () => {
    expect(datesShown({ ...row, today: today(0.05), cut: null }).start).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(datesShown({ ...row, today: today(0.5), cut: null }).start).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  it("names the days nobody counted where they are, or leaves them to another place", () => {
    const cut = { x: 0.32, text: "4 Tage nicht gezählt" };
    const { cut: shown } = datesShown({ ...row, today: today(0.8), cut });
    expect(shown).toEqual([false, false, true, true]);
    expect(leftOver(shown)).toEqual({
      under: [true, true, false, false],
      over: [false, false, false, false],
    });
    const beside = datesShown({ ...row, today: today(0.36), cut }).cut;
    expect(leftOver(beside).over).toEqual([false, false, true, true]);
  });
});

describe("ringShown", () => {
  it("leaves the ring out where today's disc would lie on it", () => {
    expect(ringShown(0.5, null)).toEqual([true, true, true, true]);
    expect(ringShown(0.5, 0.5)).toEqual([false, false, false, false]);
    // One day of 28, and one of 60.
    expect(ringShown(0.5, 0.5 + 1 / 28)).toEqual([false, false, true, true]);
    expect(ringShown(0.5, 0.5 + 1 / 60)).toEqual([false, false, false, false]);
  });
});

describe("shownIn", () => {
  it("says for every width whether it is shown", () => {
    expect(shownIn([true, false, true, false]).split(" ")).toEqual([
      "block",
      "@[18rem]/expectation:hidden",
      "@[35rem]/expectation:block",
      "@[48rem]/expectation:hidden",
    ]);
  });
});
