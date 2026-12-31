// Builds web/app/index.html into web/dist/, and serves it in development.
//
// The app reaches one level above itself at run time, for files the bundle
// must not hold: the book's own sources (repo/). Those stay at their ../ URL. The deploy copies web/dist/ to site/builder/ and the
// allow-list in publish-docs.yaml puts them at the site root; in development
// outOfBundleAssets() serves them from disk.

import { readdirSync, readFileSync, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { glyphCatalog } from "./glyph-usage.ts";
import { phrasebook } from "./phrasebook-index.ts";
import { layoutPairs } from "./shared/book-maps.ts";
import { translatedScenarios } from "./translations-index.ts";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const CONTENT_TYPES: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".typ": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".wasm": "application/wasm",
};

/** The dev URL prefix served from the repository root. */
const REPO_PREFIX = "/web/repo/";

/** The name of the file holding the bundled packages' license texts, next to index.html. */
const NOTICES_FILE = "licenses.json";

/**
 * Serves the files the app loads from outside the bundle, from disk, so the
 * dev server shows the same URLs as the deployed site and the tests.
 */
function outOfBundleAssets(): Plugin {
  return {
    name: "out-of-bundle-assets",
    configureServer(server) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        let pathname: string;
        try {
          pathname = decodeURIComponent((req.url ?? "/").split("?")[0]);
        } catch {
          res.statusCode = 400;
          res.end("Bad request");
          return;
        }
        if (!pathname.startsWith(REPO_PREFIX)) {
          next();
          return;
        }
        const root = REPO_ROOT;
        const relative = pathname.slice(REPO_PREFIX.length);
        const file = normalize(join(root, relative));
        // Never the repository's .git, should the dev server be opened to the network (--host).
        const inside = file.startsWith(root + sep) && !relative.split("/").includes(".git");
        if (!inside || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
          res.statusCode = 404;
          res.end("Not found");
          return;
        }
        res.setHeader("Content-Type", CONTENT_TYPES[extname(file).toLowerCase()] ?? "application/octet-stream");
        res.end(readFileSync(file));
      });
    },
  };
}

/** The module the editor's glyph suggestions come from. */
const GLYPHS_MODULE = "virtual:glyphs";

/** Builds the glyph names and their use counts into the app, from the repository beside it. */
function glyphs(): Plugin {
  const resolved = `\0${GLYPHS_MODULE}`;
  return {
    name: "glyphs",
    resolveId(id) {
      return id === GLYPHS_MODULE ? resolved : null;
    },
    load(id) {
      return id === resolved ? `export default ${JSON.stringify(glyphCatalog(REPO_ROOT))};` : null;
    },
  };
}

/** The module the art picker's list of the book's pictures comes from. */
const ART_MODULE = "virtual:art";

/** Builds the names in assets/art/ into the app. The pictures stay out of the bundle. */
function art(): Plugin {
  const resolved = `\0${ART_MODULE}`;
  return {
    name: "art",
    resolveId(id) {
      return id === ART_MODULE ? resolved : null;
    },
    load(id) {
      if (id !== resolved) return null;
      const names = readdirSync(join(REPO_ROOT, "assets/art")).filter((name) => /\.(png|jpe?g)$/i.test(name));
      return `export default ${JSON.stringify(names.sort())};`;
    },
  };
}

/** The module the list of the book's maps comes from. */
const BOOK_MAPS_MODULE = "virtual:book-maps";

/** Builds the names in assets/maps/ into the app, each with its saved layout's. The files stay out of the bundle. */
function bookMaps(): Plugin {
  const resolved = `\0${BOOK_MAPS_MODULE}`;
  return {
    name: "book-maps",
    resolveId(id) {
      return id === BOOK_MAPS_MODULE ? resolved : null;
    },
    load(id) {
      if (id !== resolved) return null;
      const images = readdirSync(join(REPO_ROOT, "assets/maps")).filter((name) => /\.png$/i.test(name));
      const pairs = layoutPairs(images.sort(), readdirSync(join(REPO_ROOT, "assets/map-files")));
      return `export default ${JSON.stringify(pairs)};`;
    },
  };
}

/** The module the phrasebook dialog's phrases come from. */
const PHRASEBOOK_MODULE = "virtual:phrasebook";

/** Builds the book's rule wording into the app, in a chunk the dialog loads when it first opens. */
function phrases(): Plugin {
  const resolved = `\0${PHRASEBOOK_MODULE}`;
  return {
    name: "phrasebook",
    resolveId(id) {
      return id === PHRASEBOOK_MODULE ? resolved : null;
    },
    load(id) {
      return id === resolved ? `export default ${JSON.stringify(phrasebook(REPO_ROOT))};` : null;
    },
  };
}

/** The module the picker's list of translated scenarios comes from. */
const TRANSLATIONS_MODULE = "virtual:translations";

/** Builds into the app which scenarios are fully translated, from their .po files. */
function translations(): Plugin {
  const resolved = `\0${TRANSLATIONS_MODULE}`;
  return {
    name: "translations",
    resolveId(id) {
      return id === TRANSLATIONS_MODULE ? resolved : null;
    },
    load(id) {
      return id === resolved ? `export default ${JSON.stringify(translatedScenarios(REPO_ROOT))};` : null;
    },
  };
}

/** One npm package in the bundle, as the About dialog lists it. */
interface BundledPackage {
  name: string;
  version: string;
  license: string;
  homepage: string;
}

