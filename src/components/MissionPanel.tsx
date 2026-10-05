import type { UserProfile } from "../profile/profile";
import {
  Check,
  ChevronDown,
  Flag,
  Lightbulb,
  RotateCcw,
  Trophy,
  ArrowRight,
} from "lucide-react";
import { type Mission } from "../data/missions";
import { Rich } from "./Rich";
export function MissionPanel({
  index,
  missions,
  profile,
  step,
  hint,
  setHint,
  success,
  offStep,
  onSelect,
  onRestart,
}: {
  index: number;
  missions: Mission[];
  profile: UserProfile;
  step: number;
  hint: number;
  setHint: (n: number) => void;
  success: string | null;
  offStep: boolean;
  onSelect: (n: number) => void;
  onRestart: () => void;
}) {
  const mission = missions[index];
  const task = mission.steps[step];
  const done = !task;
  return (
    <>
      <div className="section-kicker">
        <Flag size={16} /> YOUR MISSION{" "}
        <span>
          {String(index + 1).padStart(2, "0")} /{" "}
          {String(missions.length).padStart(2, "0")}
        </span>
      </div>
      <div className="mission-select">
        <select
          aria-label="Choose a mission"
          value={index}
          onChange={(e) => onSelect(Number(e.target.value))}
        >
          {missions.map((m, i) => (
            <option key={m.id} value={i}>
              {String(i + 1).padStart(2, "0")} — {m.title}
            </option>
          ))}
        </select>
        <ChevronDown size={17} />
      </div>
      <h2 className="mission-title">{mission.title}</h2>
      <p className="mission-description">
        <Rich text={mission.subtitle} />
      </p>
      <div className="skills">
        {mission.skills.map((s) => (
          <code key={s}>{s}</code>
        ))}
        <span>+{mission.steps.length * 20} XP</span>
      </div>
      <div className="mission-progress">
        <span>
          {done
            ? "Mission complete"
            : `Step ${step + 1} of ${mission.steps.length}`}
        </span>
        <span>{Math.round((step / mission.steps.length) * 100)}%</span>
      </div>
      <div className="progress-track">
        <div style={{ width: `${(step / mission.steps.length) * 100}%` }} />
      </div>
      <ol className="mission-steps">
        {mission.steps.map((s, i) => (
          <li
            className={i < step ? "done" : i === step ? "active" : ""}
            key={s.title}
          >
            <span className="step-number">
              {i < step ? <Check size={15} /> : i + 1}
            </span>
            <div>
              <strong>{s.title}</strong>
              {i === step && (
                <p>
                  <Rich text={s.objective} />
                </p>
              )}
            </div>
            {i < step && <span className="step-xp">✓</span>}
          </li>
        ))}
      </ol>
      {offStep && task && (
        <div className="off-step-box" role="status">
          <Lightbulb size={17} />
          <p>
            That command worked, but it isn’t what this step asks. Read the
            objective above, or ask for a nudge.
          </p>
        </div>
      )}
      {success && (
        <div className="success-box" role="status">
          <Check size={19} />
          <p>{success}</p>
        </div>
      )}
      {task ? (
        <div className="task-support">
          <button
            className="hint-button"
            onClick={() => setHint(Math.min(2, hint + 1))}
          >
            <Lightbulb size={16} />
            {hint === 0
              ? "Need a nudge?"
              : hint === 1
                ? "Show a command hint"
                : "Both hints revealed"}
          </button>
          {hint > 0 && (
            <p className="hint-text">
              <Rich text={task.hint} />
            </p>
          )}
          {hint > 1 && (
            <p className="hint-text command-hint">
              <Rich text={task.commandHint} />
            </p>
          )}
        </div>
      ) : (
        <div className="mission-complete">
          <Trophy size={32} />
          <h3>Mission accomplished, {profile.displayName}.</h3>
          <p>You explored, reasoned, and made it happen.</p>
          {index < missions.length - 1 && (
            <button
              className="primary-button"
              onClick={() => onSelect(index + 1)}
            >
              Next mission
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
      <div className="mission-bottom">
        <span>Explore freely. Mistakes are part of learning.</span>
        <button className="text-button" onClick={onRestart}>
          <RotateCcw size={14} /> Restart mission
        </button>
      </div>
    </>
  );
}
