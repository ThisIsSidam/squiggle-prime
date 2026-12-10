import { describe, it, expect } from "vitest";
import { nativeMarkersIn, nativeMarkerWarning, newNativeMarkerWarning } from "../src/native";

describe("nativeMarkersIn", () => {
  it("returns only Markdown-native markers, in input order", () => {
    expect(nativeMarkersIn(["/", "*", "~", "_"])).toEqual(["*", "_"]);
    expect(nativeMarkersIn([])).toEqual([]);
    expect(nativeMarkersIn(["`", "$"])).toEqual(["`", "$"]);
  });
});

describe("nativeMarkerWarning", () => {
  it("is null when no marker is native", () => {
    expect(nativeMarkerWarning([])).toBeNull();
    expect(nativeMarkerWarning(["/", "~"])).toBeNull();
  });
  it("names every native marker, says it overrides Markdown, and mentions Reading view", () => {
    const w = nativeMarkerWarning(["_", "*", "/"]) as string;
    expect(w).toContain("_");
    expect(w).toContain("*");
    expect(w).not.toContain("/");
    expect(w).toMatch(/overrid/i);
    expect(w).toContain("Reading view");
  });
});

describe("newNativeMarkerWarning", () => {
  it("warns only when a native marker is newly added", () => {
    expect(newNativeMarkerWarning([], ["_"])).toContain("_");
    expect(newNativeMarkerWarning(["_"], ["_", "*"])).toContain("*");
    expect(newNativeMarkerWarning(["_"], ["_", "/"])).toBeNull();
    expect(newNativeMarkerWarning([], ["/"])).toBeNull();
    expect(newNativeMarkerWarning(["_"], [])).toBeNull();
  });
});
