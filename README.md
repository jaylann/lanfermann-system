# Issue #323: StatTabsList values overflow their tab when squeezed

Pictures for the pull request of branch `ob/323-stat-tabs-squeeze`. Window 1100px wide unless
said otherwise; cards in window mode (no `layout="container"`). Captured with
`scripts/visual/capture.ts` (Playwright's Chromium, scale 2) on the static Storybook build.

## The three candidates (cards of 20, 24 and 28rem, paper and dark)

Temporary code, removed again; the same measurement decided "squeezed" for all three.

- `candidate-two-paper.png`, `candidate-two-dark.png`: (a) two abreast, as on a phone. Shipped.
- `candidate-shrink-paper.png`, `candidate-shrink-dark.png`: (b) a smaller figure: figure and
  change zoomed until the widest fits its column. About 9px at 20rem, the change smaller still
  even at 28rem. Rejected: unreadable.
- `candidate-cut-paper.png`, `candidate-cut-dark.png`: (c) the figure cut with an ellipsis (the
  whole would be in the accessible name and a tooltip). Shows „1.“, „3.“, „31.…“, „1.2…“.
  Rejected: reads as other numbers.
- `candidates-sheet.png`: all three on one sheet, paper beside dark.

## Before and after (the `Squeezed` board: cards of 20, 24, 28, 32 and 40rem)

- `before-squeezed-paper.png`, `before-squeezed-dark.png`: stage's `stat-tabs.tsx`.
- `after-squeezed-paper.png`, `after-squeezed-dark.png`: this branch.
- `before-after-squeezed-paper.png`, `before-after-squeezed-dark.png`: side by side, before left.
- `before-after-squeezed-at-390-paper.png`, `…-dark.png`: the same board on a phone (390px,
  coarse pointer); every card is two abreast there before and after.
- `before-after-phone-paper.png`, `before-after-phone-dark.png`: the `Phone` story, unchanged.
- `after-phone-paper.png`, `after-phone-dark.png`: the `Phone` story alone.

## States and motion

- `after-states-squeezed-20rem-paper.png`, `…-dark.png`: rest, hover, keyboard focus, pressed of
  the 20rem card (two abreast); the focus ring is whole.
- `after-switch-frames-paper.png`, `after-switch-frames-dark.png`: the 40rem card with
  „Klickrate“ chosen, then narrowed to 24rem: pictures 1, 2, 4, 8 and 38 frames after. The
  highlight is on „Klickrate“ in its new place from the first frame.
- `rejected-glide-on-switch-strip-paper.png`, `…-dark.png`, and
  `rejected-glide-on-switch-first-frames-paper.png`: the same switch with Base UI's glide left
  alone (an earlier state of this branch): the highlight first stands where „Klickrate“ was,
  outside the narrowed card, then glides across „Impressionen“ and „Position“.
- `stattabs-before*.md`, `stattabs-after*.md`: `scripts/visual/motion.ts --only
  components-stattabs` before and after, plain, `--reduce`, `--interrupt`, and `--repeat 3`
  after. The flags are the same before and after (the highlight's width transition and the
  chart's rolling numbers, both from before this change).
