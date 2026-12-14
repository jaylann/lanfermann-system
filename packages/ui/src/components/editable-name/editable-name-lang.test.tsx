import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EditableName } from "./editable-name";

const noop = () => undefined;

/** The tag that opens with `slot`, as written. */
const tagOf = (html: string, slot: string) =>
  new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";

describe("an editable name in a language of its own", () => {
  it("puts `lang` on the field that changes it, not around it", () => {
    const html = renderToStaticMarkup(
      <EditableName value="Treppe ölen" editing onEditingChange={noop} onRename={noop} lang="de" />,
    );
    expect(tagOf(html, "editable-name-field")).toContain('lang="de"');
    expect(tagOf(html, "editable-name")).not.toContain("lang=");
  });

  it("names the field from an element outside it, in the page's language", () => {
    const html = renderToStaticMarkup(
      <EditableName value="Treppe ölen" editing onEditingChange={noop} onRename={noop} lang="de" />,
    );
    const field = tagOf(html, "editable-name-field");
    expect(field).not.toContain("aria-label=");
    const id = /aria-labelledby="([^"]+)"/.exec(field)?.[1];
    expect(html).toMatch(new RegExp(`<span id="${id}" hidden="">Name</span>`));
  });

  it("leaves a cleared field, which shows the placeholder, in the page's language", () => {
    const props = { value: "", onEditingChange: noop, onRename: noop, lang: "de", editing: true };
    for (const multiline of [false, true]) {
      const html = renderToStaticMarkup(
        <EditableName {...props} multiline={multiline} allowEmpty placeholder="Add title" />,
      );
      expect(html).not.toContain("lang=");
    }
  });

  it("puts it on the textbox of a name that wraps, and on its text at rest", () => {
    const props = { value: "Treppe ölen", onEditingChange: noop, onRename: noop, lang: "de" };
    const open = renderToStaticMarkup(<EditableName {...props} editing multiline />);
    expect(tagOf(open, "editable-name-field")).toContain('lang="de"');
    expect(tagOf(open, "editable-name")).not.toContain("lang=");
    const rest = renderToStaticMarkup(<EditableName {...props} editing={false} multiline />);
    expect(tagOf(rest, "editable-name-text")).toContain('lang="de"');
  });

  it("puts it on the name at rest, but not on the placeholder that stands in for none", () => {
    const props = { onEditingChange: noop, onRename: noop, lang: "de", editing: false };
    const named = renderToStaticMarkup(<EditableName {...props} value="Treppe ölen" />);
    expect(tagOf(named, "editable-name")).toContain('lang="de"');
    const empty = renderToStaticMarkup(
      <EditableName {...props} value="" placeholder="Titel hinzufügen" />,
    );
    expect(empty).not.toContain("lang=");
  });

  it("sets none where none is given", () => {
    const html = renderToStaticMarkup(
      <EditableName value="Treppe ölen" editing onEditingChange={noop} onRename={noop} />,
    );
    expect(html).not.toContain("lang=");
  });
});
