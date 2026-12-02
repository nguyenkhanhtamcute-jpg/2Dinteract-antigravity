import type { ConversationMode } from "./conversation";
import type { Prompt } from "./topics";

export interface FeedbackItem {
  tone: "good" | "ok" | "bad";
  text: string;
}

export type SemanticSceneId =
  | "open-light"
  | "close-light"
  | "drink-medicine"
  | "make-homework"
  | "big-rain"
  | "go-home"
  | "very-like"
  | "cut-down-on"
  | "unnatural-fallback";

/**
 * Extensible literal-translation / collocation rule definition.
 * Add new rules (including word-by-word or quantifier rules) to
 * `SEMANTIC_ERROR_RULES` without coupling them to any specific unit.
 */
export interface SemanticRule {
  id: string;
  patterns: ReadonlyArray<string | RegExp>;
  sceneId: SemanticSceneId;
  literalMeaning: string;
  naturalCorrection: string;
}

export interface SemanticMatch {
  id: string;
  sceneId: SemanticSceneId;
  literalMeaning: string;
  naturalCorrection: string;
  matchedText?: string;
}

export interface ScoreResult {
  score: number;
  wordCount: number;
  fillerCount: number;
  wpm: number;
  feedback: FeedbackItem[];
  phrasesUsed: string[];
  phrasesMissed: string[];
  /** Present on new results. Older callers can ignore it. */
  conversationMode: ConversationMode;
  sentenceCount: number;
  /** Primary 2D semantic scene to animate when an issue or mismatch is detected. */
  sceneId?: SemanticSceneId | null;
  /** Primary literal-vs-natural comparison for the 2D stage badge. */
  semanticMatch?: SemanticMatch | null;
  /** All semantic rules matched in the transcript (supports multi-error turns). */
  semanticMatches?: SemanticMatch[];
}

export const SEMANTIC_ERROR_RULES: SemanticRule[] = [
  {
    id: "open-the-light",
    patterns: [/\bopen\s+(?:the\s+|a\s+|an\s+|this\s+|that\s+|my\s+)?lights?\b/i],
    sceneId: "open-light",
    literalMeaning: 'Prying open a light bulb ("open the light")',
    naturalCorrection: '"turn on the light" / "switch on the light"',
  },
  {
    id: "close-the-light",
    patterns: [/\bclose\s+(?:the\s+|a\s+|an\s+|this\s+|that\s+|my\s+)?lights?\b/i],
    sceneId: "close-light",
    literalMeaning: 'Shutting a light bulb like a door ("close the light")',
    naturalCorrection: '"turn off the light" / "switch off the light"',
  },
  {
    id: "drink-medicine",
    patterns: [
      /\b(?:drink|drank|drinking|drinks)\s+(?:the\s+|some\s+|my\s+|your\s+|this\s+|that\s+)?medicines?\b/i,
    ],
    sceneId: "drink-medicine",
    literalMeaning: 'Chugging medicine like a drink ("drink medicine")',
    naturalCorrection: '"take medicine" / "take some medicine"',
  },
  {
    id: "make-homework",
    patterns: [
      /\b(?:make|made|making|makes)\s+(?:the\s+|my\s+|your\s+|our\s+|some\s+)?homework\b/i,
    ],
    sceneId: "make-homework",
    literalMeaning: 'Building homework with a hammer ("make homework")',
    naturalCorrection: '"do homework" / "do my homework"',
  },
  {
    id: "big-rain",
    patterns: [/\b(?:a\s+)?big\s+rain\b/i],
    sceneId: "big-rain",
    literalMeaning: 'One giant boulder-sized raindrop ("big rain")',
    naturalCorrection: '"heavy rain" / "pouring rain"',
  },
  {
    id: "go-to-home",
    patterns: [/\b(?:go|goes|going|went|gone)\s+to\s+home\b/i],
    sceneId: "go-home",
    literalMeaning: 'Pointing to a sign labeled "TO HOME" ("go to home")',
    naturalCorrection: '"go home" (omit "to" before home)',
  },
  {
    id: "very-like",
    patterns: [/\bvery\s+like\b/i],
    sceneId: "very-like",
    literalMeaning: 'Attaching "very" directly before a verb ("very like")',
    naturalCorrection: '"really like" / "like ... very much"',
  },
];

