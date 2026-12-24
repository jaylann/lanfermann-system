import { Mail01Icon } from "@hugeicons/core-free-icons";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Sparkline } from "@/components/sparkline/sparkline";
import { SIZE } from "@/internal/chart/path";
import { LocaleProvider } from "@/locale/locale";

import { HEIGHT, placesOn, STROKE } from "./result-curve";
import { Timeline, TimelineItem } from "./timeline";
import { TimelineResult } from "./timeline-result";
import { TimelineRun } from "./timeline-run";
import { TimelineVerdict } from "./timeline-verdict";

const html = (element: ReactElement) => renderToStaticMarkup(element);
/** What is read, without the marks: the words a person sees or hears. */
const text = (element: ReactElement) => html(element).replace(/<[^>]+>/g, "");
const english = (element: ReactElement) =>
  text(<LocaleProvider locale="en">{element}</LocaleProvider>);

describe("TimelineItem", () => {
  it("draws the mark where no avatar is given, also for `avatar={false}`", () => {
    for (const avatar of [undefined, null, false] as const) {
      const markup = html(<TimelineItem avatar={avatar}>Das Angebot ist abgelaufen.</TimelineItem>);
      expect(markup).toContain('data-lead="mark"');
      expect(markup).toContain('data-slot="timeline-mark"');
    }
  });

  it("is led by the avatar where there is one", () => {
    const markup = html(
      <TimelineItem avatar={<span data-slot="avatar">AW</span>}>
        Anna Weber hat das Angebot angenommen.
      </TimelineItem>,
    );
    expect(markup).toContain('data-lead="avatar"');
    expect(markup).not.toContain('data-slot="timeline-mark"');
  });

  it("holds only its sentence where nothing is said of what came of it", () => {
    const markup = html(<TimelineItem time="14:32">Das Angebot ist abgelaufen.</TimelineItem>);
    expect(markup).toMatch(/<div [^>]*>Das Angebot ist abgelaufen\.<\/div>/);
    expect(markup).not.toContain("data-incomplete=");
    expect(html(<Timeline />)).not.toContain("data-variant");
  });

  it("says what came of it after its sentence, as words of their own", () => {
    expect(
      text(<TimelineItem result="im Rahmen des Zufalls">Neue Fotos für alle Gehölze</TimelineItem>),
    ).toBe("Neue Fotos für alle Gehölze im Rahmen des Zufalls");
  });

  it("says that nothing is noted, with the question mark, where it has no sentence", () => {
    for (const nothing of [undefined, null, false] as const) {
      const item = <TimelineItem>{nothing}</TimelineItem>;
      expect(text(item)).toBe("Nichts vermerkt");
      expect(html(item)).toContain('data-slot="icon"');
    }
    expect(english(<TimelineItem />)).toBe("Nothing noted");
  });

  it("says what its symbol means to those who do not see it", () => {
    const item = (
      <TimelineItem icon={Mail01Icon} iconLabel="Newsletter">
        Beeren für den Topf
      </TimelineItem>
    );
    expect(text(item)).toBe("Newsletter: Beeren für den Topf");
  });

  it("is incomplete by itself or by what came of it", () => {
    expect(html(<TimelineItem incomplete>Weihnachtsbäume</TimelineItem>)).toMatch(
      /<div data-slot="timeline-entry" data-incomplete=""/,
    );
    expect(html(<TimelineVerdict state="measuring" day={3} of={14} />)).toContain(
      'data-incomplete=""',
    );
    expect(html(<TimelineVerdict state="chance" />)).not.toContain("data-incomplete");
    expect(html(<TimelineResult value={1} incomplete={{ last: 2 }} />)).toContain(
      'data-incomplete=""',
    );
    expect(html(<TimelineResult value={1} />)).not.toContain("data-incomplete");
  });
});

