---
name: graduate-scenario
description: Graduate a draft scenario — move it from draft-scenarios/ into the Mission Book (clash/, coops/, campaigns/, alliances/). Use when the user says "graduate <scenario>" or asks to promote a draft scenario into the mission book.
---

# Graduate a draft scenario

Reference graduation: commit `accc072` ("Graduate arcane artillery"). Mirror its diff shape; it was made when the book was in LaTeX, so the file names differ.

Leave changes unstaged for the user to commit. The one exception is the rename that `git mv` stages in step 2.

Throughout, copy the **neighbor** line: every file you edit already holds entries in the exact format you need. Duplicate the nearest one and swap in the slug or title rather than writing a line from memory.

## 1. Identify the scenario and ask up front

Find `draft-scenarios/<cat>/<slug>.typ`, where `<cat>` is one of clash, coops, campaigns, alliances. The category stays the same in the Mission Book. Read the title from the file's `title: [<Title>],` line.

Then ask both questions in one `AskUserQuestion` call, so the rest runs uninterrupted:

- **Placement:** which scenario of `<cat>` in `main.typ` to insert it after (default: last). The README row uses the same placement.
- **po4a:** local `tools/translate.sh` (default) or container `./run.sh tools/translate.sh`.

If the slug matches more than one file, resolve that in the same call.

## 2. Move the file

```
git mv draft-scenarios/<cat>/<slug>.typ <cat>/<slug>.typ
```

Map images live in the shared `assets/` (`draft-scenarios/assets` is a symlink), so the `.typ` file is the only thing to move.

Check the Player Count and Scenario Length lines against `docs/scenarios.md`, "Player Count and Scenario Length". Fix them now: after step 5, a change also touches every `.po` file.

## 3. Update both book files

- `draft-scenarios/drafts.typ`: remove the line `#add("draft-scenarios/<cat>/<slug>")`. If its group is now empty, remove the group's `#scenario-group(...)` line too.
- `main.typ`: insert `#add("<cat>/<slug>")` at the chosen placement, below the `#scenario-group(...)` of its category.

## 4. Add the po4a.cfg entry

Add one line inside the category's block of `po4a.cfg`, in the same order as `main.typ`, copying its neighbor.

## 5. Run po4a

Run the command chosen in step 1 (local setup: `docs/index.md`). Done when these exist:

- `translations/<slug>.typ/<slug>.typ.pot` and one `.po` per language in `po4a.cfg`'s `[po4a_langs]`.
- `<cat>/translated/<lang>/<slug>.typ` for each of those languages.

po4a also rewrites `.pot`/`.po` files of other scenarios. That churn is normal; keep it.

## 6. Update README.md

- Delete the scenario's `<tr>` row from the `#### Draft Scenarios` table.
- Add a row to the `#### Mission Book Scenarios` table at the chosen placement. Copy a neighbor row, swap slug and title in every link, and keep the removed row's emoji prefix and player count. The table covers en/pl/fr/cs/de only, sorted by translation progress, most complete first; ru stays out.

## 7. Verify

- `grep -rn "<slug>\|<Title>" draft-scenarios/ README.md sections/` — done when every hit is a Mission Book reference. Fix or remove any leftover draft reference (credits, cross-links, campaign text). Links use the label of the scenario, `<slug>` with `-` for `_`, and need no change. No other scenario registry exists.
- `git status` — expect exactly: the staged rename, `main.typ`, `draft-scenarios/drafts.typ`, `po4a.cfg`, `README.md`, new `translations/<slug>.typ/`, plus po4a churn in `translations/`. Report anything else.
- Offer to build: `tools/build.sh -s <slug>` locally, or `./run.sh tools/build.sh -s <slug>` in the container.
