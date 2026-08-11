"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface Report {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  learningRoadmap: string[];
}

export default function ReportPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/interview/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: params.sessionId })
    })
      .then((r) => r.json())
      .then((data) => {
        setReport(data);
        setLoading(false);
      });
  }, [params.sessionId]);

  if (loading) {
    return (
      <main className="min-h-screen bg-ink text-parchment flex items-center justify-center">
        <p className="font-mono text-mist">Synthesizing your report…</p>
      </main>
    );
  }

  if (!report) {
    return (
      <main className="min-h-screen bg-ink text-parchment flex items-center justify-center">
        <p className="text-rust">Couldn't load this report.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-parchment text-ink px-6 py-12">
      <div className="max-w-2xl mx-auto">
        <div className="bg-ink text-parchment rounded-2xl p-8 mb-8 text-center">
          <p className="text-mist text-sm uppercase tracking-wide mb-2">Overall score</p>
          <p className="font-display text-6xl text-ember">{report.overallScore}</p>
          <p className="text-mist text-sm">out of 100</p>
        </div>

        <Section title="Strengths" items={report.strengths} accent="text-signal" />
        <Section title="Weaknesses" items={report.weaknesses} accent="text-rust" />
        <Section title="Suggested improvements" items={report.improvements} accent="text-ember" />

        <div className="mb-8">
          <h2 className="font-display text-xl mb-3">Learning roadmap</h2>
          <ol className="space-y-2">
            {report.learningRoadmap.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-mist">{String(i + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <button
          onClick={() => router.push("/interview/setup")}
          className="w-full bg-ember text-ink rounded-full py-3 font-medium hover:brightness-110 transition"
        >
          Practice again
        </button>
      </div>
    </main>
  );
}

function Section({ title, items, accent }: { title: string; items: string[]; accent: string }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-xl mb-3">{title}</h2>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className={accent}>•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
