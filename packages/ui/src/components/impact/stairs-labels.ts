/**
 * Where the chips of a stair and their words stand (`ImpactStairs`).
 *
 * A chip belongs at the level its event found: under the step of a rise and over that of a fall, so
 * the line between the two is as long as what the event brought. Its words stand beside it, clear of
 * the stair, of every other word and of every line down to another chip; where they don't fit there
 * the chip hangs a little further off. Words go to what brought the most: among many never to a
 * smaller one before a larger one, and where they run out a chip stands alone.
 *
 * Nobody measures the plot: a server draws the final picture. The places are worked out for each of a
 * few widths (`STAIR_TIERS`), of which a container query picks one (`impact.css`), always for the
 * narrowest plot of the tier: as a plot grows its days move apart and its words stay as long, so what
 * stands clear of another there stays clear of it.
 *
 * Pure and server-safe.
 */

import { MARK } from "@/internal/chart/mark-layout";

import { type Curve, curveAt } from "./stairs-shape";

/**
 * The least width of the whole figure in each tier, in px; `impact.css` has the same ones (a test
 * compares the two). From `NAMED` on, the steps carry words and the sum stands at the end of the
 * plot; under it the words are a list.
 */
export const STAIR_TIERS = [
  0, 340, 400, 480, 560, 660, 792, 860, 940, 1040, 1160, 1300, 1480,
] as const;
export const NAMED = STAIR_TIERS.indexOf(792);

/** The measures of a label, in px. */
export const LABEL = {
  chip: MARK.side,
  /** The two lines of words beside a chip. */
  tall: 36,
  /** From a chip to its words. */
  gap: 8,
  /** The least room between the stair and words, and between it and a chip. */
  clear: 8,
  seat: 4,
  /** A step this high carries a chip on its line; a lower one would be gone under it. */
  carries: 40,
  /**
   * How far one may reach over the plot; and how much further where a fall begins on the highest level
   * there is, whose words have their place over it. The plot then leaves that room, as it does under a
   * rise from the lowest level (`StairRoom`).
   */
  head: 20,
  more: 28,
  /**
   * How far one hangs off its own place before its line says more than its step does, and how far at
   * most: less among many, where one that hangs low seems to be the largest.
   */
  near: 24,
  most: { few: 72, many: 44 },
} as const;

/** The most that are given words: with more of them none is read, and the largest are what counts. */
const MOST = 8;

/** What a place costs: its distance from the chip's own, and what a reader has to put up with. */
const COST = {
  near: 0.8,
  far: 2.4,
  /** A line that runs beside the step of another, whose it would seem. */
  along: 50,
  /** The other side of the stair; words before their chip; words beside the sum. */
  turned: 60,
  before: 8,
  aside: 80,
  /** A chip on the line of its own step. */
  lapped: 6,
  /** The most the words of one more may cost, once the others stand. */
  last: 180,
  /**
   * An event without words, without a chip, with its chip alone on the other side. No words are worth
   * the chip of another: a step nobody can point at is one nobody can explain.
   */
  bare: 170,
  lost: 1000,
  bareTurned: 30,
} as const;

export type Box = { left: number; right: number; top: number; bottom: number };

/** An event to be labelled: its step, places across as shares of the plot and heights in px. */
export type LabelItem = Curve & {
  key: number;
  /** How wide its words are, in px. */
  long: number;
};

type StairLabel = {
  key: number;
  /** The middle of its chip, in px from the top of the plot. */
  y: number;
  /** Which side of its chip its words stand on; null where it has none. */
  side: "before" | "after" | null;
};

type LabelRoom = {
  /** The narrowest and the widest the plot is where these places hold. */
  width: number;
  widest: number;
  /** The highest and the lowest anything may reach, and the furthest a chip hangs off its own place. */
  ceiling: number;
  floor: number;
  most: number;
  /** How high the line of the usual lies; the notches on it stand over it where the stair hangs. */
  level: number;
  hangs: boolean;
  /** What stands beside the plot already: the sum of all, and what the line of the usual is. */
  taken: readonly Box[];
};

const meet = (a: Box, b: Box, apart: number) =>
  a.left - apart < b.right &&
  a.right + apart > b.left &&
  a.top - 4 < b.bottom &&
  a.bottom + 4 > b.top;

