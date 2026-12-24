import { describe, expect, it } from "vitest";
import { findMatches, readPageText } from "../helpers/searchText";
import type { TextPiece } from "../helpers/searchText";

const any = { matchCase: false, wholeWord: false };
/** Each argument is one piece of text as pdf.js reports it. A trailing newline stands for the end of a line. */
const page = (...pieces: string[]) =>
  readPageText(pieces.map((text): TextPiece => ({ str: text.replace(/\n$/, ""), hasEOL: text.endsWith("\n") })));
const count = (query: string, text: string, options = {}) => findMatches(page(text), query, { ...any, ...options }).length;

describe("finding text", () => {
  it("counts matches without caring about case", () => {
    expect(count("the", "The cat and the dog, THE end")).toBe(3);
    expect(count("the", "The cat and the dog, THE end", { matchCase: true })).toBe(1);
  });

  it("finds nothing for an empty or blank query", () => {
    expect(count("", "abc")).toBe(0);
    expect(count("   ", "a b c")).toBe(0);
  });

  it("only finds whole words when asked", () => {
    expect(count("cat", "cat concat cats cat, (cat)", { wholeWord: true })).toBe(3);
    expect(count("été", "été étéx", { wholeWord: true })).toBe(1);
    expect(count("(cat)", "a (cat) b", { wholeWord: true })).toBe(1);
  });

  it("takes special characters literally", () => {
    expect(count("a.b", "a.b axb")).toBe(1);
    expect(count("(1+1)*[2]", "so (1+1)*[2] is 4")).toBe(1);
  });

  it("ignores accents and the style of quotes", () => {
    expect(count("resume", "Résumé")).toBe(1);
    expect(count("résumé", "resume")).toBe(1);
    expect(count("it's \"ok\"", "it’s “ok”")).toBe(1);
  });

  it("does not mix up letters that only look like accents", () => {
    expect(count("か", "が")).toBe(0);
    expect(count("한", "한글")).toBe(1);
  });

  it("matches across pieces, and says where the match is", () => {
    expect(findMatches(page("one tw", "o three"), "two", any)).toEqual([
      { start: { piece: 0, offset: 4 }, end: { piece: 1, offset: 1 } },
    ]);
  });

  it("matches across lines", () => {
    expect(findMatches(page("the quick\n", "brown fox"), "quick brown", any)).toEqual([
      { start: { piece: 0, offset: 4 }, end: { piece: 1, offset: 5 } },
    ]);
    expect(findMatches(page("the quick \n", "", " brown fox"), "quick   brown", any)).toHaveLength(1);
  });

  it("matches a word that is split over two lines", () => {
    const split = page("a long exam-\n", "ple of well-\n", "known words");
    expect(findMatches(split, "example", any)).toHaveLength(1);
    expect(findMatches(split, "well-known", any)).toHaveLength(1);
    expect(findMatches(split, "example", { ...any, wholeWord: true })).toHaveLength(1);
  });

  it("matches Chinese across lines, where there is no space", () => {
    expect(findMatches(page("可移植文\n", "档格式"), "文档", any)).toHaveLength(1);
  });

  it("keeps offsets right around letters that change length", () => {
    expect(findMatches(page("İİ cat e\u0301x"), "cat", any)).toEqual([
      { start: { piece: 0, offset: 3 }, end: { piece: 0, offset: 6 } },
    ]);
    expect(findMatches(page("e\u0301x"), "x", any)[0].start.offset).toBe(2);
    expect(findMatches(page("😀 cat"), "cat", any)[0].start.offset).toBe(3);
  });
});
