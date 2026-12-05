import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ToggleGroup } from "@/components/toggle-group/toggle-group";

import { Toggle } from "./toggle";

/** The opening tags of the keys in the markup. */
const keysOf = (html: string) => html.match(/<button[^>]*>/g) ?? [];
const classesOf = (tag: string) => /class="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? [];

/** On: the system's selection colours. The selector outweighs every wash on a pressed key. */
const on = [
  "forced-colors:not-data-disabled:data-pressed:bg-[color:Highlight]",
  "forced-colors:not-data-disabled:data-pressed:text-[color:HighlightText]",
];
/**
 * On and disabled: the disabled text colour as the fill, the label in the canvas colour. Either
 * way the key takes its colours itself, past Chromium's plate behind forced text, without its
 * own gloss and shade.
 */
const onDisabled = [
  "forced-colors:data-disabled:data-pressed:bg-[color:GrayText]",
  "forced-colors:data-disabled:data-pressed:text-[color:Canvas]",
  "forced-colors:data-pressed:[forced-color-adjust:none]",
  "forced-colors:data-pressed:bg-none!",
  "forced-colors:data-pressed:[box-shadow:none]!",
  "forced-colors:data-pressed:focus-visible:[outline:2px_solid_CanvasText]!",
  "forced-colors:data-pressed:focus-visible:outline-offset-2!",
];

describe("a toggle in forced colours, which drop the pressed colour and its shade", () => {
  it("says that it is on with a fill, raised or quiet", () => {
    for (const variant of ["secondary", "quiet"] as const) {
      const html = renderToStaticMarkup(
        <Toggle variant={variant} defaultPressed>
          Anheften
        </Toggle>,
      );
      const [key = ""] = keysOf(html);
      expect(key).toContain('aria-pressed="true"');
      for (const name of [...on, ...onDisabled]) expect(classesOf(key)).toContain(name);
    }
  });

  it("says so for a key of a group", () => {
    const html = renderToStaticMarkup(
      <ToggleGroup multiple aria-label="Auszeichnung" defaultValue={["bold"]}>
        <Toggle value="bold">Fett</Toggle>
        <Toggle value="italic">Kursiv</Toggle>
      </ToggleGroup>,
    );
    const keys = keysOf(html);
    expect(keys).toHaveLength(2);
    for (const key of keys) {
      for (const name of [...on, ...onDisabled]) expect(classesOf(key)).toContain(name);
    }
  });

  it("keeps a caller's own pressed look beside it, for every other reader", () => {
    const html = renderToStaticMarkup(
      <Toggle variant="quiet" defaultPressed className="data-pressed:bg-transparent">
        Hilfreich
      </Toggle>,
    );
    const [key = ""] = keysOf(html);
    expect(classesOf(key)).toContain("data-pressed:bg-transparent");
    for (const name of on) expect(classesOf(key)).toContain(name);
  });
});