export const FALLBACK_SEMANTIC_RULE: Omit<SemanticRule, "patterns"> = {
  id: "unnatural-phrasing-fallback",
  sceneId: "unnatural-fallback",
  literalMeaning: "Unnatural phrasing or incomplete idea",
  naturalCorrection: "Use natural collocations and answer in a complete sentence",
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whole words only, ignoring case, so "solve" is not found inside "resolved". */
export function containsPhrase(text: string, phrase: string): boolean {
  const trimmed = phrase.trim();
  if (!trimmed) return false;
  return new RegExp(`\\b${escapeRegExp(trimmed)}\\b`, "i").test(text);
}

function matchRulePattern(
  transcript: string,
  pattern: string | RegExp
): string | null {
  if (typeof pattern === "string") {
    const trimmed = pattern.trim();
    if (!trimmed) return null;
    const regex = new RegExp(`\\b${escapeRegExp(trimmed)}\\b`, "i");
    const match = transcript.match(regex);
    return match ? match[0] : null;
  }
  const flags = pattern.flags.replace(/g/g, "");
  const safeRegex = new RegExp(pattern.source, flags);
  const match = transcript.match(safeRegex);
  return match ? match[0] : null;
}

/**
 * Evaluates all unit-independent semantic/collocation rules against a transcript.
 */
export function detectSemanticErrors(transcript: string): SemanticMatch[] {
  const trimmed = transcript.trim();
  if (!trimmed) return [];
  const matches: SemanticMatch[] = [];
  for (const rule of SEMANTIC_ERROR_RULES) {
    for (const pattern of rule.patterns) {
      const matchedText = matchRulePattern(trimmed, pattern);
      if (matchedText) {
        matches.push({
          id: rule.id,
          sceneId: rule.sceneId,
          literalMeaning: rule.literalMeaning,
          naturalCorrection: rule.naturalCorrection,
          matchedText,
        });
        break;
      }
    }
  }
  return matches;
}

function resolveFallbackSemantic(input: {
  mode: ConversationMode;
  sentenceCount: number;
  fillerCount: number;
  phrasesUsed: string[];
  phrasesMissed: string[];
  feedback: FeedbackItem[];
  score: number;
}): SemanticMatch | null {
  const {
    mode,
    sentenceCount,
    fillerCount,
    phrasesUsed,
    phrasesMissed,
    feedback,
    score,
  } = input;

  const hasNonGoodFeedback = feedback.some((item) => item.tone !== "good");
  if (!hasNonGoodFeedback && score >= 80) {
    return null;
  }

  const missedCutDown = phrasesMissed.find(
    (p) => p.toLowerCase().trim() === "cut down on"
  );
  if (missedCutDown) {
    return {
      id: "cut-down-on",
      sceneId: "cut-down-on",
      literalMeaning: 'Searching around while missing "cut down on"',
      naturalCorrection: 'Try "cut down on" (meaning reduce)',
      matchedText: missedCutDown,
    };
  }

  if (mode === "step" && sentenceCount > 1) {
    return {
      id: FALLBACK_SEMANTIC_RULE.id,
      sceneId: FALLBACK_SEMANTIC_RULE.sceneId,
      literalMeaning: "Multiple sentences overlapped in one-by-one mode",
      naturalCorrection: "Answer in one clear sentence, then stop",
    };
  }

  if (fillerCount >= 3) {
    return {
      id: FALLBACK_SEMANTIC_RULE.id,
      sceneId: FALLBACK_SEMANTIC_RULE.sceneId,
      literalMeaning: `Too many filler words (${fillerCount} fillers)`,
      naturalCorrection: 'Pause silently instead of saying "um" or "uh"',
    };
  }

  if (phrasesUsed.length === 0 && phrasesMissed.length > 0) {
    return {
      id: FALLBACK_SEMANTIC_RULE.id,
      sceneId: FALLBACK_SEMANTIC_RULE.sceneId,
      literalMeaning: "Phrasing sounds unnatural or misses the target expression",
      naturalCorrection: `Try working in "${phrasesMissed[0]}"`,
    };
  }

  const issue = feedback.find((item) => item.tone !== "good");
  return {
    id: FALLBACK_SEMANTIC_RULE.id,
    sceneId: FALLBACK_SEMANTIC_RULE.sceneId,
    literalMeaning: FALLBACK_SEMANTIC_RULE.literalMeaning,
    naturalCorrection: issue?.text ?? FALLBACK_SEMANTIC_RULE.naturalCorrection,
  };
}

// "like," sits outside the trailing \b: a word boundary never follows ", ".
const FILLER_PATTERN =
  /\b(?:um+|uh+|er+|ah+|hmm+|you know|kind of|sort of|i mean|basically)\b|\blike,/gi;

const LINK_PATTERN =
  /\b(because|for example|for instance|however|also|first|then|finally|in addition|as a result|on the other hand|in my opinion|such as|whereas|in contrast)\b/gi;

const STOP_WORDS = new Set([
  "what",
  "which",
  "when",
  "where",
  "who",
  "whom",
  "whose",
  "why",
  "how",
  "your",
  "yours",
  "you",
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "has",
  "does",
  "did",
  "are",
  "was",
  "were",
  "can",
  "could",
  "should",
  "would",
  "about",
  "into",
  "them",
  "they",
  "their",
  "our",
  "his",
  "her",
  "not",
  "but",
  "any",
  "some",
  "like",
  "want",
  "give",
  "tell",
  "talk",
  "describe",
  "explain",
  "share",
  "discuss",
]);

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function countSentences(transcript: string): number {
  const trimmed = transcript.trim();
  if (!trimmed) return 0;
  const marked = trimmed
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (marked.length > 1) return marked.length;
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  if (words > 28) return Math.max(2, Math.round(words / 18));
  return 1;
}

function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));
}

