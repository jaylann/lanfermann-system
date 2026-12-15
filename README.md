# #328 — chips leave and join by gliding (MO-5)

Strips named `<case>-<before|after>[-touch]-<paper|dark>.png` were taken with a forward-only
strip tool (`~/lead/harness/328/strip.mjs`): it pauses the transitions right after the click and
steps forward from 0. `capture.ts motion` could not show today's leave: it scrubs to the end of a
motion (to measure its crop) and back to 0, which fires `transitionend` on a transition with a
delay, and the old chip place took that for its end and dropped itself, so its strips show only
the end state (`capture-ts-BEFORE-chip-wrapping-leave-paper-shows-end-state.png`). The new place
fades with no delay, and `capture.ts` shows it (`capture-ts-*-paper.png`).

Before = `origin/stage` with the new stories; after = this branch. The `Default` story's add key
moved before the chips (a key after the row would jump: only the chips glide), so before and
after of the one-line leave differ in composition.

## Before / after

| Picture | What it shows |
| --- | --- |
| `chip-leave-one-line-{before,after}[-touch]-{paper,dark}.png` | `Chip/Default`: „Schreinerei Huber“ taken away. Before: it fades, then its place closes by width. After: it fades where it stood, under „Seit Oktober“, which glides into its place at once (on a phone, diagonally up from line 2). |
| `chip-leave-diagonal-{before,after}[-touch]-{paper,dark}.png` | `Chip/Wrapping`, three lines: „Dringend“ taken away. Before: at 192ms „Mahnung“ jumps from line 2 to line 1 in one frame, the rest of line 2 jumps left. After: „Mahnung“ glides diagonally up over the others into line 1, „Rechnung“ and „Rückfrage“ glide left. |
| `chip-join-{before,after}[-touch]-{paper,dark}.png` | `Chip/Wrapping`: „Angebot“ joins at the front. Before: every chip below line 1 jumps in one frame (73ms). After: the new chip takes its place at once and seats in; the others glide aside, the last of each line diagonally down into the next, riding over the others. |
| `combobox-leave-diagonal-{before,after}-{paper,dark}.png` | `Combobox multiple/Wrapping`: „Rahmenvertrag“ taken away; „Förderung“ glides up into line 2, the field eases to one line less (`Grow`). |
| `searchdock-leave-{before,after}-{paper,dark}.png` | `SearchDock/Filters`: „Status Offen“ taken away; „Überfällig“ and the words glide into its place. |

## Only after (the cases the brief names)

| Picture | What it shows |
| --- | --- |
| `chip-leave-line-end-after-{paper,dark}.png` | The last chip of line 1 („Elektro“) taken away: „Mahnung“ glides up into its place over the fading chip. |
| `chip-twice-within-100ms-after-{paper,dark}.png` | „Dringend“, then 80ms later „Elektro“ (still gliding): both fade where they were seen, the second where its glide stopped; the rest glide on from where they are, several across lines at once (the 180ms frame is busy). Retaken after the `usePresence` fix: before it, both leavers vanished a frame after the second click, which the earlier strip, taken with held transitions, did not show. |
| `combobox-join-turned-round-after-paper.png` | `Combobox multiple/Open`: „Rahmenvertrag“ chosen, then unchosen 160ms later, as `motion.ts --interrupt` does. The audit flags the input's width jumping; the input draws no box, and nothing on screen jumps. |
| `chip-leave-mid-glide-after-{paper,dark}.png` | A second chip taken away 200ms in, while the row still glides: every glide is taken up from where it stands. |
| `chip-comes-back-after-{paper,dark}.png` | „Dringend“ taken away and added back 90ms later: it fades back in where it stands, „Mahnung“ turns round and glides home. |
| `combobox-last-line-after-{paper,dark}.png` | The only chip of the field's last line taken away: it fades inside the field's clip while the field shrinks. |
| `chip-leave-diagonal-after-reduced-motion-{paper,dark}.png` | Reduced motion: nothing travels; the chips stand in their new places at once and the leaving chip fades under them (100ms). |

## Decisions, in pictures

| Picture | What it shows |
| --- | --- |
| `decision-traveller-dom-order-dips-under.png` | Without the raise, the chip that changes lines is drawn by page order: at 67ms it is under „Rechnung“, at 133ms over „Elektro“ (a flash mid-way). |
| `decision-traveller-rides-over.png` | As built (`wraps`): it rides over the others for its trip and stays readable throughout. Both show the fading chip under the rest. |

## Stills and states

| Picture | What it shows |
| --- | --- |
| `stills-chip-paper-dark.png`, `stills-chip-touch.png` | `Chip/Default` (key before the chips, their first line level with it), `Chip/Wrapping`, `Chip/Flat`; on a phone the chips wrap beside the key. |
| `states-*-{paper,dark}.png` | Rest, hover, keyboard focus and pressed of the chips' keys (Chip, Wrapping, Combobox, SearchDock): unchanged by this work. |
| `capture-ts-chip-wrapping-leave-paper.png`, `capture-ts-combobox-open-join-paper.png` | The repo's own `capture.ts motion` strips of the new leave and of a Combobox join. |

## After the review (fix commit ec4ec522)

| Picture | What it shows |
| --- | --- |
| `chip-leave-last-line-after-{paper,dark}.png` | `Chip/LastLine`: „Stammkunde“, alone on the last line, fades there; the lines above keep their places and the row keeps its height, so the text under it stands still. (The strip tool holds transitions, so it cannot show the release: in real time the text moves up at about 166ms, once the chip is gone.) |
| `combobox-last-line-after-paper.png` | Retaken: „Förderung“, alone on the field's last line, fades there while the field keeps its height; the input glides up into line 2. |
| `combobox-last-chip-placeholder-after-paper.png` | `Combobox multiple/WithValues`, both chips taken away: the last chip fades over the returning placeholder (the input lies under a fading chip), so its word stays readable and the placeholder comes through as it fades. |
