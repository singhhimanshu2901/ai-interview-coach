import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateNextQuestion } from "@/lib/claude";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { jobRole } = await req.json();
  if (!jobRole || typeof jobRole !== "string") {
    return NextResponse.json({ error: "jobRole is required" }, { status: 400 });
  }

  const userId = (session.user as any).id as string;

  const interview = await prisma.interviewSession.create({
    data: { userId, jobRole, difficulty: 2 }
  });

  const first = await generateNextQuestion({
    jobRole,
    currentDifficulty: 2,
    history: []
  });

  const turn = await prisma.interviewTurn.create({
    data: {
      sessionId: interview.id,
      questionText: first.questionText,
      questionType: first.questionType
    }
  });

  return NextResponse.json({
    sessionId: interview.id,
    turn: { id: turn.id, questionText: turn.questionText, questionType: turn.questionType }
  });
}
