/**
 * Contract between the frontend and the (future) backend. Types only, no
 * runtime code, so both sides can import it. See docs/kien-truc-fe-be.md.
 *
 * Every endpoint requires a Supabase access token:
 *   Authorization: Bearer <session.access_token>
 * and the backend must verify it before doing anything else.
 */
import type { ConversationMode } from "./conversation";
import type { ScoreResult } from "./scoring";

export type Grade = 10 | 11 | 12;

/** Standard error body for every endpoint. */
export interface ApiError {
  error: { code: "unauthorized" | "bad-request" | "rate-limited" | "upstream" | "internal"; message: string };
}

/** POST /api/score  (one spoken answer in modes 2 and 3) */
export interface ScoreRequest {
  grade: Grade;
  topicId: string;
  mode: ConversationMode;
  /** The question the student actually answered (may be a follow-up). */
  question: string;
  transcript: string;
  durationSeconds: number;
}

/** One named criterion, with proof taken from the student's own words. */
export interface CriterionResult {
  /** Matches `id` in lib/criteria.ts so the public /criteria page stays truthful. */
  criterionId: string;
  score: number; // 0-100
  weight: number; // percent of the final score
  /** Exact quote from the transcript that justifies the score. Empty if none. */
  evidence: string;
  suggestion: string;
}

export interface ScoreResponse extends ScoreResult {
  criteria: CriterionResult[];
  /** "rules" when the AI was unavailable and the fallback scorer ran. */
  source: "ai" | "rules";
  /** Error kind that decides which animation plays. */
  errorKind: "none" | "unknown-word-or-many-errors" | "misused-word";
}

/** POST /api/follow-up  (mode 2: next question on the same topic) */
export interface FollowUpRequest {
  grade: Grade;
  topicId: string;
  history: { question: string; answer: string }[];
}
export interface FollowUpResponse {
  question: string;
}

/** POST /api/pronunciation  (mode 1, multipart: field `audio` plus these fields) */
export interface PronunciationRequestFields {
  grade: Grade;
  /** The word or short phrase the student was asked to say. */
  referenceText: string;
}
export interface PronunciationResponse {
  accuracy: number; // 0-100
  fluency: number;
  completeness: number;
  words: {
    word: string;
    accuracy: number;
    phonemes: { phoneme: string; accuracy: number }[];
  }[];
}

/** GET /api/topics?grade=10|11|12 */
export interface TopicsResponse {
  grade: Grade;
  topics: { id: string; unit: number; name: string; prompts: { question: string; keyPhrases: string[] }[] }[];
}
