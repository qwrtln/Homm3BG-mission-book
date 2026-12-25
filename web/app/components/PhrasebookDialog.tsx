import glyphs from "virtual:glyphs";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { type Language, scenarioLanguage } from "../../shared/languages.ts";
import { belongsUnder } from "../../shared/phrase-place.ts";
import { type Phrase, phraseRuns, phraseSections, searchPhrases } from "../../shared/phrasebook.ts";
import { SCENARIO_TEXT } from "../../shared/scenario-text/index.ts";
import { eventTarget, ruleTarget } from "../../shared/wizard-fields.ts";
import { REPO } from "../modules/config.ts";
import { cursorSection, insertPhrase, loadPhrases, placeOf } from "../modules/phrasebook.ts";
import { insertWizardPhrase } from "../modules/wizard.ts";
import { dialogClosed, type StoreState, useAppStore } from "../store.ts";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";
import { ListSelect } from "./ui/ListSelect.tsx";
import { TextInput } from "./ui/TextInput.tsx";

/** The most results drawn at once. */
const MAX_ROWS = 30;

const HINT = 'Type a word or two, such as "obelisk" or "treasure die". Or choose a section.';
const HINT_TRANSLATED = "Type a word or two in the scenario's language. Or choose a section.";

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

/** The name of the wizard field a pick goes to, "" when the dialog writes into the editor. */
function wizardField({ phrasebookTarget, wizard }: StoreState): string {
  if (phrasebookTarget === "events") return `Round ${eventTarget(wizard.fields)}`;
  if (phrasebookTarget === "rules") return `Rule ${(ruleTarget(wizard.fields.rules) ?? 0) + 1}`;
  return "";
}

/** What picking a phrase does, said before it is picked. */
function actionLabel(phrase: Phrase, field: string): string {
  if (field) return `Add to ${field}`;
  const { section, line } = placeOf(phrase);
  return section === null ? `Insert at line ${line}` : `Add to ${section}`;
}

/**
 * Search over the wording of the book's rules, in the language of the open
 * scenario. It opens on the section the cursor is in. The search box keeps the
 * focus: the arrow keys move the marked result, Enter or a click writes it into
 * its section of the scenario and closes the dialog.
 *
 * Opened from the start wizard, it is in the wizard's language, opens on the
 * pane's section and writes into the pane's field.
 */
export function PhrasebookDialog() {
  const open = useAppStore((s) => s.dialogs.phrasebook);
  // Read while the dialog is open only: the text cannot change under it.
  const language = useAppStore((s) => {
    if (!s.dialogs.phrasebook) return null;
    return s.phrasebookTarget === "editor" ? scenarioLanguage(s.editorText) : s.scenarioLanguage;
  });
  const target = useAppStore((s) => s.phrasebookTarget);
  const field = useAppStore(wizardField);
  const [loaded, setLoaded] = useState<{ language: Language; phrases: Phrase[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // Written once the dialog has closed: closing hands the focus back to what opened it.
  const picked = useRef<Phrase | null>(null);

  useEffect(() => {
    if (language === null) return;
    setActive(0);
    setFailed(false);
    input.current?.focus();
    input.current?.select();
    let current = true;
    loadPhrases(language).then(
      (phrases) => {
        if (!current) return;
        setLoaded({ language, phrases });
        if (target === "editor") setSection(cursorSection(phrases));
        else {
          const heading = SCENARIO_TEXT[language].headings[target];
          setSection(phrases.find((phrase) => belongsUnder(phrase, heading))?.section ?? "");
        }
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [language, target]);

  // The last search means nothing in another language, nor for another pane of the wizard.
  const searched = useRef<string | null>(null);
  useEffect(() => {
    if (language === null) return;
    const now = `${language} ${target}`;
    if (searched.current !== null && searched.current !== now) setQuery("");
    searched.current = now;
  }, [language, target]);

  // Another language's phrases never show, not even while the right ones load.
  const phrases = loaded !== null && loaded.language === language ? loaded.phrases : null;
  const sections = useMemo(() => phraseSections(phrases ?? []), [phrases]);
  const results = useMemo(
    () => (query.trim() || section ? searchPhrases(phrases ?? [], query, section) : []),
    [phrases, query, section],
  );
  const shown = results.slice(0, MAX_ROWS);
  const hidden = results.length - shown.length;
  const elsewhere = useMemo(
    () => (query.trim() && section && !results.length ? searchPhrases(phrases ?? [], query).length : 0),
    [phrases, query, section, results],
  );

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
    if (!phrase) return;
    if (target === "editor") insertPhrase(phrase);
    else insertWizardPhrase(target, phrase);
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
  else if (!query.trim() && !section) message = language === "en" ? HINT : HINT_TRANSLATED;
  else if (elsewhere) message = `No rule in ${section} matches. Other sections have ${elsewhere}.`;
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
          className="[font-family:inherit]"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            restart();
          }}
          onKeyDown={handleKeyDown}
        />
        <ListSelect
          id="phrasebook-section"
          label="Section"
          options={[{ value: "", label: "All sections" }, ...sections.map((name) => ({ value: name, label: name }))]}
          value={section}
          onChange={(name) => {
            setSection(name);
            restart();
          }}
        />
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
                <span className="flex flex-wrap justify-between gap-x-3 text-small">
                  <span className="text-muted">{sourceLine(phrase)}</span>
                  <span className="ml-auto font-bold text-accent">{actionLabel(phrase, field)}</span>
                </span>
              </span>
            </div>
          ))}
        </div>
        <p id="phrasebook-message" className="text-small text-muted" role="status">
          {message}
          {section && (
            <Button
              id="phrasebook-all"
              variant="link"
              className="ml-1"
              onClick={() => {
                setSection("");
                restart();
                input.current?.focus();
              }}
            >
              Search all sections
            </Button>
          )}
        </p>
      </div>
      <DialogActions>
        <Button type="submit">Close</Button>
      </DialogActions>
    </Dialog>
  );
}
