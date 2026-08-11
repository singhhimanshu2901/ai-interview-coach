# AI Interview Coach — MVP

An AI-powered mock interview platform. This MVP implements the **core interview loop**
end-to-end; everything else in the original spec is scoped as a clear next phase below.

## What's built

- **Auth** — signup/login with hashed passwords (NextAuth credentials provider)
- **Job role selection** — 6 preset roles + custom role input
- **Adaptive AI interview** — Claude generates questions one at a time, asks natural
  follow-ups, and raises/lowers difficulty (1–5) based on running performance
- **Voice or text answers** — browser Speech-to-Text (English + Hindi toggle) via the
  Web Speech API, no server-side transcription needed for MVP
- **Full-rubric evaluation** — every answer scored on correctness, grammar, confidence,
  fluency, technical depth, and communication, with written feedback
- **Final report** — overall score, strengths, weaknesses, improvements, and a
  personalized learning roadmap, synthesized from the full transcript
- **Interview history** — dashboard listing past sessions with scores

## Setup

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL, NEXTAUTH_SECRET, ANTHROPIC_API_KEY
npx prisma migrate dev --name init
npm run dev
```

Open http://localhost:3000. Get an Anthropic API key at https://console.anthropic.com.
Generate `NEXTAUTH_SECRET` with `openssl rand -base64 32`.

## Architecture

```
src/
  app/
    page.tsx                     landing page
    (auth)/login, signup         auth pages
    dashboard/                   interview history
    interview/setup/             job role selection
    interview/[sessionId]/       live interview loop
    interview/[sessionId]/report/  final report
    api/auth/...                 signup + NextAuth
    api/interview/start          creates session + first question
    api/interview/current        fetches active question (page reloads)
    api/interview/answer         evaluates answer, adapts difficulty, gets next question
    api/interview/report         synthesizes final report (cached after first call)
  lib/
    claude.ts                    all Claude prompts: question gen, evaluation, report
    auth.ts                      NextAuth config
    prisma.ts                    DB client singleton
prisma/schema.prisma             User, InterviewSession, InterviewTurn, InterviewReport, Resume
```

Difficulty adaptation and question history are passed to Claude on every turn, so the
interviewer has full conversational context — this is what makes follow-ups feel natural
instead of scripted.

## Roadmap — features from the full spec not yet built

These were scoped out of the MVP to ship the core loop first. Suggested build order:

1. **Resume upload + ATS scoring** (`Resume` model already exists in the schema)
   - Add `/api/resume/upload` — accept PDF/DOCX, extract text with `pdf-parse` /
     `mammoth` (already in package.json)
   - Prompt Claude to extract skills, compare against the target job role's expected
     skill set, and return an ATS-style score + missing skills
   - Surface this on the setup page so the interview can reference the candidate's
     actual resume ("I see you used Kafka — tell me about...")

2. **Coding round**
   - Add a `questionType: "coding"` flow in the interview page: render a code editor
     (Monaco or CodeMirror) instead of the textarea
   - Backend: run submitted code against sample test cases in a sandboxed environment
     (e.g. Judge0 API, or a containerized runner — do **not** eval() user code directly)
   - Store results on `InterviewTurn` the same way text answers are scored

3. **Admin dashboard**
   - New `role` field on `User` (admin/candidate)
   - `/admin` route: aggregate queries over `InterviewSession`/`InterviewReport` for
     usage stats, average scores by role, completion rates
   - Guard with a middleware check on `session.user.role`

4. **Speech quality signals beyond text**
   - Current confidence/fluency scoring is inferred from transcribed text only
   - For real prosody-based signals (pace, pauses, filler-word rate), capture the
     audio blob client-side and run it through a speech analysis service before
     transcribing

5. **Production hardening**
   - Switch `datasource provider` in `prisma/schema.prisma` from `sqlite` to
     `postgresql` and point `DATABASE_URL` at a managed Postgres instance
   - Rate-limit `/api/interview/*` routes (Claude calls are the main cost driver)
   - Add streaming responses for question generation so the UI doesn't feel like
     it's stalling on each turn
