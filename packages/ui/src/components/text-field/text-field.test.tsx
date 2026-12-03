import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { isBlank, TextField } from "./text-field";

/** The input a form reads the text from. */
const input = (html: string) => /<input[^>]*>/.exec(html)?.[0] ?? "";
/** The classes of a tag, one by one (`w-full` is not `max-w-full`). */
const classesOf = (tag: string) => (/class="([^"]*)"/.exec(tag)?.[1] ?? "").split(" ");

describe("isBlank", () => {
  it("counts nothing and spaces only as blank", () => {
    expect(isBlank("")).toBe(true);
    expect(isBlank("   ")).toBe(true);
    expect(isBlank(" \t\n ")).toBe(true);
    expect(isBlank(undefined)).toBe(true);
    expect(isBlank(null)).toBe(true);
  });

  it("counts any letter as filled in, with spaces around it or not", () => {
    expect(isBlank("Website Bäckerei Kornprobst")).toBe(false);
    expect(isBlank("  a ")).toBe(false);
    expect(isBlank("0")).toBe(false);
  });
});

describe("a text field rendered on a server", () => {
  it("submits its text under its name, and the browser fills in nothing", () => {
    const html = renderToStaticMarkup(
      <TextField name="name" label="Name des Projekts" defaultValue="Website Kornprobst" />,
    );
    expect(input(html)).toContain('name="name"');
    expect(input(html)).toContain('value="Website Kornprobst"');
    expect(input(html)).toContain('autocomplete="off"');
    expect(input(html)).not.toContain("required");
    expect(html).toContain("Name des Projekts");
  });

  it("lets the browser fill in what the caller says", () => {
    const html = renderToStaticMarkup(
      <TextField name="email" label="E-Mail" type="email" autoComplete="email" />,
    );
    expect(input(html)).toContain('autocomplete="email"');
    expect(input(html)).toContain('type="email"');
  });

  it("leaves a required field to the browser's check without words of its own", () => {
    const html = renderToStaticMarkup(<TextField name="name" label="Name" required />);
    expect(input(html)).toMatch(/\srequired=""/);
    expect(input(html)).not.toContain("aria-required");
  });

  it("checks a required field itself with words of its own, and still says it is required", () => {
    const html = renderToStaticMarkup(
      <TextField
        name="name"
        label="Name"
        required
        requiredMessage="Bitte geben Sie einen Namen ein."
      />,
    );
    // The browser's check would answer an empty field first, in its own sentence.
    expect(input(html)).not.toMatch(/\srequired=""/);
    expect(input(html)).toContain('aria-required="true"');
    // Silent until the form is sent.
    expect(html).not.toContain("Bitte geben Sie einen Namen ein.");
  });

  it("hands the keyboard, the length and the spell check to the input", () => {
    const html = renderToStaticMarkup(
      <TextField name="domain" label="Domain" inputMode="url" maxLength={60} spellCheck={false} />,
    );
    expect(input(html)).toContain('inputmode="url"');
    expect(input(html)).toContain('maxlength="60"');
    expect(input(html)).toContain('spellcheck="false"');
  });

  it("hands `disabled` to the label and the input", () => {
    const html = renderToStaticMarkup(<TextField name="name" label="Name" disabled />);
    expect(input(html)).toContain("disabled");
    expect(html).toMatch(
      /data-slot="field-label"[^>]*data-disabled|data-disabled[^>]*data-slot="field-label"/,
    );
  });

  it("puts the help under the field and leaves it out when there is none", () => {
    const withHelp = renderToStaticMarkup(
      <TextField name="slug" label="Kürzel" description="Steht in der Adresse des Projekts." />,
    );
    expect(withHelp).toContain('data-slot="field-description"');
    expect(withHelp).toContain("Steht in der Adresse des Projekts.");
    expect(renderToStaticMarkup(<TextField name="slug" label="Kürzel" />)).not.toContain(
      'data-slot="field-description"',
    );
  });

  it("stacks label and input unless it is laid out inline", () => {
    const stacked = renderToStaticMarkup(<TextField name="slug" label="Kürzel" />);
    expect(stacked).not.toContain('data-slot="text-field-row"');
    expect(classesOf(input(stacked))).toContain("w-full");

    const inline = renderToStaticMarkup(
      <TextField name="slug" label="Kürzel" layout="inline" description="Vier Zeichen." />,
    );
    const row = /<div data-slot="text-field-row"[\s\S]*?<\/div>/.exec(inline)?.[0] ?? "";
    expect(row).toContain('data-slot="field-label"');
    expect(row).toContain('data-slot="input"');
    // The help stands under the row, not in it.
    expect(row).not.toContain("Vier Zeichen.");
    expect(classesOf(input(inline))).toContain("w-40");
    expect(classesOf(input(inline))).not.toContain("w-full");
  });

  it("gives an inline input the width the caller asks for", () => {
    const html = renderToStaticMarkup(
      <TextField name="slug" label="Kürzel" layout="inline" inputClassName="w-24" />,
    );
    expect(classesOf(input(html))).toContain("w-24");
    expect(classesOf(input(html))).not.toContain("w-40");
  });
});
