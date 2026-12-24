import { BOOK_FILES, type BookFile, parseBook, scenarioHeading } from "../../shared/build-plan.ts";
import { errorMessage } from "../../shared/errors.ts";
import { type Language, parseTranslatedPath, scenarioLanguage, translatedPath } from "../../shared/languages.ts";
import { store } from "../store.ts";
import { CATEGORY_LABELS } from "./config.ts";
import { fetchRepoText } from "./files.ts";

/** The category a scenario's directory puts it in. */
function categoryLabel(dir: string): string {
  // split always yields at least one element, so pop never returns undefined.
  const key = dir.split("/").pop() as string;
  return CATEGORY_LABELS[key] || key;
}

/**
 * Reads one book's file and turns every scenario it adds into an entry the
 * search can offer.
 */
export async function loadBook({ path, book }: BookFile): Promise<ScenarioEntry[]> {
  return Promise.all(
    parseBook(await fetchRepoText(path)).map(async (item) => {
      const source = await fetchRepoText(item.path);
      const heading = scenarioHeading(source);
      return {
        path: item.path,
        book,
        category: categoryLabel(item.dir),
        title: heading ? heading.title : item.path,
        language: scenarioLanguage(source),
        isTemplate: false,
      };
    }),
  );
}

/** Loads both books into store.getState().entries, mission first. */
export async function loadEntries(): Promise<void> {
  const books = await Promise.all(BOOK_FILES.map(loadBook));
  // The translated copies come on their own and stay.
  store.setState(({ entries }) => ({
    entries: [...books.flat(), ...entries.filter((e) => parseTranslatedPath(e.path).language !== "en")],
  }));
  // A list that failed earlier gets another try.
  void loadTranslatedEntries(store.getState().scenarioLanguage);
}

const translations = new Map<Language, Promise<void>>();
const failures = new Map<Language, string>();

/**
 * Why a language's list did not load, or null. It changes together with
 * store.loadingLanguages, so a component that reads that field sees it.
 */
export function translationError(language: Language): string | null {
  return failures.get(language) ?? null;
}

async function loadTranslation(language: Exclude<Language, "en">): Promise<void> {
  // Imported here: Node, which tier 1 runs on, has no virtual modules.
  const { default: translated } = await import("virtual:translations");
  const results = await Promise.allSettled(
    translated[language].map(async (english): Promise<ScenarioEntry> => {
      const path = translatedPath(english, language);
      const heading = scenarioHeading(await fetchRepoText(path));
      return {
        path,
        book: "mission",
        category: categoryLabel(english.slice(0, english.lastIndexOf("/"))),
        title: heading ? heading.title : path,
        language,
        isTemplate: false,
      };
    }),
  );
  const loaded = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
  const failed = results.find((result) => result.status === "rejected");
  // One missing copy does not lose the rest.
  if (failed && !loaded.length) throw failed.reason;
  store.setState(({ entries }) => ({ entries: [...entries, ...loaded] }));
}

/**
 * Adds the fully translated scenarios of one language to the entries, once.
 * A load that failed runs again on the next call. English has none.
 */
export function loadTranslatedEntries(language: Language): Promise<void> {
  if (language === "en") return Promise.resolve();
  let loading = translations.get(language);
  if (!loading) {
    failures.delete(language);
    store.setState(({ loadingLanguages }) => ({ loadingLanguages: [...loadingLanguages, language] }));
    loading = loadTranslation(language)
      .catch((error) => {
        translations.delete(language);
        failures.set(language, errorMessage(error));
      })
      .finally(() => {
        store.setState(({ loadingLanguages }) => ({
          loadingLanguages: loadingLanguages.filter((l) => l !== language),
        }));
      });
    translations.set(language, loading);
  }
  return loading;
}
