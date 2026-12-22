"use client";

import { Globe02Icon, SearchAddIcon } from "@hugeicons/core-free-icons";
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
import { heatStepColor, type HeatTone } from "@/components/heatmap/heat-scale";
import { Icon } from "@/components/icon/icon";
import { linkVariants } from "@/components/link/link-variants";
import { useMasked } from "@/components/masked/mask-context";
import { maskUnit } from "@/components/masked/mask-unit";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { useAmount } from "@/internal/chart/amount";
import { forcedBox } from "@/internal/chart/forced-colors";
import { axisFormat, type ChartNumberFormat } from "@/internal/chart/format";
import { renderAs } from "@/internal/render-as";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { type Counted, MapCountries, MapMarks, ReadMark, ReadOutline } from "./map-shapes";
import type { WorldMapCountry } from "./types";
import {
  countryAt,
  countryName,
  countryNear,
  frameOf,
  HEIGHT,
  PLACES,
  roomOf,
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
  /** In the readout's place where every amount is from nowhere the map knows. */
  nowhere: string;
  /** The key that shows the whole world, and the one back to where most of the amount is. */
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
  /**
   * What stands in the place of the readout while there is no amount at all. (Where there are some,
   * but none from a known country, the map says that: `words.nowhere`.)
   */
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

/** As many letters as the glyphs of a hidden amount take. */
const GLYPHS = "000000";

/**
 * A part of the line above that shows only where the line has room for it whole, told from how
 * many `letters` the line then has: about the width of so many, a little more to be sure. So it is
 * right in the server's page and nothing is measured. (A name can differ by a word between the
 * server and the browser, and its length with it: the server's stays.)
 */
function WhereRoom({ letters, children }: { letters: number; children: ReactNode }) {
  const width = (letters * 0.46 + 5).toFixed(1);
  return (
    <span
      suppressHydrationWarning
      className="overflow-hidden whitespace-pre"
      style={{ maxWidth: `calc((100cqw - ${width}em) * 999)` }}
    >
      {children}
    </span>
  );
}

/** A mark of a small country that a pointer can be on. */
const MARK = '[data-slot="world-map-mark"][data-code]';
/** The frame of the whole world, so that the zoom goes from one to the other. */
const WORLD = [0, 0, WIDTH, HEIGHT] as const;

/** How many countries without a place on the map are named before the rest is counted. */
const MOST_OFF_MAP = 3;

export function WorldMap({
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
  ...props
}: WorldMapProps) {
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
    const valueOf = (code: string) => rows.get(code)?.value ?? 0;
    const steps = stepsOf(ranked.map(valueOf));
    return new Map(
      ranked.flatMap((code, rank): [string, Counted][] => {
        const row = rows.get(code)?.row;
        return row ? [[code, { row, step: steps[rank] ?? 0, room: roomOf(code, valueOf) }]] : [];
      }),
    );
  }, [ranked, rows]);
  const frame = useMemo(
    () => frameOf(ranked, (code) => rows.get(code)?.value ?? 0),
    [ranked, rows],
  );
  const framed = frame !== null && !whole;

  const opens = (row: WorldMapCountry | undefined) =>
    row !== undefined &&
    (row.href !== undefined || row.render !== undefined || onCountryPress !== undefined);
  const pressable = ranked.some((code) => opens(rows.get(code)?.row));

  const words: WorldMapWords = {
    chart: messages.charts.map,
    hint: pressable ? messages.charts.hintCountriesOpen : messages.charts.hintCountries,
    most: messages.charts.mostCountry,
    offMap: messages.charts.offMap,
    nowhere: messages.charts.nowhere,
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
   * („Falklandinseln“, „Falklandinseln (Malwinen)“): then the server's stays, and nothing is drawn
   * again for it.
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

  const codeOn = (node: EventTarget | null): string | null =>
    node instanceof Element
      ? (node.closest("[data-code]")?.getAttribute("data-code") ?? null)
      : null;

  /**
   * Where a pointer is, in units of the map, with how many px one is, and what is drawn there. Read
   * from the point and not from the event's target: a browser hands a tap to something it takes for
   * pressable close by, so one on Germany's edge arrived at the Netherlands.
   */
  const placeOf = (event: PointerEvent) => {
    const box = layer.current?.ownerSVGElement?.getBoundingClientRect();
    if (!layer.current || !box?.width) return null;
    const px = box.width / WIDTH;
    // As it stands now: while the map zooms, somewhere between the world and its frame.
    const { a, e, f } = new DOMMatrix(getComputedStyle(layer.current).transform);
    const at = [
      ((event.clientX - box.left) / px - e) / a,
      ((event.clientY - box.top) / px - f) / a,
    ] as const;
    const root = layer.current.getRootNode();
    const under =
      root instanceof Document || root instanceof ShadowRoot
        ? root.elementsFromPoint(event.clientX, event.clientY)
        : [];
    const [top] = under;
    // Marks cover one another where islands are close, and the one drawn last is not the one meant.
    const marks = top?.matches(MARK)
      ? under.filter((node) => node.matches(MARK)).flatMap((node) => codeOn(node) ?? [])
      : [];
    return { at, scale: px * a, drawn: countryAt(at, marks, codeOn(top ?? null)) };
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const drawn = placeOf(event)?.drawn ?? null;
    if (drawn !== pointed) setPointed(drawn);
  };
  const onPointerDown = (event: PointerEvent) => {
    finger.current = event.pointerType !== "mouse";
    if (!finger.current) return;
    const place = placeOf(event);
    setPointed(place && countryNear(place.at, place.drawn, place.scale, ranked));
    setTouched(true);
  };
  // Before the links: a tap names the country, and its name in the readout leads on.
  const onClickCapture = (event: MouseEvent) => {
    if (!finger.current) return;
    event.preventDefault();
    event.stopPropagation();
  };
  const onClick = (event: MouseEvent) => {
    const row = counted.get(codeOn(event.target) ?? "")?.row;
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
    // The keys go to every country, so the map shows the whole world once they leave its frame.
    const [x, y] = PLACES.get(code)?.at ?? [0, 0];
    if (frame && (x < frame[0] || x > frame[2] || y < frame[1] || y > frame[3])) setWhole(true);
  };

  // --- drawing ------------------------------------------------------------------------------------

  const active = pointed ?? (keyed !== null && counted.has(keyed) ? keyed : null);
  // While none is read, the line above names the one with the most, and the map shows which it is.
  const read = active ?? (summary === undefined ? (ranked[0] ?? null) : null);
  const outlined = read === null ? undefined : PLACES.get(read);

  /**
   * What the line above says, in its parts. Where it is too short for all of them the unit goes
   * first (the figure's title mostly says it too), then the second fact, and only then is the name
   * cut, never the amount.
   */
  const line = (code: string) => {
    const first = active === null && ranked.length > 1 ? `${words.most}: ` : "";
    const found = rows.get(code);
    const text = masked ? undefined : found?.row.text;
    const value = text ?? written.value(found?.value ?? 0);
    const counts = masked ? unit?.other : text === undefined && written.unit(found?.value ?? 0);
    const detail = detailOf(code);
    const least =
      `${first}${nameOf(code)}${masked ? GLYPHS : value}`.length + (detail?.length ?? 0);
    return (
      <>
        <span
          aria-hidden
          className={cn("size-2.5 shrink-0 rounded-[3px]", forcedBox.kept)}
          style={{ backgroundColor: colorOf(code) }}
        />
        <span className="min-w-0 truncate text-fg">
          {first}
          {linked(code, nameLink)}
        </span>
        <span className="flex shrink-0 text-fg-muted tabular-nums">
          <span>
            · {masked ? <MaskedValue unit={maskUnit(language, axisFormat(format))} /> : value}
          </span>
          {counts && <WhereRoom letters={least + counts.length}> {counts}</WhereRoom>}
          {detail !== undefined && <WhereRoom letters={least}> · {detail}</WhereRoom>}
        </span>
      </>
    );
  };

  const none = empty === undefined ? messages.charts.empty : empty;
  const nothing = elsewhere.length > 0 ? words.nowhere : none;
  const shapes = { counted, tone, drawIn, pressable };
  const reading = outlined && {
    place: outlined,
    color: colorOf(outlined.code),
    tone,
    named: active === null,
  };
  const readCounted = outlined && counted.get(outlined.code);
  const [left, top, right, bottom] = frame ?? [0, 0, WIDTH, HEIGHT];
  const plot = (
    <div
      ref={map}
      data-slot="world-map-map"
      data-framed={framed || undefined}
      role="group"
      aria-roledescription={words.chart}
      aria-label={`${label}. ${words.hint}`}
      tabIndex={ranked.length > 0 ? 0 : undefined}
      onKeyDown={onKeyDown}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerLeave={(event) => event.pointerType === "mouse" && setPointed(null)}
      onClickCapture={onClickCapture}
      onClick={onClick}
      onBlur={() => {
        setKeyed(null);
        setSaid("");
      }}
      className="min-w-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      style={{ "--map-zoom": framed ? zoomOf(frame) : 1 } as CSSProperties}
    >
      <div
        data-slot="world-map-view"
        style={
          {
            "--cut-left": left > 0 ? 1 : 0,
            "--cut-top": top > 0 ? 1 : 0,
            "--cut-right": right < WIDTH ? 1 : 0,
            "--cut-bottom": bottom < HEIGHT ? 1 : 0,
          } as CSSProperties
        }
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          aria-hidden
          className="block h-auto w-full touch-manipulation overflow-visible"
        >
          <g
            ref={layer}
            className="transition-[transform] spring-glide motion-reduce:transition-none"
            style={{ transform: framed ? transformOf(frame) : transformOf(WORLD) }}
          >
            <MapCountries {...shapes} />
            {reading?.named && <ReadOutline {...reading} />}
            <MapMarks {...shapes} order={ranked} />
            {reading && !reading.named && <ReadOutline {...reading} />}
            {reading && readCounted && (
              <ReadMark {...reading} counted={readCounted} pressable={pressable} />
            )}
          </g>
        </svg>
      </div>
    </div>
  );

  const offMap = elsewhere.length > 0 && (
    <p
      aria-hidden
      data-slot="world-map-elsewhere"
      className="flex flex-wrap gap-x-3 text-xs text-fg-muted"
    >
      <span>{words.offMap}:</span>
      {elsewhere.slice(0, MOST_OFF_MAP).map((code) => (
        <span key={code} className="flex max-w-full gap-x-1.5 whitespace-nowrap">
          <span className="min-w-0 truncate">{named(code)}</span>
          <span className="text-fg-body tabular-nums">{amountDrawn(code)}</span>
        </span>
      ))}
      {elsewhere.length > MOST_OFF_MAP && (
        <span>{messages.charts.others(elsewhere.length - MOST_OFF_MAP)}</span>
      )}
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
        "min-w-0",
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
      <div className="@container flex min-w-0 flex-col gap-3">
        <div
          data-slot="world-map-head"
          // By width alone, never by whether there is a key, so nothing moves when amounts arrive.
          className="flex flex-col gap-x-4 gap-y-1 @2xl:flex-row @2xl:items-center"
        >
          <div className="@container min-w-0 flex-1">
            <p
              aria-hidden
              data-slot="world-map-readout"
              className="flex h-5 min-w-0 items-center gap-x-2 text-sm whitespace-nowrap"
            >
              {ranked.length === 0 && active === null ? (
                <span className="min-w-0 truncate text-fg-muted">{nothing}</span>
              ) : read !== null ? (
                line(read)
              ) : (
                <span className="min-w-0 truncate text-fg-muted">{summary}</span>
              )}
            </p>
          </div>
          <div className="flex min-h-5 flex-wrap items-center justify-between gap-x-3">
            <HeatLegend className="shrink-0" labels={scaleLabels} tone={tone} />
            {frame && (
              <Button
                variant="quiet"
                size="sm"
                // At the line's end also where it has to wrap (long words at the scale's ends).
                className="-my-1 -mr-(--control-pad-sm) ml-auto max-w-full"
                onClick={() => setWhole(!whole)}
              >
                <Icon icon={whole ? SearchAddIcon : Globe02Icon} size={14} />
                {/* As wide as the longer word, so nothing around it moves when it changes. Beside
                    the scale there is room for it from a phone of 360px on; below, its icon. */}
                <span className="sr-only @[17.4rem]:not-sr-only @[17.4rem]:grid">
                  {[words.wholeMap, words.framedMap].map((word, index) => (
                    <span
                      key={index}
                      className={cn(
                        "col-start-1 row-start-1 text-start",
                        index === (whole ? 0 : 1) && "invisible",
                      )}
                    >
                      {word}
                    </span>
                  ))}
                </span>
              </Button>
            )}
          </div>
        </div>
        {plot}
        {offMap}
      </div>

      {readable(entries)}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}
