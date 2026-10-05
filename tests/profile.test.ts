import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  firstName,
  learnerHome,
  normalizeUsername,
} from "../src/profile/profile";
import { selectLearner, currentLearner } from "../src/profile/learnerStore";
import { learnerStateKey, writeDevice } from "../src/profile/deviceStorage";
import { createShell } from "../src/engine/filesystem";
import { execute, complete } from "../src/engine/commandExecutor";
import {
  advance,
  freshState,
  loadAcademy,
  promptFor,
} from "../src/hooks/useAcademy";
import { createLessons } from "../src/data/lessons";
import { createMissions } from "../src/data/missions";

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
});

describe("profile normalization and isolation", () => {
  it.each([
    [" Sonya ", "sonya"],
    ["Emma", "emma"],
    ["Sonya1", "sonya1"],
    ["Mary Jane", "maryjane"],
    ["O’Neil", "oneil"],
    ["Émma", "emma"],
    ["../../A!lex$", "alex"],
    ["李", "student"],
  ])("normalizes %s safely", (input, expected) =>
    expect(normalizeUsername(input)).toBe(expected),
  );
  it("trims names, rejects blanks and limits collected input", () => {
    expect(firstName("  Emma  ")).toBe("Emma");
    expect(firstName(" Sonya1 ")).toBe("Sonya1");
    expect(firstName("123")).toBe("123");
    expect(() => firstName("  ")).toThrow();
    expect(() => firstName("a".repeat(33))).toThrow();
    expect(() => firstName("<script>")).toThrow();
  });
  it("keeps different normalized-name collisions and Unicode fallback names separate", () => {
    expect(selectLearner("Emma").profile.username).toBe("emma");
    expect(selectLearner("Émma").profile.username).toBe("emma2");
    expect(selectLearner(" EMMA ").profile.username).toBe("emma");
    expect(selectLearner("李").profile.username).toBe("student");
    expect(selectLearner("王").profile.username).toBe("student2");
  });
  it("restores a profile and its own state without mixing learners", () => {
    const emma = selectLearner("Emma").profile;
    let state = advance(freshState(emma), "pwd", emma).state;
    state = advance(state, "touch keepsake.txt", emma).state;
    writeDevice(
      learnerStateKey(emma.username),
      JSON.stringify({ profile: emma, state }),
    );
    const alex = selectLearner("Alex").profile;
    expect(loadAcademy(alex).sessions.clue.step).toBe(0);
    expect(
      loadAcademy(alex).sessions.clue.shell.fs["/home/emma"],
    ).toBeUndefined();
    expect(selectLearner("Emma").profile).toEqual(emma);
    expect(loadAcademy(emma)).toEqual(state);
    expect(currentLearner()).toEqual(emma);
  });
  it("refuses a save whose owner does not match its namespace", () => {
    const emma = selectLearner("Emma").profile,
      alex = selectLearner("Alex").profile;
    writeDevice(
      learnerStateKey(emma.username),
      JSON.stringify({
        profile: alex,
        state: advance(freshState(alex), "pwd", alex).state,
      }),
    );
    expect(loadAcademy(emma).sessions.clue.step).toBe(0);
    expect(loadAcademy(emma).sessions.clue.shell.cwd).toBe("/home/emma");
  });
});

describe.each([
  { displayName: "Emma", username: "emma" },
  { displayName: "Alex", username: "alex" },
  { displayName: "李", username: "student" },
])("dynamic world for $displayName", (profile) => {
  it("uses the same home and username for prompt, paths, owners, tilde, and completion", () => {
    const shell = createShell(profile),
      home = learnerHome(profile);
    expect(promptFor(shell, profile)).toBe(`${profile.username}@cyberlab:~$`);
    expect(execute(shell, "pwd", profile).output).toBe(home);
    expect(execute(shell, "whoami", profile).output).toBe(profile.username);
    expect(execute(shell, "ls -l", profile).output).toContain(profile.username);
    expect(
      execute(execute(shell, "cd /", profile).shell, "cd ~", profile).shell.cwd,
    ).toBe(home);
    expect(complete(shell, "cat ~/no", profile)).toEqual(["cat ~/notes/"]);
    expect(
      execute(shell, "cat /cyberlab/public/welcome.txt", profile).output,
    ).toContain(profile.displayName);
  });
  it("builds matching mission targets and lesson examples", () => {
    expect(createLessons(profile)[0].examples[0]).toContain(
      learnerHome(profile),
    );
    expect(createLessons(profile)[2].quiz.prompt).toContain(
      learnerHome(profile),
    );
    const mission = createMissions(profile)[1];
    const shell = createShell(profile);
    const result = execute(
      shell,
      `mkdir ${learnerHome(profile)}/missions/evidence`,
      profile,
    );
    expect(mission.steps[0].check(shell, result)).toBe(true);
    expect(mission.steps[0].objective).toContain(learnerHome(profile));
  });
});

