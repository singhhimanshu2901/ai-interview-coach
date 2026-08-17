import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeResume } from "@/lib/claude";

export const runtime = "nodejs";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx === -1 ? "" : fileName.slice(idx).toLowerCase();
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  const targetRole = formData.get("targetRole");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file is required" }, { status: 400 });
  }
  if (!targetRole || typeof targetRole !== "string") {
    return NextResponse.json({ error: "targetRole is required" }, { status: 400 });
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      { error: "File is too large. Maximum size is 5MB." },
      { status: 400 }
    );
  }

  const ext = getExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return NextResponse.json(
      { error: "Unsupported file type. Only .pdf and .docx are allowed." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let rawText: string;
  try {
    if (ext === ".pdf") {
      const pdfParse = (await import("pdf-parse/lib/pdf-parse.js")).default;
      const parsed = await pdfParse(buffer);
      rawText = parsed.text ?? "";
    } else {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      rawText = result.value ?? "";
    }
  } catch (err) {
    console.error("Failed to extract resume text:", err);
    return NextResponse.json(
      { error: "Could not read this file. It may be corrupt." },
      { status: 400 }
    );
  }

  rawText = rawText.replace(/\s+/g, " ").trim();

  if (rawText.length < 50) {
    return NextResponse.json(
      {
        error:
          "Very little text could be extracted from this file. The PDF may be scanned or image-based."
      },
      { status: 400 }
    );
  }

  const userId = (session.user as any).id as string;
  const analysis = await analyzeResume({ resumeText: rawText, targetRole });

  const resume = await prisma.resume.create({
    data: {
      userId,
      fileName: file.name,
      rawText,
      atsScore: analysis.atsScore,
      extractedSkills: JSON.stringify(analysis.extractedSkills),
      missingSkills: JSON.stringify(analysis.missingSkills)
    }
  });

  return NextResponse.json({
    id: resume.id,
    atsScore: analysis.atsScore,
    extractedSkills: analysis.extractedSkills,
    missingSkills: analysis.missingSkills,
    summary: analysis.summary,
    suggestions: analysis.suggestions
  });
}