import { learnerHome, type UserProfile } from "../profile/profile";
import type { CommandResult } from "../engine/commandExecutor";
import { type ShellState } from "../engine/filesystem";
export interface Step {
  title: string;
  objective: string;
  hint: string;
  commandHint: string;
  why: string;
  check: (before: ShellState, result: CommandResult) => boolean;
}
export interface Mission {
  id: string;
  title: string;
  subtitle: string;
  skills: string[];
  steps: Step[];
}
const at =
  (command: string, target?: string) => (_: ShellState, r: CommandResult) =>
    r.ok &&
    r.command === command &&
    r.shell.machine === "cyberlab" &&
    (!target || r.target === target);
export function createMissions(profile: UserProfile): Mission[] {
  const home = learnerHome(profile);
  return [
    {
      id: "clue",
      title: "Find the hidden clue",
      subtitle: "Get your bearings and uncover CyberLab’s welcome message.",
      skills: ["pwd", "ls", "cd", "cat"],
      steps: [
        {
          title: "Locate yourself",
          objective: "Find the full path of your current working directory.",
          hint: "You need to read your location, not change it.",
          commandHint: "Try pwd — print working directory.",
          why: "pwd printed your address. Knowing where you are helps you make sense of relative paths.",
          check: at("pwd"),
        },
        {
          title: "Look around",
          objective: `List the contents of ${home}.`,
          hint: "A list shows names without opening or moving anything.",
          commandHint: `Use ls in ${home}, or give ls that path.`,
          why: "ls showed the folders you can explore. It left all files in place.",
          check: at("ls", `${home}`),
        },
        {
          title: "Visit the public folder",
          objective: "Change your working directory to /cyberlab/public.",
          hint: "A path beginning with / works from any local directory.",
          commandHint: "Try cd /cyberlab/public.",
          why: "cd changed your working directory. Notice the new prompt and the highlighted folder.",
          check: at("cd", "/cyberlab/public"),
        },
        {
          title: "Read the clue",
          objective: "Display the contents of /cyberlab/public/welcome.txt.",
          hint: "Listing a name is different from reading a file’s contents.",
          commandHint: "Use cat welcome.txt from the public folder.",
          why: "cat read the file without changing it. ORBIT is the recovery code. First mission complete!",
          check: at("cat", "/cyberlab/public/welcome.txt"),
        },
      ],
    },
    {
      id: "evidence",
      title: "Organize evidence",
      subtitle:
        "Keep the original report safe while organizing a working copy.",
      skills: ["mkdir", "cp", "mv", "touch", "rm"],
      steps: [
        {
          title: "Make an evidence folder",
          objective: `Create ${home}/missions/evidence.`,
          hint: "Create a container before putting evidence inside it.",
          commandHint: `Use mkdir ${home}/missions/evidence.`,
          why: "mkdir created an empty folder. Your working directory did not change.",
          check: at("mkdir", `${home}/missions/evidence`),
        },
        {
          title: "Preserve the original",
          objective:
            "Copy /cyberlab/public/report.txt into your evidence folder as report.txt.",
          hint: "Copying lets you work on evidence without moving the original.",
          commandHint: `Use cp /cyberlab/public/report.txt ${home}/missions/evidence/.`,
          why: "cp made a second file with the same content. The original report is still in public.",
          check: (b, r) =>
            at("cp", `${home}/missions/evidence/report.txt`)(b, r) &&
            r.source === "/cyberlab/public/report.txt",
        },
        {
          title: "Give the copy a clear name",
          objective: "Rename the evidence copy from report.txt to case-01.txt.",
          hint: "Renaming changes a path, without making another copy.",
          commandHint:
            "Use mv with the report.txt path first and the case-01.txt path second.",
          why: "mv changed the copy’s name. The original report in public remains untouched.",
          check: (b, r) =>
            at("mv", `${home}/missions/evidence/case-01.txt`)(b, r) &&
            r.source === `${home}/missions/evidence/report.txt`,
        },
        {
          title: "Make a scratch file",
          objective: "Create an empty file at /tmp/scratch.txt.",
          hint: "An empty file is different from a new folder.",
          commandHint: "Try touch /tmp/scratch.txt.",
          why: "touch created a file with no text. You can see it appear under tmp.",
          check: at("touch", "/tmp/scratch.txt"),
        },
        {
          title: "Tidy up safely",
          objective: "Remove only /tmp/scratch.txt.",
          hint: "Check the full name first. Your evidence should stay safe.",
          commandHint: "Try rm /tmp/scratch.txt.",
          why: "rm removed the scratch file. The evidence and original report are still there.",
          check: at("rm", "/tmp/scratch.txt"),
        },
      ],
    },
    {
      id: "recovery",
      title: "Recover the configuration",
      subtitle: "Discover a hidden backup and restore a readable working copy.",
      skills: ["cd", "ls", "cp", "cat"],
      steps: [
        {
          title: "Enter the vault",
          objective: "Move to /cyberlab/vault.",
          hint: "Use the complete path to avoid depending on where you started.",
          commandHint: "Try cd /cyberlab/vault.",
          why: "Your working directory is now the vault. Local commands will use this starting point.",
          check: at("cd", "/cyberlab/vault"),
        },
        {
          title: "Reveal hidden names",
          objective: "List the vault with hidden files included.",
          hint: "Names beginning with a dot are hidden from the usual list.",
          commandHint: "Try ls -a while in the vault.",
          why: "-a revealed .config-backup. Hidden is a naming convention, not a security barrier.",
          check: (b, r) =>
            at("ls", "/cyberlab/vault")(b, r) &&
            r.args.some((a) => /^-[al]*a[al]*$/.test(a)),
        },
        {
          title: "Restore a working copy",
          objective: `Copy .config-backup from the vault to ${home}/missions/config.txt.`,
          hint: "Keep the backup; create a second file at the destination.",
          commandHint: `Use cp /cyberlab/vault/.config-backup ${home}/missions/config.txt.`,
          why: "The backup remains safe. The restored file has a new name and the same content.",
          check: (b, r) =>
            at("cp", `${home}/missions/config.txt`)(b, r) &&
            r.source === "/cyberlab/vault/.config-backup",
        },
        {
          title: "Verify the recovery",
          objective: `Read ${home}/missions/config.txt.`,
          hint: "Seeing the name alone does not tell you whether the contents are right.",
          commandHint: `Try cat ${home}/missions/config.txt.`,
          why: "The restored text includes SAFE_MODE=true and the ORBIT code. Reading verified the copy.",
          check: at("cat", `${home}/missions/config.txt`),
        },
      ],
    },
    {
      id: "logs",
      title: "Investigate the logs",
      subtitle:
        "Read a fictional activity record and understand what happened.",
      skills: ["cd", "ls", "cat"],
      steps: [
        {
          title: "Find the log room",
          objective: "Change directory to /cyberlab/logs.",
          hint: "Folders group related files; logs are records of events.",
          commandHint: "Try cd /cyberlab/logs.",
          why: "You moved to the directory where this lab stores its activity record.",
          check: at("cd", "/cyberlab/logs"),
        },
        {
          title: "Inspect the list",
          objective: "List the contents of /cyberlab/logs.",
          hint: "Start with the names before reading a specific record.",
          commandHint: "Use ls in the logs directory.",
          why: "ls revealed access.log. A .log extension often labels an activity record.",
          check: at("ls", "/cyberlab/logs"),
        },
        {
          title: "Read the timeline",
          objective: "Display /cyberlab/logs/access.log.",
          hint: "Read events in time order. Do not change the evidence.",
          commandHint: "Use cat access.log from the logs directory.",
          why: "The record shows an authorized sign-in, a backup, and a healthy server. Reading left the evidence intact.",
          check: at("cat", "/cyberlab/logs/access.log"),
        },
      ],
    },
    {
      id: "network",
      title: "Network basics",
      subtitle:
        "Check a fictional server, visit it with permission, and come home.",
      skills: ["ping", "ssh", "pwd", "cat"],
      steps: [
        {
          title: "Check the connection",
          objective: "Ping the fictional server at server.cyberlab.local.",
          hint: "A reply tells you about reachability. It does not sign you in.",
          commandHint: "Try ping server.cyberlab.local.",
          why: "The three fictional replies represent a reachable host. No actual packets were sent.",
          check: at("ping"),
        },
        {
          title: "Open an authorized session",
          objective:
            "Connect to the fictional server using the analyst account.",
          hint: "SSH uses a username and host, separated by @.",
          commandHint: "Try ssh analyst@server.cyberlab.local.",
          why: "Your prompt and file tree switched machines. All of this remains a browser-only simulation.",
          check: (_, r) =>
            r.ok && r.command === "ssh" && r.shell.machine === "server",
        },
        {
          title: "Locate yourself remotely",
          objective: "Print your working directory on the server.",
          hint: "The same command works on a different computer.",
          commandHint: "Try pwd.",
          why: "You are in /home/analyst on the server. Your original local directory is waiting for your return.",
          check: (b, r) =>
            r.ok && r.command === "pwd" && b.machine === "server",
        },
        {
          title: "Read the server status",
          objective: "Read /home/analyst/status.txt on the remote machine.",
          hint: "Commands in this session act on the server’s files.",
          commandHint: "Try cat /home/analyst/status.txt.",
          why: "You read a remote file. Your local files were not involved.",
          check: (b, r) =>
            r.ok &&
            r.command === "cat" &&
            b.machine === "server" &&
            r.target === "/home/analyst/status.txt",
        },
        {
          title: "Return to the lab",
          objective: "Close the simulated remote session.",
          hint: "Ending a session does not delete the remote computer.",
          commandHint: "Try exit.",
          why: "You returned to your saved local location. You now know the difference between a reachability check and a remote session.",
          check: at("exit"),
        },
      ],
    },
  ];
}
