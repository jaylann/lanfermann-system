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

import { HeatLegend } from "@/components/heatmap/heat-legend";
import { heatStepColor, type HeatTone } from "@/components/heatmap/heat-scale";
import { linkVariants } from "@/components/link/link-variants";
import { useMasked } from "@/components/masked/mask-context";
import { MaskedValue } from "@/components/masked/masked-glyphs";
import { useAmount } from "@/internal/chart/amount";
import { forcedBox } from "@/internal/chart/forced-colors";
import type { ChartNumberFormat } from "@/internal/chart/format";
import { swatchShape } from "@/internal/chart/swatch";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { type CountryNames, CountryTable, useCountryWords } from "./country-words";
import { MapKey } from "./map-key";
import {
  type Counted,
  MapCountries,
  MapMarks,
  NamedMark,
  NamedOutline,
  ReadMark,
  ReadOutline,
} from "./map-shapes";
import type { WorldMapCountry } from "./types";
import { wholeFromClasses, type WorldMapWholeFrom } from "./whole-from";
import {
  countryAt,
  countryNear,
  frameOf,
  HEIGHT,
  leads,
  PLACES,
  roomOf,
  standsIn,
  stepsOf,
  tallyOf,
  underAMark,
  viewOf,
  WIDTH,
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
  /**
   * The countries with their amounts, in any order. One left out has none. The same array from one
   * render of the page to the next keeps the map from being worked out again.
   */
  data: readonly WorldMapCountry[];
  /** What the map shows, in a few words: its accessible name and the name of its table. */
  label: string;
  /**
   * What the line above says while no country is read: „Vier von fünf kommen aus dem Inland.“ It is
   * one line, with room for about 40 letters on a narrow phone, and for hardly more in a card where
   * the map is just over 512px wide (293px, about 45 letters), since the scale and the key stand
   * beside it from there on. What is longer is cut, and only assistive tech hears all of it. Left
   * out, the country with the most („Am meisten: Deutschland · 412 Besucher“), and nothing where no
   * amount is above zero.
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
   * The page's own names for the countries, also for the ones `data` leaves out, which a pointer
   * reads too: a table by code (`{ BA: "Bosnien und Herzegowina" }`, which a Server Component can
   * pass), or a function of the code. A row's own `name` comes before it; a country it has no name
   * for keeps the everyday one of the map's language. A function outside the component, or one that
   * stays the same, keeps the table from being written again.
   */
  names?: CountryNames;
  /**
   * The hue the steps run to. `accent` (the default) runs from the trough to Indigo; `neutral`
   * runs to the text colour, for a page where Indigo is spent.
   */
  tone?: HeatTone;
  /**
   * Whether the map opens on the whole world, and not on the countries that bring most of the
   * amount: always, or from a width of its own on (`WorldMapWholeFrom`). `"@lg"` shows the world at
   * a glance on a wide card, and a phone, where Germany would be 7px wide, still opens close up.
   * With a width the view follows the map's width until the key or the arrow keys change it, or a
   * country is pressed or read with the arrows on the whole world; from then on it stays, also where
   * a page opens a pane beside the map and makes it narrower. It is right in the server's page, so
   * nothing zooms on load, nor on the whole world when the amounts arrive. The key says the way back
   * from the start. Without effect where the amounts come from far apart, as the map then shows the
   * whole world anyway.
   */
  defaultWhole?: boolean | WorldMapWholeFrom;
  /**
   * The words at the two ends of the scale, „Weniger“ and „Mehr“ when left out. Where the map is
   * between 32 and 42rem wide (512 to 671px) no words are shown there, also when they are the
   * page's own: the line above needs their room. So nothing may be said by them alone.
   */
  scaleLabels?: [less: string, more: string];
  /**
   * Whether the countries come in from west to east where the map first shows (the default, as
   * every chart draws itself in). Off under reduced motion.
   */
  drawIn?: boolean;
  /**
   * Whether the amounts are hidden: glyphs stand in their place and assistive tech hears
   * „Ausgeblendet“, while the countries keep their colours. So the map still tells where, and
   * nothing tells how much; a country without an amount says so („Frankreich · 0 Besucher“), as it
   * does while they are shown. A `summary` is the caller's sentence and stays as it is. Left out, it
   * follows the nearest `MaskProvider`.
   */
  masked?: boolean;
  /**
   * Told which country with an amount or a `text` was pressed: by a click, by Enter on the one the
   * keys are on, or on a touch screen by its name in the readout, since a tap on the map only
   * reads. The country is the caller's own object. One with an `href` or a `render` is a link
   * instead.
   */
  onCountryPress?: (country: WorldMapCountry) => void;
  /**
   * What stands in the place of the readout while there is no amount at all, and no `text` in the
   * place of one. (Where there are some, but none from a known country, the map says that:
   * `words.nowhere`.)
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
/** How many letters of a name have to fit after „Am meisten“, or that goes and the name stays. */
const LEAST_NAME = 3;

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
      className="shrink-0 overflow-hidden whitespace-pre"
      style={{ maxWidth: `calc((100cqw - ${width}em) * 999)` }}
    >
      {children}
    </span>
  );
}

