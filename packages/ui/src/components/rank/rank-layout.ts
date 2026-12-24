/**
 * Where the marks of a `Rank` stand, worked out without measuring anything. Server-safe, no hooks.
 *
 * Every length is kept twice from one definition: as CSS in `cqw` of the drawing, which holds at any
 * width, and as a number at one given width, by which marks are chosen and tested. What has room is
 * decided the same way (`Mark.room`), so a mark that would lie on another one is gone at exactly the
 * width where it would.
 */

import { share } from "@/internal/chart/scale";

export type RankSize = "sm" | "md" | "lg";

/** Where one stands: a place, past the end of the list, or nobody knows. */
export type RankPlace = number | "beyond" | null;

/** The best place within reach, or the stretch of places that is. */
export type RankReach = number | readonly [best: number, last: number];

/**
 * A length across the drawing: as CSS, and in px where the drawing is `width` wide. One made of px
 * alone `isFixed` and is written as px, as every length of the smallest size is, which has no
 * container to ask.
 */
export type Length = { css: string; at: (width: number) => number; isFixed?: true };

const px = (n: number): Length => ({
  css: `${Math.round(n * 100) / 100}px`,
  at: () => n,
  isFixed: true,
});
const container: Length = { css: "100cqw", at: (width) => width };

/** A length as a style takes it. */
export const cssOf = ({ css, isFixed }: Length) => (isFixed ? css : `calc(${css})`);

const made = (
  a: Length,
  b: Length,
  value: (a: number, b: number) => number,
  written: (a: string, b: string) => string,
): Length =>
  a.isFixed && b.isFixed
    ? px(value(a.at(0), b.at(0)))
    : { css: written(a.css, b.css), at: (width) => value(a.at(width), b.at(width)) };
export const plus = (a: Length, b: Length | number) =>
  made(
    a,
    typeof b === "number" ? px(b) : b,
    (n, m) => n + m,
    (n, m) => `(${n} + ${m})`,
  );
export const minus = (a: Length, b: Length) =>
  made(
    a,
    b,
    (n, m) => n - m,
    (n, m) => `(${n} - ${m})`,
  );
const smaller = (a: Length, b: Length) => made(a, b, Math.min, (n, m) => `min(${n}, ${m})`);
const larger = (a: Length, b: Length) => made(a, b, Math.max, (n, m) => `max(${n}, ${m})`);
const times = (a: Length, by: number): Length =>
  a.isFixed
    ? px(a.at(0) * by)
    : { css: `${a.css} * ${Math.round(by * 1e4) / 1e4}`, at: (width) => a.at(width) * by };

/** What each size is drawn with, in px. */
export const rankSizes = {
  lg: {
    /** Across: our disc, the ring of a place within reach, and the dot of any other. */
    disc: 14,
    ring: 12,
    stop: 6,
    /** The way: how thick, how far its head reaches back and to each side, how short at the least. */
    line: 2,
    head: 4,
    way: 9,
    /** What is left free: at each end of the way, beside a ring, and beside our disc before a dot. */
    gap: 3,
    near: 1.5,
    air: 6,
    /** From the last place of the list to our disc past its end; there the list is broken. */
    past: 69,
    /** How high the two strokes of the break are, and how far their middle stands from our disc's. */
    broken: { high: 12, back: 29 },
    /** The nearest two places are marked beside each other, before only the round ones are. */
    apart: 9.5,
    /** The narrowest it is meant for, by which the marks and the numbers are chosen. */
    least: 280,
    /** Down to here what has no room gives way, and a card on the smallest phone is that narrow. */
    floor: 220,
  },
  md: {
    disc: 12,
    ring: 10,
    stop: 4,
    line: 2,
    head: 4,
    way: 8,
    gap: 2.5,
    near: 2,
    air: 5,
    past: 60,
    broken: { high: 10, back: 24 },
    apart: 10,
    least: 230,
    floor: 200,
  },
  /** Always 125px wide: it stands in a column under others of its kind. */
  sm: {
    disc: 9,
    ring: 7,
    stop: 3,
    line: 1.5,
    head: 3,
    way: 6,
    gap: 1.5,
    near: 1,
    air: 2.5,
    past: 35,
    broken: { high: 7, back: 15 },
    apart: 6,
    least: 125,
    floor: 125,
  },
} as const;

/** The break: where its two strokes stand, how far they lean, and how wide that is, round ends and all. */
export function breakShape(size: RankSize) {
  const { line, broken } = rankSizes[size];
  const lean = broken.high * 0.35;
  const feet = [line / 2, line * 3] as const;
  return { feet, lean, width: feet[1] + lean + line / 2 };
}

/** The numbers of the scale, in px, and about how wide a digit and a separator are at that size. */
export const scaleNumber = { text: 12, digit: 8, separator: 4 };

