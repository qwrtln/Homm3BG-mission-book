import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { headerPictureIn, headerPictureLabel } from "../../../shared/header-pictures.ts";
import type { ImageKind } from "../../../shared/image-check.ts";
import { headerArgument } from "../../../shared/typst-source.ts";
import { MAPS_DIR, MAX_MAP_FILES, MAX_PLAYERS, normalizeMapCode } from "../../../shared/upload-names.ts";
import { type BookMap, bookMapsIn, followMapNames, replaceBookMap } from "../../modules/book-map.ts";
import { REPO } from "../../modules/config.ts";
import { openHeaderPictures } from "../../modules/header-picture.ts";
import { editBookMapCopy, openMapEditor } from "../../modules/map-editor.ts";
import {
  addHeaderFile,
  addMapFiles,
  commitHeaderName,
  commitMapCode,
  commitMapName,
  mapRenameValue,
  removeHeader,
  removeMap,
  renameHeader,
  renameMap,
  setMapCode,
  shrinkUpload,
  toggleMapCount,
} from "../../modules/upload-panel.ts";
import { updateFields } from "../../modules/wizard.ts";
import { type MapUpload, type PendingUpload, type UploadPanelId, type UploadStatus, useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";
import { Checkbox } from "../ui/Checkbox.tsx";
import { useFileDrops } from "./useFileDrops.ts";

/** The element ids, field classes and labelling each place that draws a panel gives it. */
const LOOK: Record<UploadPanelId, { prefix: string; field: string; status: string }> = {
  dialog: { prefix: "upload", field: "upload-field", status: "upload-status" },
  wizard: { prefix: "wizard", field: "wizard-field wizard-upload", status: "wizard-status" },
};

export interface UploadPanelProps {
  panel: UploadPanelId;
  /** Which fields to draw: the dialog draws both, the wizard one in each of two panes. */
  show?: "header" | "maps" | "both";
  headerHint: ReactNode;
  mapsHint: ReactNode;
  /** Whether a layout offers the map editor's save string. */
  mapCodes?: boolean;
}

/** A field's status line: its hint, or why the last pick was refused. */
export function Status({
  id,
  className,
  status,
  hint,
}: {
  id: string;
  className: string;
  status: UploadStatus;
  hint: ReactNode;
}) {
  return (
    <span id={id} className={`${className}${status.kind === "hint" ? "" : " bad"}`}>
      {status.kind === "hint" && hint}
      {status.kind === "text" && status.text}
      {status.kind === "mapCode" && (
        <>
          A map editor save string is one line of letters, digits, <code>+</code>, <code>/</code> and <code>=</code>.
          Paste it again.
        </>
      )}
    </span>
  );
}

function fileSize(bytes: number): string {
  return bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1e6).toFixed(1)} MB`;
}

/** What the image check says about an upload; nothing when the image is fine. */
function checkText(kind: ImageKind, { check }: PendingUpload): string {
  if (check.verdict === "ok") return "";
  if (check.verdict === "unreadable")
    return "This file cannot be read as an image. Export it again and add the new file.";
  const size = `${check.size.width} × ${check.size.height} px`;
  if (check.verdict === "large") return `${size}, ${fileSize(check.bytes)}. More than print needs.`;
  const [thing, fix] = {
    map: ["A map", "export it"],
    header: ["A header", "use one"],
    art: ["A picture", "use one"],
  }[kind];
  return `${size}. ${thing} this small prints blurry: ${fix} at least ${check.minWidth} px wide.`;
}

const SHRINK_NOTES = {
  idle: "",
  running: "",
  failed: " Shrinking failed. The original is kept.",
  notSmaller: " Not made smaller: the original has fewer bytes.",
};

/**
 * The card's line on the image's size, with the button that shrinks a large
 * one. The wording carries the warning, so it does not rest on color.
 */
export function ImageCheckLine({
  panel,
  upload,
  kind,
  target,
  fallback,
}: {
  panel: UploadPanelId;
  upload: PendingUpload;
  kind: ImageKind;
  /** Names the image in the button's accessible name. */
  target: string;
  /** Takes the focus when a shrink takes the button away. */
  fallback: RefObject<HTMLInputElement | null>;
}) {
  const { check, shrink, id } = upload;
  const button = useRef<HTMLButtonElement>(null);
  const asked = useRef(false);

  // A button disabled while it has the focus drops it on the page.
  useEffect(() => {
    if (!asked.current || shrink === "running") return;
    asked.current = false;
    const { activeElement, body } = document;
    if (activeElement === body || activeElement === null) (button.current ?? fallback.current)?.focus();
  }, [shrink, fallback]);

  const warns = check.verdict === "small" || check.verdict === "unreadable";
  return (
    <div className="upload-check">
      <span role="status" className={warns ? "warns" : undefined}>
        {checkText(kind, upload)}
        {SHRINK_NOTES[shrink]}
      </span>
      {check.verdict === "large" && (
        <Button
          ref={button}
          size="compact"
          aria-label={`Shrink to ${check.maxWidth} px, ${target}`}
          disabled={shrink === "running"}
          onClick={() => {
            asked.current = true;
            void shrinkUpload(panel, id);
          }}
        >
          Shrink to {check.maxWidth} px
        </Button>
      )}
    </div>
  );
}

/** What marks the card a double-click on the PDF asked for, and lets it take the focus. */
function markProps(marked: boolean) {
  return marked ? { "data-marked": true, tabIndex: -1 } : {};
}

/** The card for a header picture picked from the book's own. A scenario always names one, so only the wizard's can be removed. */
function PickedPicture({ panel, path, marked }: { panel: UploadPanelId; path: string; marked: boolean }) {
  return (
    <div className="upload-card" id={`${LOOK[panel].prefix}-header-picked`} {...markProps(marked)}>
      <div className="upload-card-body">
        <div className="upload-card-head">
          <span className="upload-card-title">Header</span>
          <span className="orig-name">{headerPictureLabel(path)}</span>
          {panel === "wizard" && (
            <button
              type="button"
              id="wizard-header-picked-remove"
              className="upload-remove"
              aria-label="Remove header image"
              title="Remove the header image"
              onClick={() => updateFields({ headerPick: null })}
            >
              ×
            </button>
          )}
        </div>
      </div>
      <img className="upload-preview" src={`${REPO}/${path}`} alt={headerPictureLabel(path)} />
    </div>
  );
}

function HeaderField({ panel, headerHint }: { panel: UploadPanelId; headerHint: ReactNode }) {
  const { prefix, field, status } = LOOK[panel];
  const header = useAppStore((s) => s.uploadPanels[panel].header);
  const headerName = useAppStore((s) => s.uploadPanels[panel].headerName);
  const picked = useAppStore((s) => (panel === "wizard" ? s.wizard.fields.headerPick : headerPictureIn(s.editorText)));
  // The picker writes into the header's image argument, which an old .tex draft lacks.
  const pickable = useAppStore((s) => panel === "wizard" || headerArgument(s.editorText, "image") !== null);
  const headerStatus = useAppStore((s) => s.uploadPanels[panel].headerStatus);
  const asked = useAppStore((s) => panel === "dialog" && s.imagesFocus?.kind === "header");
  const input = useRef<HTMLInputElement>(null);
  const rename = useRef<HTMLInputElement>(null);
  const drops = useFileDrops((files) => void addHeaderFile(panel, files[0]));

  return (
    <div className={`${field}${drops.over ? " drop-target" : ""}`} id={`${prefix}-header-field`} {...drops.handlers}>
      {panel === "dialog" && <label htmlFor={`${prefix}-header`}>Header image</label>}
      <input
        ref={input}
        type="file"
        id={`${prefix}-header`}
        {...(panel === "wizard" ? { "aria-labelledby": "wizard-header-label" } : {})}
        accept=".png,.jpg,.jpeg,image/png,image/jpeg"
        hidden
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          event.target.value = ""; // so the same picker can add the next file
          void addHeaderFile(panel, file);
        }}
      />
      <div
        className="upload-card"
        id={`${prefix}-header-card`}
        hidden={header === null}
        {...markProps(asked && !picked)}
      >
        <div className="upload-card-body">
          <div className="upload-card-head">
            <span className="upload-card-title">Header</span>
            <span className="orig-name" id={`${prefix}-header-orig`}>
              {header?.originalName ?? ""}
            </span>
            <button
              type="button"
              id={`${prefix}-header-remove`}
              className="upload-remove"
              aria-label="Remove header image"
              title="Remove the header image"
              onClick={() => removeHeader(panel)}
            >
              ×
            </button>
          </div>
          <input
            ref={rename}
            type="text"
            id={`${prefix}-header-name`}
            className="upload-rename"
            placeholder="target filename"
            aria-label="Header image target filename"
            value={headerName}
            onChange={(event) => renameHeader(panel, event.target.value)}
            onBlur={() => commitHeaderName(panel)}
          />
          {header && (
            <ImageCheckLine
              key={header.id}
              panel={panel}
              upload={header}
              kind="header"
              target="header image"
              fallback={rename}
            />
          )}
        </div>
        <img
          className="upload-preview"
          id={`${prefix}-header-preview`}
          // biome-ignore lint/a11y/noRedundantAlt: the preview has always carried this name
          alt="Header image preview"
          src={header?.preview}
        />
      </div>
      {picked && <PickedPicture panel={panel} path={picked} marked={asked} />}
      <div className="flex flex-wrap gap-2">
        {pickable && (
          <Button id={`${prefix}-header-pick`} onClick={() => openHeaderPictures(panel)}>
            Choose from library
          </Button>
        )}
        <Button id={`${prefix}-header-add`} onClick={() => input.current?.click()}>
          Upload an image
        </Button>
      </div>
      <Status id={`${prefix}-header-status`} className={status} status={headerStatus} hint={headerHint} />
    </div>
  );
}

/** One layout's card: its name, the player counts it is for and, in the dialog, the map editor's save string. */
function MapRow({
  panel,
  item,
  index,
  mapCodes,
}: {
  panel: UploadPanelId;
  item: MapUpload;
  index: number;
  mapCodes: boolean;
}) {
  const n = index + 1;
  const marked = useAppStore((s) => s.imagesFocus?.kind === "map" && s.imagesFocus.id === item.id);
  const badCode = normalizeMapCode(item.mapCode) === null;
  const rename = useRef<HTMLInputElement>(null);

  return (
    <div className="upload-card upload-map" data-index={index} {...markProps(marked)}>
      <div className="upload-card-body">
        <div className="upload-card-head">
          <span className="upload-card-title">Layout {n}</span>
          <span className="orig-name">{item.originalName}</span>
          <button
            type="button"
            className="upload-remove"
            aria-label={`Remove layout ${n}`}
            title="Remove this layout"
            onClick={() => removeMap(panel, index)}
          >
            ×
          </button>
        </div>
        <input
          ref={rename}
          type="text"
          className="upload-rename"
          aria-label={`Target filename for layout ${n}`}
          value={mapRenameValue(panel, item)}
          onChange={(event) => renameMap(panel, index, event.target.value)}
          onBlur={() => {
            commitMapName(panel, index);
            if (panel === "dialog") followMapNames();
          }}
        />
        <ImageCheckLine panel={panel} upload={item} kind="map" target={`layout ${n}`} fallback={rename} />
        <fieldset className="upload-players">
          <legend>Players</legend>
          {Array.from({ length: MAX_PLAYERS }, (_, k) => k + 1).map((count) => (
            <Checkbox
              key={count}
              className="upload-player"
              align="center"
              value={count}
              label={String(count)}
              checked={item.counts.includes(count)}
              onChange={(event) => {
                toggleMapCount(panel, index, count, event.target.checked);
                if (panel === "dialog") followMapNames();
              }}
            />
          ))}
        </fieldset>
        {mapCodes && (
          <label className="upload-mapfile">
            <span>
              Map editor string <span className="optional">(optional)</span>
            </span>
            <input
              type="text"
              className="upload-mapfile-input"
              spellCheck={false}
              autoComplete="off"
              placeholder="Paste the string the map editor exports"
              aria-label={`Map editor string for layout ${n}`}
              value={item.mapCode}
              aria-invalid={badCode ? "true" : undefined}
              onChange={(event) => setMapCode(panel, index, event.target.value)}
              onBlur={() => commitMapCode(panel, index)}
            />
          </label>
        )}
        {normalizeMapCode(item.mapCode) && (
          <Button
            size="compact"
            className="self-start"
            aria-label={`Edit layout ${n} in the map editor`}
            onClick={() => openMapEditor(panel, item.id)}
          >
            Edit map
          </Button>
        )}
      </div>
      <img className="upload-preview" src={item.preview} alt={`Layout ${n} preview`} />
    </div>
  );
}

/** A map of the book that the scenario shows. Nothing is staged for it, so it can only be swapped for one that is. */
function BookMapCard({ map, full }: { map: BookMap; full: boolean }) {
  const marked = useAppStore((s) => s.imagesFocus?.kind === "book-map" && s.imagesFocus.name === map.name);
  const input = useRef<HTMLInputElement>(null);
  const reason = full
    ? `${MAX_MAP_FILES} layouts is the limit. Remove one first.`
    : map.layout === null
      ? "No saved layout to edit."
      : "";

  return (
    <div className="upload-card upload-book-map" data-map={map.name} {...markProps(marked)}>
      <div className="upload-card-body">
        <div className="upload-card-head">
          <span className="upload-card-title">Book map</span>
          <span className="orig-name">{map.name}</span>
        </div>
        <input
          ref={input}
          type="file"
          accept=".png,image/png"
          hidden
          onChange={(event) => {
            const [file] = event.target.files ?? [];
            event.target.value = "";
            void replaceBookMap(map.name, file);
          }}
        />
        <div className="flex flex-wrap gap-2">
          {map.layout !== null && (
            <Button
              size="compact"
              disabled={full}
              aria-label={`Edit this map, ${map.name}`}
              onClick={() => void editBookMapCopy(map.name, map.layout as string)}
            >
              Edit this map
            </Button>
          )}
          <Button
            size="compact"
            disabled={full}
            aria-label={`Replace with a PNG, ${map.name}`}
            onClick={() => input.current?.click()}
          >
            Replace with a PNG
          </Button>
        </div>
        {reason && <span className="upload-status">{reason}</span>}
      </div>
      <img className="upload-preview" src={`${REPO}/${MAPS_DIR}${map.name}`} alt={map.name} loading="lazy" />
    </div>
  );
}

/** The book's maps the open scenario shows, in the dialog only. */
function BookMaps() {
  // Read only while the dialog is open: every edit of the source would parse it again.
  const source = useAppStore((s) => (s.dialogs.upload ? s.editorText : ""));
  const path = useAppStore((s) => s.chosenPath);
  const uploads = useAppStore((s) => s.uploadPanels.dialog.maps);
  const maps = bookMapsIn(path, source, uploads);
  if (!maps.length) return null;
  return (
    <div className="upload-rename-list" id="upload-book-maps">
      {maps.map((map) => (
        <BookMapCard key={map.name} map={map} full={uploads.length >= MAX_MAP_FILES} />
      ))}
    </div>
  );
}

function MapsField({ panel, mapsHint, mapCodes }: { panel: UploadPanelId; mapsHint: ReactNode; mapCodes: boolean }) {
  const { prefix, field, status } = LOOK[panel];
  const maps = useAppStore((s) => s.uploadPanels[panel].maps);
  const mapsStatus = useAppStore((s) => s.uploadPanels[panel].mapsStatus);
  const input = useRef<HTMLInputElement>(null);
  const drops = useFileDrops((files) => void addMapFiles(panel, files));

  return (
    <div className={`${field}${drops.over ? " drop-target" : ""}`} id={`${prefix}-maps-field`} {...drops.handlers}>
      {panel === "dialog" && <label htmlFor={`${prefix}-maps`}>Maps</label>}
      <input
        ref={input}
        type="file"
        id={`${prefix}-maps`}
        {...(panel === "wizard" ? { "aria-label": "Map images" } : {})}
        accept=".png,image/png"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = ""; // so the same picker adds the next layout
          void addMapFiles(panel, files);
        }}
      />
      <div className="upload-rename-list" id={`${prefix}-maps-names`} hidden={maps.length === 0}>
        {maps.map((item, index) => (
          <MapRow key={item.id} panel={panel} item={item} index={index} mapCodes={mapCodes} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          id={`${prefix}-maps-draw`}
          variant={maps.length ? undefined : "primary"}
          disabled={maps.length >= MAX_MAP_FILES}
          onClick={() => openMapEditor(panel)}
        >
          {maps.length ? "Draw another map" : "Draw a map"}
        </Button>
        <Button id={`${prefix}-maps-add`} onClick={() => input.current?.click()}>
          {maps.length ? "Upload another PNG" : "Upload a PNG"}
        </Button>
      </div>
      <Status id={`${prefix}-maps-status`} className={status} status={mapsStatus} hint={mapsHint} />
      {panel === "dialog" && <BookMaps />}
    </div>
  );
}

/**
 * One header image and up to six map layouts, each a card with its preview,
 * the name it is staged under and, for a map, the player counts it is for.
 * A map is drawn in the map editor, the first choice, or uploaded. Files come
 * from the file picker or are dropped on the field.
 * The header's dialog draws both fields; the wizard draws one in each of two
 * panes. Every action is in modules/upload-panel.ts.
 */
export function UploadPanel({ panel, show = "both", headerHint, mapsHint, mapCodes = false }: UploadPanelProps) {
  return (
    <>
      {show !== "header" && <MapsField panel={panel} mapsHint={mapsHint} mapCodes={mapCodes} />}
      {show !== "maps" && <HeaderField panel={panel} headerHint={headerHint} />}
    </>
  );
}
