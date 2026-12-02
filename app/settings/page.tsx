"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck, Monitor, Moon, Sun } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { LANGS } from "@/lib/i18n";

const THEMES = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
] as const;

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { t, lang, setLang } = useLanguage();
  const ts = t.settings;
  const [mounted, setMounted] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      const w = window as unknown as Record<string, unknown>;
      setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    }
  }, []);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-2xl space-y-4" aria-busy="true">
        <div className="h-9 w-40 animate-pulse rounded-full bg-muted" />
        <div className="h-44 animate-pulse rounded-lg bg-muted" />
        <div className="h-44 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  const current = theme ?? "system";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {ts.title}
        </h1>
        <p className="mt-1 text-muted-foreground">{ts.subtitle}</p>
      </div>

      <section className="rounded-lg border bg-card p-5 sm:p-6" aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="font-semibold text-foreground">
          {ts.theme}
        </h2>
        <div role="radiogroup" aria-labelledby="theme-heading" className="mt-4 grid grid-cols-3 gap-3">
          {THEMES.map(({ value, icon: Icon }) => {
            const active = current === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(value)}
                className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border p-4 text-sm font-medium transition-colors ${
                  active
                    ? "border-primary bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                {ts[value]}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border bg-card p-5 sm:p-6" aria-labelledby="lang-heading">
        <h2 id="lang-heading" className="font-semibold text-foreground">
          {ts.language}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{ts.languageHint}</p>
        <div role="radiogroup" aria-labelledby="lang-heading" className="mt-4 grid grid-cols-2 gap-3">
          {LANGS.map((option) => {
            const active = lang === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                lang={option.value}
                onClick={() => setLang(option.value)}
                className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-md border p-3 text-sm font-medium transition-colors ${
                  active
                    ? "border-primary bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                <span className="text-xs font-bold">{option.short}</span>
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border bg-card p-5 sm:p-6" aria-labelledby="mic-heading">
        <h2 id="mic-heading" className="font-semibold text-foreground">
          {ts.mic}
        </h2>
        <div
          className={`mt-4 flex items-start gap-3 rounded-md p-4 text-sm ${
            speechSupported ? "bg-success/10" : "bg-warning/10"
          }`}
        >
          {speechSupported ? (
            <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          ) : (
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
          )}
          <div>
            <p className="font-semibold text-foreground">
              {speechSupported ? ts.speechOk : ts.speechMissing}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {speechSupported ? ts.speechOkBody : ts.speechMissingBody}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {ts.micNote}
        </p>
      </section>
    </div>
  );
}
