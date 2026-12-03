import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Avatar, type AvatarProps } from "./avatar";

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