describe("TimelineVerdict", () => {
  it("has its words in both languages", () => {
    const all = [
      [<TimelineVerdict key="c" state="chance" />, "im Rahmen des Zufalls", "within chance"],
      [<TimelineVerdict key="u" state="unknown" />, "lässt sich nicht sagen", "no way to tell"],
      [
        <TimelineVerdict key="s" state="shared" with="Gartensendung" />,
        "selbe Tage wie „Gartensendung“",
        "same days as “Gartensendung”",
      ],
      [
        <TimelineVerdict key="m" state="measuring" day={0} of={14} />,
        "noch kein Tag gemessen",
        "no day measured yet",
      ],
      [
        <TimelineVerdict key="n" state="measuring" day={3} of={14} />,
        "Tag 3 von 14",
        "day 3 of 14",
      ],
    ] as const;
    for (const [verdict, german, inEnglish] of all) {
      expect(text(verdict)).toBe(german);
      expect(english(verdict)).toBe(inEnglish);
    }
  });

  it("takes the other's name as a node, so an amount in it can be hidden", () => {
    const name = (
      <>
        Jahreskarte jetzt <b>48 €</b>
      </>
    );
    const verdict = <TimelineVerdict state="shared" with={name} />;
    expect(html(verdict)).toContain("selbe Tage wie „Jahreskarte jetzt <b>48 €</b>“");
    expect(english(verdict)).toBe("same days as “Jahreskarte jetzt 48 €”");
  });

  it("keeps what is about its words off the element", () => {
    const markup = html(<TimelineVerdict state="shared" with="Gartensendung" id="v" />);
    expect(markup).toContain('id="v"');
    expect(markup).not.toContain("with=");
  });
});

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

describe("TimelineResult", () => {
  it("writes the figure with its sign, in the page's language", () => {
    expect(text(<TimelineResult value={4343} format={euro} />)).toBe("+4.343\u00a0€");
    expect(text(<TimelineResult value={-469} format={euro} />)).toBe("−469\u00a0€");
    expect(english(<TimelineResult value={4343} format={euro} />)).toBe("+€4,343");
  });

  it("colours it by its sign and by which side is good news", () => {
    expect(html(<TimelineResult value={2} />)).toContain("text-success");
    expect(html(<TimelineResult value={-2} />)).toContain("text-danger");
    expect(html(<TimelineResult value={-2} better="less" />)).toContain("text-success");
    expect(html(<TimelineResult value={2} colors="accent" />)).toContain("text-accent");
    expect(html(<TimelineResult value={2} better="neither" />)).not.toMatch(
      /text-(success|danger|accent)/,
    );
  });

  it("gives what is written as a nought neither sign nor colour", () => {
    const even = <TimelineResult value={-0.3} format={euro} />;
    expect(text(even)).toBe("±0\u00a0€");
    expect(html(even)).not.toMatch(/text-(success|danger)/);
  });

  it("leaves the figure out where nobody knows it", () => {
    for (const value of [undefined, null, Number.NaN]) {
      const markup = html(<TimelineResult value={value} note="kein Vergleich" />);
      expect(markup).not.toContain("timeline-value");
      expect(markup).toContain("kein Vergleich");
    }
  });

  it("holds nothing of a hidden amount but which way it went", () => {
    const hidden = (value: number) => <TimelineResult masked value={value} format={euro} />;
    expect(html(hidden(4343))).not.toMatch(/4\.?343/);
    expect(text(hidden(4343))).toMatch(/^\+.*Ausgeblendet$/);
    expect(text(hidden(-469))).toMatch(/^−.*Ausgeblendet$/);
    // What is written as a nought went neither way.
    expect(text(hidden(0.2))).not.toMatch(/[+−±]/);
  });

  it("stands without a curve where it has no days", () => {
    expect(html(<TimelineResult value={1} data={[]} />)).not.toContain("timeline-curve");
    expect(html(<TimelineResult value={1} />)).not.toContain("timeline-curve");
  });

  it("keeps the room of the days that are still to come", () => {
    const days = { data: [1, 2, 3], usual: 1, stretch: { from: 1, to: 2 } };
    expect(html(<TimelineResult {...days} ahead={2} />)).toMatch(/width:50%/);
    expect(html(<TimelineResult {...days} ahead={2} />)).toContain("<line");
    expect(html(<TimelineResult {...days} />)).not.toContain("<line");
  });
});

