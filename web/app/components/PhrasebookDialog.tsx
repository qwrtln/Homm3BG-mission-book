import glyphs from "virtual:glyphs";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { type Phrase, phraseRuns, phraseSections, searchPhrases } from "../../shared/phrasebook.ts";
import { REPO } from "../modules/config.ts";
import { insertPhrase, loadPhrases } from "../modules/phrasebook.ts";
import { dialogClosed, useAppStore } from "../store.ts";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";
import { Select } from "./ui/Select.tsx";
import { TextInput } from "./ui/TextInput.tsx";

/** The most results drawn at once. */
const MAX_ROWS = 30;

const HINT = 'Type a word or two, such as "obelisk" or "treasure die". Or choose a section.';

/** The two glyphs lib/book.typ draws from pictures outside assets/glyphs/. */
const PICTURE_GLYPHS = new Set(["hp", "population_token"]);

const glyphUrl = (name: string): string =>
  PICTURE_GLYPHS.has(name)
    ? `${REPO}/assets/images/${name}.png`
    : `${REPO}/assets/glyphs/${encodeURIComponent(name)}.svg`;

/** A glyph in running text. The dark theme draws its yellow variant, where it has one. */
function InlineGlyph({ name }: { name: string }) {
  const dark = glyphs.names.includes(`${name}-yellow`) ? `${name}-yellow` : null;
  const size = "h-[1.1em] w-[1.1em] object-contain align-text-bottom";
  return (
    <>
      <img className={`${size} inline${dark ? " dark:hidden" : ""}`} src={glyphUrl(name)} alt={`:${name}:`} />
      {dark && <img className={`${size} hidden dark:inline`} src={glyphUrl(dark)} alt={`:${name}:`} />}
    </>
  );
}

/** A phrase as the book prints it, near enough to choose by. */
function Wording({ text }: { text: string }) {
  return (
    <span className="block whitespace-pre-line">
      {phraseRuns(text).map((run, index) => {
        // The runs of one text never move, so their place is their identity.
        const key = index;
        if ("glyph" in run) return <InlineGlyph key={key} name={run.glyph} />;
        if ("break" in run) return <br key={key} />;
        if (run.bold) return <strong key={key}>{run.italic ? <em>{run.text}</em> : run.text}</strong>;
        return run.italic ? <em key={key}>{run.text}</em> : <span key={key}>{run.text}</span>;
      })}
    </span>
  );
}

/** Where a phrase comes from: its first two scenarios, and how many more. */
function sourceLine({ section, scenarios }: Phrase): string {
  const titles = scenarios.slice(0, 2).map((scenario) => scenario.title);
  const more = scenarios.length - titles.length;
  return `${section} · ${titles.join(", ")}${more > 0 ? ` and ${more} more` : ""}`;
}

/**
 * Search over the wording of the book's rules. The search box keeps the focus:
 * the arrow keys move the marked result, Enter or a click writes it into the
 * editor and closes the dialog.
 */
export function PhrasebookDialog() {
  const open = useAppStore((s) => s.dialogs.phrasebook);
  const [phrases, setPhrases] = useState<Phrase[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // Written once the dialog has closed: closing hands the focus back to what opened it.
  const picked = useRef<Phrase | null>(null);

  useEffect(() => {
    if (!open) return;
    setActive(0);
    setFailed(false);
    input.current?.focus();
    input.current?.select();
    loadPhrases().then(setPhrases, () => setFailed(true));
  }, [open]);

  const sections = useMemo(() => phraseSections(phrases ?? []), [phrases]);
  const results = useMemo(
    () => (query.trim() || section ? searchPhrases(phrases ?? [], query, section) : []),
    [phrases, query, section],
  );
  const shown = results.slice(0, MAX_ROWS);
  const hidden = results.length - shown.length;

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  /** Starts a new search at its first result. */
  function restart(): void {
    setActive(0);
    if (list.current) list.current.scrollTop = 0;
  }

  function pick(phrase: Phrase): void {
    picked.current = phrase;
    dialogClosed("phrasebook");
  }

  function handleClose(): void {
    dialogClosed("phrasebook");
    const phrase = picked.current;
    picked.current = null;
    if (phrase) insertPhrase(phrase);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!shown.length) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + shown.length) % shown.length);
    } else if (event.key === "Enter") {
      // Never the form's own submit, which would only close the dialog.
      event.preventDefault();
      if (shown[active] && !event.nativeEvent.isComposing) pick(shown[active]);
    }
  }

  let message = "";
  if (failed) message = "The phrasebook did not load. Close this and try again.";
  else if (!phrases) message = "Loading…";
  else if (!query.trim() && !section) message = HINT;
  else if (!results.length) message = "No rule matches. Try fewer or shorter words, or choose All sections.";
  else if (hidden > 0) message = `${hidden} more match. Type another word to narrow the list.`;

  return (
    <Dialog
      id="phrasebook-dialog"
      labelledBy="phrasebook-title"
      open={open}
      onClose={handleClose}
      closeOnBackdrop
      size="lg"
    >
      <div className="flex w-[min(35rem,calc(100vw-5.25rem))] flex-col gap-2">
        <DialogTitle id="phrasebook-title">Phrasebook</DialogTitle>
        <TextInput
          id="phrasebook-search"
          ref={input}
          role="combobox"
          aria-label="Search the rules of the book"
          aria-expanded={shown.length > 0}
          aria-controls="phrasebook-results"
          aria-activedescendant={shown.length ? `phrasebook-result-${active}` : undefined}
          placeholder="Search the rules of the book…"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            restart();
          }}
          onKeyDown={handleKeyDown}
        />
        <Select
          id="phrasebook-section"
          aria-label="Section"
          value={section}
          onChange={(event) => {
            setSection(event.target.value);
            restart();
          }}
        >
          <option value="">All sections</option>
          {sections.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
        <div
          id="phrasebook-results"
          ref={list}
          role="listbox"
          aria-label="Results"
          className="max-h-[50dvh] overflow-y-auto"
        >
          {shown.map((phrase, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: the search box holds the focus and takes Enter
            <div
              key={`${phrase.section}\n${phrase.text}`}
              id={`phrasebook-result-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              className="flex cursor-pointer items-start gap-3 border-b border-line px-2 py-2 text-body aria-selected:outline-2 aria-selected:-outline-offset-2 aria-selected:outline-accent"
              onClick={() => pick(phrase)}
            >
              <span className="min-w-0 flex-1 wrap-break-word">
                <Wording text={phrase.text} />
                <span className="block text-small text-muted">{sourceLine(phrase)}</span>
              </span>
              <span className="shrink-0 text-small font-bold text-accent">Insert</span>
            </div>
          ))}
        </div>
        <p id="phrasebook-message" className="text-small text-muted" role="status">
          {message}
        </p>
      </div>
      <DialogActions>
        <Button type="submit">Close</Button>
      </DialogActions>
    </Dialog>
  );
}
