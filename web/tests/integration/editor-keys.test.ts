// Tier 2. The editor-scope shortcuts bound in the editor's keymap: toggle
// comment, find, replace, go to line, select next occurrence, delete line,
// indent/outdent with spaces only, and the Esc-then-Tab escape out of the
// keyboard trap. Also the bracket pairing as the contributor types, and the
// marks on the brace beside the cursor and its pair.

import type { Page } from "@playwright/test";
import {
  completionList,
  editorCursor,
  editorHasFocus,
  editorLine,
  editorSelection,
  editorText,
  focusEditor,
  searchPanel,
  setEditorSelection,
  setEditorText,
} from "../helpers/editor.ts";
import { BUILT_STATUS, expect, test } from "./fixtures.ts";

const SCENARIO_NAME = "editor keys probe";

/**
 * Starts a blank Clash scenario, landing in the workspace.
 *
 */
async function openWorkspace(page: Page): Promise<void> {
  await page.locator("#scratch-clash").click();
  await page.locator("#scenario-name").fill(SCENARIO_NAME);
  await page.locator("#go").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#status-text")).toHaveText(BUILT_STATUS);
}

/**
 * Replaces the editor's whole source and focuses it. The cursor lands at the
 * start; callers that care set it explicitly.
 *
 */
async function setEditorValue(page: Page, text: string): Promise<void> {
  await setEditorText(page, text);
  await focusEditor(page);
}

async function setCursor(page: Page, line: number, ch: number): Promise<void> {
  await setEditorSelection(page, { line, ch });
}

/**
 * Selects a whole-line range, start of `from` to end of `to`.
 *
 * @param from first line
 * @param to last line
 */
async function selectLines(page: Page, from: number, to: number): Promise<void> {
  const end = (await editorLine(page, to)).length;
  await setEditorSelection(page, { line: from, ch: 0 }, { line: to, ch: end });
}

