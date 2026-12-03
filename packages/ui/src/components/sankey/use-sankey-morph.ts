"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";

import { laneAt } from "@/internal/chart/lane";
import { SIZE } from "@/internal/chart/path";
import { ribbonPath } from "@/internal/chart/ribbon";
import { useReducedMotion } from "@/internal/reduced-motion";
import { atRest, type Moving, springForce, stepSpring } from "@/motion/spring-step";
import { springs } from "@/motion/springs";

/** A node as it should end up: its column's centre line (a share across) and its band (px). */
export type MorphNode = { key: string; x: number; y0: number; y1: number };

/** A flow as it should end up: its ends' centres and its width (px). */
export type MorphLink = {
  key: string;
  from: string;
  to: string;
  y0: number;
  y1: number;
  width: number;
};

export type MorphFrame = { nodes: readonly MorphNode[]; links: readonly MorphLink[] };

type DrawnNode = { x: Moving; y0: Moving; y1: Moving; target: MorphNode };
type DrawnLink = { y0: Moving; y1: Moving; width: Moving; target: MorphLink };

const force = springForce(springs.settle);
const still = (value: number): Moving => ({ value, velocity: 0 });
const round = (value: number) => Math.round(value * 100) / 100;

/** A point of a band, `from` its place in the band it ends in to the same place in another. */
export function carry(
  point: number,
  from: { y0: number; y1: number },
  to: { y0: number; y1: number },
) {
  const height = from.y1 - from.y0;
  const share = height > 0 ? (point - from.y0) / height : 0.5;
  return to.y0 + share * (to.y1 - to.y0);
}

/**
 * A Sankey that goes to new figures instead of jumping: every node's place and band, every
 * flow's ends and width, ride the `settle` spring by hand, and each frame writes the bars, the
 * labels and the flows from the same numbers. So a flow never comes apart from its bars, also
 * when a change arrives in the middle of another (the speed carries over).
 *
 * What joins grows out of where it stands: a node from its middle, a flow from nothing at its
 * ends, sprouting from its nodes. What leaves is handed in by the chart with a band or width of
 * nothing and shrinks into its nodes; `onSettled` says when it may be dropped.
 *
 * React renders the final picture, so the server and the first frame are right and nothing runs
 * on load. The motion writes custom properties, `translate` and the flows' `d` straight onto the
 * elements; React is not rendered while it runs. Under reduced motion the chart changes at once.
 * It is the one motion CSS cannot run (a path's `d` does not transition in Safari), stepped as
 * `src/internal/chart/morph.ts` steps a line.
 */
