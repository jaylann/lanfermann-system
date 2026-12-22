import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { columnSteps } from "../src/components/database-view/column-steps.ts";
import { renderDatabaseColumnsCss } from "./render-database-columns-css.ts";

it("database-columns.generated.css has the steps (run `bun run gen:database-columns`)", () => {
  const onDisk = readFileSync(
    new URL("../src/styles/database-columns.generated.css", import.meta.url),
    "utf8",
  );
  expect(onDisk).toBe(renderDatabaseColumnsCss(columnSteps));
});
