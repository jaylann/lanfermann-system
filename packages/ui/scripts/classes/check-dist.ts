/**
 * Fails when a class in the built library cannot be found by an app's Tailwind, since the build
 * wrote its string differently from what the element carries (see lost-classes.ts).
 *
 *   node scripts/classes/check-dist.ts     (part of `bun run build`, after tsdown)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { classesKnownTo, lostClasses } from "./lost-classes.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const dist = join(root, "dist");

// The catalog is the text of the examples, for an author to read: no element carries it.
const files = readdirSync(dist, { recursive: true, encoding: "utf8" })
  .filter((name) => name.endsWith(".js") && !name.endsWith("catalog.generated.js"))
  .sort()
  .map((name) => ({ name, text: readFileSync(join(dist, name), "utf8") }));

const knows = await classesKnownTo(
  [
    '@import "tailwindcss" source(none);',
    '@import "./src/styles.css";',
    '@import "./src/styles/slides.css";',
    '@import "./src/slides/player/chrome.css";',
  ].join("\n"),
  root,
);

const lost = lostClasses(files, knows);
if (lost.length > 0) {
  const list = lost.map(({ name, className }) => `  dist/${name}: ${className}`).join("\n");
  console.error(
    `${lost.length} class(es) an app's Tailwind does not find, because the build writes them ` +
      `with an escape. Write the class without a double quote, a backslash or an invisible ` +
      `character:\n${list}`,
  );
  process.exitCode = 1;
} else {
  console.log(`dist: every class of ${files.length} files is found as it is written.`);
}
