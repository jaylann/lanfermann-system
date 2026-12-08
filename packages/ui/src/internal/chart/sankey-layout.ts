/**
 * Where the nodes and flows of a Sankey stand: the columns, each node's band and each flow's
 * place at both its ends. Pure and server-safe, shared by the `Sankey` chart and the slide part
 * of the same name.
 *
 * The method is d3-sankey's, written out for this kit: a node stands in the column of its
 * longest path from a source; the bands are scaled so the fullest column fills the height; a few
 * passes move every node towards where its flows would run level, and nodes that touch are
 * pushed apart. Lengths across are shares of the plot (a column's centre line, 0 to 1); lengths
 * down are px of a plot `height` tall, which the caller fixes, so nothing has to be measured.
 */

/** A node as the caller names it. */
export type SankeyLayoutNode = { key: string; name: string };

/** A flow as the caller names it: `from` and `to` are node keys. */
export type SankeyLayoutLink = { from: string; to: string; value: number };

/**
 * Where a node without flows on one side stands: `justify` puts every node that ends a flow in
 * the last column, `left` and `right` push all nodes to that side, `center` pulls a node that
 * only starts flows next to the first node it feeds.
 */
export type SankeyAlign = "justify" | "left" | "right" | "center";

/**
 * The order of the nodes in a column: `auto` sorts them by where they come to stand, which
 * crosses the fewest flows; `data` keeps the order they were given in.
 */
export type SankeyOrder = "auto" | "data";

export type LaidNode<Node extends SankeyLayoutNode = SankeyLayoutNode> = {
  key: string;
  /** The node as given, or `{ key, name: key }` for one that only a flow names. */
  node: Node;
  /** Its place among the nodes as given, the ones only named by flows after them. */
  index: number;
  column: number;
  /** What flows in and out of it, and its size: the larger of the two. */
  in: number;
  out: number;
  value: number;
  /** Its band in px from the top of the plot. */
  y0: number;
  y1: number;
  /**
   * The room a label centred on the node has, in px: as far up and down as halfway to the next
   * node of its column (or 8px past the plot's edge), twice the nearer of the two.
   */
  room: number;
};

export type LaidLink = {
  /** `from` and `to` together; stays the same while the amounts change. */
  key: string;
  from: string;
  to: string;
  value: number;
  /** Its place among the flows as given, after duplicates are summed. */
  index: number;
  /** The width of the ribbon in px, and its centre at the source and at the target. */
  width: number;
  y0: number;
  y1: number;
};

export type SankeyLayout<Node extends SankeyLayoutNode = SankeyLayoutNode> = {
  /** How many columns the nodes stand in. Zero without any flow. */
  columns: number;
  /** In the order given. Nodes no flow reaches are left out. */
  nodes: LaidNode<Node>[];
  /** In the order given; a flow that closes a circle is left out. */
  links: LaidLink[];
  /** What leaves the sources: the whole a share is taken of. */
  total: number;
  /** Px per unit of value. */
  scale: number;
  height: number;
};

export type SankeyLayoutOptions<Node extends SankeyLayoutNode> = {
  nodes?: readonly Node[];
  links: readonly SankeyLayoutLink[];
  /** The plot's height in px. */
  height: number;
  /** The room between two nodes of a column in px; less where a column is crowded. */
  gap?: number;
  align?: SankeyAlign;
  order?: SankeyOrder;
  /** How many times the nodes are moved towards their flows. */
  iterations?: number;
};

/** A flow's key: its two ends, which cannot be told apart in any other spelling. */
export function linkKey(from: string, to: string) {
  return JSON.stringify([from, to]);
}

/** Grace past the plot's top and bottom edge a label may take. */
const EDGE_GRACE = 8;

type Working<Node extends SankeyLayoutNode> = LaidNode<Node> & {
  depth: number;
  height: number;
  /** Flows out, sorted by where their target stands; flows in, by where their source stands. */
  outs: WorkingLink[];
  ins: WorkingLink[];
};

type WorkingLink = LaidLink & { source: number; target: number };

