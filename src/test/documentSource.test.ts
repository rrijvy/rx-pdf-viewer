import { describe, expect, it } from "vitest";
import { toDocumentParameters } from "../helpers/documentSource";

describe("toDocumentParameters", () => {
  it("sends a string through as a url", () => {
    expect(toDocumentParameters("/file.pdf")).toEqual({ url: "/file.pdf" });
  });

  it("sends a URL through as a url", () => {
    const url = new URL("https://example.com/file.pdf");
    expect(toDocumentParameters(url)).toEqual({ url });
  });

  it("sends an ArrayBuffer through as data", () => {
    const buffer = new ArrayBuffer(8);
    expect(toDocumentParameters(buffer)).toEqual({ data: buffer });
  });

  it("copies the buffer, because pdf.js takes ownership of what it is given", () => {
    const buffer = new ArrayBuffer(8);
    expect(toDocumentParameters(buffer).data).not.toBe(buffer);
  });

  it("adds the caller's options without letting them replace the source", () => {
    const options = { cMapUrl: "/cmaps/", url: "/other.pdf" };
    expect(toDocumentParameters("/file.pdf", options)).toEqual({ url: "/file.pdf", cMapUrl: "/cmaps/" });
  });

  it("does not mistake an ArrayBuffer for a url", () => {
    const result = toDocumentParameters(new ArrayBuffer(8));
    expect(result).not.toHaveProperty("url");
  });
});