function contextFitScore(
  transcript: string,
  questions: string[],
  phrasesUsed: number,
  wordCount: number
): number {
  if (wordCount === 0) return 0;
  const keywords = Array.from(new Set(questions.flatMap(contentWords)));
  if (keywords.length === 0) {
    return phrasesUsed > 0 || wordCount >= 8 ? 80 : 50;
  }
  const answer = transcript.toLowerCase();
  const hits = keywords.filter((word) => answer.includes(word)).length;
  let score = 35 + (hits / keywords.length) * 50;
  if (phrasesUsed > 0) score += 20;
  if (phrasesUsed > 0 && wordCount >= 6) score = Math.max(score, 80);
  if (wordCount < 4) score = Math.min(score, 40);
  return clamp(Math.round(score), 0, 100);
}

function collocationScore(
  used: number,
  total: number,
  mode: ConversationMode
): number {
  if (total === 0) return 70;
  if (mode === "part2") return (used / total) * 100;
  if (used === 0) return 28;
  if (used === 1) return 86;
  return 100;
}

/**
 * Mode-specific criteria:
 * - turn & step: naturalness, context fit, and accurate collocations on this turn
 * - part2: idea development and coherence, plus collocations and phrasing
 *
 * `mode` defaults to turn-based so older call sites keep a safe path.
 * `focusQuestion` is the line the student was actually answering (a follow-up
 * in turn-based mode). Key phrases still come from the unit prompt.
 */
