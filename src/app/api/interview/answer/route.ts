import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateAnswer, generateNextQuestion } from "@/lib/claude";

const MAX_QUESTIONS = 8; // MVP fixed length; make configurable per role later

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId, turnId, answerText } = await req.json();
  if (!sessionId || !turnId || typeof answerText !== "string") {
    return NextResponse.json(
      { error: "sessionId, turnId, and answerText are required" },
      { status: 400 }
    );
  }

  const userId = (session.user as any).id as string;

  const interview = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
    include: { turns: true }
  });
  if (!interview || interview.userId !== userId) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const turn = interview.turns.find((t) => t.id === turnId);
  if (!turn) {
    return NextResponse.json({ error: "Turn not found" }, { status: 404 });
  }

  // Evaluate the submitted answer
  const evaluation = await evaluateAnswer({
    jobRole: interview.jobRole,
    questionText: turn.questionText,
    answerText
  });

  await prisma.interviewTurn.update({
    where: { id: turn.id },
    data: {
      answerText,
      answeredAt: new Date(),
      correctnessScore: evaluation.correctnessScore,
      grammarScore: evaluation.grammarScore,
      confidenceScore: evaluation.confidenceScore,
      fluencyScore: evaluation.fluencyScore,
      technicalDepthScore: evaluation.technicalDepthScore,
      communicationScore: evaluation.communicationScore,
      feedback: evaluation.feedback
    }
  });

  // Adapt difficulty: nudge up on strong answers, down on weak ones
  const avgScore =
    (evaluation.correctnessScore + evaluation.technicalDepthScore + evaluation.communicationScore) / 3;
  let nextDifficulty = interview.difficulty;
  if (avgScore >= 75) nextDifficulty = Math.min(5, interview.difficulty + 1);
  else if (avgScore <= 40) nextDifficulty = Math.max(1, interview.difficulty - 1);

  const answeredCount = interview.turns.filter((t) => t.answerText).length + 1;

  if (answeredCount >= MAX_QUESTIONS) {
    await prisma.interviewSession.update({
      where: { id: interview.id },
      data: { status: "COMPLETED", completedAt: new Date(), difficulty: nextDifficulty }
    });
    return NextResponse.json({ done: true, sessionId: interview.id });
  }

  // Build history for context and generate next question
  const allTurns = await prisma.interviewTurn.findMany({
    where: { sessionId: interview.id },
    orderBy: { createdAt: "asc" }
  });

  const history = allTurns.map((t) => ({
    question: t.questionText,
    answer: t.answerText,
    scores: {
      correctness: t.correctnessScore,
      technicalDepth: t.technicalDepthScore,
      communication: t.communicationScore
    }
  }));

  const next = await generateNextQuestion({
    jobRole: interview.jobRole,
    currentDifficulty: nextDifficulty,
    history
  });

  const nextTurn = await prisma.interviewTurn.create({
    data: {
      sessionId: interview.id,
      questionText: next.questionText,
      questionType: next.questionType
    }
  });

  await prisma.interviewSession.update({
    where: { id: interview.id },
    data: { difficulty: nextDifficulty, currentQIndex: { increment: 1 } }
  });

  return NextResponse.json({
    done: false,
    evaluation,
    turn: { id: nextTurn.id, questionText: nextTurn.questionText, questionType: nextTurn.questionType }
  });
}
