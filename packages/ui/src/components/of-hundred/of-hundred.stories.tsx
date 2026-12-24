import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect } from "storybook/test";

import { Card, CardBar } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";

import { OfHundred, type OfHundredProps } from "./of-hundred";

const meta = {
  title: "Components/OfHundred",
  component: OfHundred,
  parameters: { layout: "padded", visual: { viewport: { width: 440, height: 240 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

// Every figure here is invented: an evening in a hall, a course, an invitation, a delivery.

const bikes: OfHundredProps = {
  value: 301,
  of: 860,
  noun: "Gästen",
  says: "kamen mit dem Rad",
  parts: [
    { name: "mit einem Leihrad", value: 138 },
    { name: "mit dem eigenen", value: 163 },
  ],
  rest: "anders",
};

const unclaimed: OfHundredProps = {
  value: 11,
  of: 860,
  noun: "Karten",
  says: { one: "wurde nicht abgeholt", other: "wurden nicht abgeholt" },
};

const rehearsals: OfHundredProps = {
  value: 5,
  of: 9,
  noun: "Proben",
  says: "waren voll besetzt",
};

const byTrain: OfHundredProps = {
  value: null,
  of: 860,
  noun: "Gästen",
  says: "kamen mit dem Zug",
  note: "Danach wurde beim Konzert nicht gefragt.",
};

const invited: OfHundredProps = {
  value: 179,
  of: 460,
  noun: "Eingeladenen",
  says: "haben zugesagt",
  open: { name: "noch ohne Antwort", value: 120 },
  rest: "abgesagt",
  note: "Antworten sind bis zum 3.\u00a0Mai möglich.",
};

const hardlyAny: OfHundredProps = {
  ...invited,
  value: 2,
  open: { name: "noch ohne Antwort", value: 431 },
};

const tickets = (subscribed: number, single: number): OfHundredProps["parts"] => [
  { name: "im Abo", value: subscribed },
  { name: "einzeln", value: single },
];

const seats: OfHundredProps = {
  value: 64,
  of: 88,
  noun: "Plätzen",
  says: "sind verkauft",
  parts: tickets(22, 42),
  rest: "frei",
};

const damaged: OfHundredProps = {
  value: 6,
  of: 2900,
  noun: "Paletten",
  says: { one: "kam beschädigt an", other: "kamen beschädigt an" },
};

const returned = (inTime: number, late: number): OfHundredProps["parts"] => [
  { name: "pünktlich", value: inTime },
  { name: "verspätet", value: late },
];

/** Several, each on a card of its own. */
function Cards({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] items-start gap-5">
      {children}
    </div>
  );
}

const card = (props: OfHundredProps) => (
  <Card className="p-5">
    <OfHundred {...props} />
  </Card>
);

/** A hundred marks for all the guests, those who came by bike in two parts, the real figures below. */
export const Default: Story = {
  render: () => <OfHundred {...bikes} />,
};

/** Four figures of one evening. The pictures are of one width, so the words beside them line up. */
export const InACard: Story = {
  name: "In a card",
  parameters: { visual: { viewport: { width: 860, height: 520 } } },
  render: () => (
    <Card>
      <CardBar>
        <Heading level={2} size="label">
          Das Herbstkonzert
        </Heading>
      </CardBar>
      <div className="grid sm:grid-cols-2">
        {[bikes, byTrain, unclaimed, rehearsals].map((props) => (
          <div
            key={`${props.noun}-${props.value}`}
            className="border-t border-hairline p-5 first:border-t-0 sm:even:border-s sm:nth-2:border-t-0"
          >
            <OfHundred {...props} />
          </div>
        ))}
      </div>
    </Card>
  ),
};

/** The same on a phone. */
export const Phone: Story = {
  ...InACard,
  parameters: { visual: { viewport: { width: 390, height: 860 } } },
};

/** Up to a hundred things, each mark is one of them, and the sentence says the real figures. */
export const RealThings: Story = {
  name: "Real things",
  parameters: { visual: { viewport: { width: 780, height: 420 } } },
  render: () => (
    <Cards>
      {card(seats)}
      {card({ value: 5, of: 48, noun: "Stühlen", says: "wackeln" })}
      {card({ value: 8, of: 11, noun: "Plätzen", says: "im Töpferkurs sind belegt" })}
      {card({ value: 7, of: 23, noun: "Fahrrädern", says: "brauchen neue Bremsen" })}
    </Cards>
  ),
};

/** Less than one of a hundred is one in so many. Rarer than one in a thousand has no picture. */
export const Rare: Story = {
  parameters: { visual: { viewport: { width: 780, height: 420 } } },
  render: () => (
    <Cards>
      {card(unclaimed)}
      {card(damaged)}
      {card({ ...unclaimed, value: 1 })}
      {card({ ...damaged, value: 4, of: 26_000 })}
    </Cards>
  ),
};

/**
 * None and all are said and drawn as they are, a mark for each: there is nothing to scale. Nearly
 * all is never all, and what is missing is not told as a full one of a hundred.
 */
export const NoneAndAll: Story = {
  name: "None and all",
  parameters: { visual: { viewport: { width: 780, height: 460 } } },
  render: () => (
    <Cards>
      {card({ value: 0, of: 315, noun: "Prüfungen", says: "wurden wiederholt" })}
      {card({ value: 620, of: 620, noun: "Plätzen", says: "sind vergeben", rest: "frei" })}
      {card({
        value: 857,
        of: 860,
        noun: "Karten",
        says: "wurden abgeholt",
        rest: "nicht abgeholt",
      })}
    </Cards>
  ),
};

/** Those who have not decided yet are dashed rings: neither yes nor no. At first that is all. */
export const StillOpen: Story = {
  name: "Still open",
  parameters: { visual: { viewport: { width: 780, height: 560 } } },
  render: () => (
    <Cards>
      {card(invited)}
      {card(hardlyAny)}
      {card({ ...invited, value: 0, open: { name: "noch ohne Antwort", value: 460 } })}
    </Cards>
  ),
};

/** Several at once: four kinds of mark, all of many in two parts, and too few of either size. */
export const Mixed: Story = {
  parameters: { visual: { viewport: { width: 780, height: 560 } } },
  render: () => (
    <Cards>
      {card({
        ...invited,
        parts: [
          { name: "allein", value: 71 },
          { name: "zu zweit", value: 108 },
        ],
      })}
      {card({
        value: 2,
        of: 7,
        noun: "Angeboten",
        says: "sind angenommen",
        open: { name: "noch offen", value: 4 },
        rest: "abgelehnt",
        tooFew: true,
      })}
      {card({
        ...seats,
        value: 620,
        of: 620,
        parts: tickets(401, 219),
      })}
      {card({
        value: 1,
        of: 240,
        noun: "Kunden",
        says: { one: "hat gekündigt", other: "haben gekündigt" },
        tooFew: "Erst nach einem Jahr zu beurteilen",
      })}
    </Cards>
  ),
};

/** Too few to conclude anything from, and not known at all. */
export const TooFewAndUnknown: Story = {
  name: "Too few and unknown",
  parameters: { visual: { viewport: { width: 780, height: 200 } } },
  render: () => (
    <Cards>
      {card({ value: 2, of: 6, noun: "Angeboten", says: "sind angenommen", tooFew: true })}
      {card(byTrain)}
    </Cards>
  ),
};

/**
 * The two parts from the largest mark to the smallest: the second is paler than the first and far
 * larger than what does not count, on every ground, so the two are told apart without the legend.
 */
export const TwoParts: Story = {
  name: "Two parts",
  parameters: { visual: { viewport: { width: 780, height: 460 } } },
  render: () => (
    <Cards>
      {card(bikes)}
      {card({
        value: 14,
        of: 23,
        noun: "Fahrrädern",
        says: "sind repariert",
        parts: [
          { name: "in der Werkstatt", value: 9 },
          { name: "von den Eltern", value: 5 },
        ],
      })}
      {card({ ...seats, value: 315, of: 315, parts: tickets(208, 107) })}
      {card({ ...seats, value: 960, of: 960, parts: tickets(590, 370) })}
    </Cards>
  ),
};

/**
 * More than the whole: more came back in a month than was lent in it. Every mark is one that came
 * back, so its parts are still told, and a line says how many more they are.
 */
export const MoreThanAll: Story = {
  name: "More than all",
  parameters: { visual: { viewport: { width: 780, height: 520 } } },
  render: () => (
    <Cards>
      {card({
        value: 386,
        of: 340,
        noun: "Büchern",
        says: "kamen im Januar zurück",
        parts: returned(301, 85),
        note: "Auch solche, die im Dezember ausgeliehen wurden.",
      })}
      {card({
        value: 14,
        of: 9,
        noun: "Leihrädern",
        says: "kamen am Montag zurück",
        parts: returned(8, 6),
      })}
      {card({
        value: 1480,
        of: 1210,
        noun: "Büchern",
        says: "kamen im ganzen Jahr zurück",
        parts: returned(1105, 375),
      })}
      {card({ value: 7, of: 5, noun: "Schlüsseln", says: "wurden heute abgegeben" })}
    </Cards>
  ),
};

/** For the one figure a view is about. */
export const Large: Story = {
  parameters: { visual: { viewport: { width: 640, height: 300 } } },
  render: () => <OfHundred {...seats} size="lg" />,
};

const long: OfHundredProps = {
  value: 143,
  of: 750,
  noun: "Reisekosten\u00adabrechnungen",
  says: "kamen unvollständig an und wurden zurückgegeben",
  parts: [
    { name: "ohne die Rechnung des Hotels am zweiten Reisetag", value: 98 },
    { name: "ohne Unterschrift", value: 45 },
  ],
  rest: "vollständig",
};

/** A long sentence breaks between its words, and a compound at its soft hyphen. */
export const LongWords: Story = {
  name: "Long words",
  parameters: { visual: { viewport: { width: 390, height: 440 } } },
  render: () => card(long),
};

/** A privacy mode hides the figures, and the marks with them, since they can be counted. */
export const Hidden: Story = {
  parameters: { visual: { viewport: { width: 440, height: 120 } } },
  render: () => <OfHundred {...bikes} masked />,
};

/** Where it stands: beside each other, over each other, and nothing past its box. */
export const Placing: Story = {
  tags: ["!autodocs"],
  render: () => (
    <div>
      {[bikes, rehearsals, hardlyAny, long].flatMap((props) =>
        [120, 240, 288, 344, 420].map((width) => (
          <div key={`${props.noun}-${width}`} data-width={width} style={{ width }} className="mb-6">
            <OfHundred {...props} />
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvasElement }) => {
    let start: number | undefined;
    for (const box of canvasElement.querySelectorAll<HTMLElement>("[data-width]")) {
      const width = Number(box.dataset.width);
      const part = box.querySelector<HTMLElement>("[data-slot=of-hundred]")!;
      const picture = part.querySelector("[data-slot=of-hundred-picture]")!;
      const sentence = part.querySelector("[data-slot=of-hundred-sentence]")!;
      const [boxed, drawn, said] = [part, picture, sentence].map((element) =>
        element.getBoundingClientRect(),
      ) as [DOMRect, DOMRect, DOMRect];
      const beside = said.left > drawn.right;
      await expect(beside).toBe(width >= 288);
      await expect(part.scrollWidth).toBeLessThanOrEqual(width);
      await expect(sentence.scrollWidth).toBeLessThanOrEqual(sentence.clientWidth);
      await expect(drawn.right).toBeLessThanOrEqual(boxed.right);
      // The first row stands on the middle of the first line, and the words of all on one line.
      if (beside) {
        const line = parseFloat(getComputedStyle(sentence).lineHeight);
        // A disc is a line without length, so its box is the middle of the first row.
        const row = picture.querySelector("path[data-mark=lit]")!.getBoundingClientRect().top;
        await expect(Math.abs(row - (said.top + line / 2))).toBeLessThanOrEqual(3);
        start ??= said.left - boxed.left;
        await expect(said.left - boxed.left).toBe(start);
      }
    }
  },
};
