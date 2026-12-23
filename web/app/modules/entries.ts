import { BOOK_FILES, type BookFile, parseBook, scenarioHeading } from "../../shared/build-plan.ts";
import { store } from "../store.ts";
import { CATEGORY_LABELS } from "./config.ts";
import { fetchRepoText } from "./files.ts";

/**
 * Reads one book's file and turns every scenario it adds into an entry the
 * search can offer.
 */
export async function loadBook({ path, book }: BookFile): Promise<ScenarioEntry[]> {
  return Promise.all(
    parseBook(await fetchRepoText(path)).map(async (item) => {
      const heading = scenarioHeading(await fetchRepoText(item.path));
      // split always yields at least one element, so pop never returns undefined.
      const categoryKey = item.dir.split("/").pop() as string;
      return {
        path: item.path,
        book,
        category: CATEGORY_LABELS[categoryKey] || categoryKey,
        title: heading ? heading.title : item.path,
        isTemplate: false,
      };
    }),
  );
}

/** Loads both books into store.getState().entries, mission first. */
export async function loadEntries(): Promise<void> {
  const books = await Promise.all(BOOK_FILES.map(loadBook));
  store.setState({ entries: books.flat() });
}
