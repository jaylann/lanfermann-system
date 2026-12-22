import { writeFileSync } from "node:fs";

import { columnSteps } from "../src/components/database-view/column-steps.ts";
import { renderDatabaseColumnsCss } from "./render-database-columns-css.ts";

const target = new URL("../src/styles/database-columns.generated.css", import.meta.url);
writeFileSync(target, renderDatabaseColumnsCss(columnSteps));
console.log(`wrote ${target.pathname}`);
