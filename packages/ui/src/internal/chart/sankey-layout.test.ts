import { describe, expect, it } from "vitest";

import { linkKey, type SankeyLayout, sankeyLayout, type SankeyLayoutLink } from "./sankey-layout";

/** Revenue by service, what it pays for, and what is left. */
const statement: SankeyLayoutLink[] = [
  { from: "Umsetzung", to: "Umsatz", value: 180 },
  { from: "Beratung", to: "Umsatz", value: 52 },
  { from: "Wartung", to: "Umsatz", value: 28 },
  { from: "Umsatz", to: "Kosten", value: 150 },
  { from: "Umsatz", to: "Gewinn", value: 110 },
  { from: "Kosten", to: "Gehälter", value: 96 },
  { from: "Kosten", to: "Software", value: 31 },
  { from: "Kosten", to: "Büro", value: 23 },
];

const journey: SankeyLayoutLink[] = [
  { from: "Suche", to: "Startseite", value: 420 },
  { from: "Suche", to: "Leistungen", value: 310 },
  { from: "Direkt", to: "Startseite", value: 260 },
  { from: "Empfehlung", to: "Leistungen", value: 140 },
  { from: "Empfehlung", to: "Preise", value: 90 },
  { from: "LinkedIn", to: "Startseite", value: 70 },
  { from: "Startseite", to: "Leistungen", value: 380 },
  { from: "Startseite", to: "Absprung", value: 370 },
  { from: "Leistungen", to: "Preise", value: 410 },
  { from: "Leistungen", to: "Absprung", value: 420 },
  { from: "Preise", to: "Anfrage", value: 160 },
  { from: "Preise", to: "Absprung", value: 340 },
];

const nodeOf = (layout: SankeyLayout, key: string) => {
  const node = layout.nodes.find((each) => each.key === key);
  if (!node) throw new Error(`no node ${key}`);
  return node;
};

/** Every column's nodes in the order they stand, top to bottom. */
const standing = (layout: SankeyLayout) =>
  Array.from({ length: layout.columns }, (_, column) =>
    layout.nodes
      .filter((node) => node.column === column)
      .sort((a, b) => a.y0 - b.y0)
      .map((node) => node.key),
  );

describe("the columns of a Sankey", () => {
  it("stand each node at its longest path from a source", () => {
    const layout = sankeyLayout({ links: statement, height: 320 });
    expect(layout.columns).toBe(4);
    expect(nodeOf(layout, "Beratung").column).toBe(0);
    expect(nodeOf(layout, "Umsatz").column).toBe(1);
    expect(nodeOf(layout, "Kosten").column).toBe(2);
    expect(nodeOf(layout, "Gehälter").column).toBe(3);
  });

  it("put every node that ends a flow in the last column when justified", () => {
    const layout = sankeyLayout({ links: statement, height: 320 });
    expect(nodeOf(layout, "Gewinn").column).toBe(3);
  });

  it("leave such a node where its path ends when aligned left", () => {
    const layout = sankeyLayout({ links: statement, height: 320, align: "left" });
    expect(nodeOf(layout, "Gewinn").column).toBe(2);
    expect(nodeOf(layout, "Gehälter").column).toBe(3);
  });

  it("push the sources towards the end when aligned right", () => {
    const links = [
      { from: "A", to: "B", value: 1 },
      { from: "B", to: "C", value: 1 },
      { from: "D", to: "C", value: 1 },
    ];
    const layout = sankeyLayout({ links, height: 100, align: "right" });
    expect(nodeOf(layout, "D").column).toBe(1);
    expect(nodeOf(layout, "A").column).toBe(0);
  });

  it("pull a node that only starts flows next to the one it feeds when centred", () => {
    const links = [
      { from: "A", to: "B", value: 1 },
      { from: "B", to: "C", value: 1 },
      { from: "D", to: "C", value: 1 },
    ];
    const left = sankeyLayout({ links, height: 100, align: "left" });
    const centre = sankeyLayout({ links, height: 100, align: "center" });
    expect(nodeOf(left, "D").column).toBe(0);
    expect(nodeOf(centre, "D").column).toBe(1);
  });
});

