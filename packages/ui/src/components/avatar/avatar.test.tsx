import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { spokenText } from "@/internal/spoken-text";
import { LocaleProvider } from "@/locale/locale";

import { Avatar, AvatarFallback, type AvatarProps } from "./avatar";

/** The classes of the avatar's own element. */
const classesOf = (html: string) =>
  (/<[^>]*data-slot="avatar"[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "").split(" ");

describe("an avatar's shape", () => {
  it("is a circle unless it is asked to be square", () => {
    expect(classesOf(renderToStaticMarkup(<Avatar name="Anna Weber" />))).toContain("rounded-full");
  });

  it("rounds a square like an app icon, its corner growing with the size", () => {
    const corners: { size: AvatarProps["size"]; corner: string }[] = [
      { size: "sm", corner: "rounded-xs" },
      { size: "md", corner: "rounded-sm" },
      { size: "lg", corner: "rounded-md" },
      { size: "xl", corner: "rounded-lg" },
    ];
    for (const { size, corner } of corners) {
      const classes = classesOf(
        renderToStaticMarkup(<Avatar size={size} shape="square" name="Backstube Huber" />),
      );
      expect(classes, String(size)).toContain(corner);
      expect(classes, String(size)).not.toContain("rounded-full");
    }
  });

  it("takes the caller's corner over its own", () => {
    const html = renderToStaticMarkup(<Avatar shape="square" className="rounded-md" name="BH" />);
    expect(classesOf(html)).toContain("rounded-md");
    expect(classesOf(html)).not.toContain("rounded-sm");
  });
});

describe("an avatar with a picture's address", () => {
  it("shows the initials until the picture has loaded", () => {
    const html = renderToStaticMarkup(
      <Avatar name="Maria Huber" src="https://bilder.example.com/maria.png" />,
    );
    expect(html).toContain(">MH<");
    // The picture is fetched in the browser, without a referrer, and shown once it has loaded.
    expect(html).not.toContain("<img");
  });

  it("shows the initials where there is no address", () => {
    for (const src of [null, ""]) {
      expect(renderToStaticMarkup(<Avatar name="Lena Fischer" src={src} />)).toContain(">LF<");
    }
  });

  it("leaves what it is given inside alone", () => {
    const html = renderToStaticMarkup(
      <Avatar name="Maria Huber" src="https://bilder.example.com/maria.png">
        <span>MM</span>
      </Avatar>,
    );
    expect(html).toContain("MM");
    expect(html).not.toContain("MH");
  });
});

/** The opening tag of the avatar's own element. */
const rootOf = (html: string) => /<[a-z]+[^>]*data-slot="avatar"[^>]*>/.exec(html)?.[0] ?? "";

describe("an avatar beside its name", () => {
  // #413: the initials were read before the name, „DL Dev Login“.
  it("adds nothing to the name of the button it stands in", () => {
    const html = renderToStaticMarkup(
      <button type="button">
        <Avatar size="sm" name="Dev Login" />
        Dev Login
      </button>,
    );
    expect(html).toContain(">DL<");
    expect(spokenText(html)).toBe("Dev Login");
  });

  it("keeps the initials it is given inside from assistive tech as well", () => {
    const html = renderToStaticMarkup(
      <p>
        <Avatar>
          <AvatarFallback>SH</AvatarFallback>
        </Avatar>
        Schreinerei Huber
      </p>,
    );
    expect(spokenText(html)).toBe("Schreinerei Huber");
  });

  it("reads what it is given inside when asked to", () => {
    const html = renderToStaticMarkup(
      <Avatar>
        <AvatarFallback aria-hidden={false}>Gast</AvatarFallback>
      </Avatar>,
    );
    expect(html).not.toContain("aria-hidden");
    expect(spokenText(html)).toBe("Gast");
  });

  it("is no image and carries no name", () => {
    const root = rootOf(renderToStaticMarkup(<Avatar name="Maria Huber" />));
    expect(root).not.toBe("");
    expect(root).not.toContain("role=");
    expect(root).not.toContain("aria-label");
  });

  it("still says the person's presence, in words", () => {
    const html = renderToStaticMarkup(<Avatar name="Maria Huber" presence="away" />);
    expect(spokenText(html)).toBe("Abwesend");
    expect(rootOf(html)).not.toContain("role=");
  });
});

describe("an avatar that stands alone", () => {
  it("is one image named by its aria-label", () => {
    const html = renderToStaticMarkup(<Avatar name="Maria Huber" aria-label="Maria Huber" />);
    expect(rootOf(html)).toContain('role="img"');
    expect(rootOf(html)).toContain('aria-label="Maria Huber"');
  });

  it("says its presence in its name, once", () => {
    const html = renderToStaticMarkup(
      <Avatar name="Maria Huber" aria-label="Maria Huber" presence="online" />,
    );
    expect(rootOf(html)).toContain('aria-label="Maria Huber (online)"');
    // The words beside the dot are left out: the name says them.
    expect(html).not.toContain("sr-only");
    expect(spokenText(html)).toBe("");
  });

  it("takes the presence's own word and the page's language", () => {
    const own = renderToStaticMarkup(
      <Avatar aria-label="Jonas Klein" presence="away" presenceLabel="Beschäftigt" />,
    );
    expect(rootOf(own)).toContain('aria-label="Jonas Klein (beschäftigt)"');
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <Avatar aria-label="Jonas Klein" presence="away" />
      </LocaleProvider>,
    );
    expect(rootOf(english)).toContain('aria-label="Jonas Klein (away)"');
  });

  it("is an image named by another element too", () => {
    const html = renderToStaticMarkup(<Avatar name="Maria Huber" aria-labelledby="author" />);
    expect(rootOf(html)).toContain('role="img"');
    expect(rootOf(html)).toContain('aria-labelledby="author"');
  });
});
