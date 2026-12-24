import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { spokenText } from "@/internal/spoken-text";
import { LocaleProvider } from "@/locale/locale";

import { OfHundred, type OfHundredProps } from "./of-hundred";

const guests: OfHundredProps = {
  value: 301,
  of: 860,
  noun: "Gästen",
  says: "kamen mit dem Rad",
};
const parts = [
  { name: "mit einem Leihrad", value: 138 },
  { name: "mit dem eigenen", value: 163 },
] as const;

const returned = (inTime: number, late: number) =>
  [
    { name: "pünktlich", value: inTime },
    { name: "verspätet", value: late },
  ] as const;

const draw = (node: ReactNode) => renderToStaticMarkup(node);
/** The guests with something else about them; which props go together is for the types to say. */
const part = (props: Partial<OfHundredProps> = {}) => (
  <OfHundred {...({ ...guests, ...props } as OfHundredProps)} />
);
const spoken = (props: Partial<OfHundredProps>) => spokenText(draw(part(props)));

/** The text of a slot, as it is seen. */
function seen(html: string, slot: string): string | undefined {
  const at = html.indexOf(`data-slot="of-hundred-${slot}"`);
  if (at === -1) return undefined;
  const from = html.indexOf(">", at) + 1;
  const tag = /<(\w+)[^<]*$/.exec(html.slice(0, at))?.[1] ?? "";
  return html.slice(from, html.indexOf(`</${tag}>`, from)).replace(/<[^>]+>/g, "|");
}
const keys = (html: string) => (seen(html, "legend")?.match(/\d+/g) ?? []).join(" ");

