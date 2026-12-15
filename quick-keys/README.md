# 312-quick-keys: a DatabaseView row's quick keys over its date (DV-10)

Drawn after the review fixes. Playwright's Chromium against the built Storybook
(`Components/DatabaseViewInbox`), row „Jonas Weber“ (m2, two keys) unless named otherwise; m7
(„Hausverwaltung Kern“) has one key, m3 („Familie Özdemir“) is read (no unread dot, so the mark stands
at the row's start). States: rest, under the pointer, keyboard focus on the row, chosen, chosen under
the pointer. Sheets show the whole list per state.

## Wide list, 1280px
- `list-1280-paper-{rest,hover,focus,chosen,chosen-hover}.png`: each state alone, Paper.
- `list-1280-paper-dark-{rest,hover,focus,chosen,chosen-hover}.png`: the same in dark mode.
- `sheet-list-1280-paper.png`, `sheet-list-1280-paper-dark.png`: the five states stacked.
- `sheet-list-1280-indigo.png`: the five states on Indigo.
- `sheet-list-1280-paper-forced.png`: forced colours (the date still fades, keys in system ink).

## Zooms at 3x (the row's end, five states each)
- `zoom-list-1280-paper-m2.png`, `zoom-list-1280-paper-dark-m2.png`, `zoom-list-1280-indigo-m2.png`: two keys over „14. Dez. 2026“.
- `zoom-list-1280-paper-m7.png`, `zoom-list-1280-paper-dark-m7.png`: one key over „9. Dez. 2026“.
- `zoom-table-1280-paper-m2.png`, `zoom-table-1280-paper-dark-m2.png`: the table; the date column's rule stays.
- `zoom-list-narrow-640-paper-m2.png`, `zoom-list-narrow-640-paper-dark-m2.png`: 640px window, date column hidden, keys over the subject's end.

## The row's start at 3x (review item 2: nothing cut at the body's start)
- `zoomstart-list-1280-paper-m3.png`, `zoomstart-list-1280-paper-dark-m3.png`: a read row, the mark's socket rim and the chosen plug's shadow stay whole under the pointer and with focus.
- `zoomstart-list-1280-paper-m2.png`: an unread row (dot before the mark).

## A narrow last column (review item 4, stories `NarrowLastColumn`, `TableNarrowLastColumn`)
The last column is the photos' figure („Fotos“, a number). It keeps the keys' room and their fade's
(88px in the list, 92px in the table) at rest too, so the keys lie over it alone: the chip before it,
„Öffnen“ and the column rule before it are never under them.
- `sheet-narrow-last-column-1280-paper.png`, `sheet-narrow-last-column-1280-paper-dark.png`: the list.
- `zoom-narrow-last-column-1280-paper-m2.png`, `zoom-narrow-last-column-1280-paper-dark-m2.png`: the list at 3x.
- `sheet-table-narrow-last-column-1280-paper.png`, `sheet-table-narrow-last-column-1280-paper-dark.png`: the table.
- `zoom-table-narrow-last-column-1280-paper-m2.png`, `zoom-table-narrow-last-column-1280-paper-dark-m2.png`: the table at 3x; the „Betreff“ rule stays whole, the figure fades.
- `sheet-title-only-1280-paper.png`, `zoom-title-only-1280-paper-m2.png`: no property shown (story `TitleOnly`), keys over the title's cell, „Öffnen“ clear of them.

## Narrow and phone
- `sheet-list-narrow-640-paper.png`, `sheet-list-narrow-640-paper-dark.png`: 640px window, fine pointer.
- `sheet-list-300-paper.png`: 300px, no property column left: the keys lie over the title's cell, „Öffnen“ stands clear of them.
- `sheet-list-390-paper-touch.png`, `sheet-list-390-paper-dark-touch.png`: 390px with a coarse pointer: no keys, nothing masked, ⋯ always.

## Table, 1280px
- `sheet-table-1280-paper.png`, `sheet-table-1280-paper-dark.png`: the five states.

## Frame strips (2x, the row's end, 0 to 250ms+; animations paused and sought, Chromium)
- `frames-list-paper-in.png`, `frames-list-paper-dark-in.png`: pointer in: the date gives way first, the keys come in the second half.
- `frames-list-paper-out.png`, `frames-list-paper-dark-out.png`: pointer out: the keys leave first, the date comes back.
- `frames-list-paper-turn.png`, `frames-list-paper-dark-turn.png`: pointer in, out again 50ms in: turns round where it is, no pop.

## Other engines (review item 7; in the repo's pinned Playwright container, v1.66.0-noble)
WebKit and Firefox cannot start on this VM's host (missing system libraries such as libgtk-4.so.1,
libgraphene-1.0.so.0, libpangocairo-1.0.so.0, the gstreamer libraries); they run in the pinned container.
- `webkit-zoom-list-1280-paper-m7.png`, `webkit-zoom-table-1280-paper-m2.png`, `webkit-zoomstart-list-1280-paper-m3.png`
- `firefox-zoom-list-1280-paper-m7.png`, `firefox-zoom-table-1280-paper-m2.png`, `firefox-zoomstart-list-1280-paper-m3.png`
- `firefox-slow-list-paper-in.png`, `firefox-slow-list-paper-out.png`: the movement slowed to 3s linear and shot in real time: the gradient and the keys follow `--row-keys` frame by frame.

WebKit: `--row-keys` is interpolated frame by frame (sampled in the page through a 3s linear
movement: 153 frames, 0.18, 0.33 … 0.90, 1.00; keys' opacity 0 until the middle, then 0.16 … 1.00). A
picture in the middle of the movement could not be taken: Playwright's WebKit screenshot returned only
after the movement had ended, in the paused strips as in real time. End states are right in both
engines; columns line up with the header in all three (cell lefts equal the header's).

## Motion numbers (`scripts/visual/motion.ts --only databaseviewinbox`, spec `keys` = hover on m2)
| Run | Frames | Longest (ms) | Over 50ms | Longest LoAF (ms) | Shift | Flags |
| --- | --: | --: | --: | --: | --: | --- |
| after the review fixes, default | 65 | 16.8 | 0 | 0 | 0 | none |
| first commit, default | 67 | 16.8 | 0 | 0 | 0 | none |
| first commit, --reduce | 66 | 16.8 | 0 | 0 | 0 | none |
| first commit, --interrupt (turned: leave) | 67 | 16.8 | 0 | 0 | 0 | none |

Animations after the fixes: `--row-keys` on the row's body and end cell, 250ms snap; `pointer-events`
on the keys, 250ms snap, discrete (they take presses from the middle of the way); the mark's opacity
(existing). Before the feature the keys switched in one frame (no transition).
