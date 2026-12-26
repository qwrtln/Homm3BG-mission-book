/** One value the browser keeps in localStorage. Where storage is blocked, it holds for this visit only. */
export function rememberedSetting(key: string): { recall: () => string | null; remember: (value: string) => void } {
  let remembered: string | null = null;
  return {
    recall() {
      try {
        return localStorage.getItem(key) ?? remembered;
      } catch {
        return remembered;
      }
    },
    remember(value) {
      remembered = value;
      try {
        localStorage.setItem(key, value);
      } catch {
        // Private mode or blocked storage.
      }
    },
  };
}
