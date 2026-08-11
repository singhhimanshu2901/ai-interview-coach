import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sessionId = req.nextUrl.searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const userId = (session.user as any).id as string;

  const interview = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
    include: {
      turns: { orderBy: { createdAt: "asc" } }
    }
  });
  if (!interview || interview.userId !== userId) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  // The current turn is the most recent one that hasn't been answered yet.
  const currentTurn = [...interview.turns].reverse().find((t) => !t.answerText);

  const answeredTurns = interview.turns
    .filter((t) => t.answerText)
    .map((t) => ({ question: t.questionText, answer: t.answerText, feedback: t.feedback }));

  return NextResponse.json({
    turn: currentTurn
      ? { id: currentTurn.id, questionText: currentTurn.questionText, questionType: currentTurn.questionType }
      : null,
    status: interview.status,
    history: answeredTurns
  });
}
