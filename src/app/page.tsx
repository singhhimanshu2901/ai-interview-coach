import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-ink text-parchment">
      <nav className="flex items-center justify-between px-8 py-6 max-w-6xl mx-auto">
        <span className="font-display text-xl tracking-tight">Interview Coach</span>
        <div className="flex gap-6 items-center font-body text-sm">
          <Link href="/login" className="text-mist hover:text-parchment transition-colors">
            Log in
          </Link>
          <Link
            href="/signup"
            className="bg-ember text-ink px-4 py-2 rounded-full font-medium hover:brightness-110 transition"
          >
            Start practicing
          </Link>
        </div>
      </nav>

      <section className="max-w-6xl mx-auto px-8 pt-16 pb-24 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <h1 className="font-display text-5xl md:text-6xl leading-[1.05] mb-6">
            Walk into the real interview
            <span className="text-ember"> already having done it.</span>
          </h1>
          <p className="text-mist text-lg mb-8 max-w-md">
            An AI interviewer that asks real questions, adapts to how you're doing,
            and tells you exactly what to fix — before it costs you the offer.
          </p>
          <div className="flex gap-4">
            <Link
              href="/signup"
              className="bg-ember text-ink px-6 py-3 rounded-full font-medium hover:brightness-110 transition"
            >
              Try a mock interview
            </Link>
            <Link
              href="/login"
              className="border border-mist/40 px-6 py-3 rounded-full font-medium hover:border-parchment transition"
            >
              I already have an account
            </Link>
          </div>
        </div>

        {/* Signature element: a live-feeling interview transcript card */}
        <div className="bg-parchment text-ink rounded-2xl p-6 shadow-2xl font-mono text-sm">
          <div className="flex gap-1.5 mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-rust" />
            <span className="w-2.5 h-2.5 rounded-full bg-ember" />
            <span className="w-2.5 h-2.5 rounded-full bg-signal" />
          </div>
          <p className="text-mist mb-1">Q4 · Backend Engineer · Difficulty 4/5</p>
          <p className="mb-4">
            "You mentioned using a queue for retries — walk me through what
            happens if the consumer crashes mid-processing."
          </p>
          <p className="text-mist mb-1">Your answer</p>
          <p className="mb-4 text-ink/70 italic">
            "We'd use... idempotent handlers and, uh, at-least-once delivery so—"
          </p>
          <div className="border-t border-ink/10 pt-3 flex gap-4 text-xs">
            <span>Correctness <b className="text-signal">82</b></span>
            <span>Depth <b className="text-ember">64</b></span>
            <span>Confidence <b className="text-rust">51</b></span>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-8 pb-24 grid sm:grid-cols-3 gap-6">
        {[
          { title: "Adapts to you", body: "Questions get harder or easier in real time based on how you're answering." },
          { title: "Full-spectrum feedback", body: "Correctness, grammar, confidence, fluency, and communication — not just right or wrong." },
          { title: "A roadmap, not just a score", body: "Every report ends with specific next steps and resources to close your gaps." }
        ].map((f) => (
          <div key={f.title} className="border border-mist/20 rounded-xl p-6">
            <h3 className="font-display text-lg mb-2">{f.title}</h3>
            <p className="text-mist text-sm">{f.body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
