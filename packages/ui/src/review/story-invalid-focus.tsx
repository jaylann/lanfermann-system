import { Field, FieldError, FieldLabel } from "@/components/field/field";
import { Input } from "@/components/input/input";

import { DecisionBoard, type DecisionOption } from "./story-decision-board";

import "./story-invalid-focus.css";

/**
 * kit#192: an invalid field wears its danger edge and halo at rest, and nothing is added with the
 * keyboard's focus. The three candidates of the issue, each a change of `--shadow-field-invalid`
 * and a new focus shadow in `depth.css` alone; drawn here by `story-invalid-focus.css`.
 */
const options: DecisionOption[] = [
  {
    letter: "A",
    name: "Halo mit dem Fokus",
    note: "In Ruhe nur die rote Kante; der Halo kommt mit dem Fokus, wie der indigofarbene. Ändert das Bild jedes ungültigen Felds in Ruhe.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Halo wird kräftiger",
    note: "In Ruhe wie heute; mit dem Fokus wird die Kante 2 px breit und der Halo doppelt so kräftig.",
  },
  {
    letter: "C",
    name: "Fokus bleibt Indigo",
    note: "Mit dem Fokus wird der Halo indigo, die Kante bleibt rot: der Fokus sieht in jedem Feld gleich aus.",
  },
];

function Cell() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-fg-muted">In Ruhe</p>
        <Field invalid>
          <FieldLabel>E-Mail-Adresse</FieldLabel>
          <Input type="email" defaultValue="max@schreinerei" />
          <FieldError match>Die E-Mail-Adresse ist unvollständig.</FieldError>
        </Field>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-fg-muted">Mit dem Fokus der Tastatur</p>
        <Field invalid>
          <FieldLabel>IBAN</FieldLabel>
          <Input defaultValue="DE89 3704 0044 0532 01" data-review-focus="" />
          <FieldError match>Die IBAN ist zu kurz: Es fehlen 2 Ziffern.</FieldError>
        </Field>
      </div>
    </div>
  );
}

export function InvalidFocusBoard() {
  return (
    <DecisionBoard
      decision="invalid-focus"
      source="kit#192"
      question="Wie zeigt ein ungültiges Feld, dass es den Fokus der Tastatur hat?"
      hint="Das zweite Feld jeder Spalte ist mit dem Fokus gezeichnet. Mit Tab durch die Felder gehen zeigt dasselbe am echten Fokus."
      options={options}
    >
      {() => <Cell />}
    </DecisionBoard>
  );
}

export const invalidFocusParameters = {
  layout: "padded",
  visual: { viewport: { width: 1290, height: 900 }, grounds: ["paper"] },
};
