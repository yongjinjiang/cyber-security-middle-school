import { useState } from "react";
import { execute } from "../engine/commandExecutor";
import type { UserProfile } from "../profile/profile";
import { newSession, promptFor } from "./useAcademy";

// Separate from Academy progress: experimenting cannot award XP or finish a
// mission. Functional updates also keep rapid commands on the newest shell.
export function useSandbox(profile: UserProfile) {
  const [session, setSession] = useState(() => newSession(profile));
  const [generation, setGeneration] = useState(0);
  const run = (line: string, record = true) => setSession(before => {
    const result = execute(before.shell, line, profile);
    return { ...before, shell: result.shell,
      lines: result.clear ? [] : [...before.lines, {
        prompt: promptFor(before.shell, profile), input: line, output: result.output, ok: result.ok,
      }].slice(-100),
      history: record ? [...before.history, line].slice(-100) : before.history,
    };
  });
  const reset = () => {
    setSession(newSession(profile));
    setGeneration(n => n + 1);
  };
  return { session, generation, run, reset };
}
