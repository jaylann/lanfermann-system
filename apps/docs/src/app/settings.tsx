"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Form,
  SaveBar,
  SegmentedControl,
  type SegmentedControlOption,
  SelectField,
  TextField,
} from "@lanfermann/ui";
import { useState } from "react";

type Format = "pdf" | "xrechnung" | "zugferd";

type Billing = { business: string; sender: string; reminder: string; format: Format };

/** What the server has stored. */
const STORED: Billing = {
  business: "Bäckerei Kornprobst",
  sender: "rechnung@kornprobst.de",
  reminder: "7",
  format: "pdf",
};

const REMINDERS = [
  { value: "3", label: "Nach 3 Tagen" },
  { value: "7", label: "Nach 7 Tagen" },
  { value: "14", label: "Nach 14 Tagen" },
];

// Segments as data: the control writes them out, and its value has their type.
const FORMATS: readonly SegmentedControlOption<Format>[] = [
  { value: "pdf", label: "PDF" },
  { value: "xrechnung", label: "XRechnung" },
  { value: "zugferd", label: "ZUGFeRD", disabled: true },
];

const KEYS: readonly (keyof Billing)[] = ["business", "sender", "reminder", "format"];

/**
 * The settings of an app, from the built library: a `TextField` stacked and in a row, a
 * `SelectField` in a row, a `SegmentedControl` filled from `items`, the `SaveBar` that shows
 * while the form differs from what is stored, and the `ConfirmDialog` before the one action that
 * cannot be taken back. A client component: the form holds what is typed, and both the bar and
 * the question take functions.
 *
 * The bar is the last thing in the form, so its Save submits it. It is `sticky` at the form's
 * foot and takes no room while nothing has changed: it never covers the page.
 */
export function Settings({ ground }: { ground: string }) {
  const [stored, setStored] = useState(STORED);
  const [draft, setDraft] = useState(STORED);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const dirty = KEYS.some((key) => draft[key] !== stored[key]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Rechnungen.</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <Form
          onFormSubmit={() => {
            setSaving(true);
            // Stands in for the server.
            setTimeout(() => {
              setStored(draft);
              setSaving(false);
            }, 600);
          }}
        >
          <TextField
            name="betrieb"
            label="Name auf der Rechnung"
            required
            requiredMessage="Bitte geben Sie einen Namen ein."
            value={draft.business}
            onValueChange={(business) => setDraft((now) => ({ ...now, business }))}
          />
          <TextField
            name="absender"
            type="email"
            label="Absender der Rechnungen"
            description="An diese Adresse gehen auch die Antworten."
            layout="inline"
            controlClassName="w-56"
            spellCheck={false}
            value={draft.sender}
            onValueChange={(sender) => setDraft((now) => ({ ...now, sender }))}
          />
          <SelectField
            name="erinnerung"
            label="Zahlungserinnerung"
            items={REMINDERS}
            layout="inline"
            controlClassName="w-56"
            value={draft.reminder}
            onValueChange={(reminder) =>
              setDraft((now) => ({ ...now, reminder: reminder ?? stored.reminder }))
            }
          />
          <SegmentedControl
            aria-label={`Format der Rechnung (${ground})`}
            className="self-start"
            items={FORMATS}
            value={draft.format}
            onValueChange={(format) => setDraft((now) => ({ ...now, format }))}
          />
          <SaveBar dirty={dirty} pending={saving} onDiscard={() => setDraft(stored)} />
        </Form>

        <Button variant="danger" className="self-start" onClick={() => setAsking(true)}>
          Betrieb löschen
        </Button>
        <ConfirmDialog
          open={asking}
          title="Betrieb endgültig löschen?"
          description="Die Angebote und Rechnungen der Bäckerei Kornprobst gehen verloren. Das lässt sich nicht rückgängig machen."
          action="Endgültig löschen"
          pending={deleting}
          onAction={() => {
            setDeleting(true);
            // Stands in for the server; the question closes once it has answered.
            setTimeout(() => {
              setDeleting(false);
              setAsking(false);
            }, 600);
          }}
          onCancel={() => setAsking(false)}
        />
      </CardContent>
    </Card>
  );
}
