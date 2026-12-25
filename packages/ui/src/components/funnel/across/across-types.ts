import type { useRender } from "@base-ui/react/use-render";
import type { ReactNode } from "react";

// What only a `FunnelRiver` with `direction="across"` reads.

/** What a part that leaves the river has a name for, and where that leads. */
type Named = {
  /** Stays the same while the numbers change; the name when left out. */
  key?: string;
  value: number;
  /** What a reader has to know beyond the name, in a few words under it: „5 davon Linden“. */
  remark?: ReactNode;
  /**
   * A fault, which can be put right, and no loss that is part of the way: `warning`, or `danger` for
   * worse. It has its sign beside its words in either `tone` of the river; its water is amber (or
   * red) with `tone="accent"` only.
   */
  tone?: "warning" | "danger";
  /** Where it leads: the page that lists them. Its name is the link. */
  href?: string;
  /** A router's link in place of the `<a>` (`<Link href="…" />`). */
  render?: useRender.RenderProp;
};

/** Who came as far as the step before and not to this one: how many, and why. */
export type FunnelRiverLoss = Named & {
  /** Why they did not go on: „keine Antwort“. */
  name: string;
  /**
   * They have not left: they still wait at the step before, and may go on (post on its way, an answer
   * that is due). They have a dashed edge and no water, and their count is no minus.
   */
  waits?: boolean;
};

/** A part of what the last step falls into. */
export type FunnelRiverEnd = Named & {
  name: string;
  /** What this part brings or costs, at the end of its line: „3 Tage“, „0,90 € je Klick“. */
  figure?: ReactNode;
  /** The part nobody can judge: it has a dashed edge and no water. */
  unknown?: boolean;
};

/** What the last step falls into, an arm to each part. */
export type FunnelRiverEnds = {
  /** Over the parts: what their figures are, „Tage bis zur Abholung“. */
  name?: string;
  /** That figure for all of them together, under its name. */
  figure?: ReactNode;
  /** The parts, the largest first where they have no order of their own. */
  data: readonly FunnelRiverEnd[];
};

/** The props of a `FunnelRiver` that are read only with `direction="across"`. */
export type FunnelRiverAcrossProps = {
  /**
   * What the last step falls into: each an arm as wide as it counts many. Read only with
   * `direction="across"`.
   */
  ends?: FunnelRiverEnds;
  /**
   * How high the river is where the most of it runs, in px (200), or four fifths of that in a narrower
   * place, where its words need more. The falls and the words under it come on top. Read only with
   * `direction="across"`.
   */
  height?: number;
  /**
   * The step whose way in is chosen, by its key (its name without one), or `null` for none: the step
   * the share leads into, as with `mark`. With this, `defaultSelected` or `onSelectedChange` every
   * share is a key that can be pressed: for a figure whose parts below it follow the way that is
   * chosen. Read only with `direction="across"`.
   */
  selected?: string | null;
  /** The way that is chosen at first, where the river keeps the choice itself. */
  defaultSelected?: string | null;
  /** Called with the step whose way in is chosen, and with `null` when it is pressed again. */
  onSelectedChange?: (step: string | null) => void;
};
