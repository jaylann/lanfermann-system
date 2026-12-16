import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DateRangeField } from "./date-range-field";
import { lastDays } from "./presets";

const windows = [lastDays(7), lastDays(30), lastDays(90)];

/** The field as it stands closed: its text and its key. */
const closed = (calendar: boolean | "preview", granularity: "day" | "month" = "day") =>
  renderToStaticMarkup(
    <DateRangeField
      aria-label="Zeitfenster"
      calendar={calendar}
      granularity={granularity}
      presets={windows}
      today="2026-11-14"
      defaultValue={{ from: "2026-10-16", to: "2026-11-14" }}
    />,
  );

describe('a DateRangeField with calendar="preview"', () => {
  it("is a field of presets alone: it names the window and opens a list", () => {
    const html = closed("preview");
    expect(html).toContain('value="Letzte 30 Tage"');
    expect(html).toContain('aria-label="Liste öffnen"');
    expect(html).toContain('placeholder="z. B. Letzte 7 Tage"');
    // Closed, it is the same field as with the list alone.
    expect(html).toBe(closed(false));
  });

  it("differs from a field with a calendar to choose from", () => {
    expect(closed(true)).toContain('aria-label="Kalender öffnen"');
  });

  it("is taken as the presets alone where months are picked", () => {
    expect(closed("preview", "month")).toBe(closed(false, "month"));
  });
});
