"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import { ArrowRight, Clock, History as HistoryIcon, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isConversationMode, conversationModeLabel } from "@/lib/conversation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/auth-provider";
import { SignInButton } from "@/components/account-menu";
import { findTopicByLabel } from "@/lib/topics";

interface SessionRow {
  id: string;
  topic: string;
  prompt: string;
  transcript: string;
  score: number;
  word_count: number | null;
  filler_count: number | null;
  duration_seconds: number | null;
  created_at: string;
  /** Null on sessions saved before conversation modes existed. */
  conversation_mode: string | null;
}

function scoreTone(score: number) {
  if (score >= 80) return "border-success/40 text-success";
  if (score >= 60) return "border-warning/40 text-warning";
  return "border-destructive/40 text-destructive";
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SessionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;

  const load = useCallback(async () => {
    if (!supabase) {
      setError("History is unavailable because the database is not connected.");
      return;
    }
    if (!userId) return;
    setError(null);
    try {
      // RLS already limits rows to this user; the filter keeps intent explicit.
      const { data, error: err } = await supabase
        .from("practice_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (err) throw err;
      setSessions(
        (data ?? []).map((row) => {
          const score = Number(row.score);
          const created = row.created_at ? new Date(row.created_at) : null;
          return {
            id: String(row.id ?? ""),
            topic: row.topic ?? "",
            prompt: row.prompt ?? "",
            transcript: row.transcript ?? "",
            score: Number.isFinite(score) ? score : 0,
            word_count: row.word_count ?? null,
            filler_count: row.filler_count ?? null,
            duration_seconds: row.duration_seconds ?? null,
            created_at:
              created && !Number.isNaN(created.getTime())
                ? created.toISOString()
                : new Date().toISOString(),
            conversation_mode: isConversationMode(row.conversation_mode)
              ? row.conversation_mode
              : null,
          };
        })
      );
    } catch {
      setError("Could not load your practice history. Please try again.");
    }
  }, [userId]);

  useEffect(() => {
    // A different (or no) account must never see the previous one's rows.
    setSessions(null);
    load();
  }, [load]);

  async function handleDelete() {
    if (!deleteTarget || !supabase) return;
    setDeleting(true);
    try {
      const { error: err } = await supabase
        .from("practice_sessions")
        .delete()
        .eq("id", deleteTarget.id);
      if (err) throw err;
      setSessions((prev) =>
        prev ? prev.filter((s) => s.id !== deleteTarget.id) : prev
      );
      setDeleteTarget(null);
    } catch {
      setError("Could not delete that session. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  const completed = sessions?.length ?? 0;
  const avgScore =
    sessions && sessions.length > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + s.score, 0) / sessions.length
        )
      : 0;
  const bestScore = sessions?.reduce((max, s) => Math.max(max, s.score), 0) ?? 0;
  const streakDays = (() => {
    if (!sessions || sessions.length === 0) return 0;
    const days = new Set(
      sessions.map((s) => format(new Date(s.created_at), "yyyy-MM-dd"))
    );
    let streak = 0;
    const cursor = new Date();
    while (days.has(format(cursor, "yyyy-MM-dd"))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  })();

  if (supabase && !authLoading && !user) {
    return (
      <EmptyPanel
        title="Sign in to see your history"
        body="Your sessions are saved to your Google account, so only you can see them."
        action={<SignInButton size="lg" />}
      />
    );
  }

  if (error) {
    return (
      <EmptyPanel
        title="History did not load"
        body={error}
        action={
          <Button variant="outline" onClick={load}>
            Try again
          </Button>
        }
      />
    );
  }

  if (sessions === null) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading history">
        <div className="h-9 w-56 animate-pulse rounded-full bg-muted" />
        <div className="h-24 animate-pulse rounded-lg bg-muted" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  const stats = [
    { label: "Sessions", value: String(completed) },
    { label: "Average score", value: avgScore > 0 ? String(avgScore) : "None yet" },
    { label: "Best score", value: bestScore > 0 ? String(bestScore) : "None yet" },
    {
      label: "Day streak",
      value: `${streakDays} day${streakDays === 1 ? "" : "s"}`,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Your progress
          </h1>
          <p className="mt-1 text-muted-foreground">
            Every saved session, newest first.
          </p>
        </div>
        <Button asChild>
          <Link href="/practice">
            Practise now
            <ArrowRight />
          </Link>
        </Button>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-card px-5 py-4">
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-foreground sm:text-3xl">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {sessions.length === 0 ? (
        <EmptyPanel
          title="No sessions yet"
          body="Answer your first question and it will show up here with its score."
          action={
            <Button asChild>
              <Link href="/practice">Start your first session</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {sessions.map((s) => {
            const topicName = findTopicByLabel(s.topic)?.name ?? (s.topic || "Practice");
            return (
              <li
                key={s.id}
                className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-4 rounded-lg border bg-card p-4 sm:p-5"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-base font-bold tabular-nums ${scoreTone(
                    s.score
                  )}`}
                  aria-label={`Score ${s.score}`}
                >
                  {s.score}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-semibold text-foreground">{topicName}</span>
                    {s.conversation_mode ? (
                      <span className="text-muted-foreground">
                        {conversationModeLabel(s.conversation_mode)}
                      </span>
                    ) : null}
                    <time
                      dateTime={s.created_at}
                      title={format(new Date(s.created_at), "PPpp")}
                      className="text-muted-foreground"
                    >
                      {formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}
                    </time>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm font-medium text-foreground">
                    {s.prompt}
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    &ldquo;{s.transcript}&rdquo;
                  </p>
                  <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {Math.round(s.duration_seconds ?? 0)}s
                    </span>
                    <span className="tabular-nums">{s.word_count ?? 0} words</span>
                    <span className="tabular-nums">{s.filler_count ?? 0} fillers</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete session"
                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeleteTarget(s)}
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="rounded-lg">
          <DialogHeader>
            <DialogTitle>Delete this session?</DialogTitle>
            <DialogDescription>
              It will be removed from your history. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmptyPanel({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center rounded-lg border border-dashed bg-card px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <HistoryIcon className="h-5 w-5" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{body}</p>
      <div className="mt-6">{action}</div>
    </div>
  );
}
