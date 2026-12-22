/**
 * Sample days for the chart stories: what a shop's mailboxes sent, and what became of it.
 */

import type { ChartDetail } from "@/internal/chart/details";

export type MailDay = {
  tag: string;
  gesendet: number;
  /** Who sent how much of it, the most first. Empty on a day nobody sent anything. */
  postfach: readonly (readonly [address: string, count: number])[];
  zurueck?: number;
  limit?: number;
};

const orders = "bestellungen@muehlbach.example";
const news = "newsletter@muehlbach.example";
const branch = "filiale-nord@muehlbach.example";
const invoices = "rechnungen@muehlbach.example";
const service = "kundenservice-ersatzteile@muehlbach.example";
const jobs = "bewerbungen@muehlbach.example";

const counted = (day: Omit<MailDay, "gesendet">): MailDay => ({
  ...day,
  gesendet: day.postfach.reduce((sum, [, count]) => sum + count, 0),
});

/**
 * Two weeks of mail and a day: two to six mailboxes a day, none on the two Sundays, a newsletter
 * on Wednesdays, and the fullest day in the middle, where a capture points.
 */
export const mailDays: readonly MailDay[] = [
  counted({
    tag: "2026-12-02",
    postfach: [
      [news, 640],
      [orders, 163],
      [branch, 41],
    ],
    zurueck: 9,
  }),
  counted({
    tag: "2026-12-03",
    postfach: [
      [orders, 158],
      [branch, 63],
      [invoices, 37],
    ],
  }),
  counted({
    tag: "2026-12-04",
    postfach: [
      [orders, 192],
      [invoices, 71],
      [branch, 58],
      [service, 22],
    ],
  }),
  counted({
    tag: "2026-12-05",
    postfach: [
      [orders, 96],
      [branch, 31],
    ],
  }),
  counted({ tag: "2026-12-06", postfach: [] }),
  counted({
    tag: "2026-12-07",
    postfach: [
      [orders, 184],
      [invoices, 66],
    ],
  }),
  counted({
    tag: "2026-12-08",
    postfach: [
      [orders, 203],
      [branch, 72],
      [invoices, 52],
      [service, 19],
    ],
  }),
  counted({
    tag: "2026-12-09",
    postfach: [
      [news, 655],
      [orders, 214],
      [branch, 88],
      [invoices, 57],
      [service, 34],
      [jobs, 6],
    ],
    zurueck: 23,
    limit: 118,
  }),
  counted({
    tag: "2026-12-10",
    postfach: [
      [orders, 221],
      [branch, 69],
      [invoices, 44],
    ],
  }),
  counted({
    tag: "2026-12-11",
    postfach: [
      [orders, 246],
      [branch, 81],
      [invoices, 78],
    ],
    zurueck: 2,
  }),
  counted({
    tag: "2026-12-12",
    postfach: [
      [orders, 132],
      [branch, 47],
    ],
  }),
  counted({ tag: "2026-12-13", postfach: [] }),
  counted({
    tag: "2026-12-14",
    postfach: [
      [orders, 239],
      [branch, 74],
      [invoices, 61],
    ],
  }),
  counted({
    tag: "2026-12-15",
    postfach: [
      [orders, 252],
      [branch, 93],
      [invoices, 49],
      [service, 28],
    ],
  }),
  counted({
    tag: "2026-12-16",
    postfach: [
      [news, 648],
      [orders, 268],
      [branch, 97],
      [invoices, 63],
      [service, 41],
      [jobs, 11],
    ],
    zurueck: 31,
    limit: 204,
  }),
];

/** What a day's readout says under its sum: the mailboxes, then what went wrong. */
export const mailDetails = ({ postfach, zurueck, limit }: MailDay): readonly ChartDetail[] => [
  ...postfach.map(([label, value]) => ({ label, value })),
  ...(zurueck ? [{ label: "Nicht zugestellt", value: zurueck, tone: "danger" as const }] : []),
  ...(limit
    ? [{ label: "Vom Tageslimit aufgehalten", value: limit, tone: "warning" as const }]
    : []),
];

/** The hand on day `index` of a chart's plot, for the `play` functions: a mouse or a finger. */
export function pointAtDay(
  plot: Element,
  index: number,
  { type = "pointermove", by = "mouse" }: { type?: string; by?: "mouse" | "touch" } = {},
): void {
  const box = plot.getBoundingClientRect();
  plot.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerId: by === "mouse" ? 1 : 7,
      pointerType: by,
      isPrimary: true,
      clientX: box.left + ((index + 0.5) / mailDays.length) * box.width,
      clientY: box.top + box.height * 0.7,
    }),
  );
}

/** Where the readout stands and how wide it is in each of the next `count` frames, in px. */
export async function readoutFrames(root: ParentNode, count: number) {
  const frames: { left: number; bottom: number; width: number }[] = [];
  for (let frame = 0; frame < count; frame++) {
    await new Promise(requestAnimationFrame);
    const box = root.querySelector('[data-slot="chart-readout"]')?.getBoundingClientRect();
    if (box) {
      frames.push({
        left: Math.round(box.left),
        bottom: Math.round(box.bottom),
        width: Math.round(box.width),
      });
    }
  }
  return frames;
}

/** Takes the mouse off a chart's plot. */
export function pointAway(plot: Element): void {
  plot.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse" }));
}

/** Scrolls `box` until `plot` lies under its sticky `bar`, and says what stands there on top. */
export async function onTopUnder(box: Element, plot: Element, bar: Element) {
  box.scrollTop += plot.getBoundingClientRect().top - bar.getBoundingClientRect().top + 20;
  await new Promise(requestAnimationFrame);
  const place = bar.getBoundingClientRect();
  return document.elementFromPoint(place.left + place.width / 2, place.top + place.height / 2);
}
