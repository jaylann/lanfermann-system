import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "../..");

/** The source file an import names, or `undefined` for a package. */
function resolve(from: string, name: string): string | undefined {
  const base = name.startsWith("@/")
    ? join(src, name.slice(2))
    : name.startsWith(".")
      ? join(dirname(from), name)
      : undefined;
  if (base === undefined) return undefined;
  const found = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find(
    (file) => /\.\w+$/.test(file) && existsSync(file),
  );
  if (!found) throw new Error(`${relative(src, from)} imports ${name}, which is no file`);
  return found;
}

/** Every source file an entry pulls in: by an import, an export or an `import()`, types too. */
function reached(entry: string): Set<string> {
  const files = new Set<string>();
  const open = [join(src, entry)];
  for (let file = open.pop(); file !== undefined; file = open.pop()) {
    if (files.has(file)) continue;
    files.add(file);
    const source = readFileSync(file, "utf8");
    for (const [, name = ""] of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)"([^"\n]+)"/g)) {
      const next = resolve(file, name);
      if (next !== undefined && /\.tsx?$/.test(next)) open.push(next);
    }
  }
  return new Set([...files].map((file) => relative(src, file)));
}

const OUTLINES = "components/world-map/outlines.generated.ts";

describe("the outlines of the world", () => {
  it("come with the map's own entry", () => {
    expect(reached("components/world-map/index.ts")).toContain(OUTLINES);
  });

  it("never come with the library or with a deck, by any import", () => {
    for (const entry of [
      "index.ts",
      "slides/index.ts",
      "slides/catalog/index.ts",
      "slides/player/index.ts",
    ]) {
      const files = reached(entry);
      expect(files.size, entry).toBeGreaterThan(1);
      expect(files, entry).not.toContain(OUTLINES);
    }
    // The walk follows the library's parts, so the line above says something.
    expect(reached("index.ts")).toContain("components/heatmap/heat-scale.ts");
  });

  it("are not needed for the map's skeleton, which comes with the library", () => {
    const skeleton = "components/world-map/world-map-skeleton.tsx";
    expect(reached("index.ts")).toContain(skeleton);
    // From the map's entry it would pull them into the script that only shows the skeleton.
    expect(reached("components/world-map/index.ts")).not.toContain(skeleton);
  });
});
