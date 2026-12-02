"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck, Monitor, Moon, Sun } from "lucide-react";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Match device", icon: Monitor },
] as const;

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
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
          Settings
        </h1>
        <p className="mt-1 text-muted-foreground">How 2Dinteract looks on this device.</p>
      </div>

      <section className="rounded-lg border bg-card p-5 sm:p-6" aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="font-semibold text-foreground">
          Theme
        </h2>
        <div role="radiogroup" aria-labelledby="theme-heading" className="mt-4 grid grid-cols-3 gap-3">
          {THEMES.map(({ value, label, icon: Icon }) => {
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
                {label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border bg-card p-5 sm:p-6" aria-labelledby="mic-heading">
        <h2 id="mic-heading" className="font-semibold text-foreground">
          Microphone and speech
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
              {speechSupported
                ? "Speech recognition works in this browser"
                : "Speech recognition is not available here"}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {speechSupported
                ? "You can record answers on the Practice page."
                : "Open 2Dinteract in Chrome or Edge to record answers."}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Your browser asks for microphone permission the first time you record.
          Speech is turned into text by the browser, and only the final text is
          saved to your history.
        </p>
      </section>
    </div>
  );
}
