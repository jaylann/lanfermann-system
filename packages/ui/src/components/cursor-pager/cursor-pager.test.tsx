import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { CursorPager } from "./cursor-pager";

const english = (children: ReactNode) =>
  renderToStaticMarkup(<LocaleProvider locale="en">{children}</LocaleProvider>);

/** A router's link as a test stands in for one: an `<a>` that says it was used. */
function RouterLink(props: ComponentProps<"a">) {
  return <a data-router="" {...props} />;
}

/** What each link says, its arrow left out, in the order they stand. */
const words = (html: string) =>
  [...html.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/g)].map((m) =>
    m[1]?.replaceAll(/<svg[\s\S]*?<\/svg>/g, ""),
  );

/** The addresses of the links, in the order they stand. */
const hrefs = (html: string) => [...html.matchAll(/<a[^>]* href="([^"]*)"/g)].map((m) => m[1]);

describe("CursorPager", () => {
  it("draws nothing without an address", () => {
    expect(renderToStaticMarkup(<CursorPager />)).toBe("");
    expect(renderToStaticMarkup(<CursorPager firstHref="" nextHref="" />)).toBe("");
  });

  it("leads back to the first page and on to the next, in that order", () => {
    const html = renderToStaticMarkup(
      <CursorPager firstHref="/berichte" nextHref="/berichte?cursor=c2" />,
    );
    expect(hrefs(html)).toEqual(["/berichte", "/berichte?cursor=c2"]);
    expect(words(html)).toEqual(["Erste Seite", "Nächste Seite"]);
    expect(html.match(/rel="next"/g)).toHaveLength(1);
  });

  it("shows only the link it has an address for", () => {
    const first = renderToStaticMarkup(<CursorPager firstHref="/berichte" />);
    expect(hrefs(first)).toEqual(["/berichte"]);
    expect(first).not.toContain("Nächste Seite");

    const next = renderToStaticMarkup(<CursorPager nextHref="/berichte?cursor=c2" />);
    expect(hrefs(next)).toEqual(["/berichte?cursor=c2"]);
    expect(next).not.toContain("Erste Seite");
  });

  it("is a navigation named by a hidden word of the table, in the provider's language", () => {
    const html = renderToStaticMarkup(<CursorPager nextHref="/b" />);
    expect(html).toMatch(/<nav[^>]*aria-labelledby="([^"]+)"[^>]*><span id="\1" hidden="">Seiten/);
    const en = english(<CursorPager firstHref="/a" nextHref="/b" />);
    expect(en).toContain('hidden="">Pages</span>');
    expect(words(en)).toEqual(["First page", "Next page"]);
  });

  it("keeps the caller's name and words, and adds no name of its own", () => {
    const html = renderToStaticMarkup(
      <CursorPager
        label="Berichte blättern"
        firstHref="/a"
        nextHref="/b"
        firstLabel="Zu den neuesten"
        nextLabel="Ältere Berichte"
      />,
    );
    expect(html).toContain('aria-label="Berichte blättern"');
    expect(html).not.toContain("aria-labelledby");
    expect(words(html)).toEqual(["Zu den neuesten", "Ältere Berichte"]);
  });

  it("draws two small keys, each with an arrow the way it leads, hidden from assistive tech", () => {
    const html = renderToStaticMarkup(<CursorPager firstHref="/a" nextHref="/b" />);
    const links = [...html.matchAll(/<a[^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]);
    expect(links).toHaveLength(2);
    for (const link of links) {
      expect(link).toContain("depth-raised");
      expect(link).toContain("h-(--control-sm)");
      expect(link).toMatch(/<svg[^>]*aria-hidden="true"/);
    }
    // Back: the arrow before the words; on: after them.
    expect(links[0]).toMatch(/^<a[^>]*><svg[\s\S]*<\/svg>Erste Seite<\/a>$/);
    expect(links[1]).toMatch(/^<a[^>]*>Nächste Seite<svg[\s\S]*<\/svg><\/a>$/);
  });

  it("renders a router's link for both, each with its own address", () => {
    const element = renderToStaticMarkup(
      <CursorPager
        render={<RouterLink href="/ignored" />}
        firstHref="/a"
        nextHref="/b?cursor=c2"
      />,
    );
    expect(hrefs(element)).toEqual(["/a", "/b?cursor=c2"]);
    expect(element.match(/data-router=""/g)).toHaveLength(2);

    const fn = renderToStaticMarkup(
      <CursorPager render={(props) => <RouterLink {...props} />} nextHref="/b?cursor=c2" />,
    );
    expect(hrefs(fn)).toEqual(["/b?cursor=c2"]);
    expect(fn).toContain('data-router=""');
  });

  it("gives each link its own address when the router's link arrives as a lazy node", () => {
    // What React streams for an element a Server Component handed through a client component
    // (the `lazyNode` fixture of render-as.test.ts): `_init` gives the element.
    const lazy = {
      $$typeof: Symbol.for("react.lazy"),
      _payload: undefined,
      _init: () => <RouterLink href="" />,
    } as unknown as ReactElement;
    const html = renderToStaticMarkup(
      <CursorPager render={lazy} firstHref="/a" nextHref="/b?cursor=c2" />,
    );
    expect(hrefs(html)).toEqual(["/a", "/b?cursor=c2"]);
    expect(html.match(/data-router=""/g)).toHaveLength(2);
  });
});
