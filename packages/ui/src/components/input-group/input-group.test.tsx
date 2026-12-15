import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/button/button";
import { ButtonGroup } from "@/components/button-group/button-group";
import { DateRangeField } from "@/components/date-range-field/date-range-field";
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

describe("an input group a group's context reaches without joining it", () => {
  // A dialog or menu opened from a key carries the group's context through its portal: a field
  // in it is drawn as a field, not as one joined between keys.
  const html = renderToStaticMarkup(
    <ButtonGroup aria-label="Werkzeuge">
      <InputGroup>
        <Input aria-label="Suche" />
      </InputGroup>
    </ButtonGroup>,
  );

  it("keeps its corners and takes no joined look", () => {
    const shell = /<div[^>]*data-slot="input-group"[^>]*>/.exec(html)?.[0] ?? "";
    expect(shell).not.toContain("data-group-field");
    expect(shell).toContain("rounded-md");
    expect(shell).not.toContain("rounded-none");
  });

  it("is joined where a DateRangeField with steps says so", () => {
    const joined = renderToStaticMarkup(
      <DateRangeField aria-label="Zeitraum" steps today="2026-11-14" />,
    );
    expect(joined).toMatch(
      /<div[^>]*data-group-field=""[^>]*data-slot="date-range-field"|<div[^>]*data-slot="date-range-field"[^>]*data-group-field=""/,
    );
  });
});
