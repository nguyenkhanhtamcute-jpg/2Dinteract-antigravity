"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clapperboard,
  Info,
  Mic,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Volume2,
} from "lucide-react";
import { Image as ImageIcon, Type as TypeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CONVERSATION_MODES,
  followUpFor,
  part2Cues,
  type ConversationMode,
} from "@/lib/conversation";
import { computeScore, type ScoreResult } from "@/lib/scoring";
import { StickFigureScene } from "@/components/stick-figure-scene";
import { getTopic, topicLabel, topics } from "@/lib/topics";
import { insertPracticeSession, type SaveResult } from "@/lib/supabase";
import { SignInButton } from "@/components/account-menu";
import { RequireAuth } from "@/components/require-auth";

type Phase = "idle" | "recording" | "review";

// Minimal typings for the Web Speech API which TypeScript's DOM lib omits.
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    item(index: number): { isFinal: boolean; 0: { transcript: string } };
    [index: number]: { isFinal: boolean; 0: { transcript: string } };
  };
}

type RecognitionCtor = (new () => SpeechRecognitionLike) | undefined;

function getRecognitionCtor(): RecognitionCtor {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (
    (w.SpeechRecognition as RecognitionCtor) ??
    (w.webkitSpeechRecognition as RecognitionCtor)
  );
}

export default function PracticePage() {
  return (
    <RequireAuth
      title="Sign in to practise"
      body="Practice is for signed-in students so every answer is saved to your own history."
    >
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}>
        <PracticeInner />
      </Suspense>
    </RequireAuth>
  );
}

