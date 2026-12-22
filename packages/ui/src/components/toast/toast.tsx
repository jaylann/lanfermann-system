"use client";

import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import { type ReactNode, useLayoutEffect } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { Spinner } from "@/components/spinner/spinner";
import { CloseGlyph } from "@/internal/glyphs";
import { statusIcons, statusIconTone, type StatusTone } from "@/internal/status-icon";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { placeToasts } from "./toaster-surface";

/** The one stack of the app. `toast()` adds to it from anywhere, also from outside React. */
export const toastManager = ToastPrimitive.createToastManager();

export type ToastTone = "neutral" | "info" | "success" | "warning" | "danger";

export type ToastOptions = {
  /** What happened, as a short sentence ("Angebot gesendet."). */
  title: ReactNode;
  /** One more line, if the title does not say enough. */
  description?: ReactNode;
  /** Adds the status icon. The words still carry the message. */
  tone?: ToastTone;
  /** One action, usually the way back ("Rückgängig"). Taken, it closes the toast. */
  action?: { label: ReactNode; onClick: () => void };
  /** Milliseconds until it leaves by itself; 0 keeps it until dismissed. */
  timeout?: number;
  /** Reuse an id to update a toast in place instead of adding one. */
  id?: string;
};

function show(options: ToastOptions | string): string {
  const { title, description, tone, action, timeout, id } =
    typeof options === "string" ? ({ title: options } satisfies ToastOptions) : options;
  const shown: string = toastManager.add({
    id,
    title,
    description,
    type: tone,
    timeout,
    // A failure interrupts the screen reader; everything else waits its turn.
    priority: tone === "danger" ? "high" : "low",
    actionProps: action
      ? {
          children: action.label,
          onClick: () => {
            // The action answers the toast. Left standing, it would still say what is no
            // longer so and offer the same way back a second time. It leaves first, so an
            // action that shows a toast under the same id gets a new one.
            toastManager.close(shown);
            action.onClick();
          },
        }
      : undefined,
  });
  return shown;
}

/**
 * Confirms what just happened, in the system's own voice: `toast("Entwurf gespeichert.")` or
 * `toast({ title, description, tone, action })`. It returns the toast's id.
 *
 * A toast leaves by itself, so it never carries anything a person must read or act on: that
 * belongs on the page (an `Alert`) or in a dialog. Render one `<Toaster />` near the app root.
 */
export const toast = Object.assign(show, {
  /** Closes one toast, or all of them without an id. */
  dismiss: (id?: string) => toastManager.close(id),
  /**
   * Follows a promise through loading, success and error in one toast:
   * `toast.promise(send(), { loading: "Wird gesendet …", success: "Gesendet.", error: "…" })`.
   */
  promise: toastManager.promise,
});

// Base UI's `promise` reports "loading", "success" and "error"; "error" is our "danger".
function ToneIcon({ type }: { type: string | undefined }) {
  if (type === "loading") return <Spinner className="mt-[3px] text-fg-muted" />;
  const tone: StatusTone | undefined =
    type === "error" ? "danger" : type === "neutral" ? undefined : (type as StatusTone);
  if (!tone || !(tone in statusIcons)) return null;
  return <Icon icon={statusIcons[tone]} size={18} className={cn("mt-0.5", statusIconTone[tone])} />;
}