describe("the bands of a Sankey", () => {
  it.each([
    ["a statement", statement],
    ["a journey", journey],
  ])("never overlap and stay inside the plot (%s)", (_, links) => {
    for (const order of ["auto", "data"] as const) {
      const layout = sankeyLayout({ links, height: 320, order });
      for (const column of standing(layout)) {
        const nodes = column.map((key) => nodeOf(layout, key));
        nodes.forEach((node, place) => {
          expect(node.y0).toBeGreaterThanOrEqual(-1e-6);
          expect(node.y1).toBeLessThanOrEqual(320 + 1e-6);
          const next = nodes[place + 1];
          if (next) expect(next.y0 - node.y1).toBeGreaterThanOrEqual(12 - 1e-6);
        });
      }
    }
  });

  it("are as high as the larger of what flows in and out", () => {
    const layout = sankeyLayout({ links: statement, height: 320 });
    for (const node of layout.nodes) {
      expect(node.value).toBe(Math.max(node.in, node.out));
      expect(node.y1 - node.y0).toBeCloseTo(node.value * layout.scale, 6);
    }
    expect(nodeOf(layout, "Umsatz").value).toBe(260);
  });

  it("let the fullest column fill the height", () => {
    const layout = sankeyLayout({ links: statement, height: 320 });
    // The last column holds four nodes: three gaps and the bands fill it.
    const last = standing(layout)[3]!.map((key) => nodeOf(layout, key));
    const used = last.reduce((sum, node) => sum + (node.y1 - node.y0), 0) + 3 * 12;
    expect(used).toBeCloseTo(320, 6);
  });

  it("narrow the gaps of a crowded column so half the height stays for the bands", () => {
    const links = Array.from({ length: 40 }, (_, index) => ({
      from: "Quelle",
      to: `Ziel ${index}`,
      value: 1,
    }));
    const layout = sankeyLayout({ links, height: 200, gap: 12 });
    const bands = layout.nodes
      .filter((node) => node.column === 1)
      .reduce((sum, node) => sum + (node.y1 - node.y0), 0);
    expect(bands).toBeCloseTo(100, 6);
  });

  it("keep the order they are given in with `data`", () => {
    const nodes = ["Büro", "Software", "Gehälter", "Gewinn"].map((name) => ({ key: name, name }));
    const layout = sankeyLayout({ links: statement, nodes, height: 320, order: "data" });
    expect(standing(layout)[3]).toEqual(["Büro", "Software", "Gehälter", "Gewinn"]);
  });

  it("cross fewer flows with `auto`: a node stands beside what it feeds", () => {
    const nodes = ["Büro", "Software", "Gehälter", "Gewinn"].map((name) => ({ key: name, name }));
    const layout = sankeyLayout({ links: statement, nodes, height: 320, order: "auto" });
    const last = standing(layout)[3]!;
    // Kosten's three parts stand together, the profit above or below them.
    expect([0, 3]).toContain(last.indexOf("Gewinn"));
  });

  it("come out the same for the same input", () => {
    expect(sankeyLayout({ links: journey, height: 320 })).toEqual(
      sankeyLayout({ links: journey, height: 320 }),
    );
  });
});

