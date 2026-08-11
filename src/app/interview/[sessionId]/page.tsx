"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";

interface Turn {
  id: string;
  questionText: string;
  questionType: string;
}

interface PastEntry {
  question: string;
  answer: string;
  feedback: string;
}

// Minimal typing shim for the browser SpeechRecognition API (not in default TS lib DOM)
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
};

export default function InterviewSessionPage() {
  const router = useRouter();
  const params = useParams<{ sessionId: string }>();
  const [turn, setTurn] = useState<Turn | null>(null);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(true); // true while first question loads
  const [history, setHistory] = useState<PastEntry[]>([]);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en-US" | "hi-IN">("en-US");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Load the first question that /api/interview/start already created.
  // We fetch it via the session's turns since /start doesn't persist client state.
  useEffect(() => {
    fetch(`/api/interview/current?sessionId=${params.sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.status === "COMPLETED") {
          router.push(`/interview/${params.sessionId}/report`);
          return;
        }
        if (data.turn) setTurn(data.turn);
        if (data.history) {
          setHistory(
            data.history.map((h: any) => ({
              question: h.question,
              answer: h.answer,
              feedback: h.feedback ?? ""
            }))
          );
        }
        setSubmitting(false);
      })
      .catch(() => setSubmitting(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.sessionId]);

  function toggleVoice() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Voice input isn't supported in this browser — try Chrome, or type your answer.");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const recognition: SpeechRecognitionLike = new SpeechRecognition();
    recognition.lang = voiceLang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setAnswer(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  async function handleSubmit() {
    if (!turn || !answer.trim()) return;
    setSubmitting(true);
    setError(null);
    if (listening) recognitionRef.current?.stop();

    const res = await fetch("/api/interview/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: params.sessionId, turnId: turn.id, answerText: answer })
    });

    if (!res.ok) {
      setError("Something went wrong submitting your answer. Please try again.");
      setSubmitting(false);
      return;
    }

    const data = await res.json();

    if (data.done) {
      router.push(`/interview/${params.sessionId}/report`);
      return;
    }

    setHistory((h) => [
      ...h,
      { question: turn.questionText, answer, feedback: data.evaluation.feedback }
    ]);
    setTurn(data.turn);
    setAnswer("");
    setSubmitting(false);
  }

  return (
    <main className="min-h-screen bg-parchment text-ink px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-2xl">Mock interview</h1>
          <span className="text-mist text-sm font-mono">Question {history.length + 1}</span>
        </div>

        {history.map((h, i) => (
          <div key={i} className="mb-6 opacity-60">
            <p className="font-medium mb-1">{h.question}</p>
            <p className="text-mist text-sm mb-1">{h.answer}</p>
            <p className="text-signal text-xs">{h.feedback}</p>
          </div>
        ))}

        {turn && (
          <div className="bg-ink text-parchment rounded-2xl p-6 mb-6">
            <p className="text-mist text-xs uppercase tracking-wide mb-2">{turn.questionType}</p>
            <p className="font-display text-xl">{turn.questionText}</p>
          </div>
        )}

        {error && <p className="text-rust text-sm mb-4">{error}</p>}

        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type or speak your answer…"
          rows={5}
          className="w-full border border-ink/20 rounded-xl px-4 py-3 mb-4 outline-none focus:border-ember"
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleVoice}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition ${
                listening ? "bg-rust text-parchment border-rust" : "border-ink/20 hover:border-ink/40"
              }`}
            >
              {listening ? "● Stop listening" : "🎙 Speak answer"}
            </button>
            <select
              value={voiceLang}
              onChange={(e) => setVoiceLang(e.target.value as "en-US" | "hi-IN")}
              className="text-sm border border-ink/20 rounded-full px-3 py-2 bg-transparent"
            >
              <option value="en-US">English</option>
              <option value="hi-IN">हिंदी</option>
            </select>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || !answer.trim()}
            className="bg-ember text-ink px-6 py-2.5 rounded-full font-medium hover:brightness-110 transition disabled:opacity-40"
          >
            {submitting ? "Evaluating…" : "Submit answer"}
          </button>
        </div>
      </div>
    </main>
  );
}
