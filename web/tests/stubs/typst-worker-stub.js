// TEST STUB — never shipped. Added to the page by tier-2 tests before the app
// loads: it stands in for the compiler's worker, so no WASM compiler loads and
// nothing compiles. Every other worker, such as pdf.js's, is the real one.
//
// Every call is recorded on globalThis.__stubEngineCalls so a test can assert
// the app drove the compiler correctly: "Worker.init", "Worker.compile" and
// "Worker.warm" (their argument is the request) and "Worker.terminate". A warm
// gets no answer, as from the real worker.
//
// A test that needs a compile in flight sets globalThis.__stubCompileHold to a
// promise; every compile then waits on it before answering. A promise that
// never settles makes a compile that only a stop can end.
//
// A test that needs a particular result (a failed build, given diagnostics)
// sets globalThis.__stubCompileResult to a function; every compile then
// answers with what it returns for the request: { pdf, diagnostics, maps }.
// Without maps the reply has none to drag: [].
//
// globalThis.__stubEngine is the running worker; its reply() sends the page any
// message the real one could.

(() => {
  if (!globalThis.__stubEngineCalls) globalThis.__stubEngineCalls = [];
  const record = (method, args) => globalThis.__stubEngineCalls.push({ method, args });

  // How many pages the stub PDF has: enough that a test can scroll to one
  // that is not the first.
  const STUB_PAGE_COUNT = 3;

  /**
   * Builds a small, deterministic, valid PDF: STUB_PAGE_COUNT A6 pages, each a
   * filled rectangle, with no fonts, so pdf.js draws it without fetching
   * anything. The same bytes every call, so a test can compare Download's
   * output against globalThis.__stubPdfBytes.
   * @returns {Uint8Array} PDF bytes.
   */
  function fakePdfBytes() {
    const objects = ["<< /Type /Catalog /Pages 2 0 R >>"];
    const kids = [];
    const pages = [];
    for (let page = 0; page < STUB_PAGE_COUNT; page += 1) {
      const pageId = 3 + 2 * page;
      const contentId = pageId + 1;
      const shade = (0.2 + 0.3 * page).toFixed(1);
      const content = `${shade} 0.4 0.8 rg 20 20 257 380 re f`;
      kids.push(`${pageId} 0 R`);
      pages.push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 297 420] /Contents ${contentId} 0 R /Resources << >> >>`,
        `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      );
    }
    objects.push(`<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${STUB_PAGE_COUNT} >>`, ...pages);

    let text = "%PDF-1.4\n";
    const offsets = [];
    objects.forEach((body, index) => {
      offsets.push(text.length);
      text += `${index + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xref = text.length;
    text += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const offset of offsets) text += `${String(offset).padStart(10, "0")} 00000 n \n`;
    text += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i);
    return bytes;
  }

  globalThis.__stubPdfBytes = Array.from(fakePdfBytes());

  const RealWorker = globalThis.Worker;

  class StubEngine {
    constructor() {
      this.onmessage = null;
      this.onerror = null;
      this.dead = false;
    }

    reply(data) {
      if (!this.dead) this.onmessage?.({ data });
    }

    async postMessage(request) {
      record(`Worker.${request.type}`, [request]);
      if (request.type === "init") {
        globalThis.__stubEngine = this;
        queueMicrotask(() => this.reply({ type: "ready" }));
        return;
      }
      if (request.type === "warm") return;
      await globalThis.__stubCompileHold;
      const result =
        typeof globalThis.__stubCompileResult === "function"
          ? await globalThis.__stubCompileResult(request)
          : { pdf: fakePdfBytes(), diagnostics: [], maps: [] };
      this.reply({ type: "compiled", id: request.id, maps: [], ...result });
    }

    terminate() {
      record("Worker.terminate", []);
      this.dead = true;
    }
  }

  // A function, not a class: `new` answers with whichever object it returns.
  globalThis.Worker = function Worker(url, options) {
    return options?.name === "typst" ? new StubEngine() : new RealWorker(url, options);
  };
})();
