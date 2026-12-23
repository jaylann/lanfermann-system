/**
 * Every stylesheet of the library over Tailwind, as the input of a build script that asks
 * Tailwind about the kit's classes: what `styles.css`, `slides.css` and the player define.
 * Relative to the package's root. `source(none)`: the script says itself what is read for
 * classes, not the `@source` lines the stylesheets hold for apps.
 */
export const libraryStyles = [
  '@import "tailwindcss" source(none);',
  '@import "./src/styles.css";',
  '@import "./src/styles/slides.css";',
  '@import "./src/slides/player/chrome.css";',
].join("\n");
