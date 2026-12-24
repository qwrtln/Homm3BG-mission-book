import { store, type ToastNotice } from "../store.ts";

let nextToastId = 1;

/**
 * Shows a short notice in the page's corner, for the modules not yet
 * migrated to components. The Toaster component renders it; showing another
 * while one is up replaces it and restarts the timer.
 *
 * @param message plain text
 * @returns takes the notice down, if it is still the one showing
 */
export function showToast(
  message: string,
  tone: "ok" | "bad" = "ok",
  action?: NonNullable<ToastNotice["action"]>,
): () => void {
  const id = nextToastId++;
  store.setState({ toast: { id, message, tone, action } });
  return () => {
    if (store.getState().toast?.id === id) store.setState({ toast: null });
  };
}
