import { readdirSync, readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";

// iOS Safari before 16.4 has no regex lookbehind; one such regex makes the whole plugin fail to load.
// Named groups, `(?<name>...)`, are fine.
const LOOKBEHIND = /\(\?<[=!]/;

const srcDir = new URL("../src/", import.meta.url);

describe("mobile compatibility", () => {
  for (const file of readdirSync(srcDir).filter((f) => f.endsWith(".ts"))) {
    it(`${file} uses no regex lookbehind (iOS before 16.4)`, () => {
      // The source has to be free of it even inside strings that build a RegExp.
      expect(readFileSync(new URL(file, srcDir), "utf8")).not.toMatch(LOOKBEHIND);
    });
  }
});
