import "./story-decisions.css";

import type { ComponentProps, ReactNode } from "react";

import { Badge } from "@/components/badge/badge";
import { Ground } from "@/components/ground/ground";
import { cn } from "@/lib/cn";

/**
 * The frame of a pick on `Review/Decisions (5 Dec)`: every option of one open look side by side,
 * at real size, each named by its letter, the recommended one marked, and each drawn in the
 * scopes the question needs (light and dark mode, or the two contrast themes of forced colours).
 *
 * Options are drawn by the story, never by changing a component: each cell carries
 * `data-option="<letter>"` inside `data-decision="<slug>"`, and the board's stylesheet keys its
 * overrides off the two (`[data-decision="x"] [data-option="b"] …`), or the cell passes the
 * props the component already has.
 */

export type OptionLetter = "A" | "B" | "C" | "D";

export type DecisionOption = {
  /** The letter Justin answers with. */
  letter: OptionLetter;
  /** Two to four German words: what the option is. */
  name: string;
  /** One German line: what it does and what changes. */
  note: string;
  /** The option the session recommends. Exactly one per board. */
  recommended?: boolean;
};

/**
 * Where a cell is drawn. `light` and `dark` are Paper in the page's two modes, fixed whatever the
 * toolbar says. `forced-dark` and `forced-light` are forced colours as Chromium's emulation draws
 * them (the Windows contrast themes Black and White): see `ForcedScope`.
 */
export type DecisionScope = "light" | "dark" | "forced-dark" | "forced-light";

const scopeLabels: Record<DecisionScope, string> = {
  light: "Hell",
  dark: "Dunkel",
  "forced-dark": "Kontrast dunkel",
  "forced-light": "Kontrast hell",
};

export type DecisionCell = {
  option: DecisionOption;
  scope: DecisionScope;
  /** Unique per cell: for ids and for names that must not repeat (landmarks, fields). */
  id: string;
  /** Unique per cell, in words: append it to an accessible name („Suche, B dunkel“). */
  label: string;
};

export type DecisionBoardProps = {
  /** A slug for the stylesheet: `data-decision` on the board. */
  decision: string;
  /** Where the question was asked: „kit#192“, „kit#186 (PR)“. */
  source: string;
  /** The question, one German sentence. */
  question: string;
  /** Under the question: what to look at, one or two German sentences. */
  hint?: string;
  options: DecisionOption[];
  /** The scopes each option is drawn in, one below the other. Default: light and dark. */
  scopes?: DecisionScope[];
  /**
   * The width of one option's column, for parts shown at a real size (a 390px phone). Default:
   * the columns share the row.
   */
  columnWidth?: string;
  /** Classes for every cell, e.g. its padding or a fixed height. Default `p-6`. */
  cellClassName?: string;
  /** Above the columns: a key that plays the motion in every cell at once. */
  toolbar?: ReactNode;
  children: (cell: DecisionCell) => ReactNode;
};

export function DecisionBoard({
  decision,
  source,
  question,
  hint,
  options,
  scopes = ["light", "dark"],
  columnWidth,
  cellClassName = "p-6",
  toolbar,
  children,
}: DecisionBoardProps) {
  return (
    <div data-decision={decision} className="flex w-full flex-col gap-6 text-fg-body">
      <header className="flex max-w-[48rem] flex-col gap-1">
        <p className="text-sm text-fg-muted">{source}</p>
        <h2 className="text-xl font-medium text-pretty text-fg">{question}</h2>
        {hint ? <p className="text-sm text-pretty text-fg-muted">{hint}</p> : null}
      </header>
      {toolbar}
      {/* One column per option. The columns wrap on a narrow window; on one line they share
          their rows (subgrid), so a cell stands level with the same cell of every option even
          when one note runs to a third line. */}
      <div
        className="grid gap-x-6 gap-y-3"
        style={{
          gridTemplateColumns: columnWidth
            ? `repeat(auto-fit, ${columnWidth})`
            : "repeat(auto-fit, minmax(min(100%, 18rem), 1fr))",
        }}
      >
        {options.map((option) => (
          <div
            key={option.letter}
            className="grid min-w-0 grid-rows-subgrid gap-y-3"
            style={{ gridRow: `span ${scopes.length + 1}` }}
          >
            <div className="flex flex-col gap-1 pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-control font-medium text-fg">
                  {option.letter} · {option.name}
                </h3>
                {option.recommended ? <Badge tone="success">Empfohlen</Badge> : null}
              </div>
              <p className="text-sm text-pretty text-fg-muted">{option.note}</p>
            </div>
            {scopes.map((scope) => {
              const id = `${decision}-${option.letter.toLowerCase()}-${scope}`;
              const label = `${option.letter} ${scopeLabels[scope].toLowerCase()}`;
              return (
                <figure key={scope} className="m-0 grid grid-rows-[1fr_auto] gap-1.5">
                  <Scope
                    scope={scope}
                    data-option={option.letter.toLowerCase()}
                    className={cn("rounded-xl border border-hairline", cellClassName)}
                  >
                    {children({ option, scope, id, label })}
                  </Scope>
                  <figcaption className="text-sm text-fg-muted">{scopeLabels[scope]}</figcaption>
                </figure>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

type ScopeProps = ComponentProps<"div"> & { scope: DecisionScope };

/** A cell's ground: Paper fixed in one mode, or a forced-colours emulation. */
function Scope({ scope, className, ...props }: ScopeProps) {
  if (scope === "forced-dark" || scope === "forced-light") {
    return (
      <ForcedScope
        palette={scope === "forced-dark" ? "dark" : "light"}
        className={className}
        {...props}
      />
    );
  }
  return (
    <Ground
      ground="paper"
      mode={scope}
      className={cn("bg-ground text-fg-body", className)}
      {...props}
    />
  );
}

export type ForcedScopeProps = ComponentProps<"div"> & {
  /** Black (dark) or White (light): what Chromium draws with `prefers-color-scheme` dark or light. */
  palette: "dark" | "light";
};

/**
 * Forced colours, drawn without them: a Mac or a phone has no contrast theme, so the cell paints
 * what Chromium's emulation (DevTools, Rendering, `forced-colors: active`) paints, in the same
 * system colours, measured from it: Canvas, CanvasText, LinkText, GrayText, Highlight,
 * ButtonBorder. Inside it every author colour of the kit is replaced as the browser would
 * replace it: text in CanvasText, links in LinkText, backgrounds in Canvas (their alpha kept),
 * borders and outlines in CanvasText, no shadow and no gradient. SVG fills and strokes stay, as
 * in Chromium.
 *
 * An option draws its marks with the `--fc-*` colours (`--fc-canvas`, `--fc-text`, `--fc-gray`,
 * `--fc-highlight`, `--fc-highlight-text`, `--fc-link`, `--fc-button-border`), which win over
 * the replacement. With forced colours really on (Windows, or the emulation), the same
 * properties are the system colours themselves and the replacement stands down, so the board
 * shows the options in the real thing too.
 */
export function ForcedScope({ palette, className, ...props }: ForcedScopeProps) {
  return (
    <Ground
      ground="paper"
      mode={palette}
      data-forced-emulation={palette}
      className={className}
      {...props}
    />
  );
}
