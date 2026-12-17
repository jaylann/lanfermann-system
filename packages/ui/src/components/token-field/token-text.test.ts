import { describe, expect, it } from "vitest";

import {
  ANCHOR,
  chipRanges,
  filterOptions,
  fitSegments,
  fold,
  isPlainContent,
  joinSegments,
  missingAnchors,
  offsetOf,
  oneLine,
  opensList,
  plainBreaks,
  pointAt,
  rankOption,
  readValue,
  splitTokens,
  tokenRanges,
  type TreeNode,
  triggerQuery,
} from "./token-text";

const PATTERN = /\{\{[^{}\n]*\}\}/g;
const any = () => true;

/** A text node, as the field's content holds it. */
function text(value: string): TreeNode {
  return { nodeType: 3, nodeName: "#text", nodeValue: value, childNodes: [] };
}

/** An element with attributes and children. */
function el(name: string, attributes: Record<string, string>, ...children: TreeNode[]): TreeNode {
  return {
    nodeType: 1,
    nodeName: name.toUpperCase(),
    nodeValue: null,
    childNodes: children,
    getAttribute: (key) => attributes[key] ?? null,
  };
}

const br = () => el("br", {});
const token = (raw: string) => el("span", { "data-token": raw, contenteditable: "false" });
const root = (...children: TreeNode[]) => el("div", { role: "textbox" }, ...children);

describe("splitTokens", () => {
  it("splits text and tokens in order", () => {
    expect(splitTokens("Sterne: {{trigger.stars}} von 5", PATTERN, any)).toEqual([
      { kind: "text", text: "Sterne: " },
      { kind: "token", raw: "{{trigger.stars}}" },
      { kind: "text", text: " von 5" },
    ]);
  });

  it("keeps neighbouring tokens apart and leaves no empty text", () => {
    expect(splitTokens("{{a}}{{b}}", PATTERN, any)).toEqual([
      { kind: "token", raw: "{{a}}" },
      { kind: "token", raw: "{{b}}" },
    ]);
  });

  it("leaves a match the caller refuses as text, joined with the text around it", () => {
    const only = (raw: string) => raw === "{{b}}";
    expect(splitTokens("x {{a}} {{b}}", PATTERN, only)).toEqual([
      { kind: "text", text: "x {{a}} " },
      { kind: "token", raw: "{{b}}" },
    ]);
  });

  it("works with a pattern that is not global, and leaves the caller's pattern as it was", () => {
    const pattern = /\{\{[^{}]*\}\}/y;
    pattern.lastIndex = 3;
    expect(splitTokens("{{a}} {{b}}", pattern, any)).toHaveLength(3);
    expect(pattern.lastIndex).toBe(3);
  });

  it("never takes an empty match, and does not loop on one", () => {
    expect(splitTokens("ab", /x*/g, any)).toEqual([{ kind: "text", text: "ab" }]);
  });

  it("gives nothing for an empty value", () => {
    expect(splitTokens("", PATTERN, any)).toEqual([]);
  });

  it("says where each token stands", () => {
    expect(tokenRanges(splitTokens("a {{b}} {{c}}", PATTERN, any))).toEqual([
      [2, 7],
      [8, 13],
    ]);
  });
});

