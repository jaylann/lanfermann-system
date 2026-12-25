import { mergeProps } from "@base-ui/react/merge-props";
import { type RefObject, useEffect, useId, useRef, useState } from "react";

import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";
import { useLocale } from "@/locale/locale";

import type { FunnelRiverProps } from "../funnel-river";
import { useLit } from "../river-lit";
import { AcrossDown, laneHigh } from "./across-down";
import { layoutOf, needOf } from "./across-layout";
import { HIGH, planRiver, WIDE } from "./across-plan";
import { dropWide, lossWide } from "./across-text";
import { readRiver } from "./across-view";
import type { RiverPart } from "./across-water";
import { AcrossWide } from "./across-wide";
import { useKeptFocus } from "./use-kept-focus";
import { useWholePixels } from "./use-whole-pixels";

/**
 * From which width of its own box (in px at the usual size of type) the river has room across, and
 * the classes that turn it there. They are in rem, as the words are.
 */
const turns = [
  [360, "hidden @min-[22.5rem]/river:grid", "@min-[22.5rem]/river:hidden"],
  [400, "hidden @min-[25rem]/river:grid", "@min-[25rem]/river:hidden"],
  [440, "hidden @min-[27.5rem]/river:grid", "@min-[27.5rem]/river:hidden"],
  [480, "hidden @min-[30rem]/river:grid", "@min-[30rem]/river:hidden"],
  [520, "hidden @min-[32.5rem]/river:grid", "@min-[32.5rem]/river:hidden"],
  [560, "hidden @min-[35rem]/river:grid", "@min-[35rem]/river:hidden"],
  [600, "hidden @min-[37.5rem]/river:grid", "@min-[37.5rem]/river:hidden"],
  [640, "hidden @min-[40rem]/river:grid", "@min-[40rem]/river:hidden"],
  [680, "hidden @min-[42.5rem]/river:grid", "@min-[42.5rem]/river:hidden"],
  [700, "hidden @min-[43.75rem]/river:grid", "@min-[43.75rem]/river:hidden"],
  [720, "hidden @min-[45rem]/river:grid", "@min-[45rem]/river:hidden"],
  [760, "hidden @min-[47.5rem]/river:grid", "@min-[47.5rem]/river:hidden"],
  [800, "hidden @min-[50rem]/river:grid", "@min-[50rem]/river:hidden"],
  [840, "hidden @min-[52.5rem]/river:grid", "@min-[52.5rem]/river:hidden"],
  [880, "hidden @min-[55rem]/river:grid", "@min-[55rem]/river:hidden"],
  [920, "hidden @min-[57.5rem]/river:grid", "@min-[57.5rem]/river:hidden"],
  [960, "hidden @min-[60rem]/river:grid", "@min-[60rem]/river:hidden"],
  [1000, "hidden @min-[62.5rem]/river:grid", "@min-[62.5rem]/river:hidden"],
  [1040, "hidden @min-[65rem]/river:grid", "@min-[65rem]/river:hidden"],
  [1080, "hidden @min-[67.5rem]/river:grid", "@min-[67.5rem]/river:hidden"],
  [1120, "hidden @min-[70rem]/river:grid", "@min-[70rem]/river:hidden"],
  [1160, "hidden @min-[72.5rem]/river:grid", "@min-[72.5rem]/river:hidden"],
  [1200, "hidden @min-[75rem]/river:grid", "@min-[75rem]/river:hidden"],
  [1240, "hidden @min-[77.5rem]/river:grid", "@min-[77.5rem]/river:hidden"],
  [1280, "hidden @min-[80rem]/river:grid", "@min-[80rem]/river:hidden"],
  [1320, "hidden @min-[82.5rem]/river:grid", "@min-[82.5rem]/river:hidden"],
  [1360, "hidden @min-[85rem]/river:grid", "@min-[85rem]/river:hidden"],
  [1400, "hidden @min-[87.5rem]/river:grid", "@min-[87.5rem]/river:hidden"],
  [1440, "hidden @min-[90rem]/river:grid", "@min-[90rem]/river:hidden"],
  [1480, "hidden @min-[92.5rem]/river:grid", "@min-[92.5rem]/river:hidden"],
  [1600, "hidden @min-[100rem]/river:grid", "@min-[100rem]/river:hidden"],
  [1760, "hidden @min-[110rem]/river:grid", "@min-[110rem]/river:hidden"],
  [1920, "hidden @min-[120rem]/river:grid", "@min-[120rem]/river:hidden"],
] as const;

/** How high the river is where it stands closer, of what it is else: the words need more there. */
const CLOSER = 0.8;

/**
 * A `FunnelRiver` with `direction="across"`: the figure that runs across, one that does so in a
 * narrower place, where its words stand closer, and the one that runs down where its box is too narrow
 * for that as well. All are in the page and CSS shows one of them, so nothing is measured and nothing
 * jumps once the script runs.
 */
