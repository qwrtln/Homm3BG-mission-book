import { type RefObject, useEffect, useRef, useState } from "react";
import { HEADER_TABS, type HeaderTab, headerPictureIn, searchHeaderPictures } from "../../shared/header-pictures.ts";
import { REPO } from "../modules/config.ts";
import { pickHeaderPicture } from "../modules/header-picture.ts";
import { dialogClosed, useAppStore } from "../store.ts";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogActions, DialogTitle } from "./ui/Dialog.tsx";
import { Tabs } from "./ui/Tabs.tsx";
import { TextInput } from "./ui/TextInput.tsx";

/**
 * A picture that loads once it is near the visible part of the list. The
 * browser's own loading="lazy" reaches so far that it loads the whole list.
 */
function LazyPicture({ src, list }: { src: string; list: RefObject<HTMLElement | null> }) {
  const image = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (near || !image.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { root: list.current, rootMargin: "150px 0px" },
    );
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [near, list]);

  return (
    <img ref={image} src={near ? src : undefined} alt="" decoding="async" className="h-20 w-full object-contain" />
  );
}

/** The search box, the tabs and the pictures of the open tab. Drawn while the dialog is open only, so no picture loads before. */
function Pictures() {
  const picked = useAppStore((s) =>
    s.headerPictureTarget === "wizard" ? s.wizard.fields.headerPick : headerPictureIn(s.editorText),
  );
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<HeaderTab>(HEADER_TABS[0].id);
  const list = useRef<HTMLDivElement>(null);
  const groups = searchHeaderPictures(tab, query);
  const elsewhere = groups.length
    ? undefined
    : HEADER_TABS.find(({ id }) => id !== tab && searchHeaderPictures(id, query).length > 0);

  return (
    <div className="flex w-[min(35rem,calc(100vw-5.25rem))] flex-col gap-2">
      <TextInput
        id="header-picture-search"
        aria-label="Search the library"
        placeholder="Search the library…"
        autoComplete="off"
        className="[font-family:inherit]"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          // Enter would submit the form, which closes the dialog.
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      <Tabs label="Library" tabs={HEADER_TABS} value={tab} onChange={setTab} panel="header-picture-results" />
      <div
        // A new list for each tab, so it starts at the top.
        key={tab}
        id="header-picture-results"
        ref={list}
        role="tabpanel"
        aria-labelledby={`header-picture-results-tab-${tab}`}
        className="h-[50dvh] overflow-y-auto"
      >
        {groups.map(({ title, pictures }) => (
          <section key={title} aria-label={title}>
            <h3 className="my-2 text-body font-bold">{title}</h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
              {pictures.map(({ label, path }) => (
                <Button
                  key={path}
                  aria-pressed={path === picked}
                  className="flex flex-col items-center gap-1 text-center aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-accent"
                  onClick={() => {
                    pickHeaderPicture(path);
                    dialogClosed("headerpicture");
                  }}
                >
                  <LazyPicture src={`${REPO}/${path}`} list={list} />
                  {label}
                </Button>
              ))}
            </div>
          </section>
        ))}
        <p className="text-small text-muted" role="status">
          {!groups.length && !elsewhere && "Nothing in the library has that name."}
          {elsewhere && "Nothing here has that name."}
          {elsewhere && (
            <Button variant="link" className="ml-1" onClick={() => setTab(elsewhere.id)}>
              Show {elsewhere.label}
            </Button>
          )}
        </p>
      </div>
    </div>
  );
}

/** The picker for the header image of the start wizard or of the open scenario: the game's skills and spells, and its heroes in a tab of their own. */
export function HeaderPictureDialog() {
  const open = useAppStore((s) => s.dialogs.headerpicture);
  return (
    <Dialog
      id="header-picture-dialog"
      labelledBy="header-picture-title"
      open={open}
      onClose={() => dialogClosed("headerpicture")}
      closeOnBackdrop
      size="lg"
    >
      <DialogTitle id="header-picture-title">Header image library</DialogTitle>
      {open && <Pictures />}
      <DialogActions>
        <Button type="submit">Close</Button>
      </DialogActions>
    </Dialog>
  );
}
