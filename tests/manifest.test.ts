import { existsSync, readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));

describe("manifest", () => {
  const manifest = read("manifest.json");
  it("is not desktop only (mobile support)", () => {
    expect(manifest.isDesktopOnly).toBe(false);
  });
  it("keeps versions consistent across files", () => {
    expect(read("package.json").version).toBe(manifest.version);
    expect(read("versions.json")[manifest.version]).toBe(manifest.minAppVersion);
  });
  it("has release notes for the current version", () => {
    const path = new URL(`../release-notes/${manifest.version}.md`, import.meta.url);
    expect(existsSync(path)).toBe(true);
    expect(readFileSync(path, "utf8").trim().length).toBeGreaterThan(0);
  });
});
