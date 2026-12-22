"use client";

import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/button/button";
import { HeatLegend } from "@/components/heatmap/heat-legend";
import { heatMix, heatStepColor, type HeatTone } from "@/components/heatmap/heat-scale";
import { linkVariants } from "@/components/link/link-variants";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { useAmount } from "@/internal/chart/amount";
import { forcedBox } from "@/internal/chart/forced-colors";
import { axisFormat, type ChartNumberFormat } from "@/internal/chart/format";
import { lane, laneAt } from "@/internal/chart/lane";
import { Readout } from "@/internal/chart/readout";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { type Counted, MapCountries, MapMarks, ReadMark, ReadOutline } from "./map-shapes";
import type { WorldMapCountry } from "./types";
import {
  type Box,
  countryName,
  countryUnder,
  frameOf,
  HEIGHT,
  PLACES,
  stepsOf,
  tallyOf,
  transformOf,
  WIDTH,
  zoomOf,
} from "./world";

/** The words a `WorldMap` says on its own (`words`). */
export type WorldMapWords = {
  /** What assistive tech calls the map: „Weltkarte“. */
  chart: string;
  /** How its keyboard is explained after its name. */
  hint: string;
  /** Before the country with the most, while none is read: „Am meisten“. */
  most: string;
  /** Before what the map has no place for: „Nicht auf der Karte“. */
  offMap: string;
  /** The key that shows the whole world on a phone, and the one back to the frame. */
  wholeMap: string;
  framedMap: string;
};

export type WorldMapProps = Omit<ComponentProps<"figure">, "children"> & {
  /** The countries with their amounts, in any order. One left out has none. */
  data: readonly WorldMapCountry[];
  /** What the map shows, in a few words: its accessible name and the name of its table. */
  label: string;
  /**
   * What the line above says while no country is read: „Vier von fünf Bestellungen kommen aus dem
   * Inland.“ The country with the most when left out („Am meisten: Deutschland · 412 Besucher“).
   */
  summary?: string;
  /** What is counted: `{ one: "Besucher", other: "Besucher" }`. */
  unit?: { one: string; other: string };
  /**
   * How amounts are written: `Intl.NumberFormat` options, or bands of them by size
   * (`ChartNumberFormat`) for amounts that span orders of magnitude.
   */
  format?: ChartNumberFormat;
  /** The language of the names and the numbers; the `LocaleProvider`'s when left out. */
  locale?: string;
  /**
   * The hue the steps run to. `accent` (the default) runs from the trough to Indigo; `neutral`
   * runs to the text colour, for a page where Indigo is spent.
   */
  tone?: HeatTone;
  /** The words at the two ends of the scale. */
  scaleLabels?: [less: string, more: string];
  /**
   * Whether the countries come in from west to east where the map first shows (the default, as
   * every chart draws itself in). Off under reduced motion.
   */
  drawIn?: boolean;
  /**
   * Whether the amounts are hidden: glyphs stand in their place and assistive tech hears
   * „Ausgeblendet“, while the countries keep their colours. So the map still tells where, and
   * nothing tells how much. Left out, it follows the nearest `MaskProvider`.
   */
  masked?: boolean;
  /**
   * Told which country with an amount was pressed: by a click, by Enter on the one the keys are
   * on, or on a touch screen by its name in the readout, since a tap on the map only reads. The
   * country is the caller's own object. One with an `href` or a `render` is a link instead.
   */
  onCountryPress?: (country: WorldMapCountry) => void;
  /** What stands in the place of the readout while no country has an amount. */
  empty?: ReactNode;
  /**
   * The map's own words, for one map worded without a `LocaleProvider`. Each one left out is the
   * provider's. (The ends of the scale are `scaleLabels`.)
   */
  words?: Partial<WorldMapWords>;
};

/**
 * A country's name in the readout where it leads somewhere: a row's name, and underlined on a touch
 * screen, where it is the way on and nothing hovers.
 */
const nameLink = cn(linkVariants({ variant: "row" }), "pointer-coarse:decoration-current");