const HALF = LABEL.chip / 2;
const HAIR = 0.01;
/** How far the notches reach from the line of the usual, in px. */
const NOTCHES = 14;
/** How chips stand between words, where room is short, and where they are alone. */
const AMONG = { lap: 4, apart: 1 };
const ALONE = { lap: 0, apart: 6 };

const rises = ({ foot, found }: LabelItem) => foot <= found;

/** The line of the usual with its notches, which neither words nor chips lie on. */
const bandOf = ({ level, hangs }: Pick<LabelRoom, "level" | "hangs">) =>
  hangs
    ? { top: level - NOTCHES - 2, bottom: level + 2 }
    : { top: level - 2, bottom: level + NOTCHES + 2 };

/**
 * Where the chip of an event belongs: at the level it found, under a rise and over a fall. One that
 * began on the line of the usual stands on the stair's side of it.
 */
function seatOf(item: LabelItem, room: LabelRoom): number {
  const { found } = item;
  const { level, hangs } = room;
  const off = HALF + LABEL.seat;
  const y = found + (rises(item) ? off : -off);
  const band = bandOf(room);
  const half = LABEL.tall / 2;
  const onLine = y - half < band.bottom && y + half > band.top;
  if (!onLine || (hangs ? found < level - 1e-6 : found > level + 1e-6)) return y;
  return hangs ? band.bottom + half : band.top - half - 2;
}

/** The box of a chip and its words, and the line from the chip to the stair. */
export function boxesOf(
  { x, foot, found, long }: LabelItem,
  { y, side }: Pick<StairLabel, "y" | "side">,
  width: number,
): { box: Box; tie: Box } {
  const middle = x * width;
  const reach = side === null ? 0 : LABEL.gap + long;
  const high = side === null ? HALF : LABEL.tall / 2;
  return {
    box: {
      left: middle - HALF - (side === "before" ? reach : 0),
      right: middle + HALF + (side === "after" ? reach : 0),
      top: y - high,
      bottom: y + high,
    },
    tie: {
      left: middle - 1,
      right: middle + 1,
      top: Math.min(y, foot, found),
      bottom: Math.max(y, foot, found),
    },
  };
}

/** A place a label may have, clear of the stair and of all that stands there already. */
type Place = Omit<StairLabel, "key"> & {
  /** On the other side of the stair, with a line beside another's step, with words beside the sum. */
  turned: boolean;
  along: boolean;
  aside: boolean;
  cost: number;
  box: Box;
  tie: Box;
};
type Placed = Place & { item: LabelItem };

/** The highest and the lowest of something between two places. */
type Reach = { high: number; low: number };

/** Reads off the stair as it is drawn how high and how low it stands between two places, in px. */
function stairOf(items: readonly LabelItem[], { width, level }: LabelRoom) {
  const steps = items.toSorted((a, b) => a.start - b.start || a.x - b.x);
  return (left: number, right: number): Reach => {
    const [from, to] = [left / width, right / width];
    const reach = { high: Infinity, low: -Infinity };
    const add = (y: number) => {
      reach.high = Math.min(reach.high, y);
      reach.low = Math.max(reach.low, y);
    };
    let [end, on] = [-Infinity, level];
    for (const step of steps) {
      if (end < to && step.start > from) add(on);
      if (step.start < to && step.x > from) {
        add(curveAt(step, from));
        add(curveAt(step, to));
      }
      [end, on] = [step.x, step.foot];
    }
    if (end < to) add(on);
    return reach;
  };
}

type Stair = ReturnType<typeof stairOf>;

/**
 * The places for a chip, with words on one `side` of it or alone: off its seat up or down, clear of all
 * that stands already. `lap` is how far it may lie over the stair beside its step.
 */
