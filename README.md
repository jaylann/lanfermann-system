# 313-drop-blink: a dropped DatabaseView card blinks after it lands (issue #313)

Frame strips taken with real pointer input (Playwright `page.mouse`, or CDP touch events with a
long press on the phone width) in Playwright's Chromium against the built Storybook (`Board`,
`Refused` stories), recorded by CDP screencast. Each tile is a painted frame; the label is the
time from the frame in which the carried copy is gone. `before` is stage (45b5d630), `after` is
branch `ob/313-drop-blink`.

| File | What it shows |
| --- | --- |
| `drop-across-wide-paper-before.png` | a3 dropped above a7 (other column), 1290 wide, paper: the place is empty at +26 ms, the card fades in over about 150 ms |
| `drop-across-wide-paper-after.png` | the same with the fix: the card stands at full opacity from the frame the copy goes; its hover highlight eases in after |
| `drop-across-wide-dark-before.png` / `-after.png` | the same in dark mode |
| `drop-within-wide-paper-before.png` / `-after.png` | a3 moved down its own column (the card keeps its element) |
| `drop-within-phone390-finger-paper-before.png` / `-after.png` | 390 wide, a finger: long press, carry down the column, let go |
| `drop-within-phone390-finger-dark-before.png` / `-after.png` | the same in dark mode (the dark hole is plainest here) |
| `drop-stack-wide-paper-before.png` | a11 and a8 chosen, a11 grabbed, dropped above a13: both places empty during the flight, the copy (a11's face) lands on a8's place, then both fade in |
| `drop-stack-wide-paper-after.png` | the same with the fix: a8 stands in its place from the release, the stack flies onto a11's place, a11 shows at once |
| `drop-home-wide-paper-before.png` / `-after.png` | a3 let go where it stood (goes home): blink before, none after |
| `drop-home-wide-paper-reduced-motion-before.png` / `-after.png` | the same with reduced motion: a 100 ms fade from nothing before, at once after |
| `drop-across-wide-paper-reduced-motion-after.png` | reduced motion, other column, with the fix: copy goes, card stands there |
| `drop-refused-save-wide-paper-before.png` | `Refused` story (the page refuses the save 150 ms later), top-left of the window: the copy flies into the window's corner and waits there while the card pops up at home |
| `drop-refused-save-wide-paper-after.png` | the same with the fix: the copy turns round and lands on the card where it is drawn anew |
| `frames/before/*.txt`, `frames/after/*.txt` | per animation frame from just before the release: the card's computed opacity, its node and column, its opacity transition, and the copy (translate, scale, shadow, lower copies). First line: summary |
| `frames/drop.mjs` | the script that took all of the above |
| `motion/board-{before,after}[-reduce,-interrupt].{md,txt,json}` | `scripts/visual/motion.ts --only components-databaseview--board`: the board's declared motions (point, choose, menu, join, switch). The drop is not one of them (the tool has no drag), so these are unchanged by the fix; flags identical before and after |