/** What is still taken for enough room: less than anybody sees, more than a browser rounds by. */
export const NEARLY = 0.1;

/** Whether something has its room in a drawing `width` wide. `roomOf` asks the same in CSS. */
export const hasRoom = ({ room }: { room?: Length }, width: number) =>
  !room || room.at(width) >= -NEARLY;

/** Wider than any drawing: what has no room here never has. */
const WIDEST = 4000;

export type Mark = {
  place: number;
  kind: "stop" | "ring";
  /** Its middle. */
  at: Length;
  /** How large it is across, in px. */
  size: number;
  /** Not under 0 where it has room. Left out where it has room at any width it is meant for. */
  room?: Length;
};

/** The places of a `Rank` as they are drawn and said: whole, in order, and cut to what is above. */
export type Standing = {
  of: number;
  place: RankPlace;
  /** Past the last place there is, or that is shown. */
  isPast: boolean;
  reach: { best: number; last: number } | null;
};

/** How many decimals a place is written with: one, as a mean has it, unless a format says another. */
export const decimalsOf = (format?: Intl.NumberFormatOptions) =>
  format?.maximumFractionDigits ?? Math.max(1, format?.minimumFractionDigits ?? 0);

/** `decimals` as in `decimalsOf`: a 4,04 that is written as 4 is taken for it in all that is drawn. */
export function standingOf(
  place: RankPlace,
  of: number,
  reach?: RankReach | null,
  decimals = 1,
): Standing {
  const places = Number.isFinite(of) ? Math.max(1, Math.round(of)) : 1;
  const own =
    typeof place !== "number"
      ? place
      : Number.isFinite(place) && place >= 1
        ? Math.round(place * 10 ** decimals) / 10 ** decimals
        : null;
  const isPast = own === "beyond" || (own !== null && own > places);
  const standing = { of: places, place: own, isPast };
  const ends = reach == null ? [] : typeof reach === "number" ? [reach] : [...reach];
  if (own === null || ends.length === 0 || !ends.every(Number.isFinite))
    return { ...standing, reach: null };
  const best = Math.max(1, Math.round(Math.min(...ends)));
  // Within reach is only what lies above: of 1 to 6 the first two, where one stands third.
  const above = own === "beyond" ? Number.POSITIVE_INFINITY : Math.ceil(own) - 1;
  const last = Math.min(Math.round(Math.max(...ends)), above);
  return { ...standing, reach: last < best ? null : { best, last } };
}

const STEPS = [1, 5, 10, 25, 50, 100, 250, 500];

/**
 * The places that are marked on `length` px: each one while they stand `apart` px from each other,
 * else the round ones people count in (1, 5, 10, 15), and always the first and the last.
 */
export function markedPlaces(of: number, length: number, apart: number): number[] {
  if (of <= 1) return [1];
  const one = length / (of - 1);
  let step = STEPS.find((s) => s * one >= apart) ?? 1000;
  while (step * one < apart) step *= 10;
  const places = [1];
  for (let p = step === 1 ? 2 : step; p < of; p += step) places.push(p);
  // The last one is always there; a round one that would touch it is not.
  if (places.length > 1 && (of - places.at(-1)!) * one < apart) places.pop();
  if (places.length > 1 && (places[1]! - 1) * one < apart) places.splice(1, 1);
  return [...places, of];
}

export type RankLayout = {
  /**
   * What the drawing sets as custom properties, since the other lengths are written with them: where
   * the list begins, and where our disc stands.
   */
  properties: Record<string, string>;
  /** Our own disc. */
  own: Length;
  marks: Mark[];
  /**
   * The way up, from its tip at the nearest ring to its end at our disc, round ends and all. Past the
   * end of the list it is cut, and `tail` is the piece at our disc.
   */
  way: { from: Length; to: Length; room?: Length; tail?: { from: Length; to: Length } } | null;
  /** The signs of a broken axis: what follows is not the next place but one further on. */
  breaks: { at: Length; isOnWay: boolean }[];
  numbers: { place: number; at: Length; room?: Length }[];
  /** Where the words about the reach begin: at the edge of the first ring. */
  words: Length | null;
};

