/**
 * Sample series for the chart stories: a small workshop's revenue and its website's visits.
 * Made from a seeded generator, so every capture draws the same lines.
 */

import type { SeriesColor } from "@/internal/chart/series-color";

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** `count` days that end on `last`, oldest first. */
function daysUntil(last: Date, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(last);
    date.setDate(date.getDate() - (count - 1 - index));
    return date;
  });
}

export type RevenueDay = { tag: string; umsatz: number; vormonat: number };

/** Revenue per day: quieter at weekends, rising over the month. */
export function revenueDays(count = 30, last = new Date(2026, 10, 20), seed = 7): RevenueDay[] {
  const random = seeded(seed);
  return daysUntil(last, count).map((date, index) => {
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const trend = 1 + (index / count) * 0.35;
    const umsatz = Math.round(((weekend ? 900 : 3200) + random() * 1800) * trend);
    const vormonat = Math.round(((weekend ? 800 : 2900) + random() * 1500) * 1.05);
    return { tag: iso(date), umsatz, vormonat };
  });
}

export type VisitsDay = {
  tag: string;
  direkt: number;
  suche: number;
  empfehlung: number;
  newsletter: number;
};

/** Visits per day by where they came from. */
export function visitDays(count = 30, last = new Date(2026, 10, 20), seed = 11): VisitsDay[] {
  const random = seeded(seed);
  return daysUntil(last, count).map((date, index) => {
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const lift = weekend ? 0.7 : 1;
    const wave = 1 + 0.15 * Math.sin(index / 3);
    return {
      tag: iso(date),
      direkt: Math.round((820 + random() * 160) * lift * wave),
      suche: Math.round((1240 + random() * 260 + index * 14) * lift),
      empfehlung: Math.round((410 + random() * 120) * lift),
      // The newsletter goes out on Tuesdays.
      newsletter: Math.round(date.getDay() === 2 ? 900 + random() * 200 : 120 + random() * 60),
    };
  });
}

export type CostDay = { tag: string; kosten: number };

/**
 * What a hosted service costs per day, in dollars. `most` is about the dearest day: under a
 * dollar for a month in which almost nothing ran, so the axis has to count in cents.
 */
export function costDays(
  most = 0.95,
  count = 30,
  last = new Date(2026, 10, 30),
  seed = 13,
): CostDay[] {
  const random = seeded(seed);
  return daysUntil(last, count).map((date, index) => {
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const wave = 0.55 + 0.3 * Math.sin(index / 4);
    const share = (weekend ? 0.25 : 1) * (wave + random() * 0.25);
    return { tag: iso(date), kosten: Math.round(Math.min(1, share) * most * 100) / 100 };
  });
}

export type ServiceCostDay = {
  tag: string;
  claude: number;
  supabase: number;
  cloudfront: number;
  sonstige: number;
};

/**
 * The paid services of the cost stories, dearest first, each with the series colour nearest
 * its own (Claude's clay is the amber, Supabase's green the green, CloudFront's purple the
 * indigo), and the remainder in the grey. The colour is the service's, not its place's.
 */
export const costServices = [
  { key: "claude", label: "Claude", color: 3 },
  { key: "supabase", label: "Supabase", color: 5 },
  { key: "cloudfront", label: "CloudFront", color: 1 },
  { key: "sonstige", label: "Sonstige", color: "muted" },
] as const satisfies readonly { key: keyof ServiceCostDay; label: string; color: SeriesColor }[];

/** What each service cost per day, in dollars: Claude on working days, the rest evenly. */
export function serviceCostDays(
  count = 14,
  last = new Date(2026, 10, 30),
  seed = 23,
): ServiceCostDay[] {
  const random = seeded(seed);
  const cents = (amount: number) => Math.round(amount * 100) / 100;
  return daysUntil(last, count).map((date, index) => {
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    return {
      tag: iso(date),
      claude: cents((weekend ? 1.5 : 7) + random() * (weekend ? 2 : 6) + index * 0.2),
      supabase: cents(1.8 + random() * 0.5),
      cloudfront: cents(1.1 + random() * 2.2 + (index === 9 ? 3.5 : 0)),
      sonstige: cents(0.5 + random() * 0.9),
    };
  });
}