export function useSankeyMorph(
  box: RefObject<HTMLElement | null>,
  frame: MorphFrame,
  { onSettled }: { onSettled: () => void },
) {
  const nodes = useRef(new Map<string, DrawnNode>());
  const links = useRef(new Map<string, DrawnLink>());
  const started = useRef(false);
  const tick = useRef(0);
  const settled = useRef(onSettled);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    settled.current = onSettled;
  });

  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    cancelAnimationFrame(tick.current);
    const before = nodes.current;
    const beforeLinks = links.current;
    const first = !started.current;
    started.current = true;
    const nextNodes = new Map<string, DrawnNode>();
    const nextLinks = new Map<string, DrawnLink>();
    let moving = false;

    for (const target of frame.nodes) {
      const old = before.get(target.key);
      if (first || reduced) {
        nextNodes.set(target.key, {
          x: still(target.x),
          y0: still(target.y0),
          y1: still(target.y1),
          target,
        });
        continue;
      }
      const middle = (target.y0 + target.y1) / 2;
      nextNodes.set(target.key, {
        x: old?.x ?? still(target.x),
        y0: old?.y0 ?? still(middle),
        y1: old?.y1 ?? still(middle),
        target,
      });
      moving = true;
    }

    for (const target of frame.links) {
      const old = beforeLinks.get(target.key);
      if (first || reduced) {
        nextLinks.set(target.key, {
          y0: still(target.y0),
          y1: still(target.y1),
          width: still(target.width),
          target,
        });
        continue;
      }
      if (old) {
        nextLinks.set(target.key, { ...old, target });
      } else {
        // A flow that joins starts at nothing, where its place in its nodes stands now.
        const source = nextNodes.get(target.from);
        const end = nextNodes.get(target.to);
        const now = (node: DrawnNode | undefined) =>
          node ? { y0: node.y0.value, y1: node.y1.value } : null;
        const from = now(source);
        const to = now(end);
        nextLinks.set(target.key, {
          y0: still(source && from ? carry(target.y0, source.target, from) : target.y0),
          y1: still(end && to ? carry(target.y1, end.target, to) : target.y1),
          width: still(0),
          target,
        });
      }
      moving = true;
    }

    nodes.current = nextNodes;
    links.current = nextLinks;

    const elements = {
      ribbons: new Map<string, SVGPathElement[]>(),
      gradients: new Map<string, SVGLinearGradientElement>(),
      nodeLanes: new Map<string, HTMLElement>(),
      labelLanes: new Map<string, HTMLElement>(),
    };
    for (const path of root.querySelectorAll<SVGPathElement>("path[data-morph-link]")) {
      const key = path.dataset.morphLink!;
      elements.ribbons.set(key, [...(elements.ribbons.get(key) ?? []), path]);
    }
    for (const gradient of root.querySelectorAll<SVGLinearGradientElement>(
      "linearGradient[data-morph-link]",
    )) {
      elements.gradients.set(gradient.dataset.morphLink!, gradient);
    }
    for (const lane of root.querySelectorAll<HTMLElement>("[data-node-lane]")) {
      elements.nodeLanes.set(lane.dataset.nodeLane!, lane);
    }
    for (const lane of root.querySelectorAll<HTMLElement>("[data-label-lane]")) {
      elements.labelLanes.set(lane.dataset.labelLane!, lane);
    }

    const paint = (resting: boolean) => {
      const value = (moving: Moving, target: number) => (resting ? target : moving.value);
      for (const [key, node] of nodes.current) {
        const x = value(node.x, node.target.x);
        const y0 = value(node.y0, node.target.y0);
        const y1 = Math.max(y0, value(node.y1, node.target.y1));
        const lane = elements.nodeLanes.get(key);
        if (lane) {
          lane.style.translate = String(laneAt(x).translate);
          lane.style.setProperty("--y0", String(round(y0)));
          lane.style.setProperty("--y1", String(round(y1)));
        }
        const label = elements.labelLanes.get(key);
        if (label) {
          label.style.translate = String(laneAt(x).translate);
          label.style.setProperty("--y", String(round((y0 + y1) / 2)));
        }
      }
      for (const [key, link] of links.current) {
        const source = nodes.current.get(link.target.from);
        const end = nodes.current.get(link.target.to);
        if (!source || !end) continue;
        const x0 = value(source.x, source.target.x) * SIZE;
        const x1 = value(end.x, end.target.x) * SIZE;
        const d = ribbonPath({
          x0,
          x1,
          y0: value(link.y0, link.target.y0),
          y1: value(link.y1, link.target.y1),
          width: Math.max(0, value(link.width, link.target.width)),
        });
        for (const path of elements.ribbons.get(key) ?? []) path.setAttribute("d", d);
        const gradient = elements.gradients.get(key);
        if (gradient) {
          gradient.setAttribute("x1", String(round(x0)));
          gradient.setAttribute("x2", String(round(x1)));
        }
      }
    };

    if (!moving) return;
    // The first picture, before the browser paints: where everything stood, not where React put it.
    paint(false);

    let last = performance.now();
    const step = (now: number) => {
      const seconds = (now - last) / 1000;
      last = now;
      let resting = true;
      const ride = (moving: Moving, target: number, within: number) => {
        const next = stepSpring(moving, target, force, seconds);
        if (!atRest(next, target, within)) resting = false;
        return next;
      };
      for (const node of nodes.current.values()) {
        node.x = ride(node.x, node.target.x, 0.0005);
        node.y0 = ride(node.y0, node.target.y0, 0.05);
        node.y1 = ride(node.y1, node.target.y1, 0.05);
      }
      for (const link of links.current.values()) {
        link.y0 = ride(link.y0, link.target.y0, 0.05);
        link.y1 = ride(link.y1, link.target.y1, 0.05);
        link.width = ride(link.width, link.target.width, 0.05);
      }
      if (resting) {
        for (const node of nodes.current.values()) {
          node.x = still(node.target.x);
          node.y0 = still(node.target.y0);
          node.y1 = still(node.target.y1);
        }
        for (const link of links.current.values()) {
          link.y0 = still(link.target.y0);
          link.y1 = still(link.target.y1);
          link.width = still(link.target.width);
        }
        paint(true);
        settled.current();
        return;
      }
      paint(false);
      tick.current = requestAnimationFrame(step);
    };
    tick.current = requestAnimationFrame(step);
  }, [box, frame, reduced]);

  useLayoutEffect(() => () => cancelAnimationFrame(tick.current), []);
}
