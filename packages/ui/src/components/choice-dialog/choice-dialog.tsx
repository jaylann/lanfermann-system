"use client";

import { type ComponentProps, type ReactNode, useRef } from "react";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/alert-dialog/alert-dialog";
import { Button } from "@/components/button/button";
import { useLocale } from "@/locale/locale";

/** How a `ChoiceDialog` was answered: one of the two ways on, or `null` for the cancel. */
export type ChoiceDialogAnswer = "primary" | "secondary" | null;

export type ChoiceDialogProps = {
  /** Whether it shows. The page keeps it, and closes it in `onAnswer`. */
  open: boolean;
  /** The question: what is about to happen ("Bild vom CDN nehmen?"). */
  title: ReactNode;
  /** What each way on means for what depends on it. */
  description: ReactNode;
  /** The usual way on, worded as what it does ("Links archivieren und entfernen"). */
  primary: string;
  /** The other way on ("Entfernen, Links behalten"). */
  secondary: string;
  /** The way back, which changes nothing. "Abbrechen" by default. */
  cancel?: string;
  /**
   * Hears the answer: `"primary"`, `"secondary"`, or `null` for the cancel key and Escape. The
   * dialog does not close itself; set `open` to false here.
   */
  onAnswer: (answer: ChoiceDialogAnswer) => void;
  /**
   * Where the focus goes once the dialog has closed: a ref, or a function asked at that moment,
   * as `DialogContent` takes it. Back to what opened it by default. Name it when that key goes
   * with the answer, as the key of a deleted row does, or the focus falls to the page: return
   * the next row's key, and `true` (what opened it) where nothing was deleted.
   */
  finalFocus?: ComponentProps<typeof AlertDialogContent>["finalFocus"];
};

/**
 * A question with two ways on and a way back, for the moment before something goes that other
 * things hang on: a file with short links to it goes to the trash, and the links can go with it
 * or stay. It is an `AlertDialog`, so it wants an answer: no close button, and a click beside it
 * does not dismiss it. The three answers stand one under the other, the usual one first, so a
 * long answer never wraps on its own into a second row; the focus opens on the cancel, which
 * changes nothing.
 *
 * Word the title as the question and each answer as what it does, never "Ja" and "Nein". For a
 * plain yes or no before an action, ask with a `ConfirmDialog` instead.
 */
export function ChoiceDialog({
  open,
  title,
  description,
  primary,
  secondary,
  cancel,
  onAnswer,
  finalFocus,
}: ChoiceDialogProps) {
  const { messages } = useLocale();
  // It opens on the answer that changes nothing, as an `AlertDialog` does, though that one stands
  // last here.
  const harmless = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onAnswer(null);
      }}
    >
      <AlertDialogContent initialFocus={harmless} finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col items-stretch">
          <Button variant="primary" onClick={() => onAnswer("primary")}>
            {primary}
          </Button>
          <Button variant="secondary" onClick={() => onAnswer("secondary")}>
            {secondary}
          </Button>
          <AlertDialogClose ref={harmless} render={<Button variant="quiet" />}>
            {cancel ?? messages.choiceDialog.cancel}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
