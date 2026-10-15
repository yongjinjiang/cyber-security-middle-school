import { describe, expect, it } from "vitest";
import { commands } from "../src/data/commands";
import { createFinalTest, FINAL_TEST_BANK, FINAL_TEST_DURATION } from "../src/data/finalTest";
import { finishFinalTest, formatTestTime, freshFinalTest, parseFinalTest, restoreFinalTest, testDeadline, testRemaining, updateFinalTest } from "../src/data/finalTestState";
import { createShell, type ShellState } from "../src/engine/filesystem";
import { execute } from "../src/engine/commandExecutor";

const profile = { displayName: "Emma", username: "emma" };
const questions = createFinalTest(profile);
const start = 10_000;
const idle = () => freshFinalTest(questions, "idle-id");
const running = () => updateFinalTest(idle(), { type: "start", attemptId: "attempt-1" }, questions, start);

describe("final test paper", () => {
  it("covers every supported command with unique questions and balanced answer positions", () => {
    expect(questions).toHaveLength(20);
    expect(new Set(questions.map(q => q.id)).size).toBe(20);
    expect(new Set(questions.flatMap(q => q.commands))).toEqual(new Set(commands.map(c => c[0])));
    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.answer]).toBeTruthy();
      for (const text of [q.prompt, ...q.options, q.why]) expect((text.match(/`/g) ?? []).length % 2).toBe(0);
    }
    expect([0, 1, 2, 3].map(i => questions.filter(q => q.answer === i).length)).toEqual([5, 5, 5, 5]);
    const other = createFinalTest({ displayName: "Lee", username: "lee" });
    expect(other.map(q => q.id)).toEqual(questions.map(q => q.id));
    expect(other.find(q => q.id === "parent")!.options[3]).toBe("`/home/lee`");
  });

  // Execute the scenarios described by the paper against the actual teaching
  // shell, rather than assuming real Linux behavior matches this simulator.
  const scenarios: Record<string, string[]> = {
    location: ["pwd"], hidden: ["ls -a /cyberlab/vault"], details: ["ls -l ."],
    parent: ["cd notes", "cd .."], home: ["cd /cyberlab", "cd ~"],
    directory: ['mkdir "school notes"'], touch: ["echo hello > note.txt", "touch note.txt"],
    read: ["cat /cyberlab/public/welcome.txt"], echo: ["echo hello"],
    replace: ["echo first > note.txt", "echo second > note.txt"],
    append: ["echo first > note.txt", "echo second >> note.txt"],
    copy: ["echo evidence > report.txt", "cp report.txt backup.txt"],
    move: ["echo evidence > old.txt", "mv old.txt new.txt"],
    remove: ["touch draft.txt", "rm draft.txt"], identity: ["whoami"],
    ping: ["ping server.cyberlab.local"], ssh: ["ssh analyst@server.cyberlab.local"],
    exit: ["cd notes", "ssh analyst@server.cyberlab.local", "exit"],
    clear: ["touch keep.txt", "clear"], help: ["help"],
  };
  it.each(questions.map(q => [q.id, q.answer] as const))("verifies the %s question in the engine", (id) => {
    let shell: ShellState = createShell(profile);
    const results = scenarios[id].map(line => {
      const result = execute(shell, line, profile);
      expect(result.ok, line).toBe(true);
      shell = result.shell;
      return result;
    });
    const last = results.at(-1)!;
    const file = (name: string) => shell.fs[`/home/emma/${name}`];
    switch (id) {
      case "location": expect(last.output).toBe("/home/emma"); break;
      case "hidden": expect(last.output).toContain(".config-backup"); break;
      case "details": expect(last.output).toContain("drwxr-xr-x  emma  notes/"); break;
      case "parent": case "home": expect(shell.cwd).toBe("/home/emma"); break;
      case "directory": expect(file("school notes")).toEqual({ type: "directory" }); expect(shell.cwd).toBe("/home/emma"); break;
      case "touch": expect(file("note.txt")).toEqual({ type: "file", content: "hello\n" }); break;
      case "read": expect(last.output).toContain("Welcome, Junior Analyst Emma!"); expect(last.changed).toEqual([]); break;
      case "echo": expect(last.output).toBe("hello"); expect(last.changed).toEqual([]); break;
      case "replace": expect(file("note.txt")).toEqual({ type: "file", content: "second\n" }); break;
      case "append": expect(file("note.txt")).toEqual({ type: "file", content: "first\nsecond\n" }); break;
      case "copy": expect(file("report.txt")).toEqual(file("backup.txt")); expect(file("report.txt")).toBeDefined(); break;
      case "move": expect(file("old.txt")).toBeUndefined(); expect(file("new.txt")).toEqual({ type: "file", content: "evidence\n" }); break;
      case "remove": expect(file("draft.txt")).toBeUndefined(); break;
      case "identity": expect(last.output).toBe("emma"); break;
      case "ping": expect(last.output.match(/64 bytes from/g)).toHaveLength(3); break;
      case "ssh": expect(shell.machine).toBe("server"); expect(shell.cwd).toBe("/home/analyst"); expect(shell.remoteFs).not.toHaveProperty("/home/emma"); break;
      case "exit": expect(shell.machine).toBe("cyberlab"); expect(shell.cwd).toBe("/home/emma/notes"); break;
      case "clear": expect(last.clear).toBe(true); expect(file("keep.txt")).toBeDefined(); expect(shell.cwd).toBe("/home/emma"); break;
      case "help": for (const command of commands) expect(last.output).toContain(command[1]); break;
    }
  });
});

describe("timed attempt lifecycle", () => {
  it("starts on demand, never restarts a running paper, and keeps answers while jumping", () => {
    expect(idle().startedAt).toBeNull();
    let state = running();
    expect(testDeadline(state)).toBe(start + FINAL_TEST_DURATION);
    state = updateFinalTest(state, { type: "answer", questionId: "location", choice: 0 }, questions, start + 1);
    state = updateFinalTest(state, { type: "navigate", questionId: "help" }, questions, start + 2);
    const again = updateFinalTest(state, { type: "start", attemptId: "extra" }, questions, start + 100);
    expect(again).toBe(state);
    expect(again.answers).toEqual({ location: 0 });
    expect(again.questionId).toBe("help");
    expect(again.startedAt).toBe(start);
  });
  it("scores correct, wrong and unanswered responses and freezes the result", () => {
    let state = running();
    state = updateFinalTest(state, { type: "answer", questionId: "location", choice: 0 }, questions, start + 1);
    state = updateFinalTest(state, { type: "answer", questionId: "hidden", choice: 0 }, questions, start + 1);
    state = finishFinalTest(state, questions, start + 65_000);
    expect(state.result).toEqual({ correct: 1, total: 20, usedMs: 65_000, finishedAt: start + 65_000, bankVersion: FINAL_TEST_BANK, reason: "submitted" });
    expect(updateFinalTest(state, { type: "answer", questionId: "hidden", choice: 1 }, questions, start + 70_000)).toBe(state);
    expect(finishFinalTest(state, questions, start + 100_000)).toBe(state);
    const review = updateFinalTest(state, { type: "navigate", questionId: "hidden" }, questions, start + 100_000);
    expect(review.screen).toBe("questions");
    expect(review.result).toBe(state.result);
  });
  it.each(["answer", "submit", "navigate", "check"] as const)("auto-submits before a late %s action", (type) => {
    const action = type === "answer" ? { type, questionId: "location", choice: 0 } : type === "navigate" ? { type, questionId: "help" } : { type };
    const state = updateFinalTest(running(), action, questions, start + FINAL_TEST_DURATION);
    expect(state.status).toBe("submitted");
    expect(state.result).toMatchObject({ correct: 0, usedMs: FINAL_TEST_DURATION, reason: "timeout" });
    expect(state.answers).toEqual({});
  });
  it("restores an expired attempt with time capped exactly at 30 minutes", () => {
    const restored = restoreFinalTest(JSON.parse(JSON.stringify(running())), questions, start + 4 * FINAL_TEST_DURATION, "unused");
    expect(restored.attempt.result).toMatchObject({ usedMs: FINAL_TEST_DURATION, finishedAt: start + FINAL_TEST_DURATION, reason: "timeout" });
  });
  it("clamps clock rollback and rejects invalid choices or question ids", () => {
    const state = running();
    expect(testRemaining(state, start - 99999)).toBe(FINAL_TEST_DURATION);
    expect(finishFinalTest(state, questions, start - 1).result!.usedMs).toBe(0);
    for (const choice of [-1, 4, 1.5, NaN]) expect(updateFinalTest(state, { type: "answer", questionId: "location", choice }, questions, start + 1)).toBe(state);
    expect(updateFinalTest(state, { type: "navigate", questionId: "missing" }, questions, start + 1)).toBe(state);
    expect(formatTestTime(0)).toBe("00:00");
    expect(formatTestTime(1001)).toBe("00:02");
    expect(formatTestTime(FINAL_TEST_DURATION)).toBe("30:00");
  });
});

describe("saved paper validation and versioning", () => {
  it("round trips every lifecycle state", () => {
    for (const state of [idle(), running(), finishFinalTest(running(), questions, start + 1000)])
      expect(parseFinalTest(JSON.parse(JSON.stringify(state)), questions)).toEqual(state);
  });
  it.each([
    null, [], {}, { version: 99 }, { ...running(), startedAt: "yesterday" },
    { ...running(), startedAt: Infinity }, { ...running(), answers: { location: 9 } },
    { ...running(), answers: [] }, { ...running(), questionId: "missing" },
    { ...running(), answers: { fake: 0 } }, { ...running(), screen: "summary" },
    { ...idle(), startedAt: 10 }, { ...running(), result: {} },
    { ...finishFinalTest(running(), questions, start + 1000), result: { correct: 200 } },
  ])("rejects malformed storage %#", raw => expect(parseFinalTest(raw, questions)).toBeNull());
  it("resets an incompatible unfinished paper with a notice and preserves historical scores", () => {
    const oldRunning = { ...running(), bankVersion: "old-bank" };
    const restored = restoreFinalTest(oldRunning, questions, start + 100, "replacement");
    expect(restored.attempt.status).toBe("idle");
    expect(restored.notice).toContain("updated");
    expect(restoreFinalTest({ ...idle(), bankVersion: "old-bank" }, questions, start, "replacement").notice).toBe("");
    const completed = finishFinalTest(running(), questions, start + 10_000);
    completed.bankVersion = "old-bank";
    completed.result!.bankVersion = "old-bank";
    completed.result!.total = 10;
    completed.result!.correct = 8;
    const previous = restoreFinalTest(completed, questions, start + 100_000, "unused").attempt;
    expect(previous.result).toEqual(completed.result);
    expect(updateFinalTest(previous, { type: "review" }, questions, start + 100_000)).toBe(previous);
  });
  it("rejects a changed score or impossible submitted timestamp", () => {
    const completed = finishFinalTest(running(), questions, start + 1000);
    expect(parseFinalTest({ ...completed, result: { ...completed.result, correct: 1 } }, questions)).toBeNull();
    expect(parseFinalTest({ ...completed, result: { ...completed.result, finishedAt: 1 } }, questions)).toBeNull();
  });
});
