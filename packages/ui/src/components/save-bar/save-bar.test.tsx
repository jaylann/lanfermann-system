import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { SaveBar, type SaveBarProps } from "./save-bar";

/** The opening tag of the part with this `data-slot`. */
const part = (html: string, slot: string) =>
  new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
/** The value of an attribute on a tag, or null without it. */
const attribute = (tag: string, name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? null;
/** What the polite status holds, as markup. */
const statusMarkup = (html: string) =>
  /<p[^>]*data-slot="save-bar-status"[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? null;
/** What the polite status says. */
const status = (html: string) => statusMarkup(html)?.replace(/<[^>]+>/g, "") ?? null;

const discard = () => undefined;

describe("a save bar rendered on a server", () => {
  it("is out of reach and silent while nothing has changed", () => {
    const html = renderToStaticMarkup(<SaveBar dirty={false} onDiscard={discard} />);
    const bar = part(html, "save-bar");
    expect(attribute(bar, "inert")).toBe("");
    expect(attribute(bar, "data-open")).toBeNull();
    expect(attribute(part(html, "save-bar-place"), "data-open")).toBeNull();
    // The live region is there before the bar shows, with nothing in it.
    expect(attribute(part(html, "save-bar-status"), "role")).toBe("status");
    expect(status(html)).toBe("");
  });

  it("folds to nothing: the item of the place's row has no padding, border or margin", () => {
    const variants: SaveBarProps["variant"][] = ["dock", "band"];
    for (const variant of variants) {
      const html = renderToStaticMarkup(
        <SaveBar dirty={false} variant={variant} onDiscard={discard} />,
      );
      // A 0fr row cannot fold below its item's padding, border and margins: the cut is on the
      // bar inside it.
      expect(attribute(part(html, "save-bar-frame"), "class")).toBe("min-h-0 self-end");
      expect(html.indexOf('data-slot="save-bar-frame"')).toBeLessThan(
        html.indexOf('data-slot="save-bar"'),
      );
    }
  });

  it("shows while the form differs, says so politely and is named by its message", () => {
    const html = renderToStaticMarkup(<SaveBar dirty onDiscard={discard} />);
    const bar = part(html, "save-bar");
    expect(attribute(bar, "inert")).toBeNull();
    expect(attribute(bar, "data-open")).toBe("");
    expect(status(html)).toBe("Ungespeicherte Änderungen");
    expect(attribute(bar, "role")).toBe("group");
    const message = part(html, "save-bar-message");
    expect(attribute(bar, "aria-labelledby")).toBe(attribute(message, "id"));
    expect(html).toContain(">Verwerfen<");
    expect(html).toContain(">Speichern<");
  });

  it("submits the form around it, or the one named by `form`", () => {
    const inside = part(
      renderToStaticMarkup(<SaveBar dirty onDiscard={discard} />),
      "save-bar-save",
    );
    expect(attribute(inside, "type")).toBe("submit");
    expect(attribute(inside, "form")).toBeNull();

    const outside = part(
      renderToStaticMarkup(<SaveBar dirty form="profil" onDiscard={discard} />),
      "save-bar-save",
    );
    expect(attribute(outside, "type")).toBe("submit");
    expect(attribute(outside, "form")).toBe("profil");
  });

  it("is a plain key with `onSave`, and submits nothing", () => {
    const html = renderToStaticMarkup(
      <SaveBar dirty form="profil" onDiscard={discard} onSave={() => undefined} />,
    );
    const save = part(html, "save-bar-save");
    expect(attribute(save, "type")).toBe("button");
    expect(attribute(save, "form")).toBeNull();
  });

  it("spins on Save and refuses Discard while saving, and both keep the focus", () => {
    const html = renderToStaticMarkup(<SaveBar dirty pending onDiscard={discard} />);
    const save = part(html, "save-bar-save");
    expect(attribute(save, "aria-busy")).toBe("true");
    expect(attribute(save, "data-loading")).toBe("");
    const refused = part(html, "save-bar-discard");
    expect(attribute(refused, "aria-disabled")).toBe("true");
    // Focusable while refused: no `disabled` attribute that would throw the focus to the page.
    expect(attribute(refused, "disabled")).toBeNull();
  });

  it("lets Discard be pressed while not saving", () => {
    const html = renderToStaticMarkup(<SaveBar dirty onDiscard={discard} />);
    expect(attribute(part(html, "save-bar-discard"), "aria-disabled")).not.toBe("true");
    expect(attribute(part(html, "save-bar-save"), "aria-busy")).toBeNull();
  });

  it("says its description with the message and is described by it", () => {
    const html = renderToStaticMarkup(
      <SaveBar
        dirty
        onDiscard={discard}
        description="Neue Anfragen gehen ab dann an die neue Adresse."
      />,
    );
    expect(status(html)).toBe(
      "Ungespeicherte Änderungen Neue Anfragen gehen ab dann an die neue Adresse.",
    );
    // A span each, so the description is read after a pause.
    expect(statusMarkup(html)).toMatch(/^<span>[^<]*<\/span><span>[^<]*<\/span>$/);
    const bar = part(html, "save-bar");
    expect(attribute(bar, "aria-describedby")).toBe(
      attribute(part(html, "save-bar-description"), "id"),
    );
  });

  it("has no description to point at without one", () => {
    const html = renderToStaticMarkup(<SaveBar dirty onDiscard={discard} />);
    expect(attribute(part(html, "save-bar"), "aria-describedby")).toBeNull();
    expect(part(html, "save-bar-description")).toBe("");
  });

  it("takes its words from the provider, and a label prop wins", () => {
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <SaveBar dirty onDiscard={discard} />
      </LocaleProvider>,
    );
    expect(status(english)).toBe("Unsaved changes");
    expect(english).toContain(">Discard<");
    expect(english).toContain(">Save<");

    const own = renderToStaticMarkup(
      <SaveBar
        dirty
        onDiscard={discard}
        message="Regel geändert"
        saveLabel="Regel speichern"
        discardLabel="Zurücksetzen"
      />,
    );
    expect(status(own)).toBe("Regel geändert");
    expect(own).toContain(">Regel speichern<");
    expect(own).toContain(">Zurücksetzen<");
  });

  it("is cut as a dock on Ink unless asked otherwise, and keeps the caller's class", () => {
    const dock = part(renderToStaticMarkup(<SaveBar dirty onDiscard={discard} />), "save-bar");
    expect(attribute(dock, "data-variant")).toBe("dock");
    expect(attribute(dock, "class")?.split(" ")).toContain("depth-dock");
    // On Ink unless asked for the light sheet, as an `ActionBar` speaks.
    expect(attribute(dock, "data-theme")).toBe("ink");
    const light = part(
      renderToStaticMarkup(<SaveBar dirty ground="paper" onDiscard={discard} />),
      "save-bar",
    );
    expect(attribute(light, "data-theme")).toBe("paper");

    const band = part(
      renderToStaticMarkup(
        <SaveBar dirty variant="band" className="-mx-5 px-5" onDiscard={discard} />,
      ),
      "save-bar",
    );
    expect(attribute(band, "data-variant")).toBe("band");
    // The band is the card's own foot: it keeps the card's ground, whatever `ground` says.
    expect(attribute(band, "data-theme")).toBeNull();
    const classes = attribute(band, "class")?.split(" ") ?? [];
    expect(classes).toContain("border-hairline");
    expect(classes).not.toContain("depth-dock");
    expect(classes).toEqual(expect.arrayContaining(["-mx-5", "px-5"]));
  });
});
