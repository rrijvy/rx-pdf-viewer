import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const { peerDependencies } = JSON.parse(readFileSync(join(__dirname, "../../package.json"), "utf8"));

describe("package.json", () => {
  it.each(["react", "react-dom"])("accepts %s 18 and 19", (name) => {
    expect(peerDependencies[name].split(" || ")).toEqual(["^18.3.1", "^19.0.0"]);
  });
});
