# Translations

For the purpose of this tutorial, let's assume you want to translate or update the existing translation of the Titans' Stronghold scenario in French.
Open `translations/titans_stronghold.typ/fr.po` in **Poedit**.

## Translating from scratch

If the scenario or section don't have a translation yet, go over all the entries one-by-one, save the file, and commit when you're done.

## Updating an existing translation

After opening `translations/titans_stronghold.typ/fr.po` in **Poedit**, open **git bash terminal** in the folder with the project.
Right click inside it and choose "Git Bash Here".

![git-bash-here](assets/git-bash-here.jpg)

You'll see the terminal window.
Run this command:
```bash
tools/continuous_fuzzy_diff.sh translations/titans_stronghold.typ/fr.po
```
Choose a different file, if you're working on a different scenario or section.
If there are preexisting translations, it will show you where the updates are.
Those are called "fuzzy translations".
Here's an example output indicating what needs to be done:

![fuzzy-translation](assets/fuzzy-translation.png)

Make your changes in Poedit, and save the file.
The terminal will show you next fuzzy translation automatically.
Once all fuzzy translations are fixed, the output will be empty.

## Signs in the text

The strings contain a few signs that must stay in your translation:

| In English | In French | What it is |
| --- | --- | --- |
| `*Player Count:* 2` | `*Nombre de Joueurs :* 2` | bold |
| `_Search_` | `_Fouillez_` | italic |
| `10~:gold:` | `10~:gold:` | a glyph; `~` keeps it next to its number |
| `#link(<sentinels>)[Sentinels]` | `#link(<sentinels>)[Sentinelles]` | a link: translate only what is in `[ ]` |
| `#text(dark-red)[Bloody Knight]` | `#text(dark-red)[Chevalier Sanglant]` | color: translate only what is in `[ ]` |
| `II--III` | `II--III` | a dash |

You can use any other sign as you like: `$`, `@`, `<` or `#5` are printed as you type them.
Only `*`, `_`, `[` and `]` must come in pairs, or have a `\` before them.
If something can't be printed, the book shows the English text there, and `tools/translate.sh` says why.

In Polish and Czech, a line never ends in a one-letter word such as "z" or "v". The book sees to that, so you need no `~` for it.
Only before a glyph, a link, bold or italic text does it need your help: write `z~:gold:` or `z~*Talii*`.

If your language writes dialogue with dashes, put `#dialogue` before the first dash. It indents the line: `#dialogue -- Znajdźcie go! -- ryknęła.`

Write quotation marks as `"..."`. The book turns them into those of your language.
A string that is a whole command, such as `#map(...)`, holds sizes and places too. Translate what is in `[ ]`, and copy the rest.
If your text needs more room than the English one, see [**Writing in Typst**](typst.md#when-a-translation-needs-another-layout).

## Seeing the result

```bash
tools/build.sh fr -s "titans' stronghold"
```

This needs po4a, which has no version for Windows. There, use the [**container**](container.md):

```bash
./run.sh tools/build.sh fr -s "titans' stronghold"
```
