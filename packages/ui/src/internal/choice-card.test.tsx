import { readFileSync } from "node:fs";

import { Mail01Icon } from "@hugeicons/core-free-icons";
import type { PointerEvent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CheckboxCard } from "@/components/checkbox-card/checkbox-card";

import { choiceCard, choiceControl, followPointer } from "./choice-card";

/** The socket's edge in forced colours, as `depth-socket` draws it on a plain `Checkbox`. */
const edge = [
  "forced-colors:[outline:1px_solid_ButtonBorder]",
  "forced-colors:[outline-offset:-1px]",
];

describe("a watermark card", () => {
  const html = renderToStaticMarkup(
    <CheckboxCard
      variant="watermark"
      icon={Mail01Icon}
      title="Per E-Mail"
      description="Jede Meldung einzeln."
    />,
  );
  const tag = (slot: string) =>
    new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";

  it("is still a checkbox, named by its title and described by its sentence", () => {
    const control = tag("choice-control");
    expect(control).toContain('role="checkbox"');
    const [name, description] = [
      /aria-labelledby="([^"]*)"/.exec(control)?.[1],
      /aria-describedby="([^"]*)"/.exec(control)?.[1],
    ];
    expect(tag("checkbox-card-title")).toContain(`id="${name}"`);
    expect(tag("checkbox-card-description")).toContain(`id="${description}"`);
  });

  it("draws no socket", () => {
    expect(tag("choice-control")).not.toContain("depth-socket");
    expect(html).not.toContain('data-slot="checkbox-card-indicator"');
  });

  it("keeps its symbol out of what it says", () => {
    expect(tag("checkbox-card-watermark")).toContain('aria-hidden="true"');
  });
});

describe("the control of a choice card in forced colours", () => {
  it("wears the socket's edge, not the ring `outline-hidden` leaves there", () => {
    const classes = choiceControl.split(" ");
    // `outline-hidden` is a 2px outline 2px off the box in forced colours, at all times: an
    // unchosen box stood in a ring 24px across, round like a radio.
    expect(classes).toContain("outline-hidden");
    for (const name of edge) expect(classes).toContain(name);
  });

  it("names the edge whole: an outline utility has no style after `outline-hidden`", () => {
    const classes = choiceControl.split(" ");
    const utilities = classes.filter((name) => /^forced-colors:-?outline/.test(name));
    expect(utilities).toEqual([]);
  });

  it("keeps it on a card's box, beside its socket and its plug", () => {
    const html = renderToStaticMarkup(<CheckboxCard title="Angebote schreiben" />);
    const control = /<[a-z]+[^>]*data-slot="choice-control"[^>]*>/.exec(html)?.[0] ?? "";
    const classes = /class="([^"]*)"/.exec(control)?.[1]?.split(" ") ?? [];
    expect(classes).toContain("depth-socket");
    expect(classes).toContain("data-checked:depth-plug");
    for (const name of edge) expect(classes).toContain(name);
  });
});

describe("the light that follows the pointer", () => {
  const written = new Map<string, string>();
  const card = {
    getBoundingClientRect: () => ({ left: 100, top: 40 }),
    style: { setProperty: (name: string, value: string) => written.set(name, value) },
  } as unknown as HTMLElement;
  const move = { pointerType: "mouse", clientX: 130, clientY: 52, currentTarget: card };
  followPointer(move as unknown as PointerEvent<HTMLElement>);

  it("is written, registered and read by names that are the kit's own", () => {
    expect([...written]).toEqual([
      ["--lf-light-x", "30px"],
      ["--lf-light-y", "12px"],
    ]);
    const css = readFileSync(new URL("../styles/opening-card.css", import.meta.url), "utf8");
    for (const name of written.keys()) {
      expect(css).toContain(`@property ${name} {`);
      // The layer that draws it takes the place over from its card, on both kinds of card.
      expect(css).toContain(`${name}: inherit;`);
      expect(css).toContain(`var(${name}, 50%)`);
      expect(choiceCard).toContain(`before:[${name}:inherit]`);
      expect(choiceCard).toContain(`var(${name},50%)`);
    }
    // A registered name does not inherit, so one that an app may pick for itself would be a trap.
    expect(css).not.toMatch(/--light-/);
  });
});
