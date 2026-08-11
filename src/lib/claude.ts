// NOTE: file is still named claude.ts to avoid touching every import across
// the app, but this now calls Google's Gemini API (free tier) instead of
// Anthropic. Rename later if you want; functionality is what matters.

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.6-flash"; // fast + free-tier friendly

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${GEMINI_API_KEY}`;

/**
 * Extracts the first valid JSON object from a model response,
 * stripping any markdown code fences or preamble text.
 */
function extractJson<T>(text: string): T {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("No JSON object found in model response");
  }
  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}

/**
 * Low-level call to Gemini's generateContent endpoint. Combines a system
 * instruction and a user message into the single-turn format Gemini expects,
 * and returns the raw text of the response.
 */
async function callGemini(system: string, userMsg: string, maxTokens: number): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in .env");
  }

  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: userMsg }] }],
      generationConfig: {
        maxOutputTokens: maxTokens,
      }
    })
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  if (!text) {
    throw new Error("Gemini returned an empty response: " + JSON.stringify(data));
  }
  return text;
}

export interface NextQuestion {
  questionText: string;
  questionType: "technical" | "behavioral" | "followup" | "coding";
  difficulty: number; // 1-5
}

/**
 * Generates the next interview question, adapting difficulty and topic
 * based on the candidate's performance so far.
 */
export async function generateNextQuestion(params: {
  jobRole: string;
  currentDifficulty: number;
  history: { question: string; answer: string | null; scores?: Record<string, number | null> }[];
}): Promise<NextQuestion> {
  const { jobRole, currentDifficulty, history } = params;

  const historyText = history
    .map(
      (h, i) =>
        `Q${i + 1}: ${h.question}\nA${i + 1}: ${h.answer ?? "(no answer yet)"}\n` +
        (h.scores ? `Scores: ${JSON.stringify(h.scores)}` : "")
    )
    .join("\n\n");

  const system = `You are an expert technical interviewer conducting a mock interview for the role of "${jobRole}".
Your job is to ask ONE question at a time. Adapt difficulty based on how well the candidate has been doing:
- If recent answers scored high (correctness/technical depth), increase difficulty or go deeper.
- If recent answers scored low, either ask a clarifying follow-up or ease difficulty slightly.
- Mix technical, behavioral, and role-specific questions. Ask a natural follow-up when an answer is vague or incomplete.
Respond ONLY with a JSON object, no preamble, no markdown fences:
{
  "questionText": "string",
  "questionType": "technical" | "behavioral" | "followup" | "coding",
  "difficulty": number (1-5)
}`;

  const userMsg =
    history.length === 0
      ? `This is the first question of the interview. Current target difficulty: ${currentDifficulty}. Ask an opening question appropriate for a ${jobRole} interview.`
      : `Interview so far:\n\n${historyText}\n\nCurrent target difficulty: ${currentDifficulty}. Generate the next question.`;

  const text = await callGemini(system, userMsg, 500);
  return extractJson<NextQuestion>(text);
}

export interface AnswerEvaluation {
  correctnessScore: number;
  grammarScore: number;
  confidenceScore: number;
  fluencyScore: number;
  technicalDepthScore: number;
  communicationScore: number;
  feedback: string;
}

/**
 * Evaluates a single answer across all rubric dimensions.
 * Confidence/fluency are inferred from text patterns (filler words, hedging,
 * sentence structure) since this MVP evaluates transcribed text; a production
 * version should also feed prosody/pace signals from the audio if available.
 */
export async function evaluateAnswer(params: {
  jobRole: string;
  questionText: string;
  answerText: string;
}): Promise<AnswerEvaluation> {
  const { jobRole, questionText, answerText } = params;

  const system = `You are an expert interview evaluator for a "${jobRole}" candidate.
Score the candidate's answer on these dimensions, each 0-100:
- correctnessScore: factual/technical accuracy
- grammarScore: grammatical correctness of the response
- confidenceScore: inferred from hedging language, filler words, assertiveness
- fluencyScore: coherence and flow of the answer
- technicalDepthScore: depth of technical reasoning (use 50 as neutral for behavioral questions)
- communicationScore: clarity and structure of the explanation
Also give 2-3 sentences of specific, constructive feedback.
Respond ONLY with a JSON object, no preamble, no markdown fences:
{
  "correctnessScore": number,
  "grammarScore": number,
  "confidenceScore": number,
  "fluencyScore": number,
  "technicalDepthScore": number,
  "communicationScore": number,
  "feedback": "string"
}`;

  const userMsg = `Question: ${questionText}\n\nCandidate's answer: ${answerText}`;

  const text = await callGemini(system, userMsg, 600);
  return extractJson<AnswerEvaluation>(text);
}

export interface FinalReport {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  learningRoadmap: string[];
}

/**
 * Synthesizes the full interview transcript + per-turn scores into a
 * final report with an overall score and a personalized learning roadmap.
 */
export async function generateFinalReport(params: {
  jobRole: string;
  turns: {
    question: string;
    answer: string | null;
    scores: Record<string, number | null>;
  }[];
}): Promise<FinalReport> {
  const { jobRole, turns } = params;

  const transcript = turns
    .map(
      (t, i) =>
        `Q${i + 1}: ${t.question}\nA${i + 1}: ${t.answer ?? "(skipped)"}\nScores: ${JSON.stringify(
          t.scores
        )}`
    )
    .join("\n\n");

  const system = `You are an expert career coach producing a final mock-interview report for a "${jobRole}" candidate.
Base your assessment on the full transcript and per-question scores provided.
Respond ONLY with a JSON object, no preamble, no markdown fences:
{
  "overallScore": number (0-100),
  "strengths": string[] (3-5 items),
  "weaknesses": string[] (3-5 items),
  "improvements": string[] (3-5 specific, actionable items),
  "learningRoadmap": string[] (4-6 ordered steps/resources to close the gaps found)
}`;

  const text = await callGemini(system, `Full transcript:\n\n${transcript}`, 1200);
  return extractJson<FinalReport>(text);
}
