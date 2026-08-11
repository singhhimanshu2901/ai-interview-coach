"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const ROLES = [
  "Software Engineer",
  "Data Analyst",
  "AI/ML Engineer",
  "Frontend Developer",
  "Backend Developer",
  "HR Interview"
];

export default function InterviewSetupPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    const jobRole = selected === "custom" ? custom.trim() : selected;
    if (!jobRole) return;

    setLoading(true);
    setError(null);

    const res = await fetch("/api/interview/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobRole })
    });

    if (!res.ok) {
      setError("Couldn't start the interview. Please try again.");
      setLoading(false);
      return;
    }

    const data = await res.json();
    router.push(`/interview/${data.sessionId}`);
  }

  return (
    <main className="min-h-screen bg-parchment text-ink flex items-center justify-center px-6">
      <div className="w-full max-w-lg">
        <h1 className="font-display text-3xl mb-2">Choose your role</h1>
        <p className="text-mist mb-8">
          Questions and difficulty are tailored to whatever you pick.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          {ROLES.map((role) => (
            <button
              key={role}
              onClick={() => setSelected(role)}
              className={`text-left px-4 py-3 rounded-xl border transition ${
                selected === role
                  ? "border-ember bg-ember/10"
                  : "border-ink/10 hover:border-ink/30"
              }`}
            >
              {role}
            </button>
          ))}
          <button
            onClick={() => setSelected("custom")}
            className={`text-left px-4 py-3 rounded-xl border transition col-span-2 ${
              selected === "custom"
                ? "border-ember bg-ember/10"
                : "border-ink/10 hover:border-ink/30"
            }`}
          >
            Other role…
          </button>
        </div>

        {selected === "custom" && (
          <input
            autoFocus
            placeholder="e.g. DevOps Engineer"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            className="w-full border border-ink/20 rounded-lg px-4 py-2.5 mb-4 outline-none focus:border-ember"
          />
        )}

        {error && <p className="text-rust text-sm mb-4">{error}</p>}

        <button
          onClick={handleStart}
          disabled={!selected || (selected === "custom" && !custom.trim()) || loading}
          className="w-full bg-ember text-ink rounded-full py-3 font-medium hover:brightness-110 transition disabled:opacity-40"
        >
          {loading ? "Preparing your interview…" : "Start interview"}
        </button>
      </div>
    </main>
  );
}
