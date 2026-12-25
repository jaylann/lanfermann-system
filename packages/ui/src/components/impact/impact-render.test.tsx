import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { type ImpactEvent, readImpact } from "./impact";
import { ImpactFan } from "./impact-fan";
import { ImpactStairs } from "./impact-stairs";
import { years } from "./story-data";

const html = (element: ReactElement) => renderToStaticMarkup(element);
/** What is read: a narrow space before a unit is written as a plain one here. */
const text = (element: ReactElement) =>
  html(element)
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/\s+/g, " ");

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const args = { label: "Einnahmen pro Tag", format: euro, timeZone: "UTC" };
const both = [
  ["ImpactStairs", ImpactStairs],
  ["ImpactFan", ImpactFan],
] as const;

describe.each(both)("%s", (_, Impact) => {
  it("comes from the server whole: the answer, every amount and their sum", () => {
    const said = text(<Impact {...years.year} {...args} />);
    expect(said).toContain("6 von 42 Ereignissen haben etwas bewegt, einmal ist nichts vermerkt.");
    for (const amount of ["+2.016 €", "+607 €", "+633 €", "+781 €", "−381 €", "+172 €", "+472 €"])
      expect(said).toContain(amount);
    expect(said).toContain("+4.300 € zusammen mehr als üblich");
    expect(said).toContain("Verbrauchermagazin: Testsieger unter zwölf Hofröstereien");
  });

  it("keeps every amount out of the page where it is hidden, and its sign in it", () => {
    const plain = text(<Impact {...years.many} {...args} />);
    const amounts = [...plain.matchAll(/[+−][\d.]+ €/g)].map(([amount]) => amount);
    for (const element of [
      <Impact key="own" {...years.many} {...args} masked />,
      <MaskProvider key="provided" masked>
        <Impact {...years.many} {...args} />
      </MaskProvider>,
    ]) {
      const markup = html(element).replace(/[\u00a0\u202f]/g, " ");
      expect(amounts.length).toBeGreaterThan(20);
      // With its unit: the drawing has numbers of its own, places in its box.
      for (const amount of amounts) expect(markup).not.toContain(amount.slice(1));
      expect(markup).toContain('−<span data-slot="masked-value"');
      expect(markup).toContain("Ausgeblendet");
    }
  });

  it("hides the signs with the amounts where the page wants that, and says which way none went", () => {
    const own = (more: object, year: keyof typeof years = "year") => (
      <Impact {...years[year]} {...args} {...more} />
    );
    // Without `masked` there is nothing to hide.
    expect(html(own({ maskSign: true }))).toBe(html(own({})));
    for (const element of [
      own({ masked: true, maskSign: true }),
      <MaskProvider key="provided" masked>
        {own({ maskSign: true })}
      </MaskProvider>,
    ]) {
      const [said, markup] = [text(element), html(element)];
      expect(said).not.toMatch(/[+−±]/);
      expect(said).not.toContain("als üblich");
      // Of the sum it says that it is one, and not that all of it was as usual.
      expect(said).not.toMatch(/Ausgeblendet zusammen/);
      expect(said).toContain("Ausgeblendet Summe");
      // The colour of an amount would say it too.
      const amounts = [...markup.matchAll(/data-slot="impact-amount" class="([^"]*)"/g)];
      expect(amounts.length).toBeGreaterThan(8);
      for (const [, classes] of amounts)
        expect(classes).not.toMatch(/text-(success|danger|accent)/);
    }
    // With its sign it stays as it was, also where the amounts are too small to have one.
    expect(text(own({ masked: true }))).toContain("zusammen mehr als üblich");
  });

  it("keeps a step out of the count that has a name and is no event of the page", () => {
    const unnoted = years.year.events.findIndex(({ label }) => label === undefined);
    const named = (more: Partial<ImpactEvent>) =>
      text(
        <Impact
          {...years.year}
          {...args}
          events={years.year.events.map((event, at) =>
            at === unnoted ? { ...event, label: "Nur im Kassenbuch", ...more } : event,
          )}
        />,
      );
    expect(named({})).toContain("7 von 43 Ereignissen haben etwas bewegt.");
    const said = named({ uncounted: true });
    expect(said).toContain("6 von 42 Ereignissen haben etwas bewegt.");
    // It keeps its name and its part of the sum.
    expect(said).toContain("Nur im Kassenbuch");
    expect(said).toContain("+172 €");
    expect(said).toContain("+4.300 €");
  });

  it("says of a year with nothing but such a step that something moved it, not that nothing was entered", () => {
    const own = (more: object) =>
      text(
        <Impact
          {...years.one}
          {...args}
          events={years.one.events
            .filter(({ result }) => result === "moved")
            .map((event) => ({ ...event, ...more }))}
        />,
      );
    expect(own({ uncounted: true })).toContain("Einmal hat sich etwas bewegt.");
    expect(own({ uncounted: true })).not.toContain("Nichts eingetragen");
    expect(own({ label: undefined })).toContain(
      "Nichts eingetragen, aber einmal hat sich etwas bewegt.",
    );
  });

  it("lists as many as it counts where one that moved nothing is no event of the page", () => {
    const quiet = years.year.events.findIndex(({ result }) => result === "chance");
    const said = text(
      <Impact
        {...years.year}
        {...args}
        events={years.year.events.map((event, at) =>
          at === quiet ? { ...event, uncounted: true } : event,
        )}
      />,
    );
    expect(said).toContain("6 von 41 Ereignissen haben etwas bewegt");
    // 6 and 35, of which the fan draws those within chance.
    expect(said).toContain(Impact === ImpactFan ? "12 andere:" : "35 andere: 23 im Rahmen");
    expect(said).not.toContain(years.year.events[quiet]!.label);
  });

  it("keeps the page's word where the caller's is undefined", () => {
    const none = {
      answer: undefined,
      usual: undefined,
      one: { chance: undefined },
      after: undefined,
    };
    const words = (own: object) => html(<Impact {...years.year} {...args} words={own} />);
    expect(words(none)).toBe(words({}));
  });

  it("takes words of the caller's own and keeps the others", () => {
    const own = {
      answer: (moved: number, events: number) => `${moved} von ${events} Maßnahmen haben gezogen.`,
      together: () => "in Summe",
      nothingNoted: "Ohne Notiz",
      soFar: "Stand heute",
      one: { chance: "nicht zu unterscheiden" },
      after: { day: (count: number) => `Tag ${count}` },
    };
    const said = text(<Impact {...years.year} {...args} words={own} />);
    expect(said).toContain("6 von 42 Maßnahmen haben gezogen.");
    expect(said).toContain("+4.300 € in Summe");
    expect(said).toContain("Ohne Notiz");
    expect(said).not.toContain("Nichts vermerkt");
    // The others are the kit's.
    expect(said).toContain("an denselben Tagen wie ein anderes");
    if (Impact === ImpactFan) {
      expect(said).toContain("nicht zu unterscheiden");
      expect(said).toContain("Tag 14");
    }
    expect(text(<Impact {...years.growing} {...args} words={own} />)).toContain(
      "Stand heute +731 €",
    );
  });

  it("speaks English", () => {
    const said = text(
      <LocaleProvider locale="en">
        <Impact {...years.falls} {...args} />
      </LocaleProvider>,
    );
    expect(said).toContain("6 of 42 events moved something, and one change has no note.");
    expect(said).toContain("Nothing noted");
    expect(said).toContain("less than usual in total");
    expect(said).toMatch(/−€\d/);
  });

  it("writes the same days wherever they are read", () => {
    const days = text(<Impact {...years.year} {...args} />);
    expect(days).toContain("12. bis 18. Mai");
    for (const timeZone of ["Europe/Berlin", "America/New_York", "Pacific/Auckland"])
      expect(text(<Impact {...years.year} {...args} timeZone={timeZone} />)).toBe(days);
  });

  it("says that nothing came of any of them, and that nothing was done", () => {
    expect(text(<Impact {...years.still} {...args} />)).toContain(
      "Bei keinem von 42 Ereignissen ist eine Wirkung zu sehen.",
    );
    expect(text(<Impact {...years.none} {...args} />)).toContain("Nichts eingetragen.");
  });

  it("takes the caller's answer, or none", () => {
    const own = text(<Impact {...years.year} {...args} summary="Sechs haben es bewegt." />);
    expect(own).toContain("Sechs haben es bewegt.");
    expect(own).not.toContain("6 von 42");
    expect(html(<Impact {...years.year} {...args} summary={null} />)).not.toContain("figcaption");
  });

  it("says „bisher“ of what is still growing", () => {
    const said = text(<Impact {...years.growing} {...args} />);
    expect(said).toContain("bisher +731 €");
    // And so does the sum it is a part of, beside the stair and under the list.
    expect(said.match(/bisher \+3\.987 €/g)).toHaveLength(2);
    expect(html(<Impact {...years.growing} {...args} />)).toContain("stroke-dasharray");
  });

  it("lights the event that is open elsewhere, without a readout", () => {
    const { events } = years.year;
    const place = events.findIndex(({ short }) => short === "Regionalfernsehen");
    const markup = html(<Impact {...years.year} {...args} active={String(place)} />);
    // Its name twice, as every one of them is there: at its mark, and in the list of a narrow figure.
    expect(markup.match(/aria-current="true"/g)).toHaveLength(2);
    expect(markup.match(/<a [^>]*data-lit="true"/g)!.length).toBeGreaterThan(1);
    expect(markup).not.toContain("chart-readout");
    // By the name the page has for it, in a list that is made anew each time.
    const keyed = events.map((event, at) => (at === place ? { ...event, key: "tv" } : event));
    expect(html(<Impact {...years.year} {...args} events={keyed} active="tv" />)).toBe(markup);
    // None, or one that is not among them, lights nothing.
    const plain = html(<Impact {...years.year} {...args} />);
    expect(plain).not.toMatch(/aria-current="|data-lit="/);
    for (const other of [null, "none", "-1"])
      expect(html(<Impact {...years.year} {...args} active={other} />)).toBe(plain);
  });

  it("lights one that moved nothing in the drawing, and the count it is folded in", () => {
    const place = years.year.events.findIndex(({ result }) => result === "chance");
    const markup = html(<Impact {...years.year} {...args} active={String(place)} />);
    expect(markup).toMatch(
      Impact === ImpactFan
        ? /data-slot="impact-lit" class="stroke-accent/
        : /data-notch[^>]*bg-accent/,
    );
    expect(markup).toMatch(/data-lit="true"[^>]*>\d+</);
  });

  it("says the whole name to who can't point at it", () => {
    const whole = "Verbrauchermagazin: Testsieger unter zwölf Hofröstereien";
    const markup = html(<Impact {...years.year} {...args} />);
    expect(markup).toContain(
      `<span aria-hidden="true">Testsieger im Magazin</span><span class="sr-only">Testsieger im Magazin: ${whole}</span>`,
    );
  });

  it("turns the colours round where less is good news", () => {
    const markup = html(<Impact {...years.one} {...args} better="less" />);
    expect(markup).toContain("text-danger");
    expect(markup).not.toContain("text-success");
    const accent = html(<Impact {...years.one} {...args} colors="accent" />);
    expect(accent).toContain("text-accent");
  });
});

