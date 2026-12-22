import { describe, expect, it } from "vitest";

import { cssUrl } from "./option-symbol";

describe("cssUrl", () => {
  it("leaves an address as it is", () => {
    expect(cssUrl("/marken/wellen.svg?v=2")).toBe('url("/marken/wellen.svg?v=2")');
  });

  it("lets nothing in an address end the string", () => {
    expect(cssUrl('data:image/svg+xml,<svg a="b"/>')).toBe(
      'url("data:image/svg+xml,<svg a=\\22 b\\22 />")',
    );
    expect(cssUrl('x"); color: red; ("\\\n')).toBe('url("x\\22 ); color: red; (\\22 \\5c \\a ")');
  });
});
