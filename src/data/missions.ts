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
          commandHint: "Try `pwd` — print working directory.",
          why: "pwd printed your address. Knowing where you are helps you make sense of relative paths.",
          check: at("pwd"),
        },
        {
          title: "Look around",
          objective: `List the contents of ${home}.`,
          hint: "A list shows names without opening or moving anything.",
          commandHint:
            "Type `ls` in your home folder, or `ls ~` from anywhere.",
          why: "ls showed the folders you can explore. It left all files in place.",
          check: at("ls", `${home}`),
        },
        {
          title: "Visit the public folder",
          objective: "Change your working directory to /cyberlab/public.",
          hint: "A path beginning with / works from any local directory.",
          commandHint: "Try `cd /cyberlab/public`",
          why: "cd changed your working directory. Notice the new prompt and the highlighted folder.",
          check: at("cd", "/cyberlab/public"),
        },
        {
          title: "Read the clue",
          objective: "Display the contents of /cyberlab/public/welcome.txt.",
          hint: "Listing a name is different from reading a file’s contents.",
          commandHint: "From the public folder, type `cat welcome.txt`",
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
          commandHint: "Try `mkdir ~/missions/evidence`",
          why: "mkdir created an empty folder. Your working directory did not change.",
          check: at("mkdir", `${home}/missions/evidence`),
        },
        {
          title: "Preserve the original",
          objective:
            "Copy /cyberlab/public/report.txt into your evidence folder as report.txt.",
          hint: "Copying lets you work on evidence without moving the original.",
          commandHint:
            "Try `cp /cyberlab/public/report.txt ~/missions/evidence/`",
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
            "Put the old path first and the new name second: `mv ~/missions/evidence/report.txt ~/missions/evidence/case-01.txt`",
          why: "mv changed the copy’s name. The original report in public remains untouched.",
          check: (b, r) =>
            at("mv", `${home}/missions/evidence/case-01.txt`)(b, r) &&
            r.source === `${home}/missions/evidence/report.txt`,
        },
        {
          title: "Make a scratch file",
          objective: "Create an empty file at /tmp/scratch.txt.",
          hint: "An empty file is different from a new folder.",
          commandHint: "Try `touch /tmp/scratch.txt`",
          why: "touch created a file with no text. You can see it appear under tmp.",
          check: at("touch", "/tmp/scratch.txt"),
        },
        {
          title: "Tidy up safely",
          objective: "Remove only /tmp/scratch.txt.",
          hint: "Check the full name first. Your evidence should stay safe.",
          commandHint: "Try `rm /tmp/scratch.txt`",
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
          commandHint: "Try `cd /cyberlab/vault`",
          why: "Your working directory is now the vault. Local commands will use this starting point.",
          check: at("cd", "/cyberlab/vault"),
        },
        {
          title: "Reveal hidden names",
          objective: "List the vault with hidden files included.",
          hint: "Names beginning with a dot are hidden from the usual list.",
          commandHint: "While in the vault, type `ls -a`",
          why: "-a revealed .config-backup. Hidden is a naming convention, not a security barrier.",
          check: (b, r) =>
            at("ls", "/cyberlab/vault")(b, r) &&
            r.args.some((a) => /^-[al]*a[al]*$/.test(a)),
        },
        {
          title: "Restore a working copy",
          objective: `Copy .config-backup from the vault to ${home}/missions/config.txt.`,
          hint: "Keep the backup; create a second file at the destination.",
          commandHint:
            "Try `cp /cyberlab/vault/.config-backup ~/missions/config.txt`",
          why: "The backup remains safe. The restored file has a new name and the same content.",
          check: (b, r) =>
            at("cp", `${home}/missions/config.txt`)(b, r) &&
            r.source === "/cyberlab/vault/.config-backup",
        },
        {
          title: "Verify the recovery",
          objective: `Read ${home}/missions/config.txt.`,
          hint: "Seeing the name alone does not tell you whether the contents are right.",
          commandHint: "Try `cat ~/missions/config.txt`",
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
          commandHint: "Try `cd /cyberlab/logs`",
          why: "You moved to the directory where this lab stores its activity record.",
          check: at("cd", "/cyberlab/logs"),
        },
        {
          title: "Inspect the list",
          objective: "List the contents of /cyberlab/logs.",
          hint: "Start with the names before reading a specific record.",
          commandHint: "In the logs directory, type `ls`",
          why: "ls revealed access.log. A .log extension often labels an activity record.",
          check: at("ls", "/cyberlab/logs"),
        },
        {
          title: "Read the timeline",
          objective: "Display /cyberlab/logs/access.log.",
          hint: "Read events in time order. Do not change the evidence.",
          commandHint: "In the logs directory, type `cat access.log`",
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
          commandHint: "Try `ping server.cyberlab.local`",
          why: "The three fictional replies represent a reachable host. No actual packets were sent.",
          check: at("ping"),
        },
        {
          title: "Open an authorized session",
          objective:
            "Connect to the fictional server using the analyst account.",
          hint: "SSH uses a username and host, separated by @.",
          commandHint: "Try `ssh analyst@server.cyberlab.local`",
          why: "Your prompt and file tree switched machines. All of this remains a browser-only simulation.",
          check: (_, r) =>
            r.ok && r.command === "ssh" && r.shell.machine === "server",
        },
        {
          title: "Locate yourself remotely",
          objective: "Print your working directory on the server.",
          hint: "The same command works on a different computer.",
          commandHint: "Try `pwd`",
          why: "You are in /home/analyst on the server. Your original local directory is waiting for your return.",
          check: (b, r) =>
            r.ok && r.command === "pwd" && b.machine === "server",
        },
        {
          title: "Read the server status",
          objective: "Read /home/analyst/status.txt on the remote machine.",
          hint: "Commands in this session act on the server’s files.",
          commandHint: "Try `cat /home/analyst/status.txt`",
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
          commandHint: "Try `exit`",
          why: "You returned to your saved local location. You now know the difference between a reachability check and a remote session.",
          check: at("exit"),
        },
      ],
    },
    {
      id: "paths",
      title: "Path explorer",
      subtitle:
        "Move around the building with shortcuts: `..`, relative paths, and `~`.",
      skills: ["cd", "..", "~", "ls"],
      steps: [
        {
          title: "Cross the building",
          objective: "Go straight to /cyberlab/public from the front door.",
          hint: "A path that starts with / gives directions from the front door, so it works from anywhere.",
          commandHint: "Try `cd /cyberlab/public`",
          why: "An absolute path took you right there. Now try the shortcuts.",
          check: at("cd", "/cyberlab/public"),
        },
        {
          title: "Step back out one door",
          objective:
            "Move to the parent folder, /cyberlab, using two dots (`..`).",
          hint: "`..` always means one door back out, wherever you are.",
          commandHint: "Try `cd ..`",
          why: ".. took you from the public room back out to the cyberlab floor.",
          check: (b, r) =>
            at("cd", "/cyberlab")(b, r) && /^\.\.\/?$/.test(r.args[0] ?? ""),
        },
        {
          title: "Walk in with a short path",
          objective:
            "Enter the logs room using a relative path (no / at the start).",
          hint: "You are already on the cyberlab floor, so you only need the room’s name.",
          commandHint: "Try `cd logs`",
          why: "A relative path starts where you stand, so a single name was enough.",
          check: (b, r) =>
            at("cd", "/cyberlab/logs")(b, r) && !r.args[0]?.startsWith("/"),
        },
        {
          title: "Teleport home",
          objective: "Jump back to your own room using the `~` shortcut.",
          hint: "`~` is the shortcut name for your home folder.",
          commandHint: "Try `cd ~` (plain `cd` works too)",
          why: "~ brought you home from across the building in one step.",
          check: (b, r) =>
            at("cd", home)(b, r) &&
            (!r.args.length || r.args[0].startsWith("~")),
        },
        {
          title: "Peek without walking",
          objective:
            "List your school cabinet using `~`, without moving there.",
          hint: "ls can look into another folder while you stay where you are.",
          commandHint: "Try `ls ~/school`",
          why: "You saw inside the school cabinet and your location stayed the same. Paths work with every command, not just cd.",
          check: (b, r) =>
            at("ls", `${home}/school`)(b, r) &&
            r.args.some((a) => a.startsWith("~")),
        },
      ],
    },
    {
      id: "notes",
      title: "Field notes",
      subtitle: "Check who you are, then write and grow an analyst’s notebook.",
      skills: ["whoami", "echo", ">", ">>", "cat", "clear"],
      steps: [
        {
          title: "Check your badge",
          objective: "Print the username you are working as.",
          hint: "Ask the computer the question “who am I?” without spaces.",
          commandHint: "Try `whoami`",
          why: `You are ${profile.username}. Analysts always check which account they are using.`,
          check: at("whoami"),
        },
        {
          title: "Start a notebook",
          objective: `Write a first note into ${home}/missions/field-notes.txt with \`echo\` and \`>\`.`,
          hint: "One arrow (`>`) points the words into a file and creates it if needed.",
          commandHint:
            "Try `echo Day 1: lab looks safe > ~/missions/field-notes.txt`",
          why: "> created the paper and wrote your note. Nothing appeared on the screen because the words went into the file.",
          check: (b, r) =>
            at("echo", `${home}/missions/field-notes.txt`)(b, r) &&
            r.redirect === ">",
        },
        {
          title: "Add another line",
          objective:
            "Add a second line to the same notebook without erasing the first.",
          hint: "Two arrows (`>>`) add to the end. One arrow would wipe the page.",
          commandHint:
            "Try `echo Backup finished at 09:05 >> ~/missions/field-notes.txt`",
          why: ">> kept your first note and added the new one underneath.",
          check: (b, r) => {
            const notes = r.shell.fs[`${home}/missions/field-notes.txt`];
            return (
              at("echo", `${home}/missions/field-notes.txt`)(b, r) &&
              r.redirect === ">>" &&
              !!r.oldContent &&
              notes?.type === "file" &&
              notes.content.includes("\n")
            );
          },
        },
        {
          title: "Read it back",
          objective: "Display your notebook to check both lines are there.",
          hint: "Reading a paper never changes it.",
          commandHint: "Try `cat ~/missions/field-notes.txt`",
          why: "Both notes are there, in the order you wrote them.",
          check: at("cat", `${home}/missions/field-notes.txt`),
        },
        {
          title: "Tidy the screen",
          objective: "Wipe the terminal screen. Your notebook stays safe.",
          hint: "There is a command that cleans the screen like a whiteboard. Ctrl+L does the same thing.",
          commandHint: "Try `clear` (or press Ctrl+L)",
          why: "The screen is clean, and your notebook is still in the file tree. clear never touches files.",
          check: at("clear"),
        },
      ],
    },
    {
      id: "rescue",
      title: "Undo an overwrite",
      subtitle:
        "Make a backup, survive a `>` accident, and restore the original note.",
      skills: ["cp", "echo >", "cat", "rm", "mv"],
      steps: [
        {
          title: "Back up first",
          objective: `Copy ${home}/notes/commands.txt to ${home}/notes/commands.bak.`,
          hint: "Good analysts make a copy before changing anything important.",
          commandHint: "Try `cp ~/notes/commands.txt ~/notes/commands.bak`",
          why: "You now have a safety copy. Keep it until you are sure everything is fine.",
          check: (b, r) =>
            at("cp", `${home}/notes/commands.bak`)(b, r) &&
            r.source === `${home}/notes/commands.txt`,
        },
        {
          title: "Oops! An overwrite",
          objective: `On purpose, overwrite ${home}/notes/commands.txt with \`echo\` and a single \`>\`.`,
          hint: "One arrow replaces everything in the file. That is exactly the accident we want to practise recovering from.",
          commandHint: "Try `echo oops > ~/notes/commands.txt`",
          why: "The old text is gone from commands.txt. On a real computer there would be no undo button.",
          check: (b, r) =>
            at("echo", `${home}/notes/commands.txt`)(b, r) &&
            r.redirect === ">",
        },
        {
          title: "See the damage",
          objective: "Read commands.txt to confirm what happened.",
          hint: "Check the file before you fix it.",
          commandHint: "Try `cat ~/notes/commands.txt`",
          why: "Only the word oops is left. Good thing you made a backup!",
          check: at("cat", `${home}/notes/commands.txt`),
        },
        {
          title: "Remove the broken note",
          objective: "Remove the damaged commands.txt (not the backup!).",
          hint: "This lab won’t move a file onto an existing name, so clear the spot first.",
          commandHint: "Try `rm ~/notes/commands.txt`",
          why: "The broken file is gone. The backup is still safe in the notes cabinet.",
          check: at("rm", `${home}/notes/commands.txt`),
        },
        {
          title: "Restore the backup",
          objective:
            "Put the backup back as commands.txt (rename it with `mv`, or copy it with `cp`).",
          hint: "Renaming is a move: the same paper gets its old name back.",
          commandHint: "Try `mv ~/notes/commands.bak ~/notes/commands.txt`",
          why: "commands.txt has its original words back. (mv moved the backup; cp would have kept a spare copy too.)",
          check: (b, r) =>
            (at("mv", `${home}/notes/commands.txt`)(b, r) ||
              at("cp", `${home}/notes/commands.txt`)(b, r)) &&
            r.source === `${home}/notes/commands.bak`,
        },
        {
          title: "Verify the rescue",
          objective: "Read commands.txt once more.",
          hint: "Always check that a fix really worked.",
          commandHint: "Try `cat ~/notes/commands.txt`",
          why: "The original words are back. Backup first, and think twice before using a single >.",
          check: at("cat", `${home}/notes/commands.txt`),
        },
      ],
    },
  ];
}
