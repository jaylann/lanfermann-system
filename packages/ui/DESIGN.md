# Lanfermann UI: the design language

How `@lanfermann/ui` looks, moves and reads, and why. This is the reference for anyone (person or
agent) adding or changing a component. Values live in `src/styles/*.css` and
`src/motion/springs.ts`; this file explains the intent behind them and records what was decided.

The brand comes from the **Lanfermann Freelance** kit (tokens v3). That kit was written for slides
and documents and bans shadows and gradients there. This library is its interactive layer and
extends it on purpose; where the two differ, the difference is listed under "Departures from the
kit".

## The idea

**Only what moves casts a shadow.** What is read stays flat. What a hand operates is lit from
above and sits on a shadow, because its shadow says it moves, and the motion proves it. The one
exception is the seam of a website, where one section lies on the next as a plate.

| Matter  | What it is                                              | Treatment                                                                                                                                                                                                        |
| ------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel   | ground and content                                      | Flat. A 2px rule with round ends opens a block, 1px lines divide rows. A website's sections are plates, with a `Seam` between them. On an app's page a block stands on a `Card` instead, named by its `CardBar`. |
| Fitting | anything pressed: buttons, thumbs, segments             | Glossy face, 1px edge, light top edge, soft shadow. Goes down when pressed.                                                                                                                                      |
| Socket  | anything that takes a value: fields, checkboxes, tracks | Let in: a shaded top edge inside and a hairline or rim.                                                                                                                                                          |
| Sheet   | anything temporary: menu, popover, dialog, toast        | Flat face, hairline edge, long shadow. Tooltips and toasts speak on Ink.                                                                                                                                         |

One light, from above, and tinted: edges and contact shadows come from Ink (`19 18 28`), ambient
shadows from Ink mixed toward Indigo (`42 37 82`), never neutral black.

## The direction: Fase

Chosen by Justin on 2026-11-14 from four rendered directions (Beschlag, Fase, Kante, Einlage).
Fase is the Clerk recipe re-cut with the brand's violet light:

- **Faces are glossy.** A soft top-to-bottom gradient on every raised face; the committed
  (primary) button is a dark face lighter than Ink with a faint two-step gloss. The gloss must
  stay subtle: no visible band across a wide button.
- **Edges** are 1px in the fill's own hue (near-black on dark faces, Ink at 12% on white).
- **Light** is a 1px inset highlight on the top edge; dark faces also get a 1px inset shade at
  the bottom.
- **Shadows** are short and soft: a contact shadow plus one ambient layer. Hover lifts the
  ambient layer; press removes both, drops the gloss and adds an inner shade.
- **Text fields** are white with a hairline edge and a faint shadow. Focus is a 1px Indigo edge
  with a 4px Indigo halo at about 18%. Invalid is the same in danger: at rest a 1px danger edge
  alone, and the 4px danger halo comes with the focus, as the Indigo one does. A field's hover
  lightens or tints, never presses: it adds no inner shade, no darker top edge and no grey wash
  over the white socket, and it never shrinks inside its edge. The kit's fields stay as they
  are under the pointer; the quiet keys inside them (a calendar, a clear) take their own wash.
- **Checkbox, radio and switch** are sockets (inner shade, visible edge) that fill with Indigo
  when checked or on.
- **Cards** are softly raised white sheets with a tinted footer strip. What is handled (a
  choice, a prompt to copy) stands on a card cut like a fitting instead: `bevel` (Fase) or
  `gloss` (Glanz).
- **Tabs** are a row of labels with a dot each. A soft grey highlight glides to the current tab
  and its dot closes from ring to filled Indigo disc. A row wider than its place stays one row:
  it scrolls sideways and fades at the side that has more. `TabsPanels` stacks the panels in one
  place, as tall as the tallest, so switching never moves what stands below.
- **Segmented control**: a grey trough with one raised white thumb that glides.

Every recipe lives in `src/styles/depth.css`, per ground. The board to judge a change on is the
story `Patterns/Specimen`.

## Decisions

