import type { ReactNode } from "react";
import {
  Archive,
  Building2,
  DoorOpen,
  Eraser,
  FileText,
  Flashlight,
  IdCard,
  Info,
  Lock,
  MapPin,
  Megaphone,
  PersonStanding,
  Radar,
} from "lucide-react";
import {
  activeFs,
  basename,
  children,
  parent,
  type FileSystem,
  type ShellState,
} from "../engine/filesystem";
import type { CommandResult } from "../engine/commandExecutor";

// The building metaphor: / is the front door, top-level folders are floors,
// then rooms, cabinets, and drawers; files are sheets of paper.
const KINDS = ["front door", "floor", "room", "cabinet", "drawer"] as const;
export function kindOf(fs: ShellState["fs"], path: string): string {
  if (fs[path]?.type === "file") return "paper";
  const depth = path === "/" ? 0 : path.split("/").length - 1;
  return KINDS[Math.min(depth, KINDS.length - 1)];
}

export interface Marks {
  added?: string[];
  removed?: string[];
  moved?: string;
  source?: string;
  lit?: string;
  listed?: string[];
  reading?: string;
}

function Building({
  shell,
  home,
  marks,
  flying,
  layout,
}: {
  shell: ShellState;
  home: string;
  marks: Marks;
  flying: boolean;
  /** Draw these paths, so before and after share one layout; missing ones are ghosts. */
  layout?: FileSystem;
}) {
  const own = activeFs(shell);
  const fs = layout ?? own;
  if (shell.machine === "server") home = "/home/analyst";
  const avatar = (
    <span
      className="you-pin"
      title="You are here"
      style={flying ? { viewTransitionName: "you-are-here" } : undefined}
    >
      <PersonStanding size={14} />
    </span>
  );
  const state = (path: string) =>
    [
      marks.added?.includes(path) && "is-added",
      marks.removed?.includes(path) && "is-removed",
      marks.moved === path && "is-moved",
      !own[path] && "is-ghost",
      marks.source === path && "is-source",
      marks.lit === path && "is-lit",
      marks.listed?.includes(path) && "is-listed",
      marks.reading === path && "is-reading",
      path === shell.cwd && "is-here",
      basename(path).startsWith(".") && "is-hidden",
    ]
      .filter(Boolean)
      .join(" ");
  const paper = (path: string) => (
    <span key={path} className={`paper ${state(path)}`} title={path}>
      <FileText size={11} />
      <span>{basename(path)}</span>
    </span>
  );
  const space = (path: string, depth: number): ReactNode => {
    const kids = children(fs, path);
    const Icon = depth >= 3 ? Archive : DoorOpen;
    return (
      <div
        key={path}
        className={`space space-${KINDS[Math.min(depth, 4)].replace(" ", "-")} ${state(path)}`}
        data-path={path}
      >
        <div className="space-label">
          {depth > 1 && <Icon size={12} />}
          <span>{basename(path)}</span>
          {path === home && (
            <b className="tilde" title="~ is your room">
              ~
            </b>
          )}
          {path === shell.cwd && avatar}
        </div>
        {kids.length > 0 && (
          <div className="space-body">
            {kids.map((k) =>
              fs[k].type === "directory" ? space(k, depth + 1) : paper(k),
            )}
          </div>
        )}
      </div>
    );
  };
  const top = children(fs, "/");
  const floors = top.filter((p) => fs[p].type === "directory").reverse();
  return (
    <div className="building">
      <div className="building-roof">
        <Building2 size={14} />
        {shell.machine === "server" ? "Training server" : "CyberLab"}
      </div>
      {floors.map((p, i) => (
        <div className="floor-row" key={p}>
          <span className="floor-number">{floors.length - i}F</span>
          {space(p, 1)}
        </div>
      ))}
      <div className={`ground ${state("/")}`}>
        <span className="front-door" title="/ is the front door (root)">
          <DoorOpen size={16} />
          <b>/</b>
        </span>
        {shell.cwd === "/" && avatar}
        {top.filter((p) => fs[p].type === "file").map(paper)}
      </div>
    </div>
  );
}

function Route({ shell, path }: { shell: ShellState; path: string }) {
  const fs = activeFs(shell);
  const steps = ["/"];
  for (const part of path.split("/").filter(Boolean))
    steps.push((steps.length > 1 ? steps[steps.length - 1] : "") + "/" + part);
  return (
    <ol className="route">
      {steps.map((p) => (
        <li key={p} className={`route-${kindOf(fs, p).replace(" ", "-")}`}>
          <small>{kindOf(fs, p)}</small>
          <code>{p === "/" ? "/" : basename(p)}</code>
        </li>
      ))}
    </ol>
  );
}

function where(shell: ShellState, path: string) {
  const fs = activeFs(shell);
  const p = parent(path);
  const kind = kindOf(fs, p);
  if (p === "/") return "right by the front door /";
  return `${kind === "floor" ? "on" : "in"} the ${kind} “${basename(p)}”`;
}

