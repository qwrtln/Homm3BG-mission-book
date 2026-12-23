const buttons = new Set<HTMLElement>();

/** Save and Open PR, or signed out the button that signs in to save, hand themselves over while mounted. */
export function registerSaveButton(element: HTMLElement | null): (() => void) | undefined {
  if (!element) return undefined;
  buttons.add(element);
  return () => {
    buttons.delete(element);
  };
}

/** The mounted buttons that lead to a saved scenario, left to right. */
export function saveButtons(): HTMLElement[] {
  return [...buttons].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
}
