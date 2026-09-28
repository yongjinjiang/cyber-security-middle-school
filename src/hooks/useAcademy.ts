import { useEffect, useState } from "react";
import { createShell, type ShellState } from "../engine/filesystem";
import { execute, type CommandResult } from "../engine/commandExecutor";
import { missions } from "../data/missions";
export const STORAGE_KEY = "cyber-academy-v1";
export interface TerminalLine {
  prompt: string;
  input: string;
  output: string;
  ok: boolean;
}
export interface Session {
  shell: ShellState;
  step: number;
  lines: TerminalLine[];
  history: string[];
}
export interface AcademyState {
  version: 1;
  activeMission: number;
  sessions: Record<string, Session>;
  awards: string[];
  mastered: string[];
  reflected: string[];
  lesson: number;
}
export function newSession(): Session {
  return { shell: createShell(), step: 0, lines: [], history: [] };
}
export function freshState(): AcademyState {
  return {
    version: 1,
    activeMission: 0,
    sessions: { clue: newSession() },
    awards: [],
    mastered: [],
    reflected: [],
    lesson: 0,
  };
}
export function promptFor(shell: ShellState): string {
  const user = shell.machine === "server" ? "analyst" : "sonya";
  const home = "/home/" + user;
  const cwd =
    shell.cwd === home || shell.cwd.startsWith(home + "/")
      ? "~" + shell.cwd.slice(home.length)
      : shell.cwd;
  return `${user}@${shell.machine}:${cwd}$`;
}
function load(): AcademyState {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (
      !raw ||
      raw.version !== 1 ||
      !Number.isInteger(raw.activeMission) ||
      !missions[raw.activeMission] ||
      !Number.isInteger(raw.lesson) ||
      raw.lesson < 0 ||
      raw.lesson > 10 ||
      !["awards", "mastered", "reflected"].every(
        (k) =>
          Array.isArray(raw[k]) &&
          raw[k].every((s: unknown) => typeof s === "string"),
      )
    )
      return freshState();
    if (!raw.sessions || typeof raw.sessions !== "object") return freshState();
    for (const [id, value] of Object.entries(raw.sessions)) {
      const s = value as Session;
      const mission = missions.find((m) => m.id === id);
      if (
        !mission ||
        !s ||
        !Number.isInteger(s.step) ||
        s.step < 0 ||
        s.step > mission.steps.length ||
        !Array.isArray(s.lines) ||
        !s.lines.every(
          (l) =>
            typeof l.prompt === "string" &&
            typeof l.input === "string" &&
            typeof l.output === "string" &&
            typeof l.ok === "boolean",
        ) ||
        !Array.isArray(s.history) ||
        !s.history.every((h) => typeof h === "string")
      )
        return freshState();
      if (
        !s.shell ||
        !["server", "cyberlab"].includes(s.shell.machine) ||
        typeof s.shell.cwd !== "string" ||
        typeof s.shell.localCwd !== "string"
      )
        return freshState();
      for (const fs of [s.shell.fs, s.shell.remoteFs]) {
        if (!fs || fs["/"]?.type !== "directory") return freshState();
        for (const [path, e] of Object.entries(fs))
          if (
            !path.startsWith("/") ||
            !e ||
            !["file", "directory"].includes(e.type) ||
            (e.type === "file" && typeof e.content !== "string")
          )
            return freshState();
      }
      if (
        (s.shell.machine === "server" ? s.shell.remoteFs : s.shell.fs)[
          s.shell.cwd
        ]?.type !== "directory" ||
        s.shell.fs[s.shell.localCwd]?.type !== "directory"
      )
        return freshState();
    }
    if (!raw.sessions[missions[raw.activeMission].id]) return freshState();
    return raw;
  } catch {
    return freshState();
  }
}
export function advance(
  state: AcademyState,
  line: string,
): { state: AcademyState; result: CommandResult; success: string | null } {
  const mission = missions[state.activeMission];
  const session = state.sessions[mission.id];
  const result = execute(session.shell, line);
  const step = mission.steps[session.step];
  const passed = !!step && result.ok && step.check(session.shell, result);
  const award = `${mission.id}:${session.step}`;
  const updated: Session = {
    shell: result.shell,
    step: session.step + Number(passed),
    lines: result.clear
      ? []
      : [
          ...session.lines,
          {
            prompt: promptFor(session.shell),
            input: line,
            output: result.output,
            ok: result.ok,
          },
        ].slice(-100),
    history: [...session.history, line].slice(-100),
  };
  return {
    state: {
      ...state,
      sessions: { ...state.sessions, [mission.id]: updated },
      awards:
        passed && !state.awards.includes(award)
          ? [...state.awards, award]
          : state.awards,
    },
    result,
    success: passed ? step.why : null,
  };
}
export function useAcademy() {
  const [state, setState] = useState(load);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [state]);
  return { state, setState, storageError };
}
