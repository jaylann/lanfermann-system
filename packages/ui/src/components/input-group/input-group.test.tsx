import { readFileSync } from "node:fs";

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

describe("a field joined between keys (#303)", () => {
  const html = renderToStaticMarkup(
    <DateRangeField aria-label="Zeitraum" steps today="2026-11-14" />,
  );
  const tag = (slot: string, of = html) =>
    new RegExp(`<div[^>]*data-slot="${slot}"[^>]*>`).exec(of)?.[0] ?? "";

  it("gives up its socket for the fitting's face", () => {
    const shell = tag("date-range-field");
    expect(shell).toContain("rounded-none");
    expect(shell).not.toContain("depth-field");
    expect(shell).not.toContain("bg-surface");
  });

  it("keeps its socket on its own", () => {
    const alone = renderToStaticMarkup(<DateRangeField aria-label="Zeitraum" today="2026-11-14" />);
    const shell = tag("date-range-field", alone);
    expect(shell).toContain("depth-field");
    expect(shell).toContain("bg-surface");
    expect(tag("date-range-field-steps", alone)).toBe("");
  });

  it("hands its focus and its invalid edge to the fitting", () => {
    const fitting = tag("date-range-field-steps");
    expect(fitting).toContain("depth-raised");
    expect(fitting).toContain("after:shadow-field-blank");
    expect(fitting).toContain(
      "has-[[data-group-field]_[data-field-control]:focus]:after:shadow-field-focus",
    );
    expect(fitting).toContain(
      "has-[[data-group-field]_[data-field-control][data-invalid]]:after:shadow-field-invalid",
    );
  });
});

describe("what stands beside a part while a popup is open (#303)", () => {
  // Base UI wraps an open popup's trigger in two hidden focus guards. A rule that counts
  // siblings would then move a margin or a seam.
  it("does not decide a field button's inset", () => {
    const html = renderToStaticMarkup(
      <InputGroup>
        <Input aria-label="Suche" />
        <InputGroupButton aria-label="Leeren">×</InputGroupButton>
      </InputGroup>,
    );
    const key = button(html, "Leeren");
    expect(key).toContain("[&amp;:nth-last-child(1_of_:not([data-base-ui-focus-guard]))]:mr-[3px]");
    expect(key).toContain("[&amp;:nth-child(1_of_:not([data-base-ui-focus-guard]))]:ml-[3px]");
    expect(key).not.toMatch(/(^|[\s"])(first|last):m[lr]-/);
  });

  it("does not decide a seam of a button group", () => {
    const css = readFileSync(new URL("../../styles/button-group.css", import.meta.url), "utf8");
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(rules).not.toMatch(/\]\s*\+\s*[[:*]/);
    expect(rules).not.toMatch(/:(first|last)-child/);
    expect(rules).toContain("[data-group-field]:is([data-group-key] ~ *)");
  });
});