export function computeScore(
  transcript: string,
  durationSeconds: number,
  prompt: Prompt,
  mode: ConversationMode = "turn",
  focusQuestion?: string
): ScoreResult {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const fillerMatches = transcript.match(FILLER_PATTERN) ?? [];
  const fillerCount = fillerMatches.length;
  const duration = Math.max(durationSeconds, 1);
  const wpm = Math.round((wordCount / duration) * 60);
  const sentenceCount = countSentences(transcript);

  const phrasesUsed: string[] = [];
  const phrasesMissed: string[] = [];
  for (const phrase of prompt.keyPhrases) {
    if (containsPhrase(transcript, phrase)) {
      phrasesUsed.push(phrase);
    } else {
      phrasesMissed.push(phrase);
    }
  }

  if (wordCount === 0) {
    return {
      score: 0,
      wordCount,
      fillerCount,
      wpm: 0,
      feedback: [
        {
          tone: "bad",
          text: "No words were caught. Move closer to the microphone and answer the question.",
        },
      ],
      phrasesUsed,
      phrasesMissed: prompt.keyPhrases,
      conversationMode: mode,
      sentenceCount: 0,
      sceneId: null,
      semanticMatch: null,
      semanticMatches: [],
    };
  }

  const semanticMatches = detectSemanticErrors(transcript);

  const phraseScore = collocationScore(
    phrasesUsed.length,
    prompt.keyPhrases.length,
    mode
  );

  if (mode === "part2") {
    return scorePart2({
      transcript,
      wordCount,
      fillerCount,
      wpm,
      sentenceCount,
      phrasesUsed,
      phrasesMissed,
      phraseScore,
      semanticMatches,
    });
  }

  return scoreTurn({
    mode,
    transcript,
    wordCount,
    fillerCount,
    wpm,
    sentenceCount,
    phrasesUsed,
    phrasesMissed,
    phraseScore,
    prompt,
    focusQuestion,
    semanticMatches,
  });
}

function applySemanticFeedback(
  baseFeedback: FeedbackItem[],
  semanticMatches: SemanticMatch[]
): FeedbackItem[] {
  if (semanticMatches.length === 0) return baseFeedback;
  const semanticItems: FeedbackItem[] = semanticMatches.slice(0, 2).map((match) => ({
    tone: "bad",
    text: match.matchedText
      ? `Literal phrasing “${match.matchedText}” → try ${match.naturalCorrection}.`
      : `${match.literalMeaning} → try ${match.naturalCorrection}.`,
  }));
  return [...semanticItems, ...baseFeedback].slice(0, 4);
}

