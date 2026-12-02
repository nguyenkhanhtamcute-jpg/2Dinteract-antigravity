import { describe, expect, it } from "vitest";
import { findTopicByLabel, topicLabel, topics } from "./topics";

describe("findTopicByLabel", () => {
  it("round-trips every stored label to its own topic, not Unit 1", () => {
    for (const topic of topics) {
      expect(findTopicByLabel(topicLabel(topic))?.id).toBe(topic.id);
    }
  });

  it("accepts a topic id or a bare name, ignoring case and spaces", () => {
    expect(findTopicByLabel("unit-5")?.name).toBe("Global Warming");
    expect(findTopicByLabel("  global warming ")?.unit).toBe(5);
  });

  it("falls back to the unit number when the saved name was renamed", () => {
    expect(findTopicByLabel("Unit 10: Old Ecosystem Title")?.id).toBe("unit-10");
  });

  it("returns null for values it cannot map", () => {
    expect(findTopicByLabel("")).toBeNull();
    expect(findTopicByLabel("Travel")).toBeNull();
    expect(findTopicByLabel("Unit 99: Nope")).toBeNull();
  });
});
