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
    expect(write("cat file1").output).toBe("hello");
    write("echo hello1>file1");
    expect(write("cat file1").output).toBe("hello1");
    expect(write("echo he>>file1").oldContent).toBe("hello1");
    expect(write("cat file1").output).toBe("hello1\nhe");
    write("echo 'a > b' >> new.txt");
    expect(s.fs["/home/emma/new.txt"]).toEqual({
      type: "file",
      content: "a > b",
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
];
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
