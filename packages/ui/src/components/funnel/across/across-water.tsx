import type { ComponentProps, CSSProperties } from "react";

import { cn } from "@/lib/cn";

import { CORNER } from "../river-shape";
import type { Looks } from "./across-lights";
import type { RiverPlan } from "./across-plan";
import {
  type Along,
  type Band,
  type Bank,
  bankLine,
  banksOf,
  DASH,
  type Fall,
  fallCorners,
  fallShape,
  FOOT,
  insetOf,
  isLine,
  lightShape,
  past,
  type Piece,
  pieceCorners,
  pieceShape,
  type Reach,
  seamShape,
  stripShape,
  waitingDrop,
  waitingLine,
  wholeDashes,
} from "./across-shape";

/** What of the river is pointed at or chosen: a passage to the next step, a door, a part of the end. */
export type RiverPart = `${"step" | "door" | "end"} ${number}`;

export type LossTone = "warning" | "danger";

/** How a piece looks, apart from its outline. */
export type Look = {
  /** What is pointed at with it, if it is a part of one thing. */
  part?: RiverPart | undefined;
  /** While something is pointed at or chosen: it is that, or it steps back. */
  is?: "lit" | "quiet" | undefined;
  /** Whether its share is the one chosen: it is Indigo then, in either tone. */
  chosen?: boolean | undefined;
  deep: number;
  tone?: LossTone | undefined;
  /** They have left: water so pale that its edge is what is seen of it. */
  gone?: boolean | undefined;
};

/** What the piece under a tongue catches of the light, and on which part of the cut. */
export type Light = Look & {
  band: Band;
  /** Whether the light goes on over its upper bank and its lower one, on water of the same tone. */
  goesOn: readonly [over: boolean, under: boolean];
};

/** How deep the one that is chosen is: deeper than any that steps back, wherever it stands. */
const CHOSEN = 0.72;
/** From so deep on, its edge needs more shade to be seen beside it. */
const DEEP = 0.6;

const marksOf = ({ part, is, chosen }: Pick<Look, "part" | "is" | "chosen">) => ({
  "data-step": part,
  "data-lit": is === "lit" || undefined,
  "data-quiet": is === "quiet" || undefined,
  "data-chosen": chosen || undefined,
});
const lookOf = ({ tone, deep, gone, ...look }: Look) => ({
  ...marksOf(look),
  "data-fault": tone,
  "data-gone": gone || undefined,
  "data-deep": deep >= DEEP || undefined,
  style: { "--deep": `${Math.round((look.chosen ? CHOSEN : deep) * 100)}%` } as CSSProperties,
});

/** The tongue a piece ends in: what catches light under it, and where streams meet in it. */
type Cut = { band: Band; end: Along; lights: readonly Light[]; seams?: readonly number[] };

function Section({
  look,
  edge,
  face,
  corners,
  reach,
  layer,
  cut,
  turned = false,
}: {
  look: Look;
  edge: string;
  face: string;
  corners: string;
  reach?: Reach | undefined;
  /** What lies over what: the section before over the one after it. */
  layer?: number | undefined;
  cut?: Cut | undefined;
  turned?: boolean | undefined;
}) {
  const { style, ...marks } = lookOf(look);
  return (
    <span
      data-slot="funnel-river-section"
      {...marks}
      style={
        {
          ...style,
          "--edge-cut": edge,
          "--face-cut": face,
          "--corners": corners,
          inset: insetOf(reach, turned),
          zIndex: layer,
        } as CSSProperties
      }
    >
      {cut?.lights.map(({ band, goesOn, ...light }, at) => {
        const { style: own, ...lightMarks } = lookOf(light);
        return (
          <span
            key={at}
            data-slot="funnel-river-strip"
            style={{ clipPath: stripShape(band, turned, goesOn) }}
          >
            <span
              data-slot="funnel-river-glint"
              {...lightMarks}
              style={
                { ...own, "--glint-cut": lightShape(cut.band, cut.end, turned) } as CSSProperties
              }
            />
          </span>
        );
      })}
      <span data-slot="funnel-river-edge" />
      <span data-slot="funnel-river-face" />
      {cut?.seams?.map((y, at) => (
        <span
          key={at}
          data-slot="funnel-river-seam"
          style={{ clipPath: seamShape(cut.band, y, turned) }}
        />
      ))}
    </span>
  );
}

