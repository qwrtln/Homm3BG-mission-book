// A scenario taken out of the browser as a zip: its source, images, art and maps at
// their repository paths, so it can also be unpacked over a clone. The uploads
// of an opened zip can end up in a pull request, so each one is checked.

import { ART_DIR } from "./art.ts";
import { sanitizeFilename } from "./dom-strings.ts";
import { imageSize } from "./image-check.ts";
import { DRAFT_CATEGORIES, scenarioTitle, validateScenarioName } from "./scenario-name.ts";
import {
  fileExtension,
  HEADER_EXTENSIONS,
  IMAGES_DIR,
  MAP_EXTENSION,
  MAP_FILE_EXTENSION,
  MAP_FILES_DIR,
  MAPS_DIR,
  mapFileContents,
  normalizeMapCode,
  sanitizeUploadName,
} from "./upload-names.ts";
import { readZip } from "./zip-read.ts";

export interface ProjectFile {
  path: string;
  bytes: Uint8Array;
}

export interface Project {
  name: string;
  category: string;
  source: string;
  uploads: ProjectFile[];
}

/** The folder prefix, the category and the file's stem. */
const SCENARIO = new RegExp(`^((?:[^/]*/)*?)(?:draft-scenarios/)?(${DRAFT_CATEGORIES.join("|")})/([^/]+)\\.typ$`);

/** Files a file manager leaves in any folder it has shown. */
const SYSTEM_FILES = [".DS_Store", "Thumbs.db", "desktop.ini"];

const UPLOAD_DIRS: { dir: string; extensions: string[] }[] = [
  { dir: IMAGES_DIR, extensions: HEADER_EXTENSIONS },
  { dir: ART_DIR, extensions: HEADER_EXTENSIONS },
  { dir: MAPS_DIR, extensions: [MAP_EXTENSION] },
  { dir: MAP_FILES_DIR, extensions: [MAP_FILE_EXTENSION] },
];

const byPath = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** The file name a project downloads under. */
export function projectArchiveName(stem: string): string {
  return `${stem}_project.zip`;
}

/** What goes into a project's zip: the scenario first, then the uploads by path. */
export function projectEntries(path: string, source: string, uploads: ReadonlyMap<string, Uint8Array>): ProjectFile[] {
  const files = [...uploads].sort(([a], [b]) => byPath(a, b)).map(([path, bytes]) => ({ path, bytes }));
  return [{ path, bytes: new TextEncoder().encode(source) }, ...files];
}

function isLeftover(path: string): boolean {
  const parts = path.split("/");
  const name = parts[parts.length - 1];
  return parts.includes("__MACOSX") || name.startsWith("._") || SYSTEM_FILES.includes(name);
}

function utf8(path: string, bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`"${path}" is not UTF-8 text. Save it as UTF-8 and zip the files again.`);
  }
}

/** The name a draft gets: the header's title when it gives the same file name. */
function projectName(source: string, stem: string): string {
  const title = scenarioTitle(source);
  if (title && validateScenarioName(title).valid && sanitizeFilename(title) === stem) return title.trim();
  const name = stem.replace(/_/g, " ").trim();
  const check = validateScenarioName(name);
  if (!check.valid) throw new Error(`The file name "${stem}.typ" cannot name a scenario. ${check.message}`);
  return name;
}

/** An upload as the app stages it, or an Error that names the file. */
function checkedUpload(path: string, dir: string, extensions: string[], bytes: Uint8Array): ProjectFile {
  const name = path.slice(path.lastIndexOf("/") + 1);
  if (sanitizeUploadName(name) !== name) {
    throw new Error(`"${path}": use only letters, digits, "_", "-" and "." in the file name.`);
  }
  if (!extensions.includes(fileExtension(name))) {
    throw new Error(`"${path}": a file in ${dir} must end in ${extensions.join(" or ")}.`);
  }
  if (dir === MAP_FILES_DIR) {
    const code = normalizeMapCode(utf8(path, bytes));
    if (!code) throw new Error(`"${path}" does not hold a map editor save.`);
    return { path: dir + name, bytes: new TextEncoder().encode(mapFileContents(code)) };
  }
  // imageSize knows PNG and JPEG only, and a PNG starts with 0x89.
  const real = imageSize(bytes) !== null && (dir !== MAPS_DIR || bytes[0] === 0x89);
  if (!real) throw new Error(`"${path}" is not a readable ${dir === MAPS_DIR ? "PNG" : "PNG or JPEG"} image.`);
  return { path: dir + name, bytes };
}

/**
 * The scenario and uploads a project zip holds. Rejects with an Error whose
 * message is for the contributor.
 *
 * @param bookArt names of the book's own pictures, which no upload may replace
 */
export async function readProject(archive: Uint8Array, bookArt: readonly string[] = []): Promise<Project> {
  const entries = (await readZip(archive)).filter(({ path }) => !isLeftover(path));

  const seen = new Set<string>();
  for (const { path } of entries) {
    if (path.split("/").includes("..")) throw new Error(`"${path}" points outside the zip.`);
    if (seen.has(path)) throw new Error(`This zip holds "${path}" twice.`);
    seen.add(path);
  }

  const scenarios = entries.flatMap(({ path, bytes }) => {
    const match = SCENARIO.exec(path);
    return match ? [{ path, bytes, prefix: match[1], category: match[2], stem: match[3] }] : [];
  });
  if (!scenarios.length) {
    throw new Error("This zip has no scenario file, such as draft-scenarios/clash/my_scenario.typ.");
  }
  if (scenarios.length > 1) {
    const paths = scenarios.map(({ path }) => path).join(", ");
    throw new Error(`This zip has more than one scenario: ${paths}. Keep only one.`);
  }
  const [{ path, bytes, prefix, category, stem }] = scenarios;
  const source = utf8(path, bytes).replace(/\r\n/g, "\n");

  const uploads: ProjectFile[] = [];
  for (const entry of entries) {
    if (!entry.path.startsWith(prefix)) continue;
    const relative = entry.path.slice(prefix.length);
    const place = UPLOAD_DIRS.find(({ dir }) => relative.startsWith(dir) && !relative.slice(dir.length).includes("/"));
    if (!place) continue;
    const name = relative.slice(place.dir.length);
    if (place.dir === ART_DIR && bookArt.some((taken) => taken.toLowerCase() === name.toLowerCase())) {
      throw new Error(`"${relative}": the book already has a picture with this name. Rename it in the zip.`);
    }
    uploads.push(checkedUpload(relative, place.dir, place.extensions, entry.bytes));
  }
  uploads.sort((a, b) => byPath(a.path, b.path));

  return { name: projectName(source, stem), category, source, uploads };
}