function placesOf(
  item: LabelItem,
  side: StairLabel["side"],
  room: LabelRoom,
  stair: Stair,
  lap = 0,
): Place[] {
  const { width, widest, ceiling, floor, most, taken } = room;
  const [middle, start] = [item.x * width, item.start * width];
  const { left, right, bottom: half } = boxesOf(item, { y: 0, side }, width).box;
  // Words may reach past its end, over the column beside it, but not out of the figure.
  if (side !== null && (right > width + PLOT.side || (side === "before" && left < 0))) return [];
  const aside = side !== null && right > width + 4;

  /** The heights its middle can't have, each from one to another, looked up for every place. */
  const blocked: Reach[] = [];
  /** Keeps `near` px clear of something, over it or under it. */
  const keep = ({ high, low }: Reach, near: number) =>
    blocked.push({ high: high - near, low: low + near });

  const chip = HALF + LABEL.seat;
  const edge = HALF - lap + 2;
  // A hair off its ends: an upright step begins and ends in one place, and is neither side of itself.
  keep(stair(middle + HAIR, middle + edge), chip);
  if (start > middle - edge) keep(stair(middle - edge, start - HAIR), chip);
  const own = stair(Math.max(start, middle - edge) - HAIR, middle + HAIR);
  if (Math.abs(item.foot - item.found) < LABEL.carries) keep(own, chip);

  // Words stay as near to their chip while the plot grows, and a step beside it moves out under them.
  const reach = (HALF + LABEL.gap) * (width / widest) - 2;
  const line = LABEL.tall / 2 + LABEL.clear;
  const words =
    side === null
      ? undefined
      : side === "after"
        ? stair(middle + reach, right + 2)
        : stair(left - 2, middle - reach);
  if (words) keep(words, line);

  const band = bandOf(room);
  keep({ high: band.top, low: band.bottom }, half);
  // Words are kept well apart from what stands beside the plot: near by, they would be read as more of it.
  const apart = side === null ? 4 : 18;
  for (const other of taken)
    if (left - apart < other.right && right + apart > other.left)
      keep({ high: other.top, low: other.bottom }, half + 4);

  const seat = seatOf(item, room);
  // On the other side of the stair it hangs off the end of its step.
  const across = item.foot + (rises(item) ? -chip : chip);
  const [highest, lowest] = [ceiling + half, floor - half];
  /** Whether the stair goes on right beside its line, up from its step or down. */
  const sides = [stair(middle + 1, middle + 6)];
  if (start > middle - 6) sides.push(stair(middle - 6, start - HAIR));
  const [top, foot] = [Math.min(item.foot, item.found) - 6, Math.max(item.foot, item.found) + 6];
  const [up, down] = [sides.some(({ high }) => high < top), sides.some(({ low }) => low > foot)];
  const places: Place[] = [];
  const add = (y: number) => {
    if (y < highest || y > lowest) return;
    for (const { high, low } of blocked) if (y > high && y < low) return;
    const turned = (words ? y + line <= words.high : y + chip <= own.high) === rises(item);
    const away = Math.abs(y - (turned ? across : seat));
    if (away > most) return;
    // Beyond its own step its line has nothing beside it that it could be taken for.
    const along = y < item.foot && y < item.found ? up : y > item.foot && y > item.found && down;
    const cost =
      away * COST.near +
      Math.max(0, away - LABEL.near) * (COST.far - COST.near) +
      (along ? COST.along : 0) +
      (turned ? COST.turned : 0) +
      (side === "before" ? COST.before : 0) +
      (aside ? COST.aside : 0) +
      (y + chip > own.high && y - chip < own.low ? COST.lapped : 0);
    places.push({ y, side, turned, along, aside, cost, ...boxesOf(item, { y, side }, width) });
  };
  add(seat);
  const furthest = most + Math.abs(across - seat);
  for (let away = 2; away <= furthest; away += 2) {
    add(seat + away);
    add(seat - away);
  }
  return places;
}

const byCost = (places: readonly Place[]) => places.toSorted((a, b) => a.cost - b.cost);

type Places = ReadonlyMap<number, readonly Place[]>;

/** The words of `order`, each in the best place the ones before it leave; null where one has none. */
function inOrder(
  order: readonly LabelItem[],
  places: Places,
  others: readonly Placed[] = [],
): Placed[] | null {
  const laid: Placed[] = [];
  for (const item of order) {
    const standing = [...others, ...laid];
    const free = ({ box, tie }: Place) =>
      !standing.some(
        (other) =>
          meet(box, other.box, 8) ||
          meet(box, other.tie, 0) ||
          meet(tie, other.box, 0) ||
          meet(tie, other.tie, 6),
      );
    const best = places.get(item.key)!.find(free);
    if (!best) return null;
    laid.push({ ...best, item });
  }
  return laid;
}

