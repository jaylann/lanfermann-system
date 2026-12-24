import { Rank } from "@/components/rank/rank";
import { SegmentedBar } from "@/components/segmented-bar/segmented-bar";
import { Skeleton } from "@/components/skeleton/skeleton";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

import type { Proof } from "./story-next-step";

/**
 * What proves a step, in a card: where things stand over the drawing, and under it what that is held
 * against. Any drawing of the kit can stand here, as long as the step's own title stays louder.
 *
 * A share is a `SegmentedBar` and no `Meter`: beside something to do, a trough that fills was read as
 * how much of it is done.
 */
export function StepProof({
  proof,
  large = false,
}: {
  proof: Proof;
  /** In the first card, whose words are larger. */
  large?: boolean;
}) {
  if (proof.kind === "place")
    return (
      <Rank
        place={proof.place}
        of={proof.of}
        reach={proof.reach}
        size={large ? "lg" : "md"}
        // Its figure in the size of the other proofs', or it is as loud as the title.
        value={<Figure before="Platz" value={proof.place} large={large} />}
        label={proof.short}
        // The line of a 36px figure is 16px higher than ours, which is moved up by 2px.
        className={cn(large && "-mt-3.5")}
      />
    );
  return (
    <div className="flex flex-col">
      <Figure value={proof.value} after={proof.words} large={large} />
      {/* In a row of cards as high as the marks of a `Rank`, in px as they are, so that all are level. */}
      <div
        className={cn("flex flex-col justify-center", large ? "mt-0.5 h-[20px]" : "mt-1 h-[12px]")}
      >
        {proof.kind === "share" ? (
          <Share {...proof} />
        ) : (
          <Pair {...proof} className={large ? "gap-1 *:h-2" : "gap-0.5 *:h-1.5"} />
        )}
      </div>
      <span className={cn("leading-5 text-fg-muted", large ? "mt-2 text-base" : "mt-1.5 text-sm")}>
        {proof.kind === "share"
          ? proof.ofWords
          : `${formatNumber(proof.other)} ${proof.otherWords}`}
      </span>
    </div>
  );
}

/** As high as a proof in a card. */
export const StepProofSkeleton = ({ large }: { large?: boolean }) => (
  <Skeleton shape="block" className={large ? "h-[4.75rem]" : "h-[4.125rem]"} />
);

/** The same in a line of the list: a drawing 125px wide, as a small `Rank` is, and its few words. */
export function StepProofLine({ proof }: { proof: Proof }) {
  const isPlace = proof.kind === "place";
  return (
    <span className="flex flex-wrap items-center gap-x-3">
      <span className="flex h-6 w-[125px] shrink-0 flex-col justify-center">
        {isPlace && (
          <Rank
            place={proof.place}
            of={proof.of}
            reach={proof.reach}
            size="sm"
            value={false}
            label={proof.short}
          />
        )}
        {proof.kind === "share" && <Share {...proof} />}
        {proof.kind === "pair" && <Pair {...proof} className="gap-[3px] *:h-1" />}
      </span>
      {/* A `Rank` says its words itself, and what is within reach. */}
      <span aria-hidden={isPlace || undefined}>{proof.short}</span>
    </span>
  );
}

function Figure({
  before,
  value,
  after,
  large,
}: {
  before?: string;
  value: number;
  after?: string;
  large: boolean;
}) {
  return (
    <span
      className={cn(
        // A large `Rank` sets what stands over it as a figure of 36px: closer, and in the middle weight.
        "block leading-6 font-normal tracking-normal text-fg-muted",
        // The larger figure pushes its line down by 2px, off that of the why beside it.
        large ? "relative -top-0.5 text-base" : "text-sm",
      )}
    >
      {before}
      <span className={cn("leading-6 font-medium text-fg", large ? "text-lg" : "text-base")}>
        {before && " "}
        {formatNumber(value)}{" "}
      </span>
      {after}
    </span>
  );
}

/** A part of a whole. Unheard, as `Pair` is: the words beside it say both figures. */
function Share({ value, of, words }: Extract<Proof, { kind: "share" }>) {
  return (
    <SegmentedBar
      aria-hidden
      label={words}
      data={[
        { name: words, value, color: 1 },
        { name: "Rest", value: of - value, color: "muted" },
      ]}
      legend={false}
      drawIn={false}
      // In the Indigo of the other proofs: a series has one of its own in the dark.
      className="[--lf-series-1:var(--lf-accent)]"
    />
  );
}

/** One amount over another. Both bars begin at nought, and the one the step is about is lit. */
function Pair({
  value,
  other,
  className,
}: Extract<Proof, { kind: "pair" }> & { className: string }) {
  const most = Math.max(value, other);
  return (
    <span aria-hidden className={cn("flex flex-col *:rounded-full", className)}>
      <span
        className="bg-accent forced-colors:bg-[CanvasText]"
        style={{ width: `${(value / most) * 100}%` }}
      />
      <span
        className="bg-series-muted forced-colors:bg-[GrayText]"
        style={{ width: `${(other / most) * 100}%` }}
      />
    </span>
  );
}
