import { describe, it, expect } from "vitest";
import {
  createShell as makeShell,
  resolvePath as resolveFor,
} from "../src/engine/filesystem";
import {
  execute as executeFor,
  complete as completeFor,
} from "../src/engine/commandExecutor";
import { parseCommand } from "../src/engine/commandParser";
import {
  advance as advanceFor,
  freshState as freshFor,
  newSession as sessionFor,
  type AcademyState,
} from "../src/hooks/useAcademy";
import { createMissions } from "../src/data/missions";
import { createLessons } from "../src/data/lessons";
import { expandBang } from "../src/components/Terminal";

import type { ShellState } from "../src/engine/filesystem";
const profile = { displayName: "Emma", username: "emma" };
const missions = createMissions(profile);
const createShell = () => makeShell(profile);
const freshState = () => freshFor(profile);
const newSession = () => sessionFor(profile);
const execute = (shell: ShellState, line: string) =>
  executeFor(shell, line, profile);
const complete = (shell: ShellState, line: string) =>
  completeFor(shell, line, profile);
const resolvePath = (cwd: string, path: string) =>
  resolveFor(cwd, path, "/home/emma");
const advance = (state: AcademyState, line: string) =>
  advanceFor(state, line, profile);

describe("virtual shell", () => {
  it("prints and lists without mutation", () => {
    const s = createShell();
    expect(execute(s, "pwd").output).toBe("/home/emma");
    expect(execute(s, "ls").output).toContain("school/");
    expect(execute(s, "ls -l").output).toContain("drwxr-xr-x");
    expect(execute(s, "pwd").shell).toBe(s);
  });
  it("resolves relative, absolute, parent and home paths", () => {
    let s = createShell();
    s = execute(s, "cd school").shell;
    expect(s.cwd).toBe("/home/emma/school");
    s = execute(s, "cd ..").shell;
    expect(s.cwd).toBe("/home/emma");
    expect(execute(s, "cd /").shell.cwd).toBe("/");
    expect(resolvePath("/", "../../tmp/./")).toBe("/tmp");
    expect(resolvePath("/tmp", "~/notes")).toBe("/home/emma/notes");
  });
  it("creates folders and files and keeps the original immutable", () => {
    const original = createShell();
    let s = execute(original, "mkdir practice").shell;
    expect(s.fs["/home/emma/practice"].type).toBe("directory");
    s = execute(s, "touch practice/hello.txt").shell;
    expect(s.fs["/home/emma/practice/hello.txt"]).toEqual({
      type: "file",
      content: "",
    });
    expect(original.fs["/home/emma/practice"]).toBeUndefined();
    expect(s.cwd).toBe(original.cwd);
  });
  it("reads contents, copies, renames, moves, and removes", () => {
    let s = createShell();
    const source = "/cyberlab/public/report.txt";
    const text = execute(s, `cat ${source}`).output;
    s = execute(s, `cp ${source} backup.txt`).shell;
    expect(execute(s, "cat backup.txt").output).toBe(text);
    expect(s.fs[source]).toBeDefined();
    s = execute(s, "mv backup.txt renamed.txt").shell;
    expect(s.fs["/home/emma/backup.txt"]).toBeUndefined();
    expect(execute(s, "cat renamed.txt").output).toBe(text);
    s = execute(s, "mv renamed.txt /tmp").shell;
    expect(s.fs["/tmp/renamed.txt"]).toBeDefined();
    s = execute(s, "rm /tmp/renamed.txt").shell;
    expect(s.fs["/tmp/renamed.txt"]).toBeUndefined();
    expect(s.fs[source]).toBeDefined();
  });
  it("touch preserves existing content", () => {
    const s = createShell();
    const r = execute(s, "touch notes/commands.txt");
    expect(r.shell.fs["/home/emma/notes/commands.txt"]).toEqual(
      s.fs["/home/emma/notes/commands.txt"],
    );
  });
  it("reveals hidden entries only with -a", () => {
    const s = createShell();
    expect(execute(s, "ls /cyberlab/vault").output).not.toContain(
      ".config-backup",
    );
    expect(execute(s, "ls -al /cyberlab/vault").output).toContain(
      ".config-backup",
    );
  });
  it("supports quoted names and completion", () => {
    let s = createShell();
    s = execute(s, 'mkdir "my notes"').shell;
    expect(execute(s, 'cd "my notes"').shell.cwd).toBe("/home/emma/my notes");
    expect(parseCommand('echo "hello world"')).toEqual(["echo", "hello world"]);
    expect(complete(s, "pw")).toEqual(["pwd"]);
    expect(complete(s, "cd sch")).toEqual(["cd school/"]);
  });
  it.each([
    "no-such-command",
    "cd missing",
    "cat school",
    "cd notes/commands.txt",
    "mkdir notes",
    "cp notes new",
    "rm school",
    "cp notes/commands.txt school/cybersecurity.txt",
    "touch /missing/x",
    "ls -z",
    "pwd extra",
    'echo "unclosed',
    'touch ""',
    "rm -rf /",
    "echo x >",
    "echo x > a b",
    "echo x > notes",
    "echo x > /missing/f.txt",
    "ls > out.txt",
    "ls | cat",
  ])("returns a helpful error and no mutation for %s", (cmd) => {
    const s = createShell();
    const r = execute(s, cmd);
    expect(r.ok).toBe(false);
    expect(r.output.length).toBeGreaterThan(10);
    expect(r.shell).toBe(s);
  });
  it("echo writes with > and appends with >>, like a real shell", () => {
    let s = execute(createShell(), "touch file1").shell;
    const write = (line: string) => {
      const r = execute(s, line);
      expect(r.ok, r.output).toBe(true);
      s = r.shell;
      return r;
    };
    const first = write("echo hello>file1");
    expect(first.output).toBe("");
    expect(first.redirect).toBe(">");
    expect(first.oldContent).toBe("");
    expect(first.changed).toEqual(["/home/emma/file1"]);
    expect(write("cat file1").output).toBe("hello\n");
    write("echo hello1>file1");
    expect(write("cat file1").output).toBe("hello1\n");
    expect(write("echo he>>file1").oldContent).toBe("hello1\n");
    expect(write("cat file1").output).toBe("hello1\nhe\n");
    write("echo 'a > b' >> new.txt");
    expect(s.fs["/home/emma/new.txt"]).toEqual({
      type: "file",
      content: "a > b\n",
    });
    expect(execute(s, 'echo ">"').output).toBe(">");
  });
  it("moves directory subtrees and protects ancestors", () => {
    let s = createShell();
    expect(execute(s, "mv /home /tmp").ok).toBe(false);
    expect(execute(s, "mv notes notes/sub").ok).toBe(false);
    s = execute(s, "mv notes /tmp").shell;
    expect(s.fs["/tmp/notes/commands.txt"]).toBeDefined();
    expect(s.fs["/home/emma/notes"]).toBeUndefined();
  });
  it("simulates network only for the allowed fictional host", () => {
    const s = createShell();
    expect(execute(s, "ping server.cyberlab.local").output).toContain(
      "3 packets sent",
    );
    expect(execute(s, "ping example.com").ok).toBe(false);
    expect(execute(s, "ssh root@example.com").ok).toBe(false);
    let remote = execute(s, "ssh analyst@server.cyberlab.local").shell;
    expect(remote.machine).toBe("server");
    expect(execute(remote, "cd ~").shell.cwd).toBe("/home/analyst");
    expect(execute(remote, "ls").output).toContain("status.txt");
    remote = execute(remote, "touch remote.txt").shell;
    expect(remote.remoteFs["/home/analyst/remote.txt"]).toBeDefined();
    expect(remote.fs["/home/analyst/remote.txt"]).toBeUndefined();
    const local = execute(remote, "exit").shell;
    expect(local.cwd).toBe(s.cwd);
    expect(local.machine).toBe("cyberlab");
  });
  it("clear changes only terminal display", () => {
    const s = createShell();
    const r = execute(s, "clear");
    expect(r.clear).toBe(true);
    expect(r.shell).toBe(s);
  });
});
const walkthroughs = [
  ["pwd", "ls", "cd /cyberlab/public", "cat welcome.txt"],
  [
    "mkdir /home/emma/missions/evidence",
    "cp /cyberlab/public/report.txt /home/emma/missions/evidence",
    "mv missions/evidence/report.txt missions/evidence/case-01.txt",
    "touch /tmp/scratch.txt",
    "rm /tmp/scratch.txt",
  ],
  [
    "cd /cyberlab/vault",
    "ls -al",
    "cp .config-backup /home/emma/missions/config.txt",
    "cat /home/emma/missions/config.txt",
  ],
  ["cd /cyberlab/logs", "ls", "cat access.log"],
  [
    "ping 10.0.0.15",
    "ssh analyst@server.cyberlab.local",
    "pwd",
    "cat status.txt",
    "exit",
  ],
  ["cd /cyberlab/public", "cd ..", "cd logs", "cd ~", "ls ~/school"],
  [
    "whoami",
    "echo Day 1: lab looks safe > ~/missions/field-notes.txt",
    "echo Backup finished at 09:05 >> ~/missions/field-notes.txt",
    "cat ~/missions/field-notes.txt",
    "clear",
  ],
  [
    "cp ~/notes/commands.txt ~/notes/commands.bak",
    "echo oops > ~/notes/commands.txt",
    "cat ~/notes/commands.txt",
    "rm ~/notes/commands.txt",
    "mv ~/notes/commands.bak ~/notes/commands.txt",
    "cat ~/notes/commands.txt",
  ],
];
describe("missions and lessons stay in step with the commands", () => {
  it("has a walkthrough for every mission", () => {
    expect(walkthroughs.length).toBe(missions.length);
  });
  it("covers every command from the slides in Learn commands", () => {
    const taught = createLessons(profile).map((l) => l.command);
    for (const command of [
      "pwd",
      "ls",
      "cd",
      "paths",
      "mkdir",
      "touch",
      "cat",
      "echo",
      "cp",
      "mv",
      "rm",
      "whoami",
      "ping",
      "ssh",
      "clear",
    ])
      expect(taught).toContain(command);
  });
  it("runs every lesson example in a fresh lab", () => {
    for (const lesson of createLessons(profile)) {
      let shell = createShell();
      for (const example of lesson.examples) {
        const line = example.split(" → ")[0];
        const r = execute(shell, line);
        expect(r.ok, `${lesson.command}: ${line} → ${r.output}`).toBe(true);
        shell = r.shell;
      }
    }
  });
});
describe("mission progression and XP", () => {
  it.each(walkthroughs.map((commands, index) => ({ commands, index })))(
    "completes mission $index based on effects",
    ({ commands, index }) => {
      let s = freshState();
      s = {
        ...s,
        activeMission: index,
        sessions: { ...s.sessions, [missions[index].id]: newSession() },
      };
      for (const command of commands) {
        const r = advance(s, command);
        expect(r.result.ok, command).toBe(true);
        expect(r.success, command).not.toBeNull();
        s = r.state;
      }
      expect(s.sessions[missions[index].id].step).toBe(
        missions[index].steps.length,
      );
      expect(s.awards.length).toBe(commands.length);
    },
  );
  it("does not advance on an error or unrelated successful command", () => {
    let s = freshState();
    s = advance(s, "ls").state;
    expect(s.sessions.clue.step).toBe(0);
    s = advance(s, "pwd extra").state;
    expect(s.sessions.clue.step).toBe(0);
    expect(s.awards).toEqual([]);
  });
  it("awards a step only once across replay", () => {
    let s = advance(freshState(), "pwd").state;
    s = { ...s, sessions: { clue: newSession() } };
    s = advance(s, "pwd").state;
    expect(s.awards).toEqual(["clue:0"]);
  });
  it("persists the full mission, shell and XP through JSON serialization", () => {
    let s = freshState();
    for (const c of walkthroughs[0]) s = advance(s, c).state;
    const restored = JSON.parse(JSON.stringify(s));
    expect(restored).toEqual(s);
    expect(restored.sessions.clue.shell.cwd).toBe("/cyberlab/public");
    expect(restored.sessions.clue.step).toBe(4);
  });
});
describe("terminal shortcuts", () => {
  it("expands !! to the previous command, like bash", () => {
    expect(expandBang("!!", "pwd")).toBe("pwd");
    expect(expandBang("echo !! again", "hi")).toBe("echo hi again");
    expect(expandBang("echo '!!'", "pwd")).toBe("echo '!!'");
    expect(expandBang("echo Hello building!", "pwd")).toBe(
      "echo Hello building!",
    );
    expect(expandBang("!!", undefined)).toBeNull();
  });
});
describe("QA regressions", () => {
  const fails = (line: string) => {
    const r = execute(createShell(), line);
    expect(r.ok, `${line} → ${r.output}`).toBe(false);
    return r.output;
  };
  it("a trailing / means a folder, like a real shell", () => {
    expect(fails("echo hi > newdir/")).toContain("no folder");
    expect(fails("touch t/")).toContain("no folder");
    expect(fails("cat notes/commands.txt/")).toContain("is a file");
    expect(fails("rm notes/commands.txt/")).toContain("is a file");
    expect(fails("cp notes/commands.txt nodirx/")).toContain("no folder");
    const s = execute(createShell(), "mkdir games/").shell;
    expect(s.fs["/home/emma/games"]).toEqual({ type: "directory" });
    expect(execute(createShell(), "mv notes/commands.txt school/").ok).toBe(
      true,
    );
  });
  it(".. can't step out of a missing folder or a file", () => {
    fails("cd missing/..");
    fails("cd notes/commands.txt/..");
    fails("cat missing/../notes/commands.txt");
    expect(execute(createShell(), "cd notes/../school").ok).toBe(true);
  });
  it("rejects 2>, unquoted pipes and chains, but prints quoted symbols", () => {
    fails("echo hi 2> err.txt");
    fails("echo hi;ls");
    fails("echo a|b");
    fails("echo a && ls");
    expect(execute(createShell(), 'echo a "|" b ";"').output).toBe("a | b ;");
  });
  it("treats option-like names as unsupported options", () => {
    fails("mkdir -p a/b");
    fails("touch -a");
    expect(fails("cd -")).toContain("isn’t part of this lab");
  });
  it("explains that paths is an idea, not a command", () => {
    expect(fails("paths")).toContain("idea, not a command");
  });
  it("explains >> onto a new file and an empty file", () => {
    expect(
      execute(createShell(), "echo hi >> brand.txt").explanation,
    ).toContain("didn’t exist yet");
    const s = execute(createShell(), "touch e.txt").shell;
    expect(execute(s, "echo hi >> e.txt").explanation).toContain(
      "It was empty",
    );
  });
  it("completes after leading spaces", () => {
    expect(complete(createShell(), "  ca")).toEqual(["  cat"]);
  });
  it("whoami quiz answers stay distinct for a learner called Analyst", () => {
    for (const username of ["analyst", "root", "emma"]) {
      const options = createLessons({ displayName: username, username }).find(
        (l) => l.command === "whoami",
      )!.quiz.options;
      expect(new Set(options).size).toBe(3);
    }
  });
  it("mission hints show commands as code chips with nothing extra to copy", () => {
    for (const mission of missions)
      for (const step of mission.steps) {
        const chips = step.commandHint.match(/`[^`]+`/g) ?? [];
        expect(chips.length, step.commandHint).toBeGreaterThan(0);
        for (const chip of chips) expect(chip).not.toMatch(/[^.]\.`$/);
      }
  });
  it("Ctrl+L style clears don't enter history", () => {
    let s = advance(freshState(), "pwd").state;
    s = advanceFor(s, "clear", profile, false).state;
    expect(s.sessions.clue.history).toEqual(["pwd"]);
    expect(s.sessions.clue.lines).toEqual([]);
  });
  it("restoring the backup with cp also completes the rescue mission", () => {
    const index = missions.findIndex((m) => m.id === "rescue");
    let s = freshState();
    s = {
      ...s,
      activeMission: index,
      sessions: { ...s.sessions, rescue: newSession() },
    };
    for (const line of [
      "cp ~/notes/commands.txt ~/notes/commands.bak",
      "echo oops > ~/notes/commands.txt",
      "cat ~/notes/commands.txt",
      "rm ~/notes/commands.txt",
      "cp ~/notes/commands.bak ~/notes/commands.txt",
      "cat ~/notes/commands.txt",
    ])
      s = advance(s, line).state;
    expect(s.sessions.rescue.step).toBe(6);
  });
  it("Field notes step 3 needs the first line to survive", () => {
    const index = missions.findIndex((m) => m.id === "notes");
    let s = freshState();
    s = {
      ...s,
      activeMission: index,
      sessions: { ...s.sessions, notes: newSession() },
    };
    for (const line of [
      "whoami",
      "echo one > ~/missions/field-notes.txt",
      "echo two > ~/missions/field-notes.txt",
    ])
      s = advance(s, line).state;
    expect(s.sessions.notes.step).toBe(2);
  });
});

