"use client";

import {
  type ComponentProps,
  type CSSProperties,
  type TransitionEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { useMasked } from "@/components/masked/mask-context";
import {
  MASK_LENGTH,
  MaskedGlyph,
  MaskedGlyphs,
  useMaskSeed,
} from "@/components/masked/masked-glyphs";
import {
  mergePlaces,
  nextRolls,
  numberFormat,
  type Place,
  type ShownPlace,
  textPlaces,
  textUnit,
  toPlaces,
  unitPlaces,
} from "@/internal/number-places";
import { useLive } from "@/internal/presence";
import { useReducedMotion } from "@/internal/reduced-motion";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";
import { useLocale } from "@/locale/locale";

export type RollingNumberProps = Omit<ComponentProps<"span">, "children"> & {
  value: number;
  /** The language the number is written in. German by default: „1.234,50 €“. */
  locale?: Intl.LocalesArgument;
  /**
   * How it is written: `{ style: "currency", currency: "EUR" }`, `{ style: "percent" }`,
   * `{ notation: "compact" }`, a number of decimals. A value that rounds to zero never shows a
   * minus. To keep decimals from coming and going, give `minimumFractionDigits`.
   */
  format?: Intl.NumberFormatOptions;
  /**
   * Whether the figure is hidden: its digits turn into a row of made-up letters, and back when it is
   * shown again. Left out, it follows the nearest `MaskProvider`; `false` keeps it shown under
   * one that masks. While it is masked the value is not on the page at all, in no element and
   * no label; a `title` or an `aria-label` of the caller's own is the caller's to leave out.
   */
  masked?: boolean;
  /** What assistive tech hears in the place of a masked figure: „Ausgeblendet“ unless given. */
  maskedLabel?: string;
  /**
   * How many glyphs stand for a masked figure: six unless the place is small. The same for
   * every value, so the width tells nothing of the amount.
   */
  maskLength?: number;
  /**
   * Whether the currency sign or the unit goes with the digits. It stays by default: it says
   * what kind of figure is hidden and nothing of its size.
   */
  maskUnit?: boolean;
};

/** The ten digits of a format's numbering system, for the columns, when they are not 0 to 9. */
function digitsOf(format: Intl.NumberFormat): string | undefined {
  const zero = format.formatToParts(0).find((part) => part.type === "integer")?.value ?? "0";
  if (zero === "0") return undefined;
  const code = zero.codePointAt(0) ?? 48;
  const rows = [...Array.from({ length: 10 }, (_, digit) => digit), 0];
  return `"${rows.map((digit) => String.fromCodePoint(code + digit)).join("\\A ")}"`;
}

/** A glyph of a masked figure that no digit turns into: one of the six a short figure lacks. */
type GlyphPlace = { key: string; kind: "glyph"; leaving: boolean };

/**
 * A place as it is drawn. `glyph` is the glyph it shares its column with: a digit that turns into
 * that glyph while the figure is masked, or the glyph alone. `still` is a place that takes over
 * from one that looked the same a frame before, and so must not open as a new place does.
 */
type Drawn = (ShownPlace | GlyphPlace) & { glyph?: number; still?: boolean };

type Model = {
  value: number;
  text: string;
  unit: string;
  shown: Drawn[];
  rolls: Record<string, number>;
  /** Counts the changes of unit: a number that changes its kind is swapped, not rolled. */
  swaps: number;
  /**
   * `open`: the figure. `hiding`: its digits are turning into glyphs, and it is still on the
   * page. `hidden`: glyphs only; the model holds no value. `showing`: the one frame in which the
   * digits stand under the glyphs they come out of.
   */
  mask: "open" | "hiding" | "hidden" | "showing";
};

/** How many glyphs a column rolls through on its way from a digit, its own being the last. */
const REEL = 3;
/**
 * How long a figure takes to turn into glyphs, in ms: the glide of a column, the delay of the
 * last one (60ms a place, as `rolling-number.css` staggers them) and a little more. Then the
 * value goes.
 */
const hideAfter = (count: number) => 700 + count * 60;

const isUnit = (key: string) => key === "pre" || key === "pre2" || key === "post";

/** The places with the glyphs that no digit stands for put where the digits end. */
function withGlyphs(places: Drawn[], glyphs: Drawn[]): Drawn[] {
  const after = places.findIndex((place) => place.key === "post");
  return after < 0
    ? [...places, ...glyphs]
    : [...places.slice(0, after), ...glyphs, ...places.slice(after)];
}

/**
 * A masked figure: what stands `around` the digits of this format (read off a zero, so nothing of
 * the value is in it; a compact suffix is no unit) and the glyphs.
 */
function hiddenModel(
  around: readonly (Place & { kind: "symbol" })[],
  count: number,
  swaps: number,
): Model {
  const glyphs: Drawn[] = Array.from({ length: count }, (_, slot) => ({
    key: `m${slot}`,
    kind: "glyph",
    leaving: false,
    glyph: slot,
    still: true,
  }));
  return {
    value: Number.NaN,
    text: "",
    unit: `masked:${count}:${around.map((place) => place.text).join("|")}`,
    shown: withGlyphs(
      around.map((place) => ({ ...place, leaving: false, still: true })),
      glyphs,
    ),
    rolls: {},
    swaps,
    mask: "hidden",
  };
}

/**
 * The value's places over what is drawn: the first digits each share a column with a glyph, the
 * glyphs a short figure has no digit for are on their way out, and so is what the value lost.
 */
function overGlyphs(shown: readonly Drawn[], places: readonly Place[], count: number): Drawn[] {
  const before = shown.filter((place): place is ShownPlace => place.kind !== "glyph");
  let digits = 0;
  const merged: Drawn[] = mergePlaces(before, places).map((place) =>
    place.kind === "digit" && !place.leaving && digits < count
      ? { ...place, glyph: digits++ }
      : place,
  );
  const spare = shown
    .filter((place) => place.kind === "glyph" && (place.glyph ?? 0) >= digits)
    .map((place) => ({ ...place, leaving: true }));
  return withGlyphs(merged, spare);
}

/**
 * What is drawn while a figure turns into glyphs: its first digits each become one, in their own
 * columns; signs, separators and the digits after them leave, as a place that a value loses
 * does; and the glyphs a short figure has no digit for join after its last one.
 */
function hiding(shown: readonly Drawn[], count: number, unit: boolean): Drawn[] {
  let digits = 0;
  const places: Drawn[] = shown
    .filter((place) => place.kind !== "glyph" || !place.leaving)
    .map((place) => {
      if (place.kind === "glyph") return place;
      if (place.leaving) return place;
      if (place.kind === "digit" && digits < count) return { ...place, glyph: digits++ };
      if (unit && isUnit(place.key)) return place;
      return { ...place, leaving: true };
    });
  const have = new Set(
    places.filter((place) => place.kind === "glyph").map((place) => place.glyph),
  );
  const more: Drawn[] = [];
  for (let slot = digits; slot < count; slot++) {
    if (!have.has(slot)) more.push({ key: `m${slot}`, kind: "glyph", leaving: false, glyph: slot });
  }
  return withGlyphs(
    places.filter((place) => place.kind !== "glyph"),
    [...places.filter((place) => place.kind === "glyph"), ...more].sort(
      (a, b) => (a.glyph ?? 0) - (b.glyph ?? 0),
    ),
  );
}

/**
 * A number whose digits roll to a new value instead of being swapped: a total, a count, a price
 * that changes while it is on screen. Each digit is a column of the ten digits moved by
 * `translate`, and every column rolls the way the number moves (9 rolls forward into 0, as on an
 * odometer). Tabular digits keep every column the same width. Grouping dots, the decimal comma,
 * the currency sign and the percent sign stand still between the columns; a place that joins
 * opens and fades in, one that leaves fades and closes, so what stands beside the number slides
 * aside instead of jumping. A change that arrives while the digits still move takes them on
 * from where they are.
 *
 * It does not count up on page load: what shows first is the plain number, and it rolls only
 * when the value changes afterwards. Assistive tech reads the formatted value, not the columns;
 * announce a change with a live region around it where the change is the news. Under reduced
 * motion the digits change at once. It is never narrower than its text: in a row of tabs without
 * room the row scrolls, and the figure stays whole. In a `StatValue` it draws together a little
 * before it would run over the stat's edge.
 *
 * Masked (`masked`, or a `MaskProvider` above it), its digits turn into a row of made-up letters from the
 * left and roll back out when it is shown again; the glyphs are always as many, so their width
 * tells nothing of the amount, and the value is not on the page while they stand.
 *
 * German by default; `format` takes `Intl.NumberFormat` options.
 */
export function RollingNumber(props: RollingNumberProps) {
  return <RollingFigure {...props} />;
}

/**
 * A `RollingNumber` whose `format` may also be a function that writes the number as text, as a
 * chart's may: the digits of what it writes roll. Within the kit only.
 */
export function RollingFigure({
  value,
  locale,
  format,
  masked: maskedProp,
  maskedLabel,
  maskLength = MASK_LENGTH,
  maskUnit = false,
  className,
  style,
  ref,
  ...props
}: Omit<RollingNumberProps, "format"> & {
  format?: Intl.NumberFormatOptions | ((value: number) => string);
}) {
  const { tag, messages } = useLocale();
  const masked = useMasked(maskedProp);
  const reduced = useReducedMotion();
  const seed = useMaskSeed();
  // Cached by what it is (`lib/format.ts`), so a `format` written inline costs nothing.
  const placesOf = (amount: number) =>
    typeof format === "function"
      ? textPlaces(format(amount), locale ?? tag)
      : toPlaces(numberFormat(locale ?? tag, format), amount);
  const parts = placesOf(value);

  // The plain number first (as the server wrote it), the columns from the next frame, and only
  // a frame later may a place animate its entrance: what shows on load stands still.
  const columns = useLive();
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!columns) return;
    const frame = requestAnimationFrame(() => setLive(true));
    return () => cancelAnimationFrame(frame);
  }, [columns]);

  const opened = (swaps: number): Model => ({
    value,
    text: parts.text,
    unit: parts.unit,
    shown: mergePlaces([], parts.places),
    rolls: nextRolls({}, parts.places, 0),
    swaps,
    mask: "open",
  });
  const unitOf = () =>
    typeof format === "function" ? textUnit(format(0), locale ?? tag) : unitPlaces(placesOf(0));
  const hidden = (swaps: number) => hiddenModel(maskUnit ? [] : unitOf(), maskLength, swaps);

  // The places follow the value, worked out while rendering (state that follows a prop). A
  // masked figure's model holds no value: nothing of it can reach the page.
  const [model, setModel] = useState<Model>(() => (masked ? hidden(0) : opened(0)));
  if (masked) {
    if (model.mask === "open" || model.mask === "showing") {
      // Before the page has stood, and under reduced motion, it is swapped at once.
      setModel(
        !live || reduced
          ? hidden(model.swaps + 1)
          : { ...model, mask: "hiding", shown: hiding(model.shown, maskLength, !maskUnit) },
      );
    } else if (model.mask === "hidden" && model.unit !== hidden(0).unit) {
      // Another format, another unit beside the glyphs.
      setModel(hidden(model.swaps + 1));
    }
  } else if (model.mask === "hidden") {
    if (!live || reduced) setModel(opened(model.swaps + 1));
    else {
      // The digits come out of the glyphs: each stands under its glyph for a frame, a few steps
      // back in its column, and rolls up to its digit as the glyph lets go of it.
      const shown = overGlyphs(model.shown, parts.places, maskLength).map((place) =>
        place.glyph === undefined || place.kind === "glyph" ? place : { ...place, still: true },
      );
      setModel({
        value,
        text: parts.text,
        unit: parts.unit,
        shown,
        rolls: nextRolls({}, parts.places, 0),
        swaps: model.swaps,
        mask: "showing",
      });
    }
  } else if (model.mask === "hiding") {
    // Turned round before the value had gone: it comes back from where it is.
    setModel({ ...model, mask: "open", shown: overGlyphs(model.shown, parts.places, maskLength) });
  } else if (!Object.is(model.value, value) || model.text !== parts.text) {
    // `Object.is`: a value that is no number (`NaN`) is not equal to itself, and would be taken
    // for a change on every render, without end.
    const swap = model.unit !== parts.unit;
    const shown: Drawn[] = swap
      ? mergePlaces([], parts.places)
      : overGlyphs(model.shown, parts.places, 0);
    setModel({
      value,
      text: parts.text,
      unit: parts.unit,
      shown,
      rolls: swap
        ? nextRolls({}, parts.places, 0)
        : // A place on its way out keeps where its column stood.
          {
            ...model.rolls,
            ...nextRolls(model.rolls, parts.places, Math.sign(value - model.value)),
          },
      swaps: swap ? model.swaps + 1 : model.swaps,
      mask: model.mask,
    });
  }

  // A frame after the digits stood behind their glyphs, the columns turn back to them.
  useEffect(() => {
    if (model.mask !== "showing") return;
    const frame = requestAnimationFrame(() =>
      setModel((current) => (current.mask === "showing" ? { ...current, mask: "open" } : current)),
    );
    return () => cancelAnimationFrame(frame);
  }, [model.mask]);

  // Once the digits have turned into glyphs the value leaves the page, with every place of it.
  const hide = useRef(hidden);
  useEffect(() => {
    hide.current = hidden;
  });
  useEffect(() => {
    if (model.mask !== "hiding") return;
    const timer = window.setTimeout(
      () =>
        setModel((current) =>
          current.mask === "hiding" ? hide.current(current.swaps + 1) : current,
        ),
      hideAfter(maskLength),
    );
    return () => window.clearTimeout(timer);
  }, [model.mask, maskLength]);

  // A place that left is taken out once nothing moves on it any more: when its last transition
  // has ended, or at once if none started (reduced motion closes it without one).
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!model.shown.some((place) => place.leaving)) return;
    const frame = requestAnimationFrame(() => {
      const still = [...(root.current?.querySelectorAll<HTMLElement>("[data-leaving]") ?? [])]
        .filter((element) => element.getAnimations().length === 0)
        .map((element) => element.dataset.key);
      if (still.length > 0) {
        setModel((current) => drop(current, (place) => still.includes(place.key)));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [model.shown]);
  const settled = (event: TransitionEvent<HTMLSpanElement>, key: string) => {
    if (event.target !== event.currentTarget) return;
    if (event.currentTarget.getAnimations().length > 0) return;
    setModel((current) => drop(current, (place) => place.key === key));
  };

  // Text is read in the digits 0 to 9.
  const digits =
    typeof format === "function" ? undefined : digitsOf(numberFormat(locale ?? tag, format));
  return (
    // `min-w-max`: its places can close to nothing, so in a row without room they would.
    <span
      ref={mergeRefs(root, ref)}
      data-slot="rolling-number"
      data-live={live ? "" : undefined}
      data-masked={model.mask === "open" ? undefined : ""}
      className={cn("inline-flex min-w-max tabular-nums", className)}
      style={digits ? ({ "--rolling-digits": digits, ...style } as CSSProperties) : style}
      {...props}
    >
      <span className="sr-only" suppressHydrationWarning>
        {masked ? (maskedLabel ?? messages.masked.hidden) : model.text}
      </span>
      {columns ? (
        <span key={model.swaps} aria-hidden className="inline-flex select-none">
          {model.shown.map((place) => (
            <span
              key={place.key}
              data-slot="rolling-number-place"
              data-key={place.key}
              data-leaving={place.leaving ? "" : undefined}
              data-glyph={place.glyph === undefined ? undefined : ""}
              data-still={place.still ? "" : undefined}
              style={
                place.glyph === undefined ? undefined : ({ "--slot": place.glyph } as CSSProperties)
              }
              onTransitionEnd={(event) => {
                if (place.leaving) settled(event, place.key);
              }}
              onTransitionCancel={(event) => {
                if (place.leaving) settled(event, place.key);
              }}
            >
              {place.kind === "digit" ? (
                <span data-slot="rolling-number-window">
                  <span
                    data-slot="rolling-number-column"
                    style={{ "--roll": model.rolls[place.key] ?? place.digit } as CSSProperties}
                  />
                </span>
              ) : place.kind === "symbol" ? (
                <span data-slot="rolling-number-symbol">{place.text}</span>
              ) : null}
              {place.glyph === undefined ? null : (
                <MaskedGlyph index={place.glyph} reel={REEL} seed={seed} />
              )}
            </span>
          ))}
        </span>
      ) : model.mask === "hidden" ? (
        // As the server writes a masked figure: what stands around the digits, and the glyphs.
        <span aria-hidden className="inline-flex whitespace-pre select-none">
          {model.shown.map((place) =>
            place.kind === "symbol" && place.key !== "post" ? place.text : null,
          )}
          <MaskedGlyphs count={maskLength} seed={seed} />
          {model.shown.map((place) =>
            place.kind === "symbol" && place.key === "post" ? place.text : null,
          )}
        </span>
      ) : (
        <span aria-hidden suppressHydrationWarning className="whitespace-pre">
          {model.text}
        </span>
      )}
    </span>
  );
}

/** The model without the leaving places that `which` names, and without their columns. */
function drop(model: Model, which: (place: Drawn) => boolean): Model {
  const gone = model.shown.filter((place) => place.leaving && which(place));
  if (gone.length === 0) return model;
  const rolls = { ...model.rolls };
  for (const place of gone) delete rolls[place.key];
  return { ...model, shown: model.shown.filter((place) => !gone.includes(place)), rolls };
}
