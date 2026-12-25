/**
 * The stylesheets of the library over Tailwind, as the input of a build script that asks Tailwind
 * about the kit's classes. Relative to the package's root. `source(none)`: Tailwind reads no folder
 * of its own accord.
 */
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const over = (...sheets: string[]) =>
  [
    '@import "tailwindcss" source(none);',
    ...sheets.map((sheet) => `@import "./src/${sheet}";`),
  ].join("\n");

const slides = ["styles/slides.css", "slides/player/chrome.css"];

/** Every stylesheet there is: what `styles.css`, `slides.css` and the player define. */
export const libraryStyles = over("styles.css", ...slides);

/**
 * One of the smaller ways in, as it is called (`charts.css`): Tailwind's input for an app with it
 * and what it stands on, and for one with the whole stylesheet in its place.
 */
export type EntryStyles = { name: string; css: string; whole: string };

/**
 * What an app writes that imports `base.css` and one entry more (src/entries/), or a deck's
 * stylesheets over it. An app with several is as well served, as each of them stands on the base
 * alone.
 */
export const entryStyles: EntryStyles[] = [
  { name: "base.css", css: over("entries/base.css"), whole: over("styles.css") },
  ...readdirSync(fileURLToPath(new URL("../src/entries", import.meta.url)))
    .filter((name) => name.endsWith(".css") && name !== "base.css")
    .sort()
    .map((name) => ({
      name,
      css: over("entries/base.css", `entries/${name}`),
      whole: over("styles.css"),
    })),
  { name: "slides.css", css: over("entries/base.css", ...slides), whole: libraryStyles },
];
