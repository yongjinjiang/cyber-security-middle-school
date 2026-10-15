import { useEffect, useState } from "react";
import { formatTestTime, testRemaining, type FinalTestAttempt } from "../data/finalTestState";

export function TestCountdown({ attempt, announce = false }: { attempt: FinalTestAttempt; announce?: boolean }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [attempt.startedAt]);
  const remaining = testRemaining(attempt, now);
  const warning = remaining <= 60_000 ? "One minute or less remains."
    : remaining <= 300_000 ? "Five minutes or less remain." : "";
  return <>
    <span role="timer" aria-label="Time remaining" aria-live="off" className={remaining <= 300_000 ? "test-clock is-low" : "test-clock"}>
      {formatTestTime(remaining)}
    </span>
    {announce && <span className="test-sr-only" role="status">{warning}</span>}
  </>;
}