/** A stream along its column. `lights`: what lies under its tongue; `seams`: the streams in it. */
export function Stream({
  of,
  lights,
  seams = [],
  layer,
  ...look
}: Look & {
  of: Piece;
  lights?: readonly Light[] | undefined;
  seams?: readonly number[];
  layer?: number | undefined;
}) {
  return (
    <Section
      look={look}
      edge={pieceShape(of, 0)}
      face={pieceShape(of, 1)}
      corners={pieceCorners(of)}
      reach={of.reach}
      layer={layer}
      turned={of.turned}
      cut={lights && of.foot === "tongue" ? { band: of.to, end: of.end, lights, seams } : undefined}
    />
  );
}

/** Where the doors come together: a short piece over the river's first line, that ends in its tongue. */
export const Mouth = ({
  of: { band, slices, foot, under },
  looks,
  turned = false,
}: {
  of: NonNullable<RiverPlan["mouth"]>;
  looks: Pick<Looks, "mouth" | "lights">;
  turned?: boolean;
}) => (
  <Stream
    {...looks.mouth()}
    of={{ from: band, to: band, start: past(0), end: past(0), head: "flat", foot, turned }}
    lights={looks.lights(0, under)}
    // They meet at the lower bank of each but the last, if it has water at all.
    seams={slices
      .filter(([a, b]) => b > a)
      .slice(0, -1)
      .map(([, y]) => y)}
  />
);

/** A stream that turns off to its words, or comes from them. */
export function Turn({ of, layer, ...look }: Look & { of: Fall; layer?: number | undefined }) {
  return (
    <Section
      look={look}
      edge={fallShape(of, 0)}
      face={fallShape(of, 1)}
      corners={fallCorners(of)}
      reach={of.reach}
      layer={layer}
      turned={of.turned}
    />
  );
}

/** A dashed line steps back as the water does; it is not final, whatever it stands for. */
const dashed = ({ is, chosen }: Look) =>
  cn(
    "transition-colors spring-settle",
    chosen ? "text-accent" : is === "quiet" ? "text-hairline" : "text-line",
    "forced-colors:text-[GrayText]",
  );

const Dashes = ({ className, ...props }: ComponentProps<"svg">) => (
  <svg
    aria-hidden
    data-slot="funnel-river-waiting"
    className={cn("pointer-events-none absolute overflow-visible", className)}
    fill="none"
    stroke="currentColor"
    strokeDasharray={DASH}
    {...props}
  />
);

/**
 * Those who still wait: a dashed edge and no water. They leave the river as a `Turn` does.
 * `along`: a dashed line runs along their outer bank.
 */
export function Waiting({ of, along = false, ...look }: Look & { of: Fall; along?: boolean }) {
  const [, at] = of.at;
  const { d, long, banks } = waitingLine(of, of.turned ? at : at - 1, along);
  return (
    <Dashes className={cn("inset-0 size-full", dashed(look))} strokeWidth={isLine(of.wide) ? 2 : 1}>
      {of.turned ? (
        <>
          {/* How far down its words stand hangs on those before them, so this much is a line. */}
          {banks.map((bank) => (
            <line key={bank} x1={bank} x2={bank} y1="100%" y2={0} strokeDashoffset={DASH} />
          ))}
          <svg y="100%" className="overflow-visible">
            <path d={d} pathLength={long} transform={`translate(0 ${at})`} />
          </svg>
        </>
      ) : (
        <path d={d} pathLength={long} transform={`translate(${at} 0)`} />
      )}
    </Dashes>
  );
}

