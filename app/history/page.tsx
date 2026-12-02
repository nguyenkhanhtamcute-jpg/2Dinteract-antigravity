"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import { vi as viLocale } from "date-fns/locale";
import { ArrowRight, Clock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isConversationMode, type ConversationMode } from "@/lib/conversation";
import { useLanguage } from "@/components/language-provider";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/components/auth-provider";
import { EmptyPanel } from "@/components/empty-panel";
import { RequireAuth } from "@/components/require-auth";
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
  conversation_mode: ConversationMode | null;
}

function scoreTone(score: number) {
  if (score >= 80) return "border-success/40 text-success";
  if (score >= 60) return "border-warning/40 text-warning";
  return "border-destructive/40 text-destructive";
}

export default function HistoryPage() {
  return (
    <RequireAuth page="history">
      <HistoryContent />
    </RequireAuth>
  );
}

function HistoryContent() {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  // Stored as a key so switching language re-renders the message without a refetch.
  const [error, setError] = useState<"unavailable" | "loadFailed" | "deleteFailed" | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SessionRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { user } = useAuth();
  const { t, lang } = useLanguage();
  const th = t.history;
  const dateLocale = lang === "vi" ? viLocale : undefined;
  const userId = user?.id ?? null;

  const load = useCallback(async () => {
    if (!supabase) {
      setError("unavailable");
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
      setError("loadFailed");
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
      setError("deleteFailed");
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

  if (error) {
    return (
      <EmptyPanel
        title={th.loadFailedTitle}
        body={th[error]}
        action={
          <Button variant="outline" onClick={load}>
            {th.tryAgain}
          </Button>
        }
      />
    );
  }

  if (sessions === null) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={th.loading}>
        <div className="h-9 w-56 animate-pulse rounded-full bg-muted" />
        <div className="h-24 animate-pulse rounded-lg bg-muted" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  const stats = [
    { label: th.sessions, value: String(completed) },
    { label: th.average, value: avgScore > 0 ? String(avgScore) : th.noneYet },
    { label: th.best, value: bestScore > 0 ? String(bestScore) : th.noneYet },
    { label: th.streak, value: th.days(streakDays) },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {th.title}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {th.subtitle}
          </p>
        </div>
        <Button asChild>
          <Link href="/practice">
            {th.practiseNow}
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
          title={th.emptyTitle}
          body={th.emptyBody}
          action={
            <Button asChild>
              <Link href="/practice">{th.emptyAction}</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {sessions.map((s) => {
            const topicName = findTopicByLabel(s.topic)?.name ?? (s.topic || th.fallbackTopic);
            return (
              <li
                key={s.id}
                className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-4 rounded-lg border bg-card p-4 sm:p-5"
              >
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-full border-2 text-base font-bold tabular-nums ${scoreTone(
                    s.score
                  )}`}
                  aria-label={th.score(s.score)}
                >
                  {s.score}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-semibold text-foreground">{topicName}</span>
                    {s.conversation_mode ? (
                      <span className="text-muted-foreground">
                        {t.modes[s.conversation_mode].label}
                      </span>
                    ) : null}
                    <time
                      dateTime={s.created_at}
                      title={format(new Date(s.created_at), "PPpp", { locale: dateLocale })}
                      className="text-muted-foreground"
                    >
                      {formatDistanceToNow(new Date(s.created_at), { addSuffix: true, locale: dateLocale })}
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
                    <span className="tabular-nums">{th.words(s.word_count ?? 0)}</span>
                    <span className="tabular-nums">{th.fillers(s.filler_count ?? 0)}</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={th.deleteSession}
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
            <DialogTitle>{th.deleteTitle}</DialogTitle>
            <DialogDescription>
              {th.deleteBody}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {th.cancel}
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? th.deleting : th.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
