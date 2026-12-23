import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(__dirname, "..");

describe("styles stay out of the host page", () => {
  it("only uses selectors that start with a class, apart from the :root variables", () => {
    const css = readFileSync(join(src, "styles.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const selectors = [...css.matchAll(/([^{}]+)\{/g)].flatMap(([, list]) => list.split(/,(?![^(]*\))/)).map((s) => s.trim());

    expect(selectors.length).toBeGreaterThan(20);
    expect(selectors.filter((selector) => !selector.startsWith(".") && selector !== ":root")).toEqual([]);
    expect(css.match(/:root\s*\{([^}]*)\}/)?.[1]).not.toMatch(/^\s*[a-z]/m);
  });

  it("does not import pdf.js's page-wide stylesheet", () => {
    const sources = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.tsx?$/.test(file) && !file.startsWith("test")
    );

    expect(sources.length).toBeGreaterThan(10);
    expect(sources.filter((file) => readFileSync(join(src, file), "utf8").includes("pdf_viewer.css"))).toEqual([]);
  });
});
