import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Fieldset, FieldsetLegend } from "./fieldset";

describe("an optional fieldset's legend", () => {
  const html = renderToStaticMarkup(
    <Fieldset aria-describedby="hilfe">
      <FieldsetLegend optional>Weitere Domains</FieldsetLegend>
      <p id="hilfe">Jede leitet auf die erste weiter.</p>
    </Fieldset>,
  );
  const legend = /<div[^>]*data-slot="fieldset-legend"[\s\S]*?<\/div>/.exec(html)?.[0] ?? "";

  it("carries the quiet mark inside the legend, hidden from assistive tech", () => {
    expect(legend).toContain("Weitere Domains");
    expect(legend).toMatch(
      /data-slot="optional-mark"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-slot="optional-mark"/,
    );
  });

  it("says „Optional.“ outside the legend, so the group's name stays the legend's text", () => {
    expect(legend).not.toContain("Optional.");
    expect(html).toMatch(/data-slot="fieldset-optional-note"[^>]*>Optional\.<\/span>/);
  });

  // That the note comes first in the group's `aria-describedby` needs a browser (the legend
  // registers it in a layout effect): `Components/Fieldset/Optional names` checks it.
  it("keeps the caller's description on the group", () => {
    expect(html).toMatch(/<fieldset[^>]*aria-describedby="hilfe"/);
  });

  it("leaves a required group's legend as it was", () => {
    const plain = renderToStaticMarkup(
      <Fieldset>
        <FieldsetLegend>Adresse</FieldsetLegend>
      </Fieldset>,
    );
    expect(plain).not.toContain("optional");
    expect(plain).not.toContain("aria-describedby");
  });
});