/** Everything a `Rank` draws, and where; nothing where nobody knows the place, which a word says. */
export function rankLayout(
  { of, place, isPast, reach }: Standing,
  size: RankSize,
): RankLayout | null {
  if (place === null) return null;
  const c = rankSizes[size];
  const isSmall = size === "sm";
  const full = isSmall ? px(c.least) : container;
  const properties: Record<string, string> = {};
  /** The same length, written once as a custom property of the drawing and read from there. */
  const named = (name: string, length: Length): Length => {
    if (length.isFixed) return length;
    properties[name] = cssOf(length);
    return { css: `var(${name})`, at: length.at };
  };
  const along = (p: number) => share(Math.min(p, of), [1, of]);
  const listed = place === "beyond" || isPast ? null : place;
  // A mean that rounds to the first or the last place may stand on it, no other one.
  const isFirst = listed !== null && Math.round(listed) <= 1;
  const isLast = listed !== null && Math.round(listed) >= of;

  // The list's ends lie in by the half of what stands there, so that its edge is the drawing's. In
  // a table every row keeps the same room, or a place would not stand in one line down the column,
  // and places that are all marked stand on whole px, or their dots bunch.
  const narrow = c.least - c.disc - c.past;
  const uneven = isSmall && narrow / (of - 1) >= c.apart && of > 1 ? narrow % (of - 1) : 0;
  const listEnd = plus(
    full,
    -(isPast || isSmall
      ? c.disc / 2 + c.past + uneven
      : Math.max(isLast ? c.disc / 2 : c.stop / 2, size === "lg" ? numberWidth(of) / 2 : 0)),
  );
  const start = named("--rank-start", isSmall ? px(c.disc / 2) : startAt());

  /**
   * Where the list begins: in by the half of what stands at its first place, and further in where a
   * ring or our disc stands so near to it that it would leave the drawing.
   */
  function startAt(): Length {
    const edge = px((reach?.best === 1 ? c.ring : c.stop) / 2);
    /** Where the list has to begin so that what stands at `p`, `half` wide, ends on the edge. */
    const beginFor = (p: number, half: number): Length => {
      const t = along(p);
      return t === 1 ? edge : times(plus(times(listEnd, -t), half), 1 / (1 - t));
    };
    return [
      ...(reach ? [beginFor(reach.best, c.ring / 2)] : []),
      ...(isFirst ? [beginFor(listed, c.disc / 2)] : []),
    ]
      .filter((begin) => begin.at(c.least) > edge.at(c.least))
      .reduce(larger, edge);
  }

  const x = (p: number): Length => {
    const t = along(p);
    if (t === 0) return start;
    return t === 1 ? listEnd : plus(times(start, 1 - t), times(listEnd, t));
  };

  const listLength = listEnd.at(c.least) - start.at(c.least);
  const one = of > 1 ? listLength / (of - 1) : listLength;
  const marked = markedPlaces(of, listLength, c.apart);

  // Both ends of the stretch within reach have a ring, and what is marked between them where whole
  // rings have room side by side. A stretch that begins past the end of the list has one ring there,
  // for its nearest place.
  const onList = reach && reach.best <= of ? { ...reach, last: Math.min(reach.last, of) } : null;
  const span = onList ? (onList.last - onList.best) * one : 0;
  const isClear = (a: number, b: number) => (b - a) * one >= c.ring + c.near - 0.01;
  const rings = onList
    ? [
        ...(span >= c.apart - 0.01 ? [onList.best] : []),
        ...(isClear(marked[1] ?? 1, marked[2] ?? 1)
          ? marked.filter((p) => isClear(onList.best, p) && isClear(p, onList.last))
          : []),
        onList.last,
      ]
    : [];
  // The two ends get smaller before they touch, by whole px all round: half of one hangs off the line.
  const tight = rings.length > 1 ? Math.max(0, c.ring + c.near - span) : 0;
  const ring = c.ring - 2 * Math.ceil(tight / 2);

  /** From our middle to that of a dot, which it never touches. */
  const toStop = c.disc / 2 + c.stop / 2 + c.air;
  /** And to that of the nearest ring, which stands whole beside it: covered in part it is not seen. */
  const toRing = (c.disc + ring) / 2 + c.near;

  // Our disc stands at its place, except where it would hide what tells that place: the ring we are
  // right behind, or the dot at either end, so that nobody takes 13 of 14 for the last.
  const own = ((): Length => {
    if (listed === null) return named("--rank-own", plus(full, -c.disc / 2));
    let at = x(listed);
    if (!isFirst) at = larger(at, plus(start, toStop));
    if (onList) at = larger(at, plus(x(onList.last), toRing));
    at = smaller(at, isLast ? listEnd : plus(listEnd, -toStop));
    return named("--rank-own", at);
  })();

  /** What a break takes up between two marks. */
  const withBreak = breakShape(size).width + c.gap * 2;

  /** Where a ring stands: at `at`, or further up, as far as the drawing goes, to be clear of `limit`. */
  const before = (at: Length, limit: Length) =>
    limit.at(c.floor) < at.at(c.floor) ? larger(px(ring / 2), smaller(at, limit)) : at;

  /**
   * The nearest ring. It gives way only between our disc and the end of the list. Past that end it
   * stands before a break of its own, since from 63 to 22 is no shorter a way than from 27 to 10.
   */
  const goal = ((): Length | null => {
    if (!reach) return null;
    if (!onList) return plus(own, -((c.disc + ring) / 2 + withBreak));
    return before(x(onList.last), plus(own, -toRing));
  })();

  /** The other end of the stretch, which gives way with the nearest ring and is never covered. */
  const firstRing =
    goal && rings.length > 1 ? before(x(rings[0]!), plus(goal, -(ring + c.near))) : goal;

  /** Something with the room it needs, or nothing where it never has it. */
  const withRoom = <T extends object>(one: T, room: Length): (T & { room?: Length })[] =>
    hasRoom({ room }, c.floor) ? [one] : hasRoom({ room }, WIDEST) ? [{ ...one, room }] : [];
  /** What is left between two points beyond `need` px. */
  const between = (a: Length, b: Length, need: number) => plus(minus(b, a), -need);

  const marks: Mark[] = [];
  if (goal && firstRing) {
    // In the narrowest card two of them may not fit before the drawing's edge: the nearest stays.
    if (rings.length > 1)
      marks.push(
        ...withRoom<Mark>(
          { place: rings[0]!, kind: "ring", at: firstRing, size: ring },
          between(firstRing, goal, ring + c.near),
        ),
      );
    for (const p of rings.slice(1, -1))
      marks.push(
        ...withRoom<Mark>(
          { place: p, kind: "ring", at: x(p), size: ring },
          between(x(p), goal, ring + c.near),
        ),
      );
    marks.push({ place: onList?.last ?? reach!.last, kind: "ring", at: goal, size: ring });
  }
  for (const p of marked) {
    // The places within reach have their rings, and those passed on the way are under it.
    const isBehind = listed !== null && p > listed;
    if (p === listed || (onList && p >= onList.best && !isBehind)) continue;
    const stop: Mark = { place: p, kind: "stop", at: x(p), size: c.stop };
    if (isBehind) marks.push(...withRoom(stop, between(own, stop.at, toStop)));
    else if (onList && firstRing)
      marks.push(...withRoom(stop, between(stop.at, firstRing, (ring + c.stop) / 2 + c.near)));
    else marks.push(...withRoom(stop, between(stop.at, own, toStop)));
  }

  const way = ((): RankLayout["way"] => {
    // Two breaks past the end leave none for an arrow: a head and no shaft is a "back" button.
    if (!goal || !onList) return null;
    const from = plus(goal, ring / 2 + c.gap);
    const to = plus(own, -(c.disc / 2 + c.gap));
    if (isPast) {
      const cut = plus(own, -c.broken.back);
      return {
        from,
        to: plus(cut, -withBreak / 2),
        tail: { from: plus(cut, withBreak / 2), to },
      };
    }
    // Where there is no room for an arrow between the two, the ring stands beside our disc.
    return withRoom({ from, to }, between(from, to, c.way))[0] ?? null;
  })();

  const breaks = ((): RankLayout["breaks"] => {
    if (!isPast) return [];
    if (!goal || onList) return [{ at: plus(own, -c.broken.back), isOnWay: goal !== null }];
    return [
      { at: plus(goal, -(ring + withBreak) / 2), isOnWay: false },
      { at: plus(own, -(c.disc + withBreak) / 2), isOnWay: true },
    ];
  })();

  const numbers = ((): RankLayout["numbers"] => {
    if (size !== "lg" || of <= 1) return [];
    const apart = of <= 10 ? 21 : Math.max(26, numberWidth(of) + 6);
    const numbered = markedPlaces(of, listLength, apart);
    // One that stands under our disc without being its place would read as its number, and two that
    // touch as one.
    const under =
      listed !== null && numbered.includes(listed)
        ? Math.max(c.disc, numberWidth(listed) + 4)
        : c.disc;
    return numbered.flatMap((p) => {
      const number = { place: p, at: x(p) };
      const isNamed = p === 1 || p === of || p === onList?.best || p === onList?.last;
      if (listed === null || of <= 10 || isNamed) return number;
      // Our own goes with our disc where that had to move.
      if (p === listed)
        return withRoom(
          { ...number, at: own },
          between(own, listEnd, (numberWidth(p) + numberWidth(of)) / 2 + 4),
        );
      const need = (numberWidth(p) + under) / 2;
      return withRoom(
        number,
        p < listed ? between(number.at, own, need) : between(own, number.at, need),
      );
    });
  })();

  return {
    properties,
    own,
    marks: marks.sort((a, b) => a.place - b.place),
    way,
    breaks,
    numbers,
    words: firstRing && plus(firstRing, -ring / 2),
  };
}

/** About how wide a number of the scale is written. */
const numberWidth = (n: number) => {
  const digits = String(n).length;
  const separators = Math.floor((digits - 1) / 3);
  return digits * scaleNumber.digit + separators * scaleNumber.separator;
};
