import { type ReactNode, useRef } from "react";
import { isLatexDraft } from "../../../shared/build-plan.ts";
import { commitArtName, insertArt, openArtLibrary } from "../../modules/art.ts";
import { addArtFiles, removeArt, renameArtUpload } from "../../modules/upload-panel.ts";
import { type ArtUpload, useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { ImageCheckLine, Status } from "./UploadPanel.tsx";
import { useFileDrops } from "./useFileDrops.ts";

/** One uploaded picture's card: its name, the advice on it and the two ways to insert it. */
function ArtRow({ item, insertable }: { item: ArtUpload; insertable: boolean }) {
  const rename = useRef<HTMLInputElement>(null);
  const staged = item.path?.slice(item.path.lastIndexOf("/") + 1) ?? "";

  return (
    <div className="upload-card upload-art">
      <div className="upload-card-body">
        <div className="upload-card-head">
          <span className="upload-card-title">Art</span>
          <span className="orig-name">{item.originalName}</span>
          <button
            type="button"
            className="upload-remove"
            aria-label={`Remove ${staged}`}
            title="Remove this picture"
            onClick={() => removeArt("dialog", item.id)}
          >
            ×
          </button>
        </div>
        <input
          ref={rename}
          type="text"
          className="upload-rename"
          aria-label={`Target filename for ${item.originalName}`}
          value={item.name}
          onChange={(event) => renameArtUpload("dialog", item.id, event.target.value)}
          onBlur={() => commitArtName(item.id)}
        />
        {staged !== item.name && <span className="text-muted">Stored as {staged}.</span>}
        <ImageCheckLine panel="dialog" upload={item} kind="art" target={staged} fallback={rename} />
        {item.colored && <span className="text-warn">This picture has color. The book's faint art is gray.</span>}
        {insertable && (
          <div className="flex flex-wrap gap-2">
            <Button size="compact" onClick={() => insertArt("text", staged)}>
              Insert in the text
            </Button>
            <Button size="compact" onClick={() => insertArt("backdrop", staged)}>
              Insert behind the page
            </Button>
          </div>
        )}
      </div>
      <img className="upload-preview" src={item.preview} alt={`${staged} preview`} />
    </div>
  );
}

/** The faint art that fills empty space: one of the book's pictures, or an upload. */
export function ArtField({ hint }: { hint: ReactNode }) {
  const art = useAppStore((s) => s.uploadPanels.dialog.art);
  const artStatus = useAppStore((s) => s.uploadPanels.dialog.artStatus);
  // An old .tex draft takes no Typst command.
  const insertable = useAppStore((s) => !isLatexDraft(s.chosenPath));
  const input = useRef<HTMLInputElement>(null);
  const drops = useFileDrops((files) => void addArtFiles("dialog", files));

  return (
    <div className={`upload-field${drops.over ? " drop-target" : ""}`} id="upload-art-field" {...drops.handlers}>
      <label htmlFor="upload-art">Art</label>
      <input
        ref={input}
        type="file"
        id="upload-art"
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ""; // so the same picker can add the next file
          void addArtFiles("dialog", files);
        }}
      />
      <div className="upload-rename-list" hidden={art.length === 0}>
        {art.map((item) => (
          <ArtRow key={item.id} item={item} insertable={insertable} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {insertable && (
          <Button id="upload-art-pick" onClick={openArtLibrary}>
            Choose from the book
          </Button>
        )}
        <Button id="upload-art-add" onClick={() => input.current?.click()}>
          Upload a picture
        </Button>
      </div>
      <Status id="upload-art-status" className="upload-status" status={artStatus} hint={hint} />
    </div>
  );
}
