import { describe, expect, it } from "vitest";

import { spokenText } from "./spoken-text";

describe("spokenText", () => {
  it("joins the text of elements as a browser names a control, without a space between them", () => {
    expect(spokenText("<button><span>DL</span>Dev Login</button>")).toBe("DLDev Login");
  });

  it("leaves out what stands under aria-hidden, however deep", () => {
    const html =
      '<button><span aria-hidden="true"><span><b>DL</b></span><img alt=""/></span>Dev Login<span class="sr-only"> (Konto)</span></button>';
    expect(spokenText(html)).toBe("Dev Login (Konto)");
  });

  it("reads on after an element without a closing tag, and decodes what React escapes", () => {
    expect(spokenText('<p>A<br/>&amp; B<img src="x"><!-- c --> &quot;D&quot;</p>')).toBe(
      'A& B "D"',
    );
  });
});
