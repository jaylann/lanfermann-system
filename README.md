# #259 pictures: DatabaseView unread records, row actions, item menus

Story `Components/DatabaseViewInbox` (an inbox: sender as title, source select with option icons,
subject, received date). Paper and dark. Desktop 1280 wide at 2x, phone 390x844 touch at 2x.

- `paper|dark-desktop-story-list.png`: the List story. Unread rows have the dot and a medium title; read rows keep the dot's space.
- `paper|dark-desktop-story-choosing.png`: two unread rows chosen. The dot stays beside the checkbox.
- `paper|dark-desktop-story-row-menu-open.png`: a read row's ⋯ menu. Row actions with U/E keys first, then the page's „Quelle öffnen“ and „Link kopieren“, a line, then the view's own entries. Quick keys show while the menu is open.
- `paper|dark-desktop-story-board.png`: the board by source. An unread card's dot hangs in the card's padding (only where unread), so no title is pushed in; read card titles are regular.
- `paper|dark-desktop-list-row-hovered.png`: a row under the pointer. The quick keys stand before ⋯, on the same line as „Öffnen“ and ⋯, and no column moved.
- `paper|dark-desktop-list-quick-key-tooltip.png`: the tooltip on „Archivieren“, with its E key.
- `paper|dark-desktop-list-row-keyboard-focus.png`: keyboard focus on a row shows its quick keys, „Öffnen“ and now also ⋯.
- `paper|dark-desktop-list-row-one-key-hovered.png`: the kept row (one action only) under the pointer. Its ⋯ stands at the same x as every other row's.
- `paper|dark-desktop-list-context-menu-two-chosen.png`: a context menu on one of two chosen rows. „Quelle öffnen“ is left out for several records; the actions and „Link kopieren“ act on both.
- `paper|dark-phone-list.png`: phone list. No quick keys, ⋯ always shown.
- `paper|dark-phone-list-row-menu.png`: phone long press on a row. The row actions are in the menu, with no key caps on touch.
- `paper|dark-phone-board.png`: phone board with unread cards.
- `forced-colors-desktop-story-choosing.png`, `forced-colors-desktop-story-board.png`: Windows contrast theme (`--forced-colors`). The dot is drawn in the text colour beside the checkbox and on the cards.
- `paper|dark-desktop-table.png`: the inbox as #251's table. The dot sits before the title in its own place, and the header's „Titel“ stands over the titles. The grid and the row height are the table's own.
- `paper|dark-desktop-table-row-hovered.png`: a table row under the pointer. The quick keys sit before ⋯ in the last column.
- `paper|dark-desktop-table-row-one-key-hovered.png`: the kept row (one key). Its ⋯ is at the same x as the others.
- `paper|dark-desktop-table-context-menu.png`: a table row's context menu, with the page's entries first.
- `paper|dark-phone-table.png`: the table at phone width. No quick keys; ⋯ is always shown.
