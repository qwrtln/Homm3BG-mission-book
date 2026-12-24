// Writes the letters of the book's languages in ASCII, so that a name in any
// of them still gives a file name and a branch name.

/** Lower-case letters that dropping the accents would lose or misspell. */
const LETTERS: Readonly<Record<string, string>> = {
  ł: "l",
  đ: "d",
  ß: "ss",
  œ: "oe",
  æ: "ae",
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

/** A capital gives a capital: "Щ" is "Shch". */
function latin(letter: string): string {
  const lower = letter.toLowerCase();
  const plain = LETTERS[lower];
  if (plain === undefined) return letter;
  return letter === lower ? plain : plain.charAt(0).toUpperCase() + plain.slice(1);
}

/** The text with its Polish, Czech, French, German and Russian letters in ASCII. */
export function toLatin(text: string): string {
  // Composed first: "й" and "ё" must be looked up whole, before NFD takes their marks off.
  return text
    .normalize("NFC")
    .replace(/[^\0-\x7f]/g, latin)
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}
