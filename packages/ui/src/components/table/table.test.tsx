import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TableBody, TableCell, TableRow } from "./table";

/** The class names of every row in the markup, in order. */
function rowClasses(html: string): string[][] {
  return [...html.matchAll(/<tr\b[^>]*\bclass="([^"]*)"/g)].map((match) =>
    (match[1] ?? "").split(" "),
  );
}

function rows(live: boolean): string[][] {
  return rowClasses(
    renderToStaticMarkup(
      <table>
        <TableBody live={live}>
          <TableRow key="hero" selected>
            <TableCell>hero.webp</TableCell>
          </TableRow>
          <TableRow key="thumbnail" selected>
            <TableCell>thumbnail.webp</TableCell>
          </TableRow>
          <TableRow key="badge">
            <TableCell>badge_neu.webp</TableCell>
          </TableRow>
        </TableBody>
      </table>,
    ),
  );
}

const run = "data-selected:has-[+[data-selected]]";

describe("TableBody", () => {
  it("leaves the lines between rows to the table when it is plain", () => {
    for (const row of rows(false)) {
      expect(row).toContain("border-hairline");
      expect(row).toContain(`${run}:border-b-tint`);
    }
  });

  // A table draws its lines where the rows are laid out, so a row that glides by a transform
  // would leave its line behind, and its text would slide through the lines (#170).
  it("has every row of a live body draw its own line, and the table none", () => {
    const live = rows(true);
    expect(live).toHaveLength(3);
    for (const row of live) {
      expect(row).toContain("border-transparent");
      expect(row).toContain(`${run}:border-b-transparent`);
      expect(row).not.toContain("border-hairline");
      expect(row).not.toContain(`${run}:border-b-tint`);
      expect(row).toContain("*:shadow-hairline");
    }
  });
});