function ToastList({ closeLabel }: { closeLabel: string }) {
  const { toasts } = ToastPrimitive.useToastManager();
  const some = toasts.length > 0;
  useLayoutEffect(() => (some ? placeToasts() : undefined), [some]);
  return toasts.map((item) => (
    <ToastPrimitive.Root
      key={item.id}
      toast={item}
      data-slot="toast"
      // The system's own voice: a toast speaks on Ink, on every ground.
      data-theme="ink"
      // Base UI closes the toast that holds the focus. The key goes no further, or it would
      // close the sheet the toast stands over as well.
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
      className="toast-stack rounded-xl bg-sheet text-fg depth-floating focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <ToastPrimitive.Content
        data-slot="toast-content"
        className="flex items-start gap-3 overflow-hidden py-3 pr-2.5 pl-3.5 transition-opacity spring-snap data-behind:opacity-0 data-expanded:opacity-100"
      >
        <ToneIcon type={item.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-px">
          {item.title && (
            <ToastPrimitive.Title
              data-slot="toast-title"
              className="text-control font-semibold text-fg"
            />
          )}
          {item.description && (
            <ToastPrimitive.Description
              data-slot="toast-description"
              className="text-sm text-fg-body"
            />
          )}
        </div>
        {item.actionProps && (
          // The keys stand in the middle of the toast's height, whether it has one line or two;
          // the tone's icon stays with the title.
          <ToastPrimitive.Action
            data-slot="toast-action"
            className="self-center"
            render={<Button size="sm" />}
          />
        )}
        <ToastPrimitive.Close
          data-slot="toast-close"
          render={
            <Button
              iconOnly
              size="sm"
              variant="quiet"
              aria-label={closeLabel}
              className="self-center text-fg-muted"
            />
          }
        >
          <CloseGlyph />
        </ToastPrimitive.Close>
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  ));
}

export type ToasterProps = {
  /** How many toasts show at once; older ones wait behind. */
  limit?: number;
  /** Milliseconds a toast stays unless it sets its own `timeout`. */
  timeout?: number;
  /** The accessible name of each toast's close button. */
  closeLabel?: string;
  /** The accessible name of the stack, the landmark F6 jumps to. */
  label?: string;
};

/**
 * Where toasts appear: bottom right, newest in front, older ones peeking out behind it. Hovering
 * or focusing the stack (F6 jumps to it) spreads it into a list and holds the timers. A toast can
 * be swiped away to the right or downwards.
 *
 * The stack stands clear of what is docked at the window's foot: an `ActionBar` lifts it by
 * itself, and a page's own docked part (a composer) does with `useToasterLift`. Over an open
 * `Drawer`, `Dialog` or `AlertDialog` it lies on top and stands above the sheet, or above the
 * sheet's footer where the window has no room over it: a toast may answer a key of the sheet.
 * Keys of a sheet that must stay free go in its footer (a `SaveBar` or an `ActionBar` in it counts
 * as well): without one, the toast lies over what stands at the foot of a sheet as tall as the
 * window, or of one from the bottom with no room for the toast above it.
 */
export function Toaster({ limit = 3, timeout = 5000, closeLabel, label }: ToasterProps) {
  const { messages } = useLocale();
  return (
    <ToastPrimitive.Provider toastManager={toastManager} limit={limit} timeout={timeout}>
      <ToastPrimitive.Portal>
        <ToastPrimitive.Viewport
          data-slot="toast-viewport"
          aria-label={label ?? messages.toast.label}
          className={cn(
            // On the layer of all that opens, so a menu opened later lies over it. Over a sheet it
            // may answer it lies on top, still under what a hand carries (`z-60`).
            // On a phone the stack keeps clear of the home indicator and the rounded corners.
            "fixed right-[max(1rem,env(safe-area-inset-right))] bottom-(--toaster-foot) z-50 w-[calc(100vw-2rem)] [--toaster-foot:max(1rem,env(safe-area-inset-bottom))] data-over-sheet:z-55 sm:right-[max(1.5rem,env(safe-area-inset-right))] sm:w-90 sm:[--toaster-foot:max(1.5rem,env(safe-area-inset-bottom))]",
            // Above whatever is docked at the window's foot (`useToasterLift`), 12px clear of
            // it. The stack is quicker than the bar under it: it is out of the way before the
            // bar is seen, and it waits for a leaving bar to fade before it comes back down.
            "translate-y-[calc(-1*max(0px,var(--toaster-lift,0px)+0.75rem-var(--toaster-foot)))] transition-[translate] delay-100 spring-settle in-data-toaster-lifted:delay-0 motion-reduce:transition-none",
          )}
        >
          <ToastList closeLabel={closeLabel ?? messages.toast.close} />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  );
}
