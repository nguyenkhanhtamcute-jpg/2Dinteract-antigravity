"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { SignInButton } from "@/components/account-menu";
import { ModesSection } from "@/components/home/modes-section";
import { SampleStage } from "@/components/home/sample-stage";
import { useLanguage } from "@/components/language-provider";

const MISTAKES = [
  { said: "open the light", natural: "turn on the light" },
  { said: "drink medicine", natural: "take medicine" },
  { said: "make homework", natural: "do homework" },
  { said: "a big rain", natural: "heavy rain" },
  { said: "go to home", natural: "go home" },
  { said: "I very like it", natural: "I really like it" },
];

/** Home page for visitors who have not signed in yet. */
export function Welcome() {
  const { t } = useLanguage();
  return (
    <div className="space-y-20 sm:space-y-28">
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:pt-8">
        <div className="rise-in max-w-xl">
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[50px]">
            <span className="block">{t.welcome.title1}</span>
            <span className="block">{t.welcome.title2}</span>
          </h1>
          <p className="mt-5 max-w-[46ch] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t.welcome.lead}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <SignInButton size="lg" variant="default" />
            <a
              href="#mistakes"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold text-foreground underline-offset-4 hover:underline"
            >
              {t.welcome.howItWorks}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>
        <SampleStage />
      </section>

      <section id="mistakes" aria-labelledby="mistakes-heading" className="scroll-mt-24">
        <div className="max-w-2xl">
          <h2
            id="mistakes-heading"
            className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            {t.welcome.mistakesTitle}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {t.welcome.mistakesBody}
          </p>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {MISTAKES.map((m) => (
            <li key={m.said} className="rounded-lg border bg-card p-4 sm:p-5">
              <p className="text-sm text-muted-foreground">{t.welcome.insteadOf}</p>
              <p className="mt-0.5 font-medium text-destructive line-through decoration-destructive/50">
                {m.said}
              </p>
              <p className="mt-3 text-sm text-muted-foreground">{t.welcome.say}</p>
              <p className="mt-0.5 font-semibold text-foreground sm:text-lg">{m.natural}</p>
            </li>
          ))}
        </ul>
      </section>

      <ModesSection />

      <p className="text-center text-sm text-muted-foreground">
        <Link href="/criteria" className="font-medium text-primary underline-offset-4 hover:underline">
          {t.nav.criteria}
        </Link>
      </p>

      <section className="flex flex-col items-start gap-6 rounded-lg border bg-card p-6 sm:p-10 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              {t.welcome.privacyTitle}
            </h2>
            <p className="mt-1 max-w-[52ch] text-muted-foreground">
              {t.welcome.privacyBody}
            </p>
          </div>
        </div>
        <SignInButton size="lg" variant="default" className="shrink-0" />
      </section>
    </div>
  );
}
