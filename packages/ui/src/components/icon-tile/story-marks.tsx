import type { ReactNode } from "react";

/*
 * Stand-ins for other companies' logos in the stories: made-up providers, each a plain mark in a
 * colour of its own, drawn on a 14px grid as a logo file would be. No real company's mark.
 */

export type StoryProvider = "lumen" | "stimmwerk" | "postfach" | "suchindex";

export const STORY_PROVIDERS: ReadonlyArray<{ id: StoryProvider; name: string; line: string }> = [
  { id: "lumen", name: "Lumen KI", line: "Texte und Bilder" },
  { id: "stimmwerk", name: "Stimmwerk", line: "Sprachausgabe" },
  { id: "postfach", name: "Postfach Eins", line: "E-Mail-Versand" },
  { id: "suchindex", name: "Suchindex", line: "Suchanfragen" },
];

const shapes: Record<StoryProvider, ReactNode> = {
  // A four-pointed star.
  lumen: <path d="M7 0l1.9 5.1L14 7l-5.1 1.9L7 14l-1.9-5.1L0 7l5.1-1.9z" fill="#2f7de1" />,
  // Five bars of a sound.
  stimmwerk: (
    <g fill="#12805c">
      <rect x="0.5" y="5" width="2" height="4" rx="1" />
      <rect x="3.5" y="2" width="2" height="10" rx="1" />
      <rect x="6.5" y="0" width="2" height="14" rx="1" />
      <rect x="9.5" y="3" width="2" height="8" rx="1" />
      <rect x="12" y="5.5" width="1.5" height="3" rx="0.75" />
    </g>
  ),
  // An envelope.
  postfach: (
    <>
      <rect x="0" y="2" width="14" height="10" rx="2" fill="#d9480f" />
      <path d="M1.5 4.5L7 8.5l5.5-4" fill="none" stroke="#fff" strokeWidth="1.5" />
    </>
  ),
  // A lens.
  suchindex: (
    <>
      <circle cx="6" cy="6" r="4.5" fill="none" stroke="#b02a8f" strokeWidth="2.5" />
      <path d="M9.5 9.5l3.5 3.5" stroke="#b02a8f" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
};

/** A made-up provider's logo in its own colours, 14px unless something sizes it. */
export function StoryLogo({ provider }: { provider: StoryProvider }) {
  return (
    <svg viewBox="0 0 14 14" width={14} height={14} data-logo={provider}>
      {shapes[provider]}
    </svg>
  );
}