function Effect({
  before,
  result,
}: {
  before: ShellState;
  result: CommandResult;
}): ReactNode {
  const after = result.shell;
  const fs = activeFs(after);
  const t = result.target;
  const hidden =
    result.command === "ls" &&
    fs[t!]?.type === "directory" &&
    !result.args.some((a) => /^-.*a/.test(a))
      ? children(fs, t!).filter((c) => basename(c).startsWith(".")).length
      : 0;
  switch (result.command) {
    case "pwd":
      return (
        <div className="effect">
          <MapPin size={18} />
          <div>
            <strong>You-are-here sign:</strong>
            <Route shell={after} path={after.cwd} />
          </div>
        </div>
      );
    case "cd":
      return (
        <div className="effect">
          <PersonStanding size={18} />
          <div>
            <strong>
              {!result.args.length || result.args[0] === "~"
                ? "Teleported with ~ to your own room!"
                : result.args[0].startsWith("~/")
                  ? "Jumped through your room (~) and kept going."
                  : after.cwd === "/"
                    ? "Back at the front door."
                    : result.args[0] === ".."
                      ? "Stepped back out one door."
                      : before.cwd.split("/")[1] !== after.cwd.split("/")[1]
                        ? `Rode the elevator to the “${after.cwd.split("/")[1]}” floor.`
                        : `Walked into the ${kindOf(fs, after.cwd)} “${basename(after.cwd)}”.`}
            </strong>
            <Route shell={before} path={before.cwd} />
            <span className="effect-arrow">↓</span>
            <Route shell={after} path={after.cwd} />
            <p>Every room and paper stayed exactly where it was.</p>
          </div>
        </div>
      );
    case "ls":
      return (
        <div className="effect">
          <Flashlight size={18} />
          <div>
            <strong>
              {t === "/"
                ? "Flashlight from the front door: you can see every floor."
                : `Flashlight on the ${kindOf(fs, t!)} “${basename(t!)}”.`}
            </strong>
            <p>
              Looked around. Nothing was touched.
              {hidden > 0 &&
                ` ${hidden} hidden paper${hidden > 1 ? "s" : ""} not shown. Try ls -a.`}
            </p>
          </div>
        </div>
      );
    case "cat":
      return (
        <div className="effect">
          <FileText size={18} />
          <div>
            <strong>Reading the paper “{basename(t!)}”:</strong>
            <pre className="effect-paper">{result.output}</pre>
          </div>
        </div>
      );
    case "echo": {
      if (result.redirect) {
        const name = basename(t!);
        const paper = fs[t!];
        const now = paper?.type === "file" ? paper.content : "";
        return (
          <div className="effect">
            <FileText size={18} />
            <div>
              <strong>
                {result.redirect === ">>"
                  ? `>> added a new line at the end of “${name}”.`
                  : result.oldContent === undefined
                    ? `> made a new paper “${name}” and wrote on it.`
                    : `> wiped “${name}” clean and wrote new words.`}
              </strong>
              <div className="paper-compare">
                {result.oldContent !== undefined && (
                  <>
                    <pre
                      className={`effect-paper ${result.redirect === ">" ? "is-old" : "is-before"}`}
                    >
                      {result.oldContent || "(empty)"}
                    </pre>
                    <span aria-hidden="true">→</span>
                  </>
                )}
                <pre className="effect-paper">{now}</pre>
              </div>
              <p>
                Nothing was printed on the screen. The words went into the
                paper.
              </p>
            </div>
          </div>
        );
      }
      return (
        <div className="effect">
          <Megaphone size={18} />
          <div>
            <strong>The walls echo back:</strong>
            <p className="echo-bubble">
              {result.output || "…"}
              <span aria-hidden="true">{result.output}</span>
            </p>
          </div>
        </div>
      );
    }
    case "whoami":
      return (
        <div className="effect">
          <IdCard size={18} />
          <div>
            <strong>Your name badge:</strong>
            <p className="badge-card">{result.output}</p>
          </div>
        </div>
      );
    case "ping":
      return (
        <div className="effect">
          <Radar size={18} />
          <div>
            <strong>Ping… pong! 3 balls out, 3 back.</strong>
            <div className="ping-lane" aria-hidden="true">
              <Building2 size={22} />
              <i />
              <i />
              <i />
              <Building2 size={22} />
            </div>
            <p>
              No room or paper changed. This is a simulation, so no real network
              was used.
            </p>
          </div>
        </div>
      );
    case "ssh":
    case "exit":
      return (
        <div className="effect">
          <Lock size={18} />
          <div>
            <strong>
              {result.command === "ssh"
                ? "Crossed the private, covered bridge into the server building."
                : "Walked back across the bridge to CyberLab."}
            </strong>
            <p>Two different buildings, each with its own papers.</p>
          </div>
        </div>
      );
    case "help":
      return (
        <div className="effect">
          <Info size={18} />
          <div>
            <strong>The info desk handed you the command menu.</strong>
            <p>Nothing in the building changed.</p>
          </div>
        </div>
      );
    case "clear":
      return (
        <div className="effect">
          <Eraser size={18} />
          <div>
            <strong>Whiteboard wiped!</strong>
            <p>
              Only the terminal screen got cleaned. Rooms, papers and your spot
              are the same.
            </p>
          </div>
        </div>
      );
    case "mkdir":
      return (
        <p className="effect-line">
          {parent(t!) === "/"
            ? `A brand-new empty floor “${basename(t!)}” was added to the building.`
            : `A new empty ${kindOf(fs, t!)} “${basename(t!)}” was built ${where(after, t!)}.`}
        </p>
      );
    case "touch":
      return (
        <p className="effect-line">
          {result.changed.length
            ? `A blank paper “${basename(t!)}” appeared ${where(after, t!)}.`
            : `“${basename(t!)}” was already there, so touch kept it and its words.`}
        </p>
      );
    case "cp":
      return (
        <p className="effect-line">
          Photocopy! The new paper “{basename(t!)}” is {where(after, t!)}. The
          original is still {where(before, result.source!)}.
        </p>
      );
    case "mv":
      return (
        <p className="effect-line">
          {parent(result.source!) === parent(t!)
            ? `Renamed “${basename(result.source!)}” to “${basename(t!)}”, in the same place.`
            : `“${basename(result.source!)}” was ${where(before, result.source!)}; now it is ${where(after, t!)}.`}{" "}
          There is still just one.
        </p>
      );
    case "rm":
      return (
        <p className="effect-line">
          Shredded “{basename(t!)}”, which was {where(before, t!)}. No trash
          can!
        </p>
      );
  }
  return null;
}

