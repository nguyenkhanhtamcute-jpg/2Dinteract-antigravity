"use client";

import { CONVERSATION_MODE_IDS } from "@/lib/conversation";
import { useLanguage } from "@/components/language-provider";

export function ModesSection() {
  const { t } = useLanguage();
  return (
    <section
      aria-labelledby="modes-heading"
      className="grid gap-10 rounded-lg bg-secondary/70 p-6 sm:p-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16"
    >
      <div>
        <h2
          id="modes-heading"
          className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          {t.welcome.modesTitle}
        </h2>
        <p className="mt-3 max-w-[40ch] text-muted-foreground">
          {t.welcome.modesBody}
        </p>
      </div>
      <ol className="space-y-6">
        {CONVERSATION_MODE_IDS.map((id) => t.modes[id]).map((mode) => (
          <li key={mode.label} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-6">
            <div>
              <p className="font-semibold text-foreground">{mode.label}</p>
              <p className="text-sm text-muted-foreground">{mode.hint}</p>
            </div>
            <p className="leading-relaxed text-foreground/85">{mode.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
