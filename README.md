# lanfermann-system

The Lanfermann design system: React components for Next.js + Tailwind CSS v4, built on
[Base UI](https://base-ui.com) unstyled primitives. How it looks, moves and reads, and why, is
written down in [`packages/ui/DESIGN.md`](packages/ui/DESIGN.md).

## Stack

- **`packages/ui`** — `@lanfermann/ui`, the component library. TypeScript, built with
  [tsdown](https://tsdown.dev) to ESM + type declarations, one file per module so `"use client"`
  directives are kept. Base UI (`@base-ui/react`) for behavior and accessibility, Tailwind for
  styling, `class-variance-authority` for variants, `cn()` (clsx + tailwind-merge) for class
  composition, [Hugeicons](https://hugeicons.com) for icons.
  - **Storybook** (inside the package) is the workshop: every component, the foundations
    (grounds, type, depth, motion, icons) and whole-screen patterns.
  - `scripts/visual/capture.ts` takes screenshots, state strips and motion strips of every story;
    `scripts/visual/motion.ts` plays every declared motion in real time and measures it.
  - Every story is also a test (accessibility, and a `play` function for its keyboard path), and
    its picture is compared with a committed baseline.
- **`packages/slides`** — `@lanfermann/slides`, the command-line tool that checks, previews,
  builds and packs a slide deck written with the library's slide parts (see [Decks](#decks)).
  A package of its own, so the library does not carry a bundler and a compiler.
- **`apps/docs`** — a Next.js (App Router) app that consumes the built library through the
  workspace. It is the consumer smoke test, not the place to look at components.
- bun workspaces · ESLint + Prettier · Vitest · GitHub Actions.

## Setup

```bash
bun install                        # also builds @lanfermann/ui (postinstall)
git config core.hooksPath githooks # commit-msg + staged lint/format hooks
bun run storybook                  # the workshop, http://127.0.0.1:6006
```

| Script                            | What it does                                                 |
| --------------------------------- | ------------------------------------------------------------ |
| `bun run storybook`               | Storybook dev server on port 6006                            |
| `bun run build-storybook`         | Static Storybook in `packages/ui/storybook-static`           |
| `bun run shots`                   | Screenshots of every story into `packages/ui/.visual`        |
| `bun run motion`                  | Measures every story's motion (frames, curves, reduced)      |
| `bun run dev`                     | Library in watch mode + docs dev server                      |
| `bun run build`                   | Build library, then docs                                     |
| `bun run gen:motion`              | Regenerate the spring CSS from `src/motion/springs.ts`       |
| `bun run gen:database-columns`    | Regenerate the widths a database view's columns leave at     |
| `bun run gen:world-map`           | Regenerate the world map's outlines from Natural Earth       |
| `bun run lint` / `lint:fix`       | ESLint over the whole workspace                              |
| `bun run format` / `format:check` | Prettier                                                     |
| `bun run typecheck`               | `tsc --noEmit` in every workspace                            |
| `bun run test`                    | Vitest (class merging, token contrast, generated-file drift) |
| `bun run slides:e2e`              | The deck tool from end to end, in the system's Chrome        |

In `packages/ui`, with a browser:

| Script                    | What it does                                                             |
| ------------------------- | ------------------------------------------------------------------------ |
| `bun run test:stories`    | Every story in a real browser: no accessibility violation, `play` passes |
| `bun run visual:check`    | Draws every story in the pinned container and compares with the baseline |
| `bun run visual:baseline` | Draws them again and accepts the result as the new baseline              |
| `bun run storybook:phone` | Serves the built workshop on the local network, for a real phone         |

`test:stories` takes `VISUAL_BROWSER=chrome|webkit|firefox`, `SB_GROUND=ink`, `SB_MODE=dark` and
`SB_LOCALE=en` (every story under an English provider, drawn and checked by axe without its
`play`).

### When a picture changes

`visual:check` needs Docker: the browser that draws the pictures is the one in the pinned
Playwright image (`scripts/visual/image.ts`), on a laptop and in CI alike, because only the same
build with the same fonts draws the same pixels. Build the workshop first
(`bun run build-storybook`).

If the check fails, look at the strips in `packages/ui/.visual/diff/` (baseline, now, and the
difference). If the change is meant, run `bun run visual:baseline`, look at the changed files
under `packages/ui/visual-baseline/` and commit them with the change that caused them. A bump of
Playwright redraws everything: it gets a baseline run of its own. Without Docker at hand, the
`Visual baseline` workflow draws them on a runner and offers them as a download; it does not
commit them.

## Using it in an app

```bash
bun add @lanfermann/ui
```

```css
/* app/globals.css */
@import "tailwindcss";
@import "@lanfermann/ui/styles.css";
```

```tsx
// app/layout.tsx
import { ThemeScript } from "@lanfermann/ui";
import { JetBrains_Mono, Sofia_Sans } from "next/font/google";

const sans = Sofia_Sans({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-sofia-sans",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="de"
      data-theme="paper"
      className={`${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="relative min-h-dvh font-sans text-fg-body">
        <div className="isolate flow-root min-h-dvh bg-ground">{children}</div>
      </body>
    </html>
  );
}
```

```tsx
import { Button, Field, FieldLabel, Input } from "@lanfermann/ui";
```

What the app provides, and what it gets:

- **Peers:** `react`, `react-dom` and `tailwindcss` 4. `motion` 14 is an optional peer: every
  component animates with CSS so far; it is reserved for gestures.
- **Fonts:** Sofia Sans and JetBrains Mono, exposed as `--font-sofia-sans` and
  `--font-jetbrains-mono` on `<html>` (as above), or the Fontsource variable packages. Load
  Sofia Sans' italics too (`style` above, `wght-italic.css` beside Fontsource's `wght.css`):
  placeholders and the word for an unknown number stand in them, and the browser slants nothing.
- **Root:** Base UI portals popups to `<body>`. Give the body `relative` and wrap the app in an
  `isolate` element so popups stack above it. The wrapper paints the ground
  (`flow-root min-h-dvh bg-ground`), never the body: Safari fills what lies beyond the page
  (behind its status bar and toolbar, and an overscroll) from `<html>` and `<body>` blended, the
  body on top, and `<html>` takes the colour of the end the reader is at: the ground at the top,
  the footer's near the end of a page with a `SiteFooter`.
- **Tokens:** the stylesheet defines the semantic utilities (`bg-ground`, `bg-surface`, `text-fg`,
  `text-fg-muted`, `border-line`, `bg-accent`, the status colours, `depth-*`, `spring-*`, …) and
  registers the library's compiled output as a Tailwind source. App code styles with these, not
  with raw palette colours.
- **Drag layers:** for a drag made with pointer events, `drag-layer` places the copy the pointer
  carries and `drop-layer` the outline of where it will land: fixed over the page and its popups,
  no pointer events, an edge in a system colour in forced colours. Write the place on every move
  as plain numbers of pixels in the window, never lengths, and leave it without a transition;
  measure a drop target when the drag starts and when the page scrolls, not on every move. A
  finger lifts after a long press, so the page still scrolls under it. Render both in a portal on
  `body` with `data-theme={useGround()}` and `data-mode={useGroundMode()}`, as a popup (the
  pattern: `Foundations/Drag` in Storybook). A drag to a target in the page (a row onto the pins)
  maps onto this directly. Inside a transformed surface (e.g. xyflow's `ViewportPortal`, a
  canvas's drop outline) the layer is placed in that surface's coordinates: write those there,
  and its z-index counts only inside it. Under a CSS `zoom` on an ancestor, divide by it.

  ```tsx
  layer.style.setProperty("--drag-x", String(event.clientX - grabX));
  layer.style.setProperty("--drag-y", String(event.clientY - grabY));
  // `drop-layer` round a target: its box, size included, measured when the drag started.
  outline.style.setProperty("--drag-x", String(box.left));
  outline.style.setProperty("--drag-y", String(box.top));
  outline.style.setProperty("--drag-w", String(box.width));
  outline.style.setProperty("--drag-h", String(box.height));
  ```

- **Anchor layer:** `anchor-layer` stands a layer at a fixed point of a surface, one that does
  not follow the pointer: a key at the middle of a canvas's edge, the empty anchor a menu opens
  from where a wire was let go. It is a box of no size, `absolute` in the nearest positioned box
  and moved by `translate` from `--anchor-x` and `--anchor-y`, plain numbers of that surface's
  pixels (in xyflow's `EdgeLabelRenderer` or `ViewportPortal`, the flow's coordinates). Place
  what it holds from the point (`-translate-x-1/2 -translate-y-1/2` centres it there). Unlike a
  drag layer it takes the pointer (a label that must let presses through adds
  `pointer-events-none`), stays in forced colours, where `travels` is hidden, and stands under
  the drag layers and the popups (z 40).

  ```tsx
  <div className="anchor-layer" style={{ "--anchor-x": labelX, "--anchor-y": labelY }}>
    <Button iconOnly size="sm" className="-translate-x-1/2 -translate-y-1/2" />
  </div>
  ```

- **Grounds:** `data-theme="paper | tint | ink | indigo"` on `<html>` or on any element switches
  the colour scope; `.dark` is an alias for Ink. For a nested region that opens popups, use
  `<Ground ground="ink">` so they keep that ground.
- **Dark mode:** `data-mode="dark"` on `<html>` turns every ground into its dark counterpart, and
  the `dark:` variant follows it (and Ink). `<ThemeScript />` in the `<head>` sets it before the
  first paint from the reader's stored choice, or from the system's setting without one; give
  `<html>` `suppressHydrationWarning`, since the script writes there before React hydrates. Wire
  the switch with `useTheme`, which keeps the choice in `localStorage` and a cookie (`lf-theme`,
  for a server that renders `data-mode` itself) and fades the page into the new mode:

  ```tsx
  "use client";
  import { ThemeSwitch, useTheme } from "@lanfermann/ui";

  export function Theme() {
    const { theme, setTheme } = useTheme();
    return <ThemeSwitch value={theme} onValueChange={setTheme} />;
  }
  ```

  Without `ThemeScript` the page stays light until the reader switches.

- **Density:** controls are compact by default; `data-density="comfortable"` on `<html>` or on a
  subtree gives the larger set.

### A smaller stylesheet

`styles.css` holds the styles of every part, about 94 kB gzipped, whether an app uses it or not. An
app that uses few of them, a website above all, imports `base.css` in its place (about 56 kB) and
adds the families it uses:

```css
/* app/globals.css */
@import "tailwindcss";
@import "@lanfermann/ui/base.css";
@import "@lanfermann/ui/charts.css";
```

It is one or the other, `styles.css` or `base.css` with its families. The order of the families does
not matter. `base.css` is more than tokens. Beside the utilities that app code styles with, it has
every part that the four lists here do not name: `Button`, `Dialog`, `Table`, `SiteHeader` and most
others. A name in a list also stands for the parts that begin with it, `Funnel` for `FunnelRiver`.

- **`app.css`**, for what works behind a sidebar, seldom for a website: the frame, what is docked in
  it, and files: `ActionBar`, `AppFramePreview`, `AppShell`, `DetailPane`, `StickyDetailPane`,
  `DockStack`, `EditableName`, `FileDropArea`, `FileGrid`, `FileKindSymbol`, `FileThumb`,
  `FileTile`, `MediaPreview`, `PageHeader`, `ReflowGrid`, `ReflowTile`, `SaveBar`, `SearchDock`,
  `Sidebar`, `StickyRail`.
- **`charts.css`**, every chart, and the timeline: `BarChart`, `BarList`, `Bullet`, `Dumbbell`,
  `Expectation`, `Funnel`, `HeatGrid`, `HeatLegend`, `Heatmap`, `ImpactFan`, `ImpactStairs`,
  `OfHundred`, `OutlierList`, `OutlierPlot`, `Rank`, `RateChart`, `Sankey`, `SegmentedBar`,
  `SeriesSwatch`, `Shortfall`, `Sparkline`, `TimeSeriesChart`, `Timeline`, `TrackRecord`,
  `Tracker`, `Waterfall`, `WithinLimits`, `WorldMap`, `ZoneGrid`.
- **`database.css`**, a view of records: `DatabaseView`.
- **`assistant.css`**, a conversation with an assistant, and a text it wrote: `Attachment`,
  `Conversation`, `Message`, `MessageAttachments`, `PromptInput`, `SourceList`, `SourceReference`,
  `Sources`, `Trace`, `WrittenProvenance`, `WrittenSummary`, `WrittenText`.

Some are not where one would look first. `Timeline` is with the charts, since its figures are
charts. `WrittenSummary` is with the assistant, also on a page without a conversation.
`EditableName`, `ReflowGrid` and the parts for files are with the app, except `Attachment` (with the
assistant) and `FileUpload` (in the base). A `Stat` that holds a `Sparkline` needs `charts.css`.
`DatabaseView` brings the parts of `app.css` it is built from, so `database.css` works without it. A
details pane beside the view (`StickyDetailPane` in a `DetailPaneLayout`) needs `app.css` as well.

A part whose stylesheet is missing is drawn without its styles, and no build fails. In development
`ThemeScript` looks for that and names the missing line in the browser's console. It runs from the
server's HTML, so an app that renders only in the browser has to look at the list itself.

### What is in it

This is what `@lanfermann/ui` exports, apart from its types. The components are grouped by the
matter each is made of, after the table under "What exists" in `packages/ui/DESIGN.md`, where most
of them also have an entry of their own. A compound part is named by its root: `Menu` stands for
`MenuTrigger`, `MenuContent`, `MenuItem` and the rest. A root also stands for its parts whose names
do not start with its own: `Breadcrumbs` for `BreadcrumbItem`, `BreadcrumbLink` and
`BreadcrumbPage`, `Tabs` for `Tab`, `Steps` for `Step`, `ParameterList` for `Parameter`,
`SegmentedControl` for `Segment`, `ReflowGrid` for `ReflowTile`, `DescriptionList` for
`DescriptionTerm` and `DescriptionDetails`, `StatTabsList` for `StatTab`, and `Sources` for
`SourceList` and `SourceReference`.

- **Panel**, ground and content: `Text`, `Muted`, `Heading`, `Link`, `BreakAt`, `Separator`,
  `Badge`, `Alert`, `Avatar`, `AvatarGroup`, `Icon`, `IconTile`, `Spinner`, `Field`, `Fieldset`,
  `Form`, `Table`, `TableSkeleton`, `Ground`, `Wordmark`, `Logomark`, `Code`, `CodeBlock`,
  `CodeBlockLive`, `CodeTabs`, `Container`, `Section`, `Seam`, `SiteFooter`, `Prose`,
  `AnchorHeading`, `Callout`, `Quote`, `Figure`, `Breadcrumbs`, `BreadcrumbEllipsis`, `SideNav`,
  `SideNavTree`, `TableOfContents`, `Pager`, `ParameterList`, `ReferenceEntry`, `DocsLayout`,
  `Sidebar`, `AppShell`, `AppFramePreview`, `PageHeader`, `Banner`, `FirstLine`, `Empty`,
  `Skeleton`, `SkeletonGroup`, `Loaded`, `Pagination`, `CursorPager`, `Stat`, `StatGroup`, `ScoreRing`, `Rating`,
  `Star`, `StarRow`, `RollingNumber`, `RelativeTime`, `DescriptionList`, `DescriptionGrid`, `LabeledPart`,
  `DetailPane`, `DetailPaneLayout`, `StickyDetailPane`, `StickyRail`, `ReflowGrid`,
  `ReflowGridSkeleton`, `Timeline`, `Steps`, `Toolbar`, `Accordion`, `Collapsible`, `ScrollFade`,
  `Shimmer`, `Grow`, `Trace`, `TraceSummary`, `Message`, `Conversation`, `Sources`, `Attachment`,
  `FileGrid`, `FileGridSkeleton`, `FileTileSkeleton`, `FileKindSymbol`, `FileThumb`,
  `FileThumbSkeleton`, `FileThumbStack`, `FileDropArea`, `MiddleTruncate`, `EditableName`,
  `MediaPreview`, `MediaFrame`, `ShortcutList`, `DatabaseView`.
- **Charts**, panels as well: `TimeSeriesChart`, `TimeSeriesChartGroup`, `BarChart`, `BarList`,
  `Sparkline`, `SegmentedBar`, `SeriesSwatch`, `OfHundred`, `Tracker`, `Heatmap`, `HeatGrid`, `ZoneGrid`, `HeatLegend`, `Funnel`, `FunnelDoors`, `FunnelRiver`, `ImpactStairs`, `ImpactFan`,
  `Shortfall`, `Bullet`, `WithinLimits`, `TrackRecord`, `Expectation`, `ExpectationRow`, `Waterfall`, `Dumbbell`, `OutlierPlot`, `OutlierList`, `RateChart`, `Sankey`, and `WorldMap`, from
  [an entry of its own](#world-map), with its `WorldMapSkeleton`.
- **Fitting**, anything pressed: `Button`, `ButtonGroup`, `CopyButton`, `CopyPill`, `CopyPage`,
  `SegmentedControl`, `SectionSelect`, `ThemeSwitch`, `Tabs`, `StatTabsList`, `Select`,
  `SelectField`, `Kbd`, `Shortcut`, `Chip`, `ChipGroup`, `Toggle`, `ToggleGroup`, `RadioCard`,
  `CheckboxCard`, `CardLink`, `CardRow`, `FileTile`, `Calendar`, `Cta`, `ActionBar`, `SearchDock`, `SaveBar`; `DockStack`
  draws nothing: it only stacks a `SearchDock` over an `ActionBar`.
- **Socket**, anything that takes a value: `Input`, `TextField`, `InputGroup`, `SearchField`,
  `Textarea`, `TokenField`, `NumberField`, `Combobox`, `DateField`, `DateRangeField`, `TimeField`, `OtpField`,
  `SecretField`, `StoredSecretField`, `CopyField`, `ColorField`, `ColorSwatch`, `PromptInput`,
  `Checkbox`, `CheckboxGroup`, `Radio`, `Switch`, `Slider`, `Progress`, `Meter`, `FileUpload`.
- **Sheet**, anything temporary: `Menu`, `MenuEntries`, `ThemeMenuItems`, `ContextMenu`, `Popover`,
  `HoverCard`, `Tooltip`, `Dialog`, `AlertDialog`, `ChoiceDialog`, `ConfirmDialog`, `Drawer`,
  `Command`, `NavigationMenu`, `SiteHeader`, `Toaster`, the consent banner (`ConsentProvider`,
  `ConsentGate`, `ConsentEmbed`, `ConsentSettingsTrigger`); `Card`, `EmptyCard` and `CtaMessage` are
  sheets that rest.
- **Around the app:** `ThemeScript`, `LocaleProvider`, `TooltipProvider`, `ShortcutProvider`.
- **Hooks:** `useTheme`, `useThemeNames`, `useLocale`, `useGround`, `useGroundMode`,
  `useMediaQuery`, `useNow`, `useActivity`, `usePlatform`, `useShortcut`, `useShortcuts`,
  `useSelection`, `useDropTarget`, `useItemDrag`, `useScrollEdges`, `useToasterLift`,
  `useConsent`, `useConversation`, `useDatabaseView`, `useSavedDatabaseItems`.
- **Functions and values:** `cn`, `mergeClassName`, `buttonVariants`, `linkVariants`,
  `containerVariants`, `navigationMenuEntryVariants`, `siteFooterLinkClass`, `menuSheetProps`,
  `reflowGridColumns`, `toast`, `toastManager`, `formatNumber`, `formatMoney`, `formatPercent`,
  `formatDate`, `formatDuration`, `formatRelativeTime`, `toTime`, `bandOf`, `lighthouseBands`, `getMessages`, `lastDays`, `presetId`, `initialsOf`, `siteOf`,
  files (`kindOf`, `formatFileSize`, `formatFileProgress`, `acceptsFile`, `sortFiles`,
  `ITEMS_TYPE`), consent (`parseConsent`, `consentAllows`, `consentLabels`, `createMemoryJar`), the
  docs navigation (`docsPages`, `docsPageState`, `findDocsPage`, `sameDocsPage`), the records of a
  `DatabaseView` (`applyDatabaseChange`, `reflectsDatabaseChange`, `matchesDatabaseFilters`,
  `databaseOptionColors`, `databaseViewOf`, `formatDatabaseNumber`),
  `weekByHour`, `firstDayOfWeek`, the heat scale (`heatSteps`, `heatStepBounds`, `heatStepOf`,
  `heatStepColor`, `heatStepTextColor`), `isTypingTarget`, `isOverlayTarget`, `readClipboard`,
  `writeClipboard`, colour (`parseHexColor`, `relativeLuminance`, `contrastRatio`, `colorTone`),
  `THEME_STORAGE_KEY`, `springs`, `transitions`.

The package has five entries: `@lanfermann/ui` above, one for the [world map](#world-map) and
three for decks:

- `@lanfermann/ui/world-map`: `WorldMap`, with the types of its props.
- `@lanfermann/ui/slides` ([Slides](#slides)), the parts of a deck in the groups of the catalog:
  - **Scaffold:** `Deck`, `Slide`, `Stage`, `Spacer`, `Step`, `Split`, `Footer`, `Wordmark`,
    `CoBrand`, `Forms`.
  - **Text:** `Title`, `Lead`, `Body`, `Meta`, `Source`, `Takeaway`, `Tag`, `Tags`.
  - **Lists:** `List`, `Columns`, `Steps`, `Compare`, `KeyValue`, `Agenda`, `Objections`, `Tiers`,
    `Contacts`.
  - **Tables:** `Table`, `PriceTable`.
  - **Figures:** `Figure`, `FigureRow`, `BarList`, `ColumnChart`.
  - **Diagrams:** `Flow`, `Diagram`, `Stages`, `Loop`, `Scene`.
  - **Proof:** `Findings`, `Marker`, `Icon`, `BrowserFrame`, `PhoneFrame`, `BeforeAfter`, `Media`,
    `Code`, `Example`, `Quote`, `Profile`.
  - **Slide kinds:** `CoverSlide`, `SectionSlide`, `StatementSlide`, `ClosingSlide`,
    `ReferencesSlide`.
  - **Helpers:** the steps (`useSlideStep`, `stepAttributes`, `maxStep`, `countSteps`,
    `stepsOfSlide`), `flattenSlides`, the symbols `ICONS` and `MARKS`, and the size of the canvas,
    `SLIDE_WIDTH` and `SLIDE_HEIGHT`.
- `@lanfermann/ui/slides/catalog`: `slidesCatalog`, every slide part with its doc comment, its props
  and an example, as data, and `slideGroups`, the groups above.
- `@lanfermann/ui/slides/player` ([Presenting a deck](#presenting-a-deck)): `Player`, which presents
  a deck, `mount`, which puts one on a page of its own (what a deck's one HTML file calls), and
  `defaultLabels`, the player's own words.

Beside them stand the stylesheets (`styles.css`, or `base.css`, `app.css`, `charts.css`,
`database.css` and `assistant.css`; `slides.css`, `slides/player.css`), the prebuilt
player (`slides/player/*`) and the logo files (`brand/*`, which are not under the MIT license:
`TRADEMARK.md`).

### World map

`WorldMap` shades the countries of the world by an amount. It holds their outlines (28 KB gzipped),
so it is an entry of its own: an app that shows no map never loads them, whatever else it imports.
Its styles are in `styles.css`, or in `charts.css` beside `base.css`.

```tsx
import { WorldMap } from "@lanfermann/ui/world-map";

<WorldMap
  label="Besucher nach Land"
  unit={{ one: "Besucher", other: "Besucher" }}
  data={[
    { code: "DE", value: 412, detail: "57 %", href: "/laender/de" },
    { code: "AT", value: 96, detail: "13 %", href: "/laender/at" },
  ]}
/>;
```

- A country is named by its ISO 3166-1 alpha-2 code; Kosovo is `XK`. A code the map has no place
  for is named with its amount in a line under it.
- It opens on the part of the world that brings most of the amount, and a key shows the rest;
  `defaultWhole` opens it on the whole world, always or from a width of its own on (`"@lg"`). The
  line above names the country with the most until another is read; `summary` puts a sentence of
  yours there.
- A country with an `href` or a `render` (a router's link) leads there; `onCountryPress` is told of
  a press instead. On a touch screen a tap only reads, and the name in the line leads on.
- It is drawn on the server. Where a page shows it only now and then (behind a tab), load it with a
  dynamic import, and show `WorldMapSkeleton` meanwhile. The skeleton comes from `@lanfermann/ui`:
  it has no outlines, and imported from the map's entry it would bring them along.

  ```tsx
  import { WorldMapSkeleton } from "@lanfermann/ui";

  const WorldMap = dynamic(
    () => import("@lanfermann/ui/world-map").then((module) => module.WorldMap),
    { loading: () => <WorldMapSkeleton /> },
  );
  ```

- With `masked`, or inside a `MaskProvider`, the amounts are hidden and the shading stays: the map
  still tells where, and never how much.
- The outlines are made with [Natural Earth](https://www.naturalearthdata.com), which is in the
  public domain. `bun run gen:world-map` writes them anew. A place is drawn under the code ISO 3166
  gives it, which says how a figure by code is read and nothing about a border.

### Slides

The parts of a deck are an entry of their own, so an app that shows none does not load them.
Import the stylesheet after the library's (`styles.css` or `base.css`), and the parts from
`@lanfermann/ui/slides`:

```css
@import "tailwindcss";
@import "@lanfermann/ui/styles.css";
@import "@lanfermann/ui/slides.css";
```

```tsx
import { Deck, Slide, Spacer, Stage } from "@lanfermann/ui/slides";

<Stage>
  <Slide ground="ink" deck="Der digitale Handschlag" page={4}>
    <h2 className="slide-span-12 text-slide-statement font-medium text-fg">
      Vertrauen entsteht,
      <br />
      bevor das Telefon klingelt.
    </h2>
    <Spacer />
  </Slide>
</Stage>;
```

- A slide is a fixed canvas of 1920 by 1080px. `Stage` scales it to the box it is given; a
  `Deck` on its own stacks its slides at that size, which is also how it prints (one slide a
  page, through a named `@page`, so the app's other pages print as before). A page that is
  nothing but a deck, such as the source of a PDF, sets `data-slides-document` on `<html>`, or
  Chromium ends the PDF on one empty page.
- A slide has grounds of its own (`ground="paper | tint | ink | indigo"`). `data-theme` and dark
  mode do not reach it: a deck is the same picture on a dark page.
- A slide may show its blocks click by click: `<Step at={1}>…</Step>` around a block, or `step`
  on an item of a part that lists things. What appears keeps its place, so nothing reflows. The
  player counts the steps from the parts; a component of your own that uses steps inside names
  them where it is used (`steps={2}`). Presented live, a step fades in and the blocks of a new
  slide rise in; everywhere else (a `Deck` on its own, a print, a preview) every step is shown and
  nothing moves. `data-motion="none"` on a `Slide` keeps it still.
- The rules of a slide (type, grid, one accent, sources) are in `packages/ui/DESIGN.md`, "Slides".

#### Presenting a deck

The player is a third entry, `@lanfermann/ui/slides/player`. It takes a `<Deck>` element and is
the whole page:

```css
@import "@lanfermann/ui/slides.css";
@import "@lanfermann/ui/slides/player.css";
```

```tsx
"use client";
import { Player } from "@lanfermann/ui/slides/player";

<Player deck={deck} mode="presenter" />;
```

- `mode="audience"` (default) shows one slide as large as the window: arrows, Space, PageUp and
  PageDown (a clicker), Home and End, a swipe, a click on either half, `F` for the full screen,
  `B` for a black screen, and `#/7` or `#/<id>` as a deep link. `pdf="…"` adds „PDF laden“.
- `mode="presenter"` is the console: the current and the next slide, the notes (`notes` on a
  slide), the time since the first step and the time of day, the grid of all slides (`G`), and a
  second window for the audience that follows this one.
- `mode="print"` stacks the slides one a page, for Chromium's `page.pdf()` with
  `preferCSSPageSize` and `printBackground`. `mode="check"` measures them and writes a report to
  `window.__slidesReport`: parts beyond the content box or the canvas, boxes that cut off their
  content, a text on more lines than its `data-lines` allows, a slide that threw.
- `window.__slidesReady` is `true`, in every mode, once fonts and pictures are there and a frame
  has been drawn; in check mode the report is on the window by then. Every slide is
  `[data-slot="slide"]` with `data-slide-index` and, where it has one, `data-slide-id`.
- In a frame of another page (`window.parent !== window`, or `embed`) the player speaks to that
  page over `postMessage`: it says `ready` and then its `state` on every change, takes `go` and
  `intent` from the parent only, opens no window and asks for no full screen. The messages are
  in `src/slides/player/embed.ts`.
- `labels` replaces the player's own words, which are German by default.

A deck that is **one HTML file** uses the prebuilt player instead, which the package ships in
`@lanfermann/ui/slides/player/*`: `player.global.js` (React, the slide parts and the player as
one script that sets `globalThis.__LF_SLIDES__`), `player.css`, `fonts.inline.css` (or `fonts.css`
with `fonts/`), `classes.json` (the class names `player.css` defines: what a deck may use),
`manifest.json` and `NOTICES.txt`. The deck's own script is compiled with `react`,
`react/jsx-runtime` and `@lanfermann/ui/slides` mapped to `__LF_SLIDES__.React`, `.jsxRuntime` and
`.slides`, and calls `__LF_SLIDES__.mount(deck, { mode, modes, pdf, labels })`. `?mode=` in the
address picks another mode if `modes` allows it; by default that is every mode but the presenter's.
The file runs from disk without a network.

### Language

Every component says its own words in German and formats numbers and dates with `de-DE`. A
`LocaleProvider` around the app switches both to English (`en-US`):

```tsx
import { LocaleProvider } from "@lanfermann/ui";

<LocaleProvider locale="en">{children}</LocaleProvider>;
```

A label or a `locale` passed to a component still wins. Server-safe parts (`Stat`, `Steps`,
`Callout`, `Link` and the like) follow the provider too, for the words they render as text, for
their default names (`Chip`'s remove key, the `Breadcrumbs`, `Pager` and `CursorPager` landmarks,
the link of an `AnchorHeading`, a `FileThumbStack`) and for the figures of `Bullet` and `Funnel`.
A Server Component that wants a word of its own passes it as before, from `getMessages(locale)`
if it likes. `Shortcut` (and with it a `MenuItem`'s `shortcut` and a `ShortcutList`) writes the
keys of a keyboard that is not Apple's in the provider's language, Strg and Entf or Ctrl and Del,
and names every key in it for assistive tech; ⌘ and the other symbols of an Apple keyboard stay
as they are. It takes a `locale` of its own as well. `Combobox` and `Command` compare what is
typed in the provider's language, and in the machine's without a provider. A chart takes its own
words as `words` (`<BarChart words={{ chart: "Chart" }} />`) where one chart is worded without a
provider, and a `SearchDock` does the same. The typed date fields read and write the format of
the language: 30.11.2026 in German, 11/30/2026 (month first, also 11/30, 11-30-2026 and "11/14 to
11/30") in English, where a date with dots is not read. A time is on the field's own clock in
both (`hourCycle`, 24 hours by default), and what is submitted stays the ISO value. `DateField`,
`DateRangeField` and `TimeField` take `labels` for their validation messages and the sheet's
keys.

### Consent (cookie banner)

`ConsentProvider` asks before anything that stores or reads data in the browser is loaded, keeps
the answer in a first-party cookie (`lf-consent`, no ID), and renders the banner itself. It is a
client component that takes functions, so give it a small client file of its own:

```tsx
// app/consent.tsx
"use client";
import { type ConsentConfig, ConsentProvider } from "@lanfermann/ui";
import { persistConsent } from "./actions";

const config: ConsentConfig = {
  revision: "2026-11-18", // change it when the texts change: everyone is asked again
  categories: [
    {
      id: "medien",
      name: "Externe Medien",
      description: "Zeigt Videos von anderen Anbietern direkt auf der Seite.",
      services: [
        {
          id: "youtube",
          name: "YouTube",
          provider: "Google Ireland Limited, Irland",
          purpose: "Zeigt eingebettete Videos.",
          profiling: true,
          thirdCountry: "USA",
          privacyUrl: "https://policies.google.com/privacy",
        },
      ],
    },
  ],
};

export function Consent({ children }: { children: React.ReactNode }) {
  return (
    <ConsentProvider
      config={config}
      privacyHref="/datenschutz"
      imprintHref="/impressum"
      persist={persistConsent}
    >
      {children}
    </ConsentProvider>
  );
}
```

```ts
// app/actions.ts — optional: Safari keeps a cookie written by script for at most 7 days.
"use server";
import { cookies } from "next/headers";

export async function persistConsent(value: string, maxAge: number) {
  if (value.length > 2048 || !/^[\w%.~-]*$/.test(value)) return;
  (await cookies()).set("lf-consent", decodeURIComponent(value), {
    path: "/",
    maxAge,
    sameSite: "lax",
    secure: true,
    httpOnly: false,
  });
}
```

- Wrap the app in `<Consent>` inside the `isolate` element of the root layout.
- Gate what needs consent: `<ConsentGate service="matomo"><Script … /></ConsentGate>` renders
  only once it is allowed (never on the server); `<ConsentEmbed service="youtube"><iframe …
/></ConsentEmbed>` shows a placeholder that loads nothing until asked. `useConsent()` gives
  `status`, `allows(id)` and the decisions, for code that loads a script itself.
- Put `<ConsentSettingsTrigger />` among the legal links of every page's footer (in a
  `SiteFooter`, with `className={siteFooterLinkClass}` inside a `<li>`).
- `onChange(record, { granted, revoked, initial })` is the place for Google Consent Mode or a
  server-side log; it also runs once on load with a stored answer.
- A Server Component can read the same cookie: `parseConsent(cookie?.value, config)`. Reading
  `cookies()` makes the route dynamic (under Cache Components it needs a `<Suspense>`); the
  banner itself never needs it.
- What the component cannot know, the site states: every service truthfully in `config`, the
  same in its privacy policy, and old configs kept (git history does) as proof of what was asked.
  Revoking deletes the first-party storage a service lists; its cookies on other domains are out
  of reach.

## Decks

A deck is a folder with a `deck.tsx` whose default export is a `<Deck>` element, with `notes`
on each slide for the presenter. `@lanfermann/slides` (`packages/slides`) turns it into one HTML
file that runs from a disk without a network:

```bash
slides check <dir>                    # imports, notes, classes, types, and the layout of every slide
slides dev <dir>                      # the presenter's view on 127.0.0.1, built again on change
slides build <dir> --audience --pdf   # <slug>.html without the notes, and <slug>.pdf
slides build <dir> --presenter        # <slug>.presenter.html, with the notes
slides pack <dir>                     # the source as one JSON file for the hub
```

- A deck imports React, `@lanfermann/ui/slides` and its own files, and nothing else. `check`
  names anything else by file, line and column.
- The file for an audience holds no notes: they are taken out of the source before it is
  compiled, and the finished script is searched for their words. A deck whose notes cannot be
  left out for certain gets no file.
- Every built file carries a policy that lets it load nothing, and the notices of what the
  player contains.
- `check` and `--pdf` draw the deck in the system's Chrome through `playwright-core`; nothing is
  downloaded. `SLIDES_BROWSER` picks another browser.

The format, the rules for notes and pictures, and every code the check prints:
[`packages/slides/docs/deck-format.md`](packages/slides/docs/deck-format.md). The library
behind the commands (`bundleDeck`, `typecheckDeck`, `deckHtml`), which the hub uses as well:
[`packages/slides/README.md`](packages/slides/README.md).

In this repository the tool runs from its source folder after `bun run build`
(`node packages/slides/dist/cli.js check packages/slides/fixtures/sample`), and
`bun run slides:e2e` walks all of it through a browser.

## Adding a component

1. Read `packages/ui/DESIGN.md` and the rule files in `.claude/rules/` (tokens, components,
   motion, visual verification). They are short and they are the conventions.
2. `packages/ui/src/components/<name>/<name>.tsx` — wrap the Base UI part, style with the
   semantic tokens, put `data-slot` on every part. Add `"use client"` when it uses hooks or Base
   UI parts.
3. `<name>.stories.tsx` beside it, and an export in `packages/ui/src/index.ts`. A slide part
   lives in `packages/ui/src/slides/<name>/` instead and is exported from `src/slides/index.ts`
   (`.claude/rules/slides.md`). Give a component its entry in `packages/ui/DESIGN.md` under "What
   exists", its place in the table of matters there, and its name under
   [What is in it](#what-is-in-it) above.
4. Give it a `Keyboard` story with a `play` function for its keyboard path.
5. Look at it: `bun run build-storybook`, then the capture script, on all four grounds, in the
   three engines and at phone width. Then `bun run test:stories` and `bun run visual:check`.

## Conventions

- **Branches:** `stage` is the working branch; `main` is release/tag-only.
- **Releases:** a push to `main` makes release-please open a release PR per package with the
  next version and the changelog, read from the commit messages that touched it. Merging one
  publishes that package to npm from CI, with provenance (`.github/workflows/release.yml`), and
  brings the release commit back to `stage`: a fast-forward, or a `main` → `stage` PR if `stage`
  moved on in the meantime. `@lanfermann/ui` is tagged `vX.Y.Z`, `@lanfermann/slides`
  `slides-vX.Y.Z`.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/), enforced by the
  `commit-msg` hook and the `pr-title` CI check.
- **Linting/format:** staged files are fixed on commit; CI runs lint, typecheck, test, build, the
  Storybook build, the story tests, the deck tool's end-to-end run, the visual check and a spell
  check.

## License

The code is under the [MIT license](LICENSE). The name and the logo are not: see
[TRADEMARK.md](TRADEMARK.md). Issues and pull requests: [CONTRIBUTING.md](CONTRIBUTING.md).