export function sankeyLayout<Node extends SankeyLayoutNode>({
  nodes: given = [],
  links: flows,
  height: rawHeight,
  gap = 12,
  align = "justify",
  order = "auto",
  iterations = 6,
}: SankeyLayoutOptions<Node>): SankeyLayout<Node> {
  const height = Number.isFinite(rawHeight) ? Math.max(0, rawHeight) : 0;

  // --- nodes and flows as given ---------------------------------------------------------------

  const all: { key: string; node: Node }[] = [];
  const placeOf = new Map<string, number>();
  const add = (key: string, node: Node) => {
    if (placeOf.has(key)) return;
    placeOf.set(key, all.length);
    all.push({ key, node });
  };
  for (const node of given) add(node.key, node);
  for (const flow of flows) {
    add(flow.from, { key: flow.from, name: flow.from } as Node);
    add(flow.to, { key: flow.to, name: flow.to } as Node);
  }

  // A flow that goes nowhere, has no amount or no number is dropped; two flows between the same
  // nodes are one.
  const merged: { from: number; to: number; value: number }[] = [];
  const mergedAt = new Map<string, number>();
  for (const flow of flows) {
    if (flow.from === flow.to || !Number.isFinite(flow.value) || flow.value <= 0) continue;
    const key = linkKey(flow.from, flow.to);
    const at = mergedAt.get(key);
    if (at !== undefined) merged[at]!.value += flow.value;
    else {
      mergedAt.set(key, merged.length);
      merged.push({ from: placeOf.get(flow.from)!, to: placeOf.get(flow.to)!, value: flow.value });
    }
  }

  // A Sankey flows one way: a flow that leads back to where it came from closes a circle and is
  // dropped (the first one found, walking the nodes in their order).
  const kept = dropCircles(all.length, merged);

  // --- the graph ------------------------------------------------------------------------------

  const working: Working<Node>[] = all.map(({ key, node }, index) => ({
    key,
    node,
    index,
    column: 0,
    in: 0,
    out: 0,
    value: 0,
    y0: 0,
    y1: 0,
    room: 0,
    depth: 0,
    height: 0,
    outs: [],
    ins: [],
  }));
  const links: WorkingLink[] = kept.map((flow, index) => {
    const from = working[flow.from]!;
    const to = working[flow.to]!;
    const link: WorkingLink = {
      key: linkKey(from.key, to.key),
      from: from.key,
      to: to.key,
      value: flow.value,
      index,
      width: 0,
      y0: 0,
      y1: 0,
      source: flow.from,
      target: flow.to,
    };
    from.out += flow.value;
    to.in += flow.value;
    from.outs.push(link);
    to.ins.push(link);
    return link;
  });
  for (const node of working) node.value = Math.max(node.in, node.out);
  // Nodes that nothing flows through have no size and no place.
  const drawn = working.filter((node) => node.value > 0);
  const empty: SankeyLayout<Node> = {
    columns: 0,
    nodes: [],
    links: [],
    total: 0,
    scale: 0,
    height,
  };
  if (drawn.length === 0) return empty;

  // --- columns --------------------------------------------------------------------------------

  const sorted = topological(drawn, working);
  for (const node of sorted) {
    for (const link of node.outs) {
      const target = working[link.target]!;
      target.depth = Math.max(target.depth, node.depth + 1);
    }
  }
  for (const node of [...sorted].reverse()) {
    for (const link of node.outs) {
      node.height = Math.max(node.height, working[link.target]!.height + 1);
    }
  }
  const deepest = Math.max(...drawn.map((node) => node.depth));
  for (const node of drawn) {
    node.column =
      align === "left"
        ? node.depth
        : align === "right"
          ? deepest - node.height
          : align === "center"
            ? node.ins.length > 0
              ? node.depth
              : node.outs.length > 0
                ? Math.min(...node.outs.map((link) => working[link.target]!.depth)) - 1
                : 0
            : node.outs.length > 0
              ? node.depth
              : deepest;
  }
  const columns = Math.max(...drawn.map((node) => node.column)) + 1;
  const byColumn: Working<Node>[][] = Array.from({ length: columns }, () => []);
  for (const node of drawn) byColumn[node.column]!.push(node);

  // --- the bands ------------------------------------------------------------------------------

  const crowd = Math.max(...byColumn.map((column) => column.length));
  // A crowded column gives up some of its gaps: at least half the height stays for the bands.
  const space = crowd > 1 ? Math.max(0, Math.min(gap, (height * 0.5) / (crowd - 1))) : 0;
  const scale = Math.min(
    ...byColumn.map((column) => {
      const sum = column.reduce((total, node) => total + node.value, 0);
      return sum > 0 ? Math.max(0, height - (column.length - 1) * space) / sum : Infinity;
    }),
  );
  for (const link of links) link.width = link.value * scale;

  // Stacked from the top in their order; what a column has to spare is shared out before, between
  // and after its nodes.
  for (const column of byColumn) {
    let y = 0;
    for (const node of column) {
      node.y0 = y;
      node.y1 = y + node.value * scale;
      y = node.y1 + space;
    }
    const spare = (height - y + space) / (column.length + 1);
    column.forEach((node, place) => {
      node.y0 += spare * (place + 1);
      node.y1 += spare * (place + 1);
    });
  }
  sortFlows(drawn, working);

  /** Where `target` would stand if its flow from `source` ran level. */
  const levelTarget = (source: Working<Node>, target: Working<Node>, link: WorkingLink) =>
    source.y0 + offset(source.outs, link) - offset(target.ins, link);
  /** Where `source` would stand if its flow to `target` ran level. */
  const levelSource = (source: Working<Node>, target: Working<Node>, link: WorkingLink) =>
    target.y0 + offset(target.ins, link) - offset(source.outs, link);

  const settle = (column: Working<Node>[], force: number) => {
    if (order === "auto") column.sort(byBand);
    resolve(column, force, space, height);
  };

  for (let pass = 0; pass < iterations; pass++) {
    const pull = 0.99 ** pass;
    const force = Math.max(1 - pull, (pass + 1) / iterations);
    // From the right: each node towards where its flows out would run level.
    for (let column = columns - 2; column >= 0; column--) {
      for (const node of byColumn[column]!) {
        let sum = 0;
        let weight = 0;
        for (const link of node.outs) {
          const target = working[link.target]!;
          const each = link.value * (target.column - node.column);
          sum += levelSource(node, target, link) * each;
          weight += each;
        }
        if (weight > 0) shift(node, (sum / weight - node.y0) * pull);
      }
      settle(byColumn[column]!, force);
      sortFlows(drawn, working);
    }
    // From the left: each node towards where its flows in would run level.
    for (let column = 1; column < columns; column++) {
      for (const node of byColumn[column]!) {
        let sum = 0;
        let weight = 0;
        for (const link of node.ins) {
          const source = working[link.source]!;
          const each = link.value * (node.column - source.column);
          sum += levelTarget(source, node, link) * each;
          weight += each;
        }
        if (weight > 0) shift(node, (sum / weight - node.y0) * pull);
      }
      settle(byColumn[column]!, force);
      sortFlows(drawn, working);
    }
  }
  // At the end nothing overlaps and nothing leaves the plot, whatever the passes left.
  for (const column of byColumn) settle(column, 1);
  sortFlows(drawn, working);

  // --- the flows' places ----------------------------------------------------------------------

  for (const node of drawn) {
    let down = node.y0;
    for (const link of node.outs) {
      link.y0 = down + link.width / 2;
      down += link.width;
    }
    let up = node.y0;
    for (const link of node.ins) {
      link.y1 = up + link.width / 2;
      up += link.width;
    }
  }

  // --- room for labels ------------------------------------------------------------------------

  for (const column of byColumn) {
    const inOrder = [...column].sort(byBand);
    inOrder.forEach((node, place) => {
      const before = inOrder[place - 1];
      const after = inOrder[place + 1];
      const centre = (node.y0 + node.y1) / 2;
      const top = before ? (before.y1 + node.y0) / 2 : -EDGE_GRACE;
      const bottom = after ? (node.y1 + after.y0) / 2 : height + EDGE_GRACE;
      node.room = Math.max(0, 2 * Math.min(centre - top, bottom - centre));
    });
  }

  const sources = drawn.filter((node) => node.ins.length === 0);
  return {
    columns,
    nodes: drawn.map(
      ({ key, node, index, column, in: inflow, out, value, y0, y1, room }): LaidNode<Node> => ({
        key,
        node,
        index,
        column,
        in: inflow,
        out,
        value,
        y0,
        y1,
        room,
      }),
    ),
    links: links.map(({ key, from, to, value, index, width, y0, y1 }): LaidLink => ({
      key,
      from,
      to,
      value,
      index,
      width,
      y0,
      y1,
    })),
    total: sources.reduce((sum, node) => sum + node.value, 0),
    scale: Number.isFinite(scale) ? scale : 0,
    height,
  };
}

