# #252 Open key at the title cell's end edge

Desktop 1290 wide, phone 390x844 (touch, coarse pointer). `OpenKeyLine` story unless "grouped" (the `List` story).

- paper-desktop-short-title-hover.png — „Regal“ hovered: „Öffnen“ at the title cell's end (x=754).
- paper-desktop-long-title-hover.png — long title hovered: it ends in an ellipsis before „Öffnen“, same x=754; the other long title, not hovered, uses the whole cell.
- paper-desktop-grouped-hover.png — grouped list, first row hovered: the key at the cell's end.
- paper-desktop-keyboard-focus.png — a row reached with the arrow keys (focus ring): the key shows there too.
- dark-desktop-short-title-hover.png, dark-desktop-long-title-hover.png, dark-desktop-grouped-hover.png — the same in dark mode.
- paper-phone-*-hover.png, dark-phone-*-hover.png — on a phone the key is never shown (row tapped/held: nothing; checked `isVisible() === false` for all three).
