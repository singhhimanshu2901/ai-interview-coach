"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);

    if (res?.ok) {
      router.push("/dashboard");
    } else {
      setError("Invalid email or password");
    }
  }

  return (
    <main className="min-h-screen bg-ink text-parchment flex items-center justify-center px-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <h1 className="font-display text-3xl mb-2">Welcome back</h1>
        <p className="text-mist mb-8 text-sm">Log in to continue your prep.</p>

        {error && (
          <p className="bg-rust/10 border border-rust/40 text-rust text-sm rounded-lg px-4 py-2 mb-4">
            {error}
          </p>
        )}

        <label className="block text-sm mb-1 text-mist">Email</label>
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-parchment text-ink rounded-lg px-4 py-2.5 mb-4 outline-none"
        />

        <label className="block text-sm mb-1 text-mist">Password</label>
        <input
          required
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-parchment text-ink rounded-lg px-4 py-2.5 mb-6 outline-none"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-ember text-ink rounded-full py-3 font-medium hover:brightness-110 transition disabled:opacity-50"
        >
          {loading ? "Logging in…" : "Log in"}
        </button>

        <p className="text-mist text-sm mt-6 text-center">
          New here?{" "}
          <Link href="/signup" className="text-ember">
            Create an account
          </Link>
        </p>
      </form>
    </main>
  );
}