describe("readValue", () => {
  it("reads text, tokens and breaks", () => {
    expect(readValue(root(text("Hallo "), token("{{a}}"), br(), text("Zeile 2")))).toBe(
      "Hallo {{a}}\nZeile 2",
    );
  });

  it("reads nothing for an empty field, with or without the browser's break", () => {
    expect(readValue(root())).toBe("");
    expect(readValue(root(br()))).toBe("");
    expect(readValue(root(text("")))).toBe("");
  });

  it("does not count the last break, which draws no line", () => {
    expect(readValue(root(text("a"), br()))).toBe("a");
    expect(readValue(root(text("a"), br(), br()))).toBe("a\n");
    expect(readValue(root(br(), br()))).toBe("\n");
  });

  it("reads line feeds inside a text as breaks, the last one too as a break that shows none", () => {
    expect(readValue(root(text("a\nb")))).toBe("a\nb");
    expect(readValue(root(text("a\n")))).toBe("a");
    expect(readValue(root(text("a\n\n")))).toBe("a\n");
  });

  it("reads a token after the last line's break", () => {
    expect(readValue(root(text("a"), br(), token("{{b}}"), br()))).toBe("a\n{{b}}");
  });

  it("reads through spans a browser wrapped text in", () => {
    expect(readValue(root(el("span", { style: "x" }, text("a"), token("{{b}}")), text("c")))).toBe(
      "a{{b}}c",
    );
  });

  it("reads each block as a line, an empty block as an empty line", () => {
    expect(readValue(root(el("div", {}, text("a")), el("div", {}, text("b"))))).toBe("a\nb");
    expect(readValue(root(text("a"), el("div", {}, text("b"))))).toBe("a\nb");
    expect(readValue(root(el("div", {}, text("a")), text("b")))).toBe("a\nb");
    expect(
      readValue(root(el("div", {}, text("a")), el("div", {}, br()), el("div", {}, text("b")))),
    ).toBe("a\n\nb");
  });

  it("does not read what is inside a token", () => {
    expect(readValue(root(el("span", { "data-token": "{{a}}" }, text("Bewertung"))))).toBe("{{a}}");
  });
});

describe("offsetOf and pointAt", () => {
  const a = text("Hallo ");
  const t = token("{{x}}");
  const b = text(" Welt");
  const tail = br();
  const field = root(a, t, b, tail);

  it("finds the offset of a point in a text and beside a token", () => {
    expect(offsetOf(field, { container: a, offset: 3 })).toBe(3);
    expect(offsetOf(field, { container: field, offset: 1 })).toBe(6);
    expect(offsetOf(field, { container: field, offset: 2 })).toBe(11);
    expect(offsetOf(field, { container: b, offset: 5 })).toBe(16);
  });

  it("counts a point inside a token as before it", () => {
    const inner = text("\u200b");
    const chip = el("span", { "data-token": "{{x}}" }, inner);
    const content = root(text("a"), chip);
    expect(offsetOf(content, { container: inner, offset: 1 })).toBe(1);
  });

  it("counts a point after the unseen last break as the end", () => {
    expect(offsetOf(field, { container: field, offset: 4 })).toBe(16);
    const lines = root(text("a"), br(), br());
    expect(offsetOf(lines, { container: lines, offset: 3 })).toBe(2);
    expect(offsetOf(lines, { container: lines, offset: 2 })).toBe(2);
  });

  it("puts a point in a text where it can, beside a token otherwise", () => {
    expect(pointAt(field, 3)).toEqual({ container: a, offset: 3 });
    expect(pointAt(field, 6)).toEqual({ container: a, offset: 6 });
    expect(pointAt(field, 8)).toEqual({ container: field, offset: 2 });
    expect(pointAt(field, 16)).toEqual({ container: b, offset: 5 });
  });

  it("puts the caret before a token at the start, and after one at the end of the content", () => {
    const first = token("{{a}}");
    const last = root(first, br());
    expect(pointAt(last, 0)).toEqual({ container: last, offset: 0 });
    expect(pointAt(last, 5)).toEqual({ container: last, offset: 1 });
  });

  it("puts the end of a value that ends in a break on the empty last line", () => {
    const lines = root(text("a"), br(), br());
    expect(pointAt(lines, 2)).toEqual({ container: lines, offset: 2 });
    const empty = root(br());
    expect(pointAt(empty, 0)).toEqual({ container: empty, offset: 0 });
  });

  it("takes every offset there and back", () => {
    const content = root(text("ab"), token("{{x}}"), br(), token("{{y}}"), text("c"), br());
    const value = readValue(content);
    for (let offset = 0; offset <= value.length; offset++) {
      const inToken = tokenRanges(splitTokens(value, PATTERN, any)).find(
        ([from, to]) => offset > from && offset < to,
      );
      const expected = inToken ? inToken[1] : offset;
      expect(offsetOf(content, pointAt(content, offset)), String(offset)).toBe(expected);
    }
  });
});