// --- helpers -----------------------------------------------------------------------------------

const byBand = (a: { y0: number; index: number }, b: { y0: number; index: number }) =>
  a.y0 - b.y0 || a.index - b.index;

function shift(node: { y0: number; y1: number }, by: number) {
  node.y0 += by;
  node.y1 += by;
}

/** How far down its node's stack a flow starts. */
function offset(stack: readonly WorkingLink[], link: WorkingLink) {
  let sum = 0;
  for (const each of stack) {
    if (each === link) break;
    sum += each.width;
  }
  return sum;
}

/** Each node's flows out in the order their targets stand, its flows in as their sources stand. */
function sortFlows<Node extends SankeyLayoutNode>(
  nodes: readonly Working<Node>[],
  all: readonly Working<Node>[],
) {
  for (const node of nodes) {
    node.outs.sort((a, b) => byBand(all[a.target]!, all[b.target]!) || a.index - b.index);
    node.ins.sort((a, b) => byBand(all[a.source]!, all[b.source]!) || a.index - b.index);
  }
}

/**
 * Pushes the nodes of a column (in the order they stand in the array) apart, `force` of the way:
 * from the middle node outwards, then into the plot from its bottom and its top edge.
 */
function resolve(
  column: { y0: number; y1: number }[],
  force: number,
  space: number,
  height: number,
) {
  if (column.length === 0) return;
  const middle = column.length >> 1;
  const subject = column[middle]!;
  const pushUp = (from: number, start: number) => {
    let y = from;
    for (let index = start; index >= 0; index--) {
      const node = column[index]!;
      const by = (node.y1 - y) * force;
      if (by > 1e-6) shift(node, -by);
      y = node.y0 - space;
    }
  };
  const pushDown = (from: number, start: number) => {
    let y = from;
    for (let index = start; index < column.length; index++) {
      const node = column[index]!;
      const by = (y - node.y0) * force;
      if (by > 1e-6) shift(node, by);
      y = node.y1 + space;
    }
  };
  pushUp(subject.y0 - space, middle - 1);
  pushDown(subject.y1 + space, middle + 1);
  pushUp(height, column.length - 1);
  pushDown(0, 0);
}

