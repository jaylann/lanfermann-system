import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MaskProvider } from "@/components/masked/mask-context";
import { LocaleProvider } from "@/locale/locale";

import { Heatmap } from "./heatmap";

describe("a heatmap's days", () => {
  it("count a value that is no number as a missing one", () => {
    const html = renderToString(
      <Heatmap
        label="Angebote pro Tag"
        unit={{ one: "Angebot", other: "Angebote" }}
        data={[
          { date: "2026-11-16", value: 3 },
          { date: "2026-11-17", value: Number.NaN },
          { date: "2026-11-18", value: 1 },
        ]}
      />,
    );
    expect(html).not.toContain("NaN");
    // React marks where one piece of text ends and the next begins.
    const text = html.replaceAll("<!-- -->", "");
    expect(text).toContain("17. Nov. 2026: 0 Angebote<");
    expect(text).toContain("18. Nov. 2026: 1 Angebot<");
  });

  it("is an empty grid without days, and no tab stop", () => {
    // It drew one day, 1 January 1970, with a tab stop and a line in the list.
    const html = renderToString(<Heatmap label="Angebote pro Tag" data={[]} />);
    expect(html).not.toContain("data-index");
    expect(html).not.toContain("tabindex");
    expect(html).not.toContain("1970");
    expect(html).not.toContain("<li>");
  });

  it("shows the days from `start` to `end` where the data has none", () => {
    const html = renderToString(
      <Heatmap label="Angebote pro Tag" data={[]} start="2026-11-16" end="2026-11-18" />,
    );
    expect(html.match(/data-index/g)).toHaveLength(3);
  });
});

describe("a masked heatmap", () => {
  const heatmap = ({ by = 1, masked }: { by?: number; masked?: boolean } = {}) => (
    <Heatmap
      label="Angebote pro Tag"
      unit={{ one: "Angebot", other: "Angebote" }}
      data={[
        { date: "2026-11-16", value: 347 * by },
        { date: "2026-11-17", value: 0 },
        { date: "2026-11-18", value: 589 * by },
      ]}
      masked={masked}
    />
  );
  const text = (html: string) => html.replaceAll("<!-- -->", "");
  const leaked = /347|589|: 0|Angebote</;

  it("has no amount anywhere on the page, under a provider", () => {
    const html = text(renderToString(<MaskProvider masked>{heatmap()}</MaskProvider>));
    expect(html).not.toMatch(leaked);
    // The check above means something: without a mask they are there.
    expect(text(renderToString(heatmap()))).toMatch(leaked);
    expect(html).toContain("16. Nov. 2026: Ausgeblendet<");
    expect(html).toContain("17. Nov. 2026: Ausgeblendet<");
  });

  it("is the same page for amounts a thousand times as large, in the same colours", () => {
    const page = (by: number) => renderToString(heatmap({ by, masked: true }));
    expect(page(1000)).toBe(page(1));
    const steps = (html: string) => html.match(/data-step="\d"/g);
    expect(steps(page(1))).toEqual(steps(renderToString(heatmap())));
  });

  it("says so in English", () => {
    const html = text(
      renderToString(
        <LocaleProvider locale="en">
          <MaskProvider masked>{heatmap()}</MaskProvider>
        </LocaleProvider>,
      ),
    );
    expect(html).not.toMatch(leaked);
    expect(html.split(": Hidden<")).toHaveLength(4);
  });

  it("shows its amounts under a provider that masks where its own `masked` says so", () => {
    const open = renderToString(<MaskProvider masked>{heatmap({ masked: false })}</MaskProvider>);
    expect(open).toBe(renderToString(heatmap()));
  });
});
