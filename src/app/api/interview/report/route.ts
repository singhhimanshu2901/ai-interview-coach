import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateFinalReport } from "@/lib/claude";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await req.json();
  const userId = (session.user as any).id as string;

  const interview = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
    include: { turns: true, report: true }
  });
  if (!interview || interview.userId !== userId) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (interview.report) {
    return NextResponse.json(formatReport(interview.report));
  }

  const turns = interview.turns
    .filter((t) => t.answerText)
    .map((t) => ({
      question: t.questionText,
      answer: t.answerText,
      scores: {
        correctness: t.correctnessScore,
        grammar: t.grammarScore,
        confidence: t.confidenceScore,
        fluency: t.fluencyScore,
        technicalDepth: t.technicalDepthScore,
        communication: t.communicationScore
      }
    }));

  const result = await generateFinalReport({ jobRole: interview.jobRole, turns });

  const saved = await prisma.interviewReport.create({
    data: {
      sessionId: interview.id,
      overallScore: result.overallScore,
      strengths: JSON.stringify(result.strengths),
      weaknesses: JSON.stringify(result.weaknesses),
      improvements: JSON.stringify(result.improvements),
      learningRoadmap: JSON.stringify(result.learningRoadmap)
    }
  });

  return NextResponse.json(formatReport(saved));
}

function formatReport(r: {
  overallScore: number;
  strengths: string;
  weaknesses: string;
  improvements: string;
  learningRoadmap: string;
}) {
  return {
    overallScore: r.overallScore,
    strengths: JSON.parse(r.strengths),
    weaknesses: JSON.parse(r.weaknesses),
    improvements: JSON.parse(r.improvements),
    learningRoadmap: JSON.parse(r.learningRoadmap)
  };
}
