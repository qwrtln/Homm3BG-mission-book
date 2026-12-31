import bookArt from "virtual:art";
import { useRef, useState } from "react";
import { ART_DIR, searchArt } from "../../shared/art.ts";
import { insertArt } from "../modules/art.ts";
import { REPO } from "../modules/config.ts";
import { dialogClosed, useAppStore } from "../store.ts";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";
import { LazyPicture } from "./ui/LazyPicture.tsx";
import { TextInput } from "./ui/TextInput.tsx";

/** The search box, the thumbnails and the two ways to insert the picked one. Drawn while the dialog is open only. */
function Art() {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const names = searchArt(bookArt, query);

  return (
    <div className="flex w-[min(35rem,calc(100vw-5.25rem))] flex-col gap-2">
      <TextInput
        id="art-search"
        aria-label="Search the book's art"
        placeholder="Search the book's art…"
        autoComplete="off"
        className="[font-family:inherit]"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          // Enter would submit the form, which closes the dialog.
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      <div id="art-results" ref={list} className="h-[50dvh] overflow-y-auto">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
          {names.map((name) => (
            <Button
              key={name}
              aria-pressed={name === picked}
              className="flex flex-col items-center gap-1 text-center [overflow-wrap:anywhere] aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-accent"
              onClick={() => setPicked(name)}
            >
              <LazyPicture src={`${REPO}/${ART_DIR}${name}`} list={list} />
              {name}
            </Button>
          ))}
        </div>
        <p className="text-small text-muted" role="status">
          {!names.length && "No picture has that name."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-small text-muted">{picked ?? "Pick a picture first."}</span>
        <Button disabled={!picked} onClick={() => picked && insertArt("text", picked)}>
          Insert in the text
        </Button>
        <Button disabled={!picked} onClick={() => picked && insertArt("backdrop", picked)}>
          Insert behind the page
        </Button>
      </div>
    </div>
  );
}

/** The picker for the faint art the book already has. */
export function ArtDialog() {
  const open = useAppStore((s) => s.dialogs.art);
  return (
    <Dialog
      id="art-dialog"
      labelledBy="art-title"
      open={open}
      onClose={() => dialogClosed("art")}
      closeOnBackdrop
      size="lg"
    >
      <DialogTitle id="art-title">The book's art</DialogTitle>
      {open && <Art />}
      <DialogActions>
        <Button type="submit">Close</Button>
      </DialogActions>
    </Dialog>
  );
}
