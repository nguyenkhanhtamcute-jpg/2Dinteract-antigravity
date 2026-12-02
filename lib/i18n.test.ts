import { describe, expect, it } from "vitest";
import { dictionaries, isLang } from "./i18n";
import { topics } from "./topics";

describe("i18n", () => {
  it("has a Vietnamese description for every unit", () => {
    for (const topic of topics) {
      expect(dictionaries.vi.dashboard.topicDescription[topic.id]).toBeTruthy();
    }
  });

  it("only accepts known languages", () => {
    expect(isLang("vi")).toBe(true);
    expect(isLang("en")).toBe(true);
    expect(isLang("fr")).toBe(false);
    expect(isLang(null)).toBe(false);
  });
});