function PracticeInner() {
  const searchParams = useSearchParams();

  const [topicId, setTopicId] = useState(() => {
    const fromUrl = searchParams.get("topic");
    return topics.some((t) => t.id === fromUrl) ? fromUrl! : topics[0].id;
  });
  const [promptIndex, setPromptIndex] = useState(0);
  const topic = useMemo(() => getTopic(topicId), [topicId]);
  const prompt = topic.prompts[promptIndex];
  const cues = useMemo(() => part2Cues(prompt), [prompt]);

  const [phase, setPhase] = useState<Phase>("idle");
  const [mode, setMode] = useState<ConversationMode>("turn");
  const [asked, setAsked] = useState(prompt.question);
  const [exchange, setExchange] = useState<{ question: string; answer: string }[]>([]);
  const [queuedFollowUp, setQueuedFollowUp] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [supported, setSupported] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<SaveResult | null>(null);
  const [playing, setPlaying] = useState(false);
  const [showSimulation, setShowSimulation] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef("");
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopRecordingRef = useRef<(() => void) | null>(null);
  const askedRef = useRef(prompt.question);
  const modeRef = useRef<ConversationMode>(mode);
  const phaseRef = useRef<Phase>("idle");
  const resetLock = useRef(false);
  const finalizingRef = useRef(false);
  modeRef.current = mode;

  useEffect(() => {
    setSupported(getRecognitionCtor() !== undefined);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recognitionRef.current?.stop();
    };
  }, []);

  const saveSession = useCallback(
    async (
      finalTranscript: string,
      duration: number,
      scoreResult: ScoreResult,
      askedPrompt: string
    ) => {
      if (finalTranscript.trim().length === 0) return;
      setSaving(true);
      setSaveResult(null);
      try {
        const saved = await insertPracticeSession({
          topic: topicLabel(topic),
          prompt: askedPrompt || prompt.question,
          transcript: finalTranscript,
          score: scoreResult.score,
          fluency_wpm: scoreResult.wpm,
          word_count: scoreResult.wordCount,
          filler_count: scoreResult.fillerCount,
          duration_seconds: Math.round(duration),
          conversation_mode: scoreResult.conversationMode ?? "turn",
        });
        setSaveResult(saved);
      } catch {
        setSaveResult("error");
      } finally {
        setSaving(false);
      }
    },
    [topic, prompt.question]
  );

  const stopRecording = useCallback(() => {
    if (resetLock.current || finalizingRef.current) return;
    finalizingRef.current = true;
    recognitionRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    const duration = (Date.now() - startedAtRef.current) / 1000;
    setElapsed(duration);
    const finalTranscript = finalTranscriptRef.current.trim();
    const activeMode = modeRef.current;
    const askedPrompt = askedRef.current || prompt.question;
    const scoreResult = computeScore(
      finalTranscript,
      duration,
      prompt,
      activeMode,
      askedPrompt
    );
    setResult(scoreResult);
    phaseRef.current = "review";
    setPhase("review");
    setQueuedFollowUp(
      activeMode === "turn" && finalTranscript
        ? followUpFor(prompt, finalTranscript)
        : null
    );
    saveSession(finalTranscript, duration, scoreResult, askedPrompt);
  }, [prompt, saveSession]);

  useEffect(() => {
    stopRecordingRef.current = () => {
      if (phaseRef.current === "recording") stopRecording();
    };
  }, [stopRecording]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const startRecording = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      return;
    }
    finalizingRef.current = false;
    resetLock.current = false;
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    finalTranscriptRef.current = "";
    setIsDemo(false);
    setTranscript("");
    setResult(null);
    setElapsed(0);

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0].transcript;
        if (res.isFinal) {
          finalTranscriptRef.current += text;
        } else {
          interim += text;
        }
      }
      setTranscript(finalTranscriptRef.current + interim);
    };
    recognition.onerror = (event) => {
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setSupported(false);
      }
    };
    recognition.onend = () => {
      // Ignore a late end event from a recognizer we already replaced.
      if (recognitionRef.current !== recognition) return;
      if (stopRecordingRef.current) stopRecordingRef.current();
    };

    recognitionRef.current = recognition;
    startedAtRef.current = Date.now();
    phaseRef.current = "recording";
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      phaseRef.current = "idle";
      return;
    }
    if (phaseRef.current !== "recording") return;
    setPhase("recording");
    timerRef.current = setInterval(
      () => setElapsed((Date.now() - startedAtRef.current) / 1000),
      200
    );
  }, []);

  const tryAgain = useCallback(() => {
    resetLock.current = true;
    finalizingRef.current = true;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    setQueuedFollowUp(null);
    setIsDemo(false);
    phaseRef.current = "idle";
    setPhase("idle");
    setTranscript("");
    setResult(null);
    setElapsed(0);
    finalTranscriptRef.current = "";
    window.setTimeout(() => {
      resetLock.current = false;
      finalizingRef.current = false;
    }, 80);
  }, []);

  const runErrorDemo = useCallback(() => {
    const demoTranscript = "I want to open the light and drink medicine";
    const demoDuration = 4;
    resetLock.current = true;
    finalizingRef.current = true;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);

    const activeMode = modeRef.current;
    const askedPrompt = askedRef.current || prompt.question;
    finalTranscriptRef.current = demoTranscript;
    setTranscript(demoTranscript);
    setElapsed(demoDuration);
    setSaving(false);
    setSaveResult(null);
    setIsDemo(true);

    const scoreResult = computeScore(
      demoTranscript,
      demoDuration,
      prompt,
      activeMode,
      askedPrompt
    );
    setResult(scoreResult);
    phaseRef.current = "review";
    setPhase("review");
    setQueuedFollowUp(
      activeMode === "turn" ? followUpFor(prompt, demoTranscript) : null
    );

    window.setTimeout(() => {
      resetLock.current = false;
      finalizingRef.current = false;
    }, 80);
  }, [prompt]);

  const resetKey = `${topicId}|${promptIndex}|${mode}`;
  const resetKeyRef = useRef(resetKey);
  useEffect(() => {
    if (resetKeyRef.current === resetKey) return;
    resetKeyRef.current = resetKey;
    resetLock.current = true;
    finalizingRef.current = true;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    askedRef.current = prompt.question;
    setAsked(prompt.question);
    setExchange([]);
    setQueuedFollowUp(null);
    setIsDemo(false);
    phaseRef.current = "idle";
    setPhase("idle");
    setTranscript("");
    setResult(null);
    setElapsed(0);
    finalTranscriptRef.current = "";
    const timer = window.setTimeout(() => {
      resetLock.current = false;
      finalizingRef.current = false;
    }, 80);
    return () => window.clearTimeout(timer);
  }, [resetKey, prompt.question]);

  const handleMic = useCallback(() => {
    if (phaseRef.current === "recording") {
      stopRecording();
      return;
    }
    if (
      phaseRef.current === "review" &&
      modeRef.current === "turn" &&
      queuedFollowUp
    ) {
      const answer = (finalTranscriptRef.current || transcript).trim();
      if (answer) {
        const question = askedRef.current;
        setExchange((prev) => [...prev, { question, answer }]);
      }
      askedRef.current = queuedFollowUp;
      setAsked(queuedFollowUp);
      setQueuedFollowUp(null);
    }
    startRecording();
  }, [queuedFollowUp, startRecording, stopRecording, transcript]);

  const nextTopic = useCallback(() => {
    setTopicId((prev) => {
      const idx = topics.findIndex((t) => t.id === prev);
      return topics[(idx + 1) % topics.length].id;
    });
    setPromptIndex(0);
  }, []);

  const switchTopic = useCallback((id: string) => {
    setTopicId(id);
    setPromptIndex(0);
  }, []);

  const nextPrompt = useCallback(() => {
    setPromptIndex((i) => (i + 1) % topic.prompts.length);
  }, [topic.prompts.length]);

  const spokenPrompt =
    phase === "review" && mode === "turn" && queuedFollowUp
      ? queuedFollowUp
      : mode === "turn"
        ? asked || prompt.question
        : prompt.question;

  const replayPrompt = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenPrompt);
      utterance.lang = "en-US";
      utterance.onend = () => setPlaying(false);
      utterance.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utterance);
    }
  }, [spokenPrompt]);

  const replayRecording = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(transcript);
      utterance.lang = "en-US";
      utterance.onend = () => setPlaying(false);
      utterance.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utterance);
    }
  }, [transcript]);

  const maxDuration = mode === "part2" ? 120 : mode === "step" ? 25 : 45;
  const recordingProgress = Math.min((elapsed / maxDuration) * 100, 100);
  const modeInfo =
    CONVERSATION_MODES.find((item) => item.id === mode) ?? CONVERSATION_MODES[0];
  const activeQuestion = mode === "turn" ? asked || prompt.question : prompt.question;

  const elapsedLabel = `${Math.floor(elapsed / 60)}:${String(
    Math.floor(elapsed % 60)
  ).padStart(2, "0")}`;
  const promptMeta =
    mode === "part2"
      ? "Topic card"
      : mode === "turn" && activeQuestion !== prompt.question
        ? "Follow-up question"
        : `Question ${promptIndex + 1} of ${topic.prompts.length}`;
  const locked = phase === "recording";

  const recorderTitle =
    phase === "recording"
      ? "Listening"
      : phase === "review"
        ? mode === "turn" && queuedFollowUp
          ? "Follow-up ready"
          : "Recording finished"
        : mode === "step"
          ? "Record one sentence"
          : mode === "part2"
            ? "Record your talk"
            : "Record your answer";
  const recorderHint =
    phase === "recording"
      ? "Tap the button again when you finish."
      : phase === "review" && mode === "turn" && queuedFollowUp
        ? "Tap the microphone to answer the follow-up, or try this turn again."
        : mode === "step"
          ? "Say one sentence, then stop."
          : mode === "part2"
            ? "Speak for one to two minutes, then stop for a summary."
            : "Tap the microphone and answer in your own words.";

  return (
    <div className="space-y-5">
      {/* Toolbar: unit, mode, view */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Practice
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{modeInfo.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={topicId} onValueChange={switchTopic} disabled={locked}>
            <SelectTrigger className="w-full sm:w-72" aria-label="Unit">
              <SelectValue placeholder="Select a unit" />
            </SelectTrigger>
            <SelectContent>
              {topics.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  Unit {t.unit}: {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={nextPrompt} disabled={locked}>
            <SkipForward />
            {mode === "step" ? "Next sentence" : "Next question"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="radiogroup"
          aria-label="Conversation mode"
          className="grid w-full grid-cols-3 rounded-full border bg-card p-1 sm:inline-flex sm:w-auto"
        >
          {CONVERSATION_MODES.map((item) => {
            const selected = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMode(item.id)}
                disabled={locked}
                title={item.hint}
                className={`min-h-9 cursor-pointer rounded-full px-2 py-1 text-[13px] font-medium leading-tight sm:whitespace-nowrap sm:px-4 sm:text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none ${
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Feedback display"
            className="inline-flex rounded-full border bg-card p-1"
          >
            {[
              { on: true, label: "Illustrated", Icon: ImageIcon },
              { on: false, label: "Text only", Icon: TypeIcon },
            ].map(({ on, label, Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => setShowSimulation(on)}
                aria-pressed={showSimulation === on}
                className={`flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors ${
                  showSimulation === on
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
          {showSimulation ? (
            <Button variant="ghost" onClick={runErrorDemo} disabled={locked}>
              <Clapperboard />
              Try a demo
            </Button>
          ) : null}
        </div>
      </div>

      {/* The question */}
      <section className="rounded-lg border bg-card p-5 sm:p-6" aria-live="polite">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-primary">{promptMeta}</p>
            <h2 className="mt-1.5 text-pretty text-xl font-semibold leading-snug text-foreground sm:text-2xl">
              {activeQuestion}
            </h2>
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Listen to the question"
            onClick={replayPrompt}
            className="shrink-0"
          >
            <Volume2 />
          </Button>
        </div>

        {mode === "part2" ? (
          <ul className="mt-4 grid gap-2 text-sm text-foreground sm:grid-cols-2">
            {cues.map((cue) => (
              <li key={cue} className="rounded-md bg-muted px-3 py-2 leading-snug">
                {cue}
              </li>
            ))}
          </ul>
        ) : null}

        {mode === "turn" && phase === "review" && queuedFollowUp ? (
          <p className="mt-4 rounded-md bg-accent px-4 py-3 text-sm leading-relaxed text-accent-foreground">
            <span className="font-semibold">Next: </span>
            {queuedFollowUp}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-muted-foreground">Phrases to try</span>
          {prompt.keyPhrases.map((phrase) => {
            const used = result?.phrasesUsed.includes(phrase);
            return (
              <span
                key={phrase}
                className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-sm ${
                  used
                    ? "border-success/40 bg-success/10 font-medium text-success"
                    : "border-border bg-background text-foreground"
                }`}
              >
                {used ? <CircleCheck className="h-3.5 w-3.5" aria-label="used" /> : null}
                {phrase}
              </span>
            );
          })}
        </div>
      </section>

      {!supported && (
        <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          Live speech recognition is not available in this browser. Use Chrome or
          Edge to record.
        </div>
      )}

      {/* Workspace */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          showSimulation ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" : ""
        }`}
      >
        <div className="order-2 flex min-w-0 flex-col gap-5 lg:order-1">
          {/* Recorder: pinned near the thumb on mobile */}
          <div className="sticky bottom-3 z-10 order-last rounded-lg border bg-card/95 p-4 shadow-[0_12px_32px_-16px_hsl(222_30%_15%/0.35)] backdrop-blur lg:static lg:order-none lg:shadow-none">
            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label={locked ? "Stop recording" : "Start recording"}
                onClick={handleMic}
                disabled={!supported}
                className={`relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 ${
                  locked
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
                }`}
              >
                {locked && (
                  <span className="absolute inset-0 rounded-full bg-destructive/30 motion-safe:animate-ping" />
                )}
                {locked ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-7 w-7" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-semibold text-foreground">{recorderTitle}</p>
                  {locked || phase === "review" ? (
                    <span className="text-sm font-medium tabular-nums text-muted-foreground">
                      {elapsedLabel}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
                  {recorderHint}
                </p>
                {locked ? (
                  <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-destructive transition-[width] duration-300"
                      style={{ width: `${recordingProgress}%` }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
            {phase === "review" ? (
              <div className="mt-4 flex gap-2 border-t pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={replayRecording}
                  disabled={!transcript || playing}
                >
                  <Play />
                  Play back
                </Button>
                <Button variant="outline" size="sm" onClick={tryAgain}>
                  <RotateCcw />
                  Try again
                </Button>
              </div>
            ) : null}
          </div>

          {/* Transcript */}
          <section className="rounded-lg border bg-card p-5" aria-labelledby="transcript-heading">
            <h2 id="transcript-heading" className="text-sm font-semibold text-foreground">
              What you said
            </h2>
            {mode === "turn" && exchange.length > 0 ? (
              <div className="mt-3 space-y-2 text-sm leading-relaxed">
                {exchange.slice(-2).map((turn, index) => (
                  <div key={`${turn.question}-${index}`} className="text-muted-foreground">
                    <p className="line-clamp-1">{turn.question}</p>
                    <p className="line-clamp-2 text-foreground">{turn.answer}</p>
                  </div>
                ))}
              </div>
            ) : null}
            <p
              className={`mt-3 min-h-24 whitespace-pre-wrap rounded-md bg-muted p-4 leading-relaxed ${
                transcript ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {transcript || "Your words appear here as you speak."}
            </p>
          </section>

          {/* Result */}
          {phase === "review" && result && (
            <section className="rounded-lg border bg-card p-5" aria-labelledby="score-heading">
              <div className="flex flex-wrap items-center gap-4">
                <div
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[5px] text-xl font-bold tabular-nums ${
                    result.score >= 80
                      ? "border-success text-success"
                      : result.score >= 60
                        ? "border-warning text-warning"
                        : "border-destructive text-destructive"
                  }`}
                >
                  {result.score}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 id="score-heading" className="font-semibold text-foreground">
                    {result.score >= 80
                      ? "Strong answer"
                      : result.score >= 60
                        ? "Good, with a few fixes"
                        : "Keep practising this one"}
                  </h2>
                  <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <div className="flex gap-1">
                      <dt className="sr-only">Words</dt>
                      <dd className="tabular-nums">{result.wordCount} words</dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className="sr-only">Pace</dt>
                      <dd className="tabular-nums">{result.wpm} wpm</dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className="sr-only">Fillers</dt>
                      <dd className="tabular-nums">
                        {result.fillerCount} filler{result.fillerCount === 1 ? "" : "s"}
                      </dd>
                    </div>
                  </dl>
                </div>
                <Button onClick={nextTopic} className="w-full sm:w-auto">
                  Next topic
                  <ArrowRight />
                </Button>
              </div>

              <div className="mt-3 text-sm">
                {isDemo ? (
                  <p className="text-muted-foreground">Demo answer. Not saved to history.</p>
                ) : saving ? (
                  <p className="text-muted-foreground">Saving to history…</p>
                ) : saveResult === "signed-out" ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted px-3 py-2">
                    <p className="text-muted-foreground">Not saved. Sign in to keep your history.</p>
                    <SignInButton size="sm" />
                  </div>
                ) : saveResult === "error" ? (
                  <p className="text-warning">Not saved. Check your connection.</p>
                ) : (
                  <p className="text-muted-foreground">Saved to your history.</p>
                )}
              </div>

              <ul className="mt-4 space-y-2.5 border-t pt-4">
                {result.feedback.map((item, i) => {
                  const Icon =
                    item.tone === "good" ? CircleCheck : item.tone === "ok" ? CircleAlert : CircleX;
                  const tone =
                    item.tone === "good"
                      ? "text-success"
                      : item.tone === "ok"
                        ? "text-warning"
                        : "text-destructive";
                  return (
                    <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} aria-hidden />
                      <span className="text-foreground">{item.text}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* 2D stage */}
        {showSimulation ? (
          <section
            className="order-1 rounded-lg border bg-card p-4 sm:p-5 lg:sticky lg:top-24 lg:order-2 lg:self-start"
            aria-labelledby="stage-heading"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="stage-heading" className="font-semibold text-foreground">
                Mô phỏng ngữ nghĩa 2D
              </h2>
              <span className="text-sm text-muted-foreground">
                {phase === "review" && result?.sceneId
                  ? "Acting out your answer"
                  : locked
                    ? "Listening"
                    : "Waiting for you"}
              </span>
            </div>
            <StickFigureScene phase={phase} result={result} />
          </section>
        ) : null}
      </div>
    </div>
  );
}