export function BuildingDiff({
  before,
  result,
  current,
  home,
  line,
}: {
  before: ShellState | null;
  result: CommandResult | null;
  current: ShellState;
  home: string;
  /** The command exactly as typed, e.g. "echo hi > note.txt". */
  line: string;
}) {
  if (!before || !result)
    return (
      <section className="building-diff" aria-label="Building before and after">
        <div className="diff-heading">
          <strong>The building</strong>
          <span>Run a command to see the before and after pictures.</span>
        </div>
        <div className="diff-panels single">
          <Building shell={current} home={home} marks={{}} flying />
        </div>
      </section>
    );
  const after = result.shell;
  const fs = activeFs(after);
  const unchanged =
    after.fs === before.fs &&
    after.remoteFs === before.remoteFs &&
    after.cwd === before.cwd &&
    after.machine === before.machine;
  const ok = result.ok;
  const listed =
    ok && result.command === "ls" && result.target
      ? fs[result.target]?.type === "directory"
        ? children(fs, result.target).filter(
            (c) =>
              result.args.some((a) => /^-.*a/.test(a)) ||
              !basename(c).startsWith("."),
          )
        : [result.target]
      : [];
  const afterMarks: Marks = ok
    ? {
        added: result.changed,
        lit:
          result.command === "ls" || (unchanged && result.command === "touch")
            ? result.target
            : undefined,
        listed,
        reading: result.command === "cat" ? result.target : undefined,
      }
    : {};
  const beforeMarks: Marks = ok
    ? result.command === "mv"
      ? { moved: result.source }
      : { removed: result.removed, source: result.source }
    : {};
  // Same building on both sides: draw every path in both, so only changes differ.
  const layout =
    before.machine === after.machine
      ? { ...activeFs(before), ...activeFs(after) }
      : undefined;
  return (
    <section className="building-diff" aria-label="Building before and after">
      <div className={`diff-heading ${result.ok ? "" : "has-error"}`}>
        <strong>
          <code>{line}</code>
        </strong>
        <span>
          {!result.ok
            ? "Nothing changed. Read the clue in the terminal."
            : unchanged
              ? result.command === "touch"
                ? "Already there, so nothing new was made."
                : "Nothing in the building changed."
              : "Spot the difference!"}
        </span>
      </div>
      <div className="diff-panels">
        <figure>
          <figcaption>Before</figcaption>
          <Building
            shell={before}
            home={home}
            marks={beforeMarks}
            flying={false}
            layout={layout}
          />
        </figure>
        <span className="diff-arrow" aria-hidden="true">
          →
        </span>
        <figure>
          <figcaption>After</figcaption>
          <Building
            shell={after}
            home={home}
            marks={afterMarks}
            flying
            layout={layout}
          />
        </figure>
      </div>
      {result.ok && (
        <div className="diff-effect">
          <Effect before={before} result={result} />
        </div>
      )}
    </section>
  );
}
