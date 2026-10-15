import { FINAL_TEST_BANK, FINAL_TEST_DURATION, type TestQuestion } from "./finalTest";

export interface FinalTestResult {
  correct: number;
  total: number;
  usedMs: number;
  finishedAt: number;
  bankVersion: string;
  reason: "submitted" | "timeout";
}
export interface FinalTestAttempt {
  version: 1;
  bankVersion: string;
  attemptId: string;
  status: "idle" | "running" | "submitted";
  startedAt: number | null;
  answers: Record<string, number>;
  questionId: string;
  screen: "summary" | "questions";
  result: FinalTestResult | null;
}
export type TestAction =
  | { type: "start"; attemptId: string }
  | { type: "answer"; questionId: string; choice: number }
  | { type: "navigate"; questionId: string }
  | { type: "review" }
  | { type: "summary" }
  | { type: "submit" }
  | { type: "check" };

export function freshFinalTest(questions: TestQuestion[], attemptId: string): FinalTestAttempt {
  return { version: 1, bankVersion: FINAL_TEST_BANK, attemptId, status: "idle", startedAt: null,
    answers: {}, questionId: questions[0].id, screen: "summary", result: null };
}
export const testDeadline = (attempt: FinalTestAttempt) =>
  (attempt.startedAt ?? 0) + FINAL_TEST_DURATION;
export const testRemaining = (attempt: FinalTestAttempt, now: number) =>
  Math.max(0, Math.min(FINAL_TEST_DURATION, testDeadline(attempt) - now));
export function formatTestTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}
export function finishFinalTest(attempt: FinalTestAttempt, questions: TestQuestion[], now: number): FinalTestAttempt {
  if (attempt.status !== "running") return attempt;
  const usedMs = Math.max(0, Math.min(FINAL_TEST_DURATION, now - attempt.startedAt!));
  return { ...attempt, status: "submitted", screen: "summary", result: {
    correct: questions.filter(q => attempt.answers[q.id] === q.answer).length,
    total: questions.length, usedMs, finishedAt: attempt.startedAt! + usedMs,
    bankVersion: attempt.bankVersion,
    reason: now >= testDeadline(attempt) ? "timeout" : "submitted",
  } };
}
export function updateFinalTest(attempt: FinalTestAttempt, action: TestAction, questions: TestQuestion[], now: number): FinalTestAttempt {
  const checked = attempt.status === "running" && now >= testDeadline(attempt)
    ? finishFinalTest(attempt, questions, now) : attempt;
  // An action that arrives at the deadline must not modify the submitted paper.
  if (checked !== attempt) return checked;
  switch (action.type) {
    case "start": return attempt.status === "idle"
      ? { ...attempt, attemptId: action.attemptId, status: "running", startedAt: now, screen: "questions" } : attempt;
    case "answer": {
      const q = questions.find(q => q.id === action.questionId);
      return attempt.status === "running" && q && Number.isInteger(action.choice) && action.choice >= 0 && action.choice < q.options.length
        ? { ...attempt, answers: { ...attempt.answers, [q.id]: action.choice } } : attempt;
    }
    case "navigate": return attempt.status !== "idle" && attempt.bankVersion === FINAL_TEST_BANK && questions.some(q => q.id === action.questionId)
      ? { ...attempt, questionId: action.questionId, screen: "questions" } : attempt;
    case "review": return attempt.status === "submitted" && attempt.bankVersion === FINAL_TEST_BANK ? { ...attempt, screen: "questions" } : attempt;
    case "summary": return attempt.status === "submitted" ? { ...attempt, screen: "summary" } : attempt;
    case "submit": return finishFinalTest(attempt, questions, now);
    default: return attempt;
  }
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
// Validate stored data before it can affect clocks, scoring, or rendering.
export function parseFinalTest(raw: unknown, questions: TestQuestion[]): FinalTestAttempt | null {
  if (!object(raw) || raw.version !== 1 || typeof raw.bankVersion !== "string" ||
      typeof raw.attemptId !== "string" || !raw.attemptId ||
      !["idle", "running", "submitted"].includes(raw.status as string) ||
      !["summary", "questions"].includes(raw.screen as string) ||
      typeof raw.questionId !== "string" || !object(raw.answers)) return null;
  const currentBank = raw.bankVersion === FINAL_TEST_BANK;
  if (currentBank && !questions.some(q => q.id === raw.questionId)) return null;
  for (const [id, choice] of Object.entries(raw.answers)) {
    const q = questions.find(q => q.id === id);
    if (!Number.isInteger(choice) || (choice as number) < 0 || (choice as number) >= (q?.options.length ?? 4) || (currentBank && !q)) return null;
  }
  if (raw.status === "idle") {
    if (raw.startedAt !== null || raw.result !== null || raw.screen !== "summary" || Object.keys(raw.answers).length) return null;
  } else if (!finite(raw.startedAt)) return null;
  if (raw.status === "running" && (raw.result !== null || raw.screen !== "questions")) return null;
  if (raw.status === "submitted") {
    const result = raw.result;
    if (!object(result) || !Number.isInteger(result.correct) || !Number.isInteger(result.total) ||
        (result.total as number) < 1 || (result.correct as number) < 0 || (result.correct as number) > (result.total as number) ||
        !finite(result.usedMs) || result.usedMs > FINAL_TEST_DURATION || !finite(result.finishedAt) ||
        result.finishedAt !== (raw.startedAt as number) + result.usedMs || result.bankVersion !== raw.bankVersion ||
        !["submitted", "timeout"].includes(result.reason as string) ||
        (result.reason === "timeout" && result.usedMs !== FINAL_TEST_DURATION)) return null;
    if (currentBank && (result.total !== questions.length || result.correct !== questions.filter(q => raw.answers && (raw.answers as Record<string, number>)[q.id] === q.answer).length)) return null;
  } else if (raw.result !== null) return null;
  return raw as unknown as FinalTestAttempt;
}

export function restoreFinalTest(raw: unknown, questions: TestQuestion[], now: number, newId: string): { attempt: FinalTestAttempt; notice: string } {
  const parsed = parseFinalTest(raw, questions);
  if (!parsed) return { attempt: freshFinalTest(questions, newId), notice: raw === null ? "" : "The saved test could not be read. You can start a fresh test." };
  if (parsed.bankVersion !== FINAL_TEST_BANK && parsed.status !== "submitted")
    return { attempt: freshFinalTest(questions, newId), notice: parsed.status === "idle" ? "" : "The test questions have been updated. Your earlier unfinished test was cleared; start when you are ready." };
  return { attempt: updateFinalTest(parsed, { type: "check" }, questions, now), notice: "" };
}
