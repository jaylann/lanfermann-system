import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..");

/**
 * The library's own files. The slides (`src/slides`, `slides.css`) keep their own timing, a
 * presentation's and not a control's; the review boards draw options, not the kit; the generated
 * spring table is where the curves are.
 */
const files = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter(
    (file) =>
      /\.(tsx?|css)$/.test(file) &&
      !/\.(stories|test)\.tsx?$/.test(file) &&
      !/^(slides|review)\//.test(file) &&
      !/(slides|motion\.generated)\.css$/.test(file),
  )
  .map((file) => ({ file, text: readFileSync(join(src, file), "utf8") }));

/** A length of time that is not zero: `150ms`, `.6s`. Zero is no motion at all. */
const TIME = String.raw`(?:0*[1-9]\d*(?:\.\d+)?|0*\.\d*[1-9]\d*)m?s`;
const CURVE = String.raw`(?:ease(?:-in|-out|-in-out)?|linear|cubic-bezier\([^)]*\))`;

/**
 * A fixed timing in a class string: a Tailwind curve or a duration other than 0
 * (`duration-150 ease-out`), or one inside an arbitrary `[transition:…]`.
 */
const CLASS = new RegExp(
  String.raw`(?<![\w-])[^\s"'\`]*?(?:\bease-(?:in|out|in-out|linear)\b|\bduration-[1-9]\d*\b|\[(?:transition|animation):[^\]\s]*?${TIME}_${CURVE})[^\s"'\`]*`,
  "g",
);
/** A fixed timing in a stylesheet, unless it runs for ever (the spinner, the shimmer). */
const STYLESHEET = new RegExp(String.raw`(?<![\w.-])${TIME}\s+${CURVE}(?![^;]*infinite)`, "g");

/** What keeps a fixed timing, and why. */
const allowed = [
  // Thrown away: no spring, it simply continues, for as long as the throw says.
  /^components\/drawer\/drawer\.tsx: data-swipe-dismiss:data-ending-style:ease-out$/,
  // The glow of a changed code line lets its light go over 900ms, longer than any spring.
  /^styles\/code\.css: 900ms ease-out$/,
  // The tick of a copy is drawn on a curve of its own after the symbol has gone (copy.css).
  /^styles\/copy\.css: (60ms linear|220ms cubic-bezier\(0\.3, 0, 0\.2, 1\))$/,
  // A chart draws itself in once as the page loads, nobody's doing, longer than any spring
  // (DESIGN.md: the sixth keyframe animation).
  /^styles\/(?:chart(?:-cells)?|outliers)\.css: \d+ms cubic-bezier\(0\.25, 0\.6, 0\.3, 1\)$/,
];

function fixedTimings(file: string, text: string): string[] {
  const pattern = file.endsWith(".css") ? STYLESHEET : CLASS;
  return [...text.matchAll(pattern)].map(([whole]) => `${file}: ${whole}`);
}

describe("plain transitions", () => {
  it("are none: what a person sets off runs on a spring of the table (DESIGN.md, Decisions)", () => {
    const found = files
      .flatMap(({ file, text }) => fixedTimings(file, text))
      .filter((entry) => !allowed.some((reason) => reason.test(entry)));
    expect(found, "use a spring-* utility, or var(--ease-spring-*) in a stylesheet").toEqual([]);
  });

  it("are found where they are written", () => {
    expect(fixedTimings("a.tsx", '"transition-colors duration-150 ease-out"')).toEqual([
      "a.tsx: duration-150",
      "a.tsx: ease-out",
    ]);
    expect(fixedTimings("a.tsx", '"[transition:color_150ms_ease-out_var(--d)]"')).toHaveLength(1);
    expect(fixedTimings("a.tsx", '"before:transition-opacity before:duration-200"')).toEqual([
      "a.tsx: before:duration-200",
    ]);
    expect(fixedTimings("a.css", "transition: height 150ms ease-out;")).toEqual([
      "a.css: 150ms ease-out",
    ]);
    expect(fixedTimings("a.css", "animation: tick .15s cubic-bezier(0, 0, 0.2, 1);")).toEqual([
      "a.css: .15s cubic-bezier(0, 0, 0.2, 1)",
    ]);
  });

  it("leave springs, zero durations and endless loops alone", () => {
    expect(
      fixedTimings("a.tsx", '"transition-colors spring-snap data-swiping:duration-0"'),
    ).toEqual([]);
    expect(
      fixedTimings("a.tsx", '"[transition:color_var(--d)_var(--e),font-weight_0s_linear]"'),
    ).toEqual([]);
    expect(fixedTimings("a.css", "transition: visibility 0s linear 1s;")).toEqual([]);
    expect(fixedTimings("a.css", "--animate-spinner: spinner 0.75s linear infinite;")).toEqual([]);
  });
});
