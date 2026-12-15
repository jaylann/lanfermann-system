# kit#316 screenshots: one alignment per card of field rows

All taken in Playwright's Chromium from a static Storybook build of `ob/316-field-rows`, at 2x.
"Before" is the same card with its rows straight in `CardContent` (no `FieldRowGroup`), which draws
as `stage` does: what the rows do in a group is behind `field-rows` container queries, which match
nothing outside one (the visual baseline of every story without a group is unchanged).

The card is the board's (FD-5): „Tage bis zur ersten Mahnung“ (number field with help), „Mahnungen
automatisch senden“ (switch), „Ton“ (`SelectField`, inline).

| File | What |
| --- | --- |
| `widths-20-24-28-32-40rem-paper-before-after.png` | The card at 20, 24, 28, 32 and 40rem, before (left) and after (right), paper |
| `widths-20-24-28-32-40rem-dark-before-after.png` | The same in dark mode |
| `phone-390-paper-before-after.png` | The card at a 390px phone width (card `100vw - 2rem`), before and after, paper |
| `phone-390-dark-before-after.png` | The same in dark mode |
| `states-row-widths-paper.png`, `states-row-widths-dark.png` | `Components/Field` `Row widths`: rest, hover, keyboard focus, pressed |
| `states-row-paper.png` | `Components/Field` `Row` (the step settings card): rest, hover, focus, pressed |
| `engines-chromium-webkit-firefox-field.png` | `Row phone` and `Row widths` in Chromium, WebKit and Firefox (the pinned Playwright container), paper |
| `engines-chromium-webkit-firefox-selectfield.png` | `Inline`, `Inline phone`, `Inline narrow` of `Components/SelectField` in the three engines |
| `long-word-and-nested-field.png` | Review round: a label of one long word in a card whose rows are 18rem wide, as the kit breaks it (`wrap-anywhere`), with soft hyphens in the copy, and with `lang="de"` plus `hyphens: auto` (not shipped, for comparison); and a field in a `Fieldset` inside a group, which keeps a plain row |
| `raw/*.png` | The single captures the sheets are made of |

What to see: before, at 20 and 24rem and at 390px the number field drops under its label while
„Ton“ keeps its select at the end. After, at 24rem and at 390px both controls narrow together and
share one left edge; at 20rem (rows narrower than 18rem) both go under their labels together. The
switch stays at the end of its row everywhere.
