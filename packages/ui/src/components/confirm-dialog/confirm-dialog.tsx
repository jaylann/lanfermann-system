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

export type ConfirmDialogProps = {
  /** Whether it shows. The page keeps it, and closes it in `onAction` and in `onCancel`. */
  open: boolean;
  /** The question: what is about to happen („Datei endgültig löschen?“). */
  title: ReactNode;
  /** What is lost with it, and that it cannot be undone. */
  description: ReactNode;
  /** The action, worded as what it does („Endgültig löschen“), never „Ja“ or „OK“. */
  action: string;
  /** The way back, which changes nothing. „Abbrechen“ by default. */
  cancel?: string;
  /**
   * The action is under way: its key shows a spinner and takes no second press, the way back is
   * off, and Escape does not close the dialog. Both keys keep their places.
   */
  pending?: boolean;
  /**
   * Takes the action. The dialog does not close itself: set `open` to false here, at once, or
   * once the action is done, with `pending` on meanwhile.
   */
  onAction: () => void;
  /**
   * Hears the cancel key and Escape, but not while `pending`: an action under way is not left
   * behind. The dialog does not close itself; set `open` to false here.
   */
  onCancel: () => void;
  /**
   * Where the focus goes once the dialog has closed: a ref, or a function asked at that moment,
   * as `DialogContent` takes it. Back to what opened it by default. Name it when that key goes
   * with the action, as the key of a deleted row does, or the focus falls to the page: return
   * the next row's key, and `true` (what opened it) where nothing was deleted.
   */
  finalFocus?: ComponentProps<typeof AlertDialogContent>["finalFocus"];
  /**
   * What stands between the description and the keys: why the action failed, as an `Alert`
   * (`tone="danger"`, `role="alert"`, so it is heard as it appears). Leave it out otherwise.
   */
  children?: ReactNode;
};

/**
 * A question before an action that cannot be taken back: a file deleted for good, a rule that
 * goes, what is there replaced. It is an `AlertDialog`, so it wants an answer: no close button,
 * and a click beside it does not dismiss it. The way back and the action stand side by side,
 * the action last as a danger key, and the focus opens on the way back, which changes nothing.
 * For an action with two ways on, ask with a `ChoiceDialog`.
 *
 * Word the title as the question and the action as what it does, and say in the description
 * what is lost. A page that waits for the action keeps the dialog open with `pending` on, and
 * puts why it failed into the dialog as its `children`, so the action can be tried again.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  action,
  cancel,
  pending = false,
  onAction,
  onCancel,
  finalFocus,
  children,
}: ConfirmDialogProps) {
  const { messages } = useLocale();
  // It opens on the answer that changes nothing, as an `AlertDialog` does.
  const harmless = useRef<HTMLButtonElement>(null);
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next, details) => {
        if (next) return;
        // Escape or the way back while the action runs: refused, so nothing is left half done.
        if (pending) {
          details.cancel();
          return;
        }
        onCancel();
      }}
    >
      <AlertDialogContent initialFocus={harmless} finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          {/* Off while the action runs, but still focusable: the keys do not change places. */}
          <AlertDialogClose
            ref={harmless}
            render={<Button variant="secondary" disabled={pending} focusableWhenDisabled />}
          >
            {cancel ?? messages.confirmDialog.cancel}
          </AlertDialogClose>
          {/* Not a close: the page closes the dialog once the action is done. */}
          <Button variant="danger" loading={pending} onClick={onAction}>
            {action}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
