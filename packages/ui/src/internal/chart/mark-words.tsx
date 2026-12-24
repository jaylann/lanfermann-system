import { Fragment, type ReactNode } from "react";

/**
 * What happened as a readout and a list write it: its name, and after it, quieter, what else is said
 * of it (its kind, when it was), each after a point. A point stands on the line of what it follows,
 * so that no line begins with one where the words wrap.
 */
export function MarkWords({
  label,
  also,
}: {
  label: ReactNode;
  also: readonly (string | null | undefined)[];
}) {
  const said = also.filter((word) => word != null && word !== "");
  return (
    <>
      {label}
      {said.length > 0 && <span className="text-fg-muted">{"\u00a0·"}</span>}
      {said.map((word, index) => (
        <Fragment key={index}>
          {" "}
          <span className="whitespace-nowrap text-fg-muted">
            {word}
            {index < said.length - 1 && " ·"}
          </span>
        </Fragment>
      ))}
    </>
  );
}
