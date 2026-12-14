# #275 IconTile raised (Components/IconTile)

Rows on the Variants board: Flach (flat, unchanged), Erhaben (`variant="raised"`: `bg-raised depth-raised`), and Plug (the open pick: the same face with `depth-plug`, without the ambient shadow). Columns are md (40px) and sm (36px).

- `sheet-desktop-all-stories.png`: Default, Sizes (flat, unchanged) and Variants on paper, tint, dark and Indigo.
- `sheet-phone-all-stories.png`: the same with `--touch` (390px wide).
- `sheet-desktop-variants-four-grounds.png`: the Variants board on all four grounds side by side.
- `<ground>-desktop-variants.png`: one per ground (paper, tint, dark, indigo), at 1x.
- `<ground>-phone-variants.png`: the same at phone width.
- `paper-3x-variants.png`, `dark-3x-variants.png`: magnified edge, gloss and shadow.
- `forced-light-variants.png`, `forced-dark-variants.png`: forced colours. Flat keeps its CanvasText border; raised and plug keep their ButtonBorder outline.
- `compare-raised-vs-plug-3x.png`: the first plug comparison, at 3x on four grounds (the same rows as the board now shows).

Flat (Default, Sizes), EmptyMedia (components-empty) and the accordion's tiles match their baselines unchanged.
