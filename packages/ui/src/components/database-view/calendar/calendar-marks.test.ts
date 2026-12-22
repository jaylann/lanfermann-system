import { describe, expect, it } from "vitest";

import type { DatabaseOption } from "../types";
import { marksOf } from "./calendar-marks";

const OPTIONS: Record<string, DatabaseOption> = {
  p: { id: "geplant", label: "Geplant", color: "blue" },
  e: { id: "erledigt", label: "Erledigt", color: "green" },
  a: { id: "angefragt", label: "Angefragt", color: "gray" },
  "!": { id: "geplatzt", label: "Geplatzt", color: "red" },
};

/** A day written as a letter per entry: which places keep their mark, and what „+n“ counts. */
function day(letters: string) {
  const entries = [...letters].map((letter, place) => ({ letter, place }));
  const { shown, more } = marksOf(entries, ({ letter }) => OPTIONS[letter]);
  return [...shown.map(({ letter, place }) => `${letter}${place + 1}`), `+${more}`].join(" ");
}

describe("marksOf", () => {
  it("shows up to three entries as they stand", () => {
    expect(day("")).toBe("+0");
    expect(day("p")).toBe("p1 +0");
    expect(day("pp!")).toBe("p1 p2 !3 +0");
  });

  it("keeps a red one in sight, however late in the day, and the first beside it", () => {
    expect(day("pea!p")).toBe("p1 !4 +3");
    expect(day("ppppp!")).toBe("p1 !6 +4");
    expect(day("!!ap")).toBe("!1 a3 +2");
  });

  it("shows two that differ where none is red", () => {
    expect(day("ppea")).toBe("p1 e3 +2");
    // An entry without an option is another one, too.
    expect(day("pp?p")).toBe("p1 ?3 +2");
  });

  it("shows the first two of a day of one kind", () => {
    expect(day("pppp")).toBe("p1 p2 +2");
    expect(day("!!!!!")).toBe("!1 !2 +3");
    expect(day("????")).toBe("?1 ?2 +2");
  });

  it("gives a count of two digits the room of a mark", () => {
    expect(day("ppppppppppp")).toBe("p1 p2 +9");
    expect(day("pppppppppp!p")).toBe("!11 +11");
    expect(day("pppppppppppppp")).toBe("p1 +13");
  });
});
