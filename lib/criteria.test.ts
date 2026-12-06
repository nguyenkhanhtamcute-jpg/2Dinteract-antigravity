import { describe, expect, it } from "vitest";
import { MODE_CRITERIA } from "./criteria";

describe("criteria", () => {
  it("weights add up to 100 for every mode", () => {
    for (const { criteria } of MODE_CRITERIA) {
      expect(criteria.reduce((sum, c) => sum + c.weight, 0)).toBe(100);
    }
  });
});
