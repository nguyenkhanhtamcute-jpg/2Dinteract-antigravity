import { describe, expect, it } from "vitest";
import { followUpFor } from "./conversation";
import type { Prompt } from "./topics";

const cityPrompt: Prompt = {
  question: "What are the biggest problems in cities today?",
  keyPhrases: ["traffic jams", "air pollution", "solve"],
};

describe("followUpFor", () => {
  it("asks for a reason when the answer is very short", () => {
    expect(followUpFor(cityPrompt, "Traffic jams.")).toBe("Could you add one short reason?");
  });

  it("asks for an example of a key phrase the student used", () => {
    expect(followUpFor(cityPrompt, "I think Air Pollution is the worst problem here")).toBe(
      "You used “air pollution”. Can you give one example?"
    );
  });

  it("does not credit a key phrase found inside a longer word", () => {
    expect(followUpFor(cityPrompt, "The problem resolved itself after a few weeks")).toBe(
      "You said “The problem resolved itself after…”. What is one more detail?"
    );
  });
});
