import { describe, it, expect } from "vitest";
import {
  normalizeDrinkName,
  inferServingType,
  inferServingSizeMl,
  extractAbv,
} from "../src/core/normalize/index.js";

describe("normalizeDrinkName", () => {
  it("lowercases and trims", () => {
    expect(normalizeDrinkName("  Guinness  ")).toBe("guinness");
  });

  it("strips serving noise (pint/draught/cask/half)", () => {
    expect(normalizeDrinkName("Guinness Draught (Pint)")).toBe("guinness");
    expect(normalizeDrinkName("Pint of Neck Oil")).toBe("neck oil");
    expect(normalizeDrinkName("Half of Camden Hells")).toBe("camden hells");
  });

  it("strips ABV and size but keeps the drink identity", () => {
    expect(normalizeDrinkName("Guinness 4.2%")).toBe("guinness");
    expect(normalizeDrinkName("Punk IPA (5.4% ABV)")).toBe("punk ipa");
    expect(normalizeDrinkName("Stella Artois 330ml")).toBe("stella artois");
    expect(normalizeDrinkName("San Miguel 500 ml bottle")).toBe("san miguel");
  });

  it("strips trademark symbols", () => {
    expect(normalizeDrinkName("Peroni®")).toBe("peroni");
  });

  it("falls back to trimmed lowercase when stripping empties it", () => {
    // "pint" alone is all-noise; fall back to the original.
    expect(normalizeDrinkName("Pint")).toBe("pint");
  });
});

describe("serving inference", () => {
  it("infers serving type", () => {
    expect(inferServingType("Guinness Draught")).toBe("draught");
    expect(inferServingType("Corona Bottle")).toBe("bottle");
    expect(inferServingType("Red Bull Can")).toBe("can");
    expect(inferServingType("House Red 175ml")).toBe("glass");
    expect(inferServingType("Mystery Drink")).toBe("unknown");
  });

  it("infers serving size in ml", () => {
    expect(inferServingSizeMl("Stella 330ml")).toBe(330);
    expect(inferServingSizeMl("Wine 25cl")).toBe(250);
    expect(inferServingSizeMl("Growler 2 litre")).toBe(2000);
    expect(inferServingSizeMl("Pint of Ale")).toBe(568);
    expect(inferServingSizeMl("Half of Ale")).toBe(284);
    expect(inferServingSizeMl("Just A Name")).toBeNull();
  });
});

describe("extractAbv", () => {
  it("extracts plausible ABV", () => {
    expect(extractAbv("Guinness 4.2%")).toBe(4.2);
    expect(extractAbv("Punk IPA (5.4% ABV)")).toBe(5.4);
  });
  it("rejects implausible or absent ABV", () => {
    expect(extractAbv("100% Beef")).toBeNull();
    expect(extractAbv("Guinness")).toBeNull();
  });
});
