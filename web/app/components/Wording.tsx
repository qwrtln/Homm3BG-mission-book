import glyphs from "virtual:glyphs";
import { phraseRuns } from "../../shared/phrasebook.ts";
import { REPO } from "../modules/config.ts";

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
      <img
        className={`${size} inline${dark ? " dark:hidden" : ""}`}
        src={glyphUrl(name)}
        alt={`:${name}:`}
        draggable={false}
      />
      {dark && (
        <img className={`${size} hidden dark:inline`} src={glyphUrl(dark)} alt={`:${name}:`} draggable={false} />
      )}
    </>
  );
}

/** A phrase as the book prints it, near enough to choose by. */
export function Wording({ text }: { text: string }) {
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
