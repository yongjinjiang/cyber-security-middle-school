import type { UserProfile } from "../profile/profile";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ChevronRight, Terminal as TerminalIcon } from "lucide-react";
import { complete } from "../engine/commandExecutor";
import { promptFor, type Session } from "../hooks/useAcademy";
export function Terminal({
  session,
  profile,
  onRun,
}: {
  session: Session;
  profile: UserProfile;
  onRun: (line: string) => void;
}) {
  const [input, setInput] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const screen = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Scroll only the terminal itself, never the page around it.
    const el = screen.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [session.lines]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onRun(input.trim());
    setInput("");
    setCursor(-1);
    setSuggestions([]);
  };
  const keydown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!session.history.length) return;
      if (cursor === -1) setDraft(input);
      const next =
        cursor < 0
          ? session.history.length - 1
          : Math.min(session.history.length - 1, Math.max(0, cursor - 1));
      setCursor(next);
      setInput(session.history[next]);
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (cursor < 0) return;
      const next = cursor + 1;
      if (next >= session.history.length) {
        setCursor(-1);
        setInput(draft);
      } else {
        setCursor(next);
        setInput(session.history[next]);
      }
    }
    if (e.key === "Tab" && !e.shiftKey) {
      const options = complete(session.shell, input, profile);
      if (options.length) {
        e.preventDefault();
        if (options.length === 1) {
          setInput(options[0]);
          setSuggestions([]);
        } else setSuggestions(options);
      }
    }
  };
  return (
    <section className="terminal" aria-label="Simulated terminal">
      <div className="terminal-bar">
        <span className="window-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>
          <TerminalIcon size={15} />{" "}
          {session.shell.machine === "server"
            ? "Training server"
            : "CyberLab terminal"}
        </span>
        <span className="terminal-mode">SIMULATION</span>
      </div>
      <div
        ref={screen}
        className="terminal-screen"
        onClick={(e) => {
          if (e.target === e.currentTarget) field.current?.focus();
        }}
      >
        <div className="terminal-welcome">
          <strong>CYBERLAB / TRAINING ENVIRONMENT</strong>
          <p>Your next discovery starts here.</p>
          <p>
            Type <b>help</b> for commands. Explore freely — this is a safe
            sandbox.
          </p>
        </div>
        <div
          className="terminal-log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {session.lines.map((line, i) => (
            <div className="terminal-entry" key={i}>
              <div>
                <span className="prompt">{line.prompt}</span>{" "}
                <span>{line.input}</span>
              </div>
              {line.output && (
                <pre className={line.ok ? "" : "terminal-error"}>
                  {line.output}
                </pre>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={submit} className="command-form">
          <label htmlFor="command-input" className="prompt">
            {promptFor(session.shell, profile)}
          </label>
          <div className="input-wrap">
            <input
              ref={field}
              id="command-input"
              aria-label="Terminal command"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setCursor(-1);
                setSuggestions([]);
              }}
              onKeyDown={keydown}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={500}
            />
            <button type="submit" aria-label="Run command" title="Run command">
              <ChevronRight size={19} />
            </button>
          </div>
        </form>
        {suggestions.length > 0 && (
          <div className="completions">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setInput(s);
                  setSuggestions([]);
                  field.current?.focus();
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="terminal-footer">
        <span>
          <kbd>↑</kbd> <kbd>↓</kbd> history <kbd>Tab</kbd> complete
        </span>
        <span>No real shell. No real connections.</span>
      </div>
    </section>
  );
}
