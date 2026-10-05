import { useEffect, useState } from "react";
import { createShell, type ShellState } from "../engine/filesystem";
import { execute, type CommandResult } from "../engine/commandExecutor";
import { createMissions } from "../data/missions";
import { createLessons } from "../data/lessons";
import {
  learnerHome,
  nameIdentity,
  type UserProfile,
} from "../profile/profile";
import {
  learnerStateKey,
  readJSON,
  writeDevice,
} from "../profile/deviceStorage";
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
export function newSession(profile: UserProfile): Session {
  return { shell: createShell(profile), step: 0, lines: [], history: [] };
}
export function freshState(profile: UserProfile): AcademyState {
  return {
    version: 1,
    activeMission: 0,
    sessions: { clue: newSession(profile) },
    awards: [],
    mastered: [],
    reflected: [],
    lesson: 0,
  };
}
export function promptFor(shell: ShellState, profile: UserProfile): string {
  const user = shell.machine === "server" ? "analyst" : profile.username;
  const home =
    shell.machine === "server" ? "/home/analyst" : learnerHome(profile);
  const cwd =
    shell.cwd === home || shell.cwd.startsWith(home + "/")
      ? "~" + shell.cwd.slice(home.length)
      : shell.cwd;
  return `${user}@${shell.machine}:${cwd}$`;
}
export function loadAcademy(profile: UserProfile): AcademyState {
  const missions = createMissions(profile);
  try {
    const stored = readJSON(learnerStateKey(profile.username)) as {
      profile?: UserProfile;
      state?: AcademyState;
    } | null;
    if (
      !stored ||
      stored.profile?.username !== profile.username ||
      typeof stored.profile.displayName !== "string" ||
      nameIdentity(stored.profile.displayName) !==
        nameIdentity(profile.displayName)
    )
      return freshState(profile);
    const raw = stored.state;
    if (
      !raw ||
      raw.version !== 1 ||
      !Number.isInteger(raw.activeMission) ||
      !missions[raw.activeMission] ||
      !Number.isInteger(raw.lesson) ||
      raw.lesson < 0 ||
      raw.lesson >= createLessons(profile).length ||
      !["awards", "mastered", "reflected"].every(
        (k) =>
          Array.isArray(raw[k as "awards" | "mastered" | "reflected"]) &&
          raw[k as "awards" | "mastered" | "reflected"].every(
            (s: unknown) => typeof s === "string",
          ),
      )
    )
      return freshState(profile);
    if (!raw.sessions || typeof raw.sessions !== "object")
      return freshState(profile);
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
        return freshState(profile);
      if (
        !s.shell ||
        !["server", "cyberlab"].includes(s.shell.machine) ||
        typeof s.shell.cwd !== "string" ||
        typeof s.shell.localCwd !== "string"
      )
        return freshState(profile);
      for (const fs of [s.shell.fs, s.shell.remoteFs]) {
        if (!fs || fs["/"]?.type !== "directory") return freshState(profile);
        for (const [path, e] of Object.entries(fs))
          if (
            !path.startsWith("/") ||
            !e ||
            !["file", "directory"].includes(e.type) ||
            (e.type === "file" && typeof e.content !== "string")
          )
            return freshState(profile);
      }
      if (
        (s.shell.machine === "server" ? s.shell.remoteFs : s.shell.fs)[
          s.shell.cwd
        ]?.type !== "directory" ||
        s.shell.fs[s.shell.localCwd]?.type !== "directory"
      )
        return freshState(profile);
    }
    if (!raw.sessions[missions[raw.activeMission].id])
      return freshState(profile);
    // Saves from before files ended with a newline: add it, so that
    // echo >> puts new text on its own line instead of gluing it on.
    for (const s of Object.values(raw.sessions))
      for (const fs of [s.shell.fs, s.shell.remoteFs])
        for (const e of Object.values(fs))
          if (e.type === "file" && e.content && !e.content.endsWith("\n"))
            e.content += "\n";
    return raw;
  } catch {
    return freshState(profile);
  }
}
export function advance(
  state: AcademyState,
  line: string,
  profile: UserProfile,
  /** false for key shortcuts like Ctrl+L, which real shells keep out of history. */
  record = true,
): { state: AcademyState; result: CommandResult; success: string | null } {
  const mission = createMissions(profile)[state.activeMission];
  const session = state.sessions[mission.id];
  const result = execute(session.shell, line, profile);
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
            prompt: promptFor(session.shell, profile),
            input: line,
            output: result.output,
            ok: result.ok,
          },
        ].slice(-100),
    history: record ? [...session.history, line].slice(-100) : session.history,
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
export function useAcademy(profile: UserProfile) {
  const [state, setState] = useState(() => loadAcademy(profile));
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    const saved = writeDevice(
      learnerStateKey(profile.username),
      JSON.stringify({ profile, state }),
    );
    setStorageError(!saved);
  }, [state, profile]);
  return { state, setState, storageError };
}
