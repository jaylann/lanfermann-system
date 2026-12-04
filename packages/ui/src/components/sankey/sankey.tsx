"use client";

import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { type ForcedInk, forcedInkOf } from "@/internal/chart/forced-colors";
import { chartFormat, shareOptions } from "@/internal/chart/format";
import { lane, laneAt } from "@/internal/chart/lane";
import { SIZE } from "@/internal/chart/path";
import { Readout, type ReadoutRow } from "@/internal/chart/readout";
import { ribbonPath } from "@/internal/chart/ribbon";
import {
  type LaidLink,
  type LaidNode,
  linkKey,
  type SankeyAlign,
  sankeyLayout,
  type SankeyOrder,
} from "@/internal/chart/sankey-layout";
import { type SeriesColor, seriesPaint } from "@/internal/chart/series-color";
import { useLive } from "@/internal/presence";
import { useReducedMotion } from "@/internal/reduced-motion";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { carry, type MorphFrame, useSankeyMorph } from "./use-sankey-morph";

export type SankeyNode = {
  /** What the node is called: „Umsatz“, „Gehälter“. */
  name: string;
  /**
   * What flows name in `from` and `to`, and what stays the same while the amounts change; the
   * name when left out. Two nodes of the same name (a „Sonstige“ in two columns) need one each.
   */
  key?: string;
  /**
   * The colour the node and the flows that leave it wear, wherever it stands: one of the six
   * series colours, or `muted` for a remainder („Sonstige“). Without it the node wears the
   * chart's `tone`: a Sankey is one flow, coloured only where a part means something.
   */
  color?: SeriesColor;
};

export type SankeyLink = {
  /** The key (or name) of the node the flow leaves. */
  from: string;
  /** The key (or name) of the node it arrives at. */
  to: string;
  /** How much flows. A flow of nothing, below zero or no number is left out. */
  value: number;
};

/** A node, or the flow between two nodes. */
export type SankeyActive =
  { kind: "node"; key: string } | { kind: "link"; from: string; to: string };

/** The words a `Sankey` says on its own (`words`). */
export type SankeyWords = {
  /** What assistive tech calls the plot. */
  chart: string;
  /** How its keyboard is explained after the name. */
  hint: string;
  /** The heads of the table behind the chart. */
  from: string;
  to: string;
  flow: string;
  /** The sum of a node's flows in the readout. */
  total: string;
  /** Between a share and its whole: „58 % von Umsatz“. */
  of: string;
  /** The flows a readout leaves out: „3 weitere“. */
  others: (count: number) => string;
  /** Said when a node or flow is pinned, and let go. */
  pinned: string;
  released: string;
};

export type SankeyProps = Omit<ComponentProps<"figure">, "children"> & {
  /** The flows, each from one node to another. Nodes named here and not in `nodes` are added. */
  links: readonly SankeyLink[];
  /** The nodes' names, colours and order. Left out, the flows name them. */
  nodes?: readonly SankeyNode[];
  /** What the chart shows, in a few words: its accessible name and its table's caption. */
  label: string;
  /** How amounts are written, as `Intl.NumberFormat` options. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** The height of the plot in px. */
  height?: number;
  /**
   * Where a node stands that has flows on one side only: `justify` puts every node that ends a
   * flow in the last column, `left` and `right` push the nodes to that side, `center` pulls a
   * node that only starts flows next to the first node it feeds.
   */
  align?: SankeyAlign;
  /**
   * The order of the nodes in a column: `auto` sorts them so the fewest flows cross, `data`
   * keeps the order of `nodes` (and of the flows, for nodes only they name).
   */
  order?: SankeyOrder;
  /**
   * Which end a flow takes its colour from: the node it leaves (`source`), the one it arrives at
   * (`target`), or both, blending from one into the other (`gradient`).
   */
  linkColor?: "source" | "target" | "gradient";
  /**
   * The colour of the nodes that name none: the text colour, or Indigo for the one flow a view
   * is about.
   */
  tone?: "neutral" | "accent";
  /** What stands under a node's name: its amount, its share of what the sources send, or nothing. */
  values?: "amount" | "share" | "none";
  /** Whether a readout names the node or flow under the pointer. */
  readout?: boolean;
  /** Whether the flows pour in from the left where the chart first shows. */
  drawIn?: boolean;
  /**
   * The node or flow that is pinned: it stays lit, with its readout, until it is let go. A click
   * (a tap) pins, Enter or Space pins what the keyboard is on; a second click, a click on the
   * empty plot, or Escape lets go. Controlled with `active`, or left to the chart.
   */
  active?: SankeyActive | null;
  defaultActive?: SankeyActive | null;
  onActiveChange?: (active: SankeyActive | null) => void;
  /** What stands in the plot without any flow. */
  empty?: ReactNode;
  /** The chart's own words, for one chart worded without a `LocaleProvider`. */
  words?: Partial<SankeyWords>;
};