describe("OfHundred, as it is read out", () => {
  it("is one piece of text, so nothing stops on the way through it", () => {
    const html = draw(part({ parts, rest: "anders", tooFew: false }));
    expect(html).toMatch(/<span class="sr-only[^>]*>35 von je 100[^<]*genau 301 von 860\.<\/span>/);
  });

  it("is one sentence with the rate, the real figures and the parts", () => {
    expect(spoken({ parts, rest: "anders" })).toBe(
      "35 von je 100 Gästen kamen mit dem Rad: 16 mit einem Leihrad, 19 mit dem eigenen; 65 anders; genau 301 von 860.",
    );
  });

  it("leaves out a rate where each mark is one thing", () => {
    expect(spoken({ value: 5, of: 9, noun: "Proben", says: "waren voll besetzt" })).toBe(
      "5 von 9 Proben waren voll besetzt.",
    );
  });

  it("says less than one of a hundred as one in so many", () => {
    expect(spoken({ value: 6, of: 2900 })).toBe(
      "1 von je 480 Gästen kamen mit dem Rad, genau 6 von 2.900.",
    );
  });

  it("says who is undecided, and what too few are", () => {
    const open = { name: "noch ohne Antwort", value: 431 };
    expect(spoken({ value: 2, of: 460, open, rest: "abgesagt", says: "kommen" })).toBe(
      "Unter 1 von je 100 Gästen kommen; 93 noch ohne Antwort, 6 abgesagt; genau 2 von 460.",
    );
    expect(spoken({ value: 2, of: 6, tooFew: true })).toBe(
      "2 von 6 Gästen kamen mit dem Rad. Zu wenige für eine Aussage.",
    );
    expect(spoken({ value: 2, of: 6, tooFew: "Erst ab 20 Gästen" })).toContain(
      "Erst ab 20 Gästen.",
    );
  });

  it("tells the parts of a value above its whole, and that it is no mistake", () => {
    const back = { noun: "Büchern", says: "kamen zurück" };
    expect(spoken({ ...back, value: 386, of: 340, parts: returned(301, 85), rest: "fehlen" })).toBe(
      "386 von 340 Büchern kamen zurück: 301 pünktlich, 85 verspätet; 46 mehr als 340.",
    );
    expect(spoken({ ...back, value: 7, of: 5 })).toBe(
      "7 von 5 Büchern kamen zurück, 2 mehr als 5.",
    );
    // Too many to draw, where the words are all there is.
    const html = draw(part({ ...back, value: 1480, of: 1210, parts: returned(1105, 375) }));
    expect(html).not.toContain("<svg");
    expect(seen(html, "legend")).toContain("1.105");
    expect(seen(html, "exact")).toBe("270 mehr als 1.210");
  });

  it("asks what nobody knows, in the caller's words", () => {
    expect(spoken({ value: null })).toBe(
      "Nicht bekanntWie viele von 860 Gästen kamen mit dem Rad?",
    );
    expect(spoken({ value: Number.NaN, unknown: "Nicht gefragt" })).toContain("Nicht gefragt");
    // Out of how many is not known either: no figure stands in the question.
    for (const of of [null, Number.NaN]) {
      expect(spoken({ of })).toBe("Nicht bekanntWie viele von den Gästen kamen mit dem Rad?");
    }
  });

  it("reads the caller's line, which stays outside the sentence", () => {
    expect(spoken({ note: "Gezählt am Eingang." })).toMatch(/860\.Gezählt am Eingang\.$/);
  });

  it("speaks the language of the interface", () => {
    const english = (props: Partial<OfHundredProps>) =>
      spokenText(
        draw(
          <LocaleProvider locale="en">
            {part({ value: 1301, of: 3718, noun: "guests", says: "came by bike", ...props })}
          </LocaleProvider>,
        ),
      );
    expect(english({})).toBe("35 of every 100 guests came by bike, exactly 1,301 of 3,718.");
    expect(english({ value: null })).toBe("Not knownHow many of 3,718 guests came by bike?");
    expect(english({ tooFew: true })).toContain("Too few to tell.");
    expect(english({ value: 3718, of: 3000 })).toContain("bike, 718 more than 3,000.");
  });
});

describe("OfHundred, as it is seen", () => {
  it("gives the verb the figure it stands beside, not the real one", () => {
    const says = { one: "wurde abgeholt", other: "wurden abgeholt" };
    expect(spoken({ value: 11, says })).toContain("1 von je 100 Gästen wurde abgeholt");
    expect(spoken({ value: 301, says })).toContain("35 von je 100 Gästen wurden abgeholt");
    expect(spoken({ value: null, says })).toContain("Wie viele von 860 Gästen wurden abgeholt?");
    // Less than one is several, as nought is.
    expect(spoken({ value: 0, says })).toContain("0 von 860 Gästen wurden abgeholt");
    const open = { name: "offen", value: 400 };
    expect(spoken({ value: 2, open, says })).toContain("Unter 1 von je 100 Gästen wurden");
  });

  it("has a line in its legend for what has a name, whose counts add up to the marks", () => {
    expect(keys(draw(<OfHundred {...guests} parts={parts} rest="anders" />))).toBe("16 19 65");
    expect(keys(draw(<OfHundred {...guests} parts={parts} />))).toBe("16 19");
    expect(keys(draw(<OfHundred {...guests} rest="anders" />))).toBe("65");
    expect(seen(draw(<OfHundred {...guests} />), "legend")).toBeUndefined();
  });

  it("has no legend for none, all and the one in so many, which the sentence says", () => {
    for (const value of [0, 860, 1]) {
      const html = draw(<OfHundred {...guests} value={value} rest="anders" />);
      expect(seen(html, "legend")).toBeUndefined();
      expect(seen(html, "exact")).toBeUndefined();
    }
  });

  it("names a part that is all of them", () => {
    const all = [
      { name: "im Abo", value: 0 },
      { name: "einzeln", value: 90 },
    ] as const;
    expect(spoken({ value: 90, of: 90, parts: all })).toContain(": 90 einzeln.");
  });

  it("writes amounts that cannot be without a figure nobody could count", () => {
    expect(spoken({ value: -3, open: { name: "offen", value: 90 }, rest: "nicht" })).toContain(
      "0 von je 100 Gästen kamen mit dem Rad; 10 offen, 90 nicht; genau 0 von 860.",
    );
  });

  it("leaves no room for a line that is not there", () => {
    const bare = draw(part({ value: 5, of: 9 }));
    for (const note of [undefined, null, false, ""]) {
      expect(draw(part({ value: 5, of: 9, note }))).toBe(bare);
    }
    expect(draw(part({ value: 5, of: 9, tooFew: "" }))).toBe(bare);
  });

  it("names the rings even where they are all there is", () => {
    const html = draw(
      part({ value: 0, open: { name: "noch ohne Antwort", value: 860 }, rest: "abgesagt" }),
    );
    expect(keys(html)).toBe("100");
    expect(seen(html, "exact")).toBe("genau 0 von 860");
  });

  it("gives a single mark no part, as it cannot be divided", () => {
    const few = [
      { name: "ohne Grund", value: 6 },
      { name: "mit Grund", value: 5 },
    ] as const;
    const html = draw(<OfHundred {...guests} value={11} parts={few} rest="abgeholt" />);
    expect(html).not.toContain("Grund");
    expect(keys(html)).toBe("99");
  });

  it("counts what is less than one of a hundred as such, not as a full one", () => {
    expect(seen(draw(part({ value: 859, rest: "anders" })), "legend")).toContain("unter 1");
    expect(spoken({ value: 859, rest: "anders" })).toBe(
      "99 von je 100 Gästen kamen mit dem Rad; unter 1 anders; genau 859 von 860.",
    );
    const uneven = [
      { name: "mit einem Tandem", value: 2 },
      { name: "allein", value: 299 },
    ] as const;
    const html = draw(part({ parts: uneven }));
    expect(spokenText(html)).toContain("unter 1 mit einem Tandem, 34 allein");
    expect(html).toMatch(/<path data-mark="lit"[^>]* stroke-width="6"/);
    expect(html).toMatch(/<path data-mark="later"[^>]* stroke-width="9"/);
  });

  it("draws the parts of a value above its whole, each mark one of the value", () => {
    const of = 9;
    const html = draw(part({ value: 14, of, parts: returned(8, 6) }));
    const discs = (kind: string) =>
      new RegExp(`<path data-mark="${kind}" d="([^"]*)"`).exec(html)?.[1]?.match(/M/g)?.length;
    expect([discs("lit"), discs("later"), discs("rest")]).toEqual([8, 6, undefined]);
    expect(keys(html)).toBe("8 6");
    // All of them and no more needs no such line.
    expect(seen(draw(part({ value: of, of })), "exact")).toBeUndefined();
  });

  it("leaves out parts that do not add up, and those of too few", () => {
    const short = [parts[0], { name: "mit dem eigenen", value: 100 }] as const;
    for (const html of [draw(part({ parts: short })), draw(part({ parts, tooFew: true }))]) {
      expect(html).not.toContain('data-mark="later"');
      expect(html).not.toContain("Leihrad");
    }
  });

  it("draws too few small and pale, and nothing else so", () => {
    const few = draw(<OfHundred {...guests} value={2} of={6} tooFew />);
    const enough = draw(<OfHundred {...guests} value={2} of={6} />);
    const lit = (html: string) => /<path data-mark="lit"[^>]*>/.exec(html)?.[0] ?? "";
    expect(lit(few)).toContain("stroke-fg-muted");
    expect(lit(few)).toContain('stroke-width="6"');
    expect(lit(enough)).not.toContain("stroke-fg-muted");
    expect(lit(enough)).toContain('stroke-width="9"');
  });

  it("has no picture where there is nothing to count", () => {
    for (const props of [{ value: null }, { value: 4, of: 26_000 }, { value: 0, of: 0 }]) {
      expect(draw(part(props))).not.toContain("<svg");
    }
  });

  it("hands what it does not know on to its element", () => {
    const html = draw(<OfHundred {...guests} id="bikes" className="mt-4" />);
    expect(html).toMatch(/^<div data-slot="of-hundred"[^>]* class="[^"]*mt-4"[^>]* id="bikes"/);
  });
});

describe("OfHundred, hidden", () => {
  const full = <OfHundred {...guests} parts={parts} rest="anders" masked />;

  it("shows neither a figure nor a mark, which could be counted", () => {
    const html = draw(full);
    expect(html).not.toContain("<svg");
    expect(spokenText(html)).toBe("AusgeblendetWie viele von den Gästen kamen mit dem Rad?");
    // Nothing of them in the markup either, not even hidden from sight.
    expect(html.replace(/class="[^"]*"/g, "")).not.toMatch(/301|860|35|138|163|Leihrad/);
  });

  it("follows the mask around it, and may stay open in it", () => {
    const within = (props: Partial<OfHundredProps>) =>
      draw(<MaskProvider masked>{part(props)}</MaskProvider>);
    expect(within({})).not.toContain("<svg");
    expect(within({ masked: false })).toContain("<svg");
  });

  it("still says what is not known, which hides nothing", () => {
    expect(spoken({ value: null, masked: true })).toContain("Nicht bekannt");
  });
});