describe("anchors", () => {
  it("are read as nothing, also inside typed text", () => {
    expect(readValue(root(text(ANCHOR), token("{{a}}"), text(`${ANCHOR}x`), br()))).toBe("{{a}}x");
  });

  it("hold their line open: a line of anchors only is a line", () => {
    expect(readValue(root(text("a"), br(), text(ANCHOR)))).toBe("a\n");
  });

  it("give the caret its place before a token that starts a line, after the anchor", () => {
    const anchor = text(ANCHOR);
    const content = root(text("a"), br(), anchor, token("{{b}}"), br());
    expect(pointAt(content, 2)).toEqual({ container: anchor, offset: 1 });
    expect(offsetOf(content, { container: anchor, offset: 0 })).toBe(2);
    expect(offsetOf(content, { container: anchor, offset: 1 })).toBe(2);
  });

  it("give the caret its place after a token that ends a line", () => {
    const anchor = text(ANCHOR);
    const content = root(text("a "), token("{{b}}"), anchor, br());
    expect(pointAt(content, 7)).toEqual({ container: anchor, offset: 1 });
  });

  it("are missing beside tokens with no text there", () => {
    const first = token("{{a}}");
    const middle = token("{{b}}");
    const last = token("{{c}}");
    const content = root(first, text(" x "), middle, last, br());
    expect(missingAnchors(content)).toEqual([
      { token: first, side: "before" },
      { token: middle, side: "after" },
      { token: last, side: "after" },
    ]);
  });

  it("are not missing where they stand, or where text is", () => {
    const content = root(
      text(ANCHOR),
      token("{{a}}"),
      text(" x "),
      token("{{b}}"),
      text(ANCHOR),
      br(),
      text("y"),
      token("{{c}}"),
      text("z"),
    );
    expect(missingAnchors(content)).toEqual([]);
  });

  it("are missing after a line break inside a text", () => {
    const after = token("{{a}}");
    expect(missingAnchors(root(text("x\n"), after, text("y")))).toEqual([
      { token: after, side: "before" },
    ]);
  });
});

describe("chipRanges", () => {
  it("says where the token elements stand, not the text that only looks like one", () => {
    expect(chipRanges(root(text("{{a}} "), token("{{b}}"), br(), token("{{c}}")))).toEqual([
      [6, 11],
      [12, 17],
    ]);
  });
});

describe("isPlainContent", () => {
  it("takes text, breaks and tokens", () => {
    expect(isPlainContent(root(text("a"), br(), token("{{a}}")))).toBe(true);
  });

  it("refuses blocks and other elements", () => {
    expect(isPlainContent(root(el("div", {}, text("a"))))).toBe(false);
    expect(isPlainContent(root(el("b", {}, text("a"))))).toBe(false);
  });
});

describe("the trigger", () => {
  it("opens at the start of the value or after white space", () => {
    expect(opensList("/", 1, "/")).toBe(true);
    expect(opensList("Hallo /", 7, "/")).toBe(true);
    expect(opensList("a\n/", 3, "/")).toBe(true);
  });

  it("does not open inside a word: a date, a path", () => {
    expect(opensList("1/", 2, "/")).toBe(false);
    expect(opensList("a/b", 2, "/")).toBe(false);
  });

  it("takes a trigger of more than one character", () => {
    expect(opensList("x @@", 4, "@@")).toBe(true);
    expect(opensList("x @", 3, "@@")).toBe(false);
  });

  it("reads the query up to the caret", () => {
    expect(triggerQuery("Hallo /ste", 6, 10, "/", [])).toBe("ste");
    expect(triggerQuery("Hallo /ste", 6, 7, "/", [])).toBe("");
    expect(triggerQuery("Hallo /ste", 6, 8, "/", [])).toBe("s");
  });

  it("closes once the caret leaves, a space is typed or the trigger is gone", () => {
    expect(triggerQuery("Hallo /ste", 6, 6, "/", [])).toBeNull();
    expect(triggerQuery("Hallo /ste x", 6, 12, "/", [])).toBeNull();
    expect(triggerQuery("Hallo ste", 6, 9, "/", [])).toBeNull();
  });

  it("closes when a token stands in the query", () => {
    expect(triggerQuery("/a{{b}}", 0, 7, "/", [[2, 7]])).toBeNull();
  });
});