export type RevenueMonth = { monat: string; umsatz: number; vorjahr: number };

/** Revenue per month over a year. */
export function revenueMonths(seed = 3): RevenueMonth[] {
  const random = seeded(seed);
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(2025, 11 + index, 1);
    const season = 1 + 0.25 * Math.sin(((date.getMonth() - 2) / 12) * 2 * Math.PI);
    return {
      monat: iso(date),
      umsatz: Math.round((62_000 + index * 2600 + random() * 9000) * season),
      vorjahr: Math.round((58_000 + random() * 8000) * season),
    };
  });
}

export type RequestHour = { stunde: number; anfragen: number; fehler: number };

/** API requests per hour over two days. */
export function requestHours(seed = 5): RequestHour[] {
  const random = seeded(seed);
  const start = new Date(2026, 10, 19, 0).getTime();
  return Array.from({ length: 48 }, (_, index) => {
    const hour = index % 24;
    const day = Math.max(0, Math.sin(((hour - 6) / 24) * 2 * Math.PI));
    return {
      stunde: start + index * 3_600_000,
      anfragen: Math.round(1200 + day * 5200 + random() * 600),
      fehler: Math.round(10 + day * 40 + random() * 25 + (index === 31 ? 260 : 0)),
    };
  });
}

/**
 * Orders per hour over 25 October 2026 in Berlin, the day the clocks go back: 25 hours, as
 * moments, from midnight on.
 */
export function ordersOnTheLongDay(): { stunde: number; bestellungen: number }[] {
  const random = seeded(29);
  const midnight = Date.parse("2026-10-24T22:00:00Z");
  return Array.from({ length: 25 }, (_, index) => ({
    stunde: midnight + index * 3_600_000,
    bestellungen: Math.round(
      4 + 22 * Math.max(0, Math.sin(((index - 7) / 18) * Math.PI)) + random() * 5,
    ),
  }));
}

export type FirstRevenueMonth = { monat: string; umsatz: number | null };

/**
 * Two years of months in which only the last one has a figure: the shop took its first
 * payment in November, so every month before it is a gap.
 */
export function firstRevenueMonths(): FirstRevenueMonth[] {
  return Array.from({ length: 24 }, (_, index) => ({
    monat: iso(new Date(2024, 11 + index, 1)),
    umsatz: index === 23 ? 4_860 : null,
  }));
}

export type GappedRevenueDay = { tag: string; umsatz: number | null };

/**
 * Revenue per day with the days the till sent nothing left out, so that three days stand
 * alone between gaps: the first, the tenth and the 23rd of the thirty.
 */
export function revenueDaysWithGaps(): GappedRevenueDay[] {
  const missing = new Set([1, 8, 10, 20, 21, 23]);
  return revenueDays().map((day, index) => ({
    tag: day.tag,
    umsatz: missing.has(index) ? null : day.umsatz,
  }));
}

/**
 * Revenue per day over the 31 days to the end of November, with the till offline on the 14th
 * and the 16th: the 15th stands alone between the two gaps, in the middle of the chart, where a
 * pointer put on the centre of the plot reaches it.
 */
export function revenueDaysWithAnOutage(): GappedRevenueDay[] {
  return revenueDays(31, new Date(2026, 10, 30)).map((day, index) => ({
    tag: day.tag,
    umsatz: index === 14 || index === 16 ? null : day.umsatz,
  }));
}

export type RatingWeek = { woche: string; bewertung: number };

/** The average rating of a workshop per week, in stars from one to five, over twelve weeks. */
export function ratingWeeks(): RatingWeek[] {
  const ratings = [4.1, 4.3, 3.9, 4.4, 4.2, 4.6, 4.5, 4.0, 4.4, 4.7, 4.5, 4.6];
  return ratings.map((bewertung, index) => ({
    woche: iso(new Date(2026, 8, 7 + index * 7)),
    bewertung,
  }));
}

export type RankDay = { tag: string; platz: number | null; vormonat: number };

