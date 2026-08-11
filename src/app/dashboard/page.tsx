import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");

  const userId = (session.user as any).id as string;

  const interviews = await prisma.interviewSession.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { report: true }
  });

  return (
    <main className="min-h-screen bg-parchment text-ink">
      <header className="border-b border-ink/10 px-8 py-6 flex justify-between items-center">
        <div>
          <p className="text-mist text-sm">Welcome back</p>
          <h1 className="font-display text-2xl">{session.user.name}</h1>
        </div>
        <Link
          href="/interview/setup"
          className="bg-ember text-ink px-5 py-2.5 rounded-full font-medium hover:brightness-110 transition"
        >
          New mock interview
        </Link>
      </header>

      <section className="max-w-4xl mx-auto px-8 py-10">
        <h2 className="font-display text-xl mb-4">Interview history</h2>

        {interviews.length === 0 ? (
          <div className="border border-dashed border-ink/20 rounded-xl p-10 text-center text-mist">
            No interviews yet. Start your first one to see it here.
          </div>
        ) : (
          <div className="space-y-3">
            {interviews.map((i) => (
              <Link
                key={i.id}
                href={
                  i.status === "COMPLETED"
                    ? `/interview/${i.id}/report`
                    : `/interview/${i.id}`
                }
                className="flex items-center justify-between border border-ink/10 rounded-xl px-5 py-4 hover:border-ember transition"
              >
                <div>
                  <p className="font-medium">{i.jobRole}</p>
                  <p className="text-mist text-sm">
                    {new Date(i.createdAt).toLocaleDateString()} · {i.status.replace("_", " ").toLowerCase()}
                  </p>
                </div>
                {i.report ? (
                  <span className="font-mono text-signal font-medium">{i.report.overallScore}/100</span>
                ) : (
                  <span className="text-mist text-sm">In progress →</span>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
