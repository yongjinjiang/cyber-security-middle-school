import { learnerHome, type UserProfile } from "../profile/profile";
import { commands } from "../data/commands";
import {
  activeFs,
  basename,
  children,
  parent,
  resolvePath,
  type ShellState,
} from "./filesystem";
import { parseCommand, splitRedirect } from "./commandParser";
export interface CommandResult {
  shell: ShellState;
  command: string;
  args: string[];
  ok: boolean;
  output: string;
  explanation: string;
  changed: string[];
  removed: string[];
  target?: string;
  source?: string;
  clear?: boolean;
  /** Set when echo wrote into a file with > or >>. */
  redirect?: ">" | ">>";
  /** The file's text before that write; undefined if the file is new. */
  oldContent?: string;
}
export function execute(
  shell: ShellState,
  line: string,
  profile: UserProfile,
): CommandResult {
  const result: CommandResult = {
    shell,
    command: "",
    args: [],
    ok: false,
    output: "",
    explanation: "",
    changed: [],
    removed: [],
  };
  try {
    const { command: commandLine, redirect } = splitRedirect(line);
    const [command = "", ...args] = parseCommand(commandLine);
    result.command = command;
    result.args = args;
    if (redirect && command !== "echo")
      throw new Error(
        "In this lab, > and >> work with echo only. Try: echo hello > note.txt",
      );
    if (!command) return { ...result, ok: true };
    const fs = activeFs(shell);
    const nextFs = { ...fs };
    const exact = (n: number) => {
      if (args.length !== n)
        throw new Error(
          `This command needs ${n === 0 ? "no arguments" : n + " argument" + (n === 1 ? "" : "s")}. Try: ` +
            (commands.find((c) => c[0] === command)?.[1] || command),
        );
    };
    const home =
      shell.machine === "server" ? "/home/analyst" : learnerHome(profile);
    // newFolder: mkdir may name a folder that doesn't exist yet with a trailing /.
    const path = (arg: string, newFolder = false) => {
      if (!arg) throw new Error("A file or directory name cannot be empty.");
      if (arg === "-")
        throw new Error(
          `${command} - isn’t part of this lab. Use a name or a path instead.`,
        );
      if (arg.startsWith("-"))
        throw new Error(
          `Options like ${arg} are not part of this lab for ${command}. Give a name instead.`,
        );
      // Walk the path so .. can't step back out of a missing folder or a file.
      const tilde = arg === "~" || arg.startsWith("~/");
      let at = arg.startsWith("/") ? "/" : tilde ? home : shell.cwd;
      for (const part of (tilde ? arg.slice(1) : arg).split("/")) {
        if (part === "..") {
          if (fs[at]?.type !== "directory")
            throw new Error(
              `There is no folder at ${at}, so .. can’t step out of it.`,
            );
          at = parent(at);
        } else if (part && part !== ".")
          at = at === "/" ? "/" + part : at + "/" + part;
      }
      const p = resolvePath(shell.cwd, arg, home);
      // A trailing / means "this is a folder", like in a real shell.
      if (arg.length > 1 && arg.endsWith("/") && fs[p]?.type !== "directory") {
        if (fs[p])
          throw new Error(
            `${arg} ends with /, which means a folder, but ${p} is a file.`,
          );
        if (!newFolder)
          throw new Error(
            `${arg} means a folder, but there is no folder at ${p}.`,
          );
      }
      return p;
    };
    const exists = (p: string) => {
      if (!fs[p])
        throw new Error(`No file or directory at ${p}. Use ls to look around.`);
      return fs[p];
    };
    const file = (p: string) => {
      const entry = exists(p);
      if (entry.type !== "file")
        throw new Error(`${p} is a directory. This command needs a file.`);
      return entry;
    };
    const writable = (p: string) => {
      if (exists(parent(p)).type !== "directory")
        throw new Error("The parent must be a directory.");
    };
    const commit = () => {
      result.shell = {
        ...shell,
        [shell.machine === "server" ? "remoteFs" : "fs"]: nextFs,
      };
    };
    const target = (newFolder = false) => {
      result.target = path(args[0], newFolder);
      return result.target;
    };
    switch (command) {
      case "pwd":
        exact(0);
        result.output = shell.cwd;
        result.explanation =
          "pwd prints your working directory: your current location. It does not move you or change files.";
        break;
      case "ls": {
        const flags = args.filter((a) => a.startsWith("-"));
        const paths = args.filter((a) => !a.startsWith("-"));
        if (paths.length > 1 || flags.some((f) => !/^-[al]+$/.test(f)))
          throw new Error(
            "Try ls, ls -a, ls -l, or ls -al [path]. Only -a and -l are supported.",
          );
        const p = paths.length ? path(paths[0]) : shell.cwd;
        result.target = p;
        const entry = exists(p);
        const items =
          entry.type === "file"
            ? [p]
            : children(fs, p).filter(
                (c) =>
                  flags.some((f) => f.includes("a")) ||
                  !basename(c).startsWith("."),
              );
        result.output =
          items
            .map(
              (c) =>
                (flags.some((f) => f.includes("l"))
                  ? `${fs[c].type === "directory" ? "drwxr-xr-x" : "-rw-r--r--"}  ${shell.machine === "server" ? "analyst" : profile.username}  `
                  : "") +
                basename(c) +
                (fs[c].type === "directory" ? "/" : ""),
            )
            .join("\n") || "(This directory is empty.)";
        result.explanation =
          "ls lists names without changing anything." +
          (flags.some((f) => f.includes("a"))
            ? " The -a option also reveals names beginning with a dot."
            : "") +
          (flags.some((f) => f.includes("l"))
            ? " The -l option adds simulated details; d marks a directory."
            : "");
        break;
      }
      case "cd": {
        if (args.length > 1) throw new Error("Try: cd directory");
        const p = args.length
          ? target()
          : shell.machine === "server"
            ? "/home/analyst"
            : learnerHome(profile);
        if (exists(p).type !== "directory")
          throw new Error("You can only cd into a directory, not a file.");
        result.target = p;
        result.shell = { ...shell, cwd: p };
        result.explanation = `cd changed your location from ${shell.cwd} to ${p}. Your files stayed in place.`;
        break;
      }
      case "mkdir": {
        exact(1);
        const p = target(true);
        writable(p);
        if (fs[p])
          throw new Error(
            "That name already exists. Choose a new directory name.",
          );
        nextFs[p] = { type: "directory" };
        result.changed = [p];
        commit();
        result.explanation = `mkdir created the directory ${p}. Creating a folder does not move you into it.`;
        break;
      }
      case "touch": {
        exact(1);
        const p = target();
        writable(p);
        if (fs[p]?.type === "directory")
          throw new Error(
            "That name belongs to a directory. Choose a file name.",
          );
        if (!fs[p]) {
          nextFs[p] = { type: "file", content: "" };
          result.changed = [p];
          commit();
        }
        result.explanation = fs[p]
          ? "touch kept the existing file and its contents. Real Linux also updates its timestamp; this simulator does not track timestamps."
          : `touch created an empty file at ${p}. Empty means it has no text yet.`;
        break;
      }
      case "cat": {
        exact(1);
        const p = target();
        result.output = file(p).content || "(Empty file — no text yet.)";
        result.explanation = `cat displayed the contents of ${p}. Reading a file does not change it.`;
        break;
      }
      case "cp":
      case "mv": {
        exact(2);
        const src = path(args[0]);
        const source = exists(src);
        let dest = path(args[1]);
        if (fs[dest]?.type === "directory")
          dest = resolvePath(dest, basename(src), learnerHome(profile));
        result.source = src;
        result.target = dest;
        if (command === "cp" && source.type === "directory")
          throw new Error(
            "This simulator copies files only. Choose a file with ls.",
          );
        if (src === dest)
          throw new Error(
            "Source and destination are the same. Choose a new name or location.",
          );
        if (
          src === "/" ||
          (command === "mv" &&
            (shell.cwd === src || shell.cwd.startsWith(src + "/")))
        )
          throw new Error(
            "Move out of this directory before moving it. The root directory stays in place.",
          );
        if (dest.startsWith(src + "/"))
          throw new Error("A directory cannot be moved inside itself.");
        writable(dest);
        if (fs[dest])
          throw new Error(
            "The destination already exists. This simulator protects existing files; choose another name.",
          );
        for (const key of Object.keys(fs).filter(
          (p) => p === src || p.startsWith(src + "/"),
        )) {
          const to = dest + key.slice(src.length);
          nextFs[to] = { ...fs[key] };
          result.changed.push(to);
          if (command === "mv") {
            delete nextFs[key];
            result.removed.push(key);
          }
        }
        commit();
        result.explanation =
          command === "cp"
            ? `cp created a second file at ${dest}. The original at ${src} still exists; your location did not change.`
            : `mv moved ${src} to ${dest}. There is still one item; its old path is gone.`;
        break;
      }
      case "rm": {
        exact(1);
        const p = target();
        file(p);
        delete nextFs[p];
        result.removed = [p];
        commit();
        result.explanation = `rm removed ${p} from this virtual machine. On real Linux, rm usually skips the trash. Check names carefully.`;
        break;
      }
      case "ping":
        exact(1);
        if (!["server.cyberlab.local", "10.0.0.15"].includes(args[0]))
          throw new Error(
            "Use the fictional host server.cyberlab.local or 10.0.0.15. This lab never contacts real computers.",
          );
        result.output =
          "SIMULATED PING server.cyberlab.local (10.0.0.15)\n64 bytes from 10.0.0.15: time=12 ms\n64 bytes from 10.0.0.15: time=10 ms\n64 bytes from 10.0.0.15: time=11 ms\n3 packets sent, 3 replies received (simulation)";
        result.explanation =
          "ping models sending a small message and waiting for a reply. A reply suggests the host is reachable; it does not prove every service works. No network request was made.";
        break;
      case "ssh":
        exact(1);
        if (args[0] !== "analyst@server.cyberlab.local")
          throw new Error(
            "Try ssh analyst@server.cyberlab.local — only this fictional, authorized training account exists.",
          );
        if (shell.machine === "server")
          throw new Error(
            "You are already on the training server. Type exit to return.",
          );
        result.shell = {
          ...shell,
          machine: "server",
          cwd: "/home/analyst",
          localCwd: shell.cwd,
        };
        result.output =
          "SIMULATED secure session opened.\nWelcome, analyst. Type ls to explore, or exit to return.\nNo real SSH connection was made.";
        result.explanation =
          "SSH means Secure Shell. A real SSH session securely opens a command line on another computer with permission. Your prompt and file tree now show our separate fictional server.";
        break;
      case "exit":
        exact(0);
        if (shell.machine !== "server")
          throw new Error(
            "You are in the local lab. Use ssh to visit the fictional server first.",
          );
        result.shell = { ...shell, machine: "cyberlab", cwd: shell.localCwd };
        result.output = "Simulation ended. Back in your local CyberLab.";
        result.explanation =
          "exit closed the fictional remote session and restored your local working directory.";
        break;
      case "clear":
        exact(0);
        result.clear = true;
        result.explanation =
          "clear tidied the terminal display. Your files, location, and progress did not change.";
        break;
      case "help":
        exact(0);
        result.output = commands.map((c) => `${c[1]}\n  ${c[2]}`).join("\n\n");
        result.explanation =
          "Arguments tell a command what to act on. Options such as -a change how it behaves. This is a limited teaching shell, not all of Linux.";
        break;
      case "whoami":
        exact(0);
        result.output =
          shell.machine === "server" ? "analyst" : profile.username;
        result.explanation =
          "whoami displays the username on the current simulated computer.";
        break;
      case "echo": {
        const text = args.join(" ");
        if (!redirect) {
          result.output = text;
          result.explanation =
            "echo prints its arguments as text. Add > file to write them into a file instead.";
          break;
        }
        const p = path(redirect.target);
        result.target = p;
        writable(p);
        const old = fs[p];
        if (old?.type === "directory")
          throw new Error(
            `${p} is a directory. Write into a file name instead.`,
          );
        result.redirect = redirect.mode;
        result.oldContent = old?.content;
        nextFs[p] = {
          type: "file",
          content:
            redirect.mode === ">>" && old?.content
              ? old.content + "\n" + text
              : text,
        };
        result.changed = [p];
        commit();
        result.explanation =
          redirect.mode === ">>"
            ? old?.content
              ? `>> added “${text}” as a new line at the end of ${p}. The old lines stayed.`
              : old
                ? `>> wrote “${text}” into ${p}. It was empty, so this is its first line.`
                : `>> created ${p} (it didn’t exist yet) and wrote “${text}” into it.`
            : old
              ? `> replaced everything in ${p} with “${text}”. The old text is gone! Use >> to add instead.`
              : `> created ${p} and wrote “${text}” into it. Nothing was printed on the screen.`;
        break;
      }
      case "paths":
        throw new Error(
          "paths is an idea, not a command. Try cd ~, cd .., or cd /.",
        );
      default:
        throw new Error(
          `Command “${command}” is not in this lab. Type help to see the supported commands.`,
        );
    }
    return { ...result, ok: true };
  } catch (error) {
    return {
      ...result,
      shell,
      changed: [],
      removed: [],
      output:
        error instanceof Error
          ? error.message
          : "Something went wrong. Try help.",
      explanation:
        "Nothing changed. Read the message, check your current directory with pwd, and try again.",
    };
  }
}
export function complete(
  shell: ShellState,
  line: string,
  profile: UserProfile,
): string[] {
  // Keep leading spaces so "  ca" still completes the command name.
  const lead = line.match(/^\s*/)![0];
  const pieces = line.slice(lead.length).split(/\s+/);
  const last = pieces.pop() || "";
  if (!pieces.length)
    return commands
      .map((c) => c[0])
      .filter((c) => c.startsWith(last))
      .map((c) => lead + c);
  if (line.includes('"') || line.includes("'")) return [];
  const slash = last.lastIndexOf("/");
  const prefix = slash >= 0 ? last.slice(0, slash + 1) : "";
  const fragment = last.slice(slash + 1);
  const fs = activeFs(shell);
  const directory = resolvePath(
    shell.cwd,
    prefix || ".",
    shell.machine === "server" ? "/home/analyst" : learnerHome(profile),
  );
  return children(fs, directory)
    .filter(
      (p) =>
        basename(p).startsWith(fragment) &&
        (pieces[0] !== "cd" || fs[p].type === "directory"),
    )
    .map((p) => {
      const name =
        prefix + basename(p) + (fs[p].type === "directory" ? "/" : "");
      return (
        lead +
        pieces.join(" ") +
        " " +
        (/\s/.test(name) ? JSON.stringify(name) : name)
      );
    });
}