/**
 * The flows without those that close a circle: a walk from every node in turn, in their order,
 * drops a flow that leads back to a node still on the walk's path.
 */
function dropCircles<Flow extends { from: number; to: number }>(count: number, flows: Flow[]) {
  const outs: number[][] = Array.from({ length: count }, () => []);
  flows.forEach((flow, index) => outs[flow.from]!.push(index));
  const state = new Uint8Array(count); // 0 unseen, 1 on the path, 2 done
  const dropped = new Set<number>();
  for (let start = 0; start < count; start++) {
    if (state[start] !== 0) continue;
    // An explicit stack: a deep chain of nodes must not run out of call stack.
    const stack: { node: number; next: number }[] = [{ node: start, next: 0 }];
    state[start] = 1;
    while (stack.length > 0) {
      const top = stack.at(-1)!;
      const edges = outs[top.node]!;
      if (top.next >= edges.length) {
        state[top.node] = 2;
        stack.pop();
        continue;
      }
      const index = edges[top.next++]!;
      const to = flows[index]!.to;
      if (state[to] === 1) dropped.add(index);
      else if (state[to] === 0) {
        state[to] = 1;
        stack.push({ node: to, next: 0 });
      }
    }
  }
  return flows.filter((_, index) => !dropped.has(index));
}

/** The nodes in an order where every flow runs from an earlier node to a later one. */
function topological<Node extends SankeyLayoutNode>(
  nodes: readonly Working<Node>[],
  all: readonly Working<Node>[],
) {
  const waiting = new Map(nodes.map((node) => [node.index, node.ins.length]));
  const ready = nodes.filter((node) => node.ins.length === 0);
  const result: Working<Node>[] = [];
  while (ready.length > 0) {
    const node = ready.shift()!;
    result.push(node);
    for (const link of node.outs) {
      const left = waiting.get(link.target)! - 1;
      waiting.set(link.target, left);
      if (left === 0) ready.push(all[link.target]!);
    }
  }
  return result;
}