describe("ImpactStairs", () => {
  it("has every month of a whole year under it, and none of the next", () => {
    const start = Date.UTC(2026, 0, 1);
    const data = Array.from({ length: 365 }, (_, day) => ({
      at: new Date(start + day * 86_400_000).toISOString().slice(0, 10),
      ...{ value: day === 40 ? 9 : 5, usual: 5 },
    }));
    const events = [{ at: "2026-02-10", result: "moved", label: "Tag der offenen Tür" }] as const;
    const axis = text(<ImpactStairs {...args} {...{ data, events }} />);
    for (const month of ["Feb", "Mär", "Apr", "Mai", "Jun", "Aug", "Sep", "Okt", "Nov", "Dez"])
      expect(axis).toContain(month);
    expect(axis).not.toContain("2027");
  });

  it("keeps the marks of time clear of the first, which is held at the start", () => {
    const data = Array.from({ length: 30 }, (_, day) => ({
      at: `2026-01-${String(day + 1).padStart(2, "0")}`,
      ...{ value: 5, usual: 5 },
    }));
    const markup = html(<ImpactStairs {...args} data={data} events={[]} />);
    // „2026“ and „5. Jan.“ have room for both on a wide plot only.
    expect(markup).toMatch(/data-level="0"[^>]*><span[^>]*>2026</);
    expect(markup).toMatch(/data-level="2"[^>]*><span[^>]*>5\. Jan\.</);
    expect(markup).toMatch(/data-level="1"[^>]*><span[^>]*>10\. Jan\.</);
  });

  it("keeps the marks of time clear of the last, which is held at the end", () => {
    const start = Date.UTC(2026, 2, 18);
    const data = Array.from({ length: 182 }, (_, day) => ({
      at: new Date(start + day * 86_400_000).toISOString().slice(0, 10),
      ...{ value: 5, usual: 5 },
    }));
    const markup = html(<ImpactStairs {...args} data={data} events={[]} />);
    expect(markup).toContain(">1. Sept.<");
    expect(markup).not.toContain(">15. Sept.<");
  });

  it("says the year of what happened in another one", () => {
    const { data } = years.none;
    const events = [
      { at: "2025-11-04", result: "unknown", label: "Neues Schild" },
      { at: "2026-03-04", result: "chance", label: "Neue Fotos" },
    ] as const;
    const said = text(<ImpactStairs {...args} {...{ data, events }} />);
    expect(said).toContain("4. Nov. 2025 Neues Schild");
    expect(said).toContain("4. März Neue Fotos");
    // Also where the days of the figure have both years in them.
    const across = [
      { at: "2025-12-01", value: 5, usual: 5 },
      { at: "2026-01-31", value: 5, usual: 5 },
    ];
    const early = [{ at: "2025-06-15", result: "unknown", label: "Neues Schild" }] as const;
    expect(text(<ImpactStairs {...args} interval="day" data={across} events={early} />)).toContain(
      "15. Juni 2025 Neues Schild",
    );
  });

  it("takes events before there is a day of the figure", () => {
    const events = [{ at: "2026-03-04", result: "unknown", label: "Neue Fotos" }] as const;
    expect(text(<ImpactStairs {...args} data={[]} events={events} />)).toContain("Neue Fotos");
  });

  describe("where not every step has words", () => {
    const stairs = (year: keyof typeof years, more: object = {}) =>
      html(<ImpactStairs {...years[year]} {...args} {...more} />);
    const plain = (markup: string) =>
      markup
        .replace(/<[^>]+>/g, "")
        .replace(/[\u00a0\u202f]/g, " ")
        .trim();
    /** The lines that say how many have none: one for each set of them, each with the tiers it hides in. */
    const linesOf = (markup: string) => {
      const [, trigger = ""] =
        /data-slot="impact-bare-trigger"[^>]*>(.*?)<\/button>/.exec(markup) ?? [];
      return trigger
        .split('<span data-lost="')
        .slice(1)
        .map((line) => {
          const lost = line.slice(0, line.indexOf('"')).split(" ").map(Number);
          return { lost, said: plain(line.slice(line.indexOf(">") + 1)) };
        });
    };

    it("says how many have none and what they came to, so that all that is read adds up", () => {
      const markup = stairs("fifteen");
      const { moved } = readImpact(years.fifteen.data, years.fifteen.events, { zone: "UTC" });
      const named = [...markup.matchAll(/<li data-event="(\d+)"([^>]*)>/g)].map(
        ([, key, more]) => ({
          amount: moved.find((event) => event.key === Number(key))!.amount,
          tiers: (/data-named="([^"]*)"/.exec(more!)?.[1] ?? "").split(" ").map(Number),
        }),
      );
      expect(named).toHaveLength(15);
      const lines = linesOf(markup);
      for (let tier = 6; tier < 13; tier++) {
        const shown = lines.filter(({ lost }) => !lost.includes(tier));
        const bare = named.filter(({ tiers }) => !tiers.includes(tier));
        expect(shown).toHaveLength(1);
        const [, count, sum] = /^(\d+)weitere Stufen mit zusammen ([+−][\d.]+) €$/.exec(
          shown[0]!.said,
        )!;
        expect(Number(count)).toBe(bare.length);
        expect(Number(sum!.replace("−", "-").replace(".", ""))).toBe(
          bare.reduce((all, { amount }) => all + amount, 0),
        );
      }
      // A narrow figure has a list with all of them.
      expect(
        lines.every(({ lost }) => [0, 1, 2, 3, 4, 5].every((tier) => lost.includes(tier))),
      ).toBe(true);
    });

    it("says nothing where every step has its words, at any width", () => {
      for (const year of ["year", "falls", "one", "still"] as const)
        expect(stairs(year)).not.toContain("impact-bare");
    });

    it("speaks of no more steps where none has words", () => {
      const long = "Wort ".repeat(80);
      const said = (locale: "de" | "en", events: readonly ImpactEvent[]) =>
        linesOf(
          html(
            <LocaleProvider locale={locale}>
              <ImpactStairs {...years.year} {...args} events={events} />
            </LocaleProvider>,
          ),
        ).map((line) => line.said);
      const unnamed = years.year.events
        .filter(({ result }) => result === "moved")
        .map((event) => ({ ...event, label: long, short: long }));
      expect(said("de", unnamed)).toEqual([expect.stringMatching(/^7Stufen mit zusammen \+/)]);
      expect(said("de", unnamed.slice(0, 1))).toEqual([expect.stringMatching(/^1Stufe mit \+/)]);
      expect(said("en", unnamed)).toEqual([expect.stringMatching(/^7steps adding up to \+/)]);
      // One with words, and the others are more than that again.
      const [first, ...others] = unnamed;
      expect(said("de", [{ ...first!, short: "Laden" }, ...others])).toEqual([
        expect.stringMatching(/^6weitere Stufen mit zusammen/),
      ]);
    });

    it("hides what they came to as every other amount", () => {
      const said = (more: object) => linesOf(stairs("fifteen", more))[0]!.said;
      expect(said({ masked: true })).toMatch(/weitere Stufen mit zusammen [+−].*Ausgeblendet$/);
      expect(said({ masked: true, maskSign: true })).not.toMatch(/[+−]/);
      expect(said({ words: { steps: () => "ohne Namen" } })).toMatch(/ohne Namen [+−]/);
    });

    it("leaves room over the plot for a fall from the highest step, and only there", () => {
      expect(stairs("topped")).toMatch(/h-\(--y\)[^>]*style="--y-0:0px[^>]*--y-10:24px/);
      expect(stairs("year")).not.toContain("h-(--y)");
    });
  });

  it("finds new places where the amounts are written longer", () => {
    const places = (format: Intl.NumberFormatOptions) =>
      [
        ...html(<ImpactStairs {...years.year} {...args} format={format} />).matchAll(
          /data-named="[^"]*"/g,
        ),
      ]
        .map(([tiers]) => tiers)
        .join();
    expect(places({ ...euro, minimumFractionDigits: 6, maximumFractionDigits: 6 })).not.toBe(
      places(euro),
    );
  });

  it("has a notch for each day something happened without an effect", () => {
    const markup = html(<ImpactStairs {...years.still} {...args} />);
    const days = new Set(years.still.events.map(({ at }: ImpactEvent) => at)).size;
    // Drawn for each width; the widest has one for every day.
    const widest = markup.split('data-tiers="').at(-1)!;
    expect(widest.match(/data-slot="impact-notch"/g)).toHaveLength(days);
  });
});

