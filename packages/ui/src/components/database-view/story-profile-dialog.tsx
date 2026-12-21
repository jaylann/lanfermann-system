/**
 * The page's own dialog that makes an agent's profile, as the hub's would: a name and a model,
 * opened by the view's „Neues Profil“ (`onCreate`). Story code only; not exported.
 */
import { Button } from "@/components/button/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/dialog/dialog";
import { Form } from "@/components/form/form";
import { SelectField } from "@/components/select-field/select-field";
import { TextField } from "@/components/text-field/text-field";

import type { DatabaseNewStart } from "./new-record";
import { PROFILE_MODEL } from "./story-agents";
import type { DatabaseItem } from "./types";

const MODELS = PROFILE_MODEL.type === "select" ? PROFILE_MODEL.options : [];

/** Puts a record where the view said it would stand: after `after`, else before `before`. */
export function placed(
  items: readonly DatabaseItem[],
  item: DatabaseItem,
  start: DatabaseNewStart,
): DatabaseItem[] {
  const next = [...items];
  const { after, before } = start.place;
  const at =
    after !== null
      ? next.findIndex((other) => other.id === after) + 1
      : before !== null
        ? next.findIndex((other) => other.id === before)
        : next.length;
  next.splice(at < 0 ? next.length : at, 0, item);
  return next;
}

/**
 * „Neues Profil“: open while `start` is given, with the model of the group it was started in.
 * `onMade` gets the profile, with the values the view handed over.
 */
export function ProfileDialog({
  start,
  serial,
  onClose,
  onMade,
}: {
  start: DatabaseNewStart | null;
  /** How many were made so far: the next one's id, and a new form for each. */
  serial: number;
  onClose: () => void;
  onMade: (item: DatabaseItem, start: DatabaseNewStart) => void;
}) {
  const model = start?.values.modell;
  return (
    <Dialog
      open={start !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <Form<{ name: string; modell: string }>
          key={serial}
          className="contents"
          onFormSubmit={({ name, modell }) => {
            if (!start) return;
            onMade(
              {
                id: `neu-${serial + 1}`,
                title: name.trim(),
                values: { ...start.values, modell, werkzeuge: [], geaendert: "2026-12-21" },
              },
              start,
            );
          }}
        >
          <DialogHeader>
            <DialogTitle>Neues Profil</DialogTitle>
            <DialogDescription>
              Ein Profil sagt dem Agenten, mit welchem Modell er arbeitet. Werkzeuge kommen danach
              dazu.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <TextField name="name" label="Name" placeholder="Etwa „Belege prüfen“" required />
            <SelectField
              name="modell"
              label="Modell"
              items={MODELS.map((option) => ({ value: option.id, label: option.label }))}
              defaultValue={typeof model === "string" ? model : "schnell"}
              modal={false}
            />
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="quiet" />}>Abbrechen</DialogClose>
            <Button type="submit" variant="primary">
              Profil anlegen
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