export function RiverAcross({
  doors = [],
  data,
  ends,
  format,
  locale: ownLocale,
  rate = "previous",
  rateLabels,
  tone = "neutral",
  drawIn = true,
  height = HIGH,
  mark,
  selected,
  defaultSelected,
  onSelectedChange,
  words,
  className,
  ref,
  // One scale, and no headings: there is nothing for them to say here.
  oneScale: _oneScale,
  level: _level,
  ...props
}: Omit<FunnelRiverProps, "direction">) {
  const id = useId();
  const { messages, tag } = useLocale();
  const charts = messages.charts;
  const locale = ownLocale ?? tag;
  const { lit: pointed, pointing } = useLit();
  const [own, setOwn] = useState(defaultSelected ?? null);
  const river = useRef<HTMLDivElement>(null);

  const view = readRiver(
    { doors, data, ends, format, locale, rate, rateLabels, mark, words },
    charts,
  );
  const high = Math.max(24, Math.round(height) || HIGH);
  const wide = planRiver(
    view.flow((loss) => lossWide(loss, view.steps.length)),
    high,
  );
  const close = planRiver(view.flow(dropWide), Math.max(24, Math.round(high * CLOSER)), "close");
  const down = planRiver(view.flow(laneHigh), WIDE, "down");

  const canChoose =
    selected !== undefined || defaultSelected !== undefined || onSelectedChange !== undefined;
  const step = selected === undefined ? own : selected;
  const way = canChoose ? view.ways.find(({ into }) => into === step) : undefined;
  const chosen: RiverPart | null = way ? `step ${way.column}` : null;
  const choose = canChoose
    ? (into: string, isChosen: boolean) => {
        const next = isChosen ? into : null;
        setOwn(next);
        onSelectedChange?.(next);
      }
    : undefined;

  useWholePixels(river);
  useKeptFocus(river);
  const hasPoured = usePoured(river);

  // Where a width is no count, one sentence says what it is.
  const hasShares = wide.courses.includes("share");
  const apart = hasShares
    ? (words?.width ?? (wide.courses.includes("count") ? charts.streamsApart : charts.streamApart))
    : "";

  const layout = layoutOf(view, wide);
  const closer = layoutOf(view, close, true);
  /** Where a form begins to have room. One that needs more than the widest has none on any page. */
  const turnOf = (need: number) => turns.find(([from]) => from >= need);
  const [turn, sooner] = [
    turnOf(needOf(view, wide, layout, canChoose)),
    turnOf(needOf(view, close, closer, canChoose)),
  ];
  const isCloser = sooner !== undefined && (turn === undefined || sooner[0] < turn[0]);
  const [, across = "", past = ""] = turn ?? [];
  const [, soon = "", narrow = ""] = isCloser ? sooner : (turn ?? []);
  const figure = {
    view,
    lit: (pointed as RiverPart | null) ?? chosen,
    chosen,
    hasColours: tone === "accent",
    choose,
    numbers: { locale, format },
  };
  return (
    <div
      ref={mergeRefs(river, ref)}
      data-slot="funnel-river"
      data-direction="across"
      data-tone={tone}
      data-draw-in={(drawIn && !hasPoured) || undefined}
      role="group"
      className={cn("@container/river min-w-0", className)}
      {...mergeProps<"div">(pointing, props)}
    >
      {turn && (
        <AcrossWide {...figure} id={`${id}-wide`} plan={wide} layout={layout} className={across} />
      )}
      {isCloser && (
        <AcrossWide
          {...figure}
          id={`${id}-close`}
          plan={close}
          layout={closer}
          className={cn(soon, past)}
        />
      )}
      <AcrossDown {...figure} id={`${id}-down`} plan={down} className={narrow} />
      {drawn(apart) && (
        <p
          data-slot="funnel-river-width"
          className="mt-4 text-sm leading-5 text-pretty text-fg-muted"
        >
          {apart}
        </p>
      )}
    </div>
  );
}

/**
 * Whether the river has poured in, which it does once: the figure that CSS shows later, when its box
 * gets wider or narrower, stands there at once.
 */
function usePoured(river: RefObject<HTMLElement | null>) {
  const [hasPoured, setPoured] = useState(false);
  useEffect(() => {
    const root = river.current;
    if (!root || hasPoured) return;
    const isPouring = (animation: Animation) =>
      animation instanceof CSSAnimation && animation.animationName.startsWith("river-pour");
    const settle = ({ animationName }: AnimationEvent) => {
      if (!animationName.startsWith("river-pour")) return;
      if (!root.getAnimations({ subtree: true }).some(isPouring)) setPoured(true);
    };
    root.addEventListener("animationend", settle);
    return () => root.removeEventListener("animationend", settle);
  }, [river, hasPoured]);
  return hasPoured;
}
