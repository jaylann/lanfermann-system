import { entryHint } from "@/internal/entry-hint";

import { themeScript } from "./theme-mode";

export type ThemeScriptProps = {
  /** The nonce of a Content Security Policy that allows inline scripts only with one. */
  nonce?: string;
};

/**
 * Sets the page's mode before it is first painted, from the reader's stored choice or, without
 * one, from the system's setting. Without it a reader on dark sees the light page flash first.
 *
 * Put it first in the <head> of the root layout, and give <html> `suppressHydrationWarning`: the
 * script writes `data-mode` there before React hydrates. A Server Component: it renders the
 * script and nothing else. Changing the mode afterwards is `useTheme`'s.
 *
 * In development a second script says in the console when a part stands on the page whose
 * stylesheet the app does not import (`charts.css` beside `base.css`).
 */
export function ThemeScript({ nonce }: ThemeScriptProps) {
  return (
    <>
      <InlineScript nonce={nonce} text={themeScript} />
      {/* Guarded: a page loaded without a bundler has no `process`. */}
      {typeof process !== "undefined" && process.env.NODE_ENV === "development" && (
        <InlineScript nonce={nonce} text={entryHint()} />
      )}
    </>
  );
}

function InlineScript({ nonce, text }: ThemeScriptProps & { text: string }) {
  return (
    <script
      nonce={nonce}
      // It runs from the server's HTML. Rendered in the browser (a client tree) it is inert
      // text, so React does not warn about a script it would never run.
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      // A constant of this library, never content from outside.
      dangerouslySetInnerHTML={{ __html: text }}
    />
  );
}