it("preserves legacy work under its original learner, never a new student", () => {
  const legacy = { displayName: "Sonya", username: "sonya" };
  const old = advance(freshState(legacy), "pwd", legacy).state;
  localStorage.setItem("cyber-academy-v1", JSON.stringify(old));
  const emma = selectLearner("Emma").profile;
  expect(loadAcademy(emma).sessions.clue.step).toBe(0);
  const migrated = selectLearner("Sonya").profile;
  expect(loadAcademy(migrated)).toEqual(old);
  expect(localStorage.getItem("cyber-academy-v1")).not.toBeNull();
  const reset = freshState(migrated);
  writeDevice(
    learnerStateKey(migrated.username),
    JSON.stringify({ profile: migrated, state: reset }),
  );
  selectLearner("Alex");
  selectLearner("Sonya");
  expect(loadAcademy(migrated).sessions.clue.step).toBe(0);
});
describe("saves from older versions", () => {
  it("adds the missing final newline to files in an old save", () => {
    const sam = selectLearner("Sam").profile;
    const state = freshState(sam);
    const fs = state.sessions.clue.shell.fs;
    // Old saves stored text files without a final newline.
    fs["/home/sam/notes/commands.txt"] = { type: "file", content: "a\nb" };
    fs["/home/sam/empty.txt"] = { type: "file", content: "" };
    writeDevice(
      learnerStateKey(sam.username),
      JSON.stringify({ profile: sam, state }),
    );
    const loaded = loadAcademy(sam).sessions.clue.shell.fs;
    expect(loaded["/home/sam/notes/commands.txt"]).toEqual({
      type: "file",
      content: "a\nb\n",
    });
    expect(loaded["/home/sam/empty.txt"]).toEqual({
      type: "file",
      content: "",
    });
  });
});

it("migrates remote and local text once while preserving progress and existing blank lines", () => {
  const profile = selectLearner("MigrationCheck").profile;
  const state = advance(freshState(profile), "pwd", profile).state;
  state.mastered = ["pwd"];
  state.reflected = ["cd"];
  state.lesson = 2;
  const session = state.sessions.clue;
  session.shell.fs["/tmp/old.txt"] = { type: "file", content: "old" };
  session.shell.fs["/tmp/blank.txt"] = { type: "file", content: "\n\n" };
  session.shell.remoteFs["/home/analyst/status.txt"] = {
    type: "file",
    content: "healthy",
  };
  const save = (value: typeof state) =>
    writeDevice(
      learnerStateKey(profile.username),
      JSON.stringify({ profile, state: value }),
    );
  save(state);
  const migrated = loadAcademy(profile);
  const expected = structuredClone(state);
  expected.sessions.clue.shell.fs["/tmp/old.txt"] = {
    type: "file",
    content: "old\n",
  };
  expected.sessions.clue.shell.remoteFs["/home/analyst/status.txt"] = {
    type: "file",
    content: "healthy\n",
  };
  expect(migrated).toEqual(expected);
  save(migrated);
  expect(loadAcademy(profile)).toEqual(migrated);
  const appended = execute(
    migrated.sessions.clue.shell,
    "echo next >> /tmp/old.txt",
    profile,
  );
  expect(appended.ok).toBe(true);
  expect(appended.shell.fs["/tmp/old.txt"]).toEqual({
    type: "file",
    content: "old\nnext\n",
  });
});
