import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

import { borrowedParts, entryParts } from "@/internal/entry-hint";

/**
 * The smaller stylesheets against what they are made of and what is said about them. Whether one
 * holds all that its parts load and need is checked in every build, on `dist`
 * (scripts/classes/check-dist.ts).
 */

const src = resolve(import.meta.dirname, "..");
const repo = resolve(src, "../../..");
const read = (file: string) => readFileSync(resolve(src, file), "utf8");

const names = readdirSync(import.meta.dirname)
  .filter((file) => file.endsWith(".css"))
  .map((file) => file.slice(0, -".css".length))
  .sort();
const families = names.filter((name) => name !== "base");

const partialsOf = (css: string) =>
  [...css.matchAll(/^@import "\.\.?\/styles\/([^"]+)";$/gm)].map(([, partial]) => partial!);

/** The folders of `src/components` that a file registers as a whole. */
const foldersOf = (name: string) =>
  [
    ...read(`entries/${name}.css`).matchAll(
      /^@source "\.\.\/\.\.\/dist\/components\/([\w-]+)";$/gm,
    ),
  ].map(([, folder]) => folder!);

const components = readdirSync(resolve(src, "components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

describe("the stylesheets of src/entries", () => {
  it("import every partial of styles.css once between them, in its order", () => {
    const whole = partialsOf(read("styles.css"));
    const each = names.map((name) => partialsOf(read(`entries/${name}.css`)));
    expect(each.flat().sort()).toEqual([...whole].sort());
    for (const partials of each)
      expect(partials).toEqual(whole.filter((partial) => partials.includes(partial)));
  });

  it("register folders that exist, and every folder there is", () => {
    const registered = names.flatMap(foldersOf);
    expect(registered.filter((folder) => !components.includes(folder))).toEqual([]);
    expect(components.filter((folder) => !registered.includes(folder))).toEqual([]);
  });

  it("can be imported from the package", () => {
    const { exports, files } = JSON.parse(read("../package.json")) as {
      exports: Record<string, unknown>;
      files: string[];
    };
    for (const name of names) expect(exports[`./${name}.css`]).toBe(`./src/entries/${name}.css`);
    expect(files).toContain("src/entries/*.css");
  });

  it("say that they are there, for the hint", () => {
    for (const name of names)
      expect(read(`entries/${name}.css`)).toContain(`--lf-entry-${name}: 1;`);
  });
});

/** What an index exports from the folder of a component: its names, but no types. */
function exportsOf(index: string): Map<string, string> {
  const folders = new Map<string, string>();
  const file = resolve(src, index);
  for (const statement of ts.createSourceFile(file, read(index), ts.ScriptTarget.Latest)
    .statements) {
    if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue;
    const { exportClause, moduleSpecifier } = statement;
    if (!exportClause || !moduleSpecifier || !ts.isStringLiteral(moduleSpecifier)) continue;
    const path = resolve(dirname(file), moduleSpecifier.text.replace(/^@\//, `${src}/`));
    const folder = /\/components\/([\w-]+)/.exec(path)?.[1];
    if (!folder || !ts.isNamedExports(exportClause)) continue;
    for (const element of exportClause.elements)
      if (!element.isTypeOnly) folders.set(element.name.text, folder);
  }
  return folders;
}

const exported = new Map([...exportsOf("index.ts"), ...exportsOf("components/world-map/index.ts")]);

/** The names in the README's list, by the stylesheet they stand under. */
function listed(): Map<string, string[]> {
  const readme = readFileSync(resolve(repo, "README.md"), "utf8");
  return new Map(
    families.map((name) => {
      const item = new RegExp(`^- \\*\\*\`${name}\\.css\`\\*\\*(.*\\n(?:  .*\\n)*)`, "m");
      return [name, [...(item.exec(readme)?.[1] ?? "").matchAll(/`([^`]+)`/g)].map((it) => it[1]!)];
    }),
  );
}

describe("the README's list of the families", () => {
  it("names only parts that their stylesheet registers", () => {
    for (const [name, parts] of listed()) expect(parts, name).not.toEqual([]);
    for (const [name, parts] of listed()) {
      const folders = foldersOf(name);
      for (const part of parts) {
        expect(exported.has(part), `${part} is no export`).toBe(true);
        expect(folders, `${part} in ${name}.css`).toContain(exported.get(part));
      }
    }
  });

  it("names every part that is not in the base, under the name of its root", () => {
    const list = listed();
    const base = foldersOf("base");
    const all = [...list.values()].flat();
    const missing = [...exported]
      .filter(([part, folder]) => /^[A-Z][a-z]/.test(part) && !base.includes(folder))
      // `FileTile` stands for `FileTileSkeleton`, as a root does in the lists of the README.
      .filter(
        ([part, folder]) =>
          !all.some((root) => part.startsWith(root) && exported.get(root) === folder),
      )
      .map(([part]) => part);
    expect(missing).toEqual([]);
    expect(all.length, "a part in two rows").toBe(new Set(all).size);
    // As the README says of the names in its list.
    const beside = [...exported.keys()].filter(
      (part) => all.some((root) => part.startsWith(root)) && base.includes(exported.get(part)!),
    );
    expect(beside, "parts of the base that begin with a name in the list").toEqual([]);
  });
});

/** The slots written in the parts of a component's folder. */
const slotsOf = (folder: string) =>
  new Set(
    readdirSync(resolve(src, "components", folder), { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx") && !/\.(stories|test)\.tsx$/.test(file))
      .flatMap((file) => [
        ...read(`components/${folder}/${file}`).matchAll(/data-slot(?:=|": )"([\w-]+)"/g),
      ])
      .map(([, slot]) => slot!),
  );

describe("the hint in development", () => {
  it("looks for a slot of every folder a family registers, and for no other", () => {
    expect(Object.keys(entryParts).sort()).toEqual(families);
    for (const name of families) {
      const slots = [entryParts, borrowedParts].flatMap(
        (parts: Record<string, string>) => parts[name]?.split(" ") ?? [],
      );
      const written = foldersOf(name).map((folder) => ({ folder, has: slotsOf(folder) }));
      for (const { folder, has } of written)
        expect(
          slots.some((slot) => has.has(slot)),
          `${folder} in ${name}`,
        ).toBe(true);
      expect(slots.filter((slot) => !written.some(({ has }) => has.has(slot)))).toEqual([]);
    }
  });

  it("looks for every part the README names that has a slot of its name", () => {
    // Those that hold others of the list are found by them.
    const found = ["message-attachments", "reflow-tile"];
    for (const [name, parts] of listed()) {
      const slots = [...entryParts[name as keyof typeof entryParts].split(" "), ...found];
      for (const part of parts) {
        const slot = part.replaceAll(/(?<=[a-z])(?=[A-Z])/g, "-").toLowerCase();
        if (slotsOf(exported.get(part)!).has(slot)) expect(slots, part).toContain(slot);
      }
    }
  });

  it("has a part once, and a borrowed one with the family it belongs to", () => {
    const own = Object.values(entryParts).flatMap((parts) => parts.split(" "));
    expect(own.length).toBe(new Set(own).size);
    const borrowed = Object.values(borrowedParts).flatMap((parts) => parts.split(" "));
    expect(borrowed.filter((slot) => !own.includes(slot))).toEqual([]);
    // The one that borrows is asked first, see `entryHint`.
    expect(Object.keys(entryParts)[0]).toBe("database");
    expect(Object.keys(borrowedParts)).toEqual(["database"]);
  });

  it("is on no part of the base", () => {
    const slots = Object.values(entryParts).join(" ").split(" ");
    const ofBase = new Set(foldersOf("base").flatMap((folder) => [...slotsOf(folder)]));
    expect(slots.filter((slot) => ofBase.has(slot))).toEqual([]);
  });
});
