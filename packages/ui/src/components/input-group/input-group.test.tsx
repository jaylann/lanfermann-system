import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/button/button";
import { ButtonGroup } from "@/components/button-group/button-group";
import { Input } from "@/components/input/input";

import { InputGroup, InputGroupButton } from "./input-group";

/** The opening tag of the button with this name. */
const button = (html: string, name: string) =>
  new RegExp(`<button[^>]*aria-label="${name}"[^>]*>`).exec(html)?.[0] ?? "";

describe("an input group inside a button group", () => {
  const html = renderToStaticMarkup(
    <ButtonGroup aria-label="Zeitraum">
      <Button iconOnly aria-label="Zurück">
        ‹
      </Button>
      <InputGroup>
        <Input aria-label="Suche" />
        <InputGroupButton aria-label="Leeren">×</InputGroupButton>
      </InputGroup>
      <Button iconOnly aria-label="Weiter">
        ›
      </Button>
    </ButtonGroup>,
  );

  it("keeps its own button a quiet key of the field, not a key of the group", () => {
    const key = button(html, "Leeren");
    expect(key).toContain('data-slot="input-group-button"');
    expect(key).not.toContain("data-group-key");
    expect(key).toContain("hover:bg-hover");
    expect(key).not.toContain("inset-shadow-pressed");
  });

  it("leaves the group's own keys in the group", () => {
    expect(button(html, "Zurück")).toContain("data-group-key");
    expect(button(html, "Weiter")).toContain("data-group-key");
  });
});