/** Only for the pick (#532): where the country being read is named. */
export type Arrangement = "line" | "sheet" | "list";

/** How many countries without a place on the map are named before the rest is counted. */
const MOST_OFF_MAP = 3;
/** How many countries the list beside the map names. */
const LISTED = 7;

/** Where a country's top middle stands, as shares of the map's box, in the world or in a frame. */
function placeIn(box: Box, frame: Box | null): { x: number; y: number } {
  const [left, top] = frame ?? [0, 0];
  const zoom = frame ? zoomOf(frame) : 1;
  return {
    x: (((box[0] + box[2]) / 2 - left) * zoom) / WIDTH,
    y: ((box[1] - top) * zoom) / HEIGHT,
  };
}

export function WorldMapFigure({
  data,
  label,
  summary,
  unit,
  format,
  locale,
  tone = "accent",
  scaleLabels,
  drawIn = true,
  masked: maskedProp,
  onCountryPress,
  empty,
  words: wordsProp,
  className,
  arrangement,
  ...props
}: WorldMapProps & { arrangement: Arrangement }) {
  const { messages, tag } = useLocale();
  const language = locale ?? tag;
  const masked = useMasked(maskedProp);
  const written = useAmount(unit, format, language);
  const layer = useRef<SVGGElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  /** Whether the press under way came from a finger: a tap reads and never leads away. */
  const finger = useRef(false);
  const [pointed, setPointed] = useState<string | null>(null);
  const [keyed, setKeyed] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [said, setSaid] = useState("");
  const [whole, setWhole] = useState(false);

  const { rows, ranked, elsewhere } = useMemo(() => tallyOf(data), [data]);
  const counted = useMemo(() => {
    const steps = stepsOf(ranked.map((code) => rows.get(code)?.value ?? 0));
    return new Map(
      ranked.flatMap((code, rank): [string, Counted][] => {
        const row = rows.get(code)?.row;
        return row ? [[code, { row, step: steps[rank] ?? 0 }]] : [];
      }),
    );
  }, [ranked, rows]);
  const frame = useMemo(
    () => frameOf(ranked, (code) => rows.get(code)?.value ?? 0),
    [ranked, rows],
  );

  const opens = (row: WorldMapCountry | undefined) =>
    row !== undefined &&
    (row.href !== undefined || row.render !== undefined || onCountryPress !== undefined);
  const pressable = ranked.some((code) => opens(rows.get(code)?.row));

  const words: WorldMapWords = {
    chart: messages.charts.map,
    hint: pressable ? messages.charts.hintCountriesOpen : messages.charts.hintCountries,
    most: messages.charts.most,
    offMap: messages.charts.offMap,
    wholeMap: messages.charts.wholeMap,
    framedMap: messages.charts.framedMap,
    ...wordsProp,
  };

  // --- what is said of a country ------------------------------------------------------------------

  const nameOf = (code: string) => rows.get(code)?.row.name ?? countryName(code, language);
  /** The amount in words; „Ausgeblendet“ while the amounts are hidden. */
  const amountSaid = (code: string): string => {
    if (masked) return messages.masked.hidden;
    const found = rows.get(code);
    return found?.row.text ?? written.amount(found?.value ?? 0);
  };
  const detailOf = (code: string) => (masked ? undefined : rows.get(code)?.row.detail);
  const sentence = (code: string) =>
    [`${nameOf(code)}: ${amountSaid(code)}`, detailOf(code)].filter(Boolean).join(", ");
  /** The amount as it is drawn: hidden, the glyphs, with the unit in a form that gives no hint. */
  const amountDrawn = (code: string): ReactNode =>
    masked ? (
      <>
        <MaskedValue unit={maskUnit(language, axisFormat(format))} />
        {unit && ` ${unit.other}`}
      </>
    ) : (
      amountSaid(code)
    );
  const colorOf = (code: string) => heatStepColor(counted.get(code)?.step ?? 0, tone);

  /**
   * A name `Intl` wrote. The server's list of names and the browser's can differ by a word
   * („Türkei“, „Türkiye“): then the server's stays, and nothing is drawn again for it.
   */
  const named = (code: string) => <span suppressHydrationWarning>{nameOf(code)}</span>;
  /** A country's name, as its link or its key where it leads somewhere. */
  const linked = (code: string, className?: string) => {
    const row = rows.get(code)?.row;
    if (!row || !counted.has(code) || !opens(row)) return named(code);
    if (row.href === undefined && row.render === undefined) {
      return (
        <button
          type="button"
          tabIndex={-1}
          data-country={code}
          className={className}
          onClick={() => onCountryPress?.(row)}
        >
          {named(code)}
        </button>
      );
    }
    return renderAs(
      "a",
      row.render,
      { href: row.href, "data-country": code, className, children: named(code) },
      { tabIndex: -1 },
    );
  };

  // --- the pointer --------------------------------------------------------------------------------

  // A country read by a touch stays read until the next touch elsewhere.
  useEffect(() => {
    if (!touched) return;
    const away = (event: globalThis.PointerEvent) => {
      // The figure's own readout names it and may lead on, so a press there keeps it.
      const figure = map.current?.closest('[data-slot="world-map"]');
      if (event.target instanceof Node && figure?.contains(event.target)) return;
      setPointed(null);
      setTouched(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [touched]);

  const codeAt = (event: MouseEvent): string | null =>
    event.target instanceof Element
      ? (event.target.closest("[data-code]")?.getAttribute("data-code") ?? null)
      : null;

  /** Where a finger landed, in units of the map, with how many px one is: in the world or framed. */
  const placeOf = (event: PointerEvent) => {
    const svg = layer.current?.ownerSVGElement;
    if (!layer.current || !svg) return null;
    const box = svg.getBoundingClientRect();
    const px = box.width / WIDTH;
    if (px === 0) return null;
    const { a, e, f } = new DOMMatrix(getComputedStyle(layer.current).transform);
    const x = ((event.clientX - box.left) / px - e) / a;
    const y = ((event.clientY - box.top) / px - f) / a;
    return { at: [x, y] as const, scale: px * a };
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const code = codeAt(event);
    if (code !== pointed) setPointed(code);
  };
  const onPointerDown = (event: PointerEvent) => {
    finger.current = event.pointerType !== "mouse";
    if (!finger.current) return;
    const place = placeOf(event);
    const on = codeAt(event);
    setPointed(place ? countryUnder(place.at, on, place.scale, ranked) : on);
    setTouched(true);
  };
  // Before the links: a tap names the country, and its name in the readout leads on.
  const onClickCapture = (event: MouseEvent) => {
    if (!finger.current) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const onClick = (event: MouseEvent) => {
    const row = counted.get(codeAt(event) ?? "")?.row;
    if (!row || row.href !== undefined || row.render !== undefined) return;
    onCountryPress?.(row);
  };

  // --- the keyboard -------------------------------------------------------------------------------

  /** Follows a country's link as a click on it would, with the keys held: its row in the table. */
  const open = (code: string, { ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent) => {
    const row = counted.get(code)?.row;
    if (!row || !opens(row)) return false;
    table.current?.querySelector(`[data-country="${code}"]`)?.dispatchEvent(
      new window.MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        ctrlKey,
        metaKey,
        shiftKey,
        altKey,
      }),
    );
    return true;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (ranked.length === 0) return;
    const last = ranked.length - 1;
    const from = keyed === null ? -1 : ranked.indexOf(keyed);
    let to: number;
    switch (event.key) {
      // From the country with the most to the one with the least, whichever way they lie.
      case "ArrowRight":
      case "ArrowDown":
        to = Math.min(last, from + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        to = Math.max(0, from - 1);
        break;
      case "Home":
        to = 0;
        break;
      case "End":
        to = last;
        break;
      case "Enter":
        if (from >= 0 && open(ranked[from] ?? "", event)) event.preventDefault();
        return;
      case "Escape":
        if (from < 0) return;
        event.preventDefault();
        setKeyed(null);
        // Emptied, so a country is said again when the reader comes back to it.
        setSaid("");
        return;
      default:
        return;
    }
    event.preventDefault();
    const code = ranked[to];
    if (code === undefined) return;
    setPointed(null);
    setKeyed(code);
    setSaid(sentence(code));
    // The keys go to every country, so a narrow map shows the world once they leave its frame.
    const box = PLACES.get(code)?.box;
    if (
      frame &&
      box &&
      (box[2] < frame[0] || box[0] > frame[2] || box[3] < frame[1] || box[1] > frame[3])
    ) {
      setWhole(true);
    }
  };

  // --- drawing ------------------------------------------------------------------------------------

  const active = pointed ?? (keyed !== null && counted.has(keyed) ? keyed : null);
  const reading = active === null ? undefined : PLACES.get(active);
  const read = active ?? (summary === undefined ? (ranked[0] ?? null) : null);

  const swatch = (code: string) => (
    <span
      aria-hidden
      className={cn("size-2.5 shrink-0 rounded-[3px]", forcedBox.kept)}
      style={{ backgroundColor: colorOf(code) }}
    />
  );
  const scale = ranked.length > 0 && (
    <HeatLegend className="shrink-0" labels={scaleLabels} tone={tone} />
  );
  const view = frame && (
    <Button
      variant="quiet"
      size="sm"
      className="-my-1 -mr-(--control-pad-sm) @lg:hidden"
      onClick={() => setWhole(!whole)}
    >
      {whole ? words.framedMap : words.wholeMap}
    </Button>
  );
  const nothing = empty === undefined ? messages.charts.empty : empty;

  /** On a narrow map: whether it shows its frame, by a class, so the server draws the right one. */
  const framed = frame !== null && !whole;
  const shapes = { counted, tone, drawIn, pressable };
  const drawing = (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-hidden
      className={cn(
        "block h-auto w-full touch-manipulation overflow-visible",
        // Cut at its box while it shows a frame; the world keeps the marks at its edges whole.
        "transition-[clip-path] spring-glide [clip-path:inset(-8px)] motion-reduce:transition-none",
        "[--map-mark:8px]",
        framed ? "@max-lg:[clip-path:inset(0px)]" : "@max-lg:[--map-mark:6px]",
      )}
    >
      <g
        ref={layer}
        className={cn(
          "transition-[transform] spring-glide motion-reduce:transition-none",
          framed && "@max-lg:[transform:var(--map-frame)]",
        )}
        style={frame ? ({ "--map-frame": transformOf(frame) } as CSSProperties) : undefined}
      >
        <MapCountries {...shapes} />
        {reading && <ReadOutline place={reading} color={colorOf(reading.code)} />}
        <MapMarks {...shapes} order={ranked} />
        {reading && counted.has(reading.code) && (
          <ReadMark place={reading} color={colorOf(reading.code)} />
        )}
      </g>
    </svg>
  );
  const quiet = arrangement === "list";
  const plot = (
    <div
      ref={map}
      data-slot="world-map-map"
      {...(!quiet && {
        role: "group",
        "aria-roledescription": words.chart,
        "aria-label": `${label}. ${words.hint}`,
        tabIndex: ranked.length > 0 ? 0 : undefined,
        onKeyDown,
      })}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerLeave={(event) => event.pointerType === "mouse" && setPointed(null)}
      onClickCapture={onClickCapture}
      onClick={onClick}
      onBlur={() => {
        setKeyed(null);
        setSaid("");
      }}
      className="relative min-w-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      {drawing}
      {arrangement === "sheet" && reading && (
        <Sheet box={reading.box} frame={frame} whole={whole}>
          <Readout
            title={nameOf(reading.code)}
            rows={[
              {
                key: "amount",
                color: heatMix(counted.get(reading.code)?.step ?? 0, "var(--heat)"),
                mark: counted.has(reading.code) ? "swatch" : "empty",
                value:
                  rows.get(reading.code)?.row.text ??
                  written.value(rows.get(reading.code)?.value ?? 0),
                masked: masked ? maskUnit(language, axisFormat(format)) : undefined,
                label: [
                  rows.get(reading.code)?.row.text === undefined &&
                    written.unit(rows.get(reading.code)?.value ?? 0),
                  detailOf(reading.code),
                ]
                  .filter(Boolean)
                  .join(" · "),
              },
            ]}
          />
        </Sheet>
      )}
    </div>
  );

  const offMap = elsewhere.length > 0 && (
    <p aria-hidden data-slot="world-map-elsewhere" className="text-xs text-fg-muted">
      {words.offMap}:{" "}
      {elsewhere.slice(0, MOST_OFF_MAP).map((code, index) => (
        <span key={code}>
          {index > 0 && " · "}
          {named(code)}, <span className="whitespace-nowrap tabular-nums">{amountDrawn(code)}</span>
        </span>
      ))}
      {elsewhere.length > MOST_OFF_MAP &&
        ` · ${messages.charts.others(elsewhere.length - MOST_OFF_MAP)}`}
    </p>
  );

  const entries = [...ranked, ...elsewhere];
  const readable = (codes: readonly string[]) => (
    // Hidden by a box around it, as a table's caption would leak in Safari.
    <div ref={table} className="sr-only">
      <table aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{messages.charts.country}</th>
            <th scope="col">{unit?.other ?? messages.charts.amount}</th>
          </tr>
        </thead>
        <tbody>
          {codes.map((code) => (
            <tr key={code}>
              <th scope="row">{linked(code)}</th>
              <td>{[amountSaid(code), detailOf(code)].filter(Boolean).join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <figure
      data-slot="world-map"
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-col gap-3",
        // The line between two countries is the ground they stand on; in forced colours it is the
        // system's text colour, so a country without an amount still has its shape.
        "[--map-edge:var(--lf-ground)] in-data-[slot=card]:[--map-edge:var(--lf-surface)]",
        "forced-colors:[--map-edge:CanvasText]",
        className,
      )}
      style={
        {
          "--heat": tone === "accent" ? "var(--lf-series-1)" : "var(--lf-text)",
        } as CSSProperties
      }
      {...props}
    >
      {arrangement === "line" && (
        <div className="@container flex min-w-0 flex-col gap-3">
          <div
            data-slot="world-map-head"
            className="flex flex-col items-start gap-x-4 gap-y-1 @lg:flex-row @lg:items-center @lg:justify-between"
          >
            {/* One line at any width. What does not fit wraps into the line that is cut off: the
                second fact goes whole, and only then the name is cut, never the amount. */}
            <p
              aria-hidden
              data-slot="world-map-readout"
              className="flex h-5 max-w-full min-w-0 flex-wrap items-center gap-x-1 overflow-hidden text-sm whitespace-nowrap"
            >
              {ranked.length === 0 && active === null ? (
                <span className="max-w-full min-w-0 truncate text-fg-muted">{nothing}</span>
              ) : read !== null ? (
                <>
                  <span className="flex h-5 max-w-full min-w-0 items-center gap-x-2">
                    {swatch(read)}
                    <span className="min-w-0 truncate text-fg">
                      {active === null && ranked.length > 1 && `${words.most}: `}
                      {linked(read, nameLink)}
                    </span>
                    <span className="shrink-0 text-fg-muted tabular-nums">
                      · {amountDrawn(read)}
                    </span>
                  </span>
                  {detailOf(read) !== undefined && (
                    <span className="h-5 text-fg-muted tabular-nums">· {detailOf(read)}</span>
                  )}
                </>
              ) : (
                <span className="max-w-full min-w-0 truncate text-fg-muted">{summary}</span>
              )}
            </p>
            {(scale || view) && (
              <div className="flex w-full items-center justify-between gap-4 @lg:w-auto">
                {scale}
                {view}
              </div>
            )}
          </div>
          {plot}
          {offMap}
        </div>
      )}

      {arrangement === "sheet" && (
        <div className="@container flex min-w-0 flex-col gap-3">
          {ranked.length === 0 && <p className="text-sm text-fg-muted">{nothing}</p>}
          {plot}
          <div className="flex min-h-5 items-center justify-between gap-4 @lg:justify-end">
            {scale}
            {view}
          </div>
          {offMap}
        </div>
      )}

      {quiet && (
        <div className="@container min-w-0">
          <div className="grid gap-x-8 gap-y-4 @2xl:grid-cols-[minmax(0,1fr)_16rem] @2xl:items-center">
            <div className="flex min-w-0 flex-col gap-3">
              {plot}
              <div className="flex min-h-5 items-center justify-between gap-4 @2xl:justify-start">
                {scale}
                {view}
              </div>
            </div>
            {ranked.length === 0 ? (
              <p className="text-sm text-fg-muted">{nothing}</p>
            ) : (
              <CountryList
                codes={ranked}
                active={active}
                onActive={setPointed}
                row={(code) => (
                  <>
                    {swatch(code)}
                    <span className="min-w-0 truncate text-fg-body">{named(code)}</span>
                    <span className="ml-auto shrink-0 text-fg tabular-nums">
                      {masked
                        ? amountDrawn(code)
                        : (rows.get(code)?.row.text ?? written.value(rows.get(code)?.value ?? 0))}
                    </span>
                    {detailOf(code) !== undefined && (
                      <span className="w-[4ch] shrink-0 text-right text-fg-muted tabular-nums">
                        {detailOf(code)}
                      </span>
                    )}
                  </>
                )}
                rest={(count) => messages.charts.others(count)}
              />
            )}
          </div>
          {offMap}
        </div>
      )}

      {readable(entries)}
      {!quiet && (
        <p aria-live="polite" className="sr-only">
          {said}
        </p>
      )}
    </figure>
  );
}

/** What stands at a country, over the map: placed for the world and for the frame, by width. */
function Sheet({
  box,
  frame,
  whole,
  children,
}: {
  box: Box;
  frame: Box | null;
  whole: boolean;
  children: ReactNode;
}) {
  const world = placeIn(box, null);
  const framed = placeIn(box, frame);
  const place = ({ x, y }: { x: number; y: number }) => {
    const across = Math.min(Math.max(x, 0), 1);
    return {
      at: String(laneAt(across, 1 - Math.min(Math.max(y, 0), 1)).translate),
      along: `${Math.round((1 - across) * 1000) / 10}% -0.5rem`,
    };
  };
  const [wide, narrow] = [place(world), place(whole ? world : framed)];
  return (
    <div
      aria-hidden
      className={cn(
        lane,
        "z-10 [translate:var(--wide)] chart-follow @max-lg:[translate:var(--narrow)]",
      )}
      style={{ "--wide": wide.at, "--narrow": narrow.at } as CSSProperties}
    >
      <div
        className="absolute right-0 bottom-0 [translate:var(--wide-along)] chart-follow @max-lg:[translate:var(--narrow-along)]"
        style={{ "--wide-along": wide.along, "--narrow-along": narrow.along } as CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}

/** The countries with the most, and one line for the rest, which names what is read there. */
function CountryList({
  codes,
  active,
  onActive,
  row,
  rest,
}: {
  codes: readonly string[];
  active: string | null;
  onActive: (code: string | null) => void;
  row: (code: string) => ReactNode;
  rest: (count: number) => string;
}) {
  const listed = codes.slice(0, LISTED);
  const other = active !== null && !listed.includes(active) ? active : null;
  const line = "flex h-8 items-center gap-2 rounded-sm px-2 text-control";
  return (
    <ul className="flex min-w-0 flex-col">
      {listed.map((code) => (
        <li
          key={code}
          onPointerEnter={() => onActive(code)}
          onPointerLeave={() => onActive(null)}
          className={cn(line, active === code && "bg-hover")}
        >
          {row(code)}
        </li>
      ))}
      <li className={cn(line, other !== null && "bg-hover", "text-fg-muted")}>
        {other !== null ? row(other) : codes.length > LISTED && rest(codes.length - LISTED)}
      </li>
    </ul>
  );
}

export function WorldMap(props: WorldMapProps) {
  return <WorldMapFigure {...props} arrangement="line" />;
}
