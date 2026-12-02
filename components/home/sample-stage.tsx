"use client";

import { StickFigureScene } from "@/components/stick-figure-scene";
import { useLanguage } from "@/components/language-provider";
import { computeScore } from "@/lib/scoring";
import { topics } from "@/lib/topics";

// A real scoring run, so the page shows the product reacting to a common
// literal-translation mistake rather than a mock-up.
const SAMPLE_ANSWER = "When I get home I open the light and do my homework.";
const sampleResult = computeScore(SAMPLE_ANSWER, 5, topics[0].prompts[0]);

export function SampleStage() {
  const { t } = useLanguage();
  return (
    <figure
      className="rise-in rounded-lg border bg-card p-4 shadow-[0_24px_60px_-28px_hsl(176_60%_20%/0.35)] sm:p-5"
      style={{ ["--i" as string]: 2 }}
      aria-label={t.welcome.sampleAria}
    >
      <figcaption className="mb-3 rounded-md bg-muted px-4 py-3 text-sm leading-relaxed text-foreground">
        <span className="font-semibold">{t.welcome.sampleSaid}</span>
        &ldquo;{SAMPLE_ANSWER}&rdquo;
      </figcaption>
      <StickFigureScene phase="review" result={sampleResult} />
    </figure>
  );
}
