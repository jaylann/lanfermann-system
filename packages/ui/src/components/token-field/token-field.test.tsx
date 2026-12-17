import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TokenField } from "./token-field";

const render = (value: string, multiline?: boolean) =>
  renderToStaticMarkup(
    <TokenField
      aria-label="Anweisung"
      value={value}
      onValueChange={() => {}}
      pattern={/\{\{[^{}\n]*\}\}/g}
      renderToken={(raw) => ({ label: raw.slice(2, -2) })}
      multiline={multiline}
      name="anweisung"
    />,
  );

describe("TokenField on the server", () => {
  it("draws the value as plain text in the field, tokens as their raw text", () => {
    const html = render("Sterne: {{trigger.stars}} von 5");
    expect(html).toMatch(/role="textbox"[^>]*>Sterne: \{\{trigger\.stars\}\} von 5<\/div>/);
  });

  it("carries the value in the form", () => {
    expect(render("Hallo")).toContain('name="anweisung" value="Hallo"');
  });

  it("draws the breaks of a one-line field as spaces", () => {
    expect(render("Erste\nZweite", false)).toContain(">Erste Zweite</div>");
  });
});
