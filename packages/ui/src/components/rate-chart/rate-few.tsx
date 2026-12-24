import { cn } from "@/lib/cn";

/** The highest the plot is where a sentence stands in it, in px: room for a readout beside it. */
export const FEW = 96;

/**
 * What stands in the plot where no stretch holds enough to say anything: that it is so, and what was
 * counted in all of them. A course of empty rings would look like one. Each stretch is still read under
 * the pointer and with the keys, and the sentence makes room for that.
 */
export function RateFew({
  sentence,
  counted,
  hushed,
}: {
  sentence: string;
  /** Line by line; none where they are hidden. */
  counted: readonly string[];
  hushed: boolean;
}) {
  return (
    <div
      data-slot="rate-chart-few"
      className={cn(
        "absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-6 text-center text-sm text-fg-muted transition-opacity",
        hushed ? "opacity-0 spring-snap" : "spring-leave",
      )}
    >
      <p className="text-fg-body">{sentence}</p>
      {counted.map((line) => (
        <p key={line} className="tabular-nums">
          {line}
        </p>
      ))}
    </div>
  );
}