/** The two places of a chip alone, clear of the stair on either side of it, the better one first. */
function alonePlaces(item: LabelItem, room: LabelRoom, stair: Stair, lap: number): Place[] {
  const places = byCost(placesOf(item, null, room, stair, lap));
  const own = places.find(({ turned }) => !turned);
  const other = places.find(({ turned }) => turned);
  // Better near its step on the other side than far off it on its own.
  const near = own && Math.abs(own.y - seatOf(item, room)) <= HALF;
  return (near ? [own, other] : [other, own])
    .filter((place) => place !== undefined)
    .toSorted((a, b) => Number(a.along) - Number(b.along));
}

/**
 * Chips alone, the largest first, each `apart` from the next in px; one that would stand on another
 * or on words is left out, its step stays.
 */
function bareChips(
  order: readonly LabelItem[],
  places: Places,
  width: number,
  apart: number,
  words: readonly Placed[] = [],
): Placed[] {
  const chips: Placed[] = [];
  const least = LABEL.chip + apart;
  for (const item of order) {
    const beside = chips.filter((chip) => Math.abs(chip.item.x - item.x) * width < least);
    const open = places
      .get(item.key)!
      .filter(
        (one) =>
          !words.some(({ box, tie }) => meet(one.box, box, 2) || meet(one.box, tie, 2)) &&
          !words.some(({ box }) => meet(one.tie, box, 0)) &&
          !beside.some(
            (chip) => Math.hypot((chip.item.x - item.x) * width, chip.y - one.y) < least,
          ),
      );
    // On the line of another only where it would have no place.
    const struck = (one: Place) =>
      beside.some((chip) => meet(one.box, chip.tie, 4) || meet(one.tie, chip.box, 4));
    const place = open.find((one) => !struck(one)) ?? open[0];
    if (place) chips.push({ ...place, item, along: place.along || struck(place) });
  }
  return chips;
}

/**
 * The chips of a stair, with their words if `named`. `items` come with the one that brought the most
 * first. The best of a few tries: short lines, every chip there and on its own side, and as many words
 * as that leaves room for; then the next largest, one by one, as long as its words find a place clear
 * of all that stands.
 */
