import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const src = join(import.meta.dirname, "..");

/** Every source file of the library: no stories, no tests. */
const sources = readdirSync(src, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file) && !/\.(stories|test)\.tsx?$/.test(file))
  .map((file) => ({ file, text: readFileSync(join(src, file), "utf8") }));

/**
 * A class that moves a part as it first shows: a transform, as a utility (`scale-90`) or an
 * arbitrary property (`[transform:translateY(8px)]`), under `starting:` or `data-starting-style:`.
 * Class strings only: a stylesheet's `@starting-style` (`board.css`, `drawer.css`) is guarded by
 * hand in its own reduced-motion block.
 */
const ENTRANCE =
  /(?<![\w:-])((?:[\w\-[\]()/=.,*&>@]+:)*?(?:[\w-]*starting(?:-style)?(?:\/[\w-]+)?:)(?:[\w\-[\]()/=.,*&>@]+:)*)(-?(?:scale|translate|rotate)(?:-[xyz])?-[^\s"'`]+|\[(?:transform|translate|scale|rotate):[^\s"'`]+)/g;

const withoutReduce = (variants: string) => variants.replace(/(?:^|(?<=:))motion-reduce:/g, "");
const propertyOf = (utility: string) =>
  /^-?\[?(scale|translate|rotate|transform)/.exec(utility)![1];

/**
 * Whether reduced motion keeps the entrance still: it is written `motion-safe:`, or it takes its
 * amount from the `--motion-*` variables (which reduced motion sets to 1 and 0), or the same file
 * undoes it with `motion-reduce:` and the same variants (anywhere in the chain: Tailwind puts a
 * media variant outside the selector either way), which comes later in the stylesheet.
 */
function guarded(text: string, variants: string, utility: string) {
  if (variants.includes("motion-safe:") || variants.includes("motion-reduce:")) return true;
  if (utility.includes("--motion-")) return true;
  return [...text.matchAll(ENTRANCE)].some(
    ([, other, undo]) =>
      other!.includes("motion-reduce:") &&
      withoutReduce(other!) === variants &&
      propertyOf(undo!) === propertyOf(utility),
  );
}

function unguarded(text: string) {
  return [...text.matchAll(ENTRANCE)]
    .filter(([, variants, utility]) => !guarded(text, variants!, utility!))
    .map(([whole]) => whole);
}

describe("entrances under reduced motion", () => {
  it("never scale or travel: only the fade is left", () => {
    const found = sources.flatMap(({ file, text }) =>
      unguarded(text).map((utility) => `${file}: ${utility}`),
    );
    expect(
      found,
      "write the amount with --motion-enter-scale / --motion-enter-offset, put motion-safe: " +
        "before it, or undo it with motion-reduce: and the same variants (motion.md)",
    ).toEqual([]);
  });

  it("catches what it is for", () => {
    expect(unguarded('"data-starting-style:translate-y-2 data-starting-style:opacity-0"')).toEqual([
      "data-starting-style:translate-y-2",
    ]);
    expect(unguarded('"starting:scale-90 starting:opacity-0"')).toEqual(["starting:scale-90"]);
    expect(unguarded('"in-data-live:starting:scale-90"')).toEqual([
      "in-data-live:starting:scale-90",
    ]);
    expect(unguarded('"starting:[transform:translateY(8px)]"')).toEqual([
      "starting:[transform:translateY(8px)]",
    ]);
    expect(
      unguarded(
        [
          '"data-starting-style:translate-y-[calc(var(--motion-enter-offset)*2)]"',
          '"data-starting-style:scale-(--motion-enter-scale)"',
          '"starting:scale-90 motion-reduce:starting:scale-100"',
          '"in-data-live:starting:scale-75 in-data-live:motion-reduce:starting:scale-100"',
          '"starting:[transform:scale(0.9)] motion-reduce:starting:[transform:none]"',
          '"in-data-live:motion-safe:starting:scale-75"',
          '"motion-safe:group-data-starting-style/menu:-translate-y-2"',
        ].join(" "),
      ),
    ).toEqual([]);
  });
});
