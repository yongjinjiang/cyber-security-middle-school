import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Calculator,
  Check,
  ClipboardCheck,
  ChevronRight,
  CircleHelp,
  Compass,
  Flag,
  GraduationCap,
  Lightbulb,
  Keyboard,
  Presentation,
  ShieldHalf,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal as TerminalIcon,
  X,
} from "lucide-react";
import { Terminal } from "./components/Terminal";
import { FileTree } from "./components/FileTree";
import { LessonPanel } from "./components/LessonPanel";
import { MissionPanel } from "./components/MissionPanel";
import { Quiz } from "./components/Quiz";
import {
  advance,
  freshState,
  newSession,
  useAcademy,
} from "./hooks/useAcademy";
import { createMissions } from "./data/missions";
import {
  glossary,
  createLessons,
  createReflections,
  type Question,
} from "./data/lessons";
import { commands } from "./data/commands";
import type { CommandResult } from "./engine/commandExecutor";
import { Onboarding } from "./components/Onboarding";
import { SlidesView } from "./components/SlidesView";
import { FunMathView } from "./components/FunMathView";
import { HardeningView } from "./components/HardeningView";
import { ShortcutsView } from "./components/ShortcutsView";
import { Rich } from "./components/Rich";
import { recordShortcut } from "./data/shortcuts";
import { currentLearner, selectLearner } from "./profile/learnerStore";
import type { UserProfile } from "./profile/profile";
import { useFinalTest } from "./hooks/useFinalTest";
import { FinalTestHomeCard, FinalTestView } from "./components/FinalTestView";
import { TestCountdown } from "./components/TestCountdown";

export default function App() {
  const [profile, setProfile] = useState(currentLearner);
  const [switching, setSwitching] = useState(false);
  const [profileSaved, setProfileSaved] = useState(true);
  if (!profile || switching)
    return (
      <Onboarding
        onStart={(name) => {
          const next = selectLearner(name);
          setProfile(next.profile);
          setProfileSaved(next.saved);
          setSwitching(false);
        }}
        onCancel={profile ? () => setSwitching(false) : undefined}
      />
    );
  // Remount the entire learning surface on a switch: pending quizzes, terminal
  // input, feedback, and state setters must never cross learner boundaries.
  return (
    <AcademyWorkspace
      key={profile.username}
      profile={profile}
      profileSaved={profileSaved}
      onSwitch={() => setSwitching(true)}
    />
  );
}

