import { cloneElement, createElement, type ReactElement, type ReactNode, Suspense } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";

import { renderAs } from "./render-as";

type Props = Record<string, unknown>;
const propsOf = (element: ReactElement) => element.props as Props;

describe("renderAs", () => {
  it("renders the part's own element when nothing else is asked for", () => {
    const link = renderAs("a", undefined, { href: "/doku", className: "link" });
    expect(link.type).toBe("a");
    expect(propsOf(link)).toMatchObject({ href: "/doku", className: "link" });
  });

  it("renders the caller's element with the part's props, the element's own winning", () => {
    const Router = () => null;
    const link = renderAs("a", createElement(Router, { href: "/app/doku", prefetch: true }), {
      href: "/doku",
      "data-slot": "side-nav-link",
      children: "Doku",
    });
    expect(link.type).toBe(Router);
    expect(propsOf(link)).toMatchObject({
      href: "/app/doku",
      prefetch: true,
      "data-slot": "side-nav-link",
      children: "Doku",
    });
  });

  it("joins the class names of both", () => {
    const link = renderAs("a", createElement("a", { className: "theirs" }), { className: "ours" });
    expect(String(propsOf(link).className).split(" ").sort()).toEqual(["ours", "theirs"]);
  });

  it("calls a render function with the part's props", () => {
    const link = renderAs("a", (props) => createElement("span", props), { id: "here" });
    expect(link.type).toBe("span");
    expect(propsOf(link)).toMatchObject({ id: "here" });
  });

  it("fills both refs when the part and the element each have one", () => {
    const ours = { current: null as unknown };
    const theirs = { current: null as unknown };
    const link = renderAs("a", createElement("a", { ref: theirs }), { ref: ours });
    const node = {};
    (propsOf(link).ref as (node: unknown) => void)(node);
    expect(ours.current).toBe(node);
    expect(theirs.current).toBe(node);
  });

  it("sets the props that win over the element's own, in every form", () => {
    const Router = () => null;
    const element = renderAs(
      "a",
      createElement(Router, { href: "", prefetch: false }),
      { className: "link", children: "Weiter" },
      { href: "/berichte?cursor=c2" },
    );
    expect(propsOf(element)).toMatchObject({
      href: "/berichte?cursor=c2",
      prefetch: false,
      className: "link",
    });

    const called = renderAs(
      "a",
      (props) => createElement("span", props),
      { href: "/vorher" },
      { href: "/berichte" },
    );
    expect(propsOf(called)).toMatchObject({ href: "/berichte" });

    const own = renderAs("a", undefined, { href: "/vorher" }, { href: "/berichte" });
    expect(propsOf(own)).toMatchObject({ href: "/berichte" });
  });

  describe("with an element that arrives as a lazy node", () => {
    /**
     * What React's server renderer sends to the browser for an element a Server Component made,
     * once a client prop is large: `_init(_payload)` gives the element, or throws while it is on
     * its way. React's types call it an element.
     */
    const lazyNode = (init: () => unknown) =>
      ({
        $$typeof: Symbol.for("react.lazy"),
        _payload: undefined,
        _init: init,
      }) as unknown as ReactElement;
    const Router = (props: Props) => createElement("a", { ...props, "data-router": "" });
    const markup = async (node: ReactNode) => {
      const { prelude } = await prerender(createElement(Suspense, { fallback: "Lädt" }, node));
      return new Response(prelude).text();
    };

    it("renders it with the part's props, the element's own winning", () => {
      const lazy = lazyNode(() => createElement(Router, { href: "/app/kanaele" }));
      const html = renderToStaticMarkup(
        renderAs("a", lazy, { href: "/kanaele", className: "row", children: "Kanäle" }),
      );
      expect(html).toContain('href="/app/kanaele"');
      expect(html).toContain('class="row"');
      expect(html).toContain('data-router=""');
      expect(html).toContain(">Kanäle</a>");
    });

    it("sets the props that win over the element's own once it has arrived", () => {
      const lazy = lazyNode(() => createElement(Router, { href: "" }));
      const link = renderAs(
        "a",
        lazy,
        { className: "row", children: "Nächste Seite" },
        { href: "/kanaele?cursor=c2" },
      );
      // What clones it on the way does not take the address back either.
      const html = renderToStaticMarkup(
        cloneElement(link as ReactElement<Props>, { "aria-describedby": "tipp", href: "/x" }),
      );
      expect(html).toContain('href="/kanaele?cursor=c2"');
      expect(html).toContain('data-router=""');
      expect(html).toContain('aria-describedby="tipp"');
      expect(html).toContain(">Nächste Seite</a>");
    });

    it("waits for it while it is on its way, as React waits for a lazy child", async () => {
      let tries = 0;
      let arrived = false;
      let arrival: Promise<void> | undefined;
      const lazy = lazyNode(() => {
        tries += 1;
        if (arrived) return createElement(Router, { href: "/app/kanaele" });
        // It arrives only after the first try has found it missing.
        arrival ??= new Promise<void>((resolve) =>
          setTimeout(() => {
            arrived = true;
            resolve();
          }, 1),
        );
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- a pending lazy node throws its chunk, which React waits on
        throw arrival;
      });
      const html = await markup(renderAs("a", lazy, { className: "row", children: "Kanäle" }));
      expect(tries).toBeGreaterThan(1);
      expect(html).toContain('href="/app/kanaele"');
      expect(html).toContain(">Kanäle</a>");
      expect(html).not.toContain("Lädt");
    });

    it("takes the props of what clones it, as a Base UI trigger does", () => {
      const lazy = lazyNode(() => createElement(Router, { href: "/app/kanaele" }));
      const link = renderAs("a", lazy, { className: "row", children: "Kanäle" });
      const html = renderToStaticMarkup(
        cloneElement(link as ReactElement<Props>, { "aria-describedby": "tipp" }),
      );
      expect(html).toContain('aria-describedby="tipp"');
      expect(html).toContain('class="row"');
      expect(html).toContain('href="/app/kanaele"');
    });

    it("says so when it resolves to something that is not an element", () => {
      const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
      const lazy = lazyNode(() => "Kanäle");
      expect(() => renderToStaticMarkup(renderAs("a", lazy, {}))).toThrow(/React element/);
      quiet.mockRestore();
    });
  });
});
