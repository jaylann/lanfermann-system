/**
 * Holds the smaller stylesheets (`src/entries/`) to what they promise.
 *
 * An app that imports `base.css` and the families it uses gets the classes of those modules and
 * the hand-written rules of those partials, and no others. What is left out by mistake fails
 * without an error: the part is drawn, only not as it should be. So the build compares each entry
 * with the parts it is for: every module they load has to be registered, and every rule the whole
 * stylesheet (`styles.css`) has for them has to be there.
 */
import { posix, relative } from "node:path";

import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import ts from "typescript";

import { carriedBy, mayMeet } from "./carried.ts";
import { type Atom, atomsOf, keyOf } from "./css-atoms.ts";
import type { BuiltFile } from "./lost-classes.ts";

/** A stylesheet an app can import, with those it stands on. */
export type StyleEntry = {
  /** As it is called: `charts.css`. */
  name: string;
  /** Tailwind's input for an app with this entry and what it stands on, and no other. */
  css: string;
  /** The modules an app with that input has the classes of, named from `dist`. */
  modules: Set<string>;
};

/** The modules of `dist` that the `@source` lines of a stylesheet reach, by Tailwind's own scan. */
export async function modulesOf(css: string, base: string, dist: string): Promise<Set<string>> {
  const { sources } = await compile(css, { base, onDependency: () => {} });
  const scanner = new Scanner({ sources });
  scanner.scan();
  return new Set(
    scanner.files
      .filter((file) => file.endsWith(".js"))
      .map((file) => relative(dist, file).replaceAll("\\", "/")),
  );
}

/** What each file imports of the others, by the paths written in it. */
export function importsOf(files: BuiltFile[]): Map<string, string[]> {
  return new Map(
    files.map(({ name, text }) => [
      name,
      ts
        .preProcessFile(text)
        .importedFiles.map(({ fileName }) => fileName)
        .filter((path) => path.startsWith("."))
        .map((path) => posix.join(posix.dirname(name), path)),
    ]),
  );
}

/** A module that an entry's parts load and the entry does not register, and one that loads it. */
export type Unregistered = { entry: string; module: string; importedBy: string };

/** What the modules of an entry import, near or far, that is not registered with them. */
export function unregistered(entry: StyleEntry, imports: Map<string, string[]>): Unregistered[] {
  const missing: Unregistered[] = [];
  const reached = new Set(entry.modules);
  const open = [...entry.modules];
  for (let module = open.pop(); module !== undefined; module = open.pop()) {
    for (const imported of imports.get(module) ?? []) {
      if (reached.has(imported)) continue;
      reached.add(imported);
      open.push(imported);
      missing.push({ entry: entry.name, module: imported, importedBy: module });
    }
  }
  return missing;
}

/** The modules no entry registers: a new part that nobody has given a place yet. */
export function unassigned(modules: Iterable<string>, entries: StyleEntry[]): string[] {
  return [...modules].filter((module) => !entries.some((entry) => entry.modules.has(module)));
}

/** Asks each question once: a selector stands in as many atoms as its rule has declarations. */
function once(ask: (about: string) => boolean): (about: string) => boolean {
  const answers = new Map<string, boolean>();
  return (about) => {
    const answer = answers.get(about) ?? ask(about);
    answers.set(about, answer);
    return answer;
  };
}

/** `name` as a word of its own. */
const word = (name: string) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`);

/** Whether a selector asks for a part of the kit, and not only for a ground or a mode. */
const namesPart = (selector: string) =>
  /\.(?!dark\b)|\[(?!data-(?:theme|mode|density)\b)/.test(selector);

/** A rule of the whole stylesheet that an entry lacks although its parts may need it. */
export type MissingRule = { entry: string; selector: string; declaration: string };

/** Tailwind's sheet for some classes, as an app would build it, in atoms. */
async function atomsFor(css: string, base: string, classes: string[]): Promise<Atom[]> {
  const compiler = await compile(css, { base, onDependency: () => {} });
  return atomsOf(optimize(compiler.build(classes), { minify: false }).code);
}

/**
 * The rules an app loses that has `entry` in place of the whole stylesheet (`whole`, Tailwind's
 * input for it): both are built with the classes of the entry's modules, and what only the whole
 * one has is asked whether it could meet these modules.
 */
export async function missingRules(
  entry: StyleEntry,
  whole: string,
  files: BuiltFile[],
  base: string,
): Promise<MissingRule[]> {
  const scan = (some: BuiltFile[]) =>
    new Scanner({}).scanFiles(some.map(({ text }) => ({ content: text, extension: "js" })));
  const ownFiles = files.filter(({ name }) => entry.modules.has(name));
  const classes = scan(ownFiles);
  const own = carriedBy(ownFiles, classes);
  const all = carriedBy(files, scan(files));

  const present = await atomsFor(entry.css, base, classes);
  const keys = new Set(present.map(keyOf));
  const presentText = present
    .map(({ selector, declaration }) => `${selector}{${declaration}}`)
    .join("\n");
  const everything = `${own.text}\n${presentText}`;

  const meets = once((selector: string) => mayMeet(selector, own, all));
  // A property that the parts read and nothing sets. With a fallback it may be left unset.
  const isUnset = once((property: string) => {
    const isRead =
      new RegExp(`var\\(\\s*${property}\\s*\\)`).test(everything) ||
      own.stems.some((stem) => property.startsWith(stem));
    if (!isRead) return false;
    const isSet = new RegExp(`(?<![\\w-])${property}\\s*:`).test(everything);
    return !isSet && !own.strings.has(property);
  });

  const isNeeded = ({ selector, declaration }: Atom): boolean => {
    const definition = /^@(?:property|keyframes)\s+([\w-]+)/.exec(selector)?.[1];
    if (definition) return word(definition).test(everything);
    const property = /^(--[\w-]+)\s*:/.exec(declaration)?.[1];
    if (!property) return meets(selector);
    // One that is set for a ground or a mode alone is needed where it is read.
    return (namesPart(selector) && meets(selector)) || isUnset(property);
  };

  return (await atomsFor(whole, base, classes))
    .filter((atom) => !keys.has(keyOf(atom)) && isNeeded(atom))
    .map(({ selector, declaration }) => ({ entry: entry.name, selector, declaration }));
}