function AcademyWorkspace({
  profile,
  profileSaved,
  onSwitch,
}: {
  profile: UserProfile;
  profileSaved: boolean;
  onSwitch: () => void;
}) {
  const { state, setState, storageError } = useAcademy(profile);
  const finalTest = useFinalTest(profile);
  const missions = useMemo(() => createMissions(profile), [profile]);
  const lessons = useMemo(() => createLessons(profile), [profile]);
  const reflections = useMemo(() => createReflections(lessons), [lessons]);
  const [tab, setTab] = useState<"missions" | "learn">("missions");
  type View =
    | "academy"
    | "slides"
    | "shortcuts"
    | "hardening"
    | "fun-math"
    | "final-test";
  const viewFromHash = (): View =>
    location.hash.startsWith("#slides")
      ? "slides"
      : location.hash === "#shortcuts"
        ? "shortcuts"
        : location.hash === "#hardening"
          ? "hardening"
          : location.hash === "#fun-math"
            ? "fun-math"
            : location.hash === "#final-test"
              ? "final-test"
              : "academy";
  const [view, setView] = useState<View>(viewFromHash);
  useEffect(() => {
    const onHash = () => setView(viewFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const showView = (next: View) => {
    if (
      next === "final-test" ||
      (view === "final-test" && finalTest.attempt.status === "submitted")
    )
      finalTest.dismissTimeout();
    if (next === view) return;
    history.pushState(
      null,
      "",
      next === "academy" ? location.pathname + location.search : `#${next}`,
    );
    setView(next);
    window.scrollTo(0, 0);
  };
  const [hint, setHint] = useState(0);
  const [success, setSuccess] = useState<string | null>(null);
  const [offStep, setOffStep] = useState(false);
  const [last, setLast] = useState<CommandResult | null>(null);
  const [why, setWhy] = useState(false);
  const [reflection, setReflection] = useState<{
    id: string;
    question: Question;
  } | null>(null);
  const [modal, setModal] = useState<"guide" | "reset" | "restart" | null>(
    null,
  );
  const mission = missions[state.activeMission];
  const session = state.sessions[mission.id];
  const xp =
    state.awards.length * 20 +
    state.mastered.length * 15 +
    state.reflected.length * 10;
  const levels = [
    "Beginner Explorer",
    "Terminal Apprentice",
    "File System Detective",
    "Cyber Analyst",
    "Command Line Hero",
  ];
  // About 1000 XP of missions, quizzes and reflections, spread over five ranks.
  const perLevel = 250;
  const top = levels.length - 1;
  const level = Math.min(top, Math.floor(xp / perLevel));
  const completed = missions.filter((m) =>
    m.steps.every((_, i) => state.awards.includes(`${m.id}:${i}`)),
  ).length;
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLDialogElement>("dialog");
    dialog?.showModal();
    return () => {
      dialog?.close();
      previous?.focus();
    };
  }, [modal]);
  const clearContext = () => {
    setHint(0);
    setSuccess(null);
    setOffStep(false);
    setLast(null);
    setWhy(false);
    setReflection(null);
  };
  const selectMission = (index: number) => {
    setState((s) => ({
      ...s,
      activeMission: index,
      sessions: {
        ...s.sessions,
        [missions[index].id]:
          s.sessions[missions[index].id] || newSession(profile),
      },
    }));
    clearContext();
  };
  const run = (line: string, record = true) => {
    const next = advance(state, line, profile, record);
    setState(next.state);
    setLast(next.result);
    setWhy(false);
    if (next.success) {
      setSuccess(next.success);
      setHint(0);
      setOffStep(false);
    } else if (
      tab === "missions" &&
      next.result.ok &&
      session.step < mission.steps.length
    ) {
      // It worked, but it isn't what this step asks; don't leave an old
      // success message on screen that makes it look as if it counted.
      setSuccess(null);
      setOffStep(true);
    } else setOffStep(false);
    const command = next.result.command;
    if (
      next.result.ok &&
      reflections[command] &&
      // Only ask about overwriting after > replaced words that were there.
      (command !== "echo" ||
        (next.result.redirect === ">" && !!next.result.oldContent)) &&
      !state.reflected.includes(command)
    ) {
      let question = reflections[command];
      if (command === "cd")
        question = {
          prompt: "You just used cd. What changed?",
          options: [
            "The files moved into another folder",
            "Your working directory changed",
            "A new folder was created",
          ],
          answer: 1,
          why: `Your location is now ${next.result.shell.cwd}. The files stayed in place.`,
        };
      if (command === "cp")
        question = {
          ...question,
          prompt: "You just copied a file. What happened?",
          options: [
            "The original was renamed",
            "A second file was created; the original stayed",
            "Your working directory changed",
          ],
        };
      if (command === "mv")
        question = {
          ...question,
          prompt: "You just used mv. What happened to the source?",
          options: [
            "It stayed at the old path too",
            "It has a new path; the old path is gone",
            "Its contents were erased",
          ],
        };
      setReflection({ id: command, question });
    }
  };
  return (
    <>
      <header className="app-header">
        <a
          href="#"
          className="brand"
          aria-label="Cyber Terminal Academy home"
          onClick={(e) => {
            e.preventDefault();
            setTab("missions");
            showView("academy");
          }}
        >
          <span className="brand-icon">
            <TerminalIcon size={25} />
          </span>
          <span>
            Cyber Terminal<span className="brand-sub">ACADEMY</span>
          </span>
        </a>
        <nav className="view-switch" aria-label="Main view">
          <button
            aria-label="Academy"
            title="Academy"
            aria-pressed={view === "academy"}
            onClick={() => showView("academy")}
          >
            <Compass size={16} />
            <span>Academy</span>
          </button>
          <button
            aria-label="Command slides"
            title="Command slides"
            aria-pressed={view === "slides"}
            onClick={() => showView("slides")}
          >
            <Presentation size={16} />
            <span>Command slides</span>
          </button>
          <button
            aria-label="Keyboard tricks"
            title="Keyboard tricks"
            aria-pressed={view === "shortcuts"}
            onClick={() => showView("shortcuts")}
          >
            <Keyboard size={16} />
            <span>Keyboard tricks</span>
          </button>
          <button
            aria-label="Hardening lab"
            title="Hardening lab"
            aria-pressed={view === "hardening"}
            onClick={() => showView("hardening")}
          >
            <ShieldHalf size={16} />
            <span>Hardening lab</span>
          </button>
          <button
            aria-label="Final test"
            title="Final test"
            aria-pressed={view === "final-test"}
            onClick={() => showView("final-test")}
          >
            <ClipboardCheck size={16} />
            <span>Final test</span>
          </button>
          <button
            aria-label="Fun math"
            title="Fun math"
            aria-pressed={view === "fun-math"}
            onClick={() => showView("fun-math")}
          >
            <Calculator size={16} />
            <span>Fun math</span>
          </button>
        </nav>
        <div className="header-right">
          <span className="safe-pill">
            <ShieldCheck size={15} /> Safe simulation
          </span>
          <button
            className="guide-button"
            aria-label="Field guide"
            onClick={() => setModal("guide")}
          >
            <BookOpen size={17} />
            <span>Field guide</span>
          </button>
          <button
            className="learner-control"
            onClick={onSwitch}
            aria-label="Switch learner"
          >
            <span className="avatar" aria-hidden="true">
              {Array.from(profile.displayName)[0].toUpperCase()}
            </span>
            <span>Switch learner</span>
          </button>
        </div>
      </header>
      {finalTest.attempt.status === "running" && (
        <div className="test-running-banner">
          <strong>Final test in progress</strong>
          <span>
            <TestCountdown attempt={finalTest.attempt} announce /> left · The
            clock keeps running on every tab
          </span>
          {view !== "final-test" && (
            <button onClick={() => showView("final-test")}>
              Return to test
            </button>
          )}
        </div>
      )}
      {finalTest.timeoutNotice && (
        <div role="status">
          {view !== "final-test" ? (
            <div className="test-finished-banner">
              <span>
                Time is up. Your final test was submitted automatically.
              </span>
              <button onClick={() => showView("final-test")}>
                View test result
              </button>
              <button
                aria-label="Dismiss test notification"
                onClick={finalTest.dismissTimeout}
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <span className="test-sr-only">
              Time is up. Your final test was submitted automatically.
            </span>
          )}
        </div>
      )}
      {view === "final-test" ? null : view === "slides" ? (
        <SlidesView profile={profile} />
      ) : view === "shortcuts" ? (
        <ShortcutsView profile={profile} />
      ) : view === "hardening" ? (
        <HardeningView profile={profile} />
      ) : view === "fun-math" ? (
        <FunMathView />
      ) : (
        <main className="app-main">
          <section className="welcome-row">
            <div>
              <div className="eyebrow welcome-eyebrow">
                <span /> JUNIOR ANALYST WORKSPACE
              </div>
              <h1>
                Ready to explore, {profile.displayName}
                <span>?</span>
              </h1>
              <p>Small commands. Big discoveries. Your CyberLab awaits.</p>
            </div>
            <div className="rank">
              <span className="rank-icon">
                <GraduationCap size={25} />
              </span>
              <div>
                <span className="eyebrow">LEVEL {level + 1}</span>
                <strong>{levels[level]}</strong>
                <div className="rank-progress">
                  <span
                    style={{
                      width: `${level === top ? 100 : ((xp % perLevel) / perLevel) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <span className="rank-xp">
                {xp} <small>XP</small>
              </span>
            </div>
          </section>
          <div className="stats-strip">
            <span>
              <Flag size={16} />
              <strong>
                {completed}/{missions.length}
              </strong>{" "}
              missions completed
            </span>
            <span title="Pass quick checks in Learn commands. Lesson quizzes and missions are tracked separately.">
              <Check size={16} />
              <strong>
                {state.mastered.length}/{lessons.length}
              </strong>{" "}
              lesson quizzes passed
            </span>
            <span className="save-status">
              <ShieldCheck size={15} />
              {storageError || finalTest.storageError || !profileSaved
                ? "Saving unavailable — keep this tab open"
                : "Progress saved on this device"}
            </span>
          </div>
          <FinalTestHomeCard
            test={finalTest}
            onOpen={() => showView("final-test")}
          />
          <div className="workspace">
            <section className="learning-panel">
              <div
                className="panel-tabs"
                role="tablist"
                aria-label="Learning view"
              >
                <button
                  role="tab"
                  aria-selected={tab === "missions"}
                  className={tab === "missions" ? "active" : ""}
                  onClick={() => setTab("missions")}
                >
                  <Compass size={18} /> Missions
                </button>
                <button
                  role="tab"
                  aria-selected={tab === "learn"}
                  className={tab === "learn" ? "active" : ""}
                  onClick={() => setTab("learn")}
                >
                  <BookOpen size={18} /> Learn commands
                </button>
              </div>
              <div className="learning-content" role="tabpanel">
                {tab === "missions" ? (
                  <MissionPanel
                    missions={missions}
                    profile={profile}
                    index={state.activeMission}
                    step={session.step}
                    hint={hint}
                    setHint={setHint}
                    success={success}
                    offStep={offStep}
                    onSelect={selectMission}
                    onRestart={() => setModal("restart")}
                  />
                ) : (
                  <LessonPanel
                    lessons={lessons}
                    index={state.lesson}
                    mastered={state.mastered}
                    onSelect={(lesson) => setState((s) => ({ ...s, lesson }))}
                    onMaster={(command) =>
                      setState((s) => ({
                        ...s,
                        mastered: s.mastered.includes(command)
                          ? s.mastered
                          : [...s.mastered, command],
                      }))
                    }
                  />
                )}
              </div>
              <div className="learning-footer">
                <Lightbulb size={19} />
                <p>
                  Don’t just type it.
                  <br />
                  <strong>Notice what changes.</strong>
                </p>
                <Sparkles size={21} />
              </div>
            </section>
            <div className="practice-column">
              <Terminal
                profile={profile}
                key={mission.id}
                session={session}
                onRun={run}
                onClear={() => run("clear", false)}
                onShortcut={(event) => recordShortcut(profile.username, event)}
              />
              <section
                className={`change-bar ${last && !last.ok ? "has-error" : ""}`}
                aria-live="polite"
              >
                <div>
                  <span className="change-icon">
                    <Sparkles size={17} />
                  </span>
                  <p>
                    <strong>
                      {last
                        ? last.ok
                          ? "What changed?"
                          : "A useful clue"
                        : "Your commands come to life here."}
                    </strong>
                    <span>
                      {last
                        ? !last.ok
                          ? "Nothing changed. Check the terminal message and try again."
                          : last.changed.length
                            ? `${last.changed.length} item${last.changed.length > 1 ? "s" : ""} added, moved or changed${last.removed.length ? ` · ${last.removed.length} old path${last.removed.length > 1 ? "s" : ""} removed` : ""}. Look for the green highlight.`
                            : last.removed.length
                              ? `Removed ${last.removed.join(", ")}.`
                              : last.command === "cd" ||
                                  last.command === "ssh" ||
                                  last.command === "exit"
                                ? `Your location is now ${last.shell.cwd} on ${last.shell.machine}.`
                                : "No files changed. Some commands only show information."
                        : "Watch the file tree as you explore."}
                    </span>
                  </p>
                </div>
                {last && (
                  <button
                    className="text-button"
                    onClick={() => setWhy(!why)}
                    aria-expanded={why}
                  >
                    Why?
                    <CircleHelp size={15} />
                  </button>
                )}
              </section>
              {why && last && <div className="why-box">{last.explanation}</div>}
              {reflection && (
                <div className="reflection-panel">
                  <button
                    aria-label="Dismiss reflection"
                    className="icon-button reflection-close"
                    onClick={() => setReflection(null)}
                  >
                    <X size={17} />
                  </button>
                  <Quiz
                    key={reflection.id + reflection.question.why}
                    question={reflection.question}
                    label="PAUSE & THINK · +10 XP"
                    completed={state.reflected.includes(reflection.id)}
                    onCorrect={() =>
                      setState((s) => ({
                        ...s,
                        reflected: s.reflected.includes(reflection.id)
                          ? s.reflected
                          : [...s.reflected, reflection.id],
                      }))
                    }
                  />
                </div>
              )}
              <FileTree shell={session.shell} changed={last?.changed || []} />
              <div className="practice-note">
                <ShieldCheck size={17} />
                <p>
                  Your real files are safe. Everything here lives in a pretend
                  computer.
                </p>
              </div>
            </div>
          </div>
          <footer className="app-footer">
            <span>
              <TerminalIcon size={14} /> CYBER TERMINAL ACADEMY{" "}
              <span className="footer-divider">/</span> Curiosity is your
              superpower.
            </span>
            <button className="text-button" onClick={() => setModal("reset")}>
              <RotateCcw size={14} />
              Reset progress
            </button>
          </footer>
        </main>
      )}
      <FinalTestView
        key={finalTest.attempt.attemptId}
        test={finalTest}
        profile={profile}
        visible={view === "final-test"}
      />
      {modal && (
        <dialog
          className={`modal ${modal === "guide" ? "guide-modal" : ""}`}
          onCancel={() => setModal(null)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
          aria-labelledby="modal-title"
        >
          <div className="modal-heading">
            <h2 id="modal-title">
              {modal === "guide"
                ? "Your field guide"
                : modal === "reset"
                  ? "Start a fresh academy journey?"
                  : "Restart this mission?"}
            </h2>
            <button
              className="icon-button"
              aria-label="Close dialog"
              onClick={() => setModal(null)}
            >
              <X size={21} />
            </button>
          </div>
          {modal === "guide" ? (
            <>
              <p>
                Every command here acts only on the imaginary CyberLab. Type one
                command at a time. Use quotes for names containing spaces.
              </p>
              <h3>Command cheat sheet</h3>
              <div className="cheat-sheet">
                {commands.map((c) => (
                  <div key={c[0]}>
                    <code>{c[1]}</code>
                    <p>{c[2]}</p>
                  </div>
                ))}
              </div>
              <h3>Words worth knowing</h3>
              <dl>
                {glossary.map(([term, definition]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>
                      <Rich text={definition} />
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="insight">
                <h3>Explore with permission</h3>
                <p>
                  This academy never runs your computer’s commands or sends
                  ping/SSH traffic. Real systems require authorization. The
                  simulator supports a small subset of Linux; for example, it
                  protects existing destinations from overwrites and does not
                  support recursive deletion.
                </p>
              </div>
            </>
          ) : (
            <>
              <p>
                {modal === "reset"
                  ? "This clears your saved missions, lesson answers, XP, virtual files, and final test answers and result. An in-progress test will end, and you can begin a new test. Other learners keep their progress. Your name and the keyboard tricks you discovered stay."
                  : "This restores this mission’s original files and resets its checklist. Your earned XP and learned commands stay. Repeating a step does not earn duplicate XP."}
              </p>
              <div className="modal-actions">
                <button
                  className="secondary-button"
                  onClick={() => setModal(null)}
                >
                  Keep exploring
                </button>
                <button
                  className="primary-button"
                  onClick={() => {
                    if (modal === "reset") {
                      setState(freshState(profile));
                      finalTest.reset();
                    } else
                      setState((s) => ({
                        ...s,
                        sessions: {
                          ...s.sessions,
                          [mission.id]: newSession(profile),
                        },
                      }));
                    clearContext();
                    setModal(null);
                  }}
                >
                  {modal === "reset" ? "Reset all progress" : "Restart mission"}
                  <ChevronRight size={16} />
                </button>
              </div>
            </>
          )}
        </dialog>
      )}
    </>
  );
}
