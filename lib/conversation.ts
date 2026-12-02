import { containsPhrase } from "./scoring";
import type { Prompt } from "./topics";

export type ConversationMode = "turn" | "step" | "part2";

/** Display order; labels and descriptions live in lib/i18n.ts. */
export const CONVERSATION_MODE_IDS: ConversationMode[] = ["turn", "step", "part2"];

export function isConversationMode(value: unknown): value is ConversationMode {
  return value === "turn" || value === "step" || value === "part2";
}

export function part2Cues(prompt: Prompt): string[] {
  const [first, second, third] = prompt.keyPhrases;
  return [
    "Open with a direct answer to the topic",
    first ? `Develop the idea with “${first}”` : "Add a clear reason",
    second ? `Give an example using “${second}”` : "Add one short example",
    third ? `Close naturally with “${third}”` : "End with a short conclusion",
  ];
}

/** A light follow-up that stays on the student's own reply. */
export function followUpFor(prompt: Prompt, transcript: string): string {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const used = prompt.keyPhrases.find((phrase) => containsPhrase(transcript, phrase));
  if (words.length < 6) {
    return "Could you add one short reason?";
  }
  if (used) {
    return `You used “${used}”. Can you give one example?`;
  }
  const snippet = words.slice(0, 5).join(" ");
  return `You said “${snippet}…”. What is one more detail?`;
}
