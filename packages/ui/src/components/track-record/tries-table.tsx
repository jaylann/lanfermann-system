import { memo } from "react";

import { type Figure, leftOut, toldOf } from "./figure";
import { type JudgedKind, placed } from "./judge";

/** Every try in words, for assistive tech. */
export const TriesTable = memo(function TriesTable({
  label,
  figure,
}: {
  label: string;
  figure: Figure;
}) {
  const { words, layout, count, date, amount, sum } = figure;
  const summary = (judged: JudgedKind) => {
    const told =
      judged.judged > 0
        ? `${words.worked} ${count(judged.worked)} ${words.of(count(judged.judged))}`
        : judged.tries.length === 0
          ? words.never
          : undefined;
    return [
      told,
      ...leftOut(judged, figure).map(({ text }) => text),
      judged.sure ? undefined : words.unjudged,
    ]
      .filter(Boolean)
      .join(", ");
  };
  return (
    // Hidden by a box around it: Safari draws a table's caption outside a hidden table.
    <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{words.tried}</th>
            <th scope="col">{words.date}</th>
            <th scope="col">{words.value}</th>
            <th scope="col">{words.outcome}</th>
          </tr>
        </thead>
        {layout.rows.map(({ judged }) => (
          <tbody key={judged.key}>
            <tr>
              <th scope="rowgroup" colSpan={4}>
                {judged.kind.name}: {summary(judged)}
                {sum(judged) !== undefined && `. ${words.sum} ${sum(judged)}`}
              </th>
            </tr>
            {judged.tries.map((one) => (
              <tr key={one.key}>
                <th scope="row">{one.tried.name}</th>
                <td>{date(one)}</td>
                <td>{placed(one) && amount(one)}</td>
                <td>{toldOf(one, figure)}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
});
