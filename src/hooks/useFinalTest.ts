import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFinalTest } from "../data/finalTest";
import {
  freshFinalTest, parseFinalTest, restoreFinalTest, testDeadline, updateFinalTest,
  type FinalTestAttempt, type TestAction,
} from "../data/finalTestState";
import { learnerFinalTestKey, readJSON, writeDevice } from "../profile/deviceStorage";
import type { UserProfile } from "../profile/profile";

const newId = () => crypto.randomUUID();

export function useFinalTest(profile: UserProfile) {
  const questions = useMemo(() => createFinalTest(profile), [profile]);
  const key = learnerFinalTestKey(profile.username);
  const [initial] = useState(() => {
    const raw = readJSON(key);
    const restored = restoreFinalTest(raw, questions, Date.now(), newId());
    return { ...restored, timedOutOnLoad: parseFinalTest(raw, questions)?.status === "running" && restored.attempt.result?.reason === "timeout" };
  });
  const [attempt, setAttempt] = useState(initial.attempt);
  const [notice, setNotice] = useState(initial.notice);
  const [storageError, setStorageError] = useState(false);
  const [timeoutNotice, setTimeoutNotice] = useState(initial.timedOutOnLoad);
  const current = useRef(attempt);

  const publish = useCallback((next: FinalTestAttempt, save: boolean) => {
    if (JSON.stringify(next) !== JSON.stringify(current.current)) {
      if (next.attemptId !== current.current.attemptId || next.status === "idle") setTimeoutNotice(false);
      else if (current.current.status === "running" && next.result?.reason === "timeout") setTimeoutNotice(true);
      current.current = next;
      setAttempt(next);
    }
    if (save) setStorageError(!writeDevice(key, JSON.stringify(next)));
  }, [key]);

  const dispatch = useCallback((action: TestAction) => {
    const local = current.current;
    // Read before writing: a second window may already have submitted this
    // paper. Its final snapshot must survive a stale answer or timeout here.
    const stored = parseFinalTest(readJSON(key), questions);
    const restored = stored ? restoreFinalTest(stored, questions, Date.now(), newId()) : null;
    const base = restored?.attempt ?? local;
    if (restored?.notice) setNotice(restored.notice);
    if (action.type === "start" && base.status === "idle") setNotice("");
    const stale = base.attemptId !== local.attemptId && action.type !== "start";
    const next = updateFinalTest(base, stale ? { type: "check" } : action, questions, Date.now());
    if (JSON.stringify(next) !== JSON.stringify(local) || (stored && JSON.stringify(next) !== JSON.stringify(stored))) publish(next, true);
  }, [key, questions, publish]);

  useEffect(() => {
    // Also persist expiry detected during the initial load. Do not write an
    // unstarted paper over another window's newly started/submitted attempt.
    const stored = parseFinalTest(readJSON(key), questions);
    const next = stored ? restoreFinalTest(stored, questions, Date.now(), newId()).attempt : current.current;
    publish(next, !stored || next !== stored);
    const check = () => dispatch({ type: "check" });
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key || !event.newValue) return;
      try {
        // Events can queue behind a newer write from this window. Read the
        // latest value instead of rolling state back to an old event payload.
        const parsed = parseFinalTest(readJSON(key), questions);
        if (!parsed) return;
        const restored = restoreFinalTest(parsed, questions, Date.now(), newId());
        setNotice(restored.notice);
        publish(restored.attempt, restored.attempt !== parsed);
      } catch { /* Invalid external saves never replace a valid paper. */ }
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("storage", onStorage);
    };
  }, [dispatch, key, publish, questions]);

  useEffect(() => {
    if (attempt.status !== "running") return;
    // The workspace does not re-render every second. Only countdown displays
    // tick; this single deadline timer handles submission on every view.
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        dispatch({ type: "check" });
        if (current.current.status === "running") schedule();
      }, Math.max(0, testDeadline(current.current) - Date.now()));
    };
    schedule();
    return () => clearTimeout(timer);
  }, [attempt.attemptId, attempt.status, attempt.startedAt, dispatch]);

  const reset = () => {
    // Reset progress is the explicit exception to keeping a final result.
    // A fresh id prevents another window from applying an old answer to it.
    publish(freshFinalTest(questions, newId()), true);
    setNotice("");
    setTimeoutNotice(false);
  };
  return { attempt, questions, notice, storageError, timeoutNotice,
    dismissTimeout: () => setTimeoutNotice(false), dispatch, reset,
    start: () => dispatch({ type: "start", attemptId: newId() }) };
}
export type FinalTestController = ReturnType<typeof useFinalTest>;
