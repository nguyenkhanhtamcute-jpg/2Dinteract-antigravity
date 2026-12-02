"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StickFigureScene } from "@/components/stick-figure-scene";
import { CONVERSATION_MODES } from "@/lib/conversation";
import { computeScore } from "@/lib/scoring";
import { topics } from "@/lib/topics";

// A real scoring run, so the hero shows the actual product reacting to a
// common literal-translation mistake rather than a mock-up.
const SAMPLE_ANSWER = "When I get home I open the light and do my homework.";
const sampleResult = computeScore(SAMPLE_ANSWER, 5, topics[0].prompts[0]);

export default function HomePage() {
  const [sessions, setSessions] = useState<number | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const { supabase } = await import("@/lib/supabase");
        if (!supabase) return;
        const { count } = await supabase
          .from("practice_sessions")
          .select("id", { count: "exact", head: true });
        setSessions(count ?? 0);
      } catch {
        setSessions(null);
      }
    }
    load();
  }, []);

  return (
    <div className="space-y-20 sm:space-y-28">
      {/* Hero: message left, the live 2D stage right */}
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:pt-8">
        <div className="rise-in max-w-xl">
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[50px]">
            <span className="block">Say it out loud.</span>
            <span className="block">See what it means.</span>
          </h1>
          <p className="mt-5 max-w-[46ch] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            Answer Grade 11 speaking questions, get an instant score, and watch
            literal-translation mistakes acted out on stage.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/practice">
                Start practising
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/history">See your progress</Link>
            </Button>
          </div>
        </div>

        <figure
          className="rise-in rounded-lg border bg-card p-4 shadow-[0_24px_60px_-28px_hsl(176_60%_20%/0.35)] sm:p-5"
          style={{ ["--i" as string]: 2 }}
          aria-label="Example: the 2D stage acting out a literal-translation mistake"
        >
          <figcaption className="mb-3 rounded-md bg-muted px-4 py-3 text-sm leading-relaxed text-foreground">
            <span className="font-semibold">A student said: </span>
            &ldquo;{SAMPLE_ANSWER}&rdquo;
          </figcaption>
          <StickFigureScene phase="review" result={sampleResult} />
        </figure>
      </section>

      {/* Units: exactly ten tiles, five per row on desktop */}
      <section aria-labelledby="units-heading">
        <div className="max-w-2xl">
          <h2
            id="units-heading"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Pick a unit from your textbook
          </h2>
          <p className="mt-2 text-muted-foreground">
            Every unit of Global Success 11 has three speaking questions and the
            phrases worth using in your answer.
            {sessions !== null && sessions > 0
              ? ` You have finished ${sessions} session${sessions === 1 ? "" : "s"} so far.`
              : null}
          </p>
        </div>

        <ul className="mt-8 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {topics.map((topic, index) => {
            const Icon = topic.icon;
            return (
              <li
                key={topic.id}
                className="rise-in"
                style={{ ["--i" as string]: index }}
              >
                <Link
                  href={`/practice?topic=${topic.id}`}
                  className="group flex h-full flex-col rounded-lg border bg-card p-4 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_-18px_hsl(176_60%_20%/0.45)] active:translate-y-0"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-accent-foreground">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                      Unit {topic.unit}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold leading-snug text-foreground">
                    {topic.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {topic.description}
                  </p>
                  <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Practise
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Modes: heading left, the three ways to practise right */}
      <section className="grid gap-10 rounded-lg bg-secondary/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Three ways to practise
          </h2>
          <p className="mt-3 max-w-[40ch] text-muted-foreground">
            Short turns build fluency. The topic card trains the longer talk you
            need in a speaking test.
          </p>
        </div>
        <ol className="space-y-6">
          {CONVERSATION_MODES.map((mode) => (
            <li key={mode.id} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <div>
                <p className="font-semibold text-foreground">{mode.label}</p>
                <p className="text-sm text-muted-foreground">{mode.hint}</p>
              </div>
              <p className="leading-relaxed text-foreground/85">{mode.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