function scoreTurn(input: {
  mode: "turn" | "step";
  transcript: string;
  wordCount: number;
  fillerCount: number;
  wpm: number;
  sentenceCount: number;
  phrasesUsed: string[];
  phrasesMissed: string[];
  phraseScore: number;
  prompt: Prompt;
  focusQuestion?: string;
  semanticMatches: SemanticMatch[];
}): ScoreResult {
  const {
    mode,
    wordCount,
    fillerCount,
    wpm,
    sentenceCount,
    phrasesUsed,
    phrasesMissed,
    phraseScore,
    prompt,
    focusQuestion,
    semanticMatches,
  } = input;

  const fillerRatio = fillerCount / Math.max(wordCount, 1);
  const fillerScore = clamp(100 - fillerRatio * 500, 0, 100);

  let lengthScore = 70;
  if (mode === "step") {
    if (wordCount >= 6 && wordCount <= 24 && sentenceCount <= 1) lengthScore = 100;
    else if (sentenceCount > 1 || wordCount > 28) lengthScore = 48;
    else if (wordCount < 4) lengthScore = 32;
    else lengthScore = 78;
  } else if (wordCount >= 10 && wordCount <= 45) {
    lengthScore = 100;
  } else if (wordCount >= 6) {
    lengthScore = 76;
  } else {
    lengthScore = 36;
  }

  let paceScore = 72;
  if (wordCount >= 6 && wpm >= 90 && wpm <= 170) paceScore = 100;
  else if (wpm < 80) paceScore = 58;
  else if (wpm > 185) paceScore = 62;

  const naturalness = Math.round(
    lengthScore * 0.4 + paceScore * 0.25 + fillerScore * 0.35
  );
  const context = contextFitScore(
    input.transcript,
    [prompt.question, focusQuestion ?? ""],
    phrasesUsed.length,
    wordCount
  );
  let score = clamp(
    Math.round(naturalness * 0.4 + context * 0.3 + phraseScore * 0.3),
    0,
    100
  );
  if (mode === "step" && sentenceCount > 1) score = Math.min(score, 62);
  if (semanticMatches.length > 0) {
    score = clamp(
      Math.min(score - semanticMatches.length * 14, 74),
      0,
      100
    );
  }

  const feedback: FeedbackItem[] = [];

  if (mode === "step" && sentenceCount > 1) {
    feedback.push({
      tone: "bad",
      text: "Answer in one sentence, then stop so the next question does not overlap.",
    });
  } else if (naturalness >= 80 && semanticMatches.length === 0) {
    feedback.push({
      tone: "good",
      text:
        mode === "step"
          ? "Natural one-sentence turn."
          : "Natural turn — length and pace fit a conversation.",
    });
  } else if (naturalness >= 55) {
    feedback.push({
      tone: "ok",
      text: "Keep this turn short and steady, with fewer fillers.",
    });
  } else {
    feedback.push({
      tone: "bad",
      text: "Use one clear idea, a calm pace, and no filler words.",
    });
  }

  if (context >= 75) {
    feedback.push({ tone: "good", text: "It fits the question." });
  } else if (context >= 50) {
    feedback.push({
      tone: "ok",
      text: "Stay closer to what was asked.",
    });
  } else {
    feedback.push({
      tone: "bad",
      text: "Answer the question more directly.",
    });
  }

  if (phrasesUsed.length > 0) {
    feedback.push({
      tone: "good",
      text: `Accurate combination: “${phrasesUsed[0]}”.`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: `Try a set phrase such as “${phrasesMissed[0] ?? prompt.keyPhrases[0]}”.`,
    });
  }

  const finalFeedback = applySemanticFeedback(feedback.slice(0, 3), semanticMatches);
  const primaryMatch =
    semanticMatches[0] ??
    resolveFallbackSemantic({
      mode,
      sentenceCount,
      fillerCount,
      phrasesUsed,
      phrasesMissed,
      feedback: finalFeedback,
      score,
    });

  return {
    score,
    wordCount,
    fillerCount,
    wpm,
    feedback: finalFeedback,
    phrasesUsed,
    phrasesMissed,
    conversationMode: mode,
    sentenceCount,
    sceneId: primaryMatch?.sceneId ?? null,
    semanticMatch: primaryMatch,
    semanticMatches:
      semanticMatches.length > 0
        ? semanticMatches
        : primaryMatch
          ? [primaryMatch]
          : [],
  };
}

