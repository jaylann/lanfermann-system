import { describe, expect, it } from "vitest";

import {
  type ChartDetail,
  foldDetails,
  MOST_DETAILS,
  sayDetails,
  sayParts,
  widestOf,
  writeDetails,
} from "./details";

const euro = { value: (number: number) => `${number} €` };
const others = (count: number) => `${count} weitere`;
const plain = (count: number): ChartDetail[] =>
  Array.from({ length: count }, (_, index) => ({ label: `Postfach ${index + 1}`, value: index }));

describe("writeDetails", () => {
  it("writes a number as the chart does and leaves text as it is", () => {
    const lines = writeDetails(
      [
        { label: "Anzahlungen", value: 0 },
        { label: "Aufträge", value: "12" },
        { label: "Kasse geschlossen" },
      ],
      euro,
    );
    expect(lines.map((line) => line.value)).toEqual(["0 €", "12", undefined]);
  });

  it("hides numbers and text while the chart is masked, and keeps a line without a value", () => {
    const unit = { before: "", after: " €" };
    const lines = writeDetails(
      [{ label: "Anzahlungen", value: 840 }, { label: "Aufträge", value: "12" }, { label: "Zu" }],
      { ...euro, masked: { words: "Ausgeblendet", unit } },
    );
    expect(JSON.stringify(lines)).not.toMatch(/840|12/);
    expect(lines[0]).toMatchObject({ value: "Ausgeblendet", masked: unit });
    expect(lines[1]).toMatchObject({ value: "Ausgeblendet", masked: { before: "", after: "" } });
    expect(lines[2]).toMatchObject({ label: "Zu" });
    expect(lines[2]!.value).toBeUndefined();
  });
});

describe("foldDetails", () => {
  it("lists as many as fit", () => {
    const lines = writeDetails(plain(MOST_DETAILS), euro);
    expect(foldDetails(lines, others)).toEqual(lines);
    expect(foldDetails([], others)).toEqual([]);
  });

  it("counts the last plain ones in one line and never folds one that says what is wrong", () => {
    const lines = writeDetails(
      [...plain(10), { label: "Nicht zugestellt", value: 3, tone: "danger" }],
      euro,
    );
    const labels = foldDetails(lines, others).map((line) => line.label);
    expect(labels).toHaveLength(MOST_DETAILS);
    expect(labels.slice(-3)).toEqual(["Postfach 6", "4 weitere", "Nicht zugestellt"]);
  });

  it("never puts a count in the place of a single line", () => {
    const lines = writeDetails(
      [
        ...plain(1),
        ...plain(MOST_DETAILS).map((line): ChartDetail => ({ ...line, tone: "danger" })),
      ],
      euro,
    );
    expect(foldDetails(lines, others)).toEqual(lines);
  });

  it("keeps every line with a tone, also where they alone are too many", () => {
    const toned = plain(MOST_DETAILS + 2).map((line): ChartDetail => ({
      ...line,
      tone: "warning",
    }));
    expect(foldDetails(writeDetails(toned, euro), others)).toHaveLength(MOST_DETAILS + 2);
  });
});

describe("sayDetails", () => {
  it("names every line, the label first", () => {
    const lines = writeDetails(
      [{ label: "Nicht zugestellt", value: 3 }, { label: "Versand pausiert" }],
      { value: String },
    );
    expect(sayDetails(lines)).toBe("Nicht zugestellt 3, Versand pausiert");
    expect(sayDetails([])).toBe("");
  });
});

describe("sayParts", () => {
  it("sets the parts apart by one full stop, also after an abbreviation", () => {
    expect(sayParts(["Do., 3. Dez.: Ladezeit 2,9 Sek.", "Ereignisse: Umzug"])).toBe(
      "Do., 3. Dez.: Ladezeit 2,9 Sek. Ereignisse: Umzug",
    );
    expect(sayParts(["Do., 3. Dez.: Klicks 34", "", undefined, "Ereignisse: Umzug"])).toBe(
      "Do., 3. Dez.: Klicks 34. Ereignisse: Umzug",
    );
    expect(sayParts(["Do., 3. Dez.: Klicks 34"])).toBe("Do., 3. Dez.: Klicks 34");
  });
});

describe("widestOf", () => {
  const row = { key: "a", color: "", mark: "swatch" as const, label: "Gesendet" };

  it("keeps the longest texts of all places, each once, and one place for hidden figures", () => {
    const masked = { words: "Ausgeblendet", unit: { before: "", after: " €" } };
    const widest = widestOf([
      {
        title: "9. Dez.",
        rows: [{ ...row, value: "1.054" }],
        details: writeDetails(plain(20), euro),
        notes: [{ key: "0", label: "Newsletter", kind: "Post", color: "", icon: [] }],
      },
      {
        title: "10. Dez.",
        rows: [{ ...row, value: "0" }],
        details: writeDetails([{ label: "Ersatzteile", value: 7 }], { ...euro, masked }),
      },
    ]);
    expect(widest.titles).toEqual(["10. Dez.", "9. Dez."]);
    expect(widest.values[0]).toBe("1.054");
    expect(widest.values).not.toContain("Ausgeblendet");
    expect(widest.masked).toEqual([{ before: "", after: " €" }]);
    expect(widest.names).toHaveLength(12);
    expect(widest.names).toContain("Ersatzteile");
    expect(widest.notes).toEqual(["Newsletter · Post"]);
    expect(widest.lines).toBe(false);
  });

  it("lets a caller's text wrap, and a series' value not", () => {
    const widest = widestOf([
      {
        title: "",
        rows: [{ ...row, value: "3 Std. 20 Min." }],
        details: writeDetails([{ label: "Zuletzt", value: "um 16:45 Uhr" }], euro),
      },
    ]);
    expect(widest.values).toEqual(["3\u00a0Std.\u00a020\u00a0Min.", "um 16:45 Uhr"]);
  });

  it("keeps words that no figure stands before out of the names' column", () => {
    const widest = widestOf([
      {
        title: "",
        rows: [{ ...row, mark: "line", value: "Kein Wert", quiet: true }],
        details: writeDetails(
          [{ label: "Versand pausiert", tone: "warning" }, { label: "Kein Newsletter" }],
          euro,
        ),
      },
    ]);
    expect(widest.across).toEqual(["Gesendet Kein Wert", "Versand pausiert"]);
    expect(widest.names).toEqual(["Kein Newsletter"]);
    expect(widest.values).toEqual([]);
    expect(widest.lines).toBe(true);
  });
});