/** The same where it lands on a row of its own, however far that is (`Fall.hangs`). */
export function WaitingDrop({ of, along = false, ...look }: Look & { of: Fall; along?: boolean }) {
  const [, at] = of.at;
  const { bends, falls, foot } = waitingDrop(of, at - 1, along);
  const place = `translate(${at} 0)`;
  return (
    // As high as it is down to its foot, which lies under it.
    <Dashes
      className={cn("inset-x-0 top-0 w-full", dashed(look))}
      style={{ height: `calc(100% - ${FOOT}px)` }}
      strokeWidth={isLine(of.wide) ? 2 : 1}
    >
      {bends.map(({ d, long }) => (
        <path key={d} d={d} pathLength={long} transform={place} />
      ))}
      {falls.map(({ x, y }) => (
        <line key={x} x1={x} x2={x} y1="100%" y2={y} strokeDashoffset={DASH} transform={place} />
      ))}
      {foot && (
        <svg y="100%" className="overflow-visible">
          <path d={foot.d} pathLength={foot.long} transform={place} />
        </svg>
      )}
    </Dashes>
  );
}

/** A part of the end nobody can judge: an arm of `long` px with an edge and no water. */
export function WaitingArm({
  from,
  to,
  tall,
  long,
  bend,
  beside,
  ...look
}: Look & {
  from: Band;
  /** Counted from the lower end of its cell, which is about `tall` px high. */
  to: Band;
  tall: number;
  long: number;
  bend: readonly [number, number];
  /** The lower bank of the water over it. */
  beside?: Bank | undefined;
}) {
  const ink = dashed(look);
  const [upper, lower] = banksOf(from, [tall + to[0], tall + to[1]], bend, true, beside);
  /**
   * A bank, stretched from where it leaves to where it arrives, which lies higher where the parts are
   * less than the river; its line stays a pixel. It is drawn from its end back and begins with a gap,
   * since the corner there begins and ends with a dash.
   */
  const bank = (y0: number, y1: number, d: string) => {
    const box =
      tall + y1 < y0
        ? { top: `calc(100% + ${y1}px)`, height: `calc(${y0 - y1}px - 100%)`, scale: "1 -1" }
        : { top: y0, height: `calc(100% + ${y1 - y0}px)` };
    return (
      <Dashes
        viewBox={`0 0 ${long} 1`}
        preserveAspectRatio="none"
        className={cn("left-0", ink)}
        style={{ ...box, width: long, minHeight: 1 }}
      >
        <path d={d} vectorEffect="non-scaling-stroke" strokeDashoffset={DASH} />
      </Dashes>
    );
  };
  const wide = to[1] - to[0];
  return (
    <>
      {bank(from[0] + 0.5, to[0] + 0.5, bankLine(upper, long - CORNER, beside))}
      {!isLine(wide) && bank(from[1] - 0.5, to[1] - 0.5, bankLine(lower, long - CORNER))}
      {!isLine(wide) && (
        <Dashes
          className={ink}
          style={{
            top: `calc(100% + ${to[0]}px)`,
            left: long - CORNER,
            width: CORNER,
            height: wide,
          }}
        >
          <path
            d={`M0 0.5a3.5 3.5 0 0 1 3.5 3.5V${wide - CORNER}a3.5 3.5 0 0 1 -3.5 3.5`}
            pathLength={wholeDashes(Math.PI * 3.5 + wide - 2 * CORNER)}
          />
        </Dashes>
      )}
    </>
  );
}

/** Where nobody has counted: as wide as is known to have come through, empty, with a dashed edge. */
export function Bed({
  band: [a, b],
  is,
  opens,
  turned = false,
  look,
}: {
  band: Band;
  is: "unknown" | "share";
  /** Whether water ends right before it, whose tongue it has to be clear of. */
  opens: boolean;
  turned?: boolean;
  look: Look;
}) {
  const [start, end] = [opens ? 10 : 0, is === "share" ? 0 : 4];
  return (
    <span
      data-slot="funnel-river-bed"
      data-is={is}
      data-opens
      data-ends
      {...marksOf(look)}
      style={
        turned
          ? { inset: `${start}px auto ${end}px ${a}px`, width: b - a }
          : { inset: `${a}px ${end}px auto ${start}px`, height: b - a }
      }
    />
  );
}