const LICENSE_FILE = /^(licen[sc]e|copying)(\.(md|txt))?$/i;

/**
 * The compiler's packages. They reach the worker's bundle, which the plugin
 * below does not see, so they are listed by name.
 */
const WORKER_PACKAGES = ["@myriaddreamin/typst.ts", "@myriaddreamin/typst-ts-web-compiler"];

/** The module the About dialog imports its list of bundled packages from. */
const PACKAGES_MODULE = "virtual:bundled-packages";

/** Stands in for the list in the virtual module until renderChunk knows every chunk. */
const PACKAGES_PLACEHOLDER = "__BUNDLED_PACKAGES__";

/** A repository field as a web address: "git+ssh://git@host/x.git" becomes "https://host/x". */
function webAddress(repository: string | undefined): string {
  return (repository ?? "")
    .replace(/^git\+/, "")
    .replace(/^(ssh|git):\/\/(git@)?/, "https://")
    .replace(/\.git$/, "");
}

/** The package directory an installed module belongs to, or null for a file outside node_modules. */
function packageDir(id: string): string | null {
  const marker = `${sep}node_modules${sep}`;
  const at = id.lastIndexOf(marker);
  if (at === -1) return null;
  const parts = id.slice(at + marker.length).split(sep);
  const depth = parts[0].startsWith("@") ? 2 : 1;
  return join(id.slice(0, at + marker.length), ...parts.slice(0, depth));
}

/** The directory of every npm package with a module in one of the chunks, sorted by package name. */
function packageDirs(moduleIds: Iterable<string>): string[] {
  const dirs = new Set<string>(WORKER_PACKAGES.map((name) => join(REPO_ROOT, "web/node_modules", name)));
  for (const id of moduleIds) {
    const dir = id.startsWith("\0") ? null : packageDir(id.split("?")[0]);
    if (dir) dirs.add(dir);
  }
  const named = [...dirs].map((dir) => ({
    dir,
    name: JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).name,
  }));
  return named.sort((a, b) => a.name.localeCompare(b.name)).map((entry) => entry.dir);
}

/** The list entry for one package directory. */
function bundledPackage(dir: string): BundledPackage {
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const repository = typeof manifest.repository === "string" ? manifest.repository : manifest.repository?.url;
  return {
    name: manifest.name,
    version: manifest.version,
    license: typeof manifest.license === "string" ? manifest.license : "See license text",
    homepage: manifest.homepage ?? webAddress(repository),
  };
}

/** The license text in one package directory, or "" when it ships none. */
function licenseText(dir: string): string {
  const file = readdirSync(dir).find((name) => LICENSE_FILE.test(name));
  return file ? readFileSync(join(dir, file), "utf8") : "";
}

/**
 * Lists every npm package that reached the bundle, so a dependency added
 * later shows up in the About dialog with no edit. The list itself goes into
 * the bundle, through virtual:bundled-packages, so the dialog shows it at
 * once. The license texts go to licenses.json next to index.html, keyed by
 * package name, which the dialog fetches when a row first opens. The dev
 * server lists nothing.
 */
function licenseNotices(): Plugin {
  const resolved = `\0${PACKAGES_MODULE}`;
  let build = false;
  return {
    name: "license-notices",
    configResolved(config) {
      build = config.command === "build";
    },
    resolveId(id) {
      return id === PACKAGES_MODULE ? resolved : null;
    },
    load(id) {
      if (id !== resolved) return null;
      return `export default ${build ? PACKAGES_PLACEHOLDER : "[]"};`;
    },
    renderChunk(code, _chunk, _options, meta) {
      if (!code.includes(PACKAGES_PLACEHOLDER)) return null;
      const ids = Object.values(meta.chunks).flatMap((chunk) => Object.keys(chunk.modules));
      const list = packageDirs(ids).map(bundledPackage);
      return code.replace(PACKAGES_PLACEHOLDER, () => JSON.stringify(list));
    },
    generateBundle(_options, bundle) {
      if (!build) return;
      const ids = Object.values(bundle).flatMap((chunk) => (chunk.type === "chunk" ? Object.keys(chunk.modules) : []));
      const texts: Record<string, string> = {};
      const packages = packageDirs(ids).map((dir) => ({ ...bundledPackage(dir), text: licenseText(dir) }));
      // A package that ships no text, as the Typst compiler's does, gets that
      // of another bundled package under the same license.
      for (const { name, license, text } of packages) {
        texts[name] = text || (packages.find((other) => other.license === license && other.text)?.text ?? "");
      }
      this.emitFile({ type: "asset", fileName: NOTICES_FILE, source: `${JSON.stringify(texts, null, 2)}\n` });
    },
  };
}

export default defineConfig(({ command }) => ({
  root: "app",
  // The dev server mounts the page where the tests and serve.sh expect it. The
  // build uses relative URLs, so the same files work under /builder/.
  base: command === "serve" ? "/web/app/" : "./",
  plugins: [
    react(),
    tailwindcss(),
    outOfBundleAssets(),
    glyphs(),
    art(),
    bookMaps(),
    phrases(),
    translations(),
    licenseNotices(),
  ],
  // The compiler is a module worker that loads its WASM glue lazily.
  worker: { format: "es" },
  // Pre-bundling would move the WASM glue away from the file it names.
  optimizeDeps: { exclude: ["@myriaddreamin/typst.ts", "@myriaddreamin/typst-ts-web-compiler"] },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
}));