function scorePart2(input: {
  transcript: string;
  wordCount: number;
  fillerCount: number;
  wpm: number;
  sentenceCount: number;
  phrasesUsed: string[];
  phrasesMissed: string[];
  phraseScore: number;
  semanticMatches: SemanticMatch[];
}): ScoreResult {
  const {
    transcript,
    wordCount,
    fillerCount,
    wpm,
    sentenceCount,
    phrasesUsed,
    phrasesMissed,
    phraseScore,
    semanticMatches,
  } = input;

  let development = 32;
  if (wordCount >= 70 && sentenceCount >= 4) development = 100;
  else if (wordCount >= 40 && sentenceCount >= 3) development = 88;
  else if (wordCount >= 25) development = 64;
  else if (wordCount >= 12) development = 46;

  const linkMatches = transcript.match(LINK_PATTERN) ?? [];
  let coherence = 42;
  if (linkMatches.length >= 3) coherence = 100;
  else if (linkMatches.length === 2) coherence = 86;
  else if (linkMatches.length === 1) coherence = 70;
  else if (sentenceCount >= 3) coherence = 56;

  const developmentCoherence = development * 0.6 + coherence * 0.4;

  let fluency = 74;
  if (wordCount >= 20 && wpm >= 95 && wpm <= 170 && fillerCount <= 2) fluency = 100;
  else if (fillerCount >= 4 || wpm > 190 || wpm < 80) fluency = 48;

  let score = clamp(
    Math.round(developmentCoherence * 0.5 + phraseScore * 0.35 + fluency * 0.15),
    0,
    100
  );
  if (semanticMatches.length > 0) {
    score = clamp(
      Math.min(score - semanticMatches.length * 14, 74),
      0,
      100
    );
  }

  const feedback: FeedbackItem[] = [];

  if (development >= 85) {
    feedback.push({
      tone: "good",
      text: `Development: ${wordCount} words across ${sentenceCount} sentences, with room for the main idea.`,
    });
  } else if (development >= 60) {
    feedback.push({
      tone: "ok",
      text: `Development: add one more example so the talk feels complete (${wordCount} words).`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: `Development: the talk is thin (${wordCount} words). Add a reason and an example.`,
    });
  }

  if (linkMatches.length >= 2) {
    const shown = Array.from(new Set(linkMatches.map((item) => item.toLowerCase()))).slice(0, 2);
    feedback.push({
      tone: "good",
      text: `Coherence: ideas connect with “${shown.join("” and “")}”.`,
    });
  } else if (linkMatches.length === 1) {
    feedback.push({
      tone: "ok",
      text: `Coherence: “${linkMatches[0].toLowerCase()}” helps. Add one more linker such as for example.`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: "Coherence: join the ideas with because, for example, or as a result.",
    });
  }

  if (phrasesUsed.length > 0 && phrasesMissed.length === 0 && semanticMatches.length === 0) {
    feedback.push({
      tone: "good",
      text: "Collocations: the target phrases and wording fit the talk.",
    });
  } else if (phrasesUsed.length > 0) {
    feedback.push({
      tone: "ok",
      text: `Collocations: “${phrasesUsed[0]}” fits. Also try “${phrasesMissed[0] ?? "varied expressions"}”.`,
    });
  } else {
    feedback.push({
      tone: "bad",
      text: `Collocations: work in a phrase such as “${phrasesMissed[0]}”.`,
    });
  }

  if (fillerCount >= 3 || wpm > 180 || (wordCount >= 12 && wpm < 90)) {
    feedback.push({
      tone: fillerCount >= 3 || wpm > 180 ? "bad" : "ok",
      text:
        fillerCount >= 3
          ? `Fluency: ${fillerCount} fillers. Pause quietly instead of saying um.`
          : wpm > 180
            ? `Fluency: ${wpm} words per minute is too fast to follow.`
            : `Fluency: ${wpm} words per minute. Keep the ideas moving.`,
    });
  }

  const finalFeedback = applySemanticFeedback(feedback, semanticMatches);
  const primaryMatch =
    semanticMatches[0] ??
    resolveFallbackSemantic({
      mode: "part2",
      sentenceCount,
      fillerCount,
      phrasesUsed,
      phrasesMissed,
      feedback: finalFeedback,
      score,
    });

  return {
    score,
    wordCount,
    fillerCount,
    wpm,
    feedback: finalFeedback,
    phrasesUsed,
    phrasesMissed,
    conversationMode: "part2",
    sentenceCount,
    sceneId: primaryMatch?.sceneId ?? null,
    semanticMatch: primaryMatch,
    semanticMatches:
      semanticMatches.length > 0
        ? semanticMatches
        : primaryMatch
          ? [primaryMatch]
          : [],
  };
}
