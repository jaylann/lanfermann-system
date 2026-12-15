# #329: a live table keeps its height while rows glide up (MO-16)

Strips: Live story in Storybook's static build, Playwright Chromium, run on Playwright's clock so the page's timers
(the faded row taken out, the held room let go) and the CSS transitions run on one time line (harness
`~/lead/harness/329/strip.mjs`; the built-in `capture.ts motion` scrubs every animation from the click and cannot
follow a timer-driven sequence). Times are from the click. `before` = origin/stage 354d9e68, `after` = this branch.

| Image | What it shows |
| --- | --- |
| before-live-leave-paper.png | badge_neu.webp taken away, before: at 200ms the card is already short and `thumbnail.webp` is hidden under its edge, at 300ms cut in half. |
| after-live-leave-paper.png | The same, after: the card keeps its height while the rows glide up (200-400ms, room under the last row, no line there), closes on `settle` from ~500ms, done by 600-700ms; the line under the card moves up with it. |
| before-live-leave-dark.png / after-live-leave-dark.png | The same pair in dark mode. |
| before-live-leave-touch-paper.png / after-live-leave-touch-paper.png | Phone width (390px, touch), paper. |
| before-live-leave-touch-dark.png / after-live-leave-touch-dark.png | Phone width, dark. |
| after-live-leave-reduce.png | Reduced motion: no glide, no hold, the card is shorter at once (as before). |
| after-live-join.png | A row that joins: unchanged path (the card grows at once, rows glide down). The crop was taken before the card grew, so the line under it leaves the frame. |
| after-outside-leave.png | `TableBody live` outside a card (under its rule): the scroll region holds its height the same way. |
| after-last.png | The last row taken away: nothing glides, the card closes on `settle` right after the fade (before: one jump). |
| after-several.png | Three rows at once (badge, hero, thumbnail): held while both gaps close, then one close of 120px. |
| after-second-while-held.png | A second row (hero) taken away at 400ms while the first room is held: one hold, one close at ~900ms. |
| after-second-while-closing.png | hero taken away at 600ms while the first room is closing: the close stops where it is, is held again, closes again (two moves by design). |
| after-join-while-closing.png | Hochladen at 560ms while the room closes: the new row takes the room; the foot stops and opens 12px on `settle` instead of jumping. |
| static-live-desktop-paper.png | The Live story at rest (the visual baseline), with the new line under the card. |
| static-live-stories-phone.png | Live, Live rows taken away, Live outside a card at 390px, paper and dark. |

Real-time per-frame numbers (row rects, card foot): `~/lead/progress/329-numbers.md`.
