// The handles over the shown PDF's maps: the reader drags a map, also to another
// page, or resizes it by a corner. Plain DOM in one layer over the pages, like
// the change marks in pages.ts. Nothing here touches the source: a drop is
// reported to the host.

import {
  atColumnEdges,
  boxAt,
  CORNERS,
  type Corner,
  captionNear,
  edgeSpeed,
  middleDistance,
  nearestSpan,
  othersText,
  overText,
  resizedBox,
  resizedToColumn,
  SAME_PT,
  samePlace,
  snapped,
  tagText,
} from "../../shared/map-box.ts";
import type { PlacedMap } from "../../shared/map-place.ts";
import type { PageRect } from "../../shared/page-diff.ts";
import type { TextRun } from "../../shared/page-match.ts";
import type { PageSize } from "./pages.ts";

/** How far the pointer moves before a press is a drag, in px. */
const DRAG_START_PX = 3;
/** How near the middles must be for the map to snap into a free column, in PDF points (1.5 cm). */
const SNAP_PT = 43;

export interface MapDragHost {
  /** the pane's scrolling body */
  body: HTMLElement;
  /** the current .pdf-pages element, or null */
  container(): HTMLElement | null;
  /** each drawn page's size in PDF points */
  sizes(): readonly PageSize[];
  /** the shown PDF's maps; movable says whether that one may be dragged now */
  maps(): readonly PlacedMap[];
  movable(index: number): boolean;
  /** whether one of its captions may be dragged by itself */
  captionMovable(index: number, caption: number): boolean;
  /** a page's text, 1-based */
  runs(page: number): Promise<TextRun[]>;
  /** the map was dropped: a new box in PDF points on a 1-based page */
  onDrop(index: number, page: number, box: PageRect): void;
  /** one of its captions was dropped, on the map's own page */
  onCaptionDrop(index: number, caption: number, box: PageRect): void;
  /** a double-click on a map */
  onOpen(index: number): void;
}

/** Draws the handles for the shown pages again; call after every render, stretch or zoom. */
export interface MapDrag {
  refresh(): void;
  detach(): void;
}

/** One press on a handle, and the drag it may become. */
interface Drag {
  pointerId: number;
  index: number;
  map: PlacedMap;
  mapCount: number;
  /** what moves: the map, or one of its captions with its number */
  item: PlacedMap;
  caption: number | null;
  /** null drags the item; a corner resizes the map */
  corner: Corner | null;
  handle: HTMLElement;
  container: HTMLElement;
  /** where the press was, and where the pointer is now, in client px */
  startX: number;
  startY: number;
  x: number;
  y: number;
  alt: boolean;
  /** from the pressed point (the map's middle, or its corner) to the pointer, in PDF points */
  grabX: number;
  grabY: number;
  /** null until the pointer has moved far enough */
  ghost: { box: HTMLElement; tag: HTMLElement; dim: HTMLElement; landing: HTMLElement } | null;
  /** each page's text once read, without the map's own words; null while reading */
  runs: Map<number, TextRun[] | null>;
  /** where a drop now would put the map */
  target: { page: number; box: PageRect };
  frame: number;
  listening: AbortController;
}

function element(className: string): HTMLElement {
  const made = document.createElement("div");
  made.className = className;
  return made;
}

/** Places an element of the layer over a box of a page. The layer's origin is the pages' offset parent's. */
function place(target: HTMLElement, page: HTMLElement, size: PageSize, box: PageRect): void {
  const ratio = page.offsetWidth / size.width;
  target.style.left = `${page.offsetLeft + box.left * ratio}px`;
  target.style.top = `${page.offsetTop + box.top * ratio}px`;
  target.style.width = `${box.width * ratio}px`;
  target.style.height = `${box.height * ratio}px`;
}

/** The map's pixels, cut from its page's canvas; blank while that page is not drawn. */
function cutMap(source: HTMLElement, size: PageSize, box: PageRect): HTMLCanvasElement {
  const cut = document.createElement("canvas");
  if (!(source instanceof HTMLCanvasElement) || !source.width || !source.height) return cut;
  // Device pixels per point, whatever the canvas's size on screen.
  const scale = source.width / size.width;
  cut.width = Math.max(Math.round(box.width * scale), 1);
  cut.height = Math.max(Math.round(box.height * scale), 1);
  cut
    .getContext("2d")
    ?.drawImage(
      source,
      box.left * scale,
      box.top * scale,
      box.width * scale,
      box.height * scale,
      0,
      0,
      cut.width,
      cut.height,
    );
  return cut;
}

