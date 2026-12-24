// The postMessage protocol with the map editor embedded in an iframe. The
// editor loads a third-party script, so everything it sends is hostile until
// parsed here.

import { imageSize } from "./image-check.ts";
import { normalizeMapCode } from "./upload-names.ts";

/** A message from the map editor, checked. A "map" holds a PNG and a non-empty save string. */
export type MapEditorMessage =
  | { type: "ready" }
  | { type: "state"; dirty: boolean; empty: boolean }
  | { type: "map"; png: Uint8Array; map: string }
  | { type: "failed"; step: "load" | "export" };

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** Validates untrusted event.data; null for anything else. */
export function parseMapEditorMessage(data: unknown): MapEditorMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const message = data as Record<string, unknown>;
  if (message.source !== "homm3-map-editor") return null;
  switch (message.type) {
    case "ready":
      return { type: "ready" };
    case "state": {
      const { dirty, empty } = message;
      return typeof dirty === "boolean" && typeof empty === "boolean" ? { type: "state", dirty, empty } : null;
    }
    case "map": {
      if (!(message.png instanceof ArrayBuffer) || typeof message.map !== "string") return null;
      const png = new Uint8Array(message.png);
      // imageSize reads JPEG too, so the signature is checked first.
      if (!PNG_SIGNATURE.every((byte, i) => png[i] === byte) || !imageSize(png)) return null;
      const map = normalizeMapCode(message.map);
      return map ? { type: "map", png, map } : null;
    }
    case "failed": {
      const { step } = message;
      return step === "load" || step === "export" ? { type: "failed", step } : null;
    }
    default:
      return null;
  }
}

/** The iframe's address: the editor, told which origin embeds it. */
export function mapEditorFrameUrl(base: string, origin: string): string {
  return `${base}${base.includes("?") ? "&" : "?"}embed=${encodeURIComponent(origin)}`;
}
