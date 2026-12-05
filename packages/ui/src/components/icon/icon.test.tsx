import { Search01Icon } from "@hugeicons/core-free-icons";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Icon } from "./icon";

/** The classes of the icon's `<svg>`. */
const classesOf = (html: string) => /class="([^"]*)"/.exec(html)?.[1]?.split(" ") ?? [];

describe("an icon in forced colours", () => {
  it("takes the colour of the text around it", () => {
    const classes = classesOf(renderToStaticMarkup(<Icon icon={Search01Icon} />));
    // `inherit`, so the browser's `preserve-parent-color` hands it the parent's forced colour.
    expect(classes).toContain("forced-colors:text-inherit!");
  });

  it("keeps a caller's colour beside it, for every other reader", () => {
    const html = renderToStaticMarkup(
      <Icon icon={Search01Icon} className="text-fg-muted group-hover:text-fg" />,
    );
    // The icon stood in its authored colour on the reader's canvas: muted grey on black.
    const classes = classesOf(html);
    expect(classes).toContain("text-fg-muted");
    expect(classes).toContain("group-hover:text-fg");
    expect(classes).toContain("forced-colors:text-inherit!");
  });

  it("is not talked out of it by a caller's colour for forced colours", () => {
    const html = renderToStaticMarkup(
      <Icon icon={Search01Icon} className="text-danger forced-colors:text-[Highlight]" />,
    );
    // Not important, so it loses to the icon's own class in the browser; `cn` keeps both.
    expect(classesOf(html)).toContain("forced-colors:text-inherit!");
  });
});