export function attachMapDrag(host: MapDragHost): MapDrag {
  let drag: Drag | null = null;

  const pagesOf = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>(".pdf-page")];

  /** Replaces the layer with fresh handles, dropping whatever a drop left behind. */
  function draw(): void {
    const container = host.container();
    if (!container) return;
    container.querySelector(".map-drag")?.remove();
    const pages = pagesOf(container);
    const sizes = host.sizes();
    const layer = element("map-drag");
    host.maps().forEach((map, index) => {
      const page = pages[map.page - 1];
      const size = sizes[map.page - 1];
      if (!page || !size || !host.movable(index)) return;
      const handle = element("map-handle");
      handle.tabIndex = -1;
      for (const corner of CORNERS) {
        const grip = element(`map-corner map-corner-${corner}`);
        grip.dataset.corner = corner;
        handle.append(grip);
      }
      place(handle, page, size, map);
      handle.addEventListener("pointerdown", (event) => press(event, index, handle, container));
      handle.addEventListener("dblclick", () => host.onOpen(index));
      layer.append(handle);
      map.captions.forEach((box, caption) => {
        if (!host.captionMovable(index, caption)) return;
        const words = element("map-handle map-caption");
        words.tabIndex = -1;
        place(words, page, size, box);
        words.addEventListener("pointerdown", (event) => press(event, index, words, container, caption));
        words.addEventListener("dblclick", () => host.onOpen(index));
        layer.append(words);
      });
    });
    if (!layer.childElementCount) return;
    // A size of its own, which cuts the ghost: hanging over the edge, it must not make the pane scroll.
    layer.style.width = `${container.offsetLeft + container.offsetWidth}px`;
    layer.style.height = `${container.offsetTop + container.offsetHeight}px`;
    container.append(layer);
  }

  /** Whether the pages and the map under the drag are still the ones it started on. */
  function stillValid(current: Drag): boolean {
    const maps = host.maps();
    const map = maps[current.index];
    return (
      host.container() === current.container &&
      current.container.isConnected &&
      current.handle.isConnected &&
      maps.length === current.mapCount &&
      map !== undefined &&
      map.name === current.map.name &&
      samePlace(current.map, map.page, map)
    );
  }

  function press(
    event: PointerEvent,
    index: number,
    handle: HTMLElement,
    container: HTMLElement,
    caption: number | null = null,
  ): void {
    if (drag || !event.isPrimary || event.button !== 0 || !host.movable(index)) return;
    const map = host.maps()[index];
    const page = map && pagesOf(container)[map.page - 1];
    const size = map && host.sizes()[map.page - 1];
    if (!map || !page || !size) return;
    // No text selection and no native drag of what is under the handle.
    event.preventDefault();
    handle.focus({ preventScroll: true });
    handle.setPointerCapture(event.pointerId);

    const grip = event.target instanceof HTMLElement ? event.target.dataset.corner : undefined;
    const corner = CORNERS.find((name) => name === grip) ?? null;
    const rect = page.getBoundingClientRect();
    const ratio = rect.width / size.width;
    const item: PlacedMap = caption === null ? map : { ...map, ...map.captions[caption] };
    const grabbed = {
      x: item.left + item.width * (corner === null ? 0.5 : corner.endsWith("e") ? 1 : 0),
      y: item.top + item.height * (corner === null ? 0.5 : corner.startsWith("s") ? 1 : 0),
    };
    const current: Drag = {
      pointerId: event.pointerId,
      index,
      map,
      mapCount: host.maps().length,
      item,
      caption,
      corner,
      handle,
      container,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      alt: event.altKey,
      grabX: (event.clientX - rect.left) / ratio - grabbed.x,
      grabY: (event.clientY - rect.top) / ratio - grabbed.y,
      ghost: null,
      runs: new Map(),
      target: { page: map.page, box: item },
      frame: 0,
      listening: new AbortController(),
    };
    drag = current;

    const { signal } = current.listening;
    window.addEventListener("pointermove", move, { signal });
    window.addEventListener("pointerup", up, { signal });
    window.addEventListener("pointercancel", lose, { signal });
    window.addEventListener("keydown", key, { signal, capture: true });
    window.addEventListener("keyup", key, { signal, capture: true });
  }

  function move(event: PointerEvent): void {
    const current = drag;
    if (!current || event.pointerId !== current.pointerId) return;
    current.x = event.clientX;
    current.y = event.clientY;
    current.alt = event.altKey;
    if (!current.ghost) {
      if (Math.hypot(current.x - current.startX, current.y - current.startY) < DRAG_START_PX) return;
      if (!stillValid(current) || !lift(current)) {
        cancel();
        return;
      }
      let last = performance.now();
      const step = (now: number) => {
        if (drag !== current) return;
        if (!stillValid(current)) {
          cancel();
          return;
        }
        const { top, bottom } = host.body.getBoundingClientRect();
        const speed = edgeSpeed(current.y, top, bottom);
        if (speed) host.body.scrollTop += (speed * Math.max(now - last, 0)) / 1000;
        last = now;
        // Every frame: the wheel and the edge scroll move the pages under a still pointer.
        follow(current);
        current.frame = requestAnimationFrame(step);
      };
      current.frame = requestAnimationFrame(step);
    }
    follow(current);
  }

  /** Makes the ghost and dims the old place. False when the map's page is gone. */
  function lift(current: Drag): boolean {
    const { map, item, caption, container, handle } = current;
    const page = pagesOf(container)[map.page - 1];
    const size = host.sizes()[map.page - 1];
    const layer = handle.parentElement;
    if (!page || !size || !layer) return false;
    const dim = element("map-dim");
    place(dim, page, size, item);
    const box = element("map-ghost");
    const tag = element("map-tag");
    const landing = element("map-landing");
    box.append(cutMap(page, size, item), tag);
    if (caption === null) {
      const ratio = page.offsetWidth / size.width;
      for (const words of map.captions) {
        // Over the map it is in the map's own picture already.
        if (words.top < map.top + map.height && words.top + words.height > map.top) continue;
        const cut = cutMap(page, size, words);
        cut.className = "map-words";
        cut.style.width = `${words.width * ratio}px`;
        cut.style.height = `${words.height * ratio}px`;
        cut.style.left = `${((words.left + words.width / 2 - map.left) / map.width) * 100}%`;
        cut.style.top = `${((words.top + words.height / 2 - map.top) / map.height) * 100}%`;
        box.append(cut);
      }
    }
    layer.append(dim, landing, box);
    handle.classList.add("map-held");
    handle.style.cursor =
      current.corner === null ? "grabbing" : ["nw", "se"].includes(current.corner) ? "nwse-resize" : "nesw-resize";
    current.ghost = { box, tag, dim, landing };
    return true;
  }

  /** The page's text without the map's own words, read once per drag; null until it is here. */
  function runsOf(current: Drag, page: number): TextRun[] | null {
    const known = current.runs.get(page);
    if (known !== undefined) return known;
    current.runs.set(page, null);
    host.runs(page).then(
      (runs) => {
        current.runs.set(page, page === current.map.page ? othersText(runs, current.map) : runs);
        if (drag === current) follow(current);
      },
      (error) => console.warn("The page's text could not be read:", error),
    );
    return null;
  }

  /** Puts the ghost where the pointer asks for it. */
  function follow(current: Drag): void {
    const { map, item, caption, ghost, container, corner } = current;
    if (!ghost) return;
    const pages = pagesOf(container);
    const sizes = host.sizes();
    const rects = pages.map((page) => page.getBoundingClientRect());

    let index = map.page - 1;
    if (corner === null && caption === null) {
      // The page under the ghost's middle, at the scale of the map's own page.
      const own = rects[index];
      const ownSize = sizes[index];
      if (!own || !ownSize) return;
      index = nearestSpan(current.y - (current.grabY * own.width) / ownSize.width, rects);
    }
    const rect = rects[index];
    const size = sizes[index];
    const page = pages[index];
    if (!rect || !size || !page) return;
    const ratio = rect.width / size.width;
    const x = (current.x - rect.left) / ratio - current.grabX;
    const y = (current.y - rect.top) / ratio - current.grabY;

    const number = index + 1;
    const runs = runsOf(current, number);
    // Where a drop puts the map, and where the ghost is: under the pointer, over
    // an edge or between two pages too, unless the map snaps or a column's edge holds it.
    let box: PageRect;
    let held: PageRect;
    if (caption !== null) {
      box = { left: x - item.width / 2, top: y - item.height / 2, width: item.width, height: item.height };
      if (!current.alt) box = captionNear(box, map);
      box = boxAt(box.left + box.width / 2, box.top + box.height / 2, box.width, box.height, size);
      held = box;
    } else if (corner === null) {
      held = { left: x - map.width / 2, top: y - map.height / 2, width: map.width, height: map.height };
      const taken = host
        .maps()
        .filter((other, at) => at !== current.index && other.page === number)
        .flatMap((other) => [other, ...other.captions]);
      const snap = runs && !current.alt ? snapped(held, runs, taken) : null;
      if (snap && middleDistance(held, snap) <= SNAP_PT) held = snap;
      else if (!current.alt) held = atColumnEdges(held);
      box = boxAt(held.left + held.width / 2, held.top + held.height / 2, held.width, held.height, size);
    } else {
      box = resizedBox(map, corner, x, y, size);
      if (!current.alt) box = resizedToColumn(box, corner, size);
      held = box;
    }
    current.target = { page: number, box };

    place(ghost.box, page, size, held);
    place(ghost.landing, page, size, box);
    ghost.landing.hidden = middleDistance(held, box) < SAME_PT;
    // A stretch of the pages may have come since the drag began.
    const home = pages[map.page - 1];
    const homeSize = sizes[map.page - 1];
    if (home && homeSize) place(ghost.dim, home, homeSize, item);
    ghost.box.classList.toggle("map-over-text", runs !== null && overText(box, runs));
    ghost.tag.textContent = caption === null ? tagText(map, number, box.width) : "";
  }

  /** Stops listening to the pointer and the keys. The drawing stays. */
  function release(): Drag | null {
    const current = drag;
    if (!current) return null;
    drag = null;
    current.listening.abort();
    cancelAnimationFrame(current.frame);
    if (current.handle.hasPointerCapture(current.pointerId)) current.handle.releasePointerCapture(current.pointerId);
    return current;
  }

  /** Ends the press with nothing changed. */
  function cancel(): void {
    // A plain click keeps its handle: a redraw would lose the double-click.
    if (release()?.ghost) draw();
  }

  function up(event: PointerEvent): void {
    const current = drag;
    if (!current || event.pointerId !== current.pointerId) return;
    if (!current.ghost) {
      cancel();
      return;
    }
    current.x = event.clientX;
    current.y = event.clientY;
    current.alt = event.altKey;
    if (!stillValid(current)) {
      cancel();
      return;
    }
    follow(current);
    const { page, box } = current.target;
    const sheet = pagesOf(current.container)[page - 1];
    const size = host.sizes()[page - 1];
    if (sheet && size) place(current.ghost.box, sheet, size, box);
    current.ghost.landing.hidden = true;
    if (samePlace(current.item, page, box)) {
      cancel();
      return;
    }
    release();
    // The ghost and the dimmed place stay until the next refresh, so nothing
    // jumps back while the build runs. The handles are out of date: they go.
    for (const handle of current.handle.parentElement?.querySelectorAll(".map-handle") ?? []) handle.remove();
    if (current.caption === null) host.onDrop(current.index, page, box);
    else host.onCaptionDrop(current.index, current.caption, box);
  }

  function lose(event: PointerEvent): void {
    if (event.pointerId === drag?.pointerId) cancel();
  }

  function key(event: KeyboardEvent): void {
    const current = drag;
    if (!current) return;
    if (event.key === "Escape" && event.type === "keydown") {
      // The key is the drag's alone.
      event.preventDefault();
      event.stopPropagation();
      cancel();
    } else if (event.key === "Alt") {
      // Also keeps the browser's menu from taking the focus.
      event.preventDefault();
      current.alt = event.type === "keydown";
      follow(current);
    }
  }

  draw();
  return {
    refresh(): void {
      // A drag on the same pages goes on: it reads their places as it moves.
      if (drag && stillValid(drag)) return;
      release();
      draw();
    },
    detach(): void {
      release();
      host.container()?.querySelector(".map-drag")?.remove();
    },
  };
}
