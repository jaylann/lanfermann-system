# #331 Button word change: screens

From the static Storybook build of `ob/331-button-word-morph` after the review fixes (second
commit), Chromium. Rows on the board, top to bottom: „Buchstaben wandern“ (letters, the
default), „Überblenden und anheben“ (cross-fade with a 4px rise), „Überblenden mit Unschärfe“
(blur cross-fade). In each row, the left button goes „Dieses Jahr zeigen“ → „Als CSV laden“ and
the quiet one beside it „Vorjahr zeigen“ → „Dieses Jahr zeigen“.

Two kinds of strips:

- `*-realtime-*`: what Chromium painted in real time (CDP screencast, a frame every 16.7ms, the
  story's root at CSS zoom 2 for 2x pixels), the frame on screen at 0, 40, 80 … 600ms after the
  click, 16 frames, read left to right, top to bottom. `harness/331/realtime.mjs`.
- `*-frames-*`: the capture script's scrubbed strips (every transition paused and set to the same
  time), 16 frames 40ms apart (touch and forced colours: 10 and 8 frames).

| Image | What it shows |
| --- | --- |
| `words-realtime-paper.png`, `words-realtime-dark.png` | „Noch einmal abspielen“ pressed, real time: the three ways side by side |
| `turn-realtime-paper.png`, `turn-realtime-dark.png` | The same, pressed again 120ms later: each way turns round from what is seen |
| `resize-realtime-paper.png`, `resize-realtime-dark.png` | Story `Resize` (letters): „Alle zeigen“ → „Nur offene Angebote zeigen“; „Alle“ fades whole, „ zeigen“ travels with the growing edge, the new words ride in with it |
| `words-frames-paper.png`, `words-frames-dark.png` | The board's change, scrubbed (buttons cropped, 2x) |
| `turn-frames-paper.png`, `turn-frames-dark.png` | The turn, scrubbed |
| `resize-frames-paper.png`, `resize-frames-dark.png` | Story `Resize`, scrubbed |
| `words-frames-touch-paper.png`, `words-frames-touch-dark.png`, `turn-frames-touch-paper.png` | At phone width (`--touch`): rows stack, nothing scrolls sideways |
| `words-frames-forced-colors.png` | Under forced colours: the pieces' generated text takes the system colour, readable in every frame |
| `nested-sr-only-pill-mid.png`, `nested-sr-only-pill-end.png` | Review item 3: „Alle (sr-only) Angebote [Neu]“ → „Offene … [Neu]“ at 150ms and at rest, 3x: the sr-only text is not drawn, the pill keeps its fill and edge |
| `icon-path-rewritten-mid.png` | Review item 6: an icon's path rewritten (attributes only, no animation), then the text changed: the copy draws the new path (a vertical bar) |
| `board-rest-*.png`, `states-*.png` | At rest and the states, from the first commit (the partial baseline shows no Button picture changed since) |
