import type { UserProfile } from "../profile/profile";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ChevronRight, Terminal as TerminalIcon } from "lucide-react";
import { complete } from "../engine/commandExecutor";
import { promptFor, type Session } from "../hooks/useAcademy";
export type Shortcut =
  | "tab"
  | "tab-list"
  | "history"
  | "bang"
  | "ctrl-c"
  | "ctrl-l"
  | "ctrl-a"
  | "ctrl-e"
  | "ctrl-u";
// Replace each !! (outside quotes) with the previous command, like bash.
export function expandBang(line: string, previous?: string): string | null {
  let out = "";
  let quote = "";
  let used = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === "!" && line[i + 1] === "!") {
      if (previous === undefined) return null;
      out += previous;
      used = true;
      i++;
      continue;
    }
    out += char;
  }
  return used ? out : line;
}
export function Terminal({
  session,
  profile,
  onRun,
  onClear,
  onShortcut,
}: {
  session: Session;
  profile: UserProfile;
  onRun: (line: string) => void;
  /** Ctrl+L: wipe the screen without adding "clear" to history. */
  onClear?: () => void;
  onShortcut?: (shortcut: Shortcut) => void;
}) {
  const inputId = useId();
  const [input, setInput] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  // A short note under the prompt, e.g. "^C" after cancelling a line.
  const [flash, setFlash] = useState("");
  const screen = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Scroll only the terminal itself, never the page around it.
    const el = screen.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [session.lines, flash, suggestions]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const line = expandBang(input.trim(), session.history.at(-1));
    if (line === null) {
      setFlash("!! repeats your last command, but there isn’t one yet.");
      return;
    }
    if (line !== input.trim()) onShortcut?.("bang");
    onRun(line);
    setInput("");
    setCursor(-1);
    setSuggestions([]);
    setFlash("");
  };
  const keydown = (e: KeyboardEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    if (flash && e.key !== "Shift") setFlash("");
    // Terminal-style Ctrl shortcuts (Ctrl on every system, even macOS).
    if (e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      const key = e.key.toLowerCase();
      if (key === "c" && el.selectionStart === el.selectionEnd) {
        e.preventDefault();
        setFlash(input ? `^C — cancelled “${input}”` : "^C");
        setInput("");
        setCursor(-1);
        setSuggestions([]);
        onShortcut?.("ctrl-c");
      } else if (key === "l") {
        e.preventDefault();
        if (onClear) onClear();
        else onRun("clear");
        onShortcut?.("ctrl-l");
      } else if (key === "a") {
        e.preventDefault();
        el.setSelectionRange(0, 0);
        onShortcut?.("ctrl-a");
      } else if (key === "e") {
        e.preventDefault();
        el.setSelectionRange(input.length, input.length);
        onShortcut?.("ctrl-e");
      } else if (key === "u") {
        e.preventDefault();
        const at = el.selectionStart ?? input.length;
        setInput(input.slice(at));
        setCursor(-1);
        // The caret goes to the end when React sets the value; put it back at 0.
        requestAnimationFrame(() => field.current?.setSelectionRange(0, 0));
        onShortcut?.("ctrl-u");
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (session.history.length) onShortcut?.("history");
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
    // On an empty line Tab moves focus as usual, so keyboard users never get stuck.
    if (e.key === "Tab" && !e.shiftKey && input.trim()) {
      e.preventDefault();
      const options = complete(session.shell, input, profile);
      if (!options.length)
        setFlash("No matches. Check the spelling, or try ls.");
      else {
        if (options.length === 1) {
          setInput(options[0]);
          setSuggestions([]);
          onShortcut?.("tab");
        } else {
          // Like bash: fill in the part every choice shares, then list them.
          let shared = options[0];
          for (const o of options)
            while (!o.startsWith(shared)) shared = shared.slice(0, -1);
          // Never leave an unclosed quote behind (names with spaces).
          const quotes = (shared.match(/"/g) || []).length;
          if (shared.length > input.length && quotes % 2 === 0)
            setInput(shared);
          setSuggestions(options);
          onShortcut?.("tab-list");
        }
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
          <label htmlFor={inputId} className="prompt">
            {promptFor(session.shell, profile)}
          </label>
          <div className="input-wrap">
            <input
              ref={field}
              id={inputId}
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
        {flash && (
          <p className="terminal-flash" role="status">
            {flash}
          </p>
        )}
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
          <kbd>↑</kbd> <kbd>↓</kbd> history <kbd>Tab</kbd> complete{" "}
          <kbd>Ctrl</kbd>+<kbd>C</kbd> cancel
        </span>
        <span>No real shell. No real connections.</span>
      </div>
    </section>
  );
}
