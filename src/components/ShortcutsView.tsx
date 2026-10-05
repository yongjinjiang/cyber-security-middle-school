import { useRef, useState } from "react";
import {
  Check,
  Keyboard,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Terminal, type Shortcut } from "./Terminal";
import { Rich } from "./Rich";
import { loadFound, recordShortcut, tricks } from "../data/shortcuts";
import { createShell } from "../engine/filesystem";
import { execute } from "../engine/commandExecutor";
import { promptFor, type TerminalLine } from "../hooks/useAcademy";
import type { UserProfile } from "../profile/profile";
import "../shortcuts.css";

export function ShortcutsView({ profile }: { profile: UserProfile }) {
  const [found, setFound] = useState(() => loadFound(profile.username));
  const [fresh, setFresh] = useState<string | null>(null);
  const [shell, setShell] = useState(() => createShell(profile));
  const shellRef = useRef(shell);
  const [lines, setLines] = useState<TerminalLine[]>([]);
  const [past, setPast] = useState<string[]>([]);
  const [labId, setLabId] = useState(0);

  const run = (line: string) => {
    const before = shellRef.current;
    const result = execute(before, line, profile);
    shellRef.current = result.shell;
    setShell(result.shell);
    setLines((l) =>
      result.clear
        ? []
        : [
            ...l,
            {
              prompt: promptFor(before, profile),
              input: line,
              output: result.output,
              ok: result.ok,
            },
          ].slice(-100),
    );
    setPast((h) => [...h, line].slice(-100));
  };
  const onShortcut = (event: Shortcut) => {
    const id = recordShortcut(profile.username, event);
    if (!id) return;
    setFound(loadFound(profile.username));
    setFresh(id);
  };
  const clearScreen = () => setLines([]);
  const reset = () => {
    shellRef.current = createShell(profile);
    setShell(shellRef.current);
    setLines([]);
    setPast([]);
    setLabId((n) => n + 1);
  };

  return (
    <main className="shortcuts-page">
      <section className="tricks">
        <header className="tricks-head">
          <span className="tricks-icon">
            <Keyboard size={26} />
          </span>
          <div>
            <h1>Keyboard tricks</h1>
            <p>
              Real terminal experts barely type. Try each trick in the practice
              terminal and it lights up.
            </p>
          </div>
          <div
            className="tricks-score"
            aria-live="polite"
            aria-label={`${found.length} of ${tricks.length} tricks discovered`}
          >
            <strong>
              {found.length}/{tricks.length}
            </strong>
            <span>discovered</span>
          </div>
        </header>
        <ol className="trick-grid">
          {tricks.map((t) => {
            const done = found.includes(t.id);
            return (
              <li
                key={t.id}
                className={`trick ${done ? "is-done" : ""} ${fresh === t.id ? "is-fresh" : ""}`}
              >
                <div className="trick-keys" aria-hidden="true">
                  {t.keys.map((combo, i) => (
                    <span key={i}>
                      {combo.map((k, j) => (
                        <span key={j}>
                          {j > 0 && k !== "!" && <i>+</i>}
                          <kbd>{k}</kbd>
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
                <h2>
                  {t.name}
                  {done && (
                    <span className="trick-done">
                      <Check size={13} /> Got it
                    </span>
                  )}
                </h2>
                <p>
                  <Rich text={t.what} />
                </p>
                <p className="trick-try">
                  <Sparkles size={13} />{" "}
                  <span>
                    <Rich text={t.challenge} />
                  </span>
                </p>
              </li>
            );
          })}
        </ol>
        <div className="tricks-notes">
          <p className="tricks-touch-note">
            <strong>On a phone or tablet?</strong> These tricks need a real
            keyboard with Tab, Ctrl and arrow keys. Try them on a laptop or
            desktop computer.
          </p>
          <p>
            <strong>On a Mac?</strong> Use the <kbd>Control</kbd> key, not{" "}
            <kbd>⌘ Command</kbd>. Terminals use Control on every computer.
          </p>
          <p>
            <strong>Bonus for a real terminal:</strong> <kbd>Ctrl</kbd>+
            <kbd>R</kbd> searches your old commands, <code>cd -</code> jumps
            back to the previous folder, and <code>history</code> lists
            everything you typed. These aren’t in this lab yet.
          </p>
        </div>
      </section>
      <section className="tricks-lab">
        <div className="tricks-lab-bar">
          <span>Practice terminal</span>
          <button onClick={reset} title="Start a fresh practice lab">
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        <Terminal
          key={labId}
          profile={profile}
          session={{ shell, step: 0, lines, history: past }}
          onRun={run}
          onClear={clearScreen}
          onShortcut={onShortcut}
        />
        {fresh && (
          <p className="trick-unlocked" role="status">
            <Check size={15} /> Trick unlocked:{" "}
            {tricks.find((t) => t.id === fresh)!.name}
          </p>
        )}
        <p className="slide-safe">
          <ShieldCheck size={15} /> Practice lab only. Missions, XP and saved
          files are not changed here.
        </p>
      </section>
    </main>
  );
}
