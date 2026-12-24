import { Bread01Icon, Hammer01Icon } from "@hugeicons/core-free-icons";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Select, SelectContent, type SelectOption, SelectTrigger } from "./select";

/** A logo in its own colours, as a page passes it: no kit symbol. */
const logo = (name: string) => <svg data-logo={name} width={14} height={14} />;

const ENGINES: readonly SelectOption[] = [
  { value: "alle", label: "Alle", mark: [logo("google"), logo("bing")] },
  { value: "google", label: "Google", mark: logo("google") },
  { value: "bing", label: "Bing", mark: logo("bing") },
];

const trigger = (
  items: readonly SelectOption[],
  value: string,
  size?: "sm" | "md" | "lg",
): string =>
  renderToStaticMarkup(
    <Select items={items} defaultValue={value}>
      <SelectTrigger aria-label="Suchmaschine" size={size} />
    </Select>,
  );

/** The trigger's column of pictures: its markup from the opening tag on, and its min width. */
const column = (html: string) => {
  const start = html.indexOf('data-slot="select-value-pictures"');
  expect(start, "the column").toBeGreaterThan(-1);
  const part = html.slice(start);
  return { part, minWidth: /min-width:(\d+)px/.exec(part)?.[1] };
};

describe("Select pictures", () => {
  it("shows the chosen option's mark before its label in the trigger", () => {
    const html = trigger(ENGINES, "google");
    const { part } = column(html);
    expect(part).toContain('data-logo="google"');
    expect(part).not.toContain('data-logo="bing"');
    expect(html.indexOf('data-logo="google"')).toBeLessThan(html.indexOf(">Google<"));
  });

  it("keeps the column as wide as the option with the most pictures", () => {
    // Two squares of 16px and the 2px between them, also where the chosen one has one picture.
    expect(column(trigger(ENGINES, "google")).minWidth).toBe("34");
    expect(column(trigger(ENGINES, "alle")).minWidth).toBe("34");
    // A small trigger draws its pictures at 14px, as its icons.
    expect(column(trigger(ENGINES, "bing", "sm")).minWidth).toBe("30");
  });

  it("draws every picture of an array in a square of its own", () => {
    const { part } = column(trigger(ENGINES, "alle"));
    expect(part).toContain('data-logo="google"');
    expect(part).toContain('data-logo="bing"');
    expect(part.match(/width:16px;height:16px/g)).toHaveLength(2);
  });

  it("counts only the pictures an array draws", () => {
    const items: readonly SelectOption[] = [
      { value: "alle", label: "Alle", mark: [logo("google"), null, false] },
      { value: "google", label: "Google", mark: logo("google") },
    ];
    expect(column(trigger(items, "google")).minWidth).toBe("16");
  });

  it("lines an icon up in the same column, and draws the mark where both are given", () => {
    const items: readonly SelectOption[] = [
      { value: "alle", label: "Alle", mark: [logo("google"), logo("bing")] },
      { value: "werkstatt", label: "Werkstatt", icon: Hammer01Icon },
      { value: "baeckerei", label: "Bäckerei", icon: Bread01Icon, mark: logo("baeckerei") },
    ];
    const icon = column(trigger(items, "werkstatt"));
    expect(icon.minWidth).toBe("34");
    expect(icon.part).toContain("<svg");
    const both = column(trigger(items, "baeckerei"));
    expect(both.part).toContain('data-logo="baeckerei"');
  });

  it("leaves the pictures to assistive tech: the label names the option", () => {
    expect(trigger(ENGINES, "google")).toMatch(
      /data-slot="select-value-pictures" aria-hidden="true"/,
    );
  });

  it("keeps no column where no option carries a picture", () => {
    const plain: readonly SelectOption[] = [
      { value: "google", label: "Google" },
      { value: "bing", label: "Bing" },
    ];
    expect(trigger(plain, "google")).not.toContain("select-value-pictures");
  });
});

describe("Select pictures that are tiles", () => {
  const tiles = (items: readonly SelectOption[], value: string, size?: "sm" | "md" | "lg") =>
    column(
      renderToStaticMarkup(
        <Select items={items} defaultValue={value} marks="tile">
          <SelectTrigger aria-label="Dienst" size={size} />
        </Select>,
      ),
    );

  it("gives every mark a square of a tile's size, 4px apart", () => {
    const both = tiles(ENGINES, "alle");
    expect(both.minWidth).toBe("48");
    expect(both.part.match(/width:22px;height:22px/g)).toHaveLength(2);
    expect(both.part).toContain("gap:4px");
    // One tile keeps no column for two in the trigger, whatever its size; and a small trigger
    // the same squares.
    expect(tiles(ENGINES, "google").minWidth).toBe("22");
    expect(tiles(ENGINES, "bing", "sm").minWidth).toBe("22");
  });

  it("gives the row's padding up, so a 22px tile leaves the row its height", () => {
    expect(tiles(ENGINES, "google").part).toMatch(
      /^data-slot="[^"]+" aria-hidden="true" class="-my-1 /,
    );
    expect(column(trigger(ENGINES, "google")).part).not.toContain("-my-1");
  });

  it("keeps an icon at its own size in the middle of a tile's square", () => {
    const items: readonly SelectOption[] = [
      { value: "werkbank", label: "Werkbank", mark: logo("werkbank") },
      { value: "werkstatt", label: "Werkstatt", icon: Hammer01Icon },
    ];
    const icon = tiles(items, "werkstatt");
    expect(icon.minWidth).toBe("22");
    expect(icon.part.match(/width:22px;height:22px/g)).toHaveLength(1);
    expect(icon.part).toMatch(/<svg[^>]* width="16" height="16"/);
  });
});

describe("Select search", () => {
  it("draws the trigger on the server as without a search, but for what it opens", () => {
    const draw = (search: boolean) =>
      renderToStaticMarkup(
        <Select search={search} items={ENGINES} defaultValue="google">
          <SelectTrigger aria-label="Suchmaschine" />
          <SelectContent />
        </Select>,
      ).replaceAll(/_R_\w+_/g, "id");
    expect(draw(true)).toContain('aria-haspopup="dialog"');
    expect(draw(true).replace('aria-haspopup="dialog"', 'aria-haspopup="listbox"')).toBe(
      draw(false),
    );
  });
});
