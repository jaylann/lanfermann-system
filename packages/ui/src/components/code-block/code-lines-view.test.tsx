import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CodeLinesView } from "./code-lines-view";

const LINES = [
  [{ content: "<script", color: "var(--lf-code-tag)" }],
  [{ content: "  defer", color: "var(--lf-code-attr)" }],
  [
    { content: "  src", color: "var(--lf-code-attr)" },
    { content: '="https://analytics.lanfermann.dev/script.js"', color: "var(--lf-code-string)" },
  ],
  [{ content: "></script>", color: "var(--lf-code-tag)" }],
];

/** The text a reader selects and copies: the markup without its tags. */
const textOf = (html: string) => html.replaceAll(/<[^>]*>/g, "");

/** What each line's unbreakable start holds. */
const leadsOf = (html: string) =>
  [...html.matchAll(/data-slot="code-block-line-lead">(.*?)<\/span><\/span>/g)].map((match) =>
    textOf(match[1] ?? ""),
  );

describe("the lines of a block", () => {
  it("hold an indent and the first character after it together where they break", () => {
    const html = renderToStaticMarkup(<CodeLinesView lines={LINES} wrap />);
    expect(leadsOf(html)).toEqual(["  d", "  s"]);
  });

  it("hold them together as well where only a wrap key may break them", () => {
    const html = renderToStaticMarkup(<CodeLinesView lines={LINES} wrappable />);
    expect(html).not.toContain("data-wrap");
    expect(leadsOf(html)).toEqual(["  d", "  s"]);
  });

  it("keep their markup where they can never break", () => {
    const html = renderToStaticMarkup(<CodeLinesView lines={LINES} />);
    expect(html).not.toContain("code-block-line-lead");
    expect(html).toContain('<span style="color:var(--lf-code-attr)">  src</span>');
  });

  it("read the same either way, with nothing added", () => {
    const wrapped = renderToStaticMarkup(<CodeLinesView lines={LINES} wrap />);
    const unwrapped = renderToStaticMarkup(<CodeLinesView lines={LINES} />);
    expect(textOf(wrapped)).toBe(textOf(unwrapped));
  });

  it("say how far their indent reaches, for the rest of a line that breaks", () => {
    const html = renderToStaticMarkup(<CodeLinesView lines={LINES} />);
    expect(html.match(/--code-indent:2ch/g)).toHaveLength(2);
  });

  it("hang at most 16 columns in, and hold no deeper indent together", () => {
    const deep = [[{ content: `${" ".repeat(24)}"zeitzone": "Europe/Berlin",` }]];
    const html = renderToStaticMarkup(<CodeLinesView lines={deep} wrap />);
    expect(html).toContain("--code-indent:16ch");
    expect(html).not.toContain("code-block-line-lead");
    const edge = [[{ content: `${" ".repeat(16)}zeitzone` }]];
    const held = renderToStaticMarkup(<CodeLinesView lines={edge} wrap />);
    expect(leadsOf(held)).toEqual([`${" ".repeat(16)}z`]);
  });
});
