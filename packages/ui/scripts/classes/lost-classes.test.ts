import { describe, expect, it } from "vitest";

import { classesKnownTo, type Knows, lostClasses, lostInLibrary } from "./lost-classes";

/** Tailwind's own classes, the kit's tokens left out: enough for how a class is written. */
const tailwind: Promise<Knows> = classesKnownTo(
  '@import "tailwindcss" source(none);',
  import.meta.dirname,
);

const lostIn = async (...texts: string[]) =>
  lostClasses(
    texts.map((text, index) => ({ name: `teil-${index}.js`, text })),
    await tailwind,
  );

describe("lostClasses", () => {
  it("finds a class whose string the build wrote with an escape", async () => {
    for (const [text, className] of [
      [String.raw`x("flex before:content-['\\200b']")`, String.raw`before:content-['\200b']`],
      [String.raw`x("before:content-['\u200b'] flex")`, "before:content-['\u200b']"],
      [String.raw`x("flex before:content-['\xA0'] p-2")`, "before:content-['\u00a0']"],
      [String.raw`x("has-[[data-slot=\"bar\"]]:p-2")`, `has-[[data-slot="bar"]]:p-2`],
      [String.raw`x("p\x2d2")`, "p-2"],
    ] as const) {
      expect(await lostIn(text), text).toEqual([{ name: "teil-0.js", className }]);
    }
  });

  it("finds one in the pieces of a template too", async () => {
    for (const text of [
      String.raw`x(${"`"}m\x2d1 ${"${a}"} flex${"`"})`,
      String.raw`x(${"`"}flex ${"${a}"} m\x2d1 ${"${b}"} flex${"`"})`,
      String.raw`x(${"`"}flex ${"${a}"} m\x2d1${"`"})`,
      String.raw`x(${"`"}m\x2d1${"`"})`,
    ]) {
      expect(await lostIn(text), text).toEqual([{ name: "teil-0.js", className: "m-1" }]);
    }
  });

  it("leaves a class that stands as it is, and an escape in what is no class", async () => {
    expect(
      await lostIn(
        `x("flex before:content-['_'] before:whitespace-pre has-[>[data-slot=bar]]:p-2")`,
        String.raw`x("Zeile eins\nZeile zwei", "Er sagte \"ja\"", "10\u202f%", /[\s\\]/)`,
      ),
    ).toEqual([]);
  });

  it("counts a class as found where another file of the library writes it out", async () => {
    expect(await lostIn(String.raw`x("p\x2d2")`, `x("p-2")`)).toEqual([]);
  });
});

describe("lostInLibrary", () => {
  const escaped = String.raw`x("p\x2d2")`;
  const plain = `x("p-2")`;
  const lost = async (component: string, slide: string) =>
    lostInLibrary(
      [
        { name: "components/karte.js", text: component },
        { name: "slides/folie.js", text: slide },
      ],
      await tailwind,
    );

  it("does not count a class as found where only a slide writes it out", async () => {
    expect(await lost(escaped, plain)).toEqual([{ name: "components/karte.js", className: "p-2" }]);
  });

  it("counts it for a slide where a component writes it out, and names each class once", async () => {
    expect(await lost(plain, escaped)).toEqual([]);
    expect(await lost("", escaped)).toEqual([{ name: "slides/folie.js", className: "p-2" }]);
    expect(await lost(escaped, escaped)).toHaveLength(1);
  });

  it("does not count it for a stylesheet that leaves the module out that writes it", async () => {
    const files = [
      { name: "components/karte.js", text: escaped },
      { name: "components/chart.js", text: plain },
    ];
    const base = new Set(["components/karte.js"]);
    expect(lostInLibrary(files, await tailwind)).toEqual([]);
    expect(lostInLibrary(files, await tailwind, [base])).toEqual([
      { name: "components/karte.js", className: "p-2" },
    ]);
  });
});
