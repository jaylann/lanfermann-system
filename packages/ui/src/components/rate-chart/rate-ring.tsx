import { forcedStroke } from "@/internal/chart/forced-colors";
import { cn } from "@/lib/cn";

/** How wide a ring is, in px: a hair more than the disc of a measured share. */
const RING = 9;

/**
 * The hollow mark of a stretch that is no measured share: too few counted, or `dashed` while it is
 * still being counted. Drawn, not a border: every browser breaks a dashed border this small up in
 * its own way, and Safari leaves half of it out.
 */
export function RateRing({
  tone = "var(--lf-text-muted)",
  dashed = false,
  className,
}: {
  /** A CSS colour. */
  tone?: string;
  dashed?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 10 10"
      className={cn("size-2.5", forcedStroke.text, className)}
      style={{ stroke: tone }}
    >
      <circle
        cx={5}
        cy={5}
        r={RING / 2 - 0.75}
        strokeWidth={1.5}
        // Eight dashes, a little longer than their gaps.
        pathLength={dashed ? 80 : undefined}
        strokeDasharray={dashed ? "5.8 4.2" : undefined}
        strokeDashoffset={dashed ? 2.9 : undefined}
      />
    </svg>
  );
}
