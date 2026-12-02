import { describe, expect, it } from "vitest";
import { computeScore, detectSemanticErrors } from "./scoring";
import type { Prompt } from "./topics";

const healthPrompt: Prompt = {
  question:
    "Describe your daily routine. How do you keep your body and mind healthy?",
  keyPhrases: ["work out", "a balanced diet", "cut down on", "stay in shape"],
};

// No "cut down on", so the generic fallback branches can be reached.
const cityPrompt: Prompt = {
  question:
    "What are the biggest problems in cities today, and how can we solve them?",
  keyPhrases: ["traffic jams", "air pollution", "the government should", "solve"],
};

const GOOD_TURN =
  "I work out every morning and eat a balanced diet to stay in shape and keep my mind healthy.";

describe("detectSemanticErrors", () => {
  it.each([
    ["I always open the light at night", "open-the-light", "open-light", "open the light"],
    ["Please close the lights", "close-the-light", "close-light", "close the lights"],
    ["I drank some medicine yesterday", "drink-medicine", "drink-medicine", "drank some medicine"],
    ["I make my homework after school", "make-homework", "make-homework", "make my homework"],
    ["There was a big rain last week", "big-rain", "big-rain", "a big rain"],
    ["Then I went to home", "go-to-home", "go-home", "went to home"],
    ["I very like football", "very-like", "very-like", "very like"],
  ])("detects %j", (transcript, id, sceneId, matchedText) => {
    const [match, ...rest] = detectSemanticErrors(transcript);
    expect(rest).toHaveLength(0);
    expect(match).toMatchObject({ id, sceneId, matchedText });
    expect(match.naturalCorrection).toBeTruthy();
  });

  it.each([
    "I turn on the light",
    "I switch off the lights",
    "I take medicine when I am sick",
    "I do my homework",
    "There was heavy rain",
    "I go home at five",
    "I really like football",
    "My homework is hard to make sense of", // "make" not directly before homework
  ])("ignores natural phrasing %j", (transcript) => {
    expect(detectSemanticErrors(transcript)).toEqual([]);
  });

  it("returns nothing for empty or whitespace input", () => {
    expect(detectSemanticErrors("")).toEqual([]);
    expect(detectSemanticErrors("   \n ")).toEqual([]);
  });

  it("is case-insensitive and keeps the original casing in matchedText", () => {
    const [match] = detectSemanticErrors("OPEN THE LIGHT please");
    expect(match.id).toBe("open-the-light");
    expect(match.matchedText).toBe("OPEN THE LIGHT");
  });

  it("reports several different errors in rule order, once per rule", () => {
    const matches = detectSemanticErrors(
      "I went to home, make homework and make homework again, then open the light"
    );
    expect(matches.map((m) => m.id)).toEqual([
      "open-the-light",
      "make-homework",
      "go-to-home",
    ]);
  });
});

