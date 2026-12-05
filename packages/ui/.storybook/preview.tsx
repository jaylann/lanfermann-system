import "@fontsource-variable/sofia-sans/wght.css";
import "@fontsource-variable/sofia-sans/wght-italic.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./preview.css";

import type { Decorator, Preview } from "@storybook/react-vite";

import { LocaleProvider } from "@/locale/locale";

const GROUNDS = ["paper", "tint", "ink", "indigo"] as const;
const DENSITIES = ["compact", "comfortable"] as const;

/**
 * Applies the toolbar globals to <html>, not to a wrapper: Base UI portals popups to <body>, so a
 * wrapper attribute would leave every popup on Paper and at the default density.
 *
 * `data-visual` hands the story's `parameters.visual` to scripts/visual/capture.ts.
 */
const withGlobals: Decorator = (Story, context) => {
  const root = document.documentElement;
  const globals = context.globals as {
    ground?: string;
    mode?: string;
    density?: string;
    locale?: string;
  };
  root.dataset.theme = globals.ground ?? "paper";
  root.dataset.mode = globals.mode ?? "light";
  root.dataset.density = globals.density ?? "compact";
  root.dataset.visual = JSON.stringify(context.parameters.visual ?? {});
  // Only English is provided: without a provider the parts speak German and sort as the
  // machine does, which is what every story and its baseline picture shows. A story that is
  // about the locale itself says `parameters: { locale: "own" }` and is left as it is.
  const story =
    globals.locale === "en" && context.parameters.locale !== "own" ? (
      <LocaleProvider locale="en">
        <Story />
      </LocaleProvider>
    ) : (
      <Story />
    );
  return <div className="isolate">{story}</div>;
};

const preview: Preview = {
  globalTypes: {
    ground: {
      description: "Ground (who is speaking)",
      toolbar: { title: "Ground", icon: "contrast", items: [...GROUNDS], dynamicTitle: true },
    },
    mode: {
      description: "Mode (light or dark)",
      toolbar: {
        title: "Mode",
        icon: "sun",
        items: [
          { value: "light", title: "Light", icon: "sun" },
          { value: "dark", title: "Dark", icon: "moon" },
        ],
        dynamicTitle: true,
      },
    },
    density: {
      description: "Density (control size)",
      toolbar: { title: "Density", icon: "ruler", items: [...DENSITIES], dynamicTitle: true },
    },
    locale: {
      description: "Language of the words a part says by itself (a story's own copy stays German)",
      toolbar: {
        title: "Language",
        icon: "globe",
        items: [
          { value: "de", title: "Deutsch (ohne Provider)" },
          { value: "en", title: "English" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    ground: "paper",
    mode: "light",
    density: "compact",
    locale: "de",
  },
  decorators: [withGlobals],
  parameters: {
    layout: "centered",
    // Every story is also a test (`bun run test:stories`): an axe violation fails it.
    a11y: {
      test: "error",
      config: {
        rules: [
          // Base UI brackets an open popup with focus guards: hidden, focusable spans that hand
          // focus back into the popup. They are the one place where "hidden yet focusable" is
          // meant; the rule stays on for everything else. A story that sets its own `rules`
          // replaces this list, so it has to repeat this entry.
          {
            id: "aria-hidden-focus",
            selector: '[aria-hidden="true"]:not([data-base-ui-focus-guard])',
          },
          // In Safari the same guards carry `role="button"` (so VoiceOver can step onto them)
          // and no name: they are not commands a person runs. Buttons, links and menu items
          // of ours still need their name.
          {
            id: "aria-command-name",
            selector:
              '[role="link"]:not([data-base-ui-focus-guard]), [role="button"]:not([data-base-ui-focus-guard]), [role="menuitem"]:not([data-base-ui-focus-guard])',
          },
        ],
      },
    },
    options: {
      storySort: {
        order: ["Foundations", "Components", "Slides", "Patterns", "Lab"],
      },
    },
  },
};

export default preview;
