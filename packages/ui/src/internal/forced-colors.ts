/**
 * For a drawing in `currentColor` (an icon, a glyph, the spinner, an arrow): in forced colours it
 * takes the colour of the text around it, whatever colour class it was given.
 *
 * The browser gives an `<svg>` `forced-color-adjust: preserve-parent-color`: it takes its
 * parent's forced colour only while its own `color` inherits. With a class of its own
 * (`text-fg-muted`, `text-danger`) it kept the authored colour on the reader's canvas, near
 * black on black. Important, because a caller's class in a variant (`group-hover:text-fg`) is
 * more specific than this one. Outside forced colours it does nothing. Server-safe.
 */
export const forcedInk = "forced-colors:text-inherit!";
