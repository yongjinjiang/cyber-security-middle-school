import { learnerHome, type UserProfile } from "../profile/profile";
export type Entry = { type: "directory" } | { type: "file"; content: string };
export type FileSystem = Record<string, Entry>;
export type Machine = "cyberlab" | "server";
export interface ShellState {
  fs: FileSystem;
  remoteFs: FileSystem;
  cwd: string;
  localCwd: string;
  machine: Machine;
}
export function parent(path: string): string {
  return path.slice(0, path.lastIndexOf("/")) || "/";
}
export function basename(path: string): string {
  return path.split("/").pop() || "/";
}
export function resolvePath(
  cwd: string,
  input: string,
  homePath: string,
): string {
  const expanded =
    input === "~" || input.startsWith("~/") ? homePath + input.slice(1) : input;
  const parts: string[] = [];
  for (const part of (expanded.startsWith("/")
    ? expanded
    : cwd + "/" + expanded
  ).split("/")) {
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
  }
  return "/" + parts.join("/");
}
export function children(fs: FileSystem, path: string): string[] {
  return Object.keys(fs)
    .filter((p) => p !== "/" && parent(p) === path)
    .sort((a, b) => a.localeCompare(b));
}
export function activeFs(shell: ShellState): FileSystem {
  return shell.machine === "server" ? shell.remoteFs : shell.fs;
}
export function createShell(profile: UserProfile): ShellState {
  const home = learnerHome(profile);
  const fs: FileSystem = Object.create(null);
  for (const path of [
    "/",
    "/home",
    home,
    home + "/notes",
    home + "/school",
    home + "/missions",
    "/cyberlab",
    "/cyberlab/public",
    "/cyberlab/logs",
    "/cyberlab/vault",
    "/tmp",
  ])
    fs[path] = { type: "directory" };
  const files: Record<string, string> = {
    [home + "/notes/commands.txt"]:
      "A command is an instruction.\npwd shows where you are.\nls lists what is here.\ncd changes where you are.\nTry help for your command guide.",
    [home + "/school/cybersecurity.txt"]:
      "Cybersecurity means helping keep computers and information safe.\nExplore only systems you own or have permission to use.",
    "/cyberlab/public/welcome.txt": `Welcome, Junior Analyst ${profile.displayName}!\nThe recovery code is ORBIT.\nYour mission: explore, understand, and help CyberLab.`,
    "/cyberlab/public/report.txt":
      "Evidence report: the lab backup completed at 09:00.\nKeep the original safe and organize a copy.",
    "/cyberlab/vault/.config-backup":
      "LAB_NAME=CyberLab\nSAFE_MODE=true\nRECOVERY_CODE=ORBIT",
    "/cyberlab/logs/access.log":
      "09:00 analyst signed in with permission\n09:05 backup completed\n09:10 server health check: OK\nNo suspicious activity found in this fictional log.",
  };
  // Like real text files, each line (including the last) ends with a newline.
  for (const [path, content] of Object.entries(files))
    fs[path] = { type: "file", content: content + "\n" };
  return {
    fs,
    remoteFs: {
      "/": { type: "directory" },
      "/home": { type: "directory" },
      "/home/analyst": { type: "directory" },
      "/home/analyst/status.txt": {
        type: "file",
        content:
          "CyberLab training server\nAll systems healthy.\nThis is a separate, simulated computer.\n",
      },
    },
    cwd: home,
    localCwd: home,
    machine: "cyberlab",
  };
}
