import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ActionBar, ActionBarButton } from "./action-bar";

/** The opening tag of the part with this `data-slot`. */
const part = (html: string, slot: string) =>
  new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
const classesOf = (tag: string) => /class="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? [];

describe("an action bar in forced colours", () => {
  it("keeps the line between the count and the actions", () => {
    const html = renderToStaticMarkup(
      <ActionBar open count={2} onClear={() => undefined}>
        <ActionBarButton>Senden</ActionBarButton>
      </ActionBar>,
    );
    // A hairline is a background, and forced colours paint every background in the canvas
    // colour: the count and the first action then stood as one group.
    const classes = classesOf(part(html, "action-bar-separator"));
    expect(classes).toContain("bg-hairline");
    expect(classes).toContain("forced-colors:bg-[CanvasText]");
  });
});
