/**
 * Finds the classes an app never styles: those an element carries at run time while the text of
 * the built file says something else.
 *
 * An app's Tailwind does not run the kit's JavaScript, it reads it as text (the `@source` in
 * styles.css). A class whose string is written with an escape (`\"`, `\\`, `\u200b`, `\n`) or
 * put together from pieces is therefore not the class it finds. Storybook reads the source,
 * where the same class may still stand as it is, so nothing looks wrong here (hub#871, #530).
 */
import { __unstable__loadDesignSystem as loadDesignSystem } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import ts from "typescript";

/** A file as an app's Tailwind meets it: its name, for the report, and its text. */
export type BuiltFile = { name: string; text: string };

/** A class that is carried but not found, and the first file that carries it. */
export type LostClass = { name: string; className: string };

/** Says which of the names are classes of a stylesheet. */
export type Knows = (names: string[]) => Set<string>;

/** What the classes of `css` are, as Tailwind itself decides it. `base` resolves its imports. */
export async function classesKnownTo(css: string, base: string): Promise<Knows> {
  const design = await loadDesignSystem(css, { base });
  return (names) => {
    const rules = design.candidatesToCss(names);
    return new Set(names.filter((_name, index) => typeof rules[index] === "string"));
  };
}

/**
 * What parts the classes of an attribute: ASCII white space only, as HTML has it. A no-break
 * space belongs to the class it stands in.
 */
const BETWEEN_CLASSES = /[ \t\n\f\r]+/;

/** Every word of every string in a script, as the running script has it. */
function wordsOf(file: BuiltFile): Set<string> {
  const words = new Set<string>();
  const add = (text: string) => {
    for (const word of text.split(BETWEEN_CLASSES)) if (word) words.add(word);
  };
  const visit = (node: ts.Node) => {
    // The pieces of a template count one by one: a class cut by a `${…}` is found in none.
    if (
      ts.isStringLiteralLike(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddleOrTemplateTail(node)
    )
      add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file.name, file.text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS));
  return words;
}

/** The classes that `files` carry and that Tailwind does not find in their text. */
export function lostClasses(files: BuiltFile[], knows: Knows): LostClass[] {
  const found = new Set(
    new Scanner({}).scanFiles(files.map(({ text }) => ({ content: text, extension: "js" }))),
  );
  const carried = new Map<string, string>();
  for (const file of files)
    for (const word of wordsOf(file))
      if (!found.has(word) && !carried.has(word)) carried.set(word, file.name);
  const classes = knows([...carried.keys()]);
  return [...carried]
    .filter(([className]) => classes.has(className))
    .map(([className, name]) => ({ name, className }));
}

/**
 * The same for the built library, whose files are named from `dist`. An app that shows no deck
 * registers everything but `slides/` (styles.css), so the rest has to be found without it: a
 * class that only a slide writes plainly is lost there.
 */
export function lostInLibrary(files: BuiltFile[], knows: Knows): LostClass[] {
  const lost = new Map<string, LostClass>();
  for (const read of [files.filter(({ name }) => !/^slides[\\/]/.test(name)), files])
    for (const each of lostClasses(read, knows))
      if (!lost.has(each.className)) lost.set(each.className, each);
  return [...lost.values()];
}
