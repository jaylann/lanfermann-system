import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CheckboxCard } from "@/components/checkbox-card/checkbox-card";

import { choiceControl } from "./choice-card";

/** The socket's edge in forced colours, as `depth-socket` draws it on a plain `Checkbox`. */
const edge = [
  "forced-colors:[outline:1px_solid_ButtonBorder]",
  "forced-colors:[outline-offset:-1px]",
];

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