/** A node or flow, by its key in the layout. */
type Target = { kind: "node" | "link"; key: string };
type Walk = { target: Target; via: "out" | "in" };

type Node = SankeyNode & { key: string };

/** A node as it is drawn: where it stands, and what its label says. */
type NodeShape = {
  key: string;
  name: string;
  /** Its column's centre line, a share across; its band in px. */
  x: number;
  y0: number;
  y1: number;
  color: string;
  /** It names a series colour of its own, which it keeps in forced colours (`sankey.css`). */
  named: boolean;
  lines: 0 | 1 | 2;
  side: "left" | "right";
  middle: boolean;
  last: boolean;
  /** What its label says under its name: its amount or its share. */
  amount: number;
  /** It has left the layout and is shrinking away. */
  leaving?: boolean;
};

/** A flow as it is drawn. */
type LinkShape = {
  key: string;
  from: string;
  to: string;
  y0: number;
  y1: number;
  width: number;
  fill: string;
  /** The colours of its two ends, where it blends from one into the other. */
  stops?: [string, string];
  /** It wears the text colour, which shows thinner. */
  text: boolean;
  /** An end it takes its colour from names one, which it keeps in forced colours. */
  named: boolean;
  leaving?: boolean;
};

type Shapes = { nodes: NodeShape[]; links: LinkShape[] };
const NO_SHAPES: Shapes = { nodes: [], links: [] };

/**
 * What left between `before` and `after`, drawn as it shrinks away: a node to nothing at its
 * middle, a flow to nothing where its ends now stand in its nodes. What was already leaving
 * keeps leaving, unless it came back.
 */
function leaving(before: Shapes, ghosts: Shapes, after: Shapes): Shapes {
  const now = new Map(after.nodes.map((node) => [node.key, node]));
  const stays = new Set(after.links.map((link) => link.key));
  const was = new Map([...ghosts.nodes, ...before.nodes].map((node) => [node.key, node]));
  const nodes: NodeShape[] = [];
  for (const node of [...before.nodes, ...ghosts.nodes]) {
    if (now.has(node.key) || nodes.some((each) => each.key === node.key)) continue;
    const middle = (node.y0 + node.y1) / 2;
    nodes.push({ ...node, y0: middle, y1: middle, leaving: true });
  }
  const gone = new Map(nodes.map((node) => [node.key, node]));
  const band = (key: string) => now.get(key) ?? gone.get(key);
  const links: LinkShape[] = [];
  for (const link of [...before.links, ...ghosts.links]) {
    if (stays.has(link.key) || links.some((each) => each.key === link.key)) continue;
    const from = was.get(link.from);
    const to = was.get(link.to);
    const fromNow = band(link.from);
    const toNow = band(link.to);
    links.push({
      ...link,
      width: 0,
      leaving: true,
      y0: from && fromNow ? carry(link.y0, from, fromNow) : link.y0,
      y1: to && toNow ? carry(link.y1, to, toNow) : link.y1,
    });
  }
  return { nodes, links };
}

const same = (a: Target | null | undefined, b: Target | null | undefined) =>
  (a ?? null) === (b ?? null) || (!!a && !!b && a.kind === b.kind && a.key === b.key);
const keyOf = (target: Target) => `${target.kind}:${target.key}`;
const round = (value: number) => Math.round(value * 100) / 100;

/** The two lines of a label need this much room, one line this much (px). */
const TWO_LINES = 34;
const ONE_LINE = 18;
/** How many flows a node's readout lists before it folds the rest into one row. */
const MOST_ROWS = 6;
/** How long the pointer may cross the ground between two marks before what it read goes (ms). */
const GRACE = 160;
/**
 * Which point of the readout stands at its anchor, as shares of its own size, and how far off
 * (px): under a mark from its top, over it from its bottom; across from its start, its end or
 * its middle. A `translate` in percent of itself, so a readout that changes side glides there.
 */
const CORNER = {
  start: [0, -4],
  end: [1, 4],
  centre: [0.5, 0],
  after: [0, 0],
  before: [1, 0],
} as const;

/**
 * Where an amount goes: revenue into costs and profit, visitors from their sources through the
 * pages to an inquiry, a budget into its parts. Nodes stand in columns as bars as high as what
 * passes through them; each flow is a band as wide as its amount, leaving its source level and
 * arriving level. One hue by default: the flows are one stream, and a node names its colour
 * only where it means something (a profit, a remainder).
 *
 * For one whole in parts use a `SegmentedBar`; for steps that lose people on the way, a
 * `Funnel`. Pointing at a node lights its flows, pointing at a flow lights its two ends, and a
 * click pins either (`active`). Keyboard: the plot is one stop; the arrows follow the flow from
 * node to flow to node, Enter pins. Wider than its place, it scrolls sideways.
 */