function layLabels(items: readonly LabelItem[], room: LabelRoom, named: boolean): StairLabel[] {
  const plain = (labels: readonly Placed[]) =>
    labels.map(({ item, y, side }): StairLabel => ({ key: item.key, y, side }));
  const stair = stairOf(items, room);
  const { width } = room;
  const alone = (some: readonly LabelItem[], { lap }: typeof AMONG): Places =>
    new Map(some.map((item) => [item.key, alonePlaces(item, room, stair, lap)]));
  if (!named) {
    // Without words a crowd of chips would bury the stair: the largest have one, the list all.
    const some = items.slice(0, Math.max(MOST, Math.floor(width / 48)));
    const places = alone(some, ALONE);
    const lay = (order: readonly LabelItem[]) => bareChips(order, places, width, ALONE.apart);
    /** Those without a chip, or with a line beside the step or the chip of another. */
    const wronged = (chips: readonly Placed[]) =>
      some.filter((item) => !chips.some((chip) => chip.item === item && !chip.along));
    let chips = lay(some);
    for (let left = wronged(chips); left.length > 0;) {
      // Before the larger ones they may find better places, which then have others left.
      const next = lay([...left, ...some.filter((item) => !left.includes(item))]);
      const still = wronged(next);
      if (still.length >= left.length || next.length < chips.length) break;
      [chips, left] = [next, still];
    }
    return plain(chips);
  }
  const chips = alone(items, AMONG);
  // Among many of one kind the largest that went the other way is news, however small it is.
  const other = items.find((item) => rises(item) !== rises(items[0]!));
  const wanted = items.filter((item, at) => at < MOST || item === other);
  const places: Places = new Map(
    wanted.map((item) => [
      item.key,
      byCost((["after", "before"] as const).flatMap((side) => placesOf(item, side, room, stair))),
    ]),
  );
  /** The same where words beside the sum cost nothing: it is paid once, whoever stands there. */
  const free: Places = new Map(
    [...places].map(([key, own]) => [
      key,
      byCost(
        own.map((place) => (place.aside ? { ...place, cost: place.cost - COST.aside } : place)),
      ),
    ]),
  );
  let best: { labels: Placed[]; cost: number } = {
    labels: bareChips(items, chips, width, AMONG.apart),
    cost: Infinity,
  };
  // One whose words have no room even alone takes them from none of the others.
  const largest = items.slice(0, MOST).filter(({ key }) => places.get(key)!.length > 0);
  for (let count = largest.length; count > 0; count--) {
    const some = largest.slice(0, count);
    const rest = items.filter((item) => !some.includes(item));
    // From here on no try can be better than what is found already.
    if (rest.length * COST.bare >= best.cost) break;
    // Words run away from their chip to the right: laid from there, each stands clear of the next.
    const last = some.toSorted((a, b) => b.x - a.x);
    const beside = some.some(({ key }) => places.get(key)!.some(({ aside }) => aside));
    for (const from of beside ? [places, free] : [places]) {
      const orders = [last, some, last.toReversed()];
      for (let turn = 0; turn < orders.length && turn < 9; turn++) {
        const laid = inOrder(orders[turn]!, from);
        if (!laid) continue;
        const bare = bareChips(rest, chips, width, AMONG.apart, laid);
        const cost =
          laid.reduce((sum, own) => sum + own.cost, 0) +
          (from === free && laid.some(({ aside }) => aside) ? COST.aside : 0) +
          rest.length * COST.bare +
          (rest.length - bare.length) * COST.lost +
          bare.filter(({ turned }) => turned).length * COST.bareTurned;
        if (cost < best.cost) best = { labels: [...laid, ...bare], cost };
        // Whoever has the worst place goes first the next time.
        const worst = laid.toSorted((a, b) => b.cost - a.cost)[turn % Math.min(3, count)]!.item;
        orders.push([worst, ...orders[turn]!.filter((item) => item !== worst)]);
      }
    }
  }
  let { labels } = best;
  const hasWords = (item: LabelItem) =>
    labels.some((label) => label.item === item && label.side !== null);
  /** Gives an item words where they find a place clear of all that stands, or says that none is left. */
  const name = (item: LabelItem): boolean => {
    const standing = labels.filter((label) => label.item !== item);
    const [more] = inOrder([item], places, standing) ?? [];
    if (!more || more.cost > COST.last) return false;
    labels = [...standing, more];
    return true;
  };
  for (const item of largest.filter((own) => !hasWords(own)))
    // Of a few each may have words that finds room; among many a smaller one with words and a larger
    // one without would mislead.
    if (!name(item) && items.length > MOST) break;
  if (other && !hasWords(other)) name(other);
  return plain(labels);
}

/** The heights of the plot in px, by whether its steps carry words, and the room under a fall. */
export const PLOT = { narrow: 190, wide: 320, deep: 16, side: 172 } as const;

/** How wide a figure is thought to become at most, in px. */
const WIDEST = 2600;

/** How high a plot with words is: one step alone needs no hall. */
export const wideHeight = (steps: number): number => Math.min(PLOT.wide, 160 + steps * 40);

/** The sum of all beside the end of the stair, clear of the words at the line of the usual. */
export const sumTop = (end: number, level: number): number =>
  end <= level ? Math.min(end - 12, level - 52) : Math.max(end - 12, level + 12);

/** An event's places for every tier, by their place in `STAIR_TIERS`. */
export type StairPlaces = {
  /** The middle of its chip in px, or the end of its step where it has none. */
  ys: readonly number[];
  /** The tiers it has no chip in, has words in, and has them before its chip in. */
  lost: readonly number[];
  named: readonly number[];
  before: readonly number[];
};

/** What the plot leaves free over it and under it in every tier, in px, beside what it always does. */
export type StairRoom = { over: readonly number[]; under: readonly number[] };

/** Where the words of a chip end, over it and under it, in px. */
const reachOf = (labels: readonly StairLabel[]) => {
  const ys = labels.filter(({ side }) => side !== null).map(({ y }) => y);
  const half = LABEL.tall / 2;
  return { high: Math.min(...ys) - half, low: Math.max(...ys) + half };
};

/**
 * The labels of a plot with words, and how much more room they take over it or under it than it has. A
 * fall from the highest level has its words over that, and a rise from the lowest under it: there the
 * plot ends. It gets more room only where one of them would be without words, and they have a place
 * then.
 */
