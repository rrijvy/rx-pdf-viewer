import type { TextItem } from "pdfjs-dist/types/src/display/api";

export type TextPiece = Pick<TextItem, "str" | "hasEOL"> & Partial<Pick<TextItem, "transform" | "width">>;

export type TextPosition = { piece: number; offset: number };

export type TextMatch = { start: TextPosition; end: TextPosition };

/** The text of a page made easy to compare, with the way back from each letter to where it came from. */
export type PageText = {
  pieces: TextPiece[];
  text: string;
  lowerCase: string;
  pieceOf: Uint32Array;
  offsetOf: Uint32Array;
};

// Stands for a hyphen at the end of a line, which may or may not belong to the word.
const LINE_HYPHEN = "\u00ad";
const LETTER = /\p{L}/u;
const WORD = /[\p{L}\p{N}_\u00ad]/u;
// Written without spaces, so the end of a line is not one either.
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3001-\u303f\uff00-\uffef]/u;

const known = new Map<string, string>();

/** Drops what a reader would not type: accents, curly quotes, special spaces. */
const simplify = (character: string) => {
  let simple = known.get(character);
  if (simple !== undefined) return simple;
  if (/\s/.test(character)) simple = " ";
  else if (character === LINE_HYPHEN) simple = "";
  else if (/[\u2018\u2019\u201a\u201b]/.test(character)) simple = "'";
  else if (/[\u201c-\u201f]/.test(character)) simple = '"';
  else if (/[\u2010\u2011]/.test(character)) simple = "-";
  else simple = character.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
  known.set(character, simple);
  return simple;
};

// The few letters that change length would put every later position out of step.
const toLowerCase = (text: string) => {
  const lower = text.toLowerCase();
  if (lower.length === text.length) return lower;
  return Array.from(text, (letter) => (letter.toLowerCase().length === letter.length ? letter.toLowerCase() : letter)).join("");
};

export const readPageText = (pieces: TextPiece[]): PageText => {
  const letters: string[] = [];
  const pieceOf: number[] = [];
  const offsetOf: number[] = [];
  let last = "";
  let beforeLast = "";
  let lineEnded = false;

  const add = (simple: string, piece: number, offset: number) => {
    letters.push(simple);
    for (let i = 0; i < simple.length; i++) {
      pieceOf.push(piece);
      offsetOf.push(offset);
    }
    beforeLast = last;
    last = simple;
  };

  pieces.forEach(({ str, hasEOL }, piece) => {
    let offset = 0;
    for (const character of str) {
      const simple = simplify(character);
      if (simple === " ") {
        if (last !== " ") add(" ", piece, offset);
        lineEnded = false;
      } else if (simple) {
        if (lineEnded && last && last !== " ") {
          if (last === "-" && LETTER.test(beforeLast) && LETTER.test(simple)) {
            letters[letters.length - 1] = last = LINE_HYPHEN;
          } else if (!UNSPACED.test(last) || !UNSPACED.test(simple)) {
            add(" ", piece, offset);
          }
        }
        lineEnded = false;
        add(simple, piece, offset);
      }
      offset += character.length;
    }
    if (hasEOL) lineEnded = true;
  });

  const text = letters.join("");
  return {
    pieces,
    text,
    lowerCase: toLowerCase(text),
    pieceOf: Uint32Array.from(pieceOf),
    offsetOf: Uint32Array.from(offsetOf),
  };
};

const toPattern = (words: string) => {
  let pattern = "";
  let previous = "";
  for (const character of words) {
    if (LETTER.test(previous) && LETTER.test(character)) pattern += `${LINE_HYPHEN}?`;
    pattern += character === "-" ? `[-${LINE_HYPHEN}]` : character.replace(/[\\^$.*+?()[\]{}|/]/, "\\$&");
    previous = character;
  }
  return new RegExp(pattern, "gu");
};

export const findMatches = (
  page: PageText,
  query: string,
  { matchCase, wholeWord }: { matchCase: boolean; wholeWord: boolean }
): TextMatch[] => {
  const simple = Array.from(query.normalize("NFC"), simplify).join("").replace(/ +/g, " ").trim();
  if (!simple) return [];

  const words = matchCase ? simple : toLowerCase(simple);
  const text = matchCase ? page.text : page.lowerCase;
  const { pieces, pieceOf, offsetOf } = page;
  const startsInWord = WORD.test(words[0]);
  const endsInWord = WORD.test(words[words.length - 1]);

  const matches: TextMatch[] = [];
  for (const found of text.matchAll(toPattern(words))) {
    const first = found.index ?? 0;
    const after = first + found[0].length;
    if (wholeWord) {
      if (startsInWord && WORD.test(text[first - 1] ?? "")) continue;
      if (endsInWord && WORD.test(text[after] ?? "")) continue;
    }
    const piece = pieceOf[after - 1];
    const offset = offsetOf[after - 1];
    const length = (pieces[piece].str.codePointAt(offset) ?? 0) > 0xffff ? 2 : 1;
    matches.push({ start: { piece: pieceOf[first], offset: offsetOf[first] }, end: { piece, offset: offset + length } });
  }
  return matches;
};

export const isBefore = (a: TextPosition, b: TextPosition) =>
  a.piece < b.piece || (a.piece === b.piece && a.offset < b.offset);