export function Sankey({
  links,
  nodes,
  label,
  format,
  locale,
  height = 320,
  align = "justify",
  order = "auto",
  linkColor = "source",
  tone = "neutral",
  values = "amount",
  readout = true,
  drawIn = true,
  active: activeProp,
  defaultActive = null,
  onActiveChange,
  empty,
  words: wordsProp,
  className,
  style,
  ...props
}: SankeyProps) {
  const { messages, tag } = useLocale();
  const words: SankeyWords = {
    chart: messages.charts.chart,
    hint: messages.charts.hintFlows,
    from: messages.charts.from,
    to: messages.charts.to,
    flow: messages.charts.flow,
    total: messages.charts.total,
    of: messages.charts.of,
    others: messages.charts.others,
    pinned: messages.charts.pinned,
    released: messages.charts.released,
    ...wordsProp,
  };
  const numbers = chartFormat(locale ?? tag, format);
  const id = `sankey${useId().replace(/[^\w-]/g, "")}`;

  const given = useMemo<Node[]>(
    () => (nodes ?? []).map((node) => ({ ...node, key: node.key ?? node.name })),
    [nodes],
  );
  const layout = useMemo(
    () => sankeyLayout({ nodes: given, links, height, align, order }),
    [given, links, height, align, order],
  );
  const nodeAt = useMemo(() => new Map(layout.nodes.map((node) => [node.key, node])), [layout]);
  const linkAt = useMemo(() => new Map(layout.links.map((link) => [link.key, link])), [layout]);
  const last = Math.max(0, layout.columns - 1);
  const hasData = layout.nodes.length > 0;
  /** A column's centre line, as a share of the plot's width. */
  const xOf = (column: number) => (last > 0 ? column / last : 0);
  const exists = (target: Target | null | undefined): target is Target =>
    !!target && (target.kind === "node" ? nodeAt.has(target.key) : linkAt.has(target.key));

  // --- colour -----------------------------------------------------------------------------------

  const colorOf = (node: LaidNode<Node>) =>
    node.node.color !== undefined
      ? seriesPaint(node.node.color).fill
      : tone === "accent"
        ? "var(--lf-series-1)"
        : "var(--lf-text)";
  const inText = (node: LaidNode<Node>) => node.node.color === undefined && tone === "neutral";
  // In forced colours a node of the chart's one hue is the system's text colour; one that
  // names a colour keeps it, with an edge, and the swatch of its flow does the same.
  const inkOf = (node: LaidNode<Node>): ForcedInk => forcedInkOf(node.node.color !== undefined);
  const endsOf = (link: LaidLink) => ({
    source: nodeAt.get(link.from)!,
    target: nodeAt.get(link.to)!,
  });
  /** The swatch of a flow in a readout row read from `side`, as the end it leads to is drawn. */
  const swatchOf = (link: LaidLink, side: "out" | "in") => {
    const { source, target } = endsOf(link);
    const by =
      linkColor === "source" || (linkColor === "gradient" && side === "in") ? source : target;
    return { color: colorOf(by), forced: inkOf(by) };
  };

  // --- what is lit: what the pointer, the keyboard or the pin is on -----------------------------

  const [ownPinned, setOwnPinned] = useState<SankeyActive | null>(defaultActive);
  const pinnedActive = activeProp !== undefined ? activeProp : ownPinned;
  const pinnedTarget: Target | null = pinnedActive
    ? pinnedActive.kind === "node"
      ? { kind: "node", key: pinnedActive.key }
      : { kind: "link", key: linkKey(pinnedActive.from, pinnedActive.to) }
    : null;
  const pinned = exists(pinnedTarget) ? pinnedTarget : null;
  const pin = (target: Target | null) => {
    let next: SankeyActive | null = null;
    if (target?.kind === "node") next = { kind: "node", key: target.key };
    else if (target) {
      const link = linkAt.get(target.key)!;
      next = { kind: "link", from: link.from, to: link.to };
    }
    if (activeProp === undefined) setOwnPinned(next);
    onActiveChange?.(next);
  };

  const [hover, setHover] = useState<Target | null>(null);
  const [walk, setWalk] = useState<Walk | null>(null);
  const [said, setSaid] = useState("");
  const walked = walk && exists(walk.target) ? walk : null;
  const focus = (exists(hover) ? hover : null) ?? walked?.target ?? pinned;
  const focusKey = focus ? keyOf(focus) : null;

  const lit = useMemo(() => {
    if (!focus) return null;
    const litNodes = new Set<string>();
    const litLinks = new Set<string>();
    const light = (link: LaidLink) => {
      litLinks.add(link.key);
      litNodes.add(link.from);
      litNodes.add(link.to);
    };
    if (focus.kind === "node") {
      litNodes.add(focus.key);
      for (const link of layout.links)
        if (link.from === focus.key || link.to === focus.key) light(link);
    } else {
      const link = linkAt.get(focus.key);
      if (link) light(link);
    }
    return { nodes: litNodes, links: litLinks };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey, layout, linkAt]);

  // --- what a node or flow says -----------------------------------------------------------------

  const readingOf = (target: Target): { title: string; rows: ReadoutRow[]; said: string } => {
    if (target.kind === "node") {
      const node = nodeAt.get(target.key)!;
      const outs = layout.links.filter((link) => link.from === node.key);
      const side = outs.length > 0 ? "out" : "in";
      const flows = (side === "out" ? outs : layout.links.filter((link) => link.to === node.key))
        .slice()
        .sort((a, b) => b.value - a.value);
      const nameAt = (link: LaidLink) =>
        nodeAt.get(side === "out" ? link.to : link.from)!.node.name;
      const listed = flows.length > MOST_ROWS ? flows.slice(0, MOST_ROWS - 1) : flows;
      const rest = flows.slice(listed.length);
      const rows: ReadoutRow[] = listed.map((link) => ({
        key: link.key,
        ...swatchOf(link, side),
        mark: "swatch",
        value: numbers.value(link.value),
        label: nameAt(link),
      }));
      if (rest.length > 0) {
        rows.push({
          key: "__others",
          color: "transparent",
          mark: "swatch",
          value: numbers.value(rest.reduce((sum, link) => sum + link.value, 0)),
          label: words.others(rest.length),
        });
      }
      rows.push({
        key: "__total",
        color: "transparent",
        mark: "swatch",
        value: numbers.value(node.value),
        label: words.total,
      });
      return {
        title: node.node.name,
        rows,
        said: `${node.node.name}, ${numbers.value(node.value)}: ${flows
          .map((link) => `${nameAt(link)} ${numbers.value(link.value)}`)
          .join(", ")}`,
      };
    }
    const link = linkAt.get(target.key)!;
    const { source, target: end } = endsOf(link);
    const share = `${numbers.share(source.value > 0 ? link.value / source.value : 0)} ${words.of} ${source.node.name}`;
    const title = `${source.node.name} → ${end.node.name}`;
    return {
      title,
      rows: [
        {
          key: link.key,
          ...swatchOf(link, "out"),
          mark: "swatch",
          value: numbers.value(link.value),
          label: share,
        },
      ],
      said: `${title}: ${numbers.value(link.value)}, ${share}`,
    };
  };

  // --- the readout: outside the scrolling box, placed when something is read --------------------

  const box = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  // Where the readout last stood and what it read; it fades out there once nothing is read.
  const [reading, setReading] = useState<{
    target: Target;
    entry: number;
    way: 1 | -1;
    column: number;
    x: number;
    y: number;
    /** Which corner of the readout stands at `x`, `y`: see `place`. */
    across: "start" | "end" | "centre" | "after" | "before";
    down: boolean;
    /** Beside its mark rather than under or over it. */
    beside: boolean;
    /** How wide the box is. The readout stays inside it: see `readoutAcross`. */
    room: number;
  } | null>(null);
  const [placed, setPlaced] = useState(0);
  const shown = readout && focus !== null;
  /** Whether the readout stood a moment ago: a readout that comes back fades in afresh. */
  const stood = useRef(false);

  // Measured when something is read, never on load; again when the box scrolls or resizes.
  useLayoutEffect(() => {
    if (!readout || !focus) {
      stood.current = false;
      return;
    }
    const outer = box.current;
    const inner = plot.current;
    if (!outer || !inner) return;
    // What the readout reads spans `top` to `bottom` at `share` across; it stands under that, or
    // over it, where it fits, so the lit marks stay in sight. Only a mark too tall for either
    // (a node that fills the column) has it beside, at its middle.
    let column: number;
    let share: number;
    let top: number;
    let bottom: number;
    let first = false;
    let lastOne = false;
    if (focus.kind === "node") {
      const node = nodeAt.get(focus.key)!;
      column = node.column;
      share = xOf(node.column);
      top = node.y0;
      bottom = node.y1;
      first = node.column === 0;
      lastOne = node.column === last;
    } else {
      const link = linkAt.get(focus.key)!;
      const { source, target } = endsOf(link);
      column = (source.column + target.column) / 2;
      share = (xOf(source.column) + xOf(target.column)) / 2;
      top = (link.y0 + link.y1) / 2 - link.width / 2;
      bottom = top + link.width;
    }
    // A readout is about a title and a row per line high.
    const tall = 34 + readingOf(focus).rows.length * 19;
    const frame = outer.getBoundingClientRect();
    const rect = inner.getBoundingClientRect();
    const x = rect.left - frame.left + share * rect.width;
    const y = rect.top - frame.top;
    const under = height - bottom >= tall + 10;
    const over = top >= tall + 10;
    const beside = !under && !over;
    const down = beside ? (top + bottom) / 2 < height / 2 : under;
    const across = beside
      ? x > frame.width / 2
        ? "before"
        : "after"
      : first
        ? "start"
        : lastOne
          ? "end"
          : "centre";
    const nudge = focus.kind === "node" ? 6 : 10;
    const again = stood.current;
    stood.current = true;
    setReading((old) => ({
      target: focus,
      entry: again && old ? old.entry : (old?.entry ?? 0) + 1,
      way: again && old && column < old.column ? -1 : 1,
      column,
      x: x + (across === "before" ? -nudge : across === "after" ? nudge : 0),
      y: y + (beside ? (top + bottom) / 2 : down ? bottom + 10 : top - 10),
      across,
      down,
      beside,
      room: frame.width,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey, layout, readout, height, placed]);

  useEffect(() => {
    const outer = box.current;
    if (!shown || !outer) return;
    const watch = new ResizeObserver(() => setPlaced((count) => count + 1));
    watch.observe(outer);
    return () => watch.disconnect();
  }, [shown]);

  // The keyboard brings what it walks to into view.
  useEffect(() => {
    if (!walked || hover) return;
    const selector =
      walked.target.kind === "node"
        ? `[data-node-lane="${CSS.escape(walked.target.key)}"] [data-node]`
        : `[data-link="${CSS.escape(walked.target.key)}"]`;
    plot.current?.querySelector(selector)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walked?.target.key]);

  // --- pointer --------------------------------------------------------------------------------

  const targetOf = (element: EventTarget | null): Target | null => {
    if (!(element instanceof Element)) return null;
    const found = element.closest("[data-node],[data-link]");
    if (!found || !plot.current?.contains(found)) return null;
    const node = found.getAttribute("data-node");
    if (node !== null) return nodeAt.has(node) ? { kind: "node", key: node } : null;
    const link = found.getAttribute("data-link");
    return link !== null && linkAt.has(link) ? { kind: "link", key: link } : null;
  };
  // Between two marks the pointer crosses a little ground; what it read stays read that long,
  // so a sweep across the chart moves one readout instead of letting it go and fetching it again.
  const letGo = useRef(0);
  useEffect(() => () => window.clearTimeout(letGo.current), []);
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const target = targetOf(event.target);
    if (target) {
      window.clearTimeout(letGo.current);
      letGo.current = 0;
      if (!same(target, hover)) setHover(target);
    } else if (hover && !letGo.current) {
      letGo.current = window.setTimeout(() => {
        letGo.current = 0;
        setHover(null);
      }, GRACE);
    }
  };
  const onPointerLeave = () => {
    window.clearTimeout(letGo.current);
    letGo.current = 0;
    setHover(null);
  };
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = targetOf(event.target);
    setWalk(null);
    if (!target || same(target, pinned)) {
      if (pinned) pin(null);
      return;
    }
    pin(target);
  };

  // --- keyboard: follow the flow ------------------------------------------------------------------

  const columnsOf = useMemo(
    () =>
      Array.from({ length: layout.columns }, (_, column) =>
        layout.nodes.filter((node) => node.column === column).sort((a, b) => a.y0 - b.y0),
      ),
    [layout],
  );
  const outsOf = (key: string) =>
    layout.links.filter((link) => link.from === key).sort((a, b) => a.y0 - b.y0);
  const insOf = (key: string) =>
    layout.links.filter((link) => link.to === key).sort((a, b) => a.y1 - b.y1);
  const largest = (list: LaidLink[]) =>
    list.reduce<LaidLink | undefined>(
      (best, link) => (!best || link.value > best.value ? link : best),
      undefined,
    );
  const toNode = (node: LaidNode<Node> | undefined): Walk | null =>
    node ? { target: { kind: "node", key: node.key }, via: "out" } : null;
  const toLink = (link: LaidLink | undefined, via: "out" | "in"): Walk | null =>
    link ? { target: { kind: "link", key: link.key }, via } : null;

  const stepFrom = (at: Walk, key: string): Walk | null => {
    if (at.target.kind === "node") {
      const node = nodeAt.get(at.target.key)!;
      if (key === "ArrowUp" || key === "ArrowDown") {
        const column = columnsOf[node.column]!;
        return toNode(column[column.indexOf(node) + (key === "ArrowDown" ? 1 : -1)]);
      }
      return key === "ArrowRight"
        ? toLink(largest(outsOf(node.key)), "out")
        : toLink(largest(insOf(node.key)), "in");
    }
    const link = linkAt.get(at.target.key)!;
    if (key === "ArrowRight") return toNode(nodeAt.get(link.to));
    if (key === "ArrowLeft") return toNode(nodeAt.get(link.from));
    const siblings = at.via === "in" ? insOf(link.to) : outsOf(link.from);
    const place = siblings.findIndex((each) => each.key === link.key);
    return toLink(siblings[place + (key === "ArrowDown" ? 1 : -1)], at.via);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!hasData) return;
    const first = columnsOf[0]?.[0];
    let next: Walk | null;
    switch (event.key) {
      case "Home":
        next = toNode(first);
        break;
      case "End":
        next = toNode(columnsOf[last]?.at(-1));
        break;
      case "ArrowUp":
      case "ArrowDown":
      case "ArrowLeft":
      case "ArrowRight":
        next = walked ? stepFrom(walked, event.key) : toNode(first);
        break;
      case "Enter":
      case " ": {
        if (!walked) return;
        event.preventDefault();
        if (same(walked.target, pinned)) {
          pin(null);
          setSaid(words.released);
        } else {
          pin(walked.target);
          setSaid(`${readingOf(walked.target).said}. ${words.pinned}`);
        }
        return;
      }
      case "Escape":
        if (walked) {
          event.preventDefault();
          setWalk(null);
        } else if (pinned) {
          event.preventDefault();
          pin(null);
          setSaid(words.released);
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    if (!next) return;
    setWalk(next);
    setSaid(readingOf(next.target).said);
  };

  // --- drawing ------------------------------------------------------------------------------------

  const stateOf = (has: boolean) => (lit ? (has ? "lit" : "quiet") : undefined);
  const linesOf = (node: LaidNode<Node>) =>
    node.room >= TWO_LINES && values !== "none" ? 2 : node.room >= ONE_LINE ? 1 : 0;

  // What is drawn: the nodes and flows of the layout, as numbers the motion can carry.
  const shapes = useMemo<Shapes>(
    () => ({
      nodes: layout.nodes.map((node) => ({
        key: node.key,
        name: node.node.name,
        x: xOf(node.column),
        y0: node.y0,
        y1: node.y1,
        color: colorOf(node),
        named: node.node.color !== undefined,
        lines: linesOf(node),
        side: node.column === 0 ? "left" : "right",
        middle: node.column > 0 && node.column < last,
        last: node.column === last,
        amount:
          values === "share" ? (layout.total > 0 ? node.value / layout.total : 0) : node.value,
      })),
      links: layout.links.map((link) => {
        const { source, target } = endsOf(link);
        const by = linkColor === "target" ? target : source;
        return {
          key: link.key,
          from: link.from,
          to: link.to,
          y0: link.y0,
          y1: link.y1,
          width: link.width,
          fill: colorOf(by),
          stops:
            linkColor === "gradient"
              ? ([colorOf(source), colorOf(target)] as [string, string])
              : undefined,
          text: linkColor === "gradient" ? inText(source) && inText(target) : inText(by),
          named: (linkColor === "gradient" ? [source, target] : [by]).some(
            (end) => end.node.color !== undefined,
          ),
        };
      }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layout, tone, linkColor, values],
  );

  // What left the layout stays drawn while it shrinks away into its nodes, and goes once the
  // motion rests. Worked out while rendering: state that follows a prop.
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(shapes);
  const [ghosts, setGhosts] = useState<Shapes>(NO_SHAPES);
  if (seen !== shapes) {
    setSeen(shapes);
    setGhosts(reduced ? NO_SHAPES : leaving(seen, ghosts, shapes));
  }
  const all = useMemo<Shapes>(
    () => ({
      nodes: [...shapes.nodes, ...ghosts.nodes],
      links: [...shapes.links, ...ghosts.links],
    }),
    [shapes, ghosts],
  );
  const xAt = useMemo(() => new Map(all.nodes.map((node) => [node.key, node.x])), [all]);
  const pathOf = (link: LinkShape) =>
    ribbonPath({
      x0: (xAt.get(link.from) ?? 0) * SIZE,
      x1: (xAt.get(link.to) ?? 0) * SIZE,
      y0: link.y0,
      y1: link.y1,
      width: link.width,
    });
  const frame = useMemo<MorphFrame>(
    () => ({
      nodes: all.nodes.map(({ key, x, y0, y1 }) => ({ key, x, y0, y1 })),
      links: all.links.map(({ key, from, to, y0, y1, width }) => ({
        key,
        from,
        to,
        y0,
        y1,
        width,
      })),
    }),
    [all],
  );
  useSankeyMorph(plot, frame, {
    onSettled: () => {
      if (ghosts.nodes.length > 0 || ghosts.links.length > 0) setGhosts(NO_SHAPES);
    },
  });
  const live = useLive();

  const amountText = (node: NodeShape) =>
    values === "share" ? numbers.share(node.amount) : numbers.value(node.amount);
  /** A node's label: its name, and under it its amount where there is room. */
  const labelBody = (node: NodeShape, rolling: boolean) => (
    <>
      <span className="max-w-full truncate text-sm leading-[1.3] text-fg-body">{node.name}</span>
      {node.lines === 2 && (
        <span className="text-xs leading-[1.3] whitespace-nowrap text-fg-muted tabular-nums">
          {rolling ? (
            <RollingNumber
              value={node.amount}
              locale={locale ?? tag}
              format={values === "share" ? shareOptions : format}
            />
          ) : (
            amountText(node)
          )}
        </span>
      )}
    </>
  );
  /** The labels of an outer column, every one once and unseen: its grid column is as wide. */
  const sizer = (side: "left" | "right") => (
    <div aria-hidden className="invisible grid h-0">
      {shapes.nodes
        .filter((node) => node.lines > 0 && (side === "left" ? node.side === "left" : node.last))
        .map((node) => (
          <div key={node.key} className="col-start-1 row-start-1 flex max-w-44 flex-col">
            {labelBody(node, false)}
          </div>
        ))}
    </div>
  );

  const walkRing = walked?.target ?? null;
  const content = reading && exists(reading.target) ? readingOf(reading.target) : null;
  /**
   * How far the readout is moved across from its anchor: by the corner `across` names, and no
   * further than the box's two edges. Where the box is narrow, or scrolled so that the mark is
   * out of sight, the readout would stand outside it and widen the page; it stops at the edge
   * instead. In a box narrower than the readout, its end edge wins: what is left over stands
   * before the box's start, where a page cannot scroll to, not after its end. In percent of
   * itself, so it holds while the sheet eases to a new width.
   */
  const readoutAcross = (at: NonNullable<typeof reading>) => {
    const [share, off] = CORNER[at.across];
    const x = round(at.x);
    const wanted = `calc(${-share * 100}% + ${off}px)`;
    return `min(max(${-x}px, ${wanted}), calc(${round(at.room - x)}px - 100%))`;
  };

  return (
    <figure
      data-slot="sankey"
      aria-label={label}
      className={cn("flex min-w-0 flex-col gap-4", className)}
      style={{ ...style, "--sankey-h": height } as CSSProperties}
      {...props}
    >
      <div ref={box} className="relative min-w-0">
        <ScrollFade
          axis="x"
          className="min-w-0"
          onScroll={() => shown && setPlaced((count) => count + 1)}
        >
          {/* Room on every side for the labels' grace past the plot and the focus ring. */}
          <div
            className={cn(
              "grid min-w-max grid-cols-[auto_minmax(0,1fr)_auto] gap-x-(--sankey-label-gap) p-2",
              drawIn && hasData && "chart-draw",
            )}
          >
            {sizer("left")}
            <div
              ref={plot}
              data-slot="sankey-plot"
              data-live={live || undefined}
              role="group"
              aria-roledescription={words.chart}
              // The keys are named only where there is something to walk.
              aria-label={hasData ? `${label}. ${words.hint}` : label}
              tabIndex={hasData ? 0 : undefined}
              onPointerMove={onPointerMove}
              onPointerLeave={onPointerLeave}
              onClick={onClick}
              onKeyDown={onKeyDown}
              onBlur={() => setWalk(null)}
              className="relative col-start-2 row-start-1 rounded-xs select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              style={{ height, minWidth: `${last * 8}rem` }}
            >
              {!hasData && (
                <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-fg-muted">
                  {empty === undefined ? messages.charts.empty : empty}
                </p>
              )}

              {hasData && (
                <svg
                  aria-hidden
                  viewBox={`0 0 ${SIZE} ${height}`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full overflow-visible"
                >
                  {all.links.some((link) => link.stops) && (
                    <defs>
                      {all.links.map(
                        (link, index) =>
                          link.stops && (
                            <linearGradient
                              key={link.key}
                              id={`${id}-${index}`}
                              data-morph-link={link.key}
                              gradientUnits="userSpaceOnUse"
                              x1={round((xAt.get(link.from) ?? 0) * SIZE)}
                              x2={round((xAt.get(link.to) ?? 0) * SIZE)}
                              y1={0}
                              y2={0}
                            >
                              <stop offset={0} style={{ stopColor: link.stops[0] }} />
                              <stop offset={1} style={{ stopColor: link.stops[1] }} />
                            </linearGradient>
                          ),
                      )}
                    </defs>
                  )}
                  {all.links.map((link, index) => (
                    <path
                      key={link.key}
                      data-slot="sankey-ribbon"
                      data-morph-link={link.key}
                      data-link={link.leaving ? undefined : link.key}
                      data-leaving={link.leaving || undefined}
                      data-ink={link.text ? "text" : undefined}
                      data-named={link.named || undefined}
                      data-state={
                        link.leaving ? undefined : stateOf(lit?.links.has(link.key) ?? false)
                      }
                      d={pathOf(link)}
                      style={{ fill: link.stops ? `url(#${id}-${index})` : link.fill }}
                    />
                  ))}
                  {walkRing?.kind === "link" &&
                    (() => {
                      const link = all.links.find((each) => each.key === walkRing.key);
                      return (
                        link && (
                          <path
                            data-slot="sankey-ring"
                            data-morph-link={link.key}
                            d={pathOf(link)}
                            fill="none"
                            strokeWidth={2}
                            vectorEffect="non-scaling-stroke"
                            className="pointer-events-none stroke-accent"
                          />
                        )
                      );
                    })()}
                </svg>
              )}

              {all.nodes.map((node) => (
                <div
                  key={node.key}
                  aria-hidden
                  data-node-lane={node.key}
                  data-state={node.leaving ? undefined : stateOf(lit?.nodes.has(node.key) ?? false)}
                  className={cn(
                    lane,
                    "transition-opacity spring-settle data-[state=quiet]:opacity-35",
                  )}
                  style={
                    {
                      ...laneAt(node.x),
                      "--y0": round(node.y0),
                      "--y1": round(node.y1),
                    } as CSSProperties
                  }
                >
                  <div
                    data-node={node.leaving ? undefined : node.key}
                    data-slot="sankey-node"
                    data-leaving={node.leaving || undefined}
                  >
                    <span
                      data-slot="sankey-bar"
                      data-named={node.named || undefined}
                      style={{ backgroundColor: node.color }}
                    />
                  </div>
                  {walkRing?.kind === "node" && walkRing.key === node.key && (
                    <span data-slot="sankey-node-ring" />
                  )}
                </div>
              ))}

              {all.nodes
                .filter((node) => node.lines > 0)
                .map((node) => (
                  <div
                    key={node.key}
                    aria-hidden
                    data-label-lane={node.key}
                    data-state={
                      node.leaving ? undefined : stateOf(lit?.nodes.has(node.key) ?? false)
                    }
                    data-leaving={node.leaving || undefined}
                    className={cn(
                      lane,
                      "transition-opacity spring-settle data-[state=quiet]:opacity-40",
                      // A label that joins later fades in; one that leaves fades out with its node.
                      "data-leaving:opacity-0 data-leaving:spring-leave in-data-live:starting:opacity-0",
                    )}
                    style={
                      {
                        ...laneAt(node.x),
                        "--y": round((node.y0 + node.y1) / 2),
                      } as CSSProperties
                    }
                  >
                    <div
                      data-node={node.leaving ? undefined : node.key}
                      data-slot="sankey-label"
                      data-side={node.side}
                      data-middle={node.middle || undefined}
                      className={cn(
                        "absolute top-0 right-0 flex flex-col",
                        node.side === "left" ? "items-end text-right" : "items-start",
                        !node.middle && "max-w-44",
                      )}
                      style={
                        node.middle
                          ? {
                              maxWidth: `calc(${75 / Math.max(1, last)}% - var(--sankey-label-gap))`,
                            }
                          : undefined
                      }
                    >
                      {labelBody(node, true)}
                    </div>
                  </div>
                ))}
            </div>
            {sizer("right")}
          </div>
        </ScrollFade>

        {readout && reading && content && (
          <div
            key={`readout-${reading.entry}`}
            aria-hidden
            data-shown={shown || undefined}
            className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity spring-leave data-shown:opacity-100 data-shown:spring-snap data-shown:starting:opacity-0"
          >
            {/* It travels from mark to mark on `settle`: the marks of a Sankey stand far apart,
                and the scrub's quick chase made the hop look hard. */}
            <div
              className="absolute top-0 left-0 transition-[translate] spring-settle motion-reduce:transition-none"
              style={{ translate: `${round(reading.x)}px ${round(reading.y)}px` }}
            >
              <Readout
                title={content.title}
                rows={content.rows}
                swap={keyOf(reading.target)}
                way={reading.way}
                className="absolute top-0 left-0 transition-[translate] spring-settle motion-reduce:transition-none"
                style={{
                  translate: `${readoutAcross(reading)} calc(${reading.down ? 0 : -100}% + ${reading.beside ? (reading.down ? -16 : 16) : 0}px)`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {hasData && (
        // Hidden by a box around it: Safari draws a table's caption outside a hidden table.
        <div className="sr-only">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">{words.from}</th>
                <th scope="col">{words.to}</th>
                <th scope="col">{words.flow}</th>
              </tr>
            </thead>
            <tbody>
              {layout.links.map((link) => {
                const { source, target } = endsOf(link);
                return (
                  <tr key={link.key}>
                    <th scope="row">{source.node.name}</th>
                    <td>{target.node.name}</td>
                    <td>{numbers.value(link.value)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </figure>
  );
}
