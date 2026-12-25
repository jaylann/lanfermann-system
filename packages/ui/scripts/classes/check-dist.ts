/**
 * Fails when an app would miss styles of the built library:
 *
 * - a class its Tailwind cannot find, since the build wrote its string differently from what the
 *   element carries (see lost-classes.ts);
 * - a module or a rule that one of the smaller stylesheets leaves out although its parts need it,
 *   or a new part that none of them registers (see style-entries.ts).
 *
 *   node scripts/classes/check-dist.ts     (part of `bun run build`, after tsdown)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { entryStyles, libraryStyles } from "../library-styles.ts";
import { classesKnownTo, lostInLibrary } from "./lost-classes.ts";
import {
  importsOf,
  missingRules,
  modulesOf,
  type StyleEntry,
  unassigned,
  unregistered,
} from "./style-entries.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const dist = join(root, "dist");

// The catalog is the text of the examples, for an author to read: no element carries it. The
// library's own index only passes on what the modules export.
const files = readdirSync(dist, { recursive: true, encoding: "utf8" })
  .map((name) => name.replaceAll("\\", "/"))
  .filter((name) => name.endsWith(".js") && !name.endsWith("catalog.generated.js"))
  .filter((name) => name !== "index.js")
  .sort()
  .map((name) => ({ name, text: readFileSync(join(dist, name), "utf8") }));

/** Says what is wrong, in lines of `dist`, and fails the build. */
function fail(what: string, lines: string[]) {
  if (lines.length === 0) return;
  const shown = lines.slice(0, 40);
  if (shown.length < lines.length) shown.push(`… and ${lines.length - shown.length} more`);
  console.error(`${what}\n${shown.map((line) => `  ${line}`).join("\n")}`);
  process.exitCode = 1;
}

const entries: (StyleEntry & { whole: string })[] = [];
for (const entry of entryStyles)
  entries.push({ ...entry, modules: await modulesOf(entry.css, root, dist) });

fail(
  "Classes an app's Tailwind does not find, because the build writes them with an escape. Write " +
    "the class without a double quote, a backslash or an invisible character:",
  lostInLibrary(
    files,
    await classesKnownTo(libraryStyles, root),
    entries.map(({ modules }) => modules),
  ).map(({ name, className }) => `dist/${name}: ${className}`),
);

fail(
  "Modules that no stylesheet of src/entries registers. Give the part a place: a `@source` line " +
    "in base.css, or in the family it belongs to:",
  unassigned(
    files.map(({ name }) => name),
    entries,
  ).map((module) => `dist/${module}`),
);

const imports = importsOf(files);
fail(
  "Modules that a stylesheet of src/entries does not register although its parts load them, so " +
    "an app without the others misses their classes. Add a `@source` line there, or in base.css:",
  entries
    .flatMap((entry) => unregistered(entry, imports))
    .map(({ entry, module, importedBy }) => `${entry}: dist/${module}, loaded by ${importedBy}`),
);

for (const entry of entries)
  fail(
    `Rules of src/styles that ${entry.name} leaves out although its parts may need them. Import ` +
      "their partial there, or in base.css where a second entry needs it:",
    (await missingRules(entry, entry.whole, files, root)).map(
      ({ selector, declaration }) => `${selector} { ${declaration.slice(0, 80)} }`,
    ),
  );

if (process.exitCode !== 1)
  console.log(
    `dist: every class of ${files.length} files is found as it is written, and ` +
      `${entries.map(({ name }) => name).join(", ")} hold what their parts need.`,
  );
