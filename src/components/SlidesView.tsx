import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { flushSync } from "react-dom";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Terminal } from "./Terminal";
import { BuildingDiff } from "./BuildingView";
import { loadSlides } from "../slides";
import { createShell, type ShellState } from "../engine/filesystem";
import { execute, type CommandResult } from "../engine/commandExecutor";
import { recordShortcut } from "../data/shortcuts";
import { parseCommand } from "../engine/commandParser";
import { promptFor, type TerminalLine } from "../hooks/useAcademy";
import { learnerHome, type UserProfile } from "../profile/profile";
import "../slides.css";

// Animate DOM updates with the View Transitions API when the browser has it.
function transition(update: () => void) {
  if (
    !("startViewTransition" in document) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return update();
  // A newer transition skips an older one; that is expected, not an error.
  document.startViewTransition(() => flushSync(update)).ready.catch(() => {});
}

export function SlidesView({ profile }: { profile: UserProfile }) {
  const slides = useMemo(() => loadSlides(profile), [profile]);
  const fromHash = () =>
    Math.max(
      0,
      slides.findIndex((s) => location.hash === `#slides/${s.id}`),
    );
  const [index, setIndex] = useState(fromHash);
  // Tracks the newest requested slide, so quick key presses during an
  // animated transition don't read a stale index.
  const requested = useRef(index);
  // The slide sandbox is a throwaway copy of the lab: it never touches missions or XP.
  // shellRef is updated synchronously so quick commands never run on a stale shell
  // while a view transition is still pending.
  const [shell, setShell] = useState(() => createShell(profile));
  const shellRef = useRef(shell);
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [past, setPast] = useState<string[]>([]);
  // Bumped for every fresh lab so the Terminal forgets its history cursor and draft.
  const [labId, setLabId] = useState(0);
  // Demo steps build on each other (cd public needs cd /cyberlab first), so
  // track the next one and point at it.
  const [step, setStep] = useState(0);
  const [last, setLast] = useState<{
    before: ShellState;
    result: CommandResult;
    line: string;
  } | null>(null);
  const slide = slides[index];
  const rail = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const target = `#slides/${slide.id}`;
    if (location.hash !== target) history.replaceState(null, "", target);
    // Keep the active slide visible in the rail without scrolling the page.
    const bar = rail.current;
    const active = bar?.querySelector<HTMLElement>("[aria-current]");
    if (bar && active)
      bar.scrollTo({
        left: active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2,
        behavior: "smooth",
      });
  }, [slide.id]);
  useEffect(() => {
    const onHash = () => {
      if (location.hash.startsWith("#slides")) go(fromHash());
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  });
  // Each slide starts from a fresh building so its demo commands always work.
  // The ref is reset right away; only the screen update waits for the animation.
  const freshLab = () => {
    const fresh = createShell(profile);
    shellRef.current = fresh;
    return () => {
      setShell(fresh);
      setLines([]);
      setPast([]);
      setLabId((n) => n + 1);
      setStep(0);
      setLast(null);
    };
  };
  const go = (next: number) => {
    if (next < 0 || next >= slides.length || next === requested.current) return;
    requested.current = next;
    const resetLab = freshLab();
    transition(() => {
      setIndex(next);
      resetLab();
    });
    heading.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        el.closest("input, textarea, select, [contenteditable]")
      )
        return;
      const step =
        e.key === "ArrowRight" || e.key === "PageDown"
          ? 1
          : e.key === "ArrowLeft" || e.key === "PageUp"
            ? -1
            : 0;
      if (!step) return;
      e.preventDefault();
      go(requested.current + step);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const run = (line: string) => {
    const before = shellRef.current;
    const result = execute(before, line, profile);
    shellRef.current = result.shell;
    const entry = {
      prompt: promptFor(before, profile),
      input: line,
      output: result.output,
      ok: result.ok,
    };
    transition(() => {
      setShell(result.shell);
      setLast({ before, result, line });
      setLines((l) => (result.clear ? [] : [...l, entry].slice(-100)));
      setPast((h) => [...h, line].slice(-100));
      setStep((n) =>
        result.ok &&
        parseCommand(line).join(" ") ===
          parseCommand(slide.tries[n] ?? "").join(" ")
          ? n + 1
          : n,
      );
    });
  };

  return (
    <main className="slides-page">
      <nav className="slide-rail" aria-label="Command slides" ref={rail}>
        {slides.map((s, i) => (
          <button
            key={s.id}
            className={i === index ? "active" : ""}
            aria-current={i === index ? "page" : undefined}
            style={{ "--hue": s.hue } as CSSProperties}
            onClick={() => go(i)}
          >
            <span>{String(i + 1).padStart(2, "0")}</span>
            <code>{s.command}</code>
          </button>
        ))}
      </nav>
      <div className="slide-stage">
        <article
          className="slide-card"
          style={{ "--hue": slide.hue } as CSSProperties}
          aria-labelledby="slide-title"
        >
          <header className="slide-head">
            <span className="slide-count" aria-live="polite">
              {index + 1} / {slides.length}
            </span>
            <code className="slide-command">{slide.command}</code>
            <h1 id="slide-title" ref={heading} tabIndex={-1}>
              {slide.title}
            </h1>
            <p>{slide.tagline}</p>
          </header>
          <div
            className="slide-body"
            // Slides are trusted HTML files bundled from src/slides.
            dangerouslySetInnerHTML={{ __html: slide.html }}
          />
          <footer className="slide-nav">
            <button
              className="secondary-button"
              onClick={() => go(requested.current - 1)}
              disabled={index === 0}
            >
              <ChevronLeft size={16} /> Back
            </button>
            <span>
              <kbd>←</kbd> <kbd>→</kbd> to flip
            </span>
            <button
              className="primary-button"
              onClick={() => go(requested.current + 1)}
              disabled={index === slides.length - 1}
            >
              Next <ChevronRight size={16} />
            </button>
          </footer>
        </article>
        <div
          className="slide-lab"
          style={{ "--hue": slide.hue } as CSSProperties}
        >
          <div className="try-bar">
            <span>
              <Play size={14} /> Try the steps in order
            </span>
            {slide.tries.map((t, i) => (
              <button
                key={i}
                className={i < step ? "is-done" : i === step ? "is-next" : ""}
                aria-label={`Step ${i + 1}${i < step ? " (done)" : i === step ? " (next)" : ""}: ${t}`}
                title={
                  i > step
                    ? `Do step ${step + 1} first. This step builds on it.`
                    : undefined
                }
                onClick={() => run(t)}
              >
                <b aria-hidden="true">
                  {i < step ? <Check size={11} /> : i + 1}
                </b>
                <code>{t}</code>
              </button>
            ))}
            <button
              className="try-reset"
              onClick={() => transition(freshLab())}
              title="Rebuild the demo building"
            >
              <RotateCcw size={14} /> Reset
            </button>
          </div>
          <Terminal
            key={labId}
            profile={profile}
            session={{ shell, step: 0, lines, history: past }}
            onRun={run}
            onClear={() => transition(() => setLines([]))}
            onShortcut={(event) => recordShortcut(profile.username, event)}
          />
          <BuildingDiff
            before={last?.before ?? null}
            result={last?.result ?? null}
            line={last?.line ?? ""}
            current={shell}
            home={learnerHome(profile)}
          />
          <p className="slide-safe">
            <ShieldCheck size={15} /> Demo building only. It starts fresh on
            every slide; missions, XP and saved files are not changed here.
          </p>
        </div>
      </div>
    </main>
  );
}
