import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { Shortcut, ShortcutProvider } from "./shortcut";
import { ShortcutList } from "./shortcut-list";

/** What stands on the caps, and what is read out, of the first shortcut in `html`. */
function read(html: string) {
  const spoken = /<span class="sr-only">([^<]*)<\/span>/.exec(html)?.[1];
  const caps = [...html.matchAll(/<kbd[^>]*data-slot="kbd"[^>]*>([^<]*)<\/kbd>/g)].map(
    (match) => match[1],
  );
  return { spoken, caps };
}

const english = (children: ReactNode) => <LocaleProvider locale="en">{children}</LocaleProvider>;
const apple = (children: ReactNode) => (
  <ShortcutProvider platform="apple">{children}</ShortcutProvider>
);

describe("Shortcut", () => {
  it("writes the words of a German keyboard without a provider", () => {
    expect(read(renderToStaticMarkup(<Shortcut keys="mod+delete" platform="other" />))).toEqual({
      spoken: "Steuerung Entfernen",
      caps: ["Strg", "Entf"],
    });
  });

  it("follows the provider's language off an Apple keyboard", () => {
    const html = renderToStaticMarkup(english(<Shortcut keys="mod+space" platform="other" />));
    expect(read(html)).toEqual({ spoken: "Control Space", caps: ["Ctrl", "Space"] });
  });

  it("follows it on an Apple keyboard too, where only the names change", () => {
    const keys = <Shortcut keys="mod+shift+up" />;
    expect(read(renderToStaticMarkup(apple(keys)))).toEqual({
      spoken: "Befehlstaste Umschalttaste Pfeil nach oben",
      caps: ["⌘", "⇧", "↑"],
    });
    expect(read(renderToStaticMarkup(english(apple(keys))))).toEqual({
      spoken: "Command Shift Up arrow",
      caps: ["⌘", "⇧", "↑"],
    });
  });

  it("takes a locale of its own, which wins over the provider's", () => {
    const own = <Shortcut keys="ctrl+esc" platform="other" locale="en" />;
    expect(read(renderToStaticMarkup(own))).toEqual({
      spoken: "Control Escape",
      caps: ["Ctrl", "Esc"],
    });
    const german = <Shortcut keys="alt+delete" platform="other" locale="de" />;
    expect(read(renderToStaticMarkup(english(german)))).toEqual({
      spoken: "Alt Entfernen",
      caps: ["Alt", "Entf"],
    });
  });
});

describe("ShortcutList", () => {
  const groups = [
    {
      title: "Ordner",
      items: [
        { label: "Neuer Ordner", keys: "shift+n" },
        { label: "Ordner darüber", keys: "mod+up" },
      ],
    },
    { title: "Auswahl", items: [{ label: "In den Papierkorb", keys: ["delete", "backspace"] }] },
  ];

  it("names each group with a heading and lists its rows as terms and keys", () => {
    const html = renderToStaticMarkup(<ShortcutList groups={groups} platform="other" />);
    expect([...html.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((match) => match[1])).toEqual([
      "Ordner",
      "Auswahl",
    ]);
    expect([...html.matchAll(/<dt[^>]*>([^<]*)<\/dt>/g)].map((match) => match[1])).toEqual([
      "Neuer Ordner",
      "Ordner darüber",
      "In den Papierkorb",
    ]);
    expect(html.match(/data-slot="shortcut"/g)).toHaveLength(4);
  });

  it("puts „oder“ between keys that do the same, in the provider's language", () => {
    const only = [{ items: [{ label: "Löschen", keys: ["delete", "backspace"] }] }];
    const joiner = (word: string) => new RegExp(`<span data-slot="shortcut-list-or"[^>]*>${word}<`);
    expect(renderToStaticMarkup(<ShortcutList groups={only} />)).toMatch(joiner("oder"));
    expect(renderToStaticMarkup(english(<ShortcutList groups={only} />))).toMatch(joiner("or"));
    // A list of one shortcut has no word between keys, and no heading without a title.
    const single = renderToStaticMarkup(
      <ShortcutList groups={[{ items: [{ label: "Suchen", keys: "/" }] }]} />,
    );
    expect(single).not.toContain("oder");
    expect(single).not.toContain("<h3");
  });

  it("lets its own locale and word win, and hands the locale to its keys", () => {
    const only = [{ items: [{ label: "Delete", keys: ["delete", "backspace"] }] }];
    const own = renderToStaticMarkup(<ShortcutList groups={only} platform="other" locale="en" />);
    expect(own).toContain(">or</span>");
    expect(own).toContain(">Del</kbd>");
    const worded = renderToStaticMarkup(english(<ShortcutList groups={only} orLabel="/" />));
    expect(worded).toContain(">/</span>");
  });

  it("sets the titles at the level it is given", () => {
    const html = renderToStaticMarkup(<ShortcutList groups={groups} level={2} />);
    expect(html).toContain('<h2 data-slot="shortcut-list-title"');
    expect(html).not.toContain("<h3");
  });
});
