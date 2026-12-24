import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = join(__dirname, "..");

describe("styles stay out of the host page", () => {
  it("only uses selectors that start with our own prefix, apart from the :root variables", () => {
    const css = readFileSync(join(src, "styles.css"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/@media[^{]*\{/g, "");
    const selectors = [...css.matchAll(/([^{}]+)\{/g)].flatMap(([, list]) => list.split(/,(?![^(]*\))/)).map((s) => s.trim());

    expect(selectors.length).toBeGreaterThan(20);
    expect(selectors.filter((selector) => !selector.startsWith(".rx-pdf-") && selector !== ":root")).toEqual([]);
    expect(css.match(/:root\s*\{([^}]*)\}/)?.[1]).not.toMatch(/^\s*(?!--rx-pdf-)\S/m);
  });

  it.each([90, 180, 270])("turns the text layer with a page rotated by %i degrees", (angle) => {
    const css = readFileSync(join(src, "styles.css"), "utf8");

    expect(css).toMatch(new RegExp(`\\.rx-pdf-text-layer\\[data-main-rotation="${angle}"\\]\\s*\\{\\s*transform: rotate\\(${angle}deg\\)`));
  });

  it("has a light theme that changes every colour", () => {
    const css = readFileSync(join(src, "styles.css"), "utf8");
    const names = (block?: string) => [...(block ?? "").matchAll(/(--rx-pdf-[\w-]+):/g)].map(([, name]) => name).sort();
    const dark = names(css.match(/:root\s*\{([^}]*)\}/)?.[1]);

    expect(dark.length).toBeGreaterThan(5);
    expect(names(css.match(/\n\.rx-pdf-light\s*\{([^}]*)\}/)?.[1])).toEqual(dark);
    expect(names(css.match(/ \.rx-pdf-auto\s*\{([^}]*)\}/)?.[1])).toEqual(dark);
  });

  it("does not import pdf.js's page-wide stylesheet", () => {
    const sources = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.tsx?$/.test(file) && !file.startsWith("test")
    );

    expect(sources.length).toBeGreaterThan(10);
    expect(sources.filter((file) => readFileSync(join(src, file), "utf8").includes("pdf_viewer.css"))).toEqual([]);
  });
});
