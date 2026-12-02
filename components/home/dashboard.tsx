"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { topics } from "@/lib/topics";

function firstName(user: User | null): string | null {
  const full = user?.user_metadata?.full_name as string | undefined;
  return full?.trim().split(/\s+/).at(-1) ?? null;
}

/** Home page for signed-in students: jump straight into a unit. */
export function Dashboard({ user }: { user: User | null }) {
  const [sessions, setSessions] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { supabase } = await import("@/lib/supabase");
        if (!supabase || !user) return;
        const { count } = await supabase
          .from("practice_sessions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id);
        if (active) setSessions(count ?? 0);
      } catch {
        if (active) setSessions(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const name = firstName(user);

  return (
    <div className="space-y-12">
      <section className="rise-in flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {name ? `Welcome back, ${name}` : "Welcome back"}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {sessions && sessions > 0
              ? `You have finished ${sessions} session${sessions === 1 ? "" : "s"}. Pick a unit to keep going.`
              : "Pick a unit to start your first session."}
          </p>
        </div>
        <div className="flex gap-3">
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
      </section>

      <section aria-labelledby="units-heading">
        <h2 id="units-heading" className="text-xl font-bold tracking-tight text-foreground">
          Units in Global Success 11
        </h2>
        <ul className="mt-5 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {topics.map((topic, index) => {
            const Icon = topic.icon;
            return (
              <li key={topic.id} className="rise-in" style={{ ["--i" as string]: index }}>
                <Link
                  href={`/practice?topic=${topic.id}`}
                  className="group flex h-full flex-col rounded-lg border bg-card p-4 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_30px_-18px_hsl(176_60%_20%/0.45)] active:translate-y-0"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-accent-foreground">
                      <Icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                      Unit {topic.unit}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold leading-snug text-foreground">{topic.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {topic.description}
                  </p>
                  <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Practise
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
