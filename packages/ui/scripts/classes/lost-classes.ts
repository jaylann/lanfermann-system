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

/** The attribute that `element.dataset.name` stands for. */
const dataAttribute = (node: ts.Node): string | undefined =>
  ts.isPropertyAccessExpression(node) &&
  ts.isPropertyAccessExpression(node.expression) &&
  node.expression.name.text === "dataset"
    ? `data-${node.name.text.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`
    : undefined;

const isSum = (node: ts.Node): node is ts.BinaryExpression =>
  ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken;

/** What is added up with `+`, from left to right. */
const termsOf = (node: ts.Expression): ts.Expression[] =>
  isSum(node) ? [...termsOf(node.left), ...termsOf(node.right)] : [node];

/**
 * The strings of a script, as the running script has them. `composed` are those put together, in a
 * template or with `+`, each as the pieces that stand around its values. An attribute the script
 * writes as `dataset.wordText` is there under its name, `data-word-text`.
 */
export type Strings = { whole: string[]; composed: string[][] };

/** Each file is parsed once, however many stylesheets it is looked at for. */
const parsed = new WeakMap<BuiltFile, Strings>();

export function stringsOf(file: BuiltFile): Strings {
  const known = parsed.get(file) ?? parse(file);
  parsed.set(file, known);
  return known;
}

function parse(file: BuiltFile): Strings {
  const whole: string[] = [];
  const composed: string[][] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node)) whole.push(node.text);
    else if (ts.isTemplateExpression(node))
      composed.push([node.head.text, ...node.templateSpans.map((span) => span.literal.text)]);
    else if (isSum(node)) {
      const terms = termsOf(node);
      const pieces = [""];
      for (const term of terms)
        if (ts.isStringLiteralLike(term)) pieces[pieces.length - 1] += term.text;
        else pieces.push("");
      if (pieces.length > 1 && pieces.some(Boolean)) composed.push(pieces);
      for (const term of terms) visit(term);
      return;
    }
    const attribute = dataAttribute(node);
    if (attribute) whole.push(attribute);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file.name, file.text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS));
  return { whole, composed };
}

/** Every word of every string in a script. */
function wordsOf(file: BuiltFile): Set<string> {
  const { whole, composed } = stringsOf(file);
  const words = new Set<string>();
  // The pieces of a template count one by one: a class cut by a `${…}` is found in none.
  for (const text of [...whole, ...composed.flat()])
    for (const word of text.split(BETWEEN_CLASSES)) if (word) words.add(word);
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
 * The same for the built library, whose files are named from `dist`. An app reads only the modules
 * its stylesheets register, so a class has to be found in each of those choices: `sheets` are the
 * names of the modules of each. `styles.css` reads everything but `slides/`: a class that only a
 * slide writes plainly is lost there, as one that only a chart does is under `base.css` alone.
 */
export function lostInLibrary(
  files: BuiltFile[],
  knows: Knows,
  sheets: Set<string>[] = [],
): LostClass[] {
  const lost = new Map<string, LostClass>();
  const choices = [
    files.filter(({ name }) => !/^slides[\\/]/.test(name)),
    files,
    ...sheets.map((sheet) => files.filter(({ name }) => sheet.has(name))),
  ];
  for (const read of choices)
    for (const each of lostClasses(read, knows))
      if (!lost.has(each.className)) lost.set(each.className, each);
  return [...lost.values()];
}
