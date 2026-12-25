import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { entryHint } from "@/internal/entry-hint";

import { themeScript } from "./theme-mode";
import { ThemeScript } from "./theme-script";

const html = () => renderToStaticMarkup(<ThemeScript nonce="abc" />);

describe("ThemeScript", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("holds the hint for a missing stylesheet in development only", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(html()).toContain(`${themeScript};${entryHint()}</script>`);
    vi.stubEnv("NODE_ENV", "production");
    expect(html()).toContain(`>${themeScript}</script>`);
  });

  it("is one element with the nonce, whether there is a `process` or not", () => {
    // A server that has one and a browser that has none must render the same tree.
    vi.stubEnv("NODE_ENV", "development");
    const onServer = html();
    vi.stubGlobal("process", undefined);
    const without = html();
    vi.unstubAllGlobals();
    expect(without).toContain(`>${themeScript}</script>`);
    for (const each of [onServer, without])
      expect(each.match(/<script[^>]*>/g)).toEqual(['<script nonce="abc" type="text/javascript">']);
  });
});
