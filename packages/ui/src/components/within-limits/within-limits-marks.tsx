import type { ReactNode } from "react";

import { forcedBox } from "@/internal/chart/forced-colors";
import { lane } from "@/internal/chart/lane";
import { forcedInk } from "@/internal/forced-colors";
import { cn } from "@/lib/cn";

import {
  type Columns,
  isLeftOf,
  isSame,
  type Limits,
  type Place,
  placeOf,
  type Stood,
  type Verdict,
} from "./limits";

/** Good is what nobody has to look at: only what has left it wears a colour. */
export const verdictInk: Record<Verdict, string> = {
  good: "text-fg",
  fair: "text-warning",
  poor: "text-danger",
};

/**
 * The source a value is held against: a ring, wide enough for the disc of an equal one inside. As
 * every mark in px and not in rem, since what it keeps from a limit is.
 */
export const Ring = () => (
  <span
    aria-hidden
    className="block size-[14px] shrink-0 rounded-full border border-current forced-colors:border-[CanvasText]"
  />
);

/** The value that counts: a disc. */
export const Disc = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn("block size-[8px] shrink-0 rounded-full bg-current", forcedBox.text, className)}
  />
);

/** A value that is not final: the disc comes apart, as every line does that is still being counted. */
export const OpenDisc = () => (
  <svg
    width="10"
    height="10"
    viewBox="0 0 10 10"
    fill="none"
    aria-hidden
    className={cn("block shrink-0", forcedInk)}
  >
    <circle
      cx="5"
      cy="5"
      r="4.25"
      stroke="currentColor"
      strokeWidth="1.5"
      pathLength="24"
      strokeDasharray="2.4 1.6"
    />
  </svg>
);

/** The same for the ring, where it stands alone (`mark="ring"`): as wide and as thin as the ring. */
export const OpenRing = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 14 14"
    fill="none"
    aria-hidden
    className={cn("block shrink-0", forcedInk)}
  >
    <circle cx="7" cy="7" r="6.5" stroke="currentColor" pathLength="36" strokeDasharray="2.4 1.6" />
  </svg>
);

/** The scale ends here and the value does not. Quiet: how far past says the word beside it. */
export const PastArrow = ({ isLeft }: { isLeft: boolean }) => (
  <svg
    width="6"
    height="10"
    viewBox="0 0 6 10"
    fill="none"
    aria-hidden
    className={cn(
      "absolute top-1/2 -translate-y-1/2 text-fg-muted",
      forcedInk,
      isLeft ? "left-0 rotate-180" : "right-0",
    )}
  >
    <path
      d="M1 1.5 4.5 5 1 8.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const round = (value: number) => Math.round(value * 10000) / 10000;

export const percent = (share: number) => `${round(share * 100)}%`;

/** A place as a length from the plot's left edge, to stand inside a `calc()`. */
const lengthOf = ({ share, px }: Place) => `${percent(share)} + ${round(px)}px`;

/** Two values that are not the same never look it: their marks keep at least this distance, in px. */
const UNEQUAL = 2.5;
/** What the other mark keeps from one past the end: how far they are apart is not drawn, nor is it small. */
const APART = 18;

/** Whether `one` is the outer of two at the same end of the drawing: past it, and farther if both are. */
const isOuter = (one: Stood, two: Stood) =>
  one.beyond &&
  one.side === two.side &&
  (!two.beyond || one.value > two.value === (one.side === "over"));

/**
 * Where the ring and the disc of a row stand, as lengths, and whether the way between them is drawn.
 * They keep apart from each other unless they are equal, each on its own side.
 */
export function pairOf(
  other: Stood | null,
  value: Stood | null,
  limits: Limits,
  columns: Columns,
): { ring: string | null; disc: string | null; isJoined: boolean } {
  const ringAt = other && placeOf(other, limits, columns);
  const discAt = value && placeOf(value, limits, columns);
  const ring = ringAt && lengthOf(ringAt);
  const disc = discAt && lengthOf(discAt);
  if (!ringAt || !discAt || isSame(other.value, value.value))
    return { ring, disc, isJoined: false };

  /** `inner` no nearer to the end than `APART` before the mark that is past it. */
  const before = (inner: string | null, outer: string | null) =>
    isLeftOf(other, columns)
      ? `max(${inner}, ${outer} + ${APART}px)`
      : `min(${inner}, ${outer} - ${APART}px)`;
  const isJoined = !(other.beyond && value.beyond && other.side === value.side);
  if (isOuter(value, other)) return { ring: before(ring, disc), disc, isJoined };
  if (isOuter(other, value)) return { ring, disc: before(disc, ring), isJoined };

  const isRight =
    discAt.share > ringAt.share || (discAt.share === ringAt.share && discAt.px > ringAt.px);
  const apart = isRight
    ? `max(${disc}, ${ring} + ${UNEQUAL}px)`
    : `min(${disc}, ${ring} - ${UNEQUAL}px)`;
  return { ring, disc: apart, isJoined };
}

/** Half a ring; as far from the middle of an open disc there is 2px of air around it. */
const RADIUS = 7;

const glide = "spring-glide motion-reduce:transition-none";

/**
 * A mark with its middle at `at`, a length from the plot's left. It rides on a lane as wide as the
 * plot, which is moved by `translate`: a new value glides there without anything being laid out.
 */
export const Mark = ({
  at,
  className,
  children,
}: {
  at: string;
  className?: string;
  children: ReactNode;
}) => (
  <span
    className={cn(lane, "transition-[translate,color]", glide, className)}
    style={{ translate: `calc(${at} - 100%)` }}
  >
    <span className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2">{children}</span>
  </span>
);

/**
 * The way from the one source to the other, from the ring's edge to the disc. Dashed while open,
 * and then up to the edge of the disc, which is hollow.
 */
export const Between = ({ ring, disc, open }: { ring: string; disc: string; open: boolean }) => {
  const radius = open ? RADIUS : 0;
  return (
    <span
      className={cn(
        "absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-fg-muted/80 transition-[clip-path] forced-colors:border-[GrayText]",
        open && "border-dashed",
        glide,
      )}
      style={{
        clipPath: `inset(-1px calc(100% - max(${disc} - ${radius}px, ${ring} - ${RADIUS}px)) -1px min(${disc} + ${radius}px, ${ring} + ${RADIUS}px))`,
      }}
    />
  );
};