/**
 * A bakery's place among the shops of its town, per day of November and of the month before: it
 * climbs from the twenties to the top five, and on the 9th no list was made.
 */
export function rankDays(): RankDay[] {
  const random = seeded(41);
  return daysUntil(new Date(2026, 10, 30), 30).map((date, index) => {
    const climbed = 21 * Math.exp(-index / 11) + (index > 19 ? 0 : 2);
    return {
      tag: iso(date),
      platz: index === 8 ? null : Math.max(1, Math.round(climbed + random() * 3)),
      vormonat: Math.round(20 + 2.5 * Math.sin(index / 4) + random() * 3),
    };
  });
}

export type ClickRateDay = { tag: string; klickrate: number | null; ruhig: boolean };

/** Where the 28 days of `clickRateDays` have nothing to measure, and where the source has no day. */
export const CLICK_RATE_QUIET = [5, 6, 12, 13, 21];
export const CLICK_RATE_NOT_HELD = [17, 18];

/**
 * A newsletter's click rate per day over the 28 days to 28 November: the share of the day's
 * readers who followed a link. On five days nobody opened it, so there is no rate to draw
 * though the day is known (`ruhig`); two days the source does not hold at all.
 */
export function clickRateDays(): ClickRateDay[] {
  const random = seeded(23);
  return daysUntil(new Date(2026, 10, 28), 28).map((date, index) => {
    const rate = 0.031 + 0.012 * Math.sin(index / 4) + random() * 0.014 + (index > 13 ? 0.009 : 0);
    const ruhig = CLICK_RATE_QUIET.includes(index);
    const held = !CLICK_RATE_NOT_HELD.includes(index);
    return {
      tag: iso(date),
      klickrate: ruhig || !held ? null : Math.round(rate * 1000) / 1000,
      ruhig,
    };
  });
}

export type SearchDay = { tag: string; impressionen: number; position: number; klicks: number };
export type LoadTimeDay = { tag: string; ladezeit: number };

/** The days the load time was not measured: the service that takes it was out. */
const NOT_MEASURED = new Set([12, 13, 14]);

/**
 * One website over the 30 days of November, from two sources: what a search engine counted, and how
 * long the start page took to load, which three days are missing of.
 */
export function websiteDays(seed = 31): { search: SearchDay[]; loadTime: LoadTimeDay[] } {
  const random = seeded(seed);
  const days = daysUntil(new Date(2026, 10, 30), 30);
  const search = days.map((date, index) => {
    const weekend = date.getDay() === 0 || date.getDay() === 6;
    const lift = index > 15 ? 1.45 : 1;
    const impressionen = Math.round((weekend ? 780 : 1120) * lift + random() * 260 + index * 9);
    const position = 14.2 - index * 0.16 - (index > 15 ? 1.8 : 0) + random() * 1.3;
    const rate = 0.031 + (index > 15 ? 0.012 : 0) + random() * 0.01;
    return {
      tag: iso(date),
      impressionen,
      position: Math.round(position * 10) / 10,
      klicks: Math.round(impressionen * rate),
    };
  });
  const loadTime = days.flatMap((date, index) =>
    NOT_MEASURED.has(index)
      ? []
      : [
          {
            tag: iso(date),
            ladezeit:
              Math.round(((index < 9 ? 1.6 : index < 23 ? 2.7 : 1.3) + random() * 0.4) * 100) / 100,
          },
        ],
  );
  return { search, loadTime };
}

export type ShopDay = { tag: string; suche: number; rang: number; klicks: number; tempo: number };

/** A shop's search over the 24 days round New Year, with no day missing. */
export function searchOverNewYear(seed = 5): ShopDay[] {
  const random = seeded(seed);
  return daysUntil(new Date(2027, 0, 11), 24).map((date) => ({
    tag: iso(date),
    suche: Math.round(420 + random() * 160),
    rang: Math.round((6 + random() * 3) * 10) / 10,
    klicks: Math.round(18 + random() * 14),
    tempo: Math.round((1.2 + random() * 0.6) * 10) / 10,
  }));
}