/** A mark of a small country that a pointer can be on. */
const MARK = '[data-slot="world-map-mark"][data-code]';

/** How many countries without a place on the map are named before the rest is counted. */
const MOST_OFF_MAP = 3;

export function WorldMap({
  data,
  label,
  summary,
  unit,
  format,
  locale,
  names,
  tone = "accent",
  defaultWhole = false,
  scaleLabels,
  drawIn = true,
  masked: maskedProp,
  onCountryPress,
  empty,
  words: wordsProp,
  className,
  onClickCapture: onFigureClick,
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
  /** The country a mouse pressed, until its click: where marks meet, not always the one on top. */
  const meant = useRef<string | null>(null);
  /**
   * Whether that press began on the key. Its room for a finger lies over the map, and Chromium hands
   * the click of a tap there to the country underneath.
   */
  const onKey = useRef(false);
  const [pointed, setPointed] = useState<string | null>(null);
  const [keyed, setKeyed] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  /**
   * The view the key or the arrows went to, or the whole world a country was pressed on; until then
   * the map stands as `defaultWhole` says.
   */
  const [chosen, setChosen] = useState<boolean>();
  /** Whether the countries have come in: what is drawn anew from then on stands there at once. */
  const [arrived, setArrived] = useState(false);

  const { rows, ranked, worded, elsewhere } = useMemo(() => tallyOf(data), [data]);
  /** The countries on the map that say something, in the order of the keys and the table. */
  const listed = useMemo(() => [...ranked, ...worded], [ranked, worded]);
  const counted = useMemo(() => {
    const valueOf = (code: string) => rows.get(code)?.value ?? 0;
    // One with a text alone comes after every amount, so it has no step.
    const steps = stepsOf(ranked.map(valueOf));
    return new Map(
      listed.flatMap((code, rank): [string, Counted][] => {
        const row = rows.get(code)?.row;
        return row ? [[code, { row, step: steps[rank] ?? 0, room: roomOf(code, valueOf) }]] : [];
      }),
    );
  }, [ranked, listed, rows]);
  const frame = useMemo(
    () => frameOf(ranked, (code) => rows.get(code)?.value ?? 0),
    [ranked, rows],
  );
  const whole = chosen ?? defaultWhole;
  const byWidth = frame !== null && typeof whole === "string";
  const view = viewOf(whole === true ? null : frame, byWidth);

  const codes = useMemo(() => [...listed, ...elsewhere], [listed, elsewhere]);
  const told = useCountryWords({
    rows,
    counts: counted,
    names,
    unit,
    format,
    written,
    language,
    masked,
    onCountryPress,
  });
  const pressable = listed.some(told.opens);
  /** The country the keys are on, while it says something, and the one that is read. */
  const onKeys = keyed !== null && counted.has(keyed) ? keyed : null;
  const active = pointed ?? onKeys;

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

  /** The amount as it is drawn: hidden, the glyphs, with the unit in a form that gives no hint. */
  const amountDrawn = (code: string): ReactNode => {
    const hidden = told.hidden(code);
    if (!hidden) return told.amount(code);
    return (
      <>
        <MaskedValue unit={hidden.sign} />
        {hidden.word && ` ${hidden.word}`}
      </>
    );
  };
  const colorOf = (code: string) => heatStepColor(counted.get(code)?.step ?? 0, tone);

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
    const scale = px * a;
    if (marks.length > 0) {
      // Nor is a country they may cover whole: with an amount, it is one of those to choose from.
      const below = under.find((node) => node.matches("path[data-code]") && !node.matches(MARK));
      const place = PLACES.get(codeOn(below ?? null) ?? "");
      if (place && counted.has(place.code) && underAMark(place, scale)) marks.push(place.code);
    }
    return { at, scale, drawn: countryAt(at, marks, codeOn(top ?? null)) };
  };

  /** Whether the whole world is shown. Where the map goes by its width, only the page knows. */
  const showsWhole = () => {
    if (typeof whole === "boolean") return whole;
    if (map.current === null) return false;
    return Number(getComputedStyle(map.current).getPropertyValue("--map-whole")) === 1;
  };
  /** From the frame to the whole world, or back. */
  const turn = () => {
    onKey.current = false;
    setChosen(!showsWhole());
  };
  /**
   * Keeps the whole world where a country of it was pressed or read with the keys: the page may open
   * a pane beside the map then, and in the narrower one that country could lie outside the frame.
   */
  const keepWhole = () => {
    if (byWidth && showsWhole()) setChosen(true);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const drawn = placeOf(event)?.drawn ?? null;
    if (drawn !== pointed) setPointed(drawn);
  };
  const onPointerDown = (event: PointerEvent) => {
    onKey.current = false;
    finger.current = event.pointerType !== "mouse";
    const place = placeOf(event);
    meant.current = finger.current ? null : (place?.drawn ?? null);
    if (!finger.current) return;
    setPointed(place && countryNear(place.at, place.drawn, place.scale, listed));
    setTouched(true);
  };
  // Before the links: a tap names the country, and its name in the readout leads on. A click is on
  // the country the line names, also where another one's mark lies over it.
  const onClickCapture = (event: MouseEvent) => {
    const pressed = meant.current;
    meant.current = null;
    const top = codeOn(event.target);
    const covered = pressed !== null && top !== null && top !== pressed;
    if (!onKey.current && (finger.current ? pointed : top) !== null) keepWhole();
    if (!finger.current && !onKey.current && !covered) return;
    event.preventDefault();
    event.stopPropagation();
    if (onKey.current) turn();
    else if (covered) open(pressed, event);
  };
  /** A press on a country's name, in the line above or in the table, where Enter ends up as well. */
  const onNameClick = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest("[data-country]")) keepWhole();
  };
  const onClick = (event: MouseEvent) => {
    const row = counted.get(codeOn(event.target) ?? "")?.row;
    if (!row || leads(row)) return;
    onCountryPress?.(row);
  };

  // --- the keyboard -------------------------------------------------------------------------------

  /** Follows a country's link as a click on it would, with the keys held: its row in the table. */
  const open = (
    code: string,
    { ctrlKey, metaKey, shiftKey, altKey }: KeyboardEvent | MouseEvent,
  ) => {
    if (!told.opens(code)) return false;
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
    if (listed.length === 0) return;
    // Alt with an arrow goes back a page and Ctrl with Home to its top: the browser's, not the map's.
    if (event.key !== "Enter" && (event.altKey || event.ctrlKey || event.metaKey)) return;
    const last = listed.length - 1;
    const from = onKeys === null ? -1 : listed.indexOf(onKeys);
    let to: number;
    switch (event.key) {
      // From the country with the most to the one with the least, whichever way they lie, then
      // those with a text alone.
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
        // The one the line names: the pointer may have gone on from the one the keys are on.
        if (active !== null && open(active, event)) event.preventDefault();
        return;
      case "Escape":
        if (from < 0) return;
        event.preventDefault();
        setKeyed(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    const code = listed[to];
    if (code === undefined) return;
    setPointed(null);
    setKeyed(code);
    // The keys go to every country, so the map shows the whole world once one is cut by its frame.
    const place = PLACES.get(code);
    if (frame && place && !standsIn(place, frame) && !showsWhole()) setChosen(true);
    else keepWhole();
  };

  // --- drawing in ---------------------------------------------------------------------------------

  /** Each part of the world comes in by itself: over when none is left on its way. */
  const onArrival = () => {
    const moving = layer.current?.getAnimations({ subtree: true }) ?? [];
    if (!moving.some((each) => each instanceof CSSAnimation)) setArrived(true);
  };

  // --- drawing ------------------------------------------------------------------------------------

  // While none is read, the line above names the one with the most, and the map shows which it is.
  const most = ranked[0];
  const named =
    summary === undefined && most !== undefined && (rows.get(most)?.value ?? 0) > 0 ? most : null;
  const read = active ?? named;

  /**
   * What the line above says, in its parts. Where it is too short for all of them, also without the
   * words of the scale beside it, the unit goes first (the figure's title mostly says it too), then
   * the second fact, and only then is the name cut, never the amount. Beside a long `text`, where
   * nothing would be left of the name, „Am meisten“ goes as well.
   */
  const line = (code: string) => {
    const first = active === null && ranked.length > 1 ? `${words.most}: ` : "";
    const found = rows.get(code);
    const text = told.text(code);
    const value = text ?? written.value(found?.value ?? 0);
    const hidden = told.hidden(code);
    const counts = hidden ? hidden.word : text === undefined && written.unit(found?.value ?? 0);
    const detail = told.detail(code);
    const name = told.name(code);
    const amount = hidden ? GLYPHS : value;
    const least = `${first}${name}${amount}`.length + (detail?.length ?? 0);
    const cut = `${first}${name.slice(0, LEAST_NAME)}${amount}`.length;
    return (
      <>
        <span
          aria-hidden
          className={cn(swatchShape, forcedBox.kept)}
          style={{ backgroundColor: colorOf(code) }}
        />
        {/* The name is cut by itself: a box around both would cut a link's room for a finger, too. */}
        <span className="flex min-w-0 text-fg">
          {first && <WhereRoom letters={cut}>{first}</WhereRoom>}
          {told.linked(code, nameLink)}
        </span>
        <span className="flex shrink-0 text-fg-muted tabular-nums">
          <span>· {hidden ? <MaskedValue unit={hidden.sign} /> : value}</span>
          {counts && <WhereRoom letters={least + counts.length}> {counts}</WhereRoom>}
          {detail !== undefined && <WhereRoom letters={least}> · {detail}</WhereRoom>}
        </span>
      </>
    );
  };

  const none = empty === undefined ? messages.charts.empty : empty;
  const nothing = elsewhere.length > 0 ? words.nowhere : none;
  const comesIn = drawIn && !arrived;
  const shapes = { counted, tone, comesIn, pressable };
  const shapeOf = (code: string | null) => {
    const place = code === null ? undefined : PLACES.get(code);
    return place && { place, tone, pressable, counted: counted.get(place.code) };
  };
  const reading = shapeOf(active);
  const naming = shapeOf(named);
  const plot = (
    <div
      ref={map}
      data-slot="world-map-map"
      data-framed={(frame !== null && whole === false) || undefined}
      role="group"
      aria-roledescription={words.chart}
      aria-label={`${label}. ${words.hint}`}
      tabIndex={listed.length > 0 ? 0 : undefined}
      onKeyDown={onKeyDown}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerLeave={(event) => event.pointerType === "mouse" && setPointed(null)}
      onClickCapture={onClickCapture}
      onClick={onClick}
      // A link in the drawing that a click has given the focus hands it on: the keys are the map's,
      // and the browser would draw its outline as large as the map is enlarged.
      onFocus={(event) => {
        if (event.target !== event.currentTarget)
          event.currentTarget.focus({ preventScroll: true });
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setKeyed(null);
      }}
      className={cn(
        "min-w-0 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
        byWidth && wholeFromClasses[whole].map,
      )}
      style={{ "--map-zoom": view.zoom } as CSSProperties}
    >
      <div
        data-slot="world-map-view"
        style={
          {
            "--cut-left": view.cut.left,
            "--cut-top": view.cut.top,
            "--cut-right": view.cut.right,
            "--cut-bottom": view.cut.bottom,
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
            style={{ transform: view.transform }}
            onAnimationEnd={onArrival}
          >
            <MapCountries {...shapes} />
            {naming && (
              <NamedOutline
                {...naming}
                color={colorOf(naming.place.code)}
                comesIn={comesIn}
                hidden={active !== null && active !== named}
              />
            )}
            <MapMarks {...shapes} order={listed} />
            {reading && <ReadOutline place={reading.place} />}
            {naming?.counted && (
              <NamedMark
                {...naming}
                counted={naming.counted}
                comesIn={comesIn}
                hidden={active !== null}
              />
            )}
            {reading?.counted && <ReadMark {...reading} counted={reading.counted} />}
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
          <span className="min-w-0 truncate">{told.named(code)}</span>
          <span className="text-fg-body tabular-nums">{amountDrawn(code)}</span>
        </span>
      ))}
      {elsewhere.length > MOST_OFF_MAP && (
        <span>{messages.charts.others(elsewhere.length - MOST_OFF_MAP)}</span>
      )}
    </p>
  );

  return (
    <figure
      data-slot="world-map"
      aria-label={label}
      className={cn(
        "min-w-0",
        // The line between two countries is the ground they stand on; in forced colours it is the
        // system's text colour, so a country without an amount still has its shape.
        "[--map-edge:var(--surface-below)]",
        "forced-colors:[--map-edge:CanvasText]",
        className,
      )}
      {...props}
      onClickCapture={(event) => {
        onFigureClick?.(event);
        onNameClick(event);
      }}
    >
      <div className="@container/map isolate flex min-w-0 flex-col gap-3">
        <div
          data-slot="world-map-head"
          // By width alone, never by whether there is a key, so nothing moves when amounts arrive.
          className="flex flex-col gap-x-4 gap-y-1 @lg:flex-row @lg:items-center"
        >
          <div className="@container min-w-0 flex-1">
            <p
              // A country's words are the table's and the live region's; a sentence is said here.
              aria-hidden={read !== null || undefined}
              data-slot="world-map-readout"
              className="flex h-5 min-w-0 items-center gap-x-2 text-sm whitespace-nowrap"
            >
              {listed.length === 0 && active === null ? (
                <span className="min-w-0 truncate text-fg-muted">{nothing}</span>
              ) : read !== null ? (
                line(read)
              ) : (
                summary !== undefined && (
                  <span className="min-w-0 truncate text-fg-muted">{summary}</span>
                )
              )}
            </p>
          </div>
          {/* The scale takes no press, so the room for a finger under a name in the line above it is
              the name's. In one row it stands at the end, after the key, and so keeps its place when
              the key arrives with the amounts. */}
          <div className="pointer-events-none flex min-h-5 flex-wrap items-center justify-between gap-x-3 @lg:flex-row-reverse @2xl:gap-x-5">
            <HeatLegend
              // In one row its words go before anything of the line does.
              className="shrink-0 @lg/map:@max-2xl/map:*:data-[slot=heat-legend-label]:hidden"
              labels={scaleLabels}
              tone={tone}
            />
            {frame && (
              <MapKey
                whole={whole}
                words={words}
                // At the line's end also where it has to wrap (long words at the scale's ends). Its
                // room for a finger lies over the map, which would take the lower part of it.
                className="pointer-events-auto -my-1 -mr-(--control-pad-sm) ml-auto max-w-full [--touch-target-z:1] @lg:mx-0"
                onPointerDown={() => {
                  onKey.current = true;
                }}
                onClick={turn}
              />
            )}
          </div>
        </div>
        {plot}
        {offMap}
      </div>

      <CountryTable ref={table} label={label} unit={unit?.other} codes={codes} words={told} />
      {/* From the figures as they are now, so other amounts or hidden ones leave no old one here. */}
      <p aria-live="polite" className="sr-only">
        {onKeys !== null && told.sentence(onKeys)}
      </p>
    </figure>
  );
}
