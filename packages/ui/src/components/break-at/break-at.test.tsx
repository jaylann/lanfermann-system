import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BreakAt, breakPieces } from "./break-at";

describe("breakPieces", () => {
  it("breaks an address after each slash, never between the two of https://", () => {
    expect(breakPieces("https://go.lanfermann.dev/kornprobst-herbst", "url")).toEqual([
      "https://",
      "go.lanfermann.dev/",
      "kornprobst-herbst",
    ]);
    expect(breakPieces("go.lanfermann.dev/angebote/2026", "url")).toEqual([
      "go.lanfermann.dev/",
      "angebote/",
      "2026",
    ]);
  });

  it("breaks a query before each &, so a parameter stays whole", () => {
    expect(
      breakPieces("https://muster.example/brot?utm_source=brief&utm_medium=post&seite=2", "url"),
    ).toEqual([
      "https://",
      "muster.example/",
      "brot?utm_source=brief",
      "&utm_medium=post",
      "&seite=2",
    ]);
    expect(breakPieces("muster.example/brot&", "url")).toEqual(["muster.example/", "brot&"]);
  });

  it("does not break after a slash that ends the text", () => {
    expect(breakPieces("go.lanfermann.dev/", "url")).toEqual(["go.lanfermann.dev/"]);
  });

  it("breaks an id after each dot and underscore", () => {
    expect(breakPieces("de.lanfermann.hub", "id")).toEqual(["de.", "lanfermann.", "hub"]);
    expect(breakPieces("cdn.purge_followup", "id")).toEqual(["cdn.", "purge_", "followup"]);
  });

  it("gives no pieces for empty text", () => {
    expect(breakPieces("", "url")).toEqual([]);
    expect(breakPieces("", /(?:)/)).toEqual([]);
  });

  it("keeps text without a place to break as one piece", () => {
    expect(breakPieces("kornprobst", "url")).toEqual(["kornprobst"]);
    expect(breakPieces("angebot-2026", "id")).toEqual(["angebot-2026"]);
  });

  it("takes a pattern of the caller's, and breaks before what it matches", () => {
    expect(breakPieces("angebot-2026-0421", /(?<=-)/)).toEqual(["angebot-", "2026-", "0421"]);
    // A pattern that is not zero-width moves the break before the match and loses nothing.
    const pieces = breakPieces("kunden/kornprobst/angebote", /\//);
    expect(pieces).toEqual(["kunden", "/kornprobst", "/angebote"]);
    expect(pieces.join("")).toBe("kunden/kornprobst/angebote");
  });

  it("never splits the two halves of an emoji", () => {
    // Without the `u` flag, `.` and the empty pattern match between the halves of a pair.
    expect(breakPieces("a📅b", /(?<=.)/)).toEqual(["a", "📅", "b"]);
    expect(breakPieces("Termin📅", /(?:)/)).toEqual(["T", "e", "r", "m", "i", "n", "📅"]);
    expect(breakPieces("📅📅", /(?:)/)).toEqual(["📅", "📅"]);
  });

  it("finds every place with a global or sticky pattern, and leaves its lastIndex alone", () => {
    const dots = /(?<=\.)/gy;
    dots.lastIndex = 4;
    expect(breakPieces("de.lanfermann.hub", dots)).toEqual(["de.", "lanfermann.", "hub"]);
    expect(dots.lastIndex).toBe(4);
  });
});

describe("BreakAt", () => {
  it("allows a line break between the pieces and keeps the text whole", () => {
    const html = renderToStaticMarkup(<BreakAt text="go.lanfermann.dev/kornprobst" at="url" />);
    expect(html).toContain('data-slot="break-at"');
    // Hidden from assistive tech: a bare `<wbr>` is a space in the name of what it stands in.
    expect(html).toContain('go.lanfermann.dev/<wbr aria-hidden="true"/>kornprobst');
    expect(html.replace(/<wbr[^>]*>/g, "")).toContain("go.lanfermann.dev/kornprobst");
  });

  it("adds no break where none matches", () => {
    expect(renderToStaticMarkup(<BreakAt text="kornprobst" at="url" />)).not.toContain("<wbr");
  });
});