describe("placesOn", () => {
  const foot = HEIGHT - STROKE / 2;
  const head = STROKE / 2;

  it("puts a rise on the foot of its place and a fall at its head", () => {
    const rise = { data: [10, 10, 20, 10], usual: 10, stretch: { from: 2, to: 2 } };
    expect(placesOn(rise, 2)).toEqual({
      level: foot,
      day: { x: 2 / 3, top: head, direction: "more" },
    });
    const fall = { data: [10, 10, 0, 10], usual: 10, stretch: { from: 2, to: 2 } };
    expect(placesOn(fall, 2)).toEqual({
      level: head,
      day: { x: 2 / 3, top: foot, direction: "less" },
    });
  });

  it("stands on the level where the day itself was as usual", () => {
    const later = { data: [10, 10, 10, 20], usual: 10, stretch: { from: 3, to: 3 } };
    expect(placesOn(later, 1).day).toEqual({ x: 1 / 3, top: foot, direction: null });
  });

  it("wears the colour of its line where that has begun to leave", () => {
    const next = { data: [10, 10, 20, 20], usual: 10, stretch: { from: 2, to: 3 } };
    expect(placesOn(next, 1).day?.direction).toBe("more");
  });

  it("knows no place for a day nobody counted, none given or none known as usual", () => {
    const gap = { data: [10, null, 20], usual: 10, stretch: { from: 2, to: 2 } };
    expect(placesOn(gap, 1).day).toBeNull();
    expect(placesOn(gap, undefined).day).toBeNull();
    expect(placesOn(gap, 7).day).toBeNull();
    expect(placesOn({ data: [10, 20] }, undefined)).toEqual({ level: null, day: null });
    expect(placesOn({ data: [null, null] }, 1)).toEqual({ level: null, day: null });
  });

  it("stands on the line a `Sparkline` draws, whatever that is held against", () => {
    const data = [10, 11, 9, 24, 31, null, 12, 4, 10];
    const curves = {
      usual: { data, usual: 10, stretch: { from: 3, to: 4 } },
      both: {
        data,
        usual: 10,
        stretch: [
          { from: 3, to: 4 },
          { from: 7, to: 7 },
        ],
      },
      reach: { data, usual: data.map(() => 12), stretch: { from: 3, to: 4 }, reach: 40 },
      share: {
        ...{ data, usual: data.map((_, day) => (day === 4 ? 0 : 12)), stretch: { from: 3, to: 4 } },
        reach: { share: 1.5 },
      },
      counting: { data, usual: 10, stretch: { from: 7, to: 7 }, incomplete: { last: 2 } },
      plain: { data },
      unknown: { data, usual: null },
      flat: { data: data.map(() => 7) },
    };
    for (const [name, curve] of Object.entries(curves)) {
      const markup = html(<Sparkline {...curve} height={HEIGHT} end={false} />);
      // Every number pair of every line, in px of the box: the ends of its pieces are among them.
      const against = placesOn(curve, undefined).level !== null;
      const points = [...markup.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => ({
        x: Number(x) / SIZE,
        top: against
          ? STROKE / 2 + (Number(y) / SIZE) * (HEIGHT - STROKE)
          : (Number(y) / SIZE) * HEIGHT,
      }));
      for (const day of [0, 1, 3, 4, 7, 8]) {
        const place = placesOn(curve, day).day!;
        const on = points.some(
          ({ x, top }) => Math.abs(x - place.x) < 1e-3 && Math.abs(top - place.top) < 0.01,
        );
        // On a level that is drawn as one straight, a day in the middle of it is no point of its own.
        const straight =
          Math.abs(place.top - (placesOn(curve, undefined).level ?? Number.NaN)) < 1e-6;
        expect(on || straight, `${name}, day ${day}`).toBe(true);
      }
    }
  });
});

describe("TimelineRun", () => {
  const item = (name: string) => <TimelineItem key={name}>{name}</TimelineItem>;

  it("says how many it holds, in both languages", () => {
    const run = <TimelineRun>{["a", "b", "c"].map(item)}</TimelineRun>;
    expect(text(run)).toContain("3 weitere ohne eigenes Ergebnis");
    expect(english(run)).toContain("3 more without a result of their own");
  });

  it("is the entry itself where it holds one, and nothing where it holds none", () => {
    expect(html(<TimelineRun>{item("a")}</TimelineRun>)).toBe(html(item("a")));
    expect(html(<TimelineRun>{[]}</TimelineRun>)).toBe("");
    expect(html(<TimelineRun>{[null, false, item("a")]}</TimelineRun>)).toBe(html(item("a")));
  });

  it("counts the entries in a fragment, and nothing that draws nothing", () => {
    const run = (
      <TimelineRun>
        {""}
        <>
          {item("a")}
          {item("b")}
        </>
        {item("c")}
      </TimelineRun>
    );
    expect(text(run)).toContain("3 weitere ohne eigenes Ergebnis");
  });

  it("says the time they lie in, where it is given one", () => {
    const run = (time: ReactNode) => (
      <TimelineRun time={time}>{["a", "b"].map((name) => item(name))}</TimelineRun>
    );
    expect(text(run("Jan. bis März"))).toContain("eigenes Ergebnis, Jan. bis März");
    expect(text(run(false))).not.toContain(",");
  });

  it("holds its entries in the page while it is closed", () => {
    const run = <TimelineRun>{["Neue Fotos", "Lieferung"].map(item)}</TimelineRun>;
    expect(html(run)).toMatch(/<div(?=[^>]* hidden)[^>]*timeline-run-panel/);
    expect(text(run)).toContain("Neue Fotos");
  });
});