describe("filtering the options", () => {
  const options = [
    { value: "{{trigger.stars}}", label: "Sterne", group: "Neue Bewertung" },
    { value: "{{trigger.title}}", label: "Titel", group: "Neue Bewertung" },
    { value: "{{trigger.author}}", label: "Verfasser", group: "Neue Bewertung" },
    { value: "{{reply.text}}", label: "Antworttext", group: "Antwort", keywords: ["Nachricht"] },
    { value: "{{reply.stars}}", label: "Sterne der Antwort", group: "Antwort" },
    { value: "{{now}}", label: "Jetzt" },
  ];

  it("ignores case and accents", () => {
    expect(fold("Gärtnerei")).toBe("gartnerei");
    expect(fold("Straße")).toBe("strasse");
    expect(rankOption({ value: "x", label: "Café" }, "cafe")).toBe(0);
  });

  it("ranks a label's start over a word's start over the middle, then group and keywords", () => {
    const option = (label: string) => ({ value: "v", label });
    expect(rankOption(option("Sterne"), "ste")).toBe(0);
    expect(rankOption(option("Alle Sterne"), "ste")).toBe(1);
    expect(rankOption(option("Gesterne"), "ste")).toBe(2);
    expect(rankOption({ value: "v", label: "x", group: "Sterne" }, "ste")).toBe(3);
    expect(rankOption({ value: "v", label: "x", keywords: ["Nachricht"] }, "richt")).toBe(4);
    expect(rankOption({ value: "{{a.ste}}", label: "x" }, "a.ste")).toBe(5);
    expect(rankOption(option("Titel"), "ste")).toBeNull();
  });

  it("keeps every option in the caller's order for an empty query", () => {
    const groups = filterOptions(options, "");
    expect(groups.map((group) => group.group)).toEqual(["Neue Bewertung", "Antwort", undefined]);
    expect(groups[0]?.options.map((option) => option.label)).toEqual([
      "Sterne",
      "Titel",
      "Verfasser",
    ]);
  });

  it("puts the best match first, and its group with it", () => {
    const groups = filterOptions(options, "antw");
    expect(groups.map((group) => group.group)).toEqual(["Antwort"]);
    expect(groups[0]?.options.map((option) => option.label)).toEqual([
      "Antworttext",
      "Sterne der Antwort",
    ]);
  });

  it("finds an option by a keyword and by its group", () => {
    expect(filterOptions(options, "nachricht")[0]?.options[0]?.label).toBe("Antworttext");
    expect(filterOptions(options, "bewertung")[0]?.options).toHaveLength(3);
  });

  it("finds nothing where nothing matches", () => {
    expect(filterOptions(options, "xyz")).toEqual([]);
  });
});

describe("text that goes in", () => {
  it("makes a value of one line of pasted lines", () => {
    expect(oneLine("a\r\nb  \n  c")).toBe("a b c");
    expect(oneLine("a\n\n\nb")).toBe("a b");
  });

  it("writes every line break as \\n", () => {
    expect(plainBreaks("a\r\nb\rc\u2028d")).toBe("a\nb\nc\nd");
  });

  const fit = (text: string, room: number) =>
    joinSegments(fitSegments(splitTokens(text, PATTERN, any), room));

  it("cuts text to the room that is left", () => {
    expect(fit("abc", 5)).toBe("abc");
    expect(fit("abc", 2)).toBe("ab");
    expect(fit("abc", 0)).toBe("");
    expect(fit("abc", -1)).toBe("");
  });

  it("leaves out a token that does not fit whole, and what follows it", () => {
    expect(fit("ab{{c}}d", 5)).toBe("ab");
    expect(fit("ab{{c}}d", 7)).toBe("ab{{c}}");
    expect(fit("ab{{c}}d", 8)).toBe("ab{{c}}d");
  });

  it("never cuts a character of two units in half", () => {
    expect(fit("a😀b", 2)).toBe("a");
    expect(fit("a😀b", 3)).toBe("a😀");
  });
});

describe("patterns with the u and v flags", () => {
  it("step past an empty match by a whole code point, without looping", () => {
    expect(splitTokens("😀a", /x*/u, any)).toEqual([{ kind: "text", text: "😀a" }]);
    expect(splitTokens("😀{{a}}", /\{\{[^{}]*\}\}|x*/gu, any)).toEqual([
      { kind: "text", text: "😀" },
      { kind: "token", raw: "{{a}}" },
    ]);
  });
});
