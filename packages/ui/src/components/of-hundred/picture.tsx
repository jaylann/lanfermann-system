import { forcedStroke } from "@/internal/chart/forced-colors";
import { cn } from "@/lib/cn";

import type { MarkKind, MarkRun } from "./share";

/** The marks of one size, in px of a text of 16px; drawn in rem, so they grow with the words. */
type Scale = {
  /** From one mark to the next, and the radius of one that counts. */
  pitch: number;
  r: number;
  /** The radius of one that does not count, and of one that counts and is not a full one. */
  rest: number;
  small: number;
};

type Radii = Omit<Scale, "pitch">;

export type PictureSize = "md" | "lg";

const scales: Record<PictureSize, Scale> = {
  md: { pitch: 14, r: 4.5, rest: 1.5, small: 3 },
  lg: { pitch: 20, r: 6.5, rest: 2, small: 4.5 },
};

/** What sets the first row on the middle of the line beside it, by the radius of a full mark. */
const margins: Record<PictureSize, string> = { md: "my-2.5", lg: "my-3.5" };

const ACROSS = 10;

/** As wide whatever it holds, so the words beside several of them start on one line. */
const wideOf = ({ pitch, r }: Scale) => (ACROSS - 1) * pitch + 2 * r;

const rem = (px: number) => `${px / 16}rem`;

/**
 * What a mark is drawn with. The second part stays close to the first, since both count: at half
 * the ink the eye took the first part alone for the figure. It is paler by `opacity`, never by the
 * colour's own: WebKit paints the cap of a line without length twice, which made it as strong.
 */
const strokes: Record<"lit" | "later" | "few" | "open" | "rest", string> = {
  lit: cn("stroke-fg", forcedStroke.text),
  later: cn("stroke-fg opacity-70", forcedStroke.text),
  few: cn("stroke-fg-muted", forcedStroke.text),
  open: cn("stroke-fg-muted", forcedStroke.text),
  rest: cn("stroke-line", forcedStroke.quiet),
};

const countOf = (runs: readonly MarkRun[]) => runs.reduce((all, run) => all + run.count, 0);

type Place = readonly [x: number, y: number];

/** Discs as one line that never moves: each is a round cap. */
const discs = (places: readonly Place[]) => places.map(([x, y]) => `M${x} ${y}h0`).join("");

/** Rings, each a line of its own, so the dashes of every one begin anew. */
const rings = (places: readonly Place[], r: number) =>
  places
    .map(([x, y]) => `M${x + r} ${y}a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0`)
    .join("");

type MarksProps = {
  kind: MarkKind;
  /** Whether it is less than the one it stands for: a disc is small then. */
  trace?: boolean;
  /** Whether those that count are too few to conclude anything from: small, and pale. */
  few: boolean;
};

/** All marks of one kind, as one path. */
function Marks({
  kind,
  trace = false,
  few,
  places,
  scale,
}: MarksProps & { places: readonly Place[]; scale: Radii }) {
  if (kind === "open") {
    // A dashed ring on the disc's edge: the place is there, and what goes into it is not decided.
    const r = scale.r - 0.5;
    const dash = (2 * Math.PI * r) / 5;
    return (
      <path
        data-mark={kind}
        d={rings(places, r)}
        strokeDasharray={`${dash * 0.6} ${dash * 0.4}`}
        className={cn("fill-none", strokes.open)}
      />
    );
  }
  const radius = kind === "rest" ? scale.rest : few || trace ? scale.small : scale.r;
  return (
    <path
      data-mark={kind}
      d={discs(places)}
      strokeWidth={2 * radius}
      strokeLinecap="round"
      className={cn("fill-none", strokes[few && kind !== "rest" ? "few" : kind])}
    />
  );
}

/** Where the marks stand: how many in a row, and how far apart. */
export function gridOf(count: number, size: PictureSize) {
  const scale = scales[size];
  const wide = wideOf(scale);
  if (count > ACROSS * ACROSS) {
    // As close to a square as they come, and as fine as it takes to stand in the same room. Whole
    // pixels, so no two gaps differ.
    const across = Math.ceil(Math.sqrt(count));
    const pitch = Math.floor(wide / across);
    return { across, pitch, start: Math.min(scale.r, pitch / 2) };
  }
  // Rows of ten, so a row is ten and the square a hundred. One or two more than ten move a little
  // closer: a row of its own for one of them looked like a slip.
  const across = count === 11 || count === 12 ? count : ACROSS;
  return { across, pitch: Math.floor((wide - 2 * scale.r) / (across - 1)), start: scale.r };
}

/**
 * The marks as these are drawn, in the picture and as its keys: finer where they are more than a
 * hundred, and none ever larger than one of a hundred.
 */
function radiiOf(runs: readonly MarkRun[], size: PictureSize): Radii {
  const scale = scales[size];
  const count = countOf(runs);
  if (count <= ACROSS * ACROSS) return scale;
  const { pitch } = gridOf(count, size);
  // One disc alone fills its place, so it is found; many keep a fifth of it as their distance, a
  // pixel at least. With more they looked like points, and a second part like what does not count.
  const alone = runs.every((run) => run.kind === "rest" || run.count === 1);
  const r = Math.min(scale.r, alone ? pitch / 2 : Math.min(pitch / 2.5, (pitch - 1) / 2));
  return {
    r,
    small: Math.min(scale.small, r),
    // Never under 2px across, or a point is gone on a screen of single pixels.
    rest: Math.min(scale.rest, Math.max(1, pitch / 6)),
  };
}

/** The marks: decoration, as the sentence beside them says what they show. */
export function Picture({
  runs,
  size,
  few,
}: {
  runs: readonly MarkRun[];
  size: PictureSize;
  few: boolean;
}) {
  const scale = radiiOf(runs, size);
  const count = countOf(runs);
  const { across, pitch, start } = gridOf(count, size);
  const wide = wideOf(scales[size]);
  const tall = (Math.ceil(count / across) - 1) * pitch + 2 * start;
  // Finer marks begin where full ones would, with their first row on the middle of the first line.
  const above = Math.floor(scales[size].r - start);
  const places = Array.from({ length: count }, (_, at): Place => [
    (at % across) * pitch + start,
    Math.floor(at / across) * pitch + start,
  ]);
  return (
    <svg
      data-slot="of-hundred-picture"
      aria-hidden
      viewBox={`0 ${-above} ${wide} ${tall + above}`}
      style={{ width: rem(wide) }}
      // As high as its marks make it, not as the words beside it, and smaller where the place is
      // narrower than the picture.
      className={cn("block h-auto max-w-full shrink-0 self-start overflow-visible", margins[size])}
    >
      {runs.map(({ kind, count: many, trace }, index) => {
        const from = countOf(runs.slice(0, index));
        return (
          <Marks
            key={kind}
            kind={kind}
            trace={trace}
            few={few}
            places={places.slice(from, from + many)}
            scale={scale}
          />
        );
      })}
    </svg>
  );
}

/** The very mark of a picture, before its words in the legend. Each takes the room of a full one. */
export function MarkKey({
  runs,
  size,
  ...mark
}: MarksProps & { runs: readonly MarkRun[]; size: PictureSize }) {
  const { r } = scales[size];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${2 * r} ${2 * r}`}
      style={{ width: rem(2 * r), height: rem(2 * r) }}
      className="block shrink-0 overflow-visible"
    >
      <Marks {...mark} places={[[r, r]]} scale={radiiOf(runs, size)} />
    </svg>
  );
}