describe("echo newline regressions", () => {
  it("preserves blank lines and appends to unterminated text without adding a separator", () => {
    let s = createShell();
    for (const line of [
      "echo > note.txt",
      "echo >> note.txt",
      "echo hello >> note.txt",
    ])
      s = execute(s, line).shell;
    expect(execute(s, "cat note.txt").output).toBe("\n\nhello\n");
    s.fs["/home/emma/note.txt"] = { type: "file", content: "old" };
    s = execute(s, "echo new >> note.txt").shell;
    expect(execute(s, "cat note.txt").output).toBe("oldnew\n");
    s = execute(s, "echo > note.txt").shell;
    expect(execute(s, "cat note.txt").output).toBe("\n");
  });

  it("advances Field notes after a blank first line but not after losing the first note", () => {
    for (const removeFirst of [false, true]) {
      let s = freshState();
      s.activeMission = missions.findIndex((m) => m.id === "notes");
      s.sessions.notes = newSession();
      for (const line of ["whoami", "echo > ~/missions/field-notes.txt"])
        s = advance(s, line).state;
      expect(s.sessions.notes.step).toBe(2);
      if (removeFirst) s = advance(s, "rm ~/missions/field-notes.txt").state;
      s = advance(s, "echo hello >> ~/missions/field-notes.txt").state;
      expect(s.sessions.notes.step).toBe(removeFirst ? 2 : 3);
    }
  });
});
describe("files end with a newline, like real text files", () => {
  it("appends to a ready-made file on a new line", () => {
    const s = execute(
      createShell(),
      "echo my note >> notes/commands.txt",
    ).shell;
    const lines = execute(s, "cat notes/commands.txt").output.split("\n");
    expect(lines.slice(-3)).toEqual([
      "Try help for your command guide.",
      "my note",
      "",
    ]);
  });
});
