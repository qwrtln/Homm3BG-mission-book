import { type ReactNode, useEffect, useRef } from "react";

export type DialogSize = "sm" | "md" | "lg" | "full";

const SIZES: Record<DialogSize, string> = {
  sm: "max-w-[min(26rem,calc(100vw-2rem))] px-6 py-5",
  md: "max-w-[min(30rem,calc(100vw-2rem))] px-6 py-5",
  lg: "w-full max-w-[min(38rem,calc(100vw-2rem))] px-6 py-5",
  /** The whole screen but a margin. `open:` keeps a closed dialog hidden. */
  full: "h-[calc(100dvh-2rem)] max-h-none w-[calc(100vw-2rem)] max-w-none flex-col p-3 open:flex",
};

export interface DialogProps {
  id: string;
  /** The id of the element that names the dialog; usually its DialogTitle. */
  labelledBy: string;
  open: boolean;
  /** Runs when the dialog closes, however it closed: Escape, a submit button, a backdrop click or `open` going false. */
  onClose: (returnValue: string) => void;
  /** Whether a click on the backdrop, outside the dialog's box, closes it. */
  closeOnBackdrop?: boolean;
  size?: DialogSize;
  /**
   * When given, Escape and any other close request call this and leave the
   * dialog open until `open` is false, so unsaved work can be confirmed first.
   */
  onEscape?: () => void;
  children: ReactNode;
}

/**
 * A native modal <dialog>, opened with showModal() and closed with close(), so
 * focus trapping, Escape and focus return to the opener come from the browser.
 * Its content sits in a method="dialog" form: a submit button closes it and
 * becomes its returnValue.
 */
export function Dialog({
  id,
  labelledBy,
  open,
  onClose,
  closeOnBackdrop = false,
  size = "sm",
  onEscape,
  children,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.returnValue = ""; // Escape leaves it as it was, so an old answer must not linger
      dialog.showModal();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={labelledBy}
      onClose={(event) => {
        // The browser may close it regardless of a prevented request.
        if (onEscape && open) event.currentTarget.showModal();
        else onClose(event.currentTarget.returnValue);
      }}
      onCancel={(event) => {
        // A close request without a key, such as Android's Back. A file input's cancel bubbles up to here too.
        if (!onEscape || event.target !== event.currentTarget) return;
        event.preventDefault();
        onEscape();
      }}
      onKeyDown={(event) => {
        if (!onEscape || event.key !== "Escape") return;
        event.preventDefault(); // no close request follows
        onEscape();
      }}
      onClick={(event) => {
        // A backdrop click targets the <dialog> itself, as does one on its own padding: the box tells them apart.
        const dialog = event.currentTarget;
        if (!closeOnBackdrop || event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        const inside =
          event.clientX >= box.left &&
          event.clientX <= box.right &&
          event.clientY >= box.top &&
          event.clientY <= box.bottom;
        if (!inside) dialog.close();
      }}
      className={`${SIZES[size]} rounded-lg border border-line bg-panel text-ink shadow-dialog backdrop:bg-backdrop`}
    >
      <form method="dialog" className={size === "full" ? "flex min-h-0 flex-1 flex-col" : undefined}>
        {children}
      </form>
    </dialog>
  );
}

export function DialogTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mb-2 text-heading font-bold">
      {children}
    </h2>
  );
}

/** The row of buttons at the bottom of a dialog. */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="mt-4 flex justify-end gap-2">{children}</div>;
}