test("the editing keys change the source", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  await test.step("Ctrl+/ toggles a // comment on the selected lines, round trip", async () => {
    const original = "one\ntwo\nthree";
    await setEditorValue(page, original);
    await selectLines(page, 0, 2);

    await page.keyboard.press("Control+/");
    expect(await editorLine(page, 0)).toBe("// one");
    expect(await editorLine(page, 1)).toBe("// two");
    expect(await editorLine(page, 2)).toBe("// three");

    await page.keyboard.press("Control+/");
    expect(await editorText(page)).toBe(original);
  });

  await test.step("Ctrl+D adds the next occurrence of the selected word to the selection", async () => {
    await setEditorValue(page, "foo bar\nbaz foo");
    await setEditorSelection(page, { line: 0, ch: 0 }, { line: 0, ch: 3 });

    await page.keyboard.press("Control+D");
    // The first occurrence stays the main selection; typing replaces both at once.
    await page.keyboard.type("qux");
    expect(await editorText(page)).toBe("qux bar\nbaz qux");
  });

  await test.step("Ctrl+Shift+K removes the cursor's line", async () => {
    await setEditorValue(page, "one\ntwo\nthree");
    await setCursor(page, 1, 0);

    await page.keyboard.press("Control+Shift+K");
    expect(await editorText(page)).toBe("one\nthree");
  });

  await test.step("Ctrl+G moves the cursor to the line typed in the go-to-line box", async () => {
    await setEditorValue(page, "one\ntwo\nthree\nfour");
    await setCursor(page, 0, 0);

    await page.keyboard.press("Control+G");
    const field = page.locator(".cm-goto-line input[name=line]");
    await expect(field).toBeFocused();
    await field.fill("3");
    await field.press("Enter");

    await expect.poll(() => editorCursor(page)).toEqual({ line: 2, ch: 0 });
    await expect(page.locator(".cm-goto-line")).toHaveCount(0);
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("the find and replace keys", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  await test.step("Ctrl+F opens the search dialog and finds a line below the viewport", async () => {
    const targetLine = 150;
    const lines = Array.from({ length: 300 }, (_, i) => (i === targetLine ? "NEEDLE_TARGET" : `filler line ${i}`));
    await setEditorValue(page, lines.join("\n"));
    await setCursor(page, 0, 0);

    await page.keyboard.press("Control+F");
    const panel = searchPanel(page);
    await expect(panel).toBeVisible();
    // Typed, not filled: the find bar reads its field on key-up.
    await panel.locator("input[name=search]").pressSequentially("NEEDLE_TARGET");
    await panel.locator("input[name=search]").press("Enter");

    expect((await editorCursor(page)).line).toBe(targetLine);
    expect(await editorSelection(page)).toBe("NEEDLE_TARGET");
  });

  await test.step("Ctrl+H opens the replace dialog and replacing a term changes the source", async () => {
    await searchPanel(page).getByRole("button", { name: "close" }).click();
    await expect(searchPanel(page)).toHaveCount(0);
    await setEditorValue(page, "foo bar");
    await setCursor(page, 0, 0);

    await page.keyboard.press("Control+H");
    const panel = searchPanel(page);
    await expect(panel).toBeVisible();
    // The cursor starts in the replace field.
    await expect(panel.locator("input[name=replace]")).toBeFocused();
    await panel.locator("input[name=search]").fill("foo");
    await panel.locator("input[name=replace]").fill("qux");

    await panel.getByRole("button", { name: "replace all" }).click();
    expect(await editorText(page)).toBe("qux bar");
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("brackets pair up as they are typed, and are marked", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  await test.step("typing an opening brace inserts its pair; typing the closer steps over it", async () => {
    await setEditorValue(page, "");

    for (const [open, close] of [
      ["{", "}"],
      ["[", "]"],
      ["(", ")"],
    ]) {
      await setEditorText(page, "");
      await page.keyboard.type(open);
      expect(await editorText(page)).toBe(`${open}${close}`);
      expect(await editorCursor(page)).toEqual({ line: 0, ch: 1 });

      await page.keyboard.type(close);
      expect(await editorText(page)).toBe(`${open}${close}`);
      expect(await editorCursor(page)).toEqual({ line: 0, ch: 2 });
    }
  });

  await test.step("typing a quote or a dollar inserts it alone", async () => {
    await setEditorValue(page, "");

    await page.keyboard.type("'\"`$");
    expect(await editorText(page)).toBe("'\"`$");
  });

  await test.step("the cursor beside a brace marks it and its pair; an unpaired brace is marked as such", async () => {
    const matching = page.locator(".cm-matchingBracket");
    const nonmatching = page.locator(".cm-nonmatchingBracket");

    await setEditorValue(page, "#strong{bold}");
    await setCursor(page, 0, 7);
    await expect(matching).toHaveCount(2);
    await expect(matching).toHaveText(["{", "}"]);
    await expect(nonmatching).toHaveCount(0);

    await setCursor(page, 0, 2);
    await expect(matching).toHaveCount(0);

    await setEditorValue(page, "#strong{bold");
    await setCursor(page, 0, 7);
    await expect(nonmatching).toHaveCount(1);
    await expect(nonmatching).toHaveText("{");
    await expect(matching).toHaveCount(0);
  });

  expect(errors, "the page reported errors").toEqual([]);
});

test("Tab indents, picks a completion, and leaves the editor after Esc", async ({ app }) => {
  const { page, errors } = app;
  await openWorkspace(page);
  await test.step("Tab with no selection inserts two spaces, not a tab character", async () => {
    await setEditorValue(page, "");
    await setCursor(page, 0, 0);

    await page.keyboard.press("Tab");
    expect(await editorLine(page, 0)).toBe("  ");
    expect(await editorText(page)).not.toContain("\t");
  });

  await test.step("Tab over a selection indents each line; Shift+Tab outdents it back", async () => {
    await setEditorValue(page, "a\nb\nc");
    await selectLines(page, 0, 2);

    await page.keyboard.press("Tab");
    expect(await editorText(page)).toBe("  a\n  b\n  c");

    await selectLines(page, 0, 2);
    await page.keyboard.press("Shift+Tab");
    expect(await editorText(page)).toBe("a\nb\nc");
  });

  await test.step("an outdent opens no completion list, which would take the next Esc", async () => {
    await setEditorValue(page, "  Gain :go");
    await setCursor(page, 0, 10);
    await page.keyboard.press("Shift+Tab");
    expect(await editorLine(page, 0)).toBe("Gain :go");
    // Past the wait for a list that a deletion opens.
    await page.waitForTimeout(300);
    await expect(completionList(page)).toHaveCount(0);
  });

  await test.step("Esc then Tab leaves the editor and does not change the source", async () => {
    const original = "unchanged";
    await setEditorValue(page, original);
    await setCursor(page, 0, original.length);

    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");

    await expect.poll(() => editorHasFocus(page)).toBe(false);
    expect(await editorText(page)).toBe(original);
  });

  await test.step("Esc then Shift+Tab leaves the editor and does not outdent", async () => {
    // Indented, so an outdent would show in the source.
    const original = "  indented";
    await setEditorValue(page, original);
    await setCursor(page, 0, original.length);

    await page.keyboard.press("Escape");
    await page.keyboard.press("Shift+Tab");

    await expect.poll(() => editorHasFocus(page)).toBe(false);
    expect(await editorText(page)).toBe(original);
  });

  await test.step("Esc, then a letter, then Tab indents as usual", async () => {
    await setEditorValue(page, "x");
    await setCursor(page, 0, 1);

    await page.keyboard.press("Escape");
    await page.keyboard.type("y");
    await page.keyboard.press("Tab");

    expect(await editorLine(page, 0)).toBe("xy  ");
    await expect.poll(() => editorHasFocus(page)).toBe(true);
  });

  await test.step("with the completion list open, Tab still picks the completion", async () => {
    await setEditorValue(page, "Gain ");
    await setCursor(page, 0, 5);

    const list = completionList(page);
    const options = list.getByRole("option");
    await page.keyboard.type(":go");
    await expect(options.first()).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(list).toBeHidden();
    expect(await editorLine(page, 0)).toBe("Gain :gold:");
  });

  expect(errors, "the page reported errors").toEqual([]);
});
