import assert from "node:assert/strict";
import { test } from "node:test";
import { mapEditorFrameUrl, parseMapEditorMessage } from "../../shared/map-editor.ts";

const source = "homm3-map-editor";

/** A PNG's signature and IHDR, which is all the size reader needs. */
function png(): ArrayBuffer {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  view.setUint32(12, 0x49484452);
  view.setUint32(16, 800);
  view.setUint32(20, 600);
  return bytes.buffer;
}

test("accepts every message type", () => {
  assert.deepEqual(parseMapEditorMessage({ source, type: "ready" }), { type: "ready" });
  assert.deepEqual(parseMapEditorMessage({ source, type: "state", dirty: true, empty: false }), {
    type: "state",
    dirty: true,
    empty: false,
  });
  const buffer = png();
  assert.deepEqual(parseMapEditorMessage({ source, type: "map", png: buffer, map: "eJw =\n" }), {
    type: "map",
    png: new Uint8Array(buffer),
    map: "eJw=",
  });
  for (const step of ["load", "export"]) {
    assert.deepEqual(parseMapEditorMessage({ source, type: "failed", step }), { type: "failed", step });
  }
});

test("rejects anything else", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, 0, 10, 0, 10, 1, 1, 0x11, 0]).buffer;
  const rejected: unknown[] = [
    null,
    "ready",
    { type: "ready" },
    { source: "someone-else", type: "ready" },
    { source, type: "load", map: "" },
    { source, type: "state", dirty: "true", empty: false },
    { source, type: "state", dirty: true },
    { source, type: "failed", step: "save" },
    { source, type: "map", png: new Uint8Array(png()), map: "eJw=" },
    { source, type: "map", png: png(), map: 1 },
    { source, type: "map", png: jpeg, map: "eJw=" },
    { source, type: "map", png: png().slice(0, 12), map: "eJw=" },
    { source, type: "map", png: png(), map: "" },
    { source, type: "map", png: png(), map: " \n" },
    { source, type: "map", png: png(), map: "<script>" },
  ];
  for (const data of rejected) assert.equal(parseMapEditorMessage(data), null, JSON.stringify(data));
});

test("the frame URL names the embedding origin", () => {
  assert.equal(
    mapEditorFrameUrl("https://example.org/editor/", "http://localhost:5173"),
    "https://example.org/editor/?embed=http%3A%2F%2Flocalhost%3A5173",
  );
  assert.equal(
    mapEditorFrameUrl("https://example.org/?lang=pl", "https://a.example"),
    "https://example.org/?lang=pl&embed=https%3A%2F%2Fa.example",
  );
});