| Topic                     | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | By, when                                               |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Direction                 | Fase                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-14                                     |
| Corners                   | Controls 8px (small 6, large 10), checkbox 5, sheets and cards 12, dialogs 16. Inner corner = outer − padding. 4px reads as square and is not used.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-14                                     |
| Checked and "on"          | Indigo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-14                                     |
| Field edge                | Hairline with an Indigo focus halo. Faint for low vision; a stronger edge is one recipe change in `depth.css` if that becomes a problem.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | default, accepted                                      |
| Invalid field focus       | An invalid field wears only the 1px danger edge at rest; its 4px danger halo opens with the keyboard's focus, as the Indigo halo does on a valid one (kit#192: the focus could not be seen in an invalid field). The same in a field built as a shell, a code's slots and a docked field with `focusHalo`; a `Select` keeps its focus outline. Chosen over a halo that deepens with the focus and over an Indigo halo on the danger edge (#198).                                                                                                                                                                                                                                                                                                                                                                                                          | Claude, 2026-12-07; settled, #198 A                    |
| Press                     | Scale to 0.98 with the shadow collapsing. No keycap lip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | default, accepted                                      |
| Control size              | **Compact is the default** (32px controls, 15px labels). Size stays a setting: `data-density="comfortable"` on any element gives 36px controls with 16px labels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-11-14                                     |
| Icons                     | Hugeicons free set (`@hugeicons/react` + `@hugeicons/core-free-icons`), the stroke 7.5% of the icon's size (`STROKE_SHARE`: 1.5px at 20, thinner below, heavier above), `currentColor`. No comparison with Phosphor. The 1.5px pinned at every size made small icons heavy and large ones thin; chosen from shares of 6.65, 7 and 7.5% and from curves that grow slower than the size ("the last three always look too thin").                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-13; stroke 2026-12-15                  |
| Status colours            | Full set: danger, warning, success, info, each as text colour, soft wash and solid fill. Always with words and an icon.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-13                                     |
| Animation                 | CSS transitions with spring easings for almost everything; Motion (`motion/react`) only for gestures and content swaps.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Claude, 2026-11-13                                     |
| Feel                      | "Industrial" means crisp edges and bevels on rounded forms, not square corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-13                                     |
| Date picking              | Our calendar everywhere, on a phone too. The browser's date input was built beside it and dropped: it looks different in every browser.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-14                                     |
| Range field steps         | `steps` joins two arrows to a `DateRangeField`, `‹ [ Letzte 7 Tage ] ›`, built from a `ButtonGroup`: one raised fitting, the field a segment of its face with no socket, behind a seam on each side ("the middle should be raised too"). The text's focus is a field's edge and halo around all three, eased on `snap` as every field's halo: chosen over a key's ring around all three, a ring inside the middle, at once and slower. A step moves the range by its own length (days, months; a preset too, a rolling window to the window before) and stops at `min` or `max` keeping the length; the arrow at a limit stays in the Tab order, flat and muted. On a touch screen each arrow reaches 12px outward, to 44px. Words: „Vorheriger Zeitraum“ / „Nächster Zeitraum“, „… Monat“ for one month.                                                 | Justin, 2026-12-15; #303                               |
| Read-only calendar        | A `Calendar` with `readOnly` shows a range that is chosen elsewhere (the windows of a `DateRangeField` with `calendar="preview"`): the shape as ever, the days as text, the month keys still turning. Its words for assistive tech: a month's grid is „November 2026, Vorschau“ ("November 2026, preview"), and a day in the range carries „im Zeitraum“ ("in the range") after its name, not „ausgewählt“, since a window that is only looked at is not chosen.                                                                                                                                                                                                                                                                                                                                                                                          | #277; words Justin, 2026-12-15                         |
| Selection                 | What is chosen in a calendar is one raised shape, filled through and joined over weeks, and it glides to a new selection on the `seat` spring instead of jumping. Confirmed in its last form after the glitches of the first morph were gone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-14                                     |
| Times                     | A time is typed or picked from a list a quarter of an hour apart, which typing narrows; the time the field holds carries the disc. With a date, the times stand under the calendar as small time fields ("Von … bis …") and the sheet stays open until "Fertig". 24 hours by default, 12 with AM and PM on request.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-14                                     |
| Touch                     | Controls keep their size and look under a finger. Whatever is smaller than 44px gets an invisible target of that size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-14                                     |
| Number steppers           | One on each side of the value (− 3 +), the value centred between them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-14                                     |
| Meter fill                | The text colour: a measurement is not a choice. `tone="accent"` makes it Indigo where a view is about that one meter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-14                                     |
| Dragged parts             | A slider's thumb has inertia: it stretches along its way and swings back when it stops, and the fill's cap deforms with it. A progress bar does not.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-14                                     |
| Segmented thumb           | It has weight in both shapes, the square control included (`inertia`, on by default): it reaches for the pointer, its tail comes after it on a trip, it squashes as it lands, and it can be pulled to another segment.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-15                                     |
| Round segmented           | A pill with a mark before each label (`shape="round"`). Its thumb wears the raised Fase, not Clerk's soft cushion, and lies flush in the trough: a pixel inside, so the two outlines are one line. It travels on `settle`; next to `glide` the difference was too small to see.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-15                                     |
| Site chrome               | A navigation menu with panels instead of tab-like links with marks, and a quiet footer in columns instead of one on Indigo: he called the first versions ugly. The ask on Indigo is a block of its own above the footer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-15                                     |
| Code face                 | Blatt: a white sheet with a hairline and no shadow, its header on the well. On Ink it is the black slab, on an Indigo page a deeper Indigo. Chosen over a recessed well (Mulde) and Ink on every ground.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-15                                     |
| Code colours              | Farbig: keywords Indigo, strings green, numbers amber, functions and attributes blue, types teal, tags rose, comments muted. Each hue holds 4.5:1 on every face and on the marked and changed lines. Chosen over Ruhig (one warm hue).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-15                                     |
| Copying code              | The copy symbol gives way to a drawn tick, and the tooltip says „Kopiert". No word appears beside the button. When the browser refuses the clipboard, the code is selected instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-15                                     |
| Closing ask               | `Cta` is the joint (Fuge): a block in a button's recipe with its lower right corner cut away, and the actions seated in the cut on the page's ground. One or two actions, the second quieter; only the buttons are links, never the block. Its tone is the ask (default), the key or the raised face. `CtaMessage` (Brief) is the other form, a letter already begun. The sentence (Satz) and the key (Taste) were dropped for now.                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-15                                     |
| Callout                   | Kante: flat on the page, a 2px edge in its tone on the left, its kind in words and an icon on the first line. Chosen over a washed box like `Alert` (Fläche) and a rule on top (Kopf).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-15                                     |
| Section links             | A link symbol after the heading's last word, shown while the heading is pointed at or the link has the keyboard. Chosen over a `#` in the margin and the whole heading as the link.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-15                                     |
| Current page              | In a `SideNav` the page the reader is on stands on the tint, like an entry of the `NavigationMenu`. Chosen over the mark closed to a disc before it and a 2px Ink rail.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-15                                     |
| Current subpage           | In a `SideNav` the subpage being read takes the hairline in the text colour, as the `TableOfContents` marks its section; its parent stays open without the tint.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-11-16                                     |
| Contents mark             | A hairline runs along a `TableOfContents`; a 2px piece of it in the text colour stands by the section being read and glides to the next. Chosen over a gliding Indigo disc and weight alone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Justin, 2026-11-15                                     |
| Site bar                  | `SiteHeader` floats at every width, like Clerk's: a frosted face (the ground at 85% with a blur) with a light edge and a short shadow, 8px off the window's top and sides, what stands in it on the content's edges. Clerk's graded blur up to the window's edge was tried and dropped: Safari sampled it and painted the status bar white. It replaces the flat panel, because Safari 26 tints its status bar from a bar that touches the top edge.                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-16                                     |
| Phone menu                | Over the whole window on the page's ground, square to it: the bar's top row with the close button where the menu button was, the places in groups (a few large ones, a longer list in two columns of small ones), the next step at its foot. It replaces the sheet from the right, whose rounded corners and short height looked odd against Safari's bars.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-16                                     |
| Ask on a phone            | Below 42rem a `Cta` has no cut: its actions stand inside the block at its foot, one over the other at its full width. The cut left a stub of the block beside the buttons.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-16                                     |
| Long tab rows             | A row of tabs stays one row: it scrolls sideways, its edges fade where more tabs wait, and the current tab is brought into view. Chosen over a second line and over a segmented control on a phone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-16                                     |
| Phone spacing             | Two sections stand 96px apart on a phone (`py-12`), 192px from `sm` up.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-16                                     |
| Section seams             | Zunge: a website's sections lie on each other as plates, every other one on the well (`bg-well`). Between two stands a `Seam`. The plate above has a hairline edge, a shade inside it and a short soft shadow (`depth-seam`). Across the content column its edge dips down as a tongue or rises as a notch, set per seam by hand. It replaces the 2px rule that opened each section. The closing `Cta` gets none. Chosen over the edge alone (Fuge), a 3px thickness under the edge (Kante), a tongue 430px wide, all seams the same way, and plain alternation. A light line on the lower plate (Stufe) did not show on Paper.                                                                                                                                                                                                                           | Justin, 2026-11-16                                     |
| Rule ends                 | Every 2px rule (`Table`, `ParameterList`, `Separator` `rule`) is a straight line with round ends, drawn into the place of a top border (`internal/rule.ts`). It replaces the square ends, and the table's rule that its scrolling box bent down at the corners.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-16                                     |
| Edge fades                | What scrolls inside itself fades at the edge where more waits, never cut hard: code, a row of tabs, a wide table (sideways) and the side columns of a docs page (at their foot, and at the top once scrolled). The fade is 40px and moves on `settle`. A table's rule stays whole above its fading columns. It is one part now: `ScrollFade`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-16                                     |
| Copy page                 | A docs page is handed on as Markdown by a `CopyPage` at the end of the row above its title: one raised fitting with the copy and a chevron. Only the pressed key goes down, confirms a copy with the drawn tick, and its menu repeats the copy with a line ("Als Markdown, für eine KI") and opens the Markdown in a new tab. The line names KI (AI), not a language model.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-16                                     |
| Page openings             | A website's page has no part of its own: the old `PageHeader` fixed one way to open a page, and pages open differently from site to site, so it is a `Heading` with a `Text` under it. The two large sizes of a `Heading` step down one on a phone. An app's page has one: every page of an app opens the same way, so `PageHeader` holds its title, a line and the actions at the right, under the bar that holds the way there.                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-16; app pages 2026-11-21               |
| Bar height                | The `SiteHeader`'s bar is 48px: 8px around a control, as it keeps 8px from the window. It was 56, which he found too tall; he chose 48 over 52.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-16                                     |
| Site pattern              | `Patterns/Site` is a test page for the site parts together, not a template: every site is laid out for itself. Its phone story went.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-16                                     |
| Places by share           | A slider's parts ride in lanes moved by a share of their own width, not by a length worked out from the control's width. A percentage stays one in the computed style, so nothing travels on load or when the slider is resized. As lengths (`100cqw`), Firefox corrected them after its first style pass and the thumb of a full slider glided in from a window's width away.                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin's Firefox, 2026-11-16                           |
| One fade                  | The fade of a scrolling box is one mechanism, `ScrollFade` (and `useScrollEdges` for a box that belongs to another part): a table, the docs columns, code and tabs all use it. He asked for it as a part of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-16                                     |
| Actions together          | `ButtonGroup` is one fitting with several keys, the recipe `CopyPage` had for itself: one face, one edge, one shadow, a seam in the edge's colour. A press moves only the key that was pressed: "When pressing the button group the entire group moves in. Only the pressed button should." Not for choosing a state (`SegmentedControl`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Claude, 2026-11-16; the press Justin's, 2026-11-20     |
| Work in progress          | A line that names work shimmers (`Shimmer`): muted text, a light in the text colour passing through and resting: 2.4s for a pass and its rest, 3em to either side, which he chose from three speeds and three widths. The steps of an assistant are a `Trace`: ring waits, arc works, disc is done, a hairline joins the marks, and a `TraceSummary` stands for the whole. Both marks stay: dots by default, and `marks="symbols"`, where a finished step carries the symbol of its kind; the rail is in both.                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-16                                     |
| Theme switch              | `ThemeSwitch` is the control only, in two forms. He thought of it as a select: that is the default, the choice by symbol and name in one button's room. `variant="segmented"` is three symbols in a round trough, without the round shape's marks: the symbol is the mark, and stands in a circle. It holds the choice and reports it; since dark mode (2026-11-22) `useTheme` wires it to the page.                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-16                                     |
| Changing code             | A line that joins a `CodeBlockLive` opens like a fold ("Aufklappen"): its row opens on `settle` and pushes the lines below down while its text fades in and drops 4px into place. Chosen over a flap that swings down from its top edge and a drawer it slides out of. A changed value keeps both styles: it fades in (the default), or with `changeMotion="glow"` also lights up in the accent for a moment.                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-18                                     |
| Consent look              | A sheet on the page's ground (light or dark with the page), not Ink. Both answers as raised white keys. In the bottom right corner on a wide window. The first layer's legal facts as three short lines, not prose; they cannot be folded away while „Alle akzeptieren“ stands on that layer (DSK, OH Digitale Dienste, Rn. 53 and 119). Chosen from a board of sheet and Ink, white and dark keys, bottom left and bottom centre.                                                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-11-18                                     |
| Consent words             | The draft stands: „Cookies auf dieser Website.“, the intro, the facts, „Die Einwilligung ist freiwillig …“, „Alle ablehnen“, „Alle akzeptieren“, „Einstellungen“, „Auswahl speichern“. Addressed to nobody, as the voice guide asks of a cookie notice.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-18                                     |
| Consent motion            | The card rising in, growing into the settings and back, the third key's words turning over, and the switches flipping before it leaves: confirmed as built, on his iPhone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-18                                     |
| Embed mark                | A placeholder says what waits there with a mark above its title: a play mark for a video, a location pin for a map, drawn flat in a hairline ring, since it is no key („Inhalt laden“ is).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-18                                     |
| Consent way back          | A „Cookie-Einstellungen“ link among the legal links of every footer; no floating button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-18                                     |
| App frame                 | An app's frame is a `Sidebar` beside its pages, inside an `AppShell`. The sidebar is a panel: flat, on the page's ground behind a hairline; `bg-well` as its class makes it a plate of its own, and both are in use. Collapsed it keeps its symbols as a rail (the default) or leaves entirely (`collapse="hidden"`); both stay. On a narrow window it is a drawer from the left.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-18                                     |
| Sidebar tint              | The page one is on stands on the tint, and the tint glides to the next page instead of changing place at once. On a subpage it goes down to the subpage and the page above stays in the text colour; on the rail, where subpages are folded away, the page above wears it. Chosen over the tint staying on the page above with the hairline marking the subpage, as a `SideNav` does: a hairline under an untinted page did not read as selected.                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-18                                     |
| Subpages                  | The subpages of a sidebar entry fold open and shut under it and push what stands below. They never appear or vanish in one frame: that made the tint snap. Each may carry a 14px symbol. Places that are needed now and then wait in a menu beside the sidebar (`SidebarMenu`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-18                                     |
| Folding groups            | A sidebar group folds under its name; its chevron is quiet until the name is pointed at or focused, and stands always on touch. Which groups are folded is the app's, kept in a cookie the server reads, so nothing folds after load (a `localStorage` the kit read after hydration would fold every group on each visit). A folded group over the page being read keeps its name in the text colour and stays folded; on the rail every group shows its symbols. Pending Justin's picks: chevron over the name or the whole group (`reveal`), the rail, the name's colour.                                                                                                                                                                                                                                                                               | Claude, 2026-12-21; picks pending                      |
| Symbols under the pointer | A symbol in a sidebar row only darkens under the pointer, and dips under a press. It does not grow: sizing every symbol up so that something happens was rejected. A motion of its own (`iconMotion`) is for a symbol that has one in it: a gear turns, a sheet is picked up by its corner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-18                                     |
| Command palette           | `Command` opens on `snap`, grown by a fiftieth and without travel; its sheet follows the height of its results; the page behind is dimmed as behind a dialog. Chosen over opening at once, one fixed height and a light scrim.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-18                                     |
| App strings               | The German defaults of the app frame stand as built: „Seitenleiste“ for the sidebar's button, „Befehle“ for the palette, its key hints „Auswählen“, „Bewegen“, „Zurück“ and „Schließen“, and the key names of a `Shortcut` (Strg, Esc, Leertaste, Entf).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-18                                     |
| Chips                     | A `Chip` is a small raised plug by default and flat like a `Badge` with `variant="flat"`; both stay.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-18                                     |
| Loading                   | The shapes of a region that is loading (`Skeleton`) breathe together by default. A passing light and standing still stay as variants (`light`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-18                                     |
| Empty lists               | The symbol of an `Empty` stands in a small tile by default and bare with `variant="bare"`; both stay.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-18                                     |
| Pages of a list           | `Pagination` is numbered by default, the current page on a tint that glides to the next. The compact form („Seite 3 von 12“ and two keys) stays as the variant for a narrow place.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-11-18                                     |
| Selection bar             | An `ActionBar` is a dark sheet by default, on Ink like a toast, and a light one with `ground="paper"`: "it should have both dark and light mode available". Dark on a dark page it was set off by its edge alone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-18                                     |
| List strings              | The German defaults of the list parts stand as built: „ausgewählt“ and „Auswahl aufheben“ in an `ActionBar`, „Seiten“, „Seite 3“, „Seite 3 von 12“, „Vorherige Seite“ and „Nächste Seite“ in a `Pagination`, „Entfernen“ for a chip's key.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-18                                     |
| Code field in a dialog    | An `OtpField` keeps its own width by default and shares the width of its place with `fill`. In a dialog or a narrow card it is filled: at their own size six slots kept half the line empty, and centred they broke the dialog's left edge. Label and hint stay left.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-19                                     |
| Press on a choice card    | A `RadioCard` or `CheckboxCard` keeps its size and answers with its shadow: a little higher under the pointer, down on the page under a press, while its mark dips to 0.92 as a plain `Radio` or `Checkbox` does. The accent edge of the choice eases in on `settle` as the card comes back up, and leaves on `leave`. The whole card going down to the press scale was "way too heavy" and did not fit (0.98 of a wide sheet is ten pixels, with a bounce back), and an edge that changed at once was too hard: "the focus should appear a bit softly". The press scale is for parts the size of a button.                                                                                                                                                                                                                                               | Justin, 2026-11-19; the form kept as built, 2026-12-15 |
| Chips in a field          | The chips of a multi-select are flat like a `Badge` by default, quiet in the socket. The raised plug of a `Chip` stays as `chipVariant="plug"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-19                                     |
| Code slots                | The slots of an `OtpField` are joined by default: a group of three shares one socket, divided by hairlines. One socket per slot stays as `variant="separate"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-19                                     |
| Chosen card               | A chosen `RadioCard` or `CheckboxCard` wears the accent as its edge and closes its mark, as built. The mark alone stays as `chosen="mark"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-19                                     |
| Checkbox card mark        | A `CheckboxCard` carries the checkbox's own box and tick. The ring that closed to a disc, as on a `RadioCard`, was dropped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-19                                     |
| Card radio                | A `RadioCard`'s mark is the radio's socket with the seated disc, as a `CheckboxCard`'s is the checkbox's: the flat 8px ring of a list looked cheaper beside the checkbox card.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-12-15                                     |
| Watermark card            | `variant="watermark"` of `RadioCard` and `CheckboxCard`: no drawn control, the symbol small before the title and 80px large and faint in the bottom corner; chosen, the accent edge, a wash and a heavier title. Picked from three rendered cuts, over a tick badge in the top corner without the small symbol, and over the watermark in the top corner behind the title's end (text over it fell below 4.5:1). 80px over 64px ("a bit bigger") and over 96px, which wrapped a sentence to three lines and reached a long title.                                                                                                                                                                                                                                                                                                                         | Justin, 2026-12-16 (#257)                              |
| Steps                     | Numbered by default; dots stay as `marks="dots"`. The marks are a checkbox's: "the kinda 3d bevel like the checkbox". A finished step is the accent plug with its tick, the current one the socket with the accent as its rim, one ahead the empty socket with its number. The names stand centred under their marks, the line between them has round ends, going on is one movement along the line, and where the steps first show they draw themselves in, nothing there at first.                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-19                                     |
| Upload zone               | A `FileUpload`'s zone shows its symbol in a small tile by default; the words alone stay as `variant="plain"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-19                                     |
| Tile shapes               | Mixed files keep every tile's size: a picture reaching the well's width or height is its own frame (the well's colour, corners and hairline on the picture as drawn, centred), the rest is the tile's surface; one smaller both ways (a 32px favicon) stands at its own size in the middle of the full well, which keeps colour, corners and hairline; no picture, a broken one or a failure keep the whole well. A grid of one shape (deck covers) sets `previewRatio` once (`16 / 9`): the well takes it, every card shorter. A reason is never cut: in a short well the symbol starts its line; where reason and key still do not fit (an 8rem tile, the small grid's 4:3 too), symbol and key stay, and the reason is read out and shown in the kit's `Tooltip` over the whole tile (pointer, or keyboard on tile or key); a touch screen shows none. | Justin, 2026-12-15                                     |
| Input strings             | The German defaults of the app inputs stand as built: „Dateien hierher ziehen“, „Loslassen, um sie hinzuzufügen“, „Dateien auswählen“, „Noch einmal versuchen“, „entfernen“, the states of a file (Wartet, Wird hochgeladen, Hochgeladen, Fehlgeschlagen) and of a step (Erledigt, Aktueller Schritt, Steht aus), „Anzeigen“ and „Verbergen“, „Kopieren“, „Kopiert“, „Markiert“ and „Nicht kopiert“ with their sentences, „Ziffer 2 von 6“, „Ausgewählt“ with the hint sentence of a multi-select, and „„Dringend“ anlegen“.                                                                                                                                                                                                                                                                                                                              | Justin, 2026-11-19                                     |
| The person's words        | In a conversation the person's own message stands at the right on the ground's tint, in the bubble of a `Quote` with its tight corner towards the person. Chosen over a quiet white sheet with a hairline.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-19                                     |
| Send key                  | The keys of a `PromptInput` stand in a row of their own under the text, the paper clip at the left and send at the right, where there is room for more. Chosen over send at the right of the text's last line.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-19                                     |
| Arriving text             | An answer being written fades in a few words at a time, a burst pressed into a quarter of a second. Chosen over a line at a time, once it is full.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-11-19                                     |
| References                | A reference to a source is a small raised number in the accent, as a footnote is set, tight after its sentence. Chosen over the number in a small raised plug on the line.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-19                                     |
| Assistant strings         | The German defaults of the assistant's parts stand as built: „Nachricht an die KI“, „Senden“ and „Anhalten“, „Datei anhängen“, „Anhänge“, „‹Name› entfernen“, the states of an attachment (Wird hochgeladen, Hochgeladen, Fehlgeschlagen), „Gute Antwort“ and „Schlechte Antwort“, „Noch einmal“, „Die Antwort ist abgebrochen.“, „Neueste“, „Unterhaltung“, „Du“ and „KI“, „Quellen“, „Quelle 1: ‹Titel›“ and „öffnet in einem neuen Tab“.                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-19                                     |
| Avatars                   | Round: "I would like avatars to be round". Before, a rounded square. In a stack the cut follows the circle in front, and a presence dot on the edge has its gap cut out of the avatar behind as well.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-19                                     |
| Figures in a row          | Both stay: "both are important". A `StatGroup` is a row with hairlines between the figures; on an app's page it stands in one `Card` (see Cards on an app's page), on the ground under the 2px rule. `variant="cards"` puts each figure on a card of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-19                                     |
| A banner leaving          | A closed `Banner` leaves the way it came in: it rises into the top edge and fades on the spring its room closes on. Before, it faded faster than its room closed, and the page rose into an empty gap.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-19                                     |
| Rolling figures           | A `RollingNumber` comes to rest on `settle`, without bounce, over `seat`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Justin, 2026-11-19                                     |
| Avatar stack              | One avatar lies a quarter over the next (6, 7, 9 and 12px from small to extra large), over a third; the cut between two and around a presence dot is 2px, over 3px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-19                                     |
| Banner place              | A `Banner` is a wash across the full width of the page or its main column, under its top edge, with a faint line at its foot. The strip set into the column with rounded corners was dropped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-19                                     |
| Timeline lead             | Each entry is led by what it is: a person's avatar, the symbol of a system event, the danger mark for a failure, or the plain mark, all in one list ("by kind but also just allowing the normal dots as a kind").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-19                                     |
| Dashboard strings         | The German defaults stand as built: „Hinweis schließen“, the banner's „Hinweis“, „Erledigt“, „Warnung“ and „Fehler“, the presence words „Online“, „Abwesend“ and „Offline“, and a trend's „Gestiegen“, „Gesunken“ and „Unverändert“.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-19                                     |
| Tables in an app          | Karte: on an app's page every block stands on a raised `Card`, named by a `CardBar` (its heading and a way to all of it); a `Table` runs to the card's edges on the close rhythm of the first round's Straff, its column names on the well, no 2px rule, its states `Badge`s with a dot. The first round's list was "too spacey" and "feels off"; of the second, Straff under its rule was "best but ... i dont like the overall layout and feeling. Also with the black bar at the top." Chosen over Offen (on the ground, the heading opens the table) and Leiste (the column names in a rounded band). The pages of a site and the docs keep the ground and the rule.                                                                                                                                                                                  | Justin, 2026-11-19                                     |
| Cards on an app's page    | Gebündelt: in an app's main area a card keeps its edge and its close shade but not the wide soft shadow (`depth-card` under `app-shell-main`), and the figures of a dashboard share one card with hairlines between them: three cards on the dashboard instead of six. Six lifted cards were "super cardy ... super airy ... soft shadows". A card standing alone (a sign-in form, the site, a plan to choose) keeps its lift. Chosen over the soft cards, the crisp edge alone with a card per figure, and only the list on a card.                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-19                                     |
| Card shadow               | A card's wide soft layer reaches 6px down with a 16px blur (too spread out at 12px and 28px). Chosen over that and over 3px and 8px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-20                                     |
| Bevelled card             | A card that is handled is cut like a fitting, the Clerk-like card: `variant="bevel"` (Fase: crisp edge, top light, 1px lip, short shadow) and `variant="gloss"` (Glanz: the same with a face that shines and darkens toward its foot). "Keep both fase and glanz"; Fase is the default bevel. A 2px lip (Lippe) was dropped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Justin, 2026-11-20; Fase as the default Claude's       |
| Choice cards              | `RadioCard` and `CheckboxCard` stand on the bevel. Under the pointer a soft light follows the pointer across the face; nothing lifts and no shadow grows (a wide shadow rising was "odd"). Chosen over a firmer edge and a 1px lift.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-20                                     |
| Action bar cut            | The `ActionBar` is a key that floats (`depth-dock`): a key's face, edge, light and lip over a long, wide shadow, "floating but still a machined piece". Chosen over a shorter and a wider float and over the flat sheet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-20                                     |
| Cut file names            | A long name is cut in its middle with an ellipsis, as a file manager does: „Angebot-Ko…bst.pdf“. Chosen over a cut at its end and over the fade before the extension, which "looks odd". Chips may be flat (`chipVariant="flat"`); the plug stays the default, also in a prompt. The kind symbols of a chip have no letters: at 14px „PDF“ and „XLS“ ran together ("too thick, they kinda explode").                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-20                                     |
| Chosen rows               | No list keeps a column on the left for its mark ("i find myself hating the left space"). His rule: where nothing stands at a row's right, the disc (one choice) or the tick (on or off) stands there; where a detail does, the chosen row stands on the tint, and chosen rows that touch join into one shape with only the outer corners round, easing as they join. Chosen over the tick after the detail in every row, the tint everywhere and the label in the accent.                                                                                                                                                                                                                                                                                                                                                                                 | Justin, 2026-11-20                                     |
| Unread mark               | An unread record of a `DatabaseView` is told by its title's weight (medium; a read one regular) and a 6px dot in the accent. In a row the dot has a place of its own before the symbol and the checkbox, kept empty beside read ones. On a card it stands in the title's line before the title, 6px to it as in a row, on the first line's middle where the title wraps: an unread card's title stands in, a read one's keeps the card's edge ("the dot stands in the title's line before the title", chosen over hanging it in the card's padding). „Ungelesen“ for assistive tech, once. Not by colour alone, and not in the symbol's place, where the checkbox would hide it while records are chosen.                                                                                                                                                 | Justin, 2026-12-15                                     |
| Row quick keys            | A `DatabaseView` row shows the page's one or two most frequent actions (`rowActions`) as quiet icon keys right before its ⋯ key, under the pointer, on keyboard focus and while one of its menus is open. As Gmail's, they keep no column: they lie over the end of what stands before ⋯ (the date, or what a narrow list shows last), which fades out under them by a mask, never cut, on any ground, wash or tint. No cell moves. They stay the first entries of the record's menus, with their letter (a phone shows no keys); cards keep them in the menu only. Claude's: the fade's 2.5rem, the date leaving before the keys come (`snap`), keys for the record's menus but not a value's popup.                                                                                                                                                     | Justin, 2026-12-15; fade depth, timing Claude's        |
| Symbols in lists          | A menu row can carry a 16px symbol (`icon`) that darkens with the row; a page of a `NavigationMenu` panel its symbol in a raised 36px tile with an 18px symbol, as in Clerk's menus, and the `CopyPage` menu the same tile. Chosen over a flat tile and over 32px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-11-20                                     |
| Keys under an answer      | The chosen thumb has no grey square, it is drawn in the text colour; a thumb taken back tilts back and settles; the retry arrow turns a little under the pointer and once round when pressed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-20                                     |
| Code halo                 | The halo of an `OtpField` is one rounded piece that glides to the next slot on `snap` ("any way to make the focus on the otp more smooth?"). Chosen over `glide` and over standing on the next slot at once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Justin, 2026-11-20                                     |
| Toolbar names             | A symbol key in a `Toolbar` says its name and its shortcut in a tooltip, and its neighbours open at once after the first ("toolbar should have tooltips"). The keys under an answer share one wait the same way.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-11-20                                     |
| View editing              | Views are made in the browser from a small popover on the switch's „+“, not a dialog: a name selected for typing over, the layout as a `SegmentedControl` with symbols, a grouping only for a board, „Anlegen“; Enter sends it. A view's ⋯ takes its symbol's place under the pointer instead of standing after its name, so no segment widens and the thumb stays put. In a card's bar the views are a `SectionSelect` in the corner, „Neue Ansicht“ at its list's foot, and the view's own rows at the foot of „Ansicht“. Not taken: inline renaming in the segment (an input inside its button), menus on the corner list's rows.                                                                                                                                                                                                                      | Justin, 2026-12-15                                     |
| Rolling change            | The amount of a `StatChange` rolls like its figure, across zero too ("maybe here should the percentage also animate?").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-20                                     |
| Accordion                 | Lasche: the row under the pointer takes the wash 2px inside its lines, and the lines on its two sides step aside, so none runs on past the wash's corners. An open row rests unmarked; pointed at, its question's wash squares its lower corners and runs on at half strength behind the answer. A hairline opens the block, not the 2px rule ("the bold black bar"). `quiet` (Linie) stays: no wash, only the chevron answers. The old wash stood a pixel short of lines that ran past its corners and floated over an open answer. Chosen over Fach (the open answer in a well, its question the lid).                                                                                                                                                                                                                                                  | Justin, 2026-11-20                                     |
| Button resize             | A `Button` whose label changes while it is on screen takes `resize`: it eases to the new width on `glide` (no bounce, which would cut into the label) and what stands beside it moves along. The label stays centred and is uncovered from the middle out, its edges fading in the button's padding rather than cut. Off by default, as the `CopyPill`'s words are the only other width that eases.                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-21                                     |
| Button word change        | The words of a `Button` with `resize` change smoothly as well, three ways on the board „Word change“ (an internal switch, no prop): letters (default), where each run both labels share travels to its new place with the width as one piece and the new words ride along as they fade in; a cross-fade in which the new words rise 4px into place; a blur cross-fade. Letters by the frames: what both share stays readable, where the rise shows two words over each other and the blur none for a moment. Reduced motion, and scripts shaped by their neighbours: a plain cross-fade. Open pick: letters, rise, blur.                                                                                                                                                                                                                                  | Claude, 2026-12-15; pending Justin                     |
| Chart line                | A single series is drawn in the text colour (Tinte), as a `Meter` measures; `tone="accent"` makes it Indigo for the one chart a view is about. Chosen over Indigo by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-20                                     |
| Chart wash                | The area under a line fades towards the baseline (Verlauf). The even wash (`wash="flat"`) and no area (`variant="line"`) stay: "Verlauf as default. Gleichmäßig and ohne as options".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-20                                     |
| Chart curve               | A line bends through its points without overshooting them (monotone, Weich); straight segments stay as `curve="linear"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-20                                     |
| Reading a chart           | On a dashboard both say the value under the pointer: the figure above rolls to it (`onActiveChange` into a `RollingNumber`) and the readout at the crosshair names the moment and every series. The figure alone (`readout={false}`) and the readout alone stay.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-11-20                                     |
| Chart pointer             | A flat dot with a 2px ring of the ground and a hairline find the moment. A soft band as wide as one point (`crosshair="band"`) stays for points that stand for a stretch of time: "punkt and band makes sense in some contexts". The raised knob was dropped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-20                                     |
| Ranked bars               | All three `BarList` bars stay, each for its place: a wash behind the name (Lasur, the default), a thin bar under name and value (Strich), a `Meter`'s trough (Rinne); the share is a prop. A wash has even 6px corners at both ends, and under the pointer the rest of its row lights flush with it; a thin bar is round at both ends.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-20                                     |
| Series colours            | Gedreht: Indigo, then teal, amber, blue, green and magenta at the accent's lightness and chroma, in an order chosen by search and checked for colour-blind readers (`chart.css`). Chosen over the code colours (Farbig) and Indigo with greys (Ruhig).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-11-20                                     |
| Chart draw-in             | A chart draws itself in where it first shows: lines are uncovered from left to right, the bars of a list grow one after the other. `drawIn={false}` turns it off. Chosen over standing still.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-20                                     |
| Tracker green             | A good day is the success fill at 80%, a disturbance and an outage at full strength: the news is the exception. Full green was a heavy slab, 70% read greyish. Keeps 3:1 on Paper and Ink.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-21                                     |
| Heatmap hue               | The steps run from the empty trough to Indigo, so "nothing" and "a little" differ by hue; `tone="neutral"` runs to the text colour where Indigo is spent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Justin, 2026-11-21                                     |
| Column colour             | Both stay as themes: a single series of columns takes the text colour like a line by default, `tone="accent"` makes it Indigo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-21                                     |
| Chart words               | The default words stay: „In Ordnung“, „Gestört“, „Ausgefallen“, „Keine Daten“ (Tracker), „Weniger“ / „Mehr“ (Heatmap), „vom Schritt davor“ / „vom ersten Schritt“ (Funnel), „von … · … vom Ziel“ (Bullet), „Veränderung“, „Stand“, „Summe“ (Waterfall); each chart takes its own through props.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-21                                     |
| Axis on new data          | A value axis is as wide as its widest label; when new data changes the labels, its column eases to the new width on `settle` and the plot with it, instead of the chart jumping sideways. Its lines are kept by their place in the order: each glides to its new height and its number rolls (`RollingNumber`); a line the new range has no place for fades where it stood, one it adds fades in where it belongs.                                                                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-11-21                                     |
| Readout swap              | Where a chart reads separate things in turn (a change of status along a `Tracker`, the columns of a `BarChart`, the steps of a `Waterfall`), the readout swaps its content as a `NavigationMenu` swaps its own: from the side the reader goes to, 70ms after the old one starts to leave, the sheet easing to its new size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-21                                     |
| Waterfall colours         | A gain in the success colour and a loss in the danger colour, since a step of a result means good or bad (`colors="status"`); `colors="quiet"` keeps gains in the text colour and losses in the muted grey, as the option for a page where status colours are spent. Totals follow `tone`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-11-21                                     |
| Waterfall joins           | A hairline from the side of one column to the side of the next, meeting both at square corners, so the steps read as one staircase ("Stufe"). A line from centre to centre over the round corners looked sloppy; a gap bridge and no line at all were the other options.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-21                                     |
| Tracker without data      | A cell without data is a faint wash of the text colour (`bg-fg/10`), a placeholder a little lighter than any ground. The sunken trough read as holes on Ink; an outline was busy in a 90-day strip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-21                                     |
| App page opening          | `PageHeader`: the title (24px in an `AppShell`, 36px on a page without one), a muted line 4px under it, the actions at the right on the line of the last words, and under the words once the header is narrower than 36rem. A state may stand after the title as a `Badge`. Nothing above the title: the bar holds the way there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-12-15                                     |
| Range presets             | A `DateRangeField` offers ranges taken with one press (`presets`, `lastDays`): a column at the left of the calendar behind a hairline (above it on a phone), the disc by the one the range is, and the field names it („Letzte 28 Tage“). Chosen over a row of quiet keys above the calendar, which wrapped, and over the two dates in the field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-21                                     |
| Month ranges              | A `DateRangeField` with `granularity="month"` picks whole months from a year's grid: four to a row, as wide as a month of days, rows as tall as a day; the calendar's cells, this month in the ring, the range one raised shape that glides. One press takes a month, a second the range (`singleMonth`: one). A month the limits only cut stays choosable. The field writes „Sept. – Nov. 2026“, the year once within one year and both across years („Nov. 2026 – Jan. 2027“). `calendar={false}` shows the presets alone, as wide as the field („Liste öffnen“).                                                                                                                                                                                                                                                                                       | Justin, 2026-12-15                                     |
| Stored secret             | A secret the server keeps shows as a `SecretField` hides one, with the end kept instead of the start: a lock, „••••••••4f2a“ in mono; assistive tech hears „Gesetzt, endet auf 4f2a“. „Ersetzen“ turns the field empty for a new one, behind discs the eye shows. Chosen over the words „Gesetzt, endet auf …4f2a“.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-21                                     |
| Relative times            | „gerade eben“, minutes, hours within the day, then the days of the calendar („gestern“, „vor 3 Tagen“), and the date from a week on, as a `Timeline` writes it. It changes without motion and has no tooltip; where the exact moment matters, the page writes it out.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Claude, 2026-11-21                                     |
| Page strings              | The German defaults stand as built: „Letzte 7 Tage“ (28, 90), „Schnellauswahl“ for the presets, „Gesetzt, endet auf …“, „Ersetzen“ and „Abbrechen“, „gerade eben“ and „gleich“, and a relative time in lower case also where it starts a table cell („gestern“, „vor 4 Minuten“).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-21                                     |
| Locale                    | A `LocaleProvider` (`de` or `en`) switches every default word and the tag numbers and dates are formatted with (`de-DE`, `en-US`). A label or `locale` prop still wins, and without a provider everything is German as recorded in the rows above. The words are in `src/locale/messages.ts`, one namespace per component, American English in the register of the German. A server-safe part says a default word through a client leaf (`Localized`), and a name that was an attribute through a hidden element it points to (see "Locale, plain parts"); a Server Component can still pass a word from `getMessages(locale)`. The typed date fields read each language's own format (see "Dates in English"). The calendar's week starts on Monday in both. The English wording stands as built (Justin, 2026-11-28).                                   |
| Dark mode                 | A mode beside the grounds: `data-mode="dark"` on `<html>` turns every ground into its dark counterpart, so a quote, a tooltip or an ask on a dark page is dark too. "As the system says" by default; `ThemeScript` resolves it before the first paint and `useTheme` keeps the reader's choice.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-22                                     |
| Dark page                 | A step above the kit's Ink (`#1c1b26`), so the page reads as a room and not as a void. Chosen over Ink (`#13121c`) and over a deeper, almost black one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-22                                     |
| Voice in the dark         | Tooltips, toasts, readouts and the action bar speak as the page does in dark mode: a sheet of the page, set off by its edge and shadow (Gleich). Chosen over Ink lifted a step (Gehoben) and over Ink turned light (Umgekehrt).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-22                                     |
| Tint in the dark          | Barely tinted (`#1c1a29`, Leise). Chosen over a visible violet wash (Violett).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-22                                     |
| Indigo in the dark        | Deeper (`#4a3eb4`), so the ask does not glare beside the dark page. Chosen over Indigo as in light.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-22                                     |
| Turning dark              | The old page fades into the new one on `settle` (a view transition; at once under reduced motion or where the browser has none). Chosen over turning at once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-22                                     |
| Knob in the dark          | The knob of a switch and a slider stays light with its lip in both states on a dark ground (Hell). A dark knob on the lavender track read as a hole. Turned down: a light knob without the lip, troughs lifted above the page (Licht), and a dark raised knob in the Fase cut.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-22                                     |
| Depth in the dark         | The Fase cut stays: a near-black edge, a light along the top, a gloss. Everything that stands on the page wears the buttons' edge: the site's bar (with a button's gloss, as its face is the page's), cards, bevelled and glossy cards and the key's `Cta` block, where a light ring had read as an outlined box. The same on Ink and on Indigo in both modes, whose cards and bar had the same light ring. Turned down: Clerk's dark (a faint light edge, a weaker top light, no lip) and a flat one (one light hairline and a short shadow).                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-22                                     |
| Dark, refined             | After two reviews of every story in both modes, where Ink's values did not carry a whole dark app: disabled sinks below the field; the quiet surface (a flat chip, an icon's tile) rises a step above the card, and the site's floor lies a step below the page (`floor`); danger fills a red with weight (`#e45a62`), so an outage reads louder than a disturbance; an avatar is a lifted grey; a `Cta` in the ask's tone takes the deeper Indigo and in the key's tone a plate of Ink with a light of its own; an empty heatmap day and a group's +N are a placeholder a shade above the page; what a calendar holds chosen is a deeper lavender (`selection`); the 2px rule is the body colour; sheet shadows and the scrim are lighter. Light keeps every value. Chosen rows, statuses and code lines: their first washes, twice as loud as in light. | Justin, 2026-12-15 for washes, danger, surfaces, Cta   |
| File tile face            | A `FileTile` stands on a bevelled card (Fase), a part that is handled; chosen it wears the accent edge. Chosen over the picture flat on the well with the chosen tile on the tint.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-11-23                                     |
| File tile mark            | The mark of a file tile (the checkbox's socket, plug and tick) stands at the top left over the picture. Chosen over the mark before the name in place of the kind's symbol.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-23                                     |
| Folders among files       | A folder is a compact row one line high in the files' columns, its symbol before its name, the mark taking the symbol's place. Chosen over a folder as large as a file's tile.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-11-23                                     |
| Drop plate                | While files hang over a `FileDropArea`, the plate that says where they go („In building-gbar ablegen“, a folder's own label over a folder) stands in the middle of the area, a raised plate. Chosen over a bar along the area's foot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-23                                     |
| See-through pictures      | A picture that may be see-through (PNG, WebP, SVG, GIF, AVIF, icon; not JPEG) lies on a quiet checker (`checker`, `src/styles/checker.css`) in a `FileTile` and a `MediaPreview`: two tones of the well, the second the ground's text colour as a faint wash (8%, 7% in the dark), squares of 8px. A black logo vanished on the dark well and a white one on the light well, and both variants of a logo (`x.svg`, `x_dark.svg`) are kept side by side, so no fixed background serves. Decided, not a switch. It lies behind the drawn picture only: it is the background of the picture's own box, contained in the well and never larger than the picture's own size, so the well beside it stays plain. Across the whole well (the first version, the same day) it put stripes beside every opaque square badge in a wide tile.                        | Justin, 2026-11-23                                     |
| Secret's own key          | A `StoredSecretField` with `saveLabel` saves itself, the hub's layout taken over: the Save key stands beside the field once something is typed, and the field's edge glides aside to make room for it (`glide`) while the key fades in and seats (`seat`); cleared, the key fades and its room closes. Saving spins in the key at its width; through, the key draws the tick, holds it 900ms, then leaves while the field turns back to the stored secret with its new ending. A refused save leaves the key and what was typed. The tick in the key was chosen over the tick in place of the lock.                                                                                                                                                                                                                                                       | Justin, 2026-11-23                                     |
| No way back in the field  | While a new secret is typed the field has no key of its own: „Abbrechen“ in it was dropped („never while typing“), so the row holds the discs, the eye and Save. Escape, or leaving the field while it is empty, brings the stored one back; the focus stays where the reader put it. Typed text is never thrown away by leaving.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-23                                     |
| Busy and done             | A `Button`'s label and its spinner cross-fade both ways: the label sinks away (0.92, `snap`) as the spinner seats in (`settle`), and when the work ends the spinner fades and the label seats back with the release bounce, instead of being cut. `done` draws the copy tick in the label's place for a moment. For every button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Justin, 2026-11-23                                     |
| Renaming in place         | An `EditableName` is seamless: no edge and no halo of its own, so renaming a chosen tile shows one ring, the tile's, and typing reads as typing into the tile ("too many focus rings. Keep only the outer"). A refused name is underlined in danger under its reason.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-24                                     |
| Toast keys                | A toast's key ("Rückgängig") and its cross stand in the middle of its height, not at its top, where "it looks odd".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-11-24                                     |
| Search keys give way      | A `SearchField`'s keys and its clearing cross cross-fade where they stand, as „Busy and done“ has it, instead of swapping: "fade out smoothly and animate into the x instead of just instantly swapping".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Justin, 2026-11-24                                     |
| Details beside a choice   | A `DetailPane` opens only with a choice and pushes the content narrower (chosen over a sheet laid over the content's edge): a pane that is always there is "pretty useless" while nothing is chosen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-11-24                                     |
| Segmented edge            | A `SegmentedControl`'s trough keeps its edge outside its box (`depth-trough-control`), as a field and a key do, so beside a search field of the same height it stands as tall to the eye; inside, it stood 2px shorter and "feels a bit uneven".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-11-24                                     |
| Marks in a list           | In a list of files the row's picture turns into the selection's mark when pointed at, and every row shows its mark while anything is chosen (`FileThumb`), as the tiles of a grid do.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-24                                     |
| Reflow of tiles           | A `ReflowGrid`'s tiles move on `settle`, with the grid's height, and a tile that leaves sinks a little and fades on `leave`, as the hub's pinned tiles did. Chosen over the moves on `glide` (as a `FileGrid`) and an exit that only fades.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-28                                     |
| Dock with the caret       | A docked `PromptInput` does not change with the caret in it: the caret says it. `focusHalo` gives it the accent's edge and a field's halo over its float, as a field has; a file hanging over it wears them either way. Chosen over the halo by default and over the edge without the halo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Justin, 2026-11-28                                     |
| Chosen stat tab           | The chosen figure of a `StatTabsList` stands on the tabs' soft highlight with its mark closed. Chosen over a raised key and over a line in the accent under it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-11-28                                     |
| Toasts over a dock        | A toast stands 12px above a bar docked at the window's foot, and only when the bar reaches under the toasts' column; beside a narrow bar it stays in its corner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-12-15                                     |
| Sticky pane               | A `StickyDetailPane` stands 1.5rem under the app's bar, the page's own gutter, so a pane at the top of a page does not move before it sticks (the hub's copy stood 1rem under it).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-12-15                                     |
| Tree rows                 | In a `SideNavTree` the count gives way to the row's `⋯` under the pointer and with the keyboard in the row; on a touch screen both show. The tint of the open place does not glide.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-12-15                                     |
| Axis decimals             | Each label of a value axis shows only the decimals it needs („0,5 $“ beside „0,25 $“), not all the same count („0,50 $“). The padded form is one constant in `internal/chart/format.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-11-28                                     |
| Values in bands           | A `format` of bands (`ChartNumberFormat` on `BarChart`, `BarList` and `SegmentedBar`) writes each value in the first band above its size („0,000001 $“ beside „1,50 $“), and a stack's nought test uses the same writer. The value axis takes the last band's options with only the decimals its lines need: the caller's fraction and significant digits are for a value read alone, never for a line, so the axis of those costs reads „0 $, 1 $, 2 $“ (hub#1432).                                                                                                                                                                                                                                                                                                                                                                                      | Claude, 2026-12-16                                     |
| Axis of counts            | A chart of whole numbers (`integer`, on where `format` writes no decimals and is no percent) marks its value axis in whole numbers only: one apart at the least, so a quiet minute's top of 1 reads 0 and 1, not quarters. A quarter step stays only where it is whole (25, 250); where it would not be, the step goes on to 5 rather than down to 2 (a top of 10 reads 0, 5, 10). Both stay: a caller sets the step itself with `step` on a `BarChart` or a `TimeSeriesChart` (`step={0.5}`, `step={2}`), its lines on multiples of it from the axis' floor to a top rounded up to one. A step not above zero, or one with lines under 24px apart, is ignored.                                                                                                                                                                                           | Justin, 2026-12-03                                     |
| Chart lone point          | A value no line reaches (the one month with a figure, a value between two gaps) is a small disc of the series' colour, 6px across and without a ring, uncovered by the draw-in with the lines. Where the pointer stands on it (pointer, finger or keys) it grows into the pointer's flat dot with its 2px ring of the ground: scaled from 0.6 on `snap` as its ring fades in, and back on `leave`; under reduced motion it changes size at once. Without it the line drew such a value only as wide as itself, or not at all. Chosen over the pointer's dot at rest.                                                                                                                                                                                                                                                                                      | Justin, 2026-12-03                                     |
| Chart markers             | Markers on a `TimeSeriesChart` (`markers`, #383) are calm: a hairline in the marker's ink at half strength across the plot, under the lines, and a flag 10px above it, in a 20px strip only a chart with markers keeps: a disc 8px across for one, a pill with the count for several on one point, each with a 2px ring of the ground. A span is a wash of 7% of its ink, half a step past its first and last point, flagged where it starts. `quiet` is a hollow flag, a hairline at a quarter and a 4% wash. The ink is the muted text colour, or `tone`. The readout lists them under the values. Picked unattended (stories Marker to Readout over a marker).                                                                                                                                                                                         | Claude, 2026-12-18; pending Justin                     |
| Chart run still counted   | `incomplete` on a `TimeSeriesChart` dashes a run, not only today's stretch: from a moment (`{ from }`) or the last few points (`{ last }`), the line into the first point still being counted and on to the end takes the dots of today's stretch (`1 5`), in the series' own colour, its wash under it as under the solid line, so an estimate stays the same measure, one line. A point is still counted where its stretch (the markers' calendar) ends after the moment. Every line is dashed there, a comparison too, unless its series keeps out of the run (the next row). Chosen over the hub's second series in a colour of its own, which lost the wash (hub#1653).                                                                                                                                                                              | Claude, 2026-12-19; pending Justin                     |
| Series out of the run     | A series of a `TimeSeriesChart` may say for itself what is still counted (`incomplete` on the series, in the chart's forms), and that wins over the chart's: `false` keeps its line solid where the chart dashes the others, a run of its own (`{ from }`, `{ last }`, `true`) is dashed instead of the chart's, and a series that says nothing takes the chart's run. So a period before, which holds no estimate, stays solid beside this period's estimated days (story Incomplete on chosen series). Chosen over a comparison kept solid by itself, which would change what `incomplete` already drew, and over a list of the series the chart's run covers (hub#1679).                                                                                                                                                                               | Justin, 2026-12-19                                     |
| Choosing a point          | A `TimeSeriesChart` with `onPointClick` shows the hand over its plot, and a click, a tap or Enter names the point (with its markers); the kit draws nothing for the chosen point, the caller shows it (a heading, a key to add a milestone). A tap's readout still goes when the finger lifts, and its click names the point the finger stood on. Enter follows a point's only link, and chooses any other point. Chosen over a point the chart holds with its readout, which would need a look of its own (hub#1659).                                                                                                                                                                                                                                                                                                                                    | Claude, 2026-12-19; pending Justin                     |
| Path in a command         | A `Command` entry's `prefix` gives way first in a narrow row, cut at its end with an ellipsis as text usually is („Bewerbungen / Che… Zweitgespräch“). Chosen over a prefix that keeps its end and fades out at its start, which was built and dropped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-11-28                                     |
| Waiting in a question     | While a `ConfirmDialog`'s action runs, its danger key shows the spinner and the way back is off: flat, in the disabled text colour, still focusable, in its place. Escape and the way back are refused until the action ends, so nothing is left half done. Not taken: a way back that looks pressable and does nothing, and one that leaves while the action runs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-12-15                                     |
| Disabled segment          | A segment of a `SegmentedControl` that cannot be chosen keeps its place and box and fades as a whole: its label, in the text colour, and a round segment's mark stand at `--lf-segment-fade`, on the trough and in the thumb as it passes. Neither answers the pointer or a press. The one exception to the kit's no-opacity rule for disabled parts. The fade is per ground, the faintest at which the label reads 3:1 on the trough and in the thumb (WCAG exempts disabled controls), so it shows on every ground: Paper 47% (3.07:1; at rest 4.59), Tint 48% (3.07; 4.66), Ink 35% (3.09; 8.48), Indigo 66% (4.44; 6.36), dark 36 to 37% (3.3; 8.1 to 8.3), dark Indigo 55% (4.31; 7.95). Forced colours: `GrayText`. Not taken: the label alone in `text-on-disabled`.                                                                               | Justin, 2026-12-15; values: 3:1 floor                  |
| New default words         | „Unterordner“ names a `SideNavTree`'s chevron, „Bitte wählen“ is a `SelectField`'s placeholder, and the picture under a drag still says „3 Dateien“ unless a page gives its own word.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-11-28                                     |
| Destructive rows          | A menu row that destroys something has `tone="danger"`: its words and symbol in the danger colour, and the danger wash as its highlight under the pointer and from the keyboard. It stands last, under a line. A disabled one is grey like any other. `Menu` and `ContextMenu` share the row.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Keys in menus             | A menu row that does what keys on the page do shows them at its end (`shortcut`): the caps of a `Shortcut`, 24px after the words, muted and darkening with the highlight as the symbol does, flat and grey on a disabled row, in the danger colour in a danger row (`tone="danger"`, `remove`) like its words and symbol, and left out on a touch screen. Only rows that act carry them (`MenuItem`, `MenuLinkItem`): a checkbox or radio row keeps its mark at the end, where keys would make a third column. Not taken: bare symbols without caps as in macOS menus, and caps in their own colour in a danger row.                                                                                                                                                                                                                                      | Justin, 2026-12-15                                     |
| Shortcut sheet            | A `ShortcutList` lists a page's keys in groups: the group's name as a small muted label (a menu's group label), then a row per action, its words at the left and its keys at the right, hairlines between the rows and no 2px rule. Keys that do the same stand side by side with „oder“ between them. The page puts the list into a `Dialog` of its own. Not taken: the hub's 16px semibold group headings.                                                                                                                                                                                                                                                                                                                                                                                                                                              | Justin, 2026-12-15                                     |
| Keys behind overlays      | `useShortcut` and `useShortcuts` rest while a dialog, an alert dialog, a menu or the list of a select holds the focus, commands too: the key for the folder above must not leave it behind a question; before, they rested in a field only. A part that stands in a dialog itself names an element as `owner` and keeps its keys there; `restIn` chooses the overlays. The palette's shortcut still answers everywhere, and the sidebar's closes its drawer from inside it. Not taken: command keys that answer behind an overlay.                                                                                                                                                                                                                                                                                                                        | Justin, 2026-12-15                                     |
| Shortcut words            | On an English page the keys of a keyboard that is not Apple's read Ctrl, Alt, Del, Esc and Space, and are read out as Control, Shift, Enter, Backspace, Up arrow and so on; the German names stand as before. „oder“ (or) joins keys that do the same in a `ShortcutList`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-12-15                                     |
| Links that leave          | `Link external` opens a new tab without a referrer and carries an arrow that points out after its last word. The arrow is whole at rest (it is a fact about the link, not an invitation) and moves a pixel on its way out when pointed at; a word joiner keeps it on the last word's line and the underline ends with the words. The first draft, `ActionArrow`'s chevron that grows a shaft, read as a stray corner beside small text.                                                                                                                                                                                                                                                                                                                                                                                                                   | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Overlay edges             | The body of a `Dialog` or `Drawer` is one more box that scrolls inside itself, so it fades as they do, but shorter: 1.5rem at the edge where more waits, nothing at rest (Justin, 2026-11-28, picked from 40, 32 and 24px; every other fade keeps 40px). `fade={false}` is for a body that must never be masked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Row link                  | A row's name as a link (`linkVariants({ variant: "row" })`, `Link variant="row"`) is in the text colour and underlined only under the pointer or the keyboard; the underline fades in as a breadcrumb's does. It keeps to one line, as wide as its words, and is cut with an ellipsis where its cell ends. Every other link stays underlined. Taken from the hub's `RowLink` (hub#963). On a touch screen 12px of padding above and below, inside the cut and taken back by a negative margin, make it a 44px target.                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-12-15                                     |
| Where text breaks         | `BreakAt` adds places to wrap: after an address's slashes, after an id's dots and underscores (the hub's queue ids have both); the places the browser finds itself, such as after a hyphen, stay. It does not hyphenate. A piece longer than a whole line breaks inside itself where its box has a width set from outside (a fixed width, or `min-w-0` on a flex or grid item); elsewhere the box grows to it.                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-12-15                                     |
| Cursor pager              | `CursorPager`, for a list paged by a token: „Erste Seite“ and „Nächste Seite“ as two small keys with arrows, like a `Pagination`'s arrows, at the end of the line under the list, the way back first. A key that leads nowhere is left out, and with neither nothing is drawn. Taken from the hub's copy (hub#964). Claude's, pending Justin: the keys as `buttonVariants` secondary and small on links, not a `ButtonGroup`'s icon keys, and the arrow before the words back and after them on. Not taken: two Indigo text links in the small size.                                                                                                                                                                                                                                                                                                      | Justin, 2026-12-15; details pending Justin             |
| Light scope               | A region may fix its own mode: `<Ground mode="light">` stays light on a dark page (and `mode="dark"` dark on a light one), for showing both modes at once. It is the one exception to "dark mode turns every ground"; every light token block answers to it, and a popup opened inside carries it. One level only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Loading files             | A file tile that is still loading lies on the tile's face without its shadow (`face="flat"`), its shapes where the picture, the name and the facts will stand: nothing can be handled yet, and only what moves casts a shadow (Justin, 2026-11-28, chosen over the bare shapes, which stay as `face="none"`). A folder loads in whole rows of the grid's own columns. A loading table is a shape only: no region, no name, no stop for Tab.                                                                                                                                                                                                                                                                                                                                                                                                               | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Compact figures           | `StatGroup variant="compact"`, for a pane or a drawer where a row would stack its figures: each figure on the well (`bg-well`, 10px corners, 12px by 10px inside, 8px apart), two to a row (`--stat-columns`), the figure at 20px instead of 24. The label stays at 13.5px, as on every figure: the hub's copy had 12px, which the type scale keeps for legal lines. In these narrow tiles a long label or a value in words wraps instead of being cut or running out; a figure that needs the whole row takes `col-span-2`. A `StatLabel` may carry a `mark` on its first line.                                                                                                                                                                                                                                                                          | Justin, 2026-12-15                                     |
| Loading figure            | `StatValue loading` stands a `Skeleton` line about four digits wide (`4ch`) in the figure's own line, so the row keeps its height; it breathes alone, or with its `SkeletonGroup`, and shows after 200ms as a group does. Inside a group only the group's sentence is read, not „Wird geladen“ per figure. The hub's copy was a fixed block of 48 by 32px.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-12-15                                     |
| Empty on a card           | `EmptyCard` is the inline `Empty` on a `Card` of its own, its lines kept 20px clear of the card's edges, as a card's bar keeps its text (the hub's copy had 16px). With a first step its measure widens from 24rem to 36rem, as the hub's did, so two keys stand in one row. It stands at the top of a card that a row stretches taller.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Justin, 2026-12-15                                     |
| Open empty state          | `EmptyMedia variant="faint"`: the symbol alone, 64px with a 3.5px stroke (the variant sets both), in the quiet text colour at a quarter of its strength, 24px above the title, for a page-size `Empty` that stands open on the page with no card around it, its first step right under the text. It is drawn as a watermark card's symbol is (the colour of quiet text, faint, a stroke finer than the size's share: 5.5% where an icon has 7.5%), larger than a tile's and without one. A variant, not a component of its own; the tile and `bare` stay as they are, and so does `EmptyCard`. Claude's, pending Justin: 64px over 56 and 80, a quarter over a tenth (the watermark's own strength on a card, which nearly vanished on the open page) and over a fifth and a third (jaylann/hub#1735).                                                    | Justin, 2026-12-19; details pending Justin             |
| Several files chosen      | `FileThumbStack` is a hand of up to four pictures in the tile's cut: the first upright on top, each one under it turned 5 degrees further (`fan`). A row (the hub's first form) and a pile stay as `look`; the fan is the default (Justin, 2026-11-28). A file that joins seats in; the rest is a number at the corner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Sidebar brand             | `SidebarBrand` starts where the entries' symbols start. On the rail the word leaves as the entries' names do and the `Logomark` stands in the symbols' column, a plain crossfade (Justin, 2026-11-28; the symbol seating into place was built beside it and dropped). The two are never seen together, and they are named once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Sticky rail               | A `StickyRail` that opens and shuts does so by its column's width, widening on `settle` and narrowing on `leave` while what it holds fades, laid out at its full width and uncovered by the column's edge, as the hub's rail did. Width, not a transform, for the reason a `DetailPaneLayout` gives: the list beside it has to widen into its place. Not taken: a rail that slides over the list, which would cover rows. 13.5rem wide with a 1.5rem gutter, as the docs' side column; it sticks on the line of a `StickyDetailPane`.                                                                                                                                                                                                                                                                                                                     | Justin, 2026-12-15                                     |
| Stat tabs in a card       | A `StatTabsList` goes by the window unless asked: `layout="container"` lays it out by the nearest `@container` (the card's content), one row from `@lg` (32rem); opt-in, as a list in a box without a container would always stand two abreast. In either layout, a row without room for each figure and its change on one line (a card of 20 to 32rem in a wide window) stands two abreast, as on a phone, with no figure past its tab; a label may still be cut. Two abreast is the narrowest step. Not taken: a smaller figure (about 9px in a card of 20rem) and the figure cut with the whole in a tooltip („1.“, „31.…“ read as other numbers); nor the list as its own container, which could no longer take its figures' width beside something else (the hub's trend card).                                                                      | Justin, 2026-12-15                                     |
| Wrapped tab rows          | A `TabsList` can wrap where a page asks for it (`overflow="wrap"`): further rows, every tab in sight, the highlight moving by `translate` down as well as across, for a narrow column whose few tabs must all be seen (the hub's review inspector wraps its four by hand). Scrolling stays the default, as Long tab rows decided (Justin chose it over a second line, 2026-11-16); the prop stays for such a column. Both side by side: `Components/Tabs`, `Overflow`.                                                                                                                                                                                                                                                                                                                                                                                    | Justin, 2026-12-15                                     |
| Unknown ending            | A stored secret whose ending the server does not keep shows twelve discs, as long as eight discs and four characters, so a list of secrets ends on one line. Assistive tech hears „Gesetzt“ alone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Player controls           | `PlayerControls`, the bar under a recording (hub#815): a primary key that plays and pauses, a quiet key that starts over, the time in muted mono digits („0:42 / 3:10“), the `Slider` as the scrubber, the speeds as a square `SegmentedControl` (1×, 2×, 4×, 8×, as in the hub: one always chosen, all in sight) and skipping idle time as a quiet `Toggle` whose words show from 56rem of the bar's width. Under 42rem the time and the scrubber take a row above the keys: drawn first, reached third by Tab, as in the wide order. Held, or while it plays, the thumb moves with no transition, and while it plays without weight: a press on the trough jumps; keys glide (Claude, 2026-12-03; pending Justin). Not taken: the speeds in a `Select` (a press more to change them). To be judged on a phone.                                          | Claude, 2026-12-03; settled 2026-12-07, #198 A         |
| Audio player              | `AudioPlayer`, a clip on `PlayerControls` (hub#1018): play and pause, the time, the scrubber and the speeds 0.75× to 2×; no key that starts over or skips. With `peaks` the scrubber is the clip's waveform in the trough's place: bars 3px wide, 2px apart, as tall as the control, against the loudest peak; played in the accent, the rest in `series-muted`; no thumb, the focus ring round the waveform. The played edge rides on the slider's own lane (`slider-travels`), so it glides, chases and stands still as the fill does. Without peaks the plain trough. Space on the scrubber plays and pauses. A clip that cannot be played says so under the bar, in danger red with a symbol. Not taken: a waveform scrubber of its own (two to keep alike). An expired address loads again once, in place (hub#1250).                                | Justin, 2026-12-15                                     |
| PDF preview               | A PDF's symbol and type stand behind its frame, which has no face: a browser that draws no viewer leaves the symbol instead of an empty box. On a touch device there is no frame at all but a link that opens the file in a new tab.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Claude, 2026-11-27; Justin confirmed 2026-11-28        |
| Cancel key on a tile      | A `FileTile` on its way offers to stop (`onCancel`) with a small x at the top right over its picture, across from the mark, its middle on the mark's middle, and no word: the remove key of an `Attachment`'s picture (a 24px plug with `CloseGlyph`), which reads on any picture. It shows on `snap` under the pointer, with the keyboard on the tile and whenever it has the focus itself, and on a touch screen all the while the file is on its way (`pointer-coarse`, as the keys of a `SideNavTree` row). It comes and goes with the upload (in on `settle`, out on `leave`), and a key pressed while it has the focus hands it to the one that comes in its place. Its name for assistive tech is „Hochladen von hero.webp abbrechen“. Not taken: „Abbrechen“ in words there, at the bar's end, in the line of facts or in the middle.             | Justin, 2026-12-03                                     |
| Marks on a framed picture | The upload bar, the cancel key and the selection mark of a `FileTile` stand 8px in from the corners of the picture's own frame, not of the tile's picture area: on the area's corners a wide photo's bar lay on the tile's bare surface under it and an upright photo's mark beside it (#290). They stand in another place from tile to tile, with the picture. Where the well is the frame (no picture, a small one, one that fills the area, one not loaded yet) nothing changed. On a frame too narrow for mark and key at 8px (an upright photo in the small grid) the two stop where their middles are 44px apart, a few pixels nearer the frame's edges, so their finger targets never meet (the distance: Claude). The marks take their place in the frame the picture starts to fade in, without travel.                                          | Justin, 2026-12-15                                     |
| Failure over a frame      | A failed `FileTile` leaves a picture that is its own frame as it is: the failure lies over the whole picture area and wears the well's corners and hairline itself, so it looks as on the full well and only fades in and out. Taking the frame back with the failure let the well's colour and edge come and go at once under a failure that was half see-through (#290).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Claude, 2026-12-15                                     |
| Checker, forced colours   | In forced colours the `checker` is drawn from the system's two colours: the picture's box keeps its own colours (`forced-color-adjust: none`) and both squares are a mix of `Canvas` and `CanvasText` around the middle (40% and 60%), so a black mark shows on a black canvas and a white one on a white canvas, on both squares. The browser dropped the gradient before and the mark vanished (#279). The two shares are Claude's; pending a look at the pictures.                                                                                                                                                                                                                                                                                                                                                                                     | Claude, 2026-12-15; shares pending Justin              |
| Keycap in a forced row    | In forced colours a keycap in a highlighted list row (a menu row's shortcut, the enter hint of a `SearchDock` row) gives up its face, gloss and shadow and keeps a 1px edge in the row's text colour: the row paints its own colours there, and the cap stood as a blank box under a letter in `HighlightText` (#279). Set once in `listItem`, for every list.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Claude, 2026-12-15                                     |
| PDF under keys            | `MediaPreview` with `frameInset="keys"` begins a PDF's frame below a row of small keys in its top corner: a small key's height with 12px above and below it, so it follows the density (50px in the compact one), the well in the strip above, the symbol in the middle of the frame. The hub's own preview left 56px. Pictures and videos keep the whole box; keys stand over them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-12-03                                     |
| Accordion in a card       | Straight in a `Card` the card holds it as it holds a `Table`: the lines run to the card's edges and stay, the text stands on the card's 20px, and a wash is the whole row between its lines (square, clipped by the card's corners), not the 2px-inset rounded one, which would stop short of the edge its lines reach. The card's edge, the line under a `CardBar` and the line over a `CardFooter` open and close the block; no second line. The focus ring stands inside the row. A list row (`media`, `description`, `trailing` on `AccordionTrigger`, as props because the row's shape is fixed) is 12px above and below a 40px plate; its answer starts under the title, and its state moves under the description in a row narrower than 24rem. In a `CardContent` it is the block it is on a page.                                                | Claude, 2026-11-28; Justin confirmed 2026-11-28        |
| Refused menu rows         | A menu row that cannot be chosen now, where people would wonder why (`refused` in `MenuEntries`), says why under its words in `text-sm`, muted, by default: the words go grey as on any disabled row, the reason stays readable. It widens the sheet up to 16rem and wraps after that; the symbol and the keys stay in the middle of the row's height. `reasons="tooltip"` gives the reason in a tooltip beside the row instead, while the pointer or the keyboard is on it; a touch screen never shows a tooltip, so the default fits menus used on phones. The arrow keys still reach the row, and it is read words then reason either way. Not taken: a reason that wraps at the width the other rows give the sheet, and one line however long.                                                                                                       | Justin, 2026-12-15                                     |
| A name that wraps         | A title of several lines (`EditableName multiline`) is changed as it stands: the text itself becomes editable as plain text, so its lines, size and place are the same at rest and open (the pictures are identical to the pixel in Chromium and WebKit), and it only gains a caret. A field sized by a mirror was built beside it and came close (the same lines; two device pixels at the text's left edge differed in Chromium at 2x, none in WebKit); it was dropped because it is two boxes that have to agree, where this is one text. A value that may be missing reads what a press does in its place, muted („Titel hinzufügen“), and that placeholder is the key that begins the change; the same words stay in the field while it is empty.                                                                                                    | Claude, 2026-11-28; Justin confirmed 2026-11-28        |
| Square avatar             | `Avatar` takes `shape="square"` for a project or an app (the hub's project icons): rounded like an app icon, its corner growing with its size on the steps the avatar had when it was square (5, 6, 8 and 10px from small to extra large, about a fifth of the side). Not taken: one corner of 8px at every size, as the hub draws its project icons (at 24px a third of the side, nearly a disc). Both stand side by side in the story `SquareCorners`. An `AvatarGroup` stays round: its cut follows the circle in front.                                                                                                                                                                                                                                                                                                                               | Justin, 2026-12-15                                     |
| Media frame               | `MediaFrame` is a picture at a fixed ratio on the well, with the edge of a file tile's well (a hairline inside it, over the picture) and corners of 8px; a small one in a strip takes 6 (`rounded-sm`), as the hub's filmstrip does. The picture fades in on `settle` (a short fade under reduced motion, as on a `FileTile` and a `MediaPreview`) and not when it was already there. As a file tile's picture it leaves its edge to the well. The fallback stands in the middle, muted, unless it lays itself out (a deck's title at the foot, as the gallery sets it).                                                                                                                                                                                                                                                                                  | Justin, 2026-12-15                                     |
| Dates in English          | Under `en` the date fields read and write American dates, month first: 11/30/2026, typed also as 11/30, 11-30-2026 or 113026, a range with a dash, a hyphen or "to". A date with dots is not read there: it is day first almost everywhere, and the field never guesses which number is the day; its message names the format instead, with an example from the same formatter the reader uses. A time stays on the field's own clock (`hourCycle`, 24 hours by default), the week starts on Monday in both languages, and a day's name for assistive tech says "November 18", not "18th", so it holds the number that is seen. This replaces the sentence of the Locale row that the fields read German formats in both languages.                                                                                                                       | Claude, 2026-11-28; Justin confirmed 2026-11-28        |
| Heat grid                 | `HeatGrid` is a part of its own, not a form of `Heatmap`, whose columns are weeks of days. Its readout is a line above the grid (the hub's), one line on any width, not `Heatmap`'s readout on Ink over the cell, so the busiest cell can stand there at rest; the scale stands at the end of that line, as the hub has it, not under the grid as `Heatmap`'s, so the card is a line shorter and ends at the last row; under 32rem it goes under the readout, at its start (Claude, pending Justin). Cells are 28px high, 3px apart, 3px round; a cell not counted yet is blank with a 1px dashed `line` edge; nought writes no value; a long row name is cut at 8rem (12rem from `sm`).                                                                                                                                                                  | Justin, 2026-12-15; the wrap under 32rem pending       |
| Heat grid values          | A value is written in its cell when every cell has room for the longest value: a container query on each cell, its width from that value's length in characters plus room; a grid whose longest value is over eight characters writes none. Not a threshold the caller sets (it would have to guess the width of a percent in each language), and not hiding per cell where its own value does not fit, which leaves a ragged grid where a blank cell reads as a value of its own. `cellValues={false}` writes none (the week by hour).                                                                                                                                                                                                                                                                                                                   | Justin, 2026-12-15                                     |
| Heat grid steps           | `HeatGrid` steps by `Heatmap`'s quartiles of the values above nought, not by the hub's five tones against the grid's most (`levelOf`). Against the most, a step says how close a cell is to the peak, but one strong cell (day 1 of a cohort) pales the rest into the first step; quartiles give each step a quarter of the cells, so the pattern always shows, and the strongest step means the busiest quarter, not near the most.                                                                                                                                                                                                                                                                                                                                                                                                                      | Justin, 2026-12-15                                     |
| Text on heat steps        | A value in a heat cell takes a colour per step, tone and ground (`--lf-on-heat-1` to `-4`, `--lf-on-heat-neutral-1` to `-4` in `chart.css`, each checked at 4.5:1 against the step mixed in OKLab), not one switch at step 3: ink on the light steps, white or the light text on the dark ones. Where neither reaches 4.5:1 it is black (the neutral middle step on Ink and in dark mode, the accent's third step on dark Paper, Tint and Ink, 4.8:1), so every step writes its value and `STEP_MIX` keeps `Heatmap`'s look. `heatStepTextColor` gives the same colours to a figure of one's own.                                                                                                                                                                                                                                                         | Justin, 2026-12-15                                     |
| Locale, plain parts       | A server-safe part with no label of its own now follows the provider for a name that was an attribute as well: the table's word stands in a hidden element inside the part and names it through `aria-labelledby` (`AnchorHeading`, `Breadcrumbs`, `Pager`, `Chip`, `FileThumbStack`), so nothing shows and nothing is copied or found with the text; a label of the caller's stays the attribute it was. A changed code line's sign takes its word from a CSS string its scroll region sets. `Bullet` and `Funnel` write their figures through a client leaf in the provider's tag. `Combobox` and `Command` sort in the provider's tag, and in the machine's without one. A chart's own words are a `words` prop (`labels` is taken in `Dumbbell`). An attachment's key is „… entfernen“ and "Remove report.pdf".                                       | Claude, 2026-11-28; Justin confirmed 2026-11-28        |
| Locked tree row           | A `SideNavTreeItem` with `openLocked` (a folder above the open place) keeps its places shown. Its chevron points down in `on-disabled`, neither leans nor darkens under the pointer, and stays a stop for Tab with `aria-disabled`, as a `Pagination`'s ends do; a press or a key on it folds nothing. Not taken: hiding the chevron (the row would read as a leaf with places under it), or a live chevron that is ignored (the hub's stopgap, which looks as if it works).                                                                                                                                                                                                                                                                                                                                                                              | Justin, 2026-12-15                                     |
| Brand switcher row        | A `SidebarButton` with `wordmark` and `mark` is the brand's row of a workspace switcher. The word starts where the entries' symbols start, as `SidebarBrand`'s does (the hub had set it over a 24px media slot); the row keeps its wash and its chevrons (the word and the mark do not dip under a press, as a symbol does), and on the rail the mark comes in in the symbols' column, the same crossfade. Its `children` are its name, read once and shown in the rail's tooltip. Not taken: a `render` on `SidebarBrand` that takes a menu's trigger, where a link's look would have to learn a row's.                                                                                                                                                                                                                                                  | Justin, 2026-12-15                                     |
| Tree row reach            | A row of a `SideNavTree` takes the strips around it: the 2px under it, and with its places shown the 4px before its first and after its last, so a drag that crosses the tree slowly always hangs over a row that takes it. The same strips answer the pointer as the row does: they light it, show its `⋯` and a click there opens it, so crossing the end of an open subtree slowly lights the folder above for a moment. Not taken: the reach only while something is dragged (the page would mark the drag on the tree itself).                                                                                                                                                                                                                                                                                                                       | Justin, 2026-12-15                                     |
| Colour swatch             | A `ColorSwatch` is a socket at rest, as a `Radio` is: a flat disc of the colour lies 3px inside a socket ring and comes closer under the pointer. Chosen, it fills the ring and rises into a fitting of its own colour, lit from above, its edge and shadow mixed from the colour, on the same `seat` spring (`depth-swatch` / `depth-swatch-chosen`; the gloss fades in on a layer of its own, since a gradient cannot ease), with a tick in black or white, whichever reads on the colour. Justin, 2026-11-28, a middle way between the two cuts built side by side: the socket for every swatch (Fassung), and a raised fitting for every swatch (Erhaben), which beside a `Radio` and a `Button` read as eight more buttons. `look` is gone. A hairline inside the disc keeps white on Paper and black on a dark ground.                              | Claude, 2026-11-28; Justin confirmed 2026-11-28        |
| Save bar cut              | A `SaveBar` is cut like the `ActionBar` and speaks as it does: a key that floats (`depth-dock`) on Ink, as the `ActionBar` and a toast speak, and in dark mode a sheet of the page, as they are. It stands 12px above the foot of the box that scrolls, as wide as the form. The words stand at the start, Discard (quiet) and Save (primary) at the end, and on a phone the keys wrap under the words. The light floating bar stays as `ground="paper"`, and `variant="band"` is the hub's flat strip across the foot under a hairline, on the card's surface. Claude's, pending Justin: the light bar as the `ActionBar`'s `ground` prop, so a Paper sheet rather than the pane's own ground. Not taken: the dock on the pane's own ground.                                                                                                             | Justin, 2026-12-15; details pending Justin             |
| Save bar strings          | The German defaults of a `SaveBar`: „Ungespeicherte Änderungen“, „Verwerfen“ and „Speichern“ (English: Unsaved changes, Discard, Save), as the hub's alerts say them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Justin, 2026-12-15                                     |
| Quiet scroll bar          | A `ScrollFade`'s bar is thin, its thumb clear at rest and drawn in the line colour (a code block's thin bar) while the pointer is over the box, the keyboard is in it, or it scrolls and for 600ms after. A click that leaves the focus on a row does not keep it drawn. The fade says that more waits; the bar is a handle for the pointer. No gutter is kept, so a box that fits has its whole width; forced colours draw the system's bar. Not taken: no bar at all (the pointer loses its handle), the system's bar as it was (it stood there in full beside a fade that already said more waits), and Base UI's `ScrollArea` (a drawn bar for a box the kit does not fade; here the native bar is only styled).                                                                                                                                      | Claude, 2026-12-03; settled 2026-12-07, #198 A         |
| Thumbnail fit             | A `FileThumb` shows the whole picture inside its square (`contain`), so a logo keeps its edges, and a see-through one lies on the checker across the whole square, the bands beside the picture too. `fit="cover"` fills the square, for a list of photos. The tiles keep the checker behind the drawn picture only ("See-through pictures").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Justin, 2026-11-28                                     |
| App frame preview         | `AppFramePreview` (hub#959; not `AppShellPreview`: it draws no `AppShell`) is the app drawn 800px wide and scaled to its width, at 16:10: the sidebar 30% (open) or 6% (rail) on the page's ground behind a hairline, as the `Sidebar` (default), or on `surface-quiet` (`sidebarSurface="quiet"`, the hub's; current row on the ground: Claude, pending), rows of a 16px block and a name bar, the current on the tint; beside it a title bar and a card with a hairline edge, no shadow, one accent bar and two in `line`. 8px corners, a `line` edge. Brand and mark are drawn at the real header's size and shrink with the rest; a bar and a block stand in without them. Kept by Justin: at 320px a 20px wordmark comes out about 8px tall, so a project's wordmark is judged in the real-size sidebar the hub's `SidebarPreview` draws, not here.  | Justin, 2026-12-15; current row on quiet one pending   |
| Wrapped code indent       | A line of code that breaks goes on under its own indent and 2ch further, as an editor wraps it, so the rest of an indented attribute does not read as a line of its own (#139). A line without indent hangs by 2ch as well. Justin kept it after seeing the three side by side. Not taken: the indent alone (VS Code's default) or one indent step; the hang stays `--code-hang` on the block.                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-12-03                                     |
| Inline field              | `SelectField` and `TextField` take `layout="inline"`: the label at the start of one row, the control at its end at 10rem (the width of the hub's triage), narrower or wider through `controlClassName`, the one prop both take for it; help and error under the row. A row too narrow for the label on one line beside the control puts the control under the label, at the start and at its own width, instead of squeezing the label or stretching the control across. In a card of settings the rows go into a `FieldRowGroup`, which decides that for all of them at once (Field row), and stand 8px apart (`Inline`, `Inline narrow` and `Inline phone` in `Components/SelectField`).                                                                                                                                                                | Justin, 2026-12-15                                     |
| Optional mark             | A field that may be left empty says so beside its label (`FieldLabel optional`, `FieldsetLegend optional`, `optional` on `TextField` and `SelectField`): the word „Optional“ (en "Optional") in the muted text colour and regular weight, at the label's size, 8px after its last word. The mark is hidden from assistive tech, so a field is named by its label alone; it hears „Optional.“ first with the help instead. The word is part of the label, so a press on it focuses the field. Claude's, pending Justin: it runs on after the label as a word does and wraps whole. Not taken: the hub's neutral `Badge` (hub#1195), louder than what it says.                                                                                                                                                                                              | Justin, 2026-12-15; details pending Justin             |
| Error without a form      | `TextField` and `SelectField` take `error`: a message the page holds (a form inside another's pane, with no kit `Form`) shows in the field's error line and marks it invalid, in place of its own line while set. It enters as every error does and leaves as it came when cleared, over its own words, the field below gliding up: the line stays mounted and the message turns its `match` on and off, since Base UI does not animate a line that mounts open.                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-12-15                                     |
| Field row                 | `FieldRow` is the inline row of `TextField` and `SelectField` for a field composed from `Field` and its parts: label at the start, control at the end at 10rem (`[--field-control:…]` on the row for another), help and error under it. The rows of one card keep one alignment (FD-5): in a `FieldRowGroup` they share two columns, the labels' as wide as the widest label. As the card narrows the controls narrow together to 7.5rem (`--field-control-min`), then labels wrap; below 18rem every row stacks at once. A `Switch` row stays a row. Only fields it holds directly share the columns. CSS only (container query, subgrid), so a server-drawn page does not jump (`Row widths` in `Components/Field`). The group goes by its own width and lends none to its box: in a popover, give it a width.                                          | Justin, 2026-12-15                                     |
| Search dock               | A `SearchDock` is cut from the light sheet by default (`ground="paper"`; Ink stays available, and in dark mode both are the page's dark sheet), and its suggestions stand on a sheet of their own above it („Abgesetzt“), the dock's field and quick filters below. `suggestions="attached"` keeps the other candidate („Eins“): the suggestions in the dock, which grows upward from its field.                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-12-04                                     |
| Search highlight          | The highlighted suggestion is washed at once, as in every list of the kit; `highlight="travel"` keeps one wash that glides from row to row and holds its row while the pointer crosses a gap. He saw no difference until the pointer no longer cleared it between rows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Justin, 2026-12-04                                     |
| Search chips and pill     | Filters in the field are plugs, as a `Chip` on its own (chosen over flat). The closed dock is a round pill (chosen over the dock's 12px corner).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Justin, 2026-12-04                                     |
| Search order              | What the page found stands nearest the field, where the eye is and where ↑ goes first; the searches made before above it, the filters at the top (chosen over filters nearest the field).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Justin, 2026-12-04                                     |
| Search closing            | Enter on the words searches and closes the dock, which becomes the pill as one shape (`glide`, no bounce) instead of fading: "I like schließt but would like it to morph instead of just fade".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Justin, 2026-12-04                                     |
| Search key                | The round key that opens the dock on a phone stands in the middle of the foot, where the dock grows out of it; `triggerAlign="end"` puts it at the right, in reach of a thumb.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-12-04                                     |
| Search words              | The German defaults stand as built: „Suchen“, „gefunden“, „Treffer“, „Zuletzt gesucht“, „Filter“, „Suche öffnen“, „Eingabe leeren“ (the words go, the filters stay), „Suche aufheben“ (everything goes), „Aktive Filter“, „Schnellfilter“.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Justin, 2026-12-04                                     |
| Docked together           | A `SearchDock` and an `ActionBar` at once stand in a `DockStack`, 12px apart, the search above; the toasts stand above both.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Justin, 2026-12-15                                     |
| Pill focus ring           | The keyboard's focus on a `SearchDock` pill's face is one ring along the whole pill, round at both ends and 2px off it as on any fitting, drawn by the pill itself; nothing changes size. Before, the ring followed the face's box and ended square where the cross begins. The cross keeps a ring of its own, and the two never show at once. In forced colours it is a real outline. Not taken: a face with rounded corners at both ends inside the pill (#345).                                                                                                                                                                                                                                                                                                                                                                                        | Justin, 2026-12-16: implement as the issue's option    |
| Records in a dock         | A `DatabaseView` searches in a dock as well (`DatabaseViewSearchDock`): F or `/` raises it, the records filter as it is typed into, the dock counts them, and where the view opens records its first five matches stand above it with their state's chip (the arrows and Enter open one). One Escape clears and closes. Closed with a search kept, it is said once, in the dock's own pill, in sight however far the list scrolls (its face raises the dock, its cross clears the search); the toolbar shows no chip (chosen over the chip as the default). The chip under the toolbar („Suche: tisch“) stays as `keptSearch="chip"`, for a view whose toolbar stays in sight; the dock then leaves no pill. With `DatabaseViewSearchKey` in the toolbar the dock leaves no round key. A view uses the field or the dock, not both.                       | Justin, 2026-12-15                                     |
| Search pictures           | A suggestion with a `thumb` shows a 24px `FileThumb` (`size="sm"`, `cover`, no mark) in its symbol's place, centred on the symbols' column, so the row keeps its height and its label starts where the other rows' do. A `FileTile` or a `FileThumb` in a list nothing is chosen from (`selectable={false}`, a trash) has no mark at all. It differs from "Select pictures" on purpose: there an option's own mark (a logo) stands at the icon's size, 16px, in the icon column; here the picture is a preview of the file, whose look tells it apart, so it takes 24px, all the row's height allows.                                                                                                                                                                                                                                                     | Justin, 2026-12-15                                     |
| Records                   | A `DatabaseView` is Notion's list, board and table in the kit's matter: rows on their own as a panel, cards on the bevel as handled parts. Option chips are filled: a tinted ground, the word in the hue's ink, no dot; a status keeps its ring-to-disc mark, in the ink (Justin, #253; the dot stays as `look={{ chips: "dot" }}`). On Indigo each hue keeps a wash of its own. A carried card is a copy over the page that leans with its speed and lands with it on `seat`; the place it will land in is a sunken socket. The column is a quiet well by default, tinted as an option (`look.columns`); the lean is the default, a straight carry an option (`look.tilt`). The bevel, the socket, rows without hairlines and the landing stay as built.                                                                                                 | Justin, 2026-12-14 (#253) and 2026-12-15               |
| Table layout              | A `DatabaseView`'s third layout, `table`, drawn as Notion's: rows on a grid of hairlines (`border-hairline`, one strength both ways, under the header and every row, after every column), one control high, „Neu“ under the last line. Grouped, each group has its own header. A header sticks while its rows pass (`--database-view-stuck`, `--database-view-head`). A name sorts either way or hides its column (the title only sorts). Names and values start at the left, numbers too; symbols centre on their name's line. The title takes 15 to 22rem (45% when narrow); dates, numbers, ticks and faces keep their width, texts and options up to 14rem, chips on one line; a wide page's rest stays empty. A column's edge sets its width (`widths`, #306). Not taken: reordering columns, a checkbox column (the selection mark starts the row). | Justin, 2026-12-15                                     |
| Locale words of 5 Dec     | Settled on the recommended option of the review board (lanfermann-system#198, for hub#954). A trail's name is "Path" in English, as „Pfad“ in German. A `Combobox`'s clear key says „Auswahl aufheben“, as an `ActionBar`'s does: nothing is deleted. Under a minute a relative time says the locale table's `relativeTime.justNow` and `relativeTime.soon` („gerade eben“, „gleich“; "just now", "soon" instead of `Intl`'s "now" both ways), so a page needs no words of its own for it. Not taken: „Auswahl löschen“ for both keys, "in a moment" for soon.                                                                                                                                                                                                                                                                                            | Claude, 2026-12-07; settled, #198 A                    |
| Field errors              | The errors of the date, date range, time and colour fields speak as the rest of the kit does, informal and without „Bitte“: „Gib ein Datum ein, zum Beispiel 30.11.2026.“, „Wähle eine Uhrzeit zwischen 08:00 und 18:00.“ (lanfermann-system#198). In English only the colour field's error had a "Please", and lost it. Not taken: „Bitte gib …“.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Claude, 2026-12-07; settled, #198 A                    |
| Plain transitions         | Every transition runs on a spring of the table. The 25 that ran on a fixed `ease-out` of 150 to 300ms (a colour under the pointer, a chosen label's colour, a drawn tick, a `Switch`'s track, a scrim, the late fade-in of a `SkeletonGroup`) and three written out in CSS (a `Steps` name's colour, its tick drawn in, a toast stack's height) run on `snap`, the spring of hover and press: no bounce, done to the eye after 120ms. Chosen over keeping them and over a new `tint` spring, which would look done 30ms later. Still plain, each on a curve or a length no spring has: the glow of a changed code line (900ms), a thrown `Drawer` (as long as the throw says), the tick of a copy and a chart drawing itself in on load. A test keeps it so (`plain-transitions.test.ts`).                                                                | Claude, 2026-12-07; settled, #198 B                    |
| Still under less motion   | Under reduced motion the pointer moves no part beyond its state: a `Switch`'s or a `Slider`'s knob does not stretch while held and only travels to its new value (`--motion-press-stretch` goes to 0); a `FileUpload`'s symbol does not rise 2px while a file hangs over the zone, its colour and the halo say it; a dialog under a nested one does not step up and back, it stays in place and darkens under a layer of the scrim.                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-12-15                                     |
| Escape closes softly      | A `Popover` (so also the sheets of `DateField` and `DateRangeField`, and every part built on it) and a `Menu` close by Escape with the same fade on `leave` as every other close, as `Select`, `Combobox` and `TimeField` already did, instead of vanishing in one frame. Base UI marks such a close `data-instant="dismiss"`; `popupMotion` skips the transition only for the other kinds (opened by a key, a neighbouring trigger). `Tooltip` and `HoverCard` keep vanishing at once on Escape and on a press of their trigger (`popupInstant`). Focus goes where it went.                                                                                                                                                                                                                                                                              | Justin, 2026-12-15                                     |
| Still on load             | When a page opens, a `FileThumbStack`'s pictures stand in place and a `ScrollFade`'s edge is already there: neither seats nor fades in. A picture that joins later still seats in, and an edge that comes with scrolling or with content that joins still fades. The stack gates its entrance on `data-live`, a frame after it first shows; every box that fades its edges (`useScrollEdges`) transitions them only once it is `data-scroll-live`, two frames after its first state was drawn.                                                                                                                                                                                                                                                                                                                                                            | Justin, 2026-12-15                                     |
| Live table closing        | When rows of a `TableBody live` glide up into the place of one taken away, the card keeps its height until they have arrived and then closes on `settle`, and what stands below moves up with it: no row is cut by the card's edge on its way (MO-16, motion audit #211). Before, the card was shorter at once. The room is a margin under the `<table>`, held while a row is still drawn below the table's new foot and let go when their glides look finished. A second row taken away holds it again from where it is seen; a row that joins takes it. Under reduced motion the height changes at once.                                                                                                                                                                                                                                                | Justin, 2026-12-15                                     |
| Select pictures           | An option of a `Select` may carry a `mark` of its own (a company's logo in its own colours) in place of its `icon`, several as an array. Each picture stands in a square of the icon's size, 16px (14 in a small trigger), 2px apart, and the pictures keep a column as wide as the most any option carries, so every label starts in one line, in the list and in the trigger (`With marks` in `Components/Select`; hub#1143, where Search lined up „Alle“ with two engines' logos by hand). Chosen over a width the caller sets (one more thing to get right per select) and over measuring the pictures (a frame late, and a closed list cannot be measured for the trigger).                                                                                                                                                                          | Justin, 2026-12-15                                     |
| Section groups            | Sections of kinds stand under headings in a `SectionSelect`'s list (`{ label, sections }` among its `sections`, with the menu's group label and no line between the groups, as in a grouped `Select`), and a section may carry a `mark` (a logo chip, a coloured tile) by the rule of „Select pictures“: a 16px square, in a column as wide as the most any section carries. The trigger shows only the chosen section's own picture, at 14px, with no empty column for the others, so its label keeps lining up with the bar's padding (`With groups` in `Components/SectionSelect`; hub#1347). Not taken: lines between the groups (the heading parts them), and the trigger's column as a `Select` keeps it (a gap before the label in a corner).                                                                                                      | Justin, 2026-12-15                                     |
| Section scroll            | A long `SectionSelect` list stops at 20rem and scrolls, never past the window's edge (`listScroll`, the cap a `Combobox` already has; the hub's copy capped at 16rem, 20rem from `md`). Group headings scroll with their rows, and the first row under a heading keeps the heading in view when it is scrolled to. A pointer opens the list with the chosen row in its middle; the keyboard opens it on the first row, as Base UI does. A row with a `detail` marks the chosen one with the tint, not the disc, as in a `Select` (`Long list open` in `Components/SectionSelect`; #276). Not taken: sticky headings (a second layer over the rows), a cap set per caller.                                                                                                                                                                                 | Justin, 2026-12-15                                     |
| Remove rows               | A menu row that removes something („Löschen“, „In den Papierkorb“) is a `remove` row, on a `MenuItem` and on an entry of `MenuEntries`: the trash symbol (`Delete02Icon`) and the danger tone, the same in every menu, last and in a group of its own. It outweighs an `icon` and a `tone` given with it, so a list that takes every entry's symbol from one map marks that entry with `remove: id === "delete"`. A row that destroys without removing („Veröffentlichung zurücknehmen“) keeps `tone="danger"` and a symbol of its own. From the hub's `REMOVE_ROW` (hub#1247). Not taken: a `kind: "remove"` beside `kind: "submenu"`, which a `MenuItem` could not take; a preset to spread, which each caller has to spread after the row's own symbol; and a type that refuses an `icon` beside `remove`, which such a map could not satisfy.         | Justin, 2026-12-15                                     |
| Property symbols          | Every property of a `DatabaseView` stands with a 16px muted symbol where it is listed: the Sort menu (own order and title too), the Filter menu and its chips, the View options, the labels of the details. Each type brings one as Notion's do (status the dashed circle, `Loading03Icon`, chosen over a filled half disc; select a chevron in a ring; multi-select tags; person a face; date a calendar; text lines; URL a link; checkbox a ticked box; number a hash; title „Aa“; own order a drag handle); a page may give its own (`icon`). An option may carry one in its chip after the mark, in the word's colour; none by default. A board's column keeps its option's chip.                                                                                                                                                                     | Justin, 2026-12-15                                     |
| Carried chosen card       | The copy a hand carries of a chosen card on a `DatabaseView`'s board wears the chosen edge as the card does (the accent around the bevel, the 2px ring inside a flat card), so nothing changes when the copy hands over to the card. Before, the copy had no edge and the accent appeared in one frame at the hand-over. Its highlight and its mark still come on `snap` once it has landed (#339).                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Justin, 2026-12-16: implement as the issue's option    |
| Drag layers               | A pointer drag places its carried copy with `drag-layer` and the outline of where it lands with `drop-layer` (`src/styles/drag.css`), not with a list's `travels`: fixed in the window over the popups (z 60, as a board's card; the outline 59), moved by `translate` from `--drag-x/y` (and `--drag-w/h`) as plain numbers on every move, never eased, no pointer events. In forced colours the copy keeps a 1px `CanvasText` edge, the outline 2px of `Highlight`. The look is the caller's. No `useDragLayer` hook: the hub already owns its gesture lifecycle (`pointerDrag` in its `components/pointer-drag.ts`); the kit gives the placing only. Its pin drag maps onto the layers directly, its canvas outline (in xyflow's `ViewportPortal`) with that surface's coordinates. Not taken: a variant of `travels`, lengths.                        | Justin, 2026-12-15                                     |
| Raised icon tile          | `IconTile variant="raised"` wears the kit's own raised face colour in every mode (`bg-raised`, a secondary key's: #2f2e3a on dark Paper), not the hub's darker `dark:bg-well` (#211f2b): the kit has no `dark:` variant. Its cut is clearer than a button's (`depth-raised` with `depth-tone-tile`: a face lit above and shaded at its foot, a white top light, a darker foot, edge and contact shadow), grey or accent, at every size: he first took a secondary key's cut, found it flat on the small tile and the accent wash, and picked the clear bevel for all raised tiles. Not taken: the button's cut; a heavier foot and contact shadow; `depth-plug` (as `Chip`, `Kbd`, the menus' `Tile`), the face without the ambient shadow; a darker dark-mode token of its own.                                                                          | Justin, 2026-12-15                                     |
| Tiles beside a pane       | While a `DetailPane` opens or closes beside a `FileGrid` that ends up with other columns, every tile travels once to its new row, in step with the pane's edge and on its spring, its size changing one way only (MO-15, #336; he picked B, the tiles moving instead of leaping a row). Not the board's way, a new glide at each column that drops while the width still eases: he found it janky and erratic, and measured it starts each tile three times, bends its path and leaves the box while closing. The layout tells its content before the column moves (`WidthChange`); the grid lays out its final count of tracks at their present width, puts every tile back where it was seen and lets tracks, tiles and its foot go on the column's curve (`ColumnMove`).                                                                               | Justin, 2026-12-15                                     |
| Chips leave and join      | A chip that is taken away (a `ChipGroup`'s, a multi-select's, a `SearchDock`'s filter) fades on `leave` where it stood, out of the row and under the rest, and its place is gone at once: the chips after it and the field's words glide into it on `glide` by a transform, diagonally where one wraps back into the line above, and a chip that changes lines rides over the others. The row keeps its height until the chip has gone. Justin picked the leave; settled for consistency: one that joins takes its place at once and seats in while those after it glide aside (as in `FileGrid` and `TableBody live`; the opening place made every chip below the first line jump), and a key that adds a chip stands before the row, since only the chips glide. No width or margin moves in a row of chips any more.                                   | Justin, 2026-12-15                                     |
| Menu rows with keys       | A menu row with keys at its end is a `MenuRow` (one `MenuItem` or `MenuLinkItem`, then `MenuRowKey`s), and the row wears the highlight, not its items (`Rows` in `Components/Menu`; hub#1371, where the bell's rows showed up to three highlights). The keys are menu items: ArrowDown walks words, keys, next row. They show with the row's highlight, at once, and always on a touch screen. The row has no hover of its own: its items stand edge to edge, so a resting pointer keeps no second row lit beside the keyboard's. Not built: ArrowLeft and ArrowRight inside a row (Base UI's menu has no grid), a `trailing` slot on `MenuItem` (a key inside an item cannot be an item), keys in `MenuEntries`.                                                                                                                                         | Claude, 2026-12-15; pending Justin                     |
| Small icon tile           | `IconTile size="xs"` is 22px with a 6px radius (`rounded-sm`), and `tone="accent"` is the ground's own soft accent wash (`bg-tint`) under an accent symbol (his picks on the board; not taken: 24, 26 and 28px, 5px, 8px and round, the accent mixed 8, 14 or 20% into the raised face). Its symbol is 12px, an even 5px inset (13px stands half a pixel off). In a `Select` with `marks="tile"` each tile gets a 22px square, 4px apart. Raised, it wears the clear bevel of every raised tile (see „Raised icon tile“).                                                                                                                                                                                                                                                                                                                                 | Justin, 2026-12-15                                     |
| Picture as a tile's face  | A logo that is a square of its own fills a raised `IconTile` (`IconTileImage fill`, cut to its corners), and the cut follows the raised tile: the same edge and shadows, and its light, shade and gloss drawn over the picture (`depth-raised-over`, on `::after`) in the tile's tone, at every size; a `depth-tone-*` on the tile re-tints it (the hub's key tone). Nothing new to the look. Justin reviews it from the screenshots of the batch of 16 Dec (hub#1411).                                                                                                                                                                                                                                                                                                                                                                                   | Claude, 2026-12-16; pending Justin                     |
| Narrow table              | A `DatabaseView` table whose columns no longer fit hides them from the end unless the app asks otherwise (`narrow`): `scroll` keeps every column and scrolls the table sideways in its box, `scroll-stuck` also keeps its header under the page's bar, moved by the page's own scroll (`animation-timeline: scroll()`), since moved by script it trailed a frame behind ("a bit laggy"). The title scrolls away with the other columns unless the app pins it (`pinTitle`). Tried on the phone from a story that switches all of them.                                                                                                                                                                                                                                                                                                                    | Justin, 2026-12-19                                     |
| Labelled part actions     | `LabeledPart` takes `actions` (hub#1685): small controls at the end of the label's row, a count beside the label then. They stand on the middle of the label's line and out of it by a pixel or two, as a `Banner`'s action beside its sentence, not on its baseline as the count does (a key with only a symbol has none and would push the label down): the label keeps its place and the row the label's height. Where the part is too narrow for both they go under the label, still at its end, by the part's width (a container query, so the row lends the part no width: in a box as wide as its content, give the part one). From 24rem a long label wraps beside them instead. No fixed width under which they always go under: a short label and one key fit side by side in a narrow card.                                                    | Justin, 2026-12-19; axis and 24rem pending Justin      |

## Colour

Four grounds, switched with `data-theme` on any element (`.dark` aliases Ink): **Paper** is the
default app surface, **Tint** carries someone else's words (a quote, generated text), **Ink** is
the system's own voice (tooltips, toasts) and a dark section, **Indigo** is the ask. Components
never branch on the ground; every difference flows through the `--lf-*` variables in
`src/styles/grounds.css`.

A fifth kind of ground is not the kit's at all: a customer's own colours behind a preview of
their page or their QR code. `Ground` takes `background` and `foreground` (and an `accent`) and
mixes what a surface needs from the two in `src/styles/ground-custom.css`, the way the four
grounds are built: body and muted text and lines step back toward the ground, hairlines and
washes are the text colour made thin, surfaces lift toward white in a light room and toward the
text in a dark one, and the focus ring is the accent, or the text colour where the brand has
none. Depth, status and chart colours stay those of the kit ground it names. A test works the
mixes out for a few pairs and holds the text to WCAG; the pair itself should be 7:1 apart.

**Mode** is the other axis: `data-mode="dark"` on `<html>` turns every ground into its dark
counterpart. The ground still says who is speaking; the mode says how light the room is.

| Ground | Light mode          | Dark mode                                                        |
| ------ | ------------------- | ---------------------------------------------------------------- |
| Paper  | `#fbfbfd`           | `#1c1b26`, a step above the kit's Ink: a room, not a void        |
| Tint   | lavender `#edeafc`  | barely tinted `#1c1a29`                                          |
| Ink    | the kit's `#13121c` | the page's own values: a tooltip or toast is a sheet of the page |
| Indigo | `#5f50d0`           | deeper `#4a3eb4`, so the ask does not glare beside the dark page |

In dark mode Paper, Tint and Ink take Ink's recipes for depth, status, code and charts (light from
above on a dark face, near-black edges and shadows, the key inverted to a light face); Indigo keeps
its own. The washes of a chosen row, a status and a code line keep their first dark values, twice as
loud as light's (Justin, 2026-12-15, after a calmer try). `ThemeScript` resolves "as the system says" before
the first paint, `useTheme` keeps the reader's choice and fades the old page into the new one when
it changes. The token test checks contrast and completeness on all eight ground and mode pairs.

- **Indigo** marks focus, the caret and selection, links, checked and "on" states, the current
  tab, and the one `ask` button per view. It is never used on an icon or a heading.
- **Ink** is the committed action (`primary` button) and all text.
- **Status** colours are a UI-only extension. Each hue is the accent's lightness and chroma
  turned to its hue, so they sit beside Indigo. Info reuses Indigo and Tint.
- Every text and ground pair a component can form is asserted against WCAG in
  `src/styles/tokens.test.ts` (4.5:1 for text, about 3:1 for the kit's structural line).
- **Disabled** parts lose every shadow and gloss (they cannot move) and use the `disabled`
  tokens. No opacity tricks: the label stays readable. The one exception is a segment of a
  `SegmentedControl` that cannot be chosen, which fades only as far as its label still reads
  3:1 (see "Disabled segment").
- A **sheet** (menu, popover) keeps the ground's text colours, so its face is never white on
  Indigo: there it is a deeper Indigo.
- The **switch thumb** takes the colour that reads on its track (`thumb`, `thumb-on`): white on
  a light ground, light with its lip in both states on a dark one, Indigo on Indigo's white
  track. A dark knob on the lavender track read as a hole.

## Type

One family, Sofia Sans, in four weights: 400 body, 500 control labels and display, 600 heads and
errors, 700 only for `<b>`. JetBrains Mono only for strings a machine reads (IBAN, URL, code).

Sofia Sans is small on its em (x-height 488/1000): 16px of it reads like about 14px of Inter. So
the kit's document scale is the UI scale: `text-xs` 12, `text-sm` 13.5, `text-base` 16, `text-lg`
20, `text-xl` 24, `text-2xl` 36, `text-3xl` 54. Display sizes are tracked negatively, body sizes
not at all.

- **Density.** Control sizes are variables, not constants, so the choice stays open:

  | Density             | Controls (sm / md / lg) | Control and field labels | Checkbox, radio | Switch  |
  | ------------------- | ----------------------- | ------------------------ | --------------- | ------- |
  | `compact` (default) | 26 / 32 / 40px          | 15px (`text-control`)    | 16px            | 32 × 18 |
  | `comfortable`       | 28 / 36 / 44px          | 16px (`text-base`)       | 18px            | 36 × 20 |

  Set `data-density` on `<html>` or on any subtree. The values are variables in
  `src/styles/density.css`; components read them and never hard-code a control height.
  `text-control` is the one size that follows the density, for control and field labels and for
  a label standing next to a checkbox or switch. Reading text stays on the scale above; helper
  and error text is 13.5px in both.

- Sentence case everywhere. No capitals, no positive tracking, no uppercase labels above titles.
- Labels say what happens ("Angebot senden"), titles are sentences with a full stop.
- A placeholder is an example in italics ("z. B. Schreinerei Huber"), never a label.
- `tabular-nums` only where digits change in place or sit in a numeric column.
- Code is JetBrains Mono at 13px on a 22px line, ligatures off and tabs two wide. Inline `Code`
  is 0.84em of the sentence around it, so it keeps its size and breaks with it.
- Input text follows the density (15px compact, 16px comfortable) but is always 16px on touch
  devices (`pointer: coarse`), so iOS never zooms on focus.
- Sample copy is German first; "Auftragsbestätigung herunterladen" is the width stress test.

## Motion

One spring table (`src/motion/springs.ts`) feeds CSS (`spring-*` utilities, generated by
`bun run gen:motion`) and Motion.

| Spring    | Duration / bounce | For                                                                |
| --------- | ----------------- | ------------------------------------------------------------------ |
| `snap`    | 120ms / 0         | press down, hover, pointer focus                                   |
| `settle`  | 240ms / 0         | the default: popups entering, panels opening, an error showing     |
| `seat`    | 280ms / 0.22      | a small part seating: a check, a switch thumb, a button release    |
| `glide`   | 320ms / 0         | a mark travelling inside its container: tab highlight, thumb       |
| `sheet`   | 360ms / 0         | a dialog or toast arriving                                         |
| `leave`   | 160ms / 0         | every exit                                                         |
| `throw`   | 400ms / 0.15      | releasing a drag with its velocity (Motion only)                   |
| `recoil`  | 360ms / 0.3       | parts pushed together and let go: a pill's marks (transforms only) |
| `rebound` | 300ms / 0.5       | a stretched slider thumb coming to rest: its swing is the squash   |

- Everything a person triggers is a transition, never a keyframe animation, so it can be reversed
  mid-flight.
- **The mark travels.** Selection is one element that moves (tab highlight, segment thumb, switch
  thumb), not two that fade. A dot or a radio goes from **ring to disc**: open means possible,
  filled means chosen.
- A part that travels inside a container never bounces: it would poke through the wall. Bounce is
  for small parts seating in place, for things that were thrown, and for parts that were pushed
  together and are let go where the container leaves room for the swing (`recoil`: the marks of
  a `CopyPill` fan back out into the gap before its key).
- Popups grow out of their trigger (`--transform-origin`). Exits are shorter than entrances and
  do not travel.
- **A fold unfolds.** The answer of an `Accordion` and the content of a `Collapsible` come down
  4px with the opening edge while they fade in (`disclosureUnfold`); closing only fades. Their
  chevron leans 1.5px the way it points while its row is pointed at (`--motion-lean`) and turns
  on `seat`. Both go to zero under reduced motion. A `Sidebar`'s subpages do not unfold: its tint
  measures them while they move.
- Keyboard focus, menu highlight, error colours and page load do not animate. The page loads
  that do are a `Steps`, which draws itself in where it first shows (Justin, 2026-11-19), and a
  chart, whose lines are uncovered from left to right and whose bars grow in (Justin,
  2026-11-20). A text field's halo is not that focus: it is part of the field's depth recipe
  and eases on `snap` with the caret, also where it stands around a whole fitting (a
  `DateRangeField` with `steps`; Justin, 2026-12-15). The outline of keyboard focus still
  appears at once.
- **Typing does not wait.** What the keyboard does many times in a row is never waited for: a
  digit of an `OtpField` is readable in its first frame and only its seating springs. Its one
  halo glides to the next slot on `snap`, the fastest spring, so it is there before the next
  digit is (Justin, 2026-11-20: hopping looked hard; chosen over the slower `glide`). How often
  a motion is seen decides how much of it there is: a
  `ContextMenu`, opened all day and under the hand, only fades in on `snap`; a step that is
  finished or a file that arrives is rare and may take `settle`.
- `box-shadow` transitions only on small controls. Under reduced motion only opacity changes.
- Under reduced motion the pointer moves no part beyond its state's own travel: a knob held down
  does not stretch (`--motion-press-stretch`), an upload's symbol does not rise while a file hangs
  over, and a dialog under a nested one darkens instead of stepping back (Justin, 2026-12-15).
- Travelling parts are placed from measured offsets and moved with a CSS spring, not with a
  scale-based layout animation: that distorts shadows and breaks under CSS `zoom`. The offsets
  are written as plain numbers of layout pixels and made lengths where they are used
  (`calc(var(--thumb-left) * 1px)`): under `zoom` every engine treated a length in a custom
  property its own way, and Firefox drew the segmented thumb 1.4 times too wide.
- **What moves is a transform.** `translate` and `scale` are animated without laying the page
  out again; a width, an inset or a padding is laid out on every frame, which showed as a stutter
  on a 120Hz phone. A slider's thumb, fill and caps, and the fills of `Progress` and `Meter`, are
  all placed by `translate`. One shape changes its size as a whole: a `SearchDock` becoming its pill. There
  the size belongs to an empty shell that stands alone (nothing is laid out around it) and wears
  only the near part of the dock's cut; its long float, whose blur cost frames of 100 to 500ms
  when it was drawn at every size, stands on two layers that only move, scale and cross-fade
  (`depth-dock-shape`, `depth-dock-float`; Claude, 2026-12-04, after Justin saw it stutter).
  The other widths and heights that still ease, each because a transform cannot do it, are
  listed in `.claude/rules/motion.md` (Justin, 2026-12-15).
- **A place is a share, not a length.** Where a part's place depends on its container's width,
  it is a percentage of a box that has that width (a slider's lanes), never a length worked out
  from it (`cqw`). A percentage is the same computed value at every width, so it changes only
  when the value does: nothing travels on load or on resize. Firefox works a container length
  out against the window first and corrects it, and that correction started the transition.
- **What follows a finger eases on a plain bezier.** Safari can only run a curve off its main
  thread if it is a bezier that stays between 0 and 1, and an iPhone holds the main thread at 60
  frames a second. A slider's chase is therefore the `snap` spring written as a bezier
  (`--slider-chase`; a test keeps the two together). Springs with bounce cannot be written that
  way and run at 60 there, which is fine for a state change.
- **Inertia** (`src/motion/inertia.ts`): a dragged thumb is stretched by how fast it travels,
  trailing side lagging, and comes back on `rebound`. Decided once per move, drawn by CSS. A
  slider's thumb gives up to 6px; the thumb of a segmented control, five to eight times as long,
  gives by a share of its length (15% at a normal pull, a fifth at the most), or the same pull
  would not show on it. A part in a trough never lags through the wall behind it.
- **The segmented thumb** travels as two edges: the leading one sets off at once, the tail comes
  after (a stretch that follows the way it has to go, 30% at the most) and is let go so that the
  squash lands with it. The stretch grows on the trip's own curve, a frame after it: on the
  faster chase, an iPhone showed the tail of a thumb leaving the last segment past the trough's
  end. Over another segment a mouse makes it reach: its near edge goes a few
  pixels towards the pointer, its far edge half as far. Pulled, it stands under the finger on
  every frame, with no transition in between: on an iPhone a transition retargeted on every move
  stalled and then lurched. Its width follows its middle: over a segment's middle it is that
  segment's width, between two middles as far between their widths. (Switched at the border,
  even eased, it read as a snap.) It is dropped on the nearest segment; held, it gives like every
  fitting. Turning round is
  always a transition: the edge that holds still is a `translate`, not a `transform-origin`.
  It travels on `settle`, so the leading edge lands sooner and the tail arrives when a `glide`
  would have. Justin compared the two on his phone (2026-11-15) and could barely tell them
  apart, so what was built stays. A thumb without weight (`inertia={false}`) keeps `glide`.
- **What the thumb covers is chosen.** The labels of a segmented control are drawn a second time
  inside the thumb, in the colour of the choice, and stand still while it passes: a letter half
  under the thumb is half dark, and a label darkens as the thumb arrives, not when it is
  clicked. On the trough every mark is a ring; the disc closes in the thumb. The second set of
  labels is moved back by exactly what the thumb moves, and its stretch undone exactly: the
  thumb's shape and its inverse are worked out from the same eased numbers (registered custom
  properties) in the same frame. Eased apart, as first built, the copy drifted up to 4px from
  the labels under it and wiggled as the thumb passed.
- **A shape that re-forms** is a motion CSS cannot run: a calendar's selection is a
  polygon, and blending two polygons point by point crosses itself on the way. Its four numbers
  ride the `seat` spring by hand instead (`src/motion/spring-step.ts`) and the outline is drawn
  from them every frame, so it is a proper shape at every instant. Nothing is laid out and React
  does not render while it moves.
- **A mark whose goal moves** is the other. The tint of a `Sidebar` travels to an entry that is
  itself sliding, because the subpages of the entry it left fold away under it. A transition
  would be given a new goal on every frame and never arrive. The tint rides the `glide` spring
  by hand instead (`src/internal/travelling-mark.ts`) and heads for where its entry will come
  to rest, so it does not run past an entry that comes towards it. It writes four custom
  properties, never layout, and it stays inside its list while the list narrows to the rail.
- Four keyframe animations exist, for what runs without anyone's doing: the spinner, the
  indeterminate progress fill, the breathing of both under reduced motion, and the shimmer of a
  line of text that names work in progress. The shimmer is a paint, not a transform (the text is
  filled with a gradient that is pushed through it), so it is for one line, never for a block.
  A fifth runs once: the draw-in of a `Steps` (`steps.css`). Every step carries it whatever its
  state, so a step that is finished later is not drawn in again; its transitions do that. The
  draw-in of a chart is the sixth (`chart.css`): it only uncovers marks that already stand
  where they belong, so nothing jumps when it ends.
- **What joins a list later fades in; what is there on load does not.** A step that joins a
  `Trace` rises 4px into place on `settle`, and a mark that appears already done closes from the
  ring into the disc. The steps a list first shows stand still. A `Timeline` stands newest
  first, so an entry that joins it opens its room at the top and fades down into place; what
  stands below moves down with it. A list revealed from `display: none` stands still like one
  that loads (`LiveList`).
- **A grid closes up by gliding.** In a `FileGrid` and a `TableBody live` a tile or a row that
  joins fades in at its place on `settle` while what follows glides aside; one that is taken
  away fades on `leave`, and once it looks gone the rest glide into its place on `glide`,
  without bounce or scale. They move by a transform from where they were seen (`Glide`, read
  before React writes the change and played after it), so nothing is laid out while they move,
  and a glide that is still running is taken up from where it stands. What React only moves (a
  new sort) glides and does not fade in again. Under reduced motion they stand in their new
  places at once; the fades stay. A grid's own height changes at once; a live table keeps its
  foot instead. The box that scrolls it sideways, and a card's edge, would cut the last row on its
  way up, so while a row is still drawn below the table's new foot the room stays under it (a
  margin under the `<table>`); once the glides look finished (`visualDuration`, counted from the
  glides themselves) it closes on `settle`, and what stands below moves up with it. A row taken
  away meanwhile holds it again from where it is seen (one still fading is waited for, so the
  foot moves once), and a row that joins takes it. Under reduced motion the table's height
  changes at once (Justin, 2026-12-15, MO-16). A row carries the line
  under it: a table draws its lines where the rows are laid out, so a moved row's text slid
  through lines that stood still (#170). In a live body each row's cells draw the line at
  its foot instead, and it glides and fades with the row, one pixel higher than a plain table's
  (Claude, 2026-12-03; settled 2026-12-07 with #198's recommended option A, live bodies only: the other way was every table drawing its lines so).
- **Beside a pane, tiles move once.** While a `DetailPane` opens or closes, its column eases
  the content narrower or wider, and a `FileGrid` in it would drop or gain a column at certain
  widths on the way, every tile after the first leaping a row each time. The layout tells its
  content before the column moves on which spring and for how long (`WidthChange`, the column's
  own transition, shortened as CSS shortens one that turns back) and lets it look at the page as
  it will stand, its column held at the end for a moment and put back. A grid whose count of
  columns changes reads its final tracks there, lays that count out at their present width,
  puts every tile back where it was seen and lets the tracks' width, the tiles' offsets and the
  difference in its height go in one style change on that curve (`ColumnMove`): each tile
  travels one straight line in step with the pane's edge, its size changes one way only, the
  grid's foot moves with them and nothing stands outside the grid. It ends with the column's
  own transition, when the grid's `auto-fill` lays out the same tracks; a turn back starts again
  from what is seen. A file that joins meanwhile makes room as at rest, but the tiles it moves
  glide over the pane's whole time again from where they are seen: they land where they belong,
  on a path that bends. Under reduced motion the column does not ease and the tiles stand in
  their new places at once (Justin, 2026-12-15, #336).
- **A row of chips closes up at once.** In a `ChipGroup`, the field of a multi-select and a
  `SearchDock` a chip that is taken away fades on `leave` where it was seen, out of the row
  (`Glide` with `leaving: "free"`): its place is gone at once, and the chips after it and the
  field's words glide into it on `glide` by a transform, diagonally where one wraps back into
  the line above (Justin, 2026-12-15, #328). The chip that leaves lies under the chips, so what
  glides into its place covers it rather than two words standing on top of each other, and
  over the field's words, so a placeholder or what is typed never stands on its words; a chip
  that changes lines rides over the others for its trip (`wraps`), so it never dips under one
  neighbour to come up over the next. The row keeps its height until the chip has gone, so
  what stands below a line that empties does not move up under a chip that still fades. One
  that joins takes its place at once and seats in (`chipMotion`, the place adds no fade of its
  own) while those after it glide aside, the last of a line down into the next. A chip that
  comes back while it leaves turns round where it stands. Under reduced motion they stand in
  their new places at once; the fades stay. Only the chips move: what stands after the row in
  its line (a key that adds a filter) would jump, so such a key stands before the chips.
- **A card is carried, not dragged as a picture.** On a `DatabaseView`'s board a press lifts the
  card after 4px of travel (a pen 6px; a finger after holding it 300ms within 8px, the card taking
  its highlight meanwhile) into a copy in a layer over the page: the board scrolls sideways and
  would clip a card moved in place, its shadow and its lean. The copy is written on every move
  with no transition, the hand being the curve; it rises to `--motion-lift-scale` on `seat` and
  the long shadow of a sheet fades in under it on `settle` (only what moves casts a shadow). It
  leans with its speed across (`tiltFor`, at most 5°, around the point it is held at), stepped
  by hand on `rebound` towards a goal that moves, so a hand that moves again mid-swing never
  makes it snap. The cards below make room by a transform on `glide`, only when the place it
  would land in changes, and a sunken socket travels with them to that place; a column that
  grows past the others pushes the wells' floor down on `glide`, the one height that eases. Near
  an edge the board and the page scroll by themselves, gently at first. Let go, the change is
  written at once, everything glides on from where it is seen, and the copy flies into the
  card's new place on `seat` with the speed it was let go at. Escape, a lost pointer, a hidden
  page or a place the view refuses send it home the same way. Chosen cards travel as a stack
  with their count, which lands on the grabbed card; the cards under it stand in their places
  from the release while their copies fade. A copy hands over to the card it stood in for at
  once: the card shows in the frame the copy goes, with no fade in of its own, which left it
  see-through for a moment, a blink (#313). What the copy does not show, the pointer's
  highlight and the chosen mark, then comes in on its own `snap` (Claude, 2026-12-15). A
  finger that holds a card and lets go without moving gets the card's menu; the menu's own long
  press stays only where the board lifts nothing, as on the selection mark. Under reduced
  motion nothing leans, rises or flies: the copy goes and the card stands in its place.
- **A drag layer stands where the hand put it.** Outside the board, a drag made with pointer
  events (a row onto the pins, a node from the library onto the canvas) carries its copy in a
  `drag-layer` and outlines where it will land with a `drop-layer` (`src/styles/drag.css`): fixed
  in the window over the popups, in a portal on `body`, moved by `translate` from `--drag-x` and
  `--drag-y` (`--drag-w` and `--drag-h` for a size), written as plain numbers on every pointer
  move; the target is measured when the drag starts and when the page scrolls. As on the board,
  a finger lifts after a long press, so the page still scrolls under it. Like the board's copy,
  the layer has no transition, so reduced motion has nothing to take away;
  it takes no pointer events, so what lies under it still answers the hit test. In forced colours
  the copy keeps an edge in `CanvasText` and the outline 2px of `Highlight`. `travels` stays a
  list's mark, gone in forced colours as before. What stands still at a point of a surface (a
  key at a canvas edge's middle, a menu's anchor where a wire was let go) is an `anchor-layer`:
  `absolute`, of no size, at `--anchor-x` and `--anchor-y` (plain numbers, registered, nought
  until written), never moved by a transition, taking the pointer, kept in forced colours and
  under the drag layers and popups (hub#1279).
- **A figure rolls.** A `RollingNumber` moves each digit as a column of the ten digits, and every
  column rolls the way the number moves: 9 goes forward into 0 like an odometer, and a change
  that arrives mid-roll is a new goal for the same transition. The column's position is a
  registered number that only grows while the number grows (`--roll`, shown modulo ten), so no
  column ever rolls back through the digits to wrap. The window fades at its top and bottom
  edge in the empty room above and below the digits; a digit at rest is untouched (measured
  pixel-identical in three engines). A digit or a grouping dot that joins opens its place as it
  fades in, one that leaves fades and then closes: the one width in a line of text that moves,
  because the words beside the number have to be pushed, which a transform cannot do (a row of
  chips moves its chips instead, since each is a part of its own).
  A digit comes to rest on `settle`: one that bounced would show its neighbour for a moment.
  Page load shows the plain number.
- **A trend turns.** The arrow of a `StatChange` is one glyph turned per trend (up, flat, down)
  on `seat`; its colour eases on `settle`. Its amount rolls like the figure above it (a
  `RollingNumber` in percent), across zero too: the sign is a place of its own, so „+12 %“
  becoming „−3 %“ rolls instead of being swapped (Justin, 2026-11-20).
- **A notice for the page pushes it.** A `Banner` that arrives after load eases the page down
  through its own `Grow` and comes in 4px from the top edge; one that is there on load stands
  still. Closed, it leaves the way it came: it rises 4px into the top edge and fades on `settle`,
  the spring its room closes on. The one exit that travels, because the page travels with it: a
  faster fade left the room empty while the page was still rising into it (Justin, 2026-11-19).
- **What arrives pushes, it does not jump.** Where content below has to make room (a step that
  joins, an answer that arrives, the next tab's panel), the block around the change eases to its
  new height on `settle` (`Grow`), the one place besides an opening panel where height moves.
  It does not ease a height that a panel inside is already animating, a change of width, or
  anything under reduced motion.
- **A key makes room.** A key that joins a row beside a field (the Save key of a
  `StoredSecretField`) opens its place as a column from `0fr` on `glide`, so the field's edge
  glides aside, while the key fades in and seats from 0.96 on `seat`; leaving, it fades on
  `leave` and its place closes a moment later, once the key is out of sight. The place clips
  sideways only, with room at its end for the key's shadow and outline.
- **Words that are written arrive.** An answer being written fades in a few words at a time and
  never travels; a burst is pressed together, never queued. A conversation follows its foot
  while the reader is there, and leaves the reader alone once they have left it.
- **Code that changes shows the change.** In a `CodeBlockLive` the lines are matched to the ones
  before: a line that joins opens its row (`grid-template-rows` from `0fr`) and its text fades
  in, a line that goes fades on `leave` while its row closes, and what a change put into a line
  that stays (a value, a comma) arrives as new. A line that comes back mid-way turns round. A
  block that has just mounted, like the next tab's, does not animate its lines.

## Charts

A chart is read, so it is a panel: flat, no shadow or gloss on any mark. On an app's page it
stands on a `Card` under a `CardBar`, like a table, with the figure it explains above it (a
`Stat`). The rules, and why:

- **The data is the loudest ink.** Horizontal hairlines only (three to five, solid; a dashed line
  means "not final": today still being counted, or a run of estimates from a moment on, in the
  line's own colour over its wash; a series that holds no estimate, a closed period before, keeps
  out of the run with its own `incomplete: false`), no vertical grid, no axis line but a zero
  below the axis. Lines are 2px with round joins; labels `text-xs`, muted, tabular digits; text
  never wears a series colour, the colour stands beside it as a short line or a swatch. A value
  no line reaches (alone, or between two gaps) is a small disc in its series' colour, which grows
  into the pointer's dot where the pointer stands on it.
- **A place is a share.** The marks are drawn in a square of 1000 units that the SVG stretches
  over the plot (`preserveAspectRatio="none"`, strokes `non-scaling-stroke`, so a line stays 2px
  at any width; the monotone curve survives the stretch). Labels, dots, the crosshair and the
  readout are HTML in lanes: a layer the size of the plot moved by `translate` in percent of
  itself, anchored at its bottom right corner so it never adds to a page's scroll room
  (`internal/chart/lane.ts`). The server draws the final picture; nothing is measured on load,
  nothing jumps on resize or under `zoom`. The time axis drops its finer marks by its own width
  (container queries on each mark's level), the coarser ones stay in place.
- **Scrub, don't hunt.** The pointer anywhere in the plot's height finds the nearest moment; one
  readout on Ink lists every series there, the value first and the name after (a legend the
  other way round). It hops from point to point on the slider's chase; under a finger it is
  written on every move (`touch-action: pan-y`: a vertical swipe still scrolls the page). The
  keyboard walks the points with the arrows and each point is said; a hidden table carries
  every value, so the readout only adds.
  A chart whose points can be chosen (`onPointClick`) shows the hand over its plot; a click or a
  tap names the point the pointer or the finger stood on, Enter the one the keys are on.
- **Colour by job.** One series is the text colour (or Indigo with `tone="accent"`); several take
  the series colours in their fixed order and keep them when one is hidden; a period to compare
  with is the muted grey; status colours only where a series means good or bad. Six series at
  most: more is a table.
  A series with an identity of its own (a service with a brand colour) names its colour
  (`color`, one of the six or `muted`) and wears it in every chart, wherever it stands, so the
  colour, the symbol and the legend agree; it wins over `tone`. A chart names all of its
  series or none. Text on the muted fill is `--lf-on-series-muted`.
- **In forced colours a mark says what it becomes.** A contrast theme paints every background in
  the system's ground, so a filled mark would be gone. The one series of a chart, and a mark
  whose length or place says it all, is the system's text colour (`CanvasText`). What is context
  (a period to compare with, the value before, a line of the axis) is its grey (`GrayText`),
  and what the pointer or the keyboard is on its highlight (`Highlight`), the pointer's dot on
  a line too, as the ring that parts it from the line is gone. Marks told apart by colour
  (series, parts, states, heat steps) keep their own, as no system colour carries six, and take
  a 1px edge of the text colour inside their box, so the shape reads on any ground; their
  swatches in a legend and a readout do the same. Where an edge all round would be all of a
  thin mark, it takes only the part that says something: a `BarChart`'s column is edged at
  its value's end (the room between columns parts them), a `Tracker`'s cells stand between two
  rules, above and below. A fill in a trough (`Meter`, `BarList`, `Funnel`) is the highlight,
  as a `Progress` is, and a `Funnel`'s step before the grey; a `BarList`'s wash, which the name
  stands on, is only an edge in the highlight, as the name would not be read on it. The recipes
  are in `internal/chart/forced-colors.ts`; the fill in a trough is in `internal/trough.ts`, a
  `Meter`'s fill and the custom properties a chart sets for its parts are in the component, and
  a `Sankey`'s are a block in `sankey.css`. A test builds these classes with Tailwind and holds
  each to what it must make, and reads the `Sankey`'s block. Nothing changes where colours are
  not forced (Claude, 2026-12-04; settled 2026-12-07 with #198's recommended option).
- **An axis writes what its lines need.** The lines of a value axis decide their decimals
  together, from how they are written: compact, with as many decimals as the longest of them
  needs (a quarter step reads „0,25 $“, a step of 2,5 „2,5“, a quarter of a million „1,25
  Mio. €“). Each label then shows only the decimals it needs („0 $ · 0,25 $ · 0,5 $ · 0,75 $ ·
  1 $“); the caller's own fraction digits are for a value read alone and do not apply to
  the labels.
  Counts are marked in whole numbers only (`integer`, on where `format` writes no decimals):
  no line between two visitors, so a top of 1 is 0 and 1, and a top of 10 is 0, 5 and 10.
  Where that does not suit, a `BarChart` or a `TimeSeriesChart` takes the caller's `step`
  (`step={0.5}`, `step={2}`); one not above zero, or one whose lines would stand closer than
  24px, is ignored.
- **Motion is a state change.** New data re-forms the lines on `settle` (stepped by hand, as a
  path's `d` does not transition in Safari); bars are fills pushed by `translate`; rows that
  change rank glide (FLIP). A chart draws itself in once where it first shows.
- **The time is the calendar's.** Marks stand on whole hours, the 1st, 5th, 10th … of a month,
  quarters and years in local time, so summer time and short months do not shift them; where
  a mark turns into the next unit it names it (midnight its day, January its year).
- **Markers say what happened when, and stay out of the data's way.** A `TimeSeriesChart`
  marks a moment (a release, a press article) with a hairline under the lines and a small flag
  in a strip above the plot, and a span (a campaign, an outage) with a quiet wash. A marker
  belongs to the point whose stretch holds it: the interval decides, on the calendar, so on a
  chart of days the whole day is one point and its markers share a flag with their count; points
  further apart than their unit (quarters read by month) hold as many units as lie between them. One
  outside the data's range is not drawn; a span is cut to it. A flag stands centred on its
  hairline and, by the right edge, slides along so it never reaches past the plot (its
  `translate` is the smaller of half its width and the room to the plot's edge, in `cqw`).
  The readout lists a point's markers under its values, a span on every point it covers; the
  hidden table has a column for them, and the keyboard says them after the values. A marker
  with a link makes its flag that link, and Enter on its point follows it where it is the
  point's only one; a group's flag is no link. In forced colours a hairline is the text colour
  (a quiet one the grey), a flag of the muted ink is the text colour with its count in the
  ground, a toned one keeps its colour with an edge, a quiet one is a grey ring, and a span's
  wash gives way to two grey lines at its ends. Nothing moves but the fade a marker comes in
  with. The labels come worded: the kit writes them, it never makes them up.
- `BarList` ranks things by an amount along one baseline, one colour for every bar (their
  length says how much). Its rows are links where they lead somewhere.
- `BarChart` puts amounts by category in columns from one baseline, side by side or stacked as
  parts of a whole (a 2px gap of the ground between two parts, never an outline); a column is
  a fill pushed by `translate` and rises in on first show. The category under the pointer is a
  soft band. The readout of a stack leaves out the parts that are written as nought there, a
  part of 0,004 that reads „0,00 $“ too (Justin, 2026-12-15: a day with one paid service read
  six lines of „0,00 $“), and adds the sum only where two or more parts are named: one part
  alone stands without it, and where nothing was counted the sum stands alone (Justin,
  2026-12-15). The sum is that of every part, so it can be a rounding step above its lines. The
  keyboard's announcement says the same. Side by side every series is named, nought too: its
  column is a place that stays (Justin, 2026-12-15). The legend and the table behind the chart
  keep every series and every value.
- `Sparkline` is the trend under a `Stat`'s figure or in a table cell: no axes, no readout, the
  latest value a dot. Plain markup; its wash is a mask, so it needs no id.
- `SegmentedBar` is one whole in parts, thin beside the figures that name them, tall where it
  stands alone with each share printed in its part where it fits (never cut). Each part is the
  whole bar cut down by `clip-path`, so a change moves the cuts and lays out nothing. Pointing
  at a part quiets the others. It replaces a donut: a length reads more exactly than an angle.
- `Tracker` is a strip of days, hours or runs, each a cell in its status colour, the status
  always in words in the readout and the list. Where the status changes on the way along the
  strip, its readout swaps the status as a `NavigationMenu`'s sheet swaps its content: the new
  one arrives from the side the reader goes to, a moment after the old one has begun to leave,
  and the sheet eases to its new size. `Heatmap` is a year of days in weeks, a one-hue ramp
  from the empty trough; on a phone it scrolls sideways from its newest week.
- `HeatGrid` is the heat scale over rows and columns the caller names: a week by weekday and
  hour (`weekByHour`, from the locale's first day of the week, which `firstDayOfWeek` says by
  itself), retention as a row per day of first visits with its visitors in front and a column
  per day after. The line above reads the cell under the pointer or the keyboard and names the
  cell with the most while nothing is read; the scale stands at that line's end (under it, at its
  start, where the head is narrower than 32rem: by width, never by what the line says, so the
  grid never moves), and the figure ends with the last row; a cell that cannot be counted yet is blank with a
  dashed edge, apart from nought, the trough. A value is written in its cell where every cell has
  room for the longest one (a container query on each cell, its width from that value's length in
  characters), so values show in all cells or in none and the page measures nothing. Its steps are
  `Heatmap`'s quartiles. The scale itself is exported (`heatSteps`, `heatStepBounds`, `heatStepOf`,
  `heatStepColor`, `heatStepTextColor`, `HeatLegend`) for a figure of one's own, a map of countries,
  that should read the same.
- `Funnel` is a flow and what it loses: a row per step with its count and the share kept from
  the step before; its bar is its share of the first step, and the faint bar behind it the
  step before, so the loss is the gap between the two. The rates share one column, as wide as
  the widest („100 %“), so the counts line up and every bar ends where the rates end.
- `Bullet` is goals and where they stand: a thin bar for the value, a tick across it for the
  goal, quiet bands behind for poor, fair and good, and the figures in words („38.400 € von
  50.000 € · 77 % vom Ziel“). Each row keeps its own scale; narrow, the figures go under the
  name. The scale runs 4px inside the track's round ends, so the value's cap sits in the
  track's end, centred on the same point; each band ends round, as the track does (Justin,
  2026-11-21). In forced colours, which drop every wash, the track keeps an edge in `GrayText`,
  the goal is a tick in `CanvasText` and each band ends in a thin `GrayText` line (Claude,
  2026-12-05; settled 2026-12-07 with #198's recommended option).
- `Waterfall` is how a result is built from gains and losses: each step a column floating from
  the running sum, a total standing from zero, a hairline carrying the sum from the side of
  one to the side of the next. Under each column its name and its change with the sign; a name
  too long for its band is hyphenated by the language's rules. A floating column is cut down
  by `clip-path`. A column that stands on zero is square there; every other corner is round,
  except where a hairline meets it: there it is square, so columns and hairlines read as one
  staircase. The hairline lies on the side of the column it leads to, its edge on the sum, and
  where it passes the column it leaves on the far side, that column reaches its other edge, so
  it is flush with both (Justin, 2026-11-21).
- Where a chart reads separate things one after another (the columns of a `BarChart`, the
  steps of a `Waterfall`, a change of status along a `Tracker`), its readout swaps its content
  as the `Tracker`'s does; a line read point by point changes its words in place.
- `Dumbbell` is before and after per row: two dots on one shared axis joined by a line, the
  before in the muted grey, the after in the text colour, and the change written at the row's
  end with its sign („+8 %“), so its direction is never told by colour alone.
- `Sankey` is where an amount goes: nodes stand in columns as bars as high as what passes
  through them, each flow a band as wide as its amount that leaves level and arrives level.
  The layout is d3-sankey's method written out (`internal/chart/sankey-layout.ts`, shared with
  the slide part to come): a column by the longest path from a source (`align`), bands scaled
  so the fullest column fills the height, nodes moved towards level flows (`order`). One hue
  by default, as a `Funnel` is: the bars in the text colour, the flows a thin wash of it; a
  node names a series colour only where it means something, and its flows wear it from their
  `source` or `target` end, or blend from one into the other (`gradient`). A flow is a fill,
  two cubic edges, not a wide stroke, which folds over itself in a steep bend; it runs from
  the centre line of one column to the next in the stretched SVG, and the opaque bars, HTML
  lanes cut by `clip-path`, cover its ends. A label stands beside its bar where the room
  between its neighbours holds it; over the flows it stands on a halo of the ground. Pointing
  lights a node's flows or a flow's two ends and quiets the rest; the readout stands under or
  over what it reads, so the lit marks stay in sight, travels between marks on `settle`
  (Justin, 2026-12-03: the scrub's quicker chase looked jumpy and harsh here, where the marks
  stand far apart) and holds for 160ms while the pointer crosses the ground between two. A
  click pins (`active`); the keyboard follows the flow, node to flow to node. New figures
  re-form it on `settle`, stepped by hand so bars and flows move in the same frame: a flow
  that joins grows out of its nodes, one that leaves shrinks into them. Wider than its place,
  it scrolls sideways, and the readout stays inside the chart's box: where its mark stands at
  the box's edge or is scrolled out of sight, it stops at that edge (over the mark, if need
  be), so it never widens a phone's page. Its look (bar width, the gap beside a bar, label layout, the strength
  of a flow, a column-by-column draw-in) is still to be picked from rendered options.

## Numbers and time

Every number and moment is written from one place (`src/lib/format.ts`), so a table cell, a
chart, a `RollingNumber` and a sentence say the same value the same way.

- **German by default**, in any part and helper that writes one: „1.234,50 €“, „38 %“,
  „12. Nov.“. `locale` changes it. Under a `LocaleProvider` the parts take its tag (`en-US` for English)
  where no `locale` is passed; the helpers themselves stay German unless told.
- **Never „-0“.** A value that rounds to zero has no minus (`signDisplay: "negative"`).
- **A position in a span of time** (`formatClock`) is written as a clock, without a unit and
  the same in every language: „0:42“, „12:05“, „1:02:03“, in whole seconds counted down. A
  player sets it beside the length („0:42 / 3:10“).
- **A percent is a share**: `formatPercent(0.38)` is „38 %“. A change carries its sign
  (`signDisplay: "exceptZero"`, „+12 %“), as a `StatChange` says it.
- **Money has cents** where one amount is read (a price, a row of an invoice); a dashboard's
  figures are whole euros (`maximumFractionDigits: 0`).
- **When something happened** is said as people say it (`RelativeTime`,
  `formatRelativeTime`): „gerade eben“, „vor 5 Minuten“, hours within the day, then the days
  of the calendar („gestern“ is yesterday, not 24 hours ago), and from a week on the date, as a
  `Timeline` writes it. It keeps up on one clock for the whole page and changes without motion.
- **A time that counts on** (`useNow(every, from)`), a counter („läuft seit 12 s“) or a clock,
  reads the page's clock of its period. That clock turns over on whole periods (a second on the
  second, a minute on the minute), stands still in a hidden tab, and is shared by everyone who
  reads it, `RelativeTime` included. `from` is the server's moment: the server and the
  browser's first render draw it, then the reader's clock counts.
- **A date written out** (`formatDate`) has its day, the short month and the year: „30. Nov.
  2026“, „Nov 30, 2026“ in English, „30. Nov. 2026, 14:05“ with `withTime`. A date without a
  time (`"2026-11-30"`) is a day of the calendar and stays that day in every time zone; a
  moment is written in the reader's zone unless `timeZone` names one, which a page rendered on
  a server does.
- **The server has no clock.** A page rendered ahead of time cannot read the time, and does
  not know the reader's day or zone. What depends on today (`RelativeTime`, the presets of a
  range, the ring of a `Calendar`) is worked out in the browser, unless the page passes the
  moment (`now`, `today`, the `from` of `useNow`). Without it, a `RelativeTime` on the server
  writes the moment itself („21. Nov. 2026, 14:05“) in Berlin time, the browser's first render
  says the same, and the words follow once it has started; `useNow` gives `undefined` there.

## Icons

`<Icon icon={…} />` is the only way icons enter. 14px in small controls, 16px in default ones,
18px in large ones; the stroke 7.5% of the icon's size (0.9px at 12, 1.2px at 16, 1.5px at 20,
2.4px at 32), so every size is one drawing scaled and carries the weight of the text beside it;
the text colour of their context. The few marks
that sit inside controls at 10 to 12px (tick, dash, chevron, close) are drawn in
`src/internal/glyphs.tsx`, because library icons blur at that size.

In forced colours (a contrast theme in Windows) an icon takes the colour of the text around it:
the link colour in a link, the button's in a button, the grey of a disabled control. The colour
class it was given counts for nothing there, also one in a variant (`group-hover:text-fg`). An
`<svg>` follows its parent's forced colour only while its own colour is inherited, and a muted
icon otherwise stood near black on a black canvas. So `Icon`, the glyphs, the `Spinner` and the
arrow of an action carry `forcedInk` (`src/internal/forced-colors.ts`), and a new drawing in
`currentColor` that takes a `className` carries it too.

## What exists

Every component belongs to one of the four matters, and takes its treatment from it.

| Matter  | Components                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Panel   | `Text`, `Muted`, `Heading`, `Link`, `BreakAt`, `Separator`, `Badge`, `Alert`, `Avatar`, `Icon`, `Spinner`, `Field`, `Fieldset`, `Form`, `Table`, `Ground`, `Wordmark`, `Logomark`, `Code`, `CodeBlock`, `CodeBlockLive`, `CodeTabs`, `DiffView`, `Container`, `Section`, `SiteFooter`, `Prose`, `AnchorHeading`, `Callout`, `Quote`, `Breadcrumbs`, `SideNav`, `TableOfContents`, `Pager`, `ParameterList`, `ReferenceEntry`, `Figure`, `DocsLayout`, `ScrollFade`, `Shimmer`, `Trace`, `Grow`, `Sidebar`, `AppShell`, `AppFramePreview` (a flat picture of the two), `PageHeader`, `Empty`, `Skeleton`, `ReflowGridSkeleton`, `Pagination`, `CursorPager`, `Stat`, `RollingNumber`, `RelativeTime`, `AvatarGroup`, `DescriptionList`, `DescriptionGrid`, `DetailPane`, `LabeledPart`, `StickyRail`, `ReflowGrid`, `SideNavTree`, `Banner`, `FirstLine`, `Timeline`, `Steps` (its marks are a checkbox's sockets and plugs), `Toolbar` (the tray its keys stand in), the rows of a `FileUpload`, `Message`, `Conversation`, `Sources` (its card is a sheet), an `Attachment` in a message, `FileGrid`, `FileKindSymbol`, `FileThumb` (its mark is a socket), `MiddleTruncate`, `EditableName` (a field with no socket of its own), `MediaPreview` and `MediaFrame` (a picture on the well), `IconTile` (`variant="raised"` wears a fitting's face), `FileDropArea` (its plate is a sheet), `ShortcutList` (its keys are a `Shortcut`'s), the list of a `DatabaseView`, the charts `TimeSeriesChart`, `BarList`, `BarChart`, `Sparkline`, `SegmentedBar`, `Tracker`, `Heatmap`, `HeatGrid`, `HeatLegend`, `Funnel`, `Bullet`, `Waterfall`, `Dumbbell` and `Sankey` (see Charts); `Accordion` and `Collapsible` are structure by line; `Seam` is the edge between two sections' plates, the one panel with a shadow |
| Fitting | `Button`, `ButtonGroup` (one fitting, several keys), `CopyPill` (its key and its marks), `CopyPage` (a `ButtonGroup` of two keys; its menu is a sheet), `SegmentedControl`, `SectionSelect` (a quiet key; its list is a sheet), `ThemeSwitch`, `Tabs`, `StatTabsList` (figures as tabs), `Select` (its trigger), `SelectField`, `Kbd`, `Shortcut` (its keys), `Chip` (a plug), `Toggle`, `ToggleGroup` (one fitting whose keys stay down), `CopyButton`, `RadioCard` and `CheckboxCard` (a bevelled card whose mark takes the press), a `Card` with `variant="bevel"` or `"gloss"`, the `ActionBar` (a fitting that floats, `depth-dock`), the `SearchDock` (its dock, pill and key float as the bar does; the chips in its field are plugs), the `SaveBar` (the bar's cut; `variant="band"` is a flat strip), the cards of a `DatabaseView`'s board (on the bevel), an `Attachment` in a prompt (a chip), a `FileTile` (a bevelled card), the thumbs of a `Switch` and a `Slider`, what is chosen in a `Calendar`, the block of a `Cta`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Socket  | `Input`, `TextField`, `InputGroup`, `SearchField`, `ColorField`, `ColorSwatch` (chosen, it rises into a fitting of its own colour), `CopyField` (a socket that is pressed as a whole), `Textarea`, `TokenField` (its chips are flat, its list a sheet), `NumberField`, `Combobox`, `DateField`, `DateRangeField`, `TimeField`, `OtpField`, `SecretField`, `StoredSecretField`, `PromptInput`, `Checkbox`, `CheckboxGroup`, `Radio`, `Switch`, the zone of a `FileUpload`; the troughs of `Slider`, `Progress` and `Meter`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Sheet   | `Menu` and `ContextMenu` (their rows also from `MenuEntries`), `Select` (its list), `Popover`, `HoverCard`, `Tooltip`, `Dialog`, `AlertDialog`, `ChoiceDialog`, `ConfirmDialog`, `Drawer`, `Toast`, `Command`, `NavigationMenu` (its panel), the consent banner, the bar of a `SiteHeader` (frosted, `depth-bar`); `Card` (an `EmptyCard` is one) and `CtaMessage` are resting sheets                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

- **Select** has a raised trigger, not a field: it is pressed, not typed into. In its list no
  column is kept on the left for a mark: an option's words start where its group's label does.
  The chosen option carries the disc at the right end, the rings left out to keep long lists
  calm; where the options have a detail at the right, the chosen one stands on the tint instead
  (see "Chosen rows" below; a `Combobox`, a `Menu` and the times of a `TimeField` do the same).
  Options may carry an `icon` and a `detail` (`items: [{ value, label, icon, detail }]`). The
  icon stands before the label; the detail is a quieter second fact at the right edge, with
  tabular digits (a price, a unit, a code). Both are muted, and both show in the trigger as well.
  Every option has an icon, or none does. When space runs out the label gives way, not the detail.
  Where a symbol of the kit will not do, an option carries a `mark` instead: a picture of its own
  in its own colours (a company's logo), or several as an array („Alle“ with each engine's logo).
  Each stands in a square of the icon's size, and the pictures keep a column as wide as the most
  any option carries, so every label starts in one line, in the list and in the trigger. The
  pictures are decoration: the label names the option. Where logos and symbols should stand on
  one plate, every mark is an `IconTile size="xs"` and the select says so (`marks="tile"`): each
  then stands in a square of 22px, 4px apart, and the column gives up the row's padding above
  and below, so a row is no taller than its words make it.
  A `SelectContent` left empty lists the root's `items` itself, each group under its label (a
  group whose label is left empty lists its options without one, above the others), and an
  option marked `disabled` stands in the list in the disabled text colour. `value` and
  `onValueChange` take the type of the `items` values, with `null` for nothing chosen in a
  select of one value.
  **SelectField** is the select of a form: label, select, hint and error as one part that a
  server page can place. The label is not a native one (it would press the trigger); a press
  on it puts the focus on the trigger. A required one that is left empty says so in the kit's
  own line (`requiredMessage`), not in the browser's. With `layout="inline"` the label and the
  trigger share one row (a list of settings, the choices of a triage), the trigger 10rem at the
  end and the help under the row; where the row is too narrow, the trigger goes under the label.
  The rows of one card go into a `FieldRowGroup`: their triggers and inputs line up in one
  column, narrow together, and go under their labels together, never one row alone.
  **TextField** is the same part for one line of text: label, input, help and error, the same
  `layout`. Its input is natively `required`, so any form refuses it empty; the kit's `Form` also
  refuses spaces alone and says so in `requiredMessage`'s words or the browser's. The browser
  fills in nothing unless `autoComplete` says what.
- **SegmentedControl** may be filled from data as a `Select` is: `items` in place of `Segment`
  children, each `{ value, label, disabled? }`, and `value` and `onValueChange` take the
  entries' own type, so a page hands over its setter as it is. It came from the hub's
  `SegmentControl` and `UrlSegmentedControl`, which wrote the segments out the same way each time.
  A segment that cannot be chosen has its label in the disabled text colour, on the trough and
  in the thumb as it passes, and does not lighten under the pointer.
- **SectionSelect** switches the sections or views of one card from a corner of its `CardBar`,
  where a row of tabs or a `SegmentedControl` would crowd the bar. It is a quiet key that reads
  as a label: the current section's symbol, name and badge and a small chevron, on no face of its
  own; a press opens a `Menu` of every section, the current one with the disc. `corner` says
  which end of the bar it sits at: the chevron stands on the side away from that edge, the
  label's ink lines up with the bar's padding (the key's own padding reaches out over it), and
  the list opens aligned to that edge, so it grows into the card. The chevron turns while the
  list is open. It came from the hub, where the segmented switches in the corners of its cards
  became this select. `label` names the list and goes unseen before the section in the trigger's
  name („Bereich: Kommentare 3“), so a screen reader hears what is chosen among and what is
  chosen. It is hidden text inside the trigger, not an `aria-label`: that would leave out the
  badge's words, and the name must hold every word that shows. Sections of kinds (services and
  integrations) are grouped in `sections` as `{ label, sections }`: each group is a radio group
  of the menu under its group label, the arrows and typeahead run on across the headings, which
  are not rows, and sections given before the groups stand at the top without one. A chosen
  section in a group adds the group's heading to the trigger's unseen name („Dienst (Dienste):
  Anrufe aus“), so two sections of one name in two groups are told apart (hub#1409); the list
  keeps `label` alone as its name. A section
  may carry a `mark` in place of its symbol (a service's logo chip, a coloured tile), drawn as
  a `Select` draws its pictures: a square of the icon's size, in a column as wide as the most
  any section carries, so the labels start in one line beside symbols too; the trigger shows
  the chosen section's picture at 14px (hub#1347, the calls filter of the Costs page). A long
  list scrolls inside its sheet, at most 20rem tall and never past the window's edge
  (`listScroll`, shared with `Combobox`): the focused row stays in view, a group's heading comes
  into view with its first row, and a pointer opens the list with the chosen row in its middle.
  A section may carry a `detail` („neu“, „vor 2 Tagen“, a count), muted at its row's end in the
  list only, as a `Select`'s detail; the chosen row then stands on the tint in place of the disc
  (`MenuRadioItem`'s `detail`). `busy` sets `aria-busy` on the trigger while the page for a new
  choice loads; nothing is drawn, and the trigger stays usable (#276).
- **TokenField** is a `Textarea` in which values are written as chips: a template that reads
  values of earlier steps („Sterne: {{trigger.stars}} von 5“). The value stays a plain string;
  each match of the caller's `pattern` that `renderToken` draws is one chip in the line, 20px on
  a line of text and set at the line's top in a box one line tall, so a chip never moves the
  line. A chip is deleted and stepped over whole; a press on it selects it. Typing the trigger
  („/“) at a word's start opens a list at the caret, a sheet like a `Combobox`'s, grouped and
  ranked as the reader types; the focus stays in the field (`aria-activedescendant`). It is a
  `contenteditable` whose content React does not own: every change goes through the browser's
  editing commands, so undo and redo are the browser's own. Zero-width anchors stand beside
  chips at a line's edges, where no browser would let the caret stand otherwise; they are read
  as nothing. The chips are `flat` (as in a `ComboboxChips`) by default, `plug` on request; a
  value that reads nothing is drawn in the warning's colours with its symbol. Which look is the
  default is Justin's to pick (story `ChipLooks`).

  Its listbox is built by hand, although components never reimplement what Base UI provides:
  Base UI's lists (`Combobox`, `Autocomplete`, `Select`, `Menu`) each own their input or their
  focus, and none takes a `contenteditable` as the field it filters from, nor a caret inside
  text as the place it opens. So the sheet, its placement at the caret, its motion and its
  dismissal are Base UI's `Popover` parts, and only the rows are ours: `role="listbox"` and
  `option`, the highlight walked by the arrows from the field through
  `aria-activedescendant`, the rows' looks from `listItem` and `listGroupLabel`, and a status
  line that says when nothing matches. Should Base UI's `Autocomplete` come to accept a custom
  input, this part is to move onto it.

- **ColorField** with `contrastWith` says under it how the colour reads on that background, with
  the tick's or the warning's symbol (`minContrast`, 4.5 as text needs); it only warns. A caller
  that judges the colour by something else words the line (`contrastLabel`: „Kontrast 3,1 : 1,
  zu schwach zum Scannen“), and one that cannot take such a colour (a code that has to scan)
  refuses it itself: it flags its `Field`, says why in the `FieldError` and leaves the line out.
- **ColorSwatch** is one colour out of a palette (the colour of a label, a code, a chart's
  line), in a `ColorSwatchGroup`, which is a radio group: the arrow keys move the choice and
  `name` submits it. A swatch is a flat disc in a socket ring that comes closer under the
  pointer; chosen, it fills the ring, rises into a fitting of its own colour and carries a tick
  in black or white, whichever reads on the colour, so the choice never rests on colour alone
  (see Colour swatch under Decisions). `color` is a value or a custom property and `label` the
  colour's name for assistive tech. A palette keeps to a row or two; where any colour may be
  taken, a `ColorField` stands beside it.
- **Chosen rows** of every list (a `Select`, a `Combobox`, a `Menu`, the times of a
  `TimeField`) follow one rule, by what stands at a row's right end. Nothing: the mark stands
  there, the disc for one choice, the tick for what is on or off. A detail (a price, a place):
  the chosen row stands on the tint instead, as the current page of a `Sidebar` does, because a
  mark after the detail would be a third column. The tint fades in and out on `settle` while
  the highlight under the pointer stays instant, and chosen rows that touch are one shape: only
  the block's outer corners are round, and a corner eases square or round as a neighbour is
  taken or given up. A row of a menu may carry a 16px symbol (`icon`) that darkens with it.
- **Textarea** keeps its resize grip clear of the rounded corner: its right and bottom padding
  are transparent borders, and browsers draw the grip (and the scrollbar) inside the border. In
  Chromium and Safari the grip itself is ours, two short strokes; elsewhere it is the browser's.
- **Tooltip and Toast** are the system's own voice and speak on Ink on every ground. In dark
  mode Ink speaks as the page does, so they are sheets of the page, set off by edge and shadow.
- **Dialogs** rise 8px into place and leave by fading. An `AlertDialog` has no close button and
  puts the focus on the answer that changes nothing.
  A `ChoiceDialog` is an `AlertDialog` with two ways on and a way back: its three answers stand
  one under the other at full width, the usual one first as the primary key, the other as a
  secondary key, the way back last as a quiet one, and it opens on the way back. It came from
  the hub's question before a file with short links goes (Claude, 2026-11-28; Justin to confirm).
  A `ConfirmDialog` asks before one action that cannot be taken back: the way back and the
  action side by side, the action last as a danger key, and it opens on the way back. While the
  action runs, its key shows the spinner at its own width, the way back is off but keeps its
  place and its focus, and Escape is refused; why the action failed stands between the text and
  the keys, as an `Alert`, until it is tried again. It came from the hub, where four pages asked
  the same question (Claude, 2026-12-03; the wait kept by Justin, 2026-12-15).
- **Toasts** stack bottom right, newest in front. One enters from below, leaves by fading where it
  is, and one that was swiped away keeps going. Its key and its cross stand in the middle of its
  height; the tone's icon stays with the title. Its key answers it: pressed, the toast leaves
  before the action runs, so „Rückgängig“ is not offered a second time.
  The stack stands clear of what is docked at the window's foot: it reads `--toaster-lift` from
  the page's root and rises 12px above it. `ActionBar`, `SearchDock` and `DockStack` set that
  by themselves and a page's own docked part with `useToasterLift`, but only while the part
  really stands at the foot and under the toasts' column (a narrow bar in a wide window moves
  nothing). The stack is quicker than the bar (`settle`), so it is out of the way before the
  bar is seen, and it waits for a leaving bar to fade before it comes back down.
- **Consent** is a card in the bottom right corner (spanning the width on a phone) that does not
  take the page away: no scrim, nothing inert, Escape and a click elsewhere are no answer. It is
  a sheet on the page's ground, white on a light page and dark on a dark one. „Alle ablehnen“
  and „Alle akzeptieren“ stand side by side as two identical raised white keys, the law's
  requirement and the look's; „Einstellungen“ is a quiet third key under them. The first layer
  states what the law asks for there as three short facts (Zwecke, Empfänger, Profile) between
  hairlines. The settings are the same card grown taller (`Grow`): the views swap in place, the
  arriving one slides in from its side after the leaving one has faded, and the row of answers
  never moves; the third key turns into „Auswahl speichern“ where it stands. Answering in the
  settings flips the switches one after another before the card leaves, so the reader sees what
  was stored. The way back is a link among the legal links of every footer.
- **Avatar** is a circle in the text colour: a person is not a part of the machine. A project
  or an app is a rounded square (`shape="square"`), its corner growing with its size as an app
  icon's does. Its picture may come from a host the page does not run (`src`): it is asked for
  without a referrer, and the initials of `name` stand until it has loaded or where it fails.
- **Fields with something beside the text** (`InputGroup`, `NumberField`, `Combobox`, the date
  and time fields) are one socket: the wrapper wears the field and the input inside goes bare.
  A press anywhere on it lands in the input. In a row too narrow for it, it gives way as a plain
  `Input` does: the bare input claims no width of its own, so two such fields side by side share
  a phone's row instead of holding it open. Inside a `ButtonGroup` (step arrows joined to it)
  it stays a field: its own keys belong to the socket and do not become keys of the fitting,
  which would lift it under the pointer and press in. A field that only opens a list is not a
  quiet `Button` laid over an `InputGroup`: its hover greys the socket and its press shrinks it
  inside the edge, which reads as pressed (the hub's period field, #282). It is a `Select`, or
  a `DateRangeField` with `calendar={false}`.
- **Link** keeps link semantics and an underline; `quiet` takes the colour around it. A link is
  never drawn as a button: style an `<a>` with `buttonVariants()` for that. `row` is a row's name
  in a list or a table, the link that opens the row: in the text colour, underlined only under
  the pointer or the keyboard (the underline fades in as a breadcrumb's does), one line as wide
  as its words, cut with an ellipsis where its cell ends (Justin, 2026-12-15).
  On a touch screen it reaches 12px further up and down, as padding inside the cut, which a
  negative margin takes back from the layout. It is for links inside the app: the arrow of an
  `external` link would be cut away with a long name.
- **BreakAt** gives text without spaces places to wrap that read well: an address after its
  slashes (`at="url"`, not between the two of `https://`), an id after its dots and underscores
  (`"id"`), or where a pattern of the caller's matches. On a phone „go.lanfermann.dev/“ then stands
  over „kornprobst“, not „go.lanferm“ over „ann.dev/kornprobst“. It only adds places (after a
  hyphen a line may still break) and does not hyphenate. A piece longer than a whole line breaks
  inside itself only in a box whose width is set from outside (a fixed width, or a flex or grid
  item with `min-w-0`); otherwise the box grows to it, as a table cell does.
- **Table** is a real table, hairlines between rows, no stripes. In an app it stands straight in
  a `Card` under a `CardBar` that names it (its heading, and „Alle Angebote“ at the end): the
  card's edge holds it, the column names stand on the well, the outer cells keep the card's
  20px, and the last row has no line under it. Elsewhere (a reference, the docs) a 2px rule
  opens it. Rows of data are set close: 15px text with 8px above and below, a row at least a
  large control high, what stands inline (a badge, avatars, a checkbox) centred on the text,
  figures in the text colour, rows selected one after another one wash. A state in a column is a
  `Badge` with a dot (`dot`): the neutral badge carries the word, the dot the hue, so a column of
  states is quieter than the names. Numbers stand right in tabular digits. It scrolls inside itself when it is too wide, and its
  edges fade where more columns wait while the rule above stays whole. A table of
  sentences (`content="text"`) starts every cell at the top of its row. On a phone a table of two
  or three columns of text can stack (`stack`): each row becomes a block under its first cell,
  every other cell named by its column, and the roles stay written out so it is still a table to
  assistive tech. Rows that come and go while it is read (a file browser's list) take
  `TableBody live`: they join and leave as the tiles of a `FileGrid` do, and the table keeps its
  height until the rows below have glided into the gap of one taken away. A column that matters
  less leaves where there is no room for it (`showFrom` on its heading and cells): by the screen
  (`sm`, a phone folds it away) or by the table's own box (`@xl`), which is a size container, so
  the column follows the card or pane the table stands in and the page wraps nothing. Its value
  then stands in another column too, so nothing is lost on a phone.
- **Dates and times** are typed the German way and read when the field is left ("30.11.",
  "301126", "14.–30.11.", "9 Uhr", "930"); they show text and submit ISO values. Text that cannot
  be read stays to be corrected, and the field says why at once. `DateField` and
  `DateRangeField` open the `Calendar`; `time` adds a time of day, set under the calendar in a
  small `TimeField`. `TimeField` is typed or picked from the times of the day; `hourCycle={12}`
  writes them with AM and PM. On a dashboard a `DateRangeField` carries `presets`
  (`lastDays(7)`, 28, 90), worked out from today: a column of rows at the left of the calendar
  with the chosen-row disc, taken with one press, and the field names the range it is („Letzte
  28 Tage“) and reads the name back when it is typed. `onPresetPick` hands the page the id of
  every preset taken (`presetId`: its `id`, else `last-28`), pressed or typed by name, before
  `onValueChange` and also when the range stays the same. A range that runs through today opens
  the calendar on today's month. Under a `LocaleProvider` with `en` the two date fields are
  typed and written the American way, month first ("11/30/2026", "11/30", "11/14 to 11/30"),
  and `lastDays` is named "Last 28 days"; the clock stays the field's own. With
  `granularity="month"` a `DateRangeField` picks whole months (costs, a monthly report): a year
  of twelve months, four to a row, with the calendar's cells and selection; one press takes a
  month and a second the range up to another (`singleMonth`: one month per press). The value
  is still days, the first of the first month to the last of the last; the field writes „Sept.
  – Nov. 2026“ (the year once; „Nov. 2026 – Jan. 2027“ across years) and reads months typed
  („Sept. – Nov. 2026“, „11.2026“), and `min` and `max` leave out the months wholly outside
  them. With `calendar={false}` the sheet is the
  presets alone, a list as wide as the field, and the field reads only their names. With
  `calendar="preview"` the presets are still all there is to take, and a calendar beside the
  list shows the days of the window one looks at (under the pointer first, else with the
  keyboard focus), else of the chosen one; `previewMonths={2}` shows two months. Looking takes
  nothing, and the keyboard stays in the list.
  With `steps` two arrows join the field's edges (`‹ [ Letzte 7 Tage ] ›`), one `ButtonGroup`
  with it and one raised face: the field gives up its socket there, a seam divides it from
  each arrow, and with the focus in its text the accent's edge and the halo stand around the
  whole fitting. Each arrow moves the range by its own length (days by their number, seven
  days to the seven before; with `granularity="month"` months by theirs, a month to the month
  before; a preset by its length too, a rolling window to the window before, a plain range
  from then on), stops at `min` or `max` (give `max`, today as a rule) keeping the length, and
  at a limit stands flat and muted but stays in the Tab order with its name. On a touch screen
  each arrow's target reaches 12px outward, to 44px. Tab goes from the arrow before to the
  field and on to the arrow after; the field's own calendar key stays a quiet key of the
  field, and keeps its place while the sheet is open.
- **Calendar**: today wears the ring, what is chosen is one raised Indigo shape. A range is
  filled through and joined where it runs on into the next week; two weeks that share no column
  stay two pieces. The days stand 2px apart and today's ring is drawn inside the day, so a ring
  never touches the selection beside it. `readOnly` shows a day or a range that is chosen
  elsewhere: the shape as ever, the days as text that take no press and no focus, the month
  keys still turning the months, and a grid that says it is a preview. It opens on the month
  the range starts in (a calendar to choose from opens on today's month when the range runs
  through today) and goes there again when the range starts elsewhere; that is a new grid,
  drawn at once. `months={2}` puts two months side by side from `sm` up, one under the other
  below: each grid then shows its own month's days only, so no day of a range is drawn twice.
- **Slider** is a long switch: a raised thumb in a trough that fills up to it and ends in a round
  cap. It follows one finger at a time. `inertia={false}` takes the thumb's weight away, for a
  value that moves by itself (a player's position while it plays).
- **Progress** fills in Indigo and glides; **Meter** measures in the text colour.
- **PlayerControls** is the bar under something that plays over a span of time (a recording of
  a session, a video): play and pause, start over, the time, a `Slider` as the scrubber, the
  speeds and skipping idle time. It knows only where it stands in how long it lasts, and every
  change goes back to the player by a callback. Held, the thumb stays under the finger and the
  bar seeks when it is let go (`onSeeking` reports the way there). A press on the trough jumps
  there; the arrows seek five seconds and glide while it is paused. Narrow, the time and the
  scrubber take a row of their own above the keys (Claude, 2026-12-03; pending Justin).
- **AudioPlayer** plays a clip on that bar, with the browser's `<audio>` and none of its
  controls: play and pause, the time, the scrubber and the speeds from 0.75× to 2×. With the
  clip's `peaks` (about 200, worked out where it is stored; the page never decodes audio) the
  scrubber is its waveform, what has played in the accent; it is still the slider underneath,
  so it seeks, steps and is named as the plain one. Space on the scrubber plays and pauses.
  `onTime` tells a transcript where it is, and its `ref` takes `seek(ms)` and `play()` from the
  page (Justin, 2026-12-15). A media error after the clip had loaded is most
  often a signed address that expired (the browser keeps it for later ranges), so the player
  loads its source again on the same `<audio>`, once, and goes on where it stood: the same
  position and speed, playing only if it played, with no flash of the failed state, and on iOS
  the element keeps the leave a press gave it to play. `reloadSrc` gives the address it loads
  (a route asked under a fresh query, since Chromium may keep where an address led); without it
  the same `src`. Another error within 10 minutes of a reload, or one before the clip ever
  loaded, shows the clip as failed for good: spaced by time, never by the source playing well
  again, it cannot loop on a broken file (hub#1250, Claude, 2026-12-13).
- **Drawer** is a sheet from the bottom or a side that can be pushed back with a finger.
- **A website** is built from four panels. `Container` gives the page its width: 72rem of
  content, or 48rem for running text, with a gutter of 20px on a phone and 32px above it.
  `Section` gives a part of the page its air. What opens a page or a section has no part of its
  own, because every site opens differently: it is a `Heading` with a `Text` under it. The habit
  stays: nothing stands above the title, the one `display` title belongs to the page's opening,
  every section after it opens under the 2px rule (a `Separator`), and everything is set left.
  On a phone the two large sizes of a `Heading` step down one.
- **Seam** is where two sections of a website meet when they are plates rather than parts of one
  page (a landing page; a docs page keeps its rules). The sections alternate between the ground
  and the well. The plate above lies on the one below, with the edge and the short shadow of a
  raised part. Across the content column its edge dips down as a tongue or rises as a notch,
  chosen per seam. A section after a seam has no rule. Seams take no room: they are drawn into the
  sections' padding, and on a phone the shape shrinks to 70%.
- **SiteHeader** is a bar that floats over the page while it is read: a frosted face with a
  light edge and a short shadow (`depth-bar`), 8px off the window's top and sides and 48px tall
  (8px around a control), what stands in it on the content's edges. It holds the way home, a `NavigationMenu` and the next step. Below
  `lg` the menu opens
  over the whole window on the page's ground: the bar's top row with the close button where the
  menu button was (`brand`), the places in groups, and the next step at the foot (`actions`).
- **Safari's bars.** Safari 26 colours its status bar from what it finds about 4px below the
  window's top edge: inside a fixed or sticky element, it paints that element's colour, or samples
  its pixels once. Both its bars take the colour of whatever covers them. So nothing pinned
  reaches the top 8px, not even a decoration inside the bar (a graded blur up to the edge turned
  the status bar white), and the page shows behind the status bar; what covers the window (the menu, the scrim
  of a dialog or drawer) is as tall as the window with the bars collapsed (`h-lvh`), so neither
  bar keeps a light strip. Content that must stay reachable above the toolbar is padded by
  `100lvh − 100dvh`. No `viewport-fit=cover`, no `env()` insets for this. A card pinned to the
  window's foot is the same case from below: a fixed layer there, most of the window wide, brought
  the shrunk toolbar back in its colour (the consent card, white). Safari passes over what a fixed
  layer holds in absolute position, so the fixed part is an empty line of no height and the card
  stands on it (`consentAnchor`; confirmed on Justin's iPhone, 2026-11-18).
- **NavigationMenu** is a row of quiet entries: no face and no shadow, only the hover wash. An
  entry with pages behind it carries a chevron and opens a panel when it is pointed at or pressed.
  One sheet serves the whole row: it glides to the next entry and takes its size, and the content
  arrives from the side it was approached from. Each page in a panel is a title and one line that
  says what is there; with an `icon` its symbol stands before them in a small raised tile (36px,
  an 18px symbol, as in Clerk's menus), and without the line the tiles make a compact grid of
  places. The `CopyPage` menu's rows wear the same tile. The sheet's size is the one place where width and height are animated: it
  has to take the measure of what it holds.
- **SiteFooter** is the floor of the page: a quiet strip one step off the ground, under a
  hairline. What the site is about stands beside columns of links, each under its name, and who
  made it stands in the last row. Links in a column show their underline under the pointer: there
  the place says that it is a link.
- **CodeBlock** is highlighted on the server (Shiki, with the JavaScript regex engine), so no
  highlighter reaches the browser; its colours are the `--lf-code-*` tokens in `code.css`. A
  file has its name and a symbol in the header; a shell one-liner is one row with a muted `$`.
  Marked lines get a tint and the accent along the edge, added and removed lines a wash and a
  `+` or `−` sign, so colour never carries it alone. Long code folds, long lines scroll with a
  fade on the side that has more. A copy takes the code as it stands after a diff.
- **CopyPage** hands a docs page on as Markdown, for an AI. It is one raised fitting with two
  keys, the copy and a chevron, at the end of the row above the page's title. It lifts under the
  pointer as one part; a press moves only the pressed key, which takes the inner shade and goes
  down while the other keeps its gloss and its place. A copy is confirmed
  in the key as in a code block (the symbol shrinks away, the tick draws itself, `copy.css`). The
  chevron turns over while its menu is open; the menu's rows carry a tile with their symbol and
  a line on what they do: the copy again, and the Markdown to look at in a new tab. The Markdown
  is fetched when a pointer or the keyboard reaches the fitting, so the copy is immediate.
- **Code keys.** Beside its copy a block can carry two more keys, on request: `download` saves
  the code as a file under the block's title and confirms like the copy, with the drawn tick;
  `wrapToggle` lets the reader break long lines and put them back, and keeps its wash while
  they break. The copy stays last, where every block has it. Without a header the keys stand
  together in the corner. A line that breaks goes on under its own indent (at most 16 columns)
  and 2ch further, and never breaks right after its indent.
- **ButtonGroup** holds actions that belong together as one fitting with several keys: an
  action and the menu of its other forms, a few steps on the same thing, a pair of arrows. The
  keys have no face of their own: the fitting's gloss shows through, a wash marks the key
  under the pointer, and a press moves only that key: it takes the inner shade and goes down to
  the press scale while the fitting stays still. What divides two keys is a seam, the fitting's
  own edge drawn once more. The
  first and last key take the fitting's corners; with the keyboard on it a key rounds all four,
  so its ring closes around that key alone. It comes in the neutral face, the committed key and
  the ask. A `Button` or a `SelectTrigger` inside becomes a key and takes the group's size.
- **Grow** is a block whose height follows what it holds: when a step joins, an answer arrives
  or a panel is swapped, it eases to the new height and what stands below moves with it. It
  goes around the part that changes, one per part and never one inside another; at rest it is
  a plain block that clips nothing.
- **HoverCard** shows what stands behind a link before it is followed: a sheet that grows out
  of the link and hangs from its start. It opens under a pointer that rests on the link, or
  with the keyboard on it, never on a touch screen, and assistive tech does not go through it:
  whatever it shows also stands where the link leads.
- **ScrollFade** is a box that scrolls inside itself and fades at the edge where more waits:
  an axis, the edges that may fade, the depth of the fade (40px). It is a mask, so it works on
  every ground; a face and a border belong on a box around it. What takes the keyboard focus
  inside is scrolled clear of the fade. With `focusable` the box is a stop for the keyboard
  exactly while it has something to scroll, for a box with nothing focusable inside whose name
  is already on a part around it. It scrolls along its axis only and clips the other, so what
  spills a few pixels to the side (a halo, a row the bar has made narrower) brings no second
  bar; a focus outline at its sides needs padding inside, since a scrolling box clips at its
  padding whatever `overflow-clip-margin` says. Its bar is quiet: thin, the thumb drawn only
  while the pointer is over the box, the keyboard is in it, or it scrolls (`data-scrolling`,
  which `useScrollEdges` keeps until 600ms after the last scroll).
- **Shimmer** is a line of text that names work in progress. The text is muted and the light
  that passes through it is the ground's text colour, so it is a sign of life and not a glare;
  between two passes the line rests. Under reduced motion it breathes like the spinner.
- **Trace** is what an assistant is doing, step by step. It is read, so it is flat: lines with
  the system's mark in front and a hairline joining the marks. The ring waits, the spinner's
  arc works (it is the ring before it has closed), the disc is done; a step that failed
  carries the danger symbol and says so in words. With `marks="symbols"` a finished step
  carries the symbol of its kind in place of the disc (a search, a file, a mail), and it comes
  in softly where the arc was. The line being worked on shimmers, a second, quieter fact
  follows the title (how long, how many), and a step with more to say opens under its line.
  **TraceSummary** is one line for the whole of it ("Arbeitet", then "In 14 Sekunden
  erledigt"): open while the work goes on, closed once it is done, and from the moment the
  reader opens or closes it, as they left it.
- **ThemeSwitch** is the choice between the system's appearance, light and dark, in two forms:
  a `Select` that shows the chosen one by symbol and name (the default, for a bar or a footer),
  and three symbols in the trough of a round `SegmentedControl` with its travelling thumb
  (`variant="segmented"`; `withLabels` writes the names out for a settings page). It is the
  control only: `useTheme` keeps the choice (storage and a cookie) and turns the page, and
  `ThemeScript` in the `<head>` sets the mode before the first paint.
- **TabsList** wider than its place scrolls sideways inside itself (Long tab rows); the arrow
  keys bring the tab they reach into view. With `overflow="wrap"` it breaks onto further rows
  instead, every tab in sight, and the highlight travels down as well as across. A row that
  fits is drawn the same either way.
- **CodeTabs** is one block with several versions of the same code (bun, npm, pnpm). The tabs
  sit in its header with their marks, the highlight glides, and blocks with the same `group`
  keep the reader's choice in step and remember it.
- **CodeBlockLive** is the same block for code that is put together in the browser: a
  configuration built from the reader's choices. `CodeBlock` highlights where it renders, which
  in a client component would send the highlighter and its grammars along. Here the app hands
  over its lines as runs with one of the block's ten roles, and no highlighter is imported.
  When the reader's choice changes the code, a new line opens like a fold, a gone one closes,
  and a changed value fades in or, with `changeMotion="glow"`, lights up for a moment.
  The header of either block takes a `mark` in place of its symbol: the logo of the product the
  code is for.
- **DiffView** shows what changed between two versions of some files as a unified diff, to be
  read, not edited or copied from (moved from the hub's slides review, jaylann/hub#801). It only
  draws: the caller works out the hunks and hands over each file's path, kind of change, counts
  and lines, so it stays server-safe and no diff algorithm ships with the kit. Each file is a
  section under a header on the code's head colour: the path in mono, a badge that names the
  kind in words (Neu, Entfernt, Geändert) and the counts, `+` in success and `−` in danger. The
  lines stand on the code's face in a smaller mono than a `CodeBlock` (12px on 20px), each with
  its number in the older and the newer version (the columns grow past three digits with the
  file's highest number) and a sign; an added line takes the
  `--lf-code-added` wash and a success edge, a removed one `--lf-code-removed` and a danger edge,
  and the number of the version it changes takes the same tone. So colour never says it alone:
  the sign is there, and assistive tech hears it in words. The unchanged stretch before a hunk is
  folded to one quiet line that counts it („19 unveränderte Zeilen“); what follows the last hunk
  is not known from the hunks and is not counted. Long lines break inside their column rather
  than scroll, so a phone reads them; there is no wrap key, since a diff is read where it
  stands. A file without lines says why in words: only its final line break changed, or it is
  empty. No frame of its own: it goes in a `Card`, under a bar that counts the whole change.
- **Cta** closes a page, once. Its cut follows its buttons, its inner corner as round as theirs,
  and the block is as deep below its text as above it wherever the text keeps clear of the cut.
  Below 42rem there is no cut: the buttons stand inside the block at its foot, one over the other
  at its full width. Where its two actions lead to different kinds
  of place, each carries an `icon` before its words, and one that leaves the site points its
  arrow out (`arrow="out"`). **CtaMessage** sends to an `action` from where it stands, keeps the
  typed text if sending fails, and says so in place with a tick.
- **Documentation** is read down a long page and searched with the browser, so everything in it
  is a panel: flat, open, structured by line. `DocsLayout` sets three columns inside the site's
  width, so they line up with the bar and the footer: the pages of the set (`SideNav`, from
  `lg`), the text (about 90 characters a line), the page's sections (`TableOfContents`, from
  `xl`). Both side columns stay in view below the bar; on a phone the pages go into the bar's
  menu and the sections fold above the text. `Breadcrumbs` stand above the title in place of a
  label, which the system does not set.
- **A docs set is written down once.** A product describes its pages as data (`DocsNav`: groups,
  pages, subpages), and `findDocsPage` works out where a page stands: its group, the trail above
  it, the pages before and after. The `SideNav`, the menu on a phone, the `Breadcrumbs` and the
  `Pager` are four views of that one description (`Patterns/Docs` shows the wiring). The parts
  that only draw links (`SideNav`, `Breadcrumbs`, `Pager`) are plain markup and send no script:
  they take a router's link through `render` without Base UI's hook (`internal/render-as.ts`).
  What does run in the browser on a docs page is what has to: the bar's menu, the section mark of
  the `TableOfContents` (one read per frame while the page scrolls), the fades, and the copies.
- **Prose** carries what a Markdown renderer hands over. It sets the rhythm between blocks (a
  heading has much air above and little below; code, tables, callouts and figures keep more
  room) and the look of plain paragraphs, lists, quotes, rules and links. A library component
  inside keeps its own look: the prose only styles an element no component stands around.
- **AnchorHeading** offers its section's address as a link symbol after its last word, shown
  while the heading is pointed at or the link has the keyboard. **Callout** is the static sibling
  of `Alert`: a note in the page's reading order, flat, with a 2px edge in its tone and its kind
  in words and an icon. **Quote** is someone else's words on Tint, as wide as the text, its first
  corner tight as a message's; with `copy` its key copies the words, for sentences to type to an
  assistant.
- **SideNav** marks the page being read with the tint, as the `NavigationMenu` marks an entry; a
  long page shows its sections under it, and a page with subpages shows them while the reader is
  on it or on one of them (`open`): the subpage being read takes the hairline in the text colour,
  as in the `TableOfContents`, and its parent keeps no tint. **TableOfContents** runs a hairline along its entries,
  and a 2px piece of it in the text colour stands by the section being read and glides to the
  next as the page scrolls. A press holds it on the pressed entry until the page has settled, so
  it does not sweep over every section on the way. **Pager** ends a page that is one of a
  sequence: the page before and after, each a block that washes under the pointer, its arrow
  leading.
- **SideNavTree** is the rail of places a person makes and sorts (folders, collections), where
  a `SideNav` is the fixed pages of a set. A row is a link with an indent per level, a symbol,
  its name and, muted at its end, what it holds. A row with places inside has a chevron that
  folds them (a `Collapsible`), and once one row can fold every row keeps the chevron's room, so
  the symbols of a level stand in one line. The row's own key (`⋯`) takes the count's place
  under the pointer, with the keyboard in the row and while its menu is open; on a touch screen
  it always shows and the counts keep one column. The open place stands on the tint, without
  gliding. While it is renamed the row is a field (`EditableName`); a row that takes a drop
  wears the tint and the field's halo while something hangs over it. The rows touch: the room
  between two rows, and the strips above and below a row's places, are the row's above them,
  whose link reaches over its whole item, so a drag that crosses the tree never hangs over a
  strip that takes nothing. A folder above the open place keeps its places shown
  (`openLocked`); its chevron rests, pointing down in the disabled colour.
- **ReferenceEntry** is one entry of a reference (a function, a command, a tool): its name in
  code as an anchored heading, its title in words, its kind as badges, then the description and
  a **ParameterList**: name, type and whether it is required on the left, what it means on the
  right, under the 2px rule; a long union type breaks after its bars. **Figure** holds a picture
  that belongs to the text, on a `FigureFrame` sheet when it is drawn on its own ground, with a
  caption that says what it shows.
- **Sidebar** is the navigation of an app, beside its pages in an **AppShell**: the places one
  works in, in groups, each a row with a 16px symbol, its name, and a count or a shortcut at
  its end. It is read and leads somewhere, so it is flat. Collapsing takes away what stands to
  the right of the symbols, which do not move by a pixel; on the rail an entry names itself in
  a tooltip, the first after the wait and its neighbours at once. The shell keeps whether it is
  open, a `SidebarTrigger` or ⌘B changes it, and a product that keeps the state in a cookie has
  the server draw the right width, so nothing moves on load. A group with a name may fold under
  it (`collapsible`): the chevron at the end of the name comes out under the pointer and with
  the keyboard's focus, and always stands on touch. The app keeps which groups are folded, in a
  cookie the server reads like the sidebar's width, so a page arrives folded. A folded group
  over the page being read keeps its name in the text colour; on the rail every group shows its
  symbols and a folded one folds again when the sidebar comes back. Subpages fold under their page,
  a `SidebarMenu` opens more places beside the sidebar (under its entry in the drawer, and
  where a window is too narrow to hold the menu on either side), and the workspace and the
  person above and below are rows that open a `Menu` (`SidebarButton`). A workspace whose row
  is a brand (Lanfermann's, a project's) gives it `wordmark` and `mark`: the word stands where
  the symbol and the name stood and gives its place to the mark on the rail, the crossfade of
  `SidebarBrand`, while the row keeps its look, its chevrons and its tooltip. On a narrow window
  the same content is a drawer from the left that can be swiped back. An app with a list of
  its own under one place (its settings) shows it as a second level (`SidebarContent`'s
  `level`) with a `SidebarBack` on top: the new list takes the old one's place, pushed in on
  `settle`, 24px from the end going deeper and from the start coming back, fading in (only the
  fade under reduced motion). A page that loads on a level shows it still. The tint is placed
  anew on the entering list, which starts at its top, and the focus goes from the entry that
  left to the new level's current entry (#230).
- **AppFramePreview** is a picture of an app on a ground: a sidebar, open or on its rail, with
  the brand in its header, on the page's ground behind a hairline or, with
  `sidebarSurface="quiet"`, on a quieter surface of its own (where the current row stands on
  the page's ground: the tint is that surface's colour on Tint and Indigo), and beside it a page's title and a card, all of it bars and blocks in
  the ground's own colours, 16:10 at the width it is given. It shows a choice instead of
  describing it: the thumbnails of an appearance setting (`ground` and `mode`, fixed on the
  preview itself, so light and dark stand side by side), a project's brand in the sidebar it
  will stand in (`brand` and `mark`, drawn at the real header's size and shrunk with the rest).
  It holds nothing that can be pressed, so it is not a `Sidebar` made small; with `label` it is
  an image of that name, without one it is hidden from assistive tech. Plain markup of `span`s,
  server-safe, so it may stand in a `RadioCard`.
- **PageHeader** opens a page of an app, under the `AppShellBar` that holds the way there: the
  title as the page's `<h1>` (24px; 36px on a page without the shell), one muted line 4px
  under it, and the page's actions at the right, standing on the line of the last words. A
  state may follow the title as a `Badge`; the line can carry an `AvatarGroup` before its
  words. Narrower than 36rem by its own width, beside an open sidebar as on a phone, the
  actions go under the words. Nothing stands above the title, and what filters the page stands
  under it. It is plain markup and sends no script. A website keeps opening with a `Heading`
  and a `Text`.
- **Command** is the palette that reaches every page and action from the keyboard (⌘K): a sheet
  in the upper third of the window with a bare field, the entries in sections with a symbol and
  a shortcut or a quiet detail, and a foot that names the keys. It matches by what a word is
  built from ("gart" finds „Gärtnerei“) and by keywords. An entry that ends in an ellipsis
  opens a second list in the same sheet: its name stands before the text as what was chosen,
  and Backspace in the empty field goes back. Nothing found is one sentence, without a button.
  The highlight starts on the first entry that can be chosen, also after typing, so Enter
  always takes something; the arrows still stop on a disabled entry, so it can be read. An
  entry may carry a `prefix`, a muted lead such as a folder's path: it is typed against like
  the label, and it is the first to give way in a narrow row, cut at its end with an ellipsis.
- **Shortcut** draws a shortcut in the keys of the reader's keyboard (⌘K on Apple devices,
  Strg K elsewhere, Ctrl K on an English page) and reads the same on the server and in the
  browser until it has looked, so nothing jumps on load. `useShortcut` listens for one and
  `useShortcuts` for a whole keymap. Both keep out of the way where the focus is elsewhere: a
  plain key while someone types in a field, every key while a dialog, a menu or the list of a
  select holds the focus (a part that stands in a dialog itself names itself as `owner`). A
  menu row shows the keys that do the same at its end (`shortcut`), and a **ShortcutList**
  lists a page's keys by group, for the sheet a `?` opens in a dialog of the page's own: a row
  per action with its keys, hairlines between the rows, the group's name as a small label.
  A listener of the page's own asks the same two questions with `isTypingTarget` and
  `isOverlayTarget`.
- **Controls that step aside** while nobody uses them, over a picture, a video or a slide that
  is presented, follow `useActivity(ms)`: there at first and after every pointer move, press,
  touch or key, gone `ms` later. The player's bar is one (2.5 seconds). A page that decides
  itself what counts (a clicker's steps should not bring the bar back over the slide) turns the
  listening off (`listen: false`) and calls `wake`.
- **Chip** is something that was chosen and can be taken away again: an applied filter, a value
  in a field, a recipient. It is a plug, raised with an edge and without a shadow of its own;
  a state that is only read is a `Badge`. Its key is named after it ("Bezahlt entfernen") and
  has a finger's target. In a **ChipGroup** a chip that leaves fades where it stood while the
  chips after it glide into its place, one that joins takes its place at once and seats in
  while the others glide aside, and the keyboard focus goes to the chip beside the one that
  left.
- **Empty** stands where a list or a page has nothing in it yet: a symbol, the fact said to the
  reader, what will appear here, and the first step. A search that found nothing is one
  sentence that names what was looked for, without a button. **EmptyCard** is the inline one on
  a card of its own, in place of a block of an app's page that has nothing to show (a report
  with nothing in its range): the block's own symbol, the title at the outline level of its
  place (`EmptyTitle level`), its lines kept clear of the card's edges, its measure wider when
  it has a first step, so the keys stand in one row. A page whose empty state should stand open
  rather than boxed takes `EmptyMedia variant="faint"`: no card, the symbol large and faint as a
  watermark card's, and the first step under the text.
- **Skeleton** is the shape of content on its way: a line as tall as its text, a block with the
  corners of what it stands for, so nothing shifts when the content arrives. The shapes of a
  region share one light (`SkeletonGroup`). **Loaded** shows them only when the wait is longer
  than 200ms, keeps them for at least 350ms once shown, and fades the content in over them; an
  answer that is fast never flashes a skeleton.
- **Pagination** is the pages of a long list, as links. The row has the same number of places
  on every page, so the arrows stay under the pointer, and the tint glides from number to
  number. An arrow that leads nowhere keeps its place and the keyboard focus and says so. The
  line beside it ("21 bis 40 von 248 Angeboten") is the caller's.
  Where the pages have steps inside them (a slide that builds up), the arrows step and the
  numbers still jump (`onStep`, `canStep`): an arrow stays active on the first or last page while
  steps are left there. `numbers="wide"` keeps only the arrows below 40rem, for a place that says
  the position in a line of its own (Claude, 2026-11-28; Justin to confirm).
- **CursorPager** is the way through a list that a provider pages by a token rather than by
  number (Notion, a queue of reports): „Erste Seite“ while a later page shows and „Nächste Seite“
  while there is one, as two small keys with arrows (as a compact `Pagination`'s) at the end of the
  line under the list, the way back first. They are links with a key's look. One that leads
  nowhere is left out, and with neither it draws nothing. It cannot say where a page stands,
  which a `Pagination` does. The words are the table's, or the list's own („Ältere Berichte“)
  (Justin, 2026-12-15).
- **ActionBar** is what can be done with the rows that are ticked in a list. It rises at the
  foot with the first row and leaves with the last, counts them with digits that roll, and
  never takes the focus as it appears. It is one stop for Tab, the arrows move inside it, and
  Escape or its cross takes the selection back and returns the focus to where it came from.
  Beside a sidebar it stands in the page's own column (`position="sticky"`). It is cut like a
  key that floats (`depth-dock`): a key's glossy face, edge, top light and lip, over a long, wide
  shadow, so it reads as a machined part above the list rather than a sheet.
  A toast that shows meanwhile stands above the bar (see Toasts). An action given as its symbol
  and words (`icon`, `label`) lays itself out: the words beside a 14px symbol, and below 40rem the
  16px symbol alone, named by the words and showing them in a tooltip.
- **SearchDock** is a list's search that floats at the foot of the window, cut like the
  `ActionBar` (`depth-dock`) and light by default. F or `/` raises it from anywhere on the page
  (not while something else is typed into, nor in a dialog or menu, nor with a command key);
  on a touch screen a round key at the foot does, and the dock stands above the keyboard. Filters
  ride along as plug chips before the words: typed as their name and a colon (`status:off`),
  taken from the suggestions, or switched with the quick filters under the field. The
  suggestions stand on a sheet of their own above the dock, in groups: what the page found
  nearest the field, then the searches made before, then the filters that match; the arrows
  move through them, Enter takes one, Tab completes a filter. Enter on the words is the search:
  the dock closes and becomes the pill that says what is searched for („„mimi“ · Status Offen ·
  1 gefunden“), as one shape that changes, the dock's content cut to it while it fades; a press
  on the pill grows it back. A list is never filtered without saying so: a page that says the
  search elsewhere (a `DatabaseView` whose toolbar's chip says it) turns the pill off with
  `pill={false}`, and the dock then rests as its round key or not at all. Escape clears the
  words and, pressed again, closes. While the list is on its way the search symbol gives way to
  the system's arc, and the count waits until the list has caught up. However narrow the window,
  the dock keeps 8px off its sides: a suggestion too long for its row ends in an ellipsis rather
  than widening the dock.
- **DockStack** holds parts docked at the foot at the same time, from the top down: a
  `SearchDock` over an `ActionBar`. They stand 12px apart; when the bar rises the search moves
  up out of its way, and when it leaves the search comes back down into its place (`glide`).
  The toasts stand above the whole stack. It draws nothing itself, so it stands in none of the
  four matters: it only places what floats.
- **SaveBar** is the bar at the foot of a form or a pane while what is typed differs from what is
  stored: „Ungespeicherte Änderungen“, Discard and Save. It is `sticky` at the foot of the box that
  scrolls and there only while `dirty`: its place opens on `settle` while it rises and fades in as
  the `ActionBar` does (`dock-motion`), and it fades out before its place folds. The place
  clips only while it is shut or moving, so at rest the dock's shadow is whole. Hidden it is inert
  and takes no room (a gap of the box around it stays). Save is the form's submit key (or the one
  named by `form`, or calls `onSave`), so Enter in a field and a Server Action keep their path;
  while the bar is hidden, Enter in a field submits nothing. `pending` spins Save and refuses
  Discard, and both keep the focus. The message is said once, politely, from a status outside the
  bar, and when the bar leaves with the focus on one of its keys the focus goes back to what had it
  before, or to the form's first field. In a box that fades at its edges (a `StickyDetailPane`) the
  foot does not fade while the bar shows. It is cut as the `ActionBar`'s dock and speaks on Ink as
  it does, as wide as the form and 12px above the foot (above the home indicator at the window's
  foot); `ground="paper"` is the same dock on a light sheet, and `variant="band"` a flat strip
  under a hairline (Justin, 2026-12-15, see Decisions).
- **Stat** is a figure: what it is (small, muted), the figure (24px, tabular digits, never
  broken over two lines) and how it changed. Several stand in a **StatGroup**: one row with
  hairlines only between the figures (the grid clips the ones before the first of each line),
  two by two on a phone. On an app's page the row stands in one `Card`, the figures sharing it;
  on the ground the 2px rule opens it. `cards` puts each figure on a card of its own. The change (`StatChange`) is an arrow, the amount in the colour of its
  tone and what it is compared with; whether up is good is the caller's `tone`, and assistive
  tech hears „Gestiegen“ or „Gesunken“ first. A `Meter` after the figure is usage against a
  limit.
  In a control, where a paragraph may not stand, the change is rendered as a span
  (`render`). A figure on its way is `StatValue loading`: a `Skeleton` line in the figure's own
  line, so the row keeps its height when the numbers come, and „Wird geladen“ for assistive
  tech (inside a `SkeletonGroup`, only the group speaks). `variant="compact"` is the row of a
  narrow pane: smaller figures, each on the well, two to a row, a long label or value wrapping
  in its tile; a label may carry a `mark` before its words (the service a figure comes from).
  **StatTabsList** is figures as the tabs of what stands under them, the measures
  of one chart: equal columns, two abreast on a phone, each a label with the mark, the figure
  and its change, and one highlight that glides across and down. As in a `TabsList` the arrow
  keys move and Enter chooses. It goes by the window; with `layout="container"` it goes by the
  card's content marked `@container` instead (one row from 32rem), for a card that a pane
  beside it narrows while the window stays wide. Either way, a row without room for each figure
  and its change on one line stands two abreast: the list measures the row as it would stand
  (`stat-tabs-fit.ts`), since it cannot be a size container and still take its figures' width
  beside something else. A label may be cut short there, a figure is not. Two abreast is the
  narrowest step: where half the row is too little for a figure (a card narrower than on a
  phone, a figure as long as „1.234.567 €“; with only two figures the row is two abreast
  already), the figure still runs past its tab, so it is written short („1,2 Mio. €“). When
  the list goes two abreast for want of room or back, the highlight goes with the chosen figure
  at once, as only a choice glides; across the layout's own steps (a window crossing 40rem, a
  card crossing `@lg`) it glides as before. Until the page's script runs, a list the server
  wrote stands as its classes say.
- **AvatarGroup** is several people as one stack, the first in front. The gap between two is
  cut out of the one underneath (an SVG mask made for the avatar's own box), never a ring in
  the ground's colour, so the stack is right on any ground, a washed row or a picture; the cut
  is the circle in front grown by the gap, so what is seen of the one underneath is a clean
  crescent. The initials of an avatar that lies under another stand in the middle of what is
  seen of it. More people than fit are a „+3“ disc, quieter. One tooltip names each avatar and
  moves along the stack without waiting again; the group has one name for assistive tech with
  everyone in it. A presence dot (on an `Avatar` alone as well) stands on the edge at the bottom
  end and is cut out the same way: a disc for there, the ring alone for not there, and always
  said in words. It stands half outside its avatar, so the one underneath has its gap cut out
  as well.
- **DescriptionList** is the facts of one record: a real `<dl>`, the label muted in a column of
  its own, hairlines between rows, the 2px rule above (left out inside a `Card`). It goes to two
  columns by its own width, not the window's, so it stacks in a narrow card as on a phone.
  `ParameterList` stays the parameters of an API. Facts that come as data go in `items`
  (`DescriptionItem`: term, details, an `action`, `wide` in a grid, a `key`); one without a
  value (`null`, `undefined`, `false`, an empty text, a list of nothing) is left out with its
  label, so a pane never shows a label over nothing. Children follow the items.
- **Banner** is a notice for the whole page (a trial that ends, a payment that failed,
  maintenance tonight); `Alert` stays the message inside a page's content. A strip in the
  status wash across the full width of the page or its main column, its title what is the case
  and its text what to do, with one action and a close key. The symbol, the first line, the
  action and the close key share one axis, the middle of the first line; narrower than 32rem the
  action goes under the sentence. However it closes, the focus that was in it goes to the page's
  `<main>`.
- **FirstLine** gives a page the banner's axis: it stands a status symbol or a row's keys on the
  first line of a text that may wrap, centred there and one line of that text high (`h-lh`), so
  a headline or a name over two lines keeps its mark beside the first. Inside a heading it takes
  the heading's line; beside a text, `size` names that text's size.
- **Timeline** is what happened lately on `Trace`'s rail and marks, newest first, grouped by
  day: a sentence and its `<time>`, led by what the entry is: the avatar of the person who
  acted, the symbol of a system event, the danger mark for a failure, or the plain mark. The
  lead is an avatar's width for every entry, so the rail runs straight through a list that
  mixes them. Its list is markup with one small client part that
  tells load from later (`LiveList`): a gate in CSS alone did not move in Chrome, which takes a
  transition's length from a property's value before animations.
- **A multi-select** is a `Combobox multiple` whose field is a `ComboboxChips`: every chosen
  option is a chip in the socket, flat like a `Badge` (a raised plug with
  `chipVariant="plug"`), with the input after the last one. Empty, the input asks only for the
  caret's room, so it takes a line of its own once what is typed no longer fits. Backspace in
  the empty input takes the last chip and Arrow left walks into them. A chip that joins seats into
  its place, one that leaves fades where it stood while the chips after it and the input glide
  into its place, and when the chips need
  another line the socket itself eases to its new height (`Grow`), so what stands below is
  pushed. The list stays open after a choice and the typed text goes, so several values are
  taken in a row. With `onCreate` a last row offers to make what was typed („Dringend“
  anlegen).
- **OtpField** is a one-time code: a slot per character, in threes, the way a code is read
  out, with a short line between the groups. The slots of a group share one socket divided by
  hairlines (`variant="separate"` gives each its own). The slot being typed wears the field's
  halo: one rounded piece that glides from slot to slot on `snap`, across the line between the
  groups, so it is there before the next digit is (separate sockets each open their own). A
  digit is drawn over its input, so it can seat into the slot, and is readable from
  its first frame. A pasted code, or one the phone offers from a message, fills every slot, the
  digits seating one after the other. A wrong code is said in words under the field; every
  socket takes the danger edge and only the slot being typed opens the halo. Nothing shakes. The
  slots keep their own size; with `fill` they share the width of their place, which is how
  the field stands in a dialog.
- **FileUpload** takes files and does not upload them: it sorts them by kind and size,
  reports them, and shows the progress it is given. Its zone is a socket, cut like a field;
  while a file hangs over it, it takes the halo, the sign that it will take what is let go.
  There is no dashed border. A real file input stands behind its button. Each file is a row:
  the system's mark in front as a `Trace` draws it (the ring waits, the arc works, the disc is
  done), the name, the size in tabular digits, and while it is on its way a thin bar under the
  name. A row without a bar is as tall as an arrived one, whatever its state. A failure says
  why in words, with the danger symbol and „Noch einmal versuchen“. Every change of a row's
  height is a fold of its own, so changes that come together add up instead of the list
  chasing its height: the bar opens when the upload begins and, once the file has arrived, is
  seen full for a moment and then folds; tried again, the reason fades and folds while the bar
  opens. What folds fades first and what opens is open before its words come in, so nothing
  is cut through while it can be read. A row that joins opens its place and fades in; one that
  is removed fades and its place folds shut, and it leaves as it last looked. The list stays in
  the upload while it is empty: it takes no room then and opens with its first file.
- **RadioCard** and **CheckboxCard** are a choice whose options need a sentence each: a plan,
  an answer in a set-up. The card is the control's label, so the whole of it is the target: a
  bevelled card (`depth-bevel`) that keeps its size and place. Its mark is the plain
  control's: the radio's socket that takes the disc, the checkbox's that takes the plug and
  tick. Under the pointer a soft light follows the pointer across its face; edge and shadow
  stay. Under a press it goes down on the page and its mark dips, as a plain `Radio` or
  `Checkbox` does. On release it comes back up
  while the accent edge of the choice eases in and the mark seats, so the three read as one
  move; the edge of the card that was given up fades faster. A sheet this
  wide is never scaled: at the press scale it moved by ten pixels. The title names the control
  and the sentence describes it.
  With `variant="watermark"` neither draws its control, for a grid of kinds to pick from,
  where a radio on every card reads as a form. The card's symbol stands small before the
  title and lies 80px large in the bottom corner at the card's end, a fifth of it past the
  edge, in the colour of quiet text at a tenth of its strength. The chosen card takes the
  accent as its edge, a wash of it (8%) and a heavier title, and its watermark the accent at
  22%. Under the pointer the watermark gains a little strength and moves 2px, not under
  reduced motion. The sentence ends before the watermark's corner: quiet text over a stroke
  of it is below 4.5:1 on Paper and Indigo. The control keeps its role, its name and its keys.
- **Steps** is where one stands in a set-up of a few steps. Its marks are a checkbox's, with
  each step's number: an empty socket is ahead, the socket with the accent as its rim (one 2px
  outline, no larger than the socket) is where one stands, and a finished step is the accent
  plug with its tick. Each name stands centred under its mark. A line 2px high with round ends
  joins the marks, 8px clear of each; behind a finished step it is filled in the text colour,
  a bar pushed out of its trough by `translate`. Going on is one movement along the line: the
  plug seats and its tick draws, then the line draws on, and the next mark takes its rim as
  the line arrives; going back runs it the other way. Where the steps first show they draw
  themselves in: nothing at first, then step after step seats in with its name, its tick and
  the line on to the next. `marks="dots"` keeps the system's flat marks (ring, the heavier
  ring, disc) for a quieter place. In a row that is too narrow for every name only the current
  step is written out, centred under its own mark. A finished step may be a link back. It is
  plain markup and sends no script.
- **SecretField** is a value machines read and people must not read over a shoulder: an API
  key, a webhook's secret. It stands in a field in mono behind discs until the key with the
  eye is pressed; hidden, the value is not in the page, and a prefix may stay readable. The
  eye gives way to the struck eye as the copy symbol gives way to the tick, and the value
  settles out of a short blur, the one kind of place a blur is used (the fields of a secret).
  **StoredSecretField** is a secret the server keeps and never hands back (a webhook's signing
  secret, a mail server's password): a lock, the discs of a hidden value with its end kept
  („••••••••4f2a“, in mono; assistive tech hears „Gesetzt, endet auf 4f2a“), and „Ersetzen“.
  A press turns the same socket into an empty field with the focus, where
  a new one is typed behind discs the eye shows (drawn by the browser, so no password manager
  takes it for a password). It has no key of its own then: Escape, or leaving it empty, goes
  back. Nothing changes height. With `saveLabel` it saves itself: the Save key makes room
  beside the field once something is typed, spins while `saving`, draws the tick once `saved`,
  and leaves as the field turns back with its new ending. It is write-only: under its name a form gets the new secret while one is
  typed, and nothing at all otherwise, so the server keeps what it has. **CopyButton** is the copy
  confirmation as a key of its own: the symbol shrinks away, the tick draws itself, the
  tooltip says „Kopiert“, and when the browser refuses the clipboard, what was to be copied is
  selected instead.
- **ContextMenu** is the menu of the thing under the pointer, with the rows of a `Menu`. It
  opens where the pointer is and only fades in, fast: it opens often and under the hand, so it
  neither grows nor travels. The keyboard cannot open it and nobody can see that it is there,
  so everything in it also hangs from a key of the row ("Weitere Aktionen").
- **MenuEntries** draws a menu's rows from one list of entries, the same list for a thing's `⋯` key
  and its `ContextMenu`: a rule wherever the group changes, the keys at a row's end (`shortcut`),
  the danger tone, a row that removes something (`remove`: the trash symbol in the danger tone, as a
  `MenuItem` takes it too), rows only a touch screen shows (`touchOnly`, which takes the rules
  beside them along), a submenu (`kind: "submenu"`) that shows its current answer on its row and
  builds its rows with `render`, and a refused row (`refused`) that says why under its words, or
  with `reasons="tooltip"` in a tooltip beside it (never on a touch screen; the row keeps the reason
  for assistive tech). `onSelect` hears the row's `id`. A sheet that opens inside something that
  answers a click (a table row, a tile) takes `menuSheetProps`: React hands a portal's events on to
  the parts it stands in, so a click, a double click or a right click in the sheet would otherwise
  also reach the thing behind it. It came from the hub's menus of files, links, images and decks
  (kit#151, hub#803).
- **Menu** rows may carry keys at their ends: a `MenuRow` holds one `MenuItem` or `MenuLinkItem`
  and then a `MenuRowKey` per thing done to the row's subject without opening it (a message's
  „Als gelesen markieren“ and „Löschen“ behind the hub's bell, hub#1371). The row wears the
  highlight once, for its whole width, whichever of its items the pointer or the arrow keys are
  on; the item inside gives its own ground up. Each key is a menu item: ArrowDown walks words,
  keys, next row (Base UI's order; its menu has no grid), Enter presses, and `closeOnClick`
  is per key. A key shows a 16px symbol on a 24px face and is named by its `label`; it is quiet
  until its row is highlighted and always shows on a touch screen. The reached key's face is
  washed once more, and from the keyboard it wears the accent ring inside its own edge; a
  `remove` key brings the trash symbol and takes the danger colour and wash when reached. In
  forced colours the row is the system's highlight and the reached key is ringed in its text
  colour. For one or two keys that are used often; what is rare stays a row or a submenu.
- **Toggle** is a key that stays down: raised, it rests in the pressed recipe without the
  press scale; quiet, it keeps the wash and its symbol stays dark. A **ToggleGroup** is one
  fitting like a `ButtonGroup`, and every key that is on keeps the inner shade of a press. It
  is for keys that are on each by itself (bold, italic) or for a choice that may be none; one
  choice out of a few views stays a `SegmentedControl`. A **Toolbar** is a flat tray of such
  keys: one stop for Tab, the arrows between its controls. A key in it that shows only a
  symbol says its name in a tooltip, with its shortcut after it („Fett ⌘ B“); once one has
  shown, its neighbours open at once. In forced colours, which drop the pressed recipe, a key
  that is on fills with the system's selection colours (`Highlight`), as a `Switch` does
  (Claude, 2026-12-05; settled 2026-12-07 with #198's recommended option).

- **Message** is one message of a conversation with an assistant. The answer is read, so it is
  prose on the page: no bubble, no avatar, about 42rem wide. The person's own words are set off
  at the right, as wide as they are, in the bubble of a `Quote` with its tight corner towards
  the person. Under a finished answer stand its keys, always and not only under the pointer:
  copy, the verdict (thumbs up and down, at most one on, drawn in the text colour without the
  grey square of a key that is down; the symbol of the one turned on nods into its key on
  `seat`, and one taken back tilts back and settles), „Noch einmal“ (its arrow turns a little
  under the pointer and once round when pressed, `iconMotion="turn"`). While the answer is
  written they wait unseen in their
  room and come in together once it is complete, so nothing moves. A failed answer says what
  happened and offers the next step as a key; nothing shakes and no colour flashes.
- **Text that arrives** fades in a few words at a time while it is written: what is new since
  the last render is cut into pieces of up to three words, a few pieces 40ms apart, a burst
  pressed into a quarter of a second instead of queuing, so a fast model never leaves the text
  behind. Nothing travels, since the words are being read; a word still being written is held
  back until it is whole, so no word fades in two halves. It works on the elements a Markdown
  renderer hands over (a component that renders the Markdown itself cannot be looked into); code
  and pictures arrive whole. What a message holds when it mounts is there at once, and once the
  answer is complete the pieces go. Under reduced motion it appears at once. The finished
  answer is said once to assistive tech, as a whole, never word by word.
- **Conversation** is the scroller of the messages. It opens at its foot without motion and,
  while the reader is there, follows the answer as it grows, on the `settle` spring stepped by
  hand (a goal that moves on every frame). The reader who scrolls up, presses a key that reads
  further up, or opens a fold inside an answer is left where they are, and the key „Neueste“
  rises in above the foot; it leads back (from far up it jumps closer first and glides the
  rest), and so does sending a prompt. Only the top fades while it follows, or the foot's fade
  would come and go with every piece of an answer. While it follows, the browser's scroll
  anchoring is off, or a line further up changing its size would move the view as if the
  reader had. A scroll leaves the foot only when it goes up: one down (the reader's, or the
  browser's as it brings a focused key clear of the fade) keeps it following, and the glide goes
  on from there.
- **PromptInput** is the field a prompt is written in: one socket holding the files, the text
  and the keys, so its halo goes around all of it. The send key is the committed key; with
  nothing to send it lies flat and stands up with the first word. While an answer is written it
  is the stop key in the same place and size: the arrow shrinks away and the square seats, and
  the field stays open for the next prompt. Enter sends and Shift+Enter breaks the line; on a
  screen that is only touched Enter breaks the line and the key sends; a word being composed
  (Japanese, Chinese) is never sent, and Enter waits while an answer runs. The field grows with
  its text up to about ten lines and then scrolls with a fade at its top; its height follows on
  `settle` with the text held at its foot, so the line being typed is readable from its first
  frame and only the top edge moves. It is measured from a copy of the text, so it grows the
  same in every browser. Files come by the paper clip, a drop (the field wears the halo while
  one hangs over it) and a paste; Backspace in the empty field takes the last one away.
  `surface="dock"` cuts it as one raised surface that floats at the foot of a page, like an
  `ActionBar` (`depth-dock`); with the caret in it or a file over it, it takes the accent's
  edge and a field's halo over the same float (`depth-dock-focus`), and disabled it keeps its
  float, since the page still runs under it.
- **Attachment** is a file attached to a prompt or shown in a message. In a prompt it is a chip
  (a plug, or flat with `chipVariant="flat"`): the symbol of its kind (a sheet with what it
  holds, without the letters of a type, which ran together at 14px; a picture shows itself,
  small), the name, the size in tabular digits, the remove key. In a message it is a flat tile,
  read, and a picture is the picture itself with a hairline inside its edge. On its way it
  carries the system's arc where its symbol stands, and the symbol comes back where the arc
  was. A long name is cut in its middle as a file manager cuts it, exactly, with an ellipsis:
  „Angebot-Ko…bst.pdf“, the extension and the last three letters kept (`MiddleTruncate`). A
  failure is said in words, in a tile with the reason.
- **FileGrid** is the view of a folder in a file browser: tiles in as many columns as fit, in
  sections that each start on a row of their own (the folders, „Ordner“, then the files,
  „Dateien“) and share the grid's columns. It measures its columns and says how many. A
  **FileTile** is handled, so it stands on a bevelled card: a file's picture contained on the
  well inside it, never larger than its own size (a 32px favicon stays 32px), loaded when it
  comes near and faded in, or the symbol of its kind (`FileKindSymbol`, with the letters of its
  type from 16px on), under it the name cut in its middle and one line of facts („84 KB ·
  gestern“). A picture that may be see-through (PNG, WebP, SVG, GIF, AVIF, icon) lies on the
  quiet `checker`, behind the picture only and fading in with it, so a black logo shows in the
  dark and a white one in the light. A folder is a compact row in the files'
  columns, its symbol before its name. Chosen, a tile wears the accent edge and its mark, the
  checkbox's plug and tick at the top left over the picture (on a folder in its symbol's
  place), closes; the mark shows under the pointer and on every tile while any is chosen. On
  its way a file shows its own picture with a bar across its foot, seen full for a moment once
  it has arrived; a failure says why over the picture, with „Noch einmal versuchen“. With
  `onCancel` a file on its way offers a small x at the top right over its picture, across
  from the mark (an `Attachment` picture's remove key, with no word), which shows under the
  pointer, with the keyboard and on a touch screen; the two keys fade where they stand as the
  state changes, and one pressed while it has the focus (from the keyboard, or with a click in
  Chrome and Firefox) hands the focus to the other when it comes. Nothing changes a tile's
  size. A folder that would take what hangs over it wears the field's halo. A file's picture
  that reaches the well's width or height is its own frame: the well's colour, corners and
  hairline lie on the picture as it is drawn, in the middle of the picture area both ways, and
  the rest of the area is the tile's surface, so every tile keeps its size and no band of the
  well shows beside the picture. One smaller than the well both ways (a 32px favicon, measured
  once it has loaded) stands at its own size in the middle of the full well, which keeps its
  colour, corners and hairline, as a symbol does; a file without a picture keeps the whole well
  too. A failure lies over the whole picture area with the well's corners and hairline of its
  own, and the picture under it keeps its frame, so a failure only fades in and out. The mark,
  the x and the bar stand 8px in from the corners of that frame, on the picture, and on the
  well's corners where the well is the frame; the picture writes where its frame stands on the
  well as two custom properties (`--frame-x`, `--frame-y`, measured once it has loaded and
  whenever the well changes size), so nothing is rendered for it. On a frame too narrow for
  mark and x they keep a finger's target (44px) between their middles. The well is four to
  three;
  `previewRatio` (width over height, on a tile, or once on the grid, whose tiles and loading
  shapes take it) gives a grid whose pictures share one shape another: `16 / 9` for a gallery
  of deck covers, where a `MediaFrame` cover fills the well edge to edge. A failure's reason is
  never cut: in a short well its symbol starts the reason's line; where they still do not fit,
  the symbol and the key stay and the reason is read out, and shown in the kit's `Tooltip`,
  whose trigger is the whole tile: it opens under the pointer anywhere on the tile, with the
  keyboard on the tile or on its retry key (no stop of its own for Tab). The reason stands there
  as the full sentence it is, against the Tooltip's rule of a few words with no full stop: Justin's
  pick (2026-12-15), the only tooltip in the kit that says a sentence. A touch screen shows no
  tooltip, so there the reason is only read out.
  For assistive tech the grid is a grid whose rows are the tiles. A tile's menu is a
  `ContextMenu` whose trigger renders the tile; while it is open the tile shows its mark, as
  under the pointer, and a row of a table stays washed.
- **Choosing several** (`useSelection`) works as a file manager does, for the tiles of a
  `FileGrid` and the rows of a `Table` alike. A click chooses one, Cmd or Ctrl and a click adds
  or takes away one, Shift and a click takes the range from the last one chosen, a press on a
  tile's mark adds or takes away that one, and a double click opens it. The box is one stop for
  Tab; the arrows move through it and what they land on is chosen, so an inspector follows. In
  a grid up and down go by the columns it really has, found from where the tiles stand, so they
  also cross from the folders into the files. Shift and an arrow takes the way along, Cmd or
  Ctrl and an arrow moves without choosing, Space adds or takes away, Cmd or Ctrl and A takes
  all, Enter opens, Escape lets go of all, and with nothing chosen leaves Escape to the page.
  Keys in a field inside an item stay the field's. What is chosen rises in an `ActionBar`.
  A list or gallery that is looked through rather than worked in (`mode="browse"`) turns this
  around: a click opens, the arrows only move the focus, and choosing is begun on purpose (Cmd
  or Ctrl and a click, the mark, Space). While anything is chosen every click adds or takes
  away, and a double click opens nothing. Shift adds the run from the last choice and never
  takes anything away, with a click or an arrow, the one rule for every browsed page. It came
  from the hub's CDN, links and images pages (Claude, 2026-11-28; Justin to confirm).
  Between the two, a list one works in that holds places to go (folders among files) opens
  those on a plain click (`openOnClick`, for all items or per item, and off while a name is
  being changed); a click with a key held or on the mark still chooses them. A click inside an
  item's own keys, or from a menu it opened (which stands outside it), is never the list's. An
  item's menu chooses its item as it opens, unless it is chosen already (`menuProps`; with
  `whileChoosing` only while something else is chosen), but not on a touch screen, where the
  bar that rises would stand behind the menu. A checkbox or a link inside an item hands its
  Cmd or Shift press to the list (`press`), which chooses as a click on the item would. When
  the item with the focus leaves (trashed, moved), the focus goes to the item that now stands
  in its place, else the one before it, at once: also from the item's own menu, and while a
  live list lets the item fade out; a focus the page put elsewhere stays there. Choosing
  with `select` (a long press's „Auswählen“) begins a Shift run there, and a switch between the
  two modes lets go of where a press began one; in `browse` Shift and Space adds, as Shift and
  a click does. All from the hub's file browser, galleries and lists (Claude, 2026-12-03;
  Justin tried it by hand and kept it as built, 2026-12-03). The item that takes the focus after
  a delete is not chosen, as in Finder: on purpose, so a second Entf does not remove it unseen.
- **FileDropArea** takes files where they are let go: a card of a file browser, dropped from the
  system or pasted while the focus is inside it. While files hang over it, it takes the field's
  halo on `snap` and a plate fades in in its middle that says where they will go („In
  building-gbar ablegen“); there is no dashed border and nothing shakes. A folder's tile or a
  link of the trail inside it is a target of its own (`useDropTarget`): over one it wins,
  wears the halo itself, and the plate names it. Items dragged inside it (`useItemDrag`) carry
  the chosen ids and show how many under the pointer („3 Dateien“); a folder does not take a
  drag of itself, and the area itself takes no items, as they would stay where they are.
  Dragging has no keyboard path, so a page offers the same through its keys. `FileUploadZone`
  counts its enters and leaves the same way (`useDragDepth`).
  With `accept="items"` it takes no files at all (no halo, no plate, no paste, their drop left
  to the browser): the rail of a page whose rows are sorted into folders.
- **MediaPreview** shows what a file holds in an inspector: a picture contained on the well,
  fading in once loaded and reporting its own size (one that may be see-through lies on the
  quiet `checker`, behind the picture only, as on a file tile), a video or audio with the
  browser's own controls and only its length loaded, a PDF in the browser's viewer (its symbol
  and type behind the frame, which has no face, so a browser without a viewer shows them and no
  empty box; on a touch device a link that opens it in a new tab instead of a frame; the link
  opens `href` where the preview loads a versioned address, and `frameInset="keys"` starts the
  frame below an inspector's keys in the top corner, so they do not cover its bar), and for
  anything else the kind's symbol, large, with its type. **EditableName** changes a name where
  it stands (a tile, a row, an inspector): a seamless field in the name's place, in the name's
  own type, with no edge or halo of its own (what holds it shows it is worked on: a chosen
  tile's ring), only the base name selected (a title all of it, `select`). Enter takes it,
  Escape keeps the old one, the focus leaving takes it too, and a refused name stays with its
  reason under it and a danger underline; nothing shakes. A value that may be missing
  (`allowEmpty`, a link's title) can be cleared, and its `placeholder` then stands in its place,
  muted, as the key that begins the change. A title that wraps (`multiline`) is the text itself
  made editable, so no word moves as changing begins; a line break cannot get into it, and runs
  of spaces are made one as it is taken, a no-break space among them kept (a file name keeps its
  spaces as typed); a title left as it was is not renamed. A name in another language than the page's
  takes `lang`: it lands on the name and on its field, not on the refusal or the placeholder.
- **MediaFrame** is a picture of something larger at a fixed ratio on the well (16:9 unless
  `ratio` says otherwise): a deck's cover in a gallery, a slide in a filmstrip. The picture
  fills it, cropped where it must be, and fades in on `settle` once loaded; one that was
  already there is simply shown. Without a picture, or where it cannot be loaded, its
  `fallback` (a title, a symbol) stands on the well, so nothing shows a broken image. It is a
  `span`, so it may stand in a button or a link.
- **DetailPane** opens beside content when something in it is chosen (a file, a row): its
  column widens on `settle` and pushes the content narrower, the pane sliding in with the edge
  and fading in; closing, it narrows on `leave` and fades, still showing what it showed. It
  clips only while it moves. The one place besides a fold where a layout size is animated, as
  the content has to be pushed; nothing is covered. A `FileGrid` beside it that ends up with
  other columns moves its tiles to their new rows once, with the edge (Motion). A window
  narrower than 48rem (where a `Sidebar` gives way too) has no room beside the content: a
  layout the page can close (`onOpenChange`) then leaves the content its width and draws the
  pane as the kit's `Drawer` from the bottom. The sheet opens straight on what the pane holds
  (a record's own title): the pane's name („Auftrag“) is the sheet's name for assistive tech
  only, a title that is not drawn, so no second heading stands over the content's; what the
  pane holds starts under the close key in the corner, so a long first line does not run under
  it. Its key, Escape, a press beside it or a swipe down ask the page to close it, and the
  sheet leaves showing what it showed. A layout without `onOpenChange` keeps the pane beside
  the content at every width, since a pane that always shows something would be a sheet nobody
  could close (Justin, 2026-12-15, #263: the kit switches by itself, to a bottom sheet and not
  a page of its own, below 48rem, with the pane's name hidden; open: „Details“ as the name of
  a pane that has none). With `resize` the reader sets the width of a pane beside the content:
  a grip lies in the gutter in front of the pane, a short bar that grows and takes the accent
  under the pointer, with the focus and while it is held. Dragged, the pane follows the hand
  with no glide; the arrow keys move it by a rem (four with Shift), Home and End go to its
  bounds, Enter or a double press gives the pane its own width back, Escape takes a drag back.
  The width stays inside its bounds and leaves the content its room, so a narrower window
  narrows the pane and gives the width back when it widens; where it is kept is the app's
  (#378). **DescriptionGrid** is the few facts of one thing in such a pane: label over
  value, two to a row, no lines; `items` as on a `DescriptionList`, a `wide` fact across the row.
  **LabeledPart** is one part of such a pane or of a card under its label: a small heading
  (level 3 by default) with how many the part holds at the end of its row, the part a
  `<section>` named by that heading. What can be done with the part (`actions`: small keys, a
  menu's trigger, a `SectionSelect`) stands at the end of the label's row, on the middle of the
  label's line, and a count then stands beside the label; where the part is too narrow for both,
  the controls go under the label, still at its end (`Labelled part actions` above).
  **StickyDetailPane** is the pane beside a list longer than the window: its content on one
  card that stays under the app's bar (`--app-shell-top`, which `AppShellPage` sets), 1.5rem
  from it as the page's own gutter is, never taller than the window. What is longer scrolls
  inside the card, fades at the edge where more waits, and starts at its top again with the
  next choice (`scrollKey`). Only then is it a stop for the keyboard; it is named once, as the
  pane. Content that brings no spacing of its own (a `DatabaseViewDetails`) gets the card's
  from the pane (`padded`: 1.5rem at the sides, 1.25rem above and below, as a `CardContent`);
  as a sheet on a narrow window it stands 1.5rem from the sheet's sides either way. **StickyRail** is a side column before such a list (a gallery's folders): it sticks on
  the pane's line and scrolls inside itself in the same way, and brings its own gutter. With
  `shown` it opens and shuts as a pane does, its width on `settle` and `leave` pushing the list,
  what it holds fading; shut, it is inert.
- **ReflowGrid** is a grid of tiles a person adds and takes away (pinned figures). A tile that
  joins waits a moment for its room, then rises and fades in; one that leaves sinks and fades
  on `leave` while the others still stand, and when the page takes it out (`onLeft`) they
  glide to their new places on `settle` as the grid's height eases, so the page below follows
  instead of leaping. It is a `Grow` around the kit's own glide; what is there on load stands
  still, and under reduced motion everything takes its place at once. Its columns are
  `reflowGridColumns()`, a recipe outside the client part, and **ReflowGridSkeleton** lays a
  block per tile on them (a card's height and corners, `tileClassName`), so the tiles take the
  blocks' places when they come and nothing moves sideways.
- **SearchField** filters what stands below it as it is typed: the search symbol in front, at
  its end the keys that reach it while it is empty, then the key that clears it once something
  is typed. The two give way to each other where they stand, as a button's label and spinner
  do: the keys sink away (0.92, `snap`), the cross seats in (`settle`). What was found is counted
  before the cross, in the first frame. Escape clears, pressed again leaves the field; the keys
  do nothing while it has the focus, so a second ⌘F reaches the browser's find. **CopyField** is
  a value to hand on as it stands (an address, a line of Markdown): mono in a socket, cut in its
  middle so its end stays, the whole field the key (the pointing hand, not the copy cursor's
  plus); the copy confirms with the drawn tick. **FileThumb** is a row's small picture in a list
  of files, the image or its kind's symbol; pointed at, with the keyboard on its row, while the
  row is chosen and while anything in the list is chosen, it gives its place to the selection's
  mark, as a tile shows its own, and a press on the mark adds the row or takes it away. In a
  list nothing is chosen from (a trash), `selectable={false}` leaves out the mark. A
  picture in a format that may be see-through lies on the checker (finer here), and one that
  does not load gives way to the symbol. **FileThumbStack** is several chosen files as one small
  hand of pictures in the tile's cut, the first upright and the rest turned under it, with a
  number at its corner for what does not fit; a file that joins seats in (`seat`).
  **BreadcrumbEllipsis** folds the middle of a long trail into „…“, a key that opens a `Menu` of
  the folded places as links; a link of the trail that takes a drop wears the field's halo. A
  folded place can take an `onClick`, so a page opens it in its own transition as it opens the
  written-out ones, and a place chosen there closes the menu.
- **Loading files**: `FileTileSkeleton` is a tile's shapes without its face, from the measures
  the tile itself is built from (`file-tile-shape.ts`); `FileGridSkeleton` lays them in the
  grid's own columns and shows whole rows at any width (the rows that are not shown have no
  height, so no script counts columns). `FileThumbSkeleton` is a row's square, and
  `TableSkeleton` a table as a shape only: no region, no name, no stop for Tab, so a
  `SkeletonGroup` around it is the one thing that is announced. `SkeletonGroup as="span"` stands
  where a `div` may not, as in the line under a page's title.
- **IconTile** is a small flat plate for a symbol, the one `EmptyMedia` stands its symbol on:
  the mark of an integration in a list, a kind beside its name. `variant="raised"` gives it a
  fitting's face instead of the hairline (`bg-raised depth-raised`, a secondary key's colour
  under a clearer cut, with a `ButtonBorder` outline in forced colours), for a mark that stands
  among raised parts, as the hub's integrations beside its logo chips (hub#1349). `EmptyMedia`
  keeps the flat cut. Three sizes: 40px with a 20px symbol, 36px with 18, and `xs`, 22px with
  12, for the rows of a menu, a select or a list. `tone="accent"` lays the soft accent wash
  (`bg-tint`) under an accent symbol and keeps the face's edge, for the product's own parts
  among other companies' logos; a logo keeps its own colours on the muted tone and stands in an
  `IconTileImage`, a box of the side the tile's size gives its symbol, so logos and symbols in
  one list have one outer size and one optical size (kit#305, the hub's Costs filter). A logo
  that is a square of its own takes `IconTileImage fill`: it is the raised tile's whole face,
  and the tile draws its cut over it (`depth-raised-over`, hub#1411). In forced colours
  the plate has no ground of its own, so in a highlighted row its symbol stands on the system's
  highlight as the row's words do. Every raised plate, grey or accent, at any size, wears a
  clearer cut than a secondary button's (`depth-tone-tile`): a button's quiet edge and foot
  read as flat on so small a plate, and a neutral fitting has no top light, which a white face
  does not need and a tinted one does. The tile's face is lit in its upper half and shaded at
  its foot, under a white top light, with a darker foot, edge and contact shadow.
- **Sources** keeps an answer's numbered references and their list together, so every number
  leads somewhere. A reference is a small link in tabular digits after its sentence, leading to
  its entry in the list under the answer; one card serves every reference of the answer, opens
  on the first after a moment and moves to a neighbour at once, and shows the site, the title
  and a line or two of the text. The entry a reference led to stands on the tint. A number
  without its source is said in the console and stands without a link: a model may name a
  source it never gave, and the answer must stay readable.
- **DatabaseView** shows one set of records as Notion shows a database, as a list, a board or a
  table, one switch (`SegmentedControl`) between them. The toolbar beside it searches (title, texts,
  the names of options and people), filters by the values of an option, a person or a tick, sorts
  by a property (or the records' own order, which dragging changes), groups, and picks the shown
  properties; filters and a sort stand under it as chips that take them away. The list is a
  panel: rows on their own under their group's chip and count (the group folds by its height), the
  title at the start and each shown property lined up with the same one in every other row
  (subgrid), fewer of them as the list narrows. A board's column is a well with its option's chip
  and count at its head and „Neu“ at its foot; its cards are handled, so they stand on the bevel
  (Fase), title first, then each value they hold. A status shows where it stands in the system's
  own mark, ring to disc: open, under way (the heavier ring), done. Option colours are a set of
  their own (`options.css`, Notion's names). A chip is filled by default: the hue's wash, clearly
  tinted, with the word in the hue's darker ink (lighter in the dark and on Indigo, 4.5:1 on its
  wash) and no dot, so the hue is said once; a status keeps its phase's mark, in the ink.
  `default` and `gray` keep the body text, so they read as no colour, and are told apart by
  their washes: no colour near the ground, grey a deeper neutral. On Indigo each wash is a dark
  shade of its own hue under a pale ink (Justin, 2026-12-15). `look={{ chips: "dot" }}` keeps
  a page's options quiet: the word in the text colour on a quiet pill and the hue as a dot
  before it (`wash`, the earlier name of `filled`, is deprecated) (Justin, #253, 2026-12-14). A
  tinted column takes half its hue's wash, so the chip at its head stands out, and its count,
  „N weitere anzeigen“ and „Neu“ are in the body text. An option's symbol (`icon`) stands before
  its word in the word's colour: first in a filled chip, after a status's mark, and after the dot
  in the dot style.
  Records are chosen as files are (`useSelection`; on a board left and right go by
  columns), the chosen ones on the accent edge with the bar of what is chosen at the foot; Enter,
  a double click or „Öffnen“ under the pointer opens one (`DatabaseViewDetails` beside the view,
  every value changed in place, the empty ones reading what a press does; it stands in a
  `StickyDetailPane padded`, which gives it the card's inner spacing, and on a phone in the
  pane's sheet from the bottom, not over the list: #263). F2 renames in place, a
  value's chip opens what changes it, „Neu“ writes a record where it will stand and Enter starts
  the next. „Öffnen“ stands at the end of a row's title cell, at the same place in every row, and
  shows under the pointer or while the row has the keyboard's focus, never on a touch screen; a
  long title ends in an ellipsis before it and has the whole cell again when it goes (Claude,
  2026-12-14, #252; kept by Justin, 2026-12-15). Alt and the arrows move a record, also into the next group or
  column, and its menu moves it to the top of another. Its menus are not modal: a press outside an
  open menu closes it and also does what it does where it lands (another key opens its menu, a row
  is chosen or opens, a button acts); a press on empty space only closes. The bar of what is chosen
  keeps its menus modal, since a press beside them would throw away what is chosen, or act at once
  (Claude, 2026-12-14, #256). Every change shows at once and is handed to the page with its
  neighbours, for a server's rank; it stays laid over the page's records until they show it, and
  one the page refuses goes back and is said so. In a phone's window the search keeps at least
  11rem: where its row leaves it less it goes to the next row, „Neu“ beside it, or alone at that
  row's end where the search took the rest of its row (Claude, 2026-12-05; settled 2026-12-07 with #198's recommended option).
  Where the page keeps the views (`onViewsChange`; `can.views` turns it off or on), they are made
  and edited in the browser: „+“ at the end of the switch opens a small form (a name, „Neue
  Ansicht“ selected so typing replaces it; the layout, with its symbols; for a board what its
  columns are made of), and the view made starts from the filters, the sort and the properties
  of the one shown, and is shown. Each view has a menu (Umbenennen, Duplizieren, Darstellung,
  Löschen, which the last view refuses with its reason): a right click or a long press on it, a
  ⋯ that takes its symbol's place under the pointer or the keyboard's focus (so the segment keeps
  its width), F2 to rename it in a small popover, and on a touch screen a tap on the view shown.
  `DatabaseViewSwitch variant="corner"` shows the view as a `SectionSelect` in the corner of a
  `CardBar`, „Neue Ansicht“ at the foot of its list; there the view is renamed, duplicated, laid
  out anew and deleted from the foot of „Ansicht“, which offers the same whenever views may be
  edited (Claude,
  2026-12-14, #258; kept by Justin, 2026-12-15).
  A page composes it from its parts:
  `DatabaseViewToolbar` (with `DatabaseViewSwitch`, `DatabaseViewFilter`, `DatabaseViewSort`,
  `DatabaseViewOptions`, `DatabaseViewSearch`, `DatabaseViewNew` and a
  `DatabaseViewToolbarSpacer` between them), `DatabaseViewContent` (the view that is shown, a
  `DatabaseViewList`, a `DatabaseViewBoard` or a `DatabaseViewTable`) and
  `DatabaseViewSelectionBar`.
  A table is drawn as Notion's: the list's rows on a grid of hairlines (`border-hairline`, the
  quietest edge, one strength across and down), a header row that names each column with its
  property's symbol („Titel“ after „Aa“ over the titles), a line above and under the header and
  under every row, and one after the title and after every property, from the header's top to the
  last row's line; no line before the first column, none in the list. Grouped, each group is a
  small table of its own under its heading, with its own header; ungrouped, one header at the
  top. A header sticks to the top of what scrolls while its own rows pass, on the view's ground
  (`--database-view-stuck` moves it under a bar of the page's own, `--database-view-head` gives
  it another colour), and leaves with its group; it narrows with the rows: a column leaves with
  its name. Rows are one control high (`--control-md`, a finger high on a touch screen), one line,
  centred; „Neu“ stands under the last row's line. Every name and every value starts at the
  left, on one padding, numbers included (in tabular figures); a symbol is centred on its name's
  line, within half a pixel of the lowercase letters' middle. A press on a name opens its menu:
  sort ascending, sort descending, hide (the title only sorts), written into the view's `sort`
  and `shown` as the toolbar writes them; the sorted column carries an arrow after its name and
  `aria-sort`. Every row's title, values and keys are cells of their own, so a column's name
  belongs to its cells; the column of the rows' menus is named „Aktionen“ for a screen reader.
  On a touch screen the header's keys are a finger high. The title takes 15rem (45% of a narrow
  table) and grows to 22rem; dates, numbers, ticks and faces keep their width, texts and options
  take up to 14rem and cut their values, and chips stay on one line, so every row keeps one
  height. What is left of a wide page stays empty after the last column. The selection mark
  stands at each row's start, as Notion's checkbox, in the title's cell rather than a column of
  its own.
  A column's width can be set (Justin, 2026-12-15, #306: titles were cut on the hub's bug
  reports while „Art“ and „Gesendet“ kept room they did not need; this takes back „not taken:
  resizing“ of the same day). Each header cell ends in an edge, a `separator` that says the
  column's width: pulled, the column follows the pointer on every move with no transition (a
  part held by a hand), and the width is written into the view once, on release, as
  `widths` (px by property id, `title` for the title's), so `onViewsChange` hears one change
  and a page that keeps its views keeps the widths. A double click fits the column to its
  widest shown value, and on a fitted column gives it back to its automatic width. With the
  keyboard, Left and Right move the edge 16px, with Shift 64px, Home goes to the least, Enter
  fits; Escape puts a pulled column back. The least is per type (the title 160px, a date
  112px, options and texts 96px, a figure or faces 80px, a tick 64px), the most 960px. Under
  the pointer, with the focus and while held the edge shows as a 2px rule in the accent, over
  the column's hairline, with `col-resize` as the cursor. A set width is the most a column
  takes, not a promise: the table still never scrolls sideways, so where it runs out of room
  the columns narrow towards their least and leave as before, and a column that has left takes
  no room. The other columns' values do not move while there is empty room after the last
  column; without it they give way. A view made from another, or its copy, starts with its
  widths. Decided as built (Justin, 2026-12-15, on #360): the edge as a 2px rule in the accent
  as high as the header (not down the rows), one stop for Tab per column, the steps of 16px and
  64px, the least per type and the most, and the edge's words: „Breite der Spalte „…““,
  „Automatisch“, „… Pixel“ (“Width of column “…””, “Automatic”, “… pixels”).
  „Darstellung“ in „Ansicht“ lays the shown view out anew as a list, a board or a table; a board
  without a grouping takes the first property it can be grouped by, shows every group, and its
  cards leave that property out. A URL's key reads the address without a link inside it; in the
  details „Link öffnen“ beside it opens the address in a new tab (rows and cards keep only the
  address) (Claude, 2026-12-14, #251; the grid, a header per group and the widths after
  Justin's review on #284; kept by Justin, 2026-12-15).
  `DatabaseViewValue` draws one value as the view reads it, for a page of the app's own about a
  record, and a part of the page's own inside the view reads its state with `useDatabaseView`.
  A page that keeps the records on a server writes a change into them with
  `applyDatabaseChange` and asks with `reflectsDatabaseChange` whether they already show it;
  `databaseOptionColors` lists the option colours in the order a picker offers them.
  The app keeps the views and the records; the kit does the two steps every such page repeats:
  `databaseViewOf` picks the view the address asks for, else the first, so an old link to a
  removed view still opens on one, and `useSavedDatabaseItems` holds a change saved here until
  the server's next `items` replace it, so it never jumps back while the refresh is on its way
  (jaylann/hub#1710).
  Every property stands with its type's symbol where it is listed (the Sort, Filter and View
  menus, the filter chips, the labels of the details), or with the page's own (`icon`: a device
  for „Gerät“). An option may carry a symbol in its chip (`icon`), none by default. The toolbar's
  Filter, Sort and View take `defaultOpen`, for a still picture (Claude, 2026-12-14; pending
  Justin).
  Records made elsewhere (bug reports an app sends, orders a shop takes) turn off what the page
  cannot do with `can`: `create` („Neu“ everywhere), `rename` (F2, the menu's row, the title in
  the details), `duplicate`, `delete` (the menu and the bar) and `reorder` (a record moves only
  into another group; within its own it keeps the sort's place or the page's, and a card let go
  there goes back). A property another system writes is `readOnly`: its value is read where it
  stands, never a key, a view grouped by it moves nothing, and the details leave it out while it
  is empty. Nothing is greyed out: what cannot be done is not offered (Claude, 2026-12-13, for
  the hub's NeatPass reports; pending Justin).
  For a list too long to scroll back to its toolbar the search stands in a dock at the foot
  (`DatabaseViewSearchDock`, a `SearchDock` tied to the view): F or `/` raises it, the records
  filter as it is typed into, the dock counts them, and where the view opens records the first
  five matches are a quick finder (the arrows and Enter). One Escape clears and closes it;
  closed otherwise, a kept search is said once, in the dock's own pill at the foot, which stays
  in sight however far the list is scrolled: its face raises the dock again (and, raised from
  it, a search goes back into it with the focus), its cross clears it, and the toolbar shows no
  chip. Where the keyboard has nowhere to go back to (a search cleared from the pill), it goes to
  the toolbar's key while that stands in the window, else to a record in sight, and the page does
  not scroll. `keptSearch="chip"` says it in a chip under the toolbar instead („Suche: tisch“, its face
  raises the dock, its cross clears it), for a view whose toolbar stays in sight; the dock then
  leaves no pill (`SearchDock`'s `pill={false}`). Beside the toolbar's key it leaves no round
  key either way (Justin, 2026-12-15).
  `DatabaseViewSearchKey` stands in the toolbar in place of the field: a view searches in one
  form, the field or the dock, never both. With the bar of what is chosen both docks stand in a
  `DockStack`. A view without a toolbar keeps the dock's pill, whichever form it asks for. A match shows a record's picture
  where the page maps one (`thumb`, as `SearchDockItem.thumb`); a match without keeps the empty
  symbol place, so labels line up. `DatabaseViewSearch` takes one key or several. Its words: „Treffer“ after the dock's count, and „Suche, Filter
  und Sortierung“ as the name of the chips under the toolbar (Justin, 2026-12-15).
  An inbox's records say whether they were seen (`unread`): an unread title is medium weight
  after a small dot in the accent, a read one regular with the dot's place kept, so the marks line
  up; assistive tech hears „Ungelesen“ first, and in forced colours the dot is the text's colour.
  The dot has a place of its own before the symbol and the selection's checkbox, so it stays
  while records are chosen; on a card it stands in the title's line before the title, 6px to it
  and on its first line's middle, drawn only where the card is unread, so an unread card's
  title stands in by the dot and a read one's keeps the card's edge (Justin, 2026-12-15), and a
  read card's title is regular too. The place is kept only while some record says `unread` either way. The page's own
  actions on a record come as data (`rowActions`: label, symbol, letter): one or two keys right
  before a row's ⋯ key, under the pointer, while the row has the keyboard's focus and while one
  of its menus is open (not a value's popup), out of the Tab order and never on a touch screen.
  They keep no column, as Gmail's: they lie over the end of what stands before ⋯, the date, or a
  text or the title where a narrow list has hidden the columns after it, and that fades out
  under them by a mask on its end, 2.5rem long, never cut, on the hover wash, a chosen row's tint
  and any ground, in a table up to the column's rule, which stays (Justin, 2026-12-15). Only paint
  changes, so no cell moves: one movement on `snap` takes the date away in its first half and
  brings the keys in its second, and turns round where it is; hidden, they take no press. A narrow
  last column (a tick, a figure) keeps their room, so they never reach the column before. What the
  keys cover cannot be pressed while they show: a page whose last value is edited in place reaches
  it in the details or with the keyboard. Where the title's cell is the last, „Öffnen“ stands clear
  of the keys; while the title is renamed there are none (the fade's depth, its timing and the keys
  coming for the record's menus but not a value's popup are Claude's, 2026-12-15). The same actions
  are always the first entries of its menus, where a touch screen and several chosen records reach
  them. Cards have them in their menus only: their corner holds ⋯
  and the checkbox already. A letter (`shortcut`, Gmail's `e` and `u`) acts on the focused row, or
  on every chosen one in sight where the focused row is chosen, never while a field or a menu
  has the focus; the menus show it, and the key's tooltip. On a focused row a page's letter
  comes before a key of the whole page, so F and `/` are left to the search dock, which they
  still raise from a row. The page's further entries (`itemMenu`, as
  `MenuItem`s) follow, then a line and the view's own; a menu on one of several chosen records
  hands the page all their ids, and the page skips those an action does not apply to. A record the
  page takes away is no longer chosen, and one that comes back is chosen again (Claude,
  2026-12-14, #259; pending Justin).
  A record's title may carry its own language (`titleLang`, „de“ for an entry written before
  the app turned English, hub#1338): it is set as `lang` on every element that draws the title
  (the row's in a list or a table, the card's and its carried copy's, the details' heading, a
  match in the search dock) and on the field that renames it, and a row or a card is named by its
  title element, so a screen reader speaks it in that language. Only the title: the „Ungelesen“
  before an unread one and the values are the page's words, and so are sentences that quote a
  title (a move announced, the details' name, a row's name while it is renamed). The look does
  not change.
- **Hooks**: these are the hooks a page calls itself, beside the ones named with their parts above
  (`useTheme`, `useShortcut` and `useShortcuts`, `useActivity`, `useSelection`, `useDropTarget` and
  `useItemDrag`, `useToasterLift`, `useDatabaseView`, `useSavedDatabaseItems`).
  `useNow(every, from)` is the page's clock
  (see Numbers and time). `useMediaQuery(query, serverValue)` says whether a media query
  matches, with the server's answer until the page has hydrated; where only the look differs, a
  Tailwind variant is better, since CSS knows the answer before the first paint. `usePlatform`
  is the reader's keyboard, `apple` or `other`, as a `Shortcut` draws it; an app whose server
  knows it says so with a `ShortcutProvider`, and the page arrives with the right keys.
  `useLocale` is the language of the nearest `LocaleProvider`, German without one. `useGround`
  and `useGroundMode` are the ground and the fixed mode of the nearest `Ground`, which a popup
  of the page's own puts on itself as `data-theme` and `data-mode`, since it is portalled to
  `<body>`. `useThemeNames` gives the names of the three appearances for a row that says the
  chosen one. `useConsent` gives the answer and the ways to change it, for code that loads a
  script itself. `useConversation` is the conversation around a part, if there is one: back to
  the newest message, and a finished answer said once to assistive tech. `useScrollEdges` marks
  the ends of a box that is another part's element and cannot be a `ScrollFade` (a list of tabs,
  the popup of a menu).

Whole screens built from these are the `Patterns` stories (sign in, settings, quotes, specimen,
site, docs, app, dashboard, billing, team, onboarding, API keys, assistant): judge a change to a
recipe there, not on a single component.

## Slides

A slide is print, not interface. The parts in `@lanfermann/ui/slides` are the kit itself, not its
interactive layer: nothing on a slide is pressed, so nothing is raised, and the rules above about
depth and motion do not apply (a slide moves only as "Steps and motion" below says). What applies
instead is the kit's own rule book, ported from the **Lanfermann Freelance** artifact (the
inventory is in issue #85). Values live in `src/styles/slides.css`.

**The ten rules.**

1. No claim without its proof. Every figure, chart and finding carries its source line.
2. A title is a sentence. It names the result, ends in a full stop, starts top left and is broken
   by hand at a clause boundary.
3. The ground says who is speaking. Paper: evidence. Tint: someone else's words. Ink: the claim.
   Indigo: the ask, once, at the end.
4. One accent a slide. It marks the one datum the title is about, or the numbered markers. Never
   a word in a title, a label, a unit, a line or an icon. On Indigo the accent is white, so
   nothing is highlighted there.
5. Sofia Sans in four weights; JetBrains Mono only for literal code. Sentence case everywhere.
6. Seven sizes: 24, 32, 48, 72, 108, 162 and 243px. Nothing smaller and nothing in between. Text
   that does not fit is a second slide, never smaller type.
7. Rules instead of boxes. A 2px rule opens a block, 1px lines separate its rows. Only
   screenshots, photos and code stand in a frame. No cards, shadows, gradients or emoji.
8. Twelve columns of 80px with 64px gutters inside 128px margins. The title stands on the top
   margin, the evidence on the bottom margin, and the space between them stays empty.
9. Markers tie a screenshot to its findings. Page numbers and steps in time count. Nothing else
   is numbered.
10. German first: „deutsche Anführungszeichen“, a narrow space before a unit (`96 %`), `7,2` and
    `3.400`, dates as `11.11.2026`, and no dashes (a range is „11.11. bis 12.12.“, an aside takes
    a comma or a colon).

**Canvas.** 1920 by 1080px, always. A slide is drawn in px and scaled as a whole (`Stage`), so a
line breaks in the same place on a phone, a projector and in the PDF. Padding is `128 128 160`,
blocks are 32px apart (48 on the cover and the closing slide), flow content ends at y 920, and
the footer row (wordmark, deck title, page number) is pinned 64px above the foot. A span of `n`
columns is `n × 80 + (n − 1) × 64` px (`slide-span-<n>`): a title is ten columns wide (1376), a
paragraph of body copy six at most (800), a split is 4|8, 5|7, 6|6, 7|5 or 8|4.

**Three frames** cover every content slide. Stack: the title, a `Spacer`, wide evidence. Split:
the title, a `Spacer`, the evidence beside its reading. Statement: one sentence on Ink. Nothing
is centred but the numeral in a marker.

**Type.** `text-slide-meta` 24 (source lines, labels, the footer), `text-slide-body` 32 (and row
heads at 600), `text-slide-lead` 48, `text-slide-title` 72, `text-slide-statement` 108,
`text-slide-cover` 162, `text-slide-figure` 243, `text-slide-code` 24 in the mono face. Display
sizes are tracked negatively, text sizes not at all. 400 text, 500 display, 600 row heads and the
highlighted datum, 700 the wordmark and `<b>`. Italic appears in one place, a customer's
objection. A 72px title has two lines of about 40 characters, a 108px statement three of about
26, a 162px cover two of about 16.

**Grounds of their own.** A slide carries `data-slide-ground`, not `data-theme`. Dark mode turns
every `data-theme` into its dark counterpart, and a deck has to be the same picture on a dark
page as on a light one, on a projector and on paper. So `slides.css` holds the kit's ten colours
per ground once more, under an attribute no mode reaches (a test keeps them equal to the light
blocks of `grounds.css`). Ink on a slide is the kit's `#13121c`, not the dark page's `#1c1b26`.
A part that is always light, such as a screenshot's frame, sets the attribute on itself.

**No shadows, for a second reason.** The canonical output of a deck is a PDF, and Chromium's PDF
drops blurred shadows or draws them as bitmaps. Radii are 4px on media frames and code blocks,
2px on tags and placeholder blocks, 36px on the phone's frame (with its 12px bezel the one drawn
device), 50% on markers and discs, and 0 everywhere else. Indigo
prints mid grey: nothing depends on colour alone.

**Forms** are the kit's one ornament: large discs and rings cropped by the slide's edge, in nine
fixed compositions, tone on tone with one small disc in the accent. One composition a slide, of
the content slides about every third and only those with room, and never the same on two
neighbouring slides. No text may run under a form. No forms on a slide with a table, a chart, a
diagram, a screenshot, code or a list of more than four rows.

**A deck** runs: cover on Ink; an agenda only from fifteen slides; content on Paper, with Tint
for objections and quotes; one or two statements on Ink; the profile; the closing ask on Indigo,
not „Vielen Dank“; then the appendix behind a section slide „Anhang.“, with „Quellen.“ last.
There are no transitions between slides; a slide may build in steps (below).

**Steps and motion.** A slide is still a picture, and it reads as one in a print, a preview and
the check. Three things move, and only while a deck is presented live:

- _A step._ A slide may hold back what the presenter says in turn and show it click by click. A
  part that lists things takes a `step` on each item; anything else is wrapped in `Step`
  (`<Step at={1}>…</Step>`). What appears is there from the start and keeps its place, only
  unseen, so nothing reflows when it shows: it fades in and rises 16px. Three steps a slide at
  most, as a rule of thumb. The title and the evidence it names stand from the start; a step is
  for the second and third thought, never for suspense. How many steps a slide has is read from
  its parts without drawing it; a deck's own component that uses steps inside names them where
  it is used (`steps={2}`), which `Slide` and the slide kinds accept as well.
- _The entrance._ When a slide comes on, its blocks rise 24px and fade in, once, staggered by
  120ms three deep, and the circles of its forms grow from 60% one after the other. The footer
  row stands in the same place on every slide, so it does not move. A slide with
  `data-motion="none"` comes on standing still.
- _A connector._ In a diagram that builds up, a solid connector draws itself from its start to
  its end in 600ms once its box has begun to arrive, a checkpoint on it as the line passes, the
  arrowhead last. A dashed one fades in, since its dashes are the dash array.
- _A scene's camera_, on a scene slide only. `Scene` is one drawing (a world of boxes on a grid,
  in groups, joined by wires) that a slide looks at in beats: each beat names the view, what is
  lit, and one caption at the foot. The camera flies there in 900ms, eased in and out, zooming
  evenly in the logarithm so that a move in and a move out feel the same. Line weights, group
  labels and the text of a box keep their size on screen at every zoom; below three quarters of
  full size a box is a block without text. What a view does not hold whole is not drawn; what
  it holds but does not mean is dimmed. A beat can name a loop, which is marked by a dashed
  line that marches and a mark that walks from box to box. Two slides can look at the same
  world: the second names where the first ended (`from`) and the camera travels on, where a new
  drawing would arrive from nothing. The camera is flown by script, since CSS cannot ease a
  zoom in the logarithm; everything else is a transition. Under reduced motion it cuts.

Open, Justin's to judge: wires as the S-curve of the deck they come from or as the right
angles of `Diagram` (`route`, stories `Paper` and `Elbow`); lit boxes with an accent edge and
the rest dimmed, against the rule of one accent a slide; the loop's weight.

Everything else stands still. The motion keeps to one curve, the kit's
`cubic-bezier(0.16, 0.84, 0.2, 1)`, which leaves fast and settles long, and to `translate`,
`scale` and `opacity`. Its values are custom properties on the slide (`--slide-ease`,
`--slide-step-duration` 500ms, `--slide-enter-duration` 700ms, `--slide-forms-duration` 900ms,
and their staggers), so a deck can tune them in one place. All of it sits behind
`data-slides-live`, which only the player sets, on a box around the slide it presents: a
preview, a tile of the grid, the presenter's next slide, a print, the check and a capture show
the end state. Under reduced motion nothing travels or grows: a step and an entrance only fade.
In print every step is shown and nothing moves. The numbers are taken from a deck that was
animated by hand, and are yet to be judged on a projector.

**Names.** The slide parts keep the kit's names (`Title`, `Table`, `Steps`, `Figure`, …), although
the library's main entry has parts of the same name. They are different things for a different
medium, a deck imports from `@lanfermann/ui/slides` only, and the names are the ones decks are
already written in.

**The player** (`@lanfermann/ui/slides/player`) is the one interactive corner of the slide kit,
and it is interface, not slide: its controls use the library's tokens and its UI type scale, not
the slide sizes. It stays flat all the same (no depth, no shadow, no transition), because it
stands beside slides and must not look more important than they do. Both the audience's bar and
the presenter's console are on Ink, whatever the page's ground: a console is read in a dark room
beside a bright slide. The console is built like a slide: a 2px rule opens each block (the
current slide, the next one, the notes, the two clocks), a 1px line parts the buttons from them,
and the one accent marks what is on (the black screen, the current tile of the grid). Slides
shown in it stand in a 1px frame, as a screenshot does, so an Ink slide has an edge on the Ink
console. The current slide is as large as the window allows in both directions and is never
letterboxed, so its edges stand on its block's rule. The audience's bar sits at the top right,
away from the footer row, and leaves after 2.5 seconds without input. Slides change at once,
without a transition between them: the old slide is gone in one frame, and only the new one's
own blocks rise in ("Steps and motion"). The player's own words are in
`src/slides/player/labels.ts`; like every interface string, their wording is Justin's to decide.

## Logo

`Wordmark` and `Logomark` draw the kit's outlines (`src/components/logo/logo-paths.ts`, copied
from it; a checksum test fails if someone edits them by hand). The rules are the kit's:

- Two parts that never stand side by side: the word "Lanfermann.dev" with its dot in the
  accent, and the symbol, the mitre, where the word does not fit.
- Both take their colours from the ground: dark with an Indigo dot on Paper and Tint, light with
  a lavender dot on Ink, all white on Indigo. On Indigo the symbol is `tone="mono"`.
- Clear space: the height of the capital L around the wordmark, one stem around the symbol.
  Smallest size 16px. The symbol's seam is closed below 48px.
- Never recoloured, outlined, rotated, boxed, shadowed or set in a font instead.
- Favicon, app icon and avatar are files, on their Ink tile: `@lanfermann/ui/brand/*`.

## Touch

A touch pointer (`pointer: coarse`) changes nothing you can see. Controls keep their size; a
control smaller than 44px gets an invisible target of that size (`touch-target`,
`src/styles/touch.css`). Two things do grow, because a target cannot help them: text in a field
is 16px, or iOS zooms in on focus, and the days of a calendar are 40px, because they stand edge
to edge. `data-pointer="coarse"` on an element turns the targets on without a touch device; the
`Foundations/Touch` board outlines them.

Where small keys stand closer than their targets, a later key's target lies over its neighbour's
face, and a finger on the edge of one key presses the next (in an `ActionBar`, the right third of
„Als PDF herunterladen“ pressed „Löschen“). The row that holds them carries `touch-row`: each face
keeps its own press, and the room between the faces and around the row still goes to the targets. So
do the rows of an `ActionBar`, a `Toolbar`, a `ButtonGroup` and a `ToggleGroup` (for keys one over
the other), the month keys of a `Calendar`, the keys under a `Message`, a `LabeledPart`'s actions
and a `FirstLine`'s. The
quick filters of a `SearchDock` wrap: there the room between two lines goes to the lower one, and a
line has less than 44px where another stands close below it; a gap wide enough for the whole target
would be seen. Chips beside text, the keys inside a field and the rows of a tree are left as they
are: laid under, a key's target would shrink to its face. The layer and the positioning this takes
exist only under a coarse pointer, where the targets are: at a fine pointer they would change how
the row is drawn.

Every pattern and overlay holds at 390px without scrolling sideways. Look at a change on a real
phone before calling it done: `bun run storybook:phone` serves the built workshop on the local
network, with a plain list of stories at `/stories`.

## Engines

The story tests pass in Chromium, WebKit and Firefox, and the captures of all three are compared
by eye (`VISUAL_BROWSER=chrome,webkit,firefox`). What differs, and is accepted:

- The textarea's resize grip is ours in Chromium and Safari and the browser's in Firefox.
- Safari runs springs with bounce on its main thread, at 60 frames a second on an iPhone (see
  Motion). Everything that follows a finger is built so that it does not depend on that.

## Departures from the kit

- Shadows, gradients and raised cards exist here; the kit bans them on slides and paper.
- Corners are rounder (8px on controls; the kit uses 0 to 4px).
- Status colours exist; the kit says severity in words only.
- Checked states use the accent many times per screen; the kit allows one accent per slide.
- Icons are Hugeicons; the kit's deck pictograms are Phosphor Bold.
- Dark mode exists; the kit has four grounds and no mode.

These are not yet written back into the kit (`lanfermann-design`, the artifact). None of them
reaches a slide: the parts in `@lanfermann/ui/slides` follow the kit (see "Slides").

## How decisions get made here

Look-and-feel questions are settled by looking: build the options as switches, show them side by
side at real size, and let Justin pick. Options must differ visibly at 1x, and every board is
checked at a normal window width before it is shown.
