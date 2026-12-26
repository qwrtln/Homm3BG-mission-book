import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { EngineReply, EngineRequest } from "../../app/engine/typst-worker.ts";
import { type CompileJob, compile, ensureEngine, restartEngine } from "../../app/modules/engine.ts";

/** A worker that answers only what a test tells it to. */
class FakeWorker {
  onmessage: ((event: { data: EngineReply }) => void) | null = null;
  onerror: unknown = null;
  sent: EngineRequest[] = [];

  constructor() {
    workers.push(this);
  }

  postMessage(request: EngineRequest): void {
    this.sent.push(request);
  }

  terminate(): void {}

  reply(data: EngineReply): void {
    this.onmessage?.({ data });
  }

  /** The ids of the compiles it was asked for. */
  ids(): number[] {
    return this.sent.flatMap((request) => (request.type === "compile" ? [request.id] : []));
  }
}

const workers: FakeWorker[] = [];
const latest = (): FakeWorker => workers[workers.length - 1];

Object.assign(globalThis, { Worker: FakeWorker, document: { baseURI: "https://example.test/web/app/" } });

const job = (source: string): CompileJob => ({ main: "main.typ", inputs: {}, source, files: [] });

const compiled = (id: number, stale = false): EngineReply => ({
  type: "compiled",
  id,
  pdf: null,
  diagnostics: [],
  maps: [],
  stale,
});

beforeEach(async () => {
  ensureEngine().catch(() => {});
  restartEngine();
  latest().reply({ type: "ready" });
  await ensureEngine();
});

test("a restart ends every compile that waits", { timeout: 1000 }, async () => {
  const waiting = [compile(job("a.typ")), compile(job("b.typ"))];
  restartEngine();
  for (const result of await Promise.allSettled(waiting)) assert.equal(result.status, "rejected");
});

test("a restart ends the wait for a compiler that has not started", { timeout: 1000 }, async () => {
  restartEngine();
  const ready = ensureEngine();
  restartEngine();
  await assert.rejects(ready);
});

test("compiles behind one that broke the compiler run on the next one", { timeout: 1000 }, async () => {
  const broken = latest();
  const first = compile(job("a.typ"));
  const second = compile(job("b.typ"));
  const [firstId, secondId] = broken.ids();
  broken.reply(compiled(firstId, true));
  assert.equal((await first).id, firstId);

  assert.notEqual(latest(), broken);
  assert.deepEqual(latest().ids(), [secondId]);
  latest().reply({ type: "ready" });
  latest().reply(compiled(secondId));
  assert.equal((await second).id, secondId);
});
