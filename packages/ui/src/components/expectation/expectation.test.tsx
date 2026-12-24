import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { Expectation, type ExpectationProps } from "./expectation";
import { ExpectationRow, type ExpectationRowProps } from "./expectation-row";
import {
  beyondLeast,
  blank,
  came,
  early,
  gap,
  hasty,
  judged,
  least,
  missed,
  opposite,
  planned,
  running,
  tiny,
  type Trial,
  turning,
  unknown,
  untold,
  wandering,
} from "./story-data";

const dataOf = ({ from, days, expected, chance, judgedFrom, measured }: Trial) => ({
  ...{ from, days, expected, chance, judgedFrom, measured },
});

const large = (of: Trial, props: Partial<ExpectationProps> = {}) =>
  renderToStaticMarkup(<Expectation label="Versuch" {...dataOf(of)} {...props} />);
const row = (of: Trial, props: Partial<ExpectationRowProps> = {}) =>
  renderToStaticMarkup(<ExpectationRow {...dataOf(of)} {...props} />);

const textOf = (html: string) =>
  html
    .replace(/<(caption|p|li|td|th|span)[^>]*>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replaceAll("\u00a0", " ")
    .replace(/\s+/g, " ")
    .trim();
const answerOf = (html: string) =>
  textOf(/data-slot="expectation(?:-row)?-answer".*?<\/p>/s.exec(html)![0].replace(/^[^>]*>/, ""));

describe("an Expectation", () => {
  it("answers by where it is in its days", () => {
    expect(answerOf(large(planned))).toBe("-15 % wären ab 1. Dez. erkennbar");
    expect(answerOf(large(tiny))).toBe("In 14 Tagen nicht zu erkennen erst nach 88 Tagen");
    expect(answerOf(large(running))).toBe("+7 % bisher im Rahmen des Zufalls");
    expect(answerOf(large(came))).toBe("Eingetreten etwa so viel wie erwartet");
    expect(answerOf(large(early))).toBe("Eingetreten etwa so viel wie erwartet");
    expect(answerOf(large(opposite))).toBe("Das Gegenteil ist eingetreten");
    expect(answerOf(large(missed))).toBe("Nicht eingetreten im Rahmen des Zufalls");
    expect(answerOf(large(untold))).toBe(
      "Nicht zu erkennen die erwarteten +6 % sind zu wenig für 14 Tage",
    );
  });

  it("blames the days nobody counted where all of them would have been enough", () => {
    const days = { ...planned, from: "2026-12-15", days: 10, expected: 0.12, chance: 0.1 };
    expect(answerOf(large(days))).toBe("+12 % wären ab 21. Dez. erkennbar");
    const measured = [0.05, 0.05, 0.05, 0.05, null, null, null, null, null, 0.05];
    expect(answerOf(large({ ...days, measured }))).toBe(
      "Nicht zu erkennen die erwarteten +12 % sind zu wenig für 5 gezählte Tage 5 Tage nicht gezählt",
    );
    // While days are still to come, they may be counted.
    expect(answerOf(large({ ...days, measured: measured.slice(0, 8) }))).toContain(
      "zu wenig für höchstens 6 gezählte Tage",
    );
  });

  it("calls what came as much as expected only where it is near", () => {
    const far = { ...came, days: 2, expected: 0.06, chance: 0.11, measured: [0.1, 0.16] };
    expect(answerOf(large(far))).toBe("Eingetreten mehr als Zufall");
  });

  it("says it in a row in fewer words", () => {
    expect(answerOf(row(planned))).toBe("Erkennbar ab 1. Dez.");
    expect(answerOf(row(running))).toBe("+7 % bisher +12 % wären ab 24. Nov. erkennbar");
    expect(answerOf(row(opposite))).toBe("Gegenteil -9,8 %");
    expect(answerOf(row(gap))).toBe("+11 % bisher mehr als Zufall");
    // A fall that is hoped for says „mehr als Zufall“ too: which way it went is not left to the colour.
    expect(answerOf(row(turning))).toBe("-9,4 % bisher entgegen der Erwartung");
  });

  it("says what was measured and no verdict where there is nothing to judge by", () => {
    for (const draw of [large, row]) {
      expect(answerOf(draw(unknown))).toBe("+7 % bisher Zufall nicht bekannt");
      expect(answerOf(draw({ ...unknown, measured: [] }))).toBe(
        "+12 % erwartet Zufall nicht bekannt",
      );
      expect(answerOf(draw(blank))).toBe("14 Tage nicht gezählt");
      expect(answerOf(draw({ ...running, expected: 0 }))).toBe("+7 % bisher im Rahmen des Zufalls");
      expect(answerOf(draw({ ...came, expected: 0 }))).toBe("+13 % gemessen mehr als Zufall");
    }
    expect(textOf(large(unknown))).not.toMatch(/Zufall bis|erkennbar|±/);
    expect(large({ ...came, expected: 0 })).not.toContain("text-success");
    // Every one of its days is said once, and none of them is still to come.
    expect(textOf(large(blank))).not.toContain("Noch offen");
    // Nor a word on keys that have nothing to walk.
    expect(large(blank)).not.toMatch(/tabindex|Pfeiltasten/);
    expect(large(running)).toMatch(/tabindex="0"/);
    expect(textOf(large(blank)).match(/14 Tage nicht gezählt/g)).toHaveLength(1);
  });

  it("draws no ring and no colour before the first day that is judged", () => {
    const colours = /text-success|--lf-(status-)?success|clip-path="url/;
    // Judged at once, three days that swung far are good news.
    expect(answerOf(large({ ...hasty, judgedFrom: undefined }))).toBe(
      "+24 % bisher mehr als Zufall",
    );
    expect(large({ ...hasty, judgedFrom: undefined })).toMatch(colours);
    expect(answerOf(large(hasty))).toBe("+24 % bisher beurteilt ab 21. Nov.");
    expect(large(hasty)).not.toMatch(colours);
    expect(textOf(large(hasty))).not.toMatch(/seit|bleibt es so/);
    expect(answerOf(row(hasty))).toBe("+24 % bisher +12 % wären ab 21. Nov. erkennbar");
    expect(row(hasty)).not.toMatch(colours);
    // From then on as ever, and clear since that day at the earliest.
    expect(answerOf(large(judged))).toBe("+16 % bisher mehr als Zufall");
    expect(textOf(large(judged))).toContain("seit 11. Nov. erkennbar");
    const over = {
      ...hasty,
      measured: Array.from({ length: 28 }, (_, day) => (day < 5 ? 0.3 : null)),
    };
    expect(answerOf(large(over))).toContain("Nicht zu erkennen beurteilt ab 21. Nov.");
  });

  it("names the first day that is judged as one that was counted, or may still be", () => {
    // Its seventh and its eighth day went by without a count: the ninth is the first to be judged.
    const measured = [0.34, 0.29, 0.24, 0.2, 0.2, 0.2, null, null];
    expect(answerOf(large({ ...hasty, measured }))).toContain("beurteilt ab 23. Nov.");
  });

  it("names chance as the ground ends, at the last day that was counted", () => {
    const chance = [0.2, 0.15, 0.1, 0.05];
    const over = { ...running, days: 4, chance, measured: [0.3, 0.3, 0.3, null] };
    expect(textOf(large(over))).toContain("Zufall bis +10 %");
    expect(textOf(large(over))).not.toContain("Zufall bis +5 %");
  });

  it("leaves out how many days it would take where it is told to", () => {
    expect(answerOf(large(tiny, { needs: false }))).toBe("In 14 Tagen nicht zu erkennen");
    expect(answerOf(row(tiny))).toBe("Nicht zu erkennen erst nach 88 Tagen");
    expect(answerOf(row(tiny, { needs: false }))).toBe("Nicht zu erkennen");
  });

  it("takes how far chance reaches for each day", () => {
    const html = large(wandering, { unit: "Plätze" });
    expect(textOf(html)).toContain("26. Okt. +3 Plätze ±7,4 Plätze");
    expect(textOf(html)).toContain("Zufall bis -4,5 Plätze");
    // One figure for the last day makes it three times as wide on the first.
    expect(textOf(large(wandering, { unit: "Plätze", chance: 4.47 }))).toContain("±23,7 Plätze");
    // Too small, and nobody can say for how long.
    const small = { ...wandering, expected: -1, measured: [] };
    expect(answerOf(large(small, { unit: "Plätze" }))).toBe("In 28 Tagen nicht zu erkennen");
  });

  it("draws the ground of the least that chance does, without a verdict beyond it", () => {
    const grounds = (html: string) => html.match(/fill-chance/g)?.length ?? 0;
    expect(grounds(large(least))).toBe(6);
    expect(grounds(large(running))).toBe(1);
    expect(answerOf(large(least))).toBe("+7 % bisher im Rahmen des Zufalls");
    expect(textOf(large(least))).toContain("Zufall, mindestens ±6 %");
    expect(textOf(large(least))).toContain("17. Nov. +7 % mindestens ±10,6 %");
    for (const draw of [large, row]) {
      expect(answerOf(draw(beyondLeast))).toBe("+13 % gemessen Zufall nicht genau bekannt");
      expect(draw(beyondLeast)).not.toContain("text-success");
      expect(textOf(draw(beyondLeast))).not.toContain("erkennbar");
    }
    expect(textOf(large(least, { masked: true }))).toContain("mindestens ±Ausgeblendet");
  });

  it("counts every day nobody counted, also before the first one and after the last", () => {
    const measured = [null, null, 0.1, 0.1, null, 0.1, 0.1, null];
    const said = textOf(large({ ...running, measured }));
    expect(said).toContain("4 Tage nicht gezählt");
    expect(textOf(large({ ...running, measured: [null, 0.1] }))).toContain("1 Tag nicht gezählt");
  });

  it("says over a day that is past what would have been, at every width", () => {
    const said = textOf(large(missed));
    expect(said).toMatch(/3\. Okt\. wären \+18 % erkennbar gewesen/);
    // On a phone with its figure as well, or it would be read of the one that was measured, and with
    // its „wären“, or as if it had come.
    expect(said).not.toMatch(/(?<!wären \+18) % (ab 3\. Okt\. )?erkennbar/);
  });

  it("calls the last day that was counted today only where it is", () => {
    expect(textOf(large(running, { today: "2026-11-17" }))).toContain("Heute");
    expect(textOf(large(running, { today: "2026-11-17" }))).toContain("in 7 Tagen");
    // The figures of yesterday, read the day after.
    const late = textOf(large(running, { today: "2026-11-18" }));
    expect(late).not.toContain("Heute");
    expect(late).toContain("in 6 Tagen");
    // On a server nobody knows the reader's day: neither is said, and nothing wrong is.
    const server = textOf(large(running));
    expect(server).not.toContain("Heute");
    expect(server).not.toMatch(/in \d Tagen/);
  });

  it("writes no figure while they are hidden, neither to see nor to hear", () => {
    for (const html of [
      large(running, { masked: true }),
      large(came, { masked: true }),
      row(running, { masked: true }),
      renderToStaticMarkup(
        <MaskProvider masked>
          <Expectation label="Versuch" {...dataOf(untold)} />
        </MaskProvider>,
      ),
    ]) {
      expect(textOf(html)).toContain("Ausgeblendet");
      expect(textOf(html)).not.toMatch(/\d\s?%/);
    }
    // The day and the answer stay.
    expect(textOf(large(running, { masked: true }))).toContain("24. Nov.");
    expect(answerOf(large(came, { masked: true }))).toContain("Eingetreten");
  });

  it("keeps which way a hidden change went, to see and to hear", () => {
    const hidden = (of: Trial) => textOf(large(of, { masked: true }));
    // A hoped-for fall goes up in the picture, and no colour may be the only one to say it.
    expect(hidden(early)).toMatch(/- % -Ausgeblendet erwartet/);
    expect(hidden(early)).toMatch(/Zufall bis - % -Ausgeblendet/);
    expect(textOf(row(early, { masked: true }))).toMatch(/Eingetreten - % -Ausgeblendet$/);
    expect(hidden(running)).toMatch(/^\+ % \+Ausgeblendet bisher/);
    // How far chance reaches has none, and what is written as a nought went neither way.
    expect(hidden(running)).toContain("±Ausgeblendet");
    expect(hidden({ ...running, measured: [0.0002] })).toMatch(/^ ?% Ausgeblendet bisher/);
  });

  it("holds every day in a table", () => {
    const table = /<table>.*<\/table>/s.exec(large(gap))![0];
    expect(table.match(/<tr>/g)).toHaveLength(29);
    expect(textOf(table)).toContain("4. Nov. nicht gezählt –");
    expect(textOf(table)).toContain("22. Nov. Noch offen ±9,2 %");
  });

  it("speaks English, and any word of its own a page gives it", () => {
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <Expectation label="Trial" {...dataOf(running)} />
      </LocaleProvider>,
    );
    expect(answerOf(english)).toBe("+7% so far no more than chance");
    expect(textOf(english)).toContain("+12% would show from Nov 24");
    expect(answerOf(large(came, { words: { came: "Hat geklappt" } }))).toMatch(/^Hat geklappt/);
  });

  it("writes its figures in the format it is given", () => {
    const bread = { ...running, expected: -9, chance: 4, measured: [-3, -8, -8.25] };
    const html = large(bread, { unit: "Laibe" });
    expect(answerOf(html)).toMatch(/^-8,3 Laibe bisher/);
    expect(textOf(html)).toContain("Zufall bis -4 Laibe");
    expect(textOf(large(bread, { unit: "Laibe", masked: true }))).toContain(
      "- Laibe -Ausgeblendet bisher",
    );
    expect(textOf(html)).not.toContain("%");
  });

  it("colours what is good news, which `better` turns round", () => {
    expect(large(early)).toContain("text-success");
    expect(large(early, { better: "more" })).toContain("text-danger");
    expect(large(early, { colors: "accent" })).toContain("text-accent");
    expect(large(early, { better: "neither" })).not.toMatch(/text-(success|danger|accent)/);
  });

  it("says what is behind us as such", () => {
    expect(textOf(large(missed))).toContain("wären +18 % erkennbar gewesen");
    // Its day has come, and the change is still within chance.
    const late = { ...running, measured: Array.from({ length: 18 }, () => 0.02) };
    expect(textOf(large(late, { today: "2026-11-26" }))).toContain("erkennbar gewesen");
  });

  it("writes the year where a run ends on the day it began on", () => {
    const year = { ...planned, days: 365 };
    expect(textOf(large(year))).toContain("23. Nov. 2026");
    expect(textOf(large(year))).toContain("22. Nov. 2027");
  });

  it("stands days that are over and that nobody counted", () => {
    const blank = { ...running, days: 3, measured: [null, null, null] };
    expect(answerOf(large(blank))).toBe("3 Tage nicht gezählt");
    expect(large(blank)).not.toMatch(/NaN|Infinity/);
    expect(large({ ...running, expected: 0 })).not.toMatch(/NaN|Infinity/);
  });
});