describe("ImpactStairs", () => {
  it("writes a sum smaller that its column has no room for", () => {
    const sum = (value: number, incomplete = false) =>
      /data-slot="impact-total"[^>]*><div[^>]*>.*?data-slot="impact-amount" class="([^"]*)"/.exec(
        html(
          <ImpactStairs
            data={["2026-01-01", "2026-01-02"].map((at) => ({ at, value: value / 2, usual: 0 }))}
            events={[
              { at: "2026-01-01", label: "Eins", result: "moved" },
              { at: "2026-01-02", label: "Zwei", result: "moved", incomplete },
            ]}
            {...args}
            format={{ style: "currency", currency: "EUR" }}
          />,
        ),
      )![1];
    expect(sum(4300)).toContain("text-lg");
    expect(sum(4300, true)).toContain("text-lg");
    expect(sum(799990, true)).not.toContain("text-lg");
    expect(sum(88888888.89)).not.toContain("text-lg");
  });
});

describe("ImpactFan", () => {
  const day = (at: number) => new Date(Date.UTC(2026, 0, 1 + at)).toISOString().slice(0, 10);
  /** Days that are as usual, and events that brought their amounts on the days after each other. */
  const yearOf = (amounts: readonly number[], days: number) => ({
    data: Array.from({ length: amounts.length * days }, (_, at) => ({
      ...{ at: day(at), value: 100 + amounts[Math.floor(at / days)]! / days, usual: 100 },
    })),
    events: amounts.map((_, at) => ({
      ...{ at: day(at * days), to: day((at + 1) * days - 1), label: `Tag ${at + 1}` },
      result: "moved" as const,
    })),
  });

  it("counts those that share a place without „bis“ where rises and falls are among them", () => {
    const up = Array.from({ length: 12 }, (_, at) => 900 - at * 50);
    expect(text(<ImpactFan {...yearOf(up, 2)} {...args} />)).toContain("weitere, bis +450 €");
    const both = up.map((amount, at) => (at % 2 ? -amount : amount));
    const said = text(<ImpactFan {...yearOf(both, 2)} {...args} />);
    expect(said).toContain("3 weitere");
    expect(said).not.toContain("weitere, bis");
  });

  it("names the usual on a phone only where no line runs through its name", () => {
    const named = (amounts: readonly number[]) =>
      /data-slot="impact-usual" class="([^"]*)"/.exec(
        html(<ImpactFan {...yearOf(amounts, 4)} {...args} />),
      )?.[1];
    expect(named([2000, 1200])).toContain("-translate-y-full");
    // A small rise runs over the line: the name stands under it, and the days under that.
    expect(named([2000, 60])).toContain("pt-1.5");
    expect(html(<ImpactFan {...yearOf([2000, 60], 4)} {...args} />)).toContain("--aside:30px");
    expect(named([2000, 60, -140])).toBeUndefined();
  });

  it("has every count once for assistive tech in a narrow figure", () => {
    const markup = html(<ImpactFan {...years.year} {...args} />);
    const [mute] = markup.split("<ul");
    expect(mute).toContain('aria-hidden="true" class="touch-row relative');
    expect(mute!.match(/<button[^>]*>/g)!.every((tag) => tag.includes('tabindex="-1"'))).toBe(true);
  });

  it("leads from the end of the lit line to its count, not from the middle of all of them", () => {
    const [up, days] = [Array.from({ length: 12 }, (_, at) => 900 - at * 50), 2];
    const starts = (active?: string) =>
      [
        ...html(<ImpactFan {...yearOf(up, days)} {...args} active={active} />).matchAll(
          /<path d="M[\d.]+,([\d.]+)H1000"/g,
        ),
      ].map(([, y]) => Number(y));
    const [plain, lit] = [starts(), starts("11")];
    const moved = plain.flatMap((y, at) => (y === lit[at] ? [] : [lit[at]! - y]));
    // The last of the three brought 350, and all of them 400 in the middle.
    expect(moved).toHaveLength(1);
    expect(moved[0]).toBeCloseTo((50 / 900) * 1000, 0);
  });

  it("draws the days of hundreds of events", () => {
    const { data } = yearOf([0], 730);
    const events = Array.from({ length: 200 }, (_, at) => ({
      ...{ at: day(0), to: day(729), label: `Tag ${at}`, result: "chance" as const },
    }));
    expect(text(<ImpactFan data={data} events={events} {...args} />)).toContain("200 Ereignissen");
  });
});