describe("computeScore — basic metrics", () => {
  it("returns a zero result for an empty transcript", () => {
    const result = computeScore("   ", 12, healthPrompt);
    expect(result).toMatchObject({
      score: 0,
      wordCount: 0,
      wpm: 0,
      sentenceCount: 0,
      sceneId: null,
      semanticMatch: null,
      semanticMatches: [],
      phrasesUsed: [],
      phrasesMissed: healthPrompt.keyPhrases,
      conversationMode: "turn",
    });
    expect(result.feedback).toHaveLength(1);
    expect(result.feedback[0].tone).toBe("bad");
  });

  it("counts words and words per minute", () => {
    const transcript = Array(20).fill("word").join(" ");
    const result = computeScore(transcript, 10, healthPrompt);
    expect(result.wordCount).toBe(20);
    expect(result.wpm).toBe(120);
  });

  it("treats durations under one second as one second", () => {
    expect(computeScore("hello there friend", 0, healthPrompt).wpm).toBe(180);
    expect(computeScore("hello there friend", -5, healthPrompt).wpm).toBe(180);
  });

  it("counts filler words", () => {
    const result = computeScore(
      "Um I think uh you know basically it is kind of good",
      10,
      healthPrompt
    );
    expect(result.fillerCount).toBe(5);
  });

  it("matches key phrases case-insensitively", () => {
    const result = computeScore("I WORK OUT and Stay In Shape", 5, healthPrompt);
    expect(result.phrasesUsed).toEqual(["work out", "stay in shape"]);
    expect(result.phrasesMissed).toEqual(["a balanced diet", "cut down on"]);
  });

  it("defaults to turn-based mode", () => {
    expect(computeScore(GOOD_TURN, 10, healthPrompt).conversationMode).toBe("turn");
  });

  it("counts sentences by punctuation", () => {
    expect(computeScore("I run. I swim! Do you?", 5, healthPrompt).sentenceCount).toBe(3);
  });

  it("estimates sentences for long unpunctuated speech", () => {
    const transcript = Array(36).fill("word").join(" ");
    expect(computeScore(transcript, 20, healthPrompt).sentenceCount).toBe(2);
  });

  it("keeps the score within 0–100 even with many semantic errors", () => {
    const result = computeScore(
      "open the light close the light drink medicine make homework big rain go to home very like",
      3,
      healthPrompt
    );
    expect(result.semanticMatches).toHaveLength(7);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});

describe("computeScore — turn mode", () => {
  it("scores a natural, on-topic answer highly with no scene", () => {
    const result = computeScore(GOOD_TURN, 10, healthPrompt, "turn");
    expect(result.score).toBe(94);
    expect(result.feedback.every((f) => f.tone === "good")).toBe(true);
    expect(result.sceneId).toBeNull();
    expect(result.semanticMatch).toBeNull();
    expect(result.semanticMatches).toEqual([]);
  });

  it("penalises a literal-translation error and caps the score at 74", () => {
    const clean = computeScore(GOOD_TURN, 10, healthPrompt);
    const withError = computeScore(`${GOOD_TURN} I open the light`, 11, healthPrompt);
    expect(withError.score).toBeLessThanOrEqual(74);
    expect(withError.score).toBeLessThan(clean.score);
    expect(withError.sceneId).toBe("open-light");
    expect(withError.semanticMatch?.id).toBe("open-the-light");
    expect(withError.feedback[0]).toMatchObject({ tone: "bad" });
    expect(withError.feedback[0].text).toContain("open the light");
  });

  it("each extra semantic error lowers the score further", () => {
    const one = computeScore(`${GOOD_TURN} I open the light`, 11, healthPrompt);
    const two = computeScore(`${GOOD_TURN} I open the light and go to home`, 12, healthPrompt);
    expect(two.score).toBeLessThan(one.score);
  });

  it("shows at most two semantic feedback items and four in total", () => {
    const result = computeScore(
      `${GOOD_TURN} I open the light, make homework and go to home`,
      12,
      healthPrompt
    );
    expect(result.feedback.length).toBeLessThanOrEqual(4);
    expect(result.feedback.filter((f) => f.text.startsWith("Literal phrasing"))).toHaveLength(2);
    expect(result.semanticMatches).toHaveLength(3);
  });

  it("uses the follow-up question for context fit", () => {
    const transcript = "My favourite breakfast is noodle soup with fresh vegetables.";
    const without = computeScore(transcript, 5, cityPrompt);
    const withFocus = computeScore(
      transcript,
      5,
      cityPrompt,
      "turn",
      "What is your favourite breakfast?"
    );
    expect(withFocus.score).toBeGreaterThan(without.score);
  });

  it("falls back to the cut-down-on scene when that phrase is missed", () => {
    const result = computeScore("I sleep early.", 2, healthPrompt);
    expect(result.sceneId).toBe("cut-down-on");
    expect(result.semanticMatch?.matchedText).toBe("cut down on");
    expect(result.semanticMatches).toEqual([result.semanticMatch]);
  });

  it("falls back to a filler warning when there are three or more fillers", () => {
    const result = computeScore("um uh er I solve problems", 3, cityPrompt);
    expect(result.sceneId).toBe("unnatural-fallback");
    expect(result.semanticMatch?.literalMeaning).toContain("3 fillers");
  });

  it("suggests a missed phrase when no key phrase was used", () => {
    const result = computeScore("Cities are big and busy today.", 3, cityPrompt);
    expect(result.sceneId).toBe("unnatural-fallback");
    expect(result.semanticMatch?.naturalCorrection).toBe('Try working in "traffic jams"');
  });
});

describe("computeScore — step mode", () => {
  it("rewards one clear sentence", () => {
    const result = computeScore(
      "I work out every morning to stay in shape.",
      4,
      healthPrompt,
      "step"
    );
    expect(result.conversationMode).toBe("step");
    expect(result.sentenceCount).toBe(1);
    expect(result.feedback[0]).toEqual({ tone: "good", text: "Natural one-sentence turn." });
  });

  it("caps the score at 62 and flags overlap when several sentences are spoken", () => {
    const result = computeScore(
      "I work out every morning. I eat a balanced diet. I stay in shape.",
      6,
      healthPrompt,
      "step"
    );
    expect(result.sentenceCount).toBe(3);
    expect(result.score).toBeLessThanOrEqual(62);
    expect(result.feedback[0].tone).toBe("bad");
    expect(result.feedback[0].text).toContain("one sentence");
  });

  it("uses the overlap fallback scene when cut down on is not involved", () => {
    const result = computeScore(
      "Traffic jams are bad. Air pollution is worse.",
      4,
      cityPrompt,
      "step"
    );
    expect(result.sceneId).toBe("unnatural-fallback");
    expect(result.semanticMatch?.literalMeaning).toContain("one-by-one");
  });
});

describe("computeScore — part 2 mode", () => {
  const LONG_TALK = [
    "In my opinion, the biggest problems in cities today are traffic jams and air pollution.",
    "For example, my city is full of motorbikes every morning, so the air is dirty.",
    "As a result, many people get sick and waste hours on the road.",
    "I think the government should build more public transport and plant trees.",
    "Also, people can cycle or walk for short trips, which can solve part of the problem.",
  ].join(" ");

  it("scores a long, well-linked talk highly", () => {
    const words = LONG_TALK.split(/\s+/).length;
    const result = computeScore(LONG_TALK, (words / 130) * 60, cityPrompt, "part2");
    expect(result.conversationMode).toBe("part2");
    expect(result.sentenceCount).toBe(5);
    expect(result.phrasesUsed).toEqual(cityPrompt.keyPhrases);
    expect(result.score).toBeGreaterThanOrEqual(95);
    expect(result.feedback.every((f) => f.tone === "good")).toBe(true);
    expect(result.sceneId).toBeNull();
  });

  it("scores phrases proportionally rather than with the turn-mode curve", () => {
    const oneOfFour = computeScore("Traffic jams are a big issue.", 3, cityPrompt, "part2");
    const oneOfFourTurn = computeScore("Traffic jams are a big issue.", 3, cityPrompt, "turn");
    expect(oneOfFour.phrasesUsed).toEqual(["traffic jams"]);
    expect(oneOfFour.score).toBeLessThan(oneOfFourTurn.score);
  });

  it("flags a thin talk with no linkers", () => {
    const result = computeScore("Cities are big.", 2, cityPrompt, "part2");
    expect(result.feedback[0]).toMatchObject({ tone: "bad" });
    expect(result.feedback[0].text).toContain("thin");
    expect(result.feedback[1].text).toContain("join the ideas");
    expect(result.score).toBeLessThan(50);
  });

  it("warns when the speaker is too fast", () => {
    const result = computeScore(LONG_TALK, 10, cityPrompt, "part2");
    expect(result.wpm).toBeGreaterThan(180);
    expect(result.feedback.some((f) => f.text.includes("too fast"))).toBe(true);
  });

  it("applies the same semantic penalty and cap", () => {
    const words = LONG_TALK.split(/\s+/).length + 4;
    const result = computeScore(
      `${LONG_TALK} Then I went to home.`,
      (words / 130) * 60,
      cityPrompt,
      "part2"
    );
    expect(result.score).toBeLessThanOrEqual(74);
    expect(result.sceneId).toBe("go-home");
  });
});

describe("computeScore — regressions", () => {
  it('counts "like," as a filler word', () => {
    expect(computeScore("It was, like, really fun", 3, cityPrompt).fillerCount).toBe(1);
    expect(computeScore("Like, I mean it", 3, cityPrompt).fillerCount).toBe(2);
  });

  it('does not count "like" without a comma as a filler', () => {
    expect(computeScore("I like cities and I would like more parks", 3, cityPrompt).fillerCount).toBe(0);
  });

  it("does not match a key phrase inside a longer word", () => {
    const result = computeScore("The issue resolved itself", 3, cityPrompt);
    expect(result.phrasesUsed).not.toContain("solve");
    const health = computeScore("What a surprise, I cut down only a little", 3, {
      question: "q",
      keyPhrases: ["rise", "cut down on"],
    });
    expect(health.phrasesUsed).toEqual([]);
  });

  it("still matches phrases next to punctuation", () => {
    const result = computeScore("We must solve it. Traffic jams, air pollution!", 3, cityPrompt);
    expect(result.phrasesUsed).toEqual(["traffic jams", "air pollution", "solve"]);
  });
});