function withRoom(items: readonly LabelItem[], room: LabelRoom) {
  const labels = layLabels(items, room, true);
  const hasWords = (some: readonly StairLabel[], { key }: LabelItem) =>
    some.some((label) => label.key === key && label.side !== null);
  const [over, under] = [
    (y: number) => y - LABEL.tall / 2 < room.ceiling,
    (y: number) => y + LABEL.tall / 2 > room.floor,
  ];
  const cut = items.filter((item) => !hasWords(labels, item));
  const high = cut.filter((item) => over(seatOf(item, room)));
  const low = cut.filter((item) => under(seatOf(item, room)));
  if (high.length + low.length > 0) {
    const more = layLabels(
      items,
      {
        ...room,
        ceiling: room.ceiling - (high.length > 0 ? LABEL.more : 0),
        floor: room.floor + (low.length > 0 ? LABEL.more : 0),
      },
      true,
    );
    const words = (some: readonly StairLabel[]) => some.filter(({ side }) => side !== null).length;
    if (words(more) >= words(labels) && [...high, ...low].some((item) => hasWords(more, item))) {
      const reach = reachOf(more);
      return {
        labels: more,
        over: Math.max(0, room.ceiling - reach.high),
        under: Math.max(0, reach.low - room.floor),
      };
    }
  }
  return { labels, over: 0, under: 0 };
}

/**
 * Every event's places for every tier, in the order of `items`, which is that of the days, and the room
 * they take beside the plot. Their levels are shares of the plot, as is `level`, how high the line of
 * the usual lies.
 */
export function layTiers(
  items: readonly (LabelItem & { amount: number })[],
  level: number,
): { places: StairPlaces[]; room: StairRoom } {
  const largest = items.toSorted(
    (a, b) => Math.abs(b.amount) - Math.abs(a.amount) || a.key - b.key,
  );
  const dips = items.some(({ foot }) => foot > level + 1e-6);
  const inset = insetOf(items);
  const tiers = STAIR_TIERS.map((least, tier) => {
    const named = tier >= NAMED;
    const less = named ? PLOT.side : inset;
    const width = Math.max(280, least) - less;
    const height = named ? wideHeight(items.length) : PLOT.narrow;
    const usual = level * height;
    const end = sumTop((items.at(-1)?.foot ?? level) * height, usual);
    const beside = { left: width + 12, right: width + PLOT.side };
    const room: LabelRoom = {
      ...{ width, widest: (STAIR_TIERS[tier + 1] ?? WIDEST) - less },
      most: LABEL.most[items.length > MOST ? "many" : "few"],
      ...{ ceiling: -LABEL.head, floor: height + (dips ? PLOT.deep : -4) },
      ...{ level: usual, hangs: level < 0.5 },
      taken: named
        ? [
            // „wie üblich“, at the end of its line.
            { ...beside, top: usual - 8, bottom: usual + 8 },
            // The sum of all: there is none of one alone.
            ...(items.length > 1 ? [{ ...beside, top: end - 20, bottom: end + 60 }] : []),
          ]
        : [],
    };
    const drawn = largest.map((item) => ({
      ...item,
      ...{ foot: item.foot * height, found: item.found * height },
    }));
    const { labels, over, under } = named
      ? withRoom(drawn, room)
      : { labels: layLabels(drawn, room, false), over: 0, under: 0 };
    return { height, over, under, labels: new Map(labels.map((label) => [label.key, label])) };
  });
  const places = items.map(({ key, foot }) => {
    const own = tiers.map(({ labels }) => labels.get(key));
    const where = (is: (label: StairLabel | undefined) => boolean) =>
      own.flatMap((label, tier) => (is(label) ? tier : []));
    return {
      ys: own.map((label, tier) => Math.round((label?.y ?? foot * tiers[tier]!.height) * 10) / 10),
      lost: where((label) => label === undefined),
      named: where((label) => label !== undefined && label.side !== null),
      before: where((label) => label?.side === "before"),
    };
  });
  const px = (value: number) => Math.ceil(value);
  return {
    places,
    room: { over: tiers.map(({ over }) => px(over)), under: tiers.map(({ under }) => px(under)) },
  };
}

/** The room a plot without words leaves at its end, in px, where a chip would reach out over it. */
export const insetOf = (items: readonly Pick<LabelItem, "x">[]): number =>
  items.some(({ x }) => (1 - x) * 280 < HALF) ? HALF : 0;