describe("the flows of a Sankey", () => {
  it("fill their node's band, one after the other, at both ends", () => {
    const layout = sankeyLayout({ links: journey, height: 320 });
    for (const node of layout.nodes) {
      const outs = layout.links
        .filter((link) => link.from === node.key)
        .sort((a, b) => a.y0 - b.y0);
      const ins = layout.links.filter((link) => link.to === node.key).sort((a, b) => a.y1 - b.y1);
      let down = node.y0;
      for (const link of outs) {
        expect(link.y0 - link.width / 2).toBeCloseTo(down, 6);
        down += link.width;
      }
      let up = node.y0;
      for (const link of ins) {
        expect(link.y1 - link.width / 2).toBeCloseTo(up, 6);
        up += link.width;
      }
      expect(Math.max(down, up)).toBeCloseTo(node.y1, 6);
    }
  });

  it("are as wide as their amount", () => {
    const layout = sankeyLayout({ links: statement, height: 320 });
    for (const link of layout.links) expect(link.width).toBeCloseTo(link.value * layout.scale, 6);
  });

  it("are summed where two run between the same nodes", () => {
    const layout = sankeyLayout({
      links: [
        { from: "A", to: "B", value: 2 },
        { from: "A", to: "B", value: 3 },
      ],
      height: 100,
    });
    expect(layout.links).toHaveLength(1);
    expect(layout.links[0]!.value).toBe(5);
    expect(layout.links[0]!.key).toBe(linkKey("A", "B"));
  });

  it("are left out where they go nowhere, have no amount or no number", () => {
    const layout = sankeyLayout({
      links: [
        { from: "A", to: "A", value: 4 },
        { from: "A", to: "B", value: 0 },
        { from: "A", to: "C", value: -3 },
        { from: "A", to: "D", value: Number.NaN },
        { from: "A", to: "E", value: Number.POSITIVE_INFINITY },
        { from: "A", to: "F", value: 2 },
      ],
      height: 100,
    });
    expect(layout.links.map((link) => link.to)).toEqual(["F"]);
    // Nodes nothing flows through have no place.
    expect(layout.nodes.map((node) => node.key)).toEqual(["A", "F"]);
  });

  it("drop the flow that closes a circle", () => {
    const layout = sankeyLayout({
      links: [
        { from: "A", to: "B", value: 5 },
        { from: "B", to: "C", value: 4 },
        { from: "C", to: "A", value: 1 },
      ],
      height: 100,
    });
    expect(layout.links.map((link) => `${link.from}${link.to}`)).toEqual(["AB", "BC"]);
    expect(layout.columns).toBe(3);
  });

  it("add a node a flow names but the nodes do not, after those given", () => {
    const layout = sankeyLayout({
      nodes: [{ key: "b", name: "Beratung" }],
      links: [
        { from: "a", to: "b", value: 1 },
        { from: "b", to: "c", value: 1 },
      ],
      height: 100,
    });
    expect(layout.nodes.map((node) => [node.key, node.node.name, node.index])).toEqual([
      ["b", "Beratung", 0],
      ["a", "a", 1],
      ["c", "c", 2],
    ]);
  });

  it("take shares of what leaves the sources", () => {
    const layout = sankeyLayout({ links: statement, height: 320 });
    expect(layout.total).toBe(260);
  });
});

describe("the room for a node's label", () => {
  it("reaches halfway to the neighbours and a little past the plot's edges", () => {
    const layout = sankeyLayout({
      links: [{ from: "A", to: "B", value: 1 }],
      height: 100,
    });
    // One node fills the whole height; its label may reach 8px past either edge.
    expect(nodeOf(layout, "A").room).toBeCloseTo(116, 6);
  });

  it("is small for a sliver between two large neighbours", () => {
    const layout = sankeyLayout({
      nodes: ["Groß", "Klein", "Riesig"].map((name) => ({ key: name, name })),
      links: [
        { from: "Q", to: "Groß", value: 100 },
        { from: "Q", to: "Klein", value: 1 },
        { from: "Q", to: "Riesig", value: 100 },
      ],
      height: 300,
      order: "data",
    });
    const sliver = nodeOf(layout, "Klein");
    expect(sliver.room).toBeLessThan(16);
    expect(sliver.room).toBeGreaterThan(sliver.y1 - sliver.y0);
  });
});

describe("a Sankey without flows", () => {
  it("has no columns, nodes or flows", () => {
    expect(sankeyLayout({ links: [], height: 320 })).toMatchObject({
      columns: 0,
      nodes: [],
      links: [],
      total: 0,
    });
    expect(
      sankeyLayout({ nodes: [{ key: "A", name: "A" }], links: [], height: 320 }).nodes,
    ).toEqual([]);
  });
});
