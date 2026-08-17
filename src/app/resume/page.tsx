"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const ROLES = [
  "Software Engineer",
  "Data Analyst",
  "AI/ML Engineer",
  "Frontend Developer",
  "Backend Developer",
  "HR Interview"
];

interface AnalysisResult {
  id: string;
  atsScore: number;
  extractedSkills: string[];
  missingSkills: string[];
  summary: string;
  suggestions: string[];
}

function scoreColor(score: number) {
  if (score >= 75) return { stroke: "#4ADE80", text: "text-signal" }; // green
  if (score >= 50) return { stroke: "#FFB454", text: "text-ember" }; // amber
  return { stroke: "#E4572E", text: "text-rust" }; // red
}

export default function ResumePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [targetRole, setTargetRole] = useState(ROLES[0]);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please choose a resume file (.pdf or .docx).");
      return;
    }
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("targetRole", targetRole);

    try {
      const res = await fetch("/api/resume/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Upload failed. Please try again.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const colors = result ? scoreColor(result.atsScore) : null;
  const R = 54;
  const CIRC = 2 * Math.PI * R;

  return (
    <main className="min-h-screen bg-parchment text-ink">
      <header className="border-b border-ink/10 px-8 py-6 flex justify-between items-center">
        <Link href="/dashboard" className="text-mist text-sm hover:text-ink transition">
          ← Back to dashboard
        </Link>
        <h1 className="font-display text-2xl">Resume check</h1>
      </header>

      <section className="max-w-4xl mx-auto px-8 py-10">
        {!result ? (
          <form onSubmit={handleSubmit} className="max-w-xl">
            <label className="block text-sm mb-1 text-mist">Target role</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full bg-ink text-parchment rounded-lg px-4 py-2.5 mb-6 outline-none cursor-pointer"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            <label
              htmlFor="resume-file"
              onClick={(e) => {
                e.preventDefault();
                fileInputRef.current?.click();
              }}
              className="block border-2 border-dashed border-ink/30 rounded-xl p-10 text-center cursor-pointer hover:border-ember transition"
            >
              <p className="font-medium mb-1">{file ? file.name : "Drop your resume here"}</p>
              <p className="text-mist text-sm">
                {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "PDF or DOCX, up to 5MB"}
              </p>
            </label>

            {error && (
              <p className="bg-rust/10 border border-rust/40 text-rust text-sm rounded-lg px-4 py-2 mt-4">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ember text-ink rounded-full py-3 font-medium mt-6 hover:brightness-110 transition disabled:opacity-50"
            >
              {loading ? "Analyzing…" : "Analyze resume"}
            </button>
          </form>
        ) : (
          result && colors && (
            <div className="space-y-8">
              <div className="flex flex-col items-center gap-4">
                <div className="relative h-40 w-40">
                  <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r={R}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      className="text-ink/10"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={R}
                      fill="none"
                      stroke={colors.stroke}
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={CIRC}
                      strokeDashoffset={CIRC - (result.atsScore / 100) * CIRC}
                      className="transition-all duration-1000 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`font-display text-4xl font-semibold ${colors.text}`}>
                      {result.atsScore}
                    </span>
                    <span className="text-mist text-xs">/ 100</span>
                  </div>
                </div>
                <h2 className="font-display text-xl">ATS Score</h2>
              </div>

              <div className="border border-ink/10 rounded-xl px-6 py-5">
                <p className="text-mist text-sm leading-relaxed">{result.summary}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-display text-lg mb-3">Skills found</h3>
                  <div className="flex flex-wrap gap-2">
                    {result.extractedSkills.map((s) => (
                      <span
                        key={s}
                        className="bg-signal/15 text-signal border border-signal/40 rounded-full px-3 py-1 text-sm"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-lg mb-3">Missing / worth adding</h3>
                  <div className="flex flex-wrap gap-2">
                    {result.missingSkills.map((s) => (
                      <span
                        key={s}
                        className="bg-rust/10 text-rust border border-rust/40 rounded-full px-3 py-1 text-sm"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg mb-3">Suggestions</h3>
                <ol className="space-y-2 list-decimal list-inside text-ink/90">
                  {result.suggestions.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={reset}
                  className="border border-ink/20 text-ink px-5 py-2.5 rounded-full font-medium hover:border-ember transition"
                >
                  Analyze another
                </button>
                <Link
                  href="/interview/setup"
                  className="bg-ember text-ink px-5 py-2.5 rounded-full font-medium hover:brightness-110 transition"
                >
                  Start mock interview →
                </Link>
              </div>
            </div>
          )
        )}
      </section>
    </main>
  );
}