import { type ComponentProps, Fragment } from "react";

import { cn } from "@/lib/cn";

/** The places the presets let a line break. */
const presets = {
  /** After each slash, but not between the two of `https://`, and before each `&` of a query. */
  url: /(?<=\/)(?!\/)|(?=&.)/,
  /** After each dot and each underscore. */
  id: /(?<=[._])/,
} as const;

export type BreakAtProps = Omit<ComponentProps<"span">, "children"> & {
  /** The text: an address, an id, a path. It is read out and copied whole. */
  text: string;
  /**
   * Where a line may break as well. `url`: after each slash, but not between the two of
   * `https://`, and before each `&` of a query, so a line starts with a parameter.
   * `id`: after each dot and each underscore (`cdn.`, `purge_`, `followup`). Or a pattern of
   * your own: a line may break before what it matches, so a lookbehind (`/(?<=:)/`) puts the
   * break after a character.
   */
  at: "url" | "id" | RegExp;
};

/**
 * `text` in the pieces between which a line may break: before each place `at` matches, never at
 * the very start or end. Put together, the pieces are `text` again, whatever the pattern
 * matches: one that is not zero-width moves a break, it never loses a character. Nor does it
 * split a character outside the Basic Multilingual Plane (an emoji), which a pattern without the
 * `u` flag can match in the middle of.
 */
export function breakPieces(text: string, at: BreakAtProps["at"]): string[] {
  if (text === "") return [];
  const pattern = typeof at === "string" ? presets[at] : at;
  // A global copy without `y`: every match is found, wherever it stands, and the caller's
  // pattern keeps its own `lastIndex`.
  const every = new RegExp(pattern.source, `${pattern.flags.replace(/[gy]/g, "")}g`);
  const pieces: string[] = [];
  let from = 0;
  for (const { index } of text.matchAll(every)) {
    if (index <= from || index >= text.length || inPair(text, index)) continue;
    pieces.push(text.slice(from, index));
    from = index;
  }
  pieces.push(text.slice(from));
  return pieces;
}

/** Whether `index` falls between the two halves (a surrogate pair) of one character. */
function inPair(text: string, index: number): boolean {
  const before = text.charCodeAt(index - 1);
  return before >= 0xd800 && before <= 0xdbff;
}

/**
 * Text without spaces, an address or an id, with places where a line may break that read well:
 * an address after its slashes and between its parameters, an id after its dots. On a phone
 * „go.lanfermann.dev/“ and „kornprobst“ then stand on two lines, not „go.lanferm“ and
 * „ann.dev/kornprobst“. It only adds places: those the browser finds itself (after a hyphen, at a
 * space) stay. Put it inside the element that sets the type (`Code`, `Text mono`); it is read out
 * and copied as the whole text.
 *
 * It does not hyphenate, since a hyphen added to an address makes another address. A piece
 * longer than a whole line breaks inside itself only in a box whose width is set from outside:
 * a fixed width, or a flex or grid item with `min-w-0`. Otherwise the box grows to the longest
 * piece, as a table cell does, and may run out sideways.
 */
export function BreakAt({ text, at, className, ...props }: BreakAtProps) {
  return (
    <span data-slot="break-at" className={cn("break-words hyphens-none", className)} {...props}>
      {breakPieces(text, at).map((piece, index) => (
        <Fragment key={index}>
          {/* Hidden, or Chromium puts a space there into the name of a link, a heading, a cell. */}
          {index > 0 && <wbr aria-hidden />}
          {piece}
        </Fragment>
      ))}
    </span>
  );
}
