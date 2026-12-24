import { readFileSync } from "node:fs";

import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Card, CardOpens, CardPicture, CardRow } from "./card";
import { CardLink } from "./card-link";

const tag = (html: string, slot: string) =>
  new RegExp(`<[a-z]+[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";

/** A router's link: it takes `to` and writes the address itself. */
function RouterLink({ to, ...props }: ComponentProps<"a"> & { to: string }) {
  return <a {...props} href={`/app${to}`} />;
}

describe("CardLink", () => {
  it("is a link with its words as its name", () => {
    const html = renderToStaticMarkup(<CardLink href="/kurse/chor">Chor</CardLink>);
    expect(html).toMatch(/^<a [^>]*href="\/kurse\/chor"[^>]*>Chor<\/a>$/);
    expect(html).not.toContain("aria-busy");
  });

  it("is the router's own link through `render`, with what the card reads off it", () => {
    const html = renderToStaticMarkup(
      <CardLink render={<RouterLink to="/kurse/chor" className="mine" />} loading>
        Chor
      </CardLink>,
    );
    const link = tag(html, "card-link");
    expect(link).toContain('href="/app/kurse/chor"');
    expect(link).toContain('aria-busy="true"');
    expect(link).toContain("mine");
    expect(html.match(/<a /g)).toHaveLength(1);
  });
});

describe("a page on its way", () => {
  it("is said by `loading`, or by whoever knows it with `aria-busy`", () => {
    const busy = <CardLink href="/kurse/chor" aria-busy />;
    expect(renderToStaticMarkup(busy)).toContain('aria-busy="true"');
  });
});

describe("the parts of a card that opens", () => {
  it("stay plain markup, so a page of cards sends no script but the link's", () => {
    const source = readFileSync(new URL("./card.tsx", import.meta.url), "utf8");
    expect(source).not.toMatch(/^"use client"/);
  });

  it("keep the sign out of what is read aloud", () => {
    const html = renderToStaticMarkup(
      <Card>
        <CardPicture />
        <CardOpens>Jeden Dienstag</CardOpens>
      </Card>,
    );
    expect(tag(html, "card-sign")).toContain('aria-hidden="true"');
    expect(tag(html, "card-picture")).not.toBe("");
  });

  it("draw a row's detail only where there is one, and keep the sign's place in every row", () => {
    const [bare, full] = [<CardRow key="a">Chor</CardRow>, <CardRow key="b" detail={0} />].map(
      (row) => renderToStaticMarkup(row),
    );
    expect(tag(bare!, "card-row-detail")).toBe("");
    expect(full).toMatch(/data-slot="card-row-detail"[^>]*>0</);
    for (const html of [bare!, full!]) expect(tag(html, "card-sign")).not.toBe("");
  });
});
