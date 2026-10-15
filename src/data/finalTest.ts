import { learnerHome, type UserProfile } from "../profile/profile";

// Keep this version stable when editing prose. Change it when questions or
// answer meanings change, so an old paper is never graded against a new key.
export const FINAL_TEST_BANK = "commands-v1";
export const FINAL_TEST_DURATION = 30 * 60 * 1000;
export interface TestQuestion {
  id: string;
  topic: string;
  prompt: string;
  context?: string;
  options: readonly string[];
  answer: number;
  why: string;
  commands: readonly string[];
}

export function createFinalTest(profile: UserProfile): TestQuestion[] {
  const home = learnerHome(profile);
  return [
    {
      id: "location", topic: "Finding your way", commands: ["pwd"],
      prompt: "Which command shows your current working directory?",
      options: ["`pwd`", "`ls`", "`whoami`", "`mkdir here`"], answer: 0,
      why: "`pwd` prints your current path without moving you or changing files.",
    },
    {
      id: "hidden", topic: "Looking around", commands: ["ls"],
      prompt: "Which command includes names beginning with a dot in the vault?",
      options: ["`ls /cyberlab/vault`", "`ls -a /cyberlab/vault`", "`pwd`", "`cat /cyberlab/vault`"], answer: 1,
      why: "`ls -a` includes hidden names such as `.config-backup`. A dot hides a name from a normal listing; it does not encrypt it.",
    },
    {
      id: "details", topic: "Reading a listing", commands: ["ls"],
      prompt: "What does `ls -l .` show in this simulator?",
      options: ["Only hidden files", "The contents of every file", "Names with simulated details, in the current folder", "A new folder named dot"], answer: 2,
      why: "`-l` adds illustrative details. `.` means the current directory. This simulator does not model real permissions or timestamps.",
    },
    {
      id: "parent", topic: "Paths", commands: ["cd"],
      prompt: "You are in your notes folder. Where will `cd ..` take you?",
      context: `Current directory: ${home}/notes`,
      options: ["`/`", "`/cyberlab`", `\`${home}/notes/notes\``, `\`${home}\``], answer: 3,
      why: `\`..\` means the parent directory. The parent of \`${home}/notes\` is \`${home}\`.`,
    },
    {
      id: "home", topic: "Paths", commands: ["cd"],
      prompt: "From `/cyberlab`, which command returns to your own home folder?",
      options: ["`cd ~`", "`cd /`", "`cd ..`", "`pwd`"], answer: 0,
      why: `\`~\` means your home folder, \`${home}\`. By contrast, \`/\` means the root of the whole filesystem.`,
    },
    {
      id: "directory", topic: "Creating things", commands: ["mkdir"],
      prompt: "Which command creates one folder named school notes in your current folder?",
      options: ["`touch school-notes`", '`mkdir "school notes"`', '`cd "school notes"`', '`cat "school notes"`'], answer: 1,
      why: "`mkdir` creates a directory. Quotes keep a name containing spaces together as one argument. Creating a folder does not move you into it.",
    },
    {
      id: "touch", topic: "Creating things", commands: ["touch"],
      prompt: "A file already contains the word hello. What happens after `touch note.txt`?",
      context: "note.txt already exists and contains: hello",
      options: ["The file is deleted", "The text is erased", "The file and its text are kept", "Your working directory changes"], answer: 2,
      why: "`touch` creates an empty file only when it does not exist. Existing content stays. This lab does not track timestamps.",
    },
    {
      id: "read", topic: "Reading files", commands: ["cat"],
      prompt: "Which command reads the text of the welcome file from any local directory?",
      options: ["`ls /cyberlab/public`", "`cd /cyberlab/public/welcome.txt`", "`pwd`", "`cat /cyberlab/public/welcome.txt`"], answer: 3,
      why: "`cat` displays file text. An absolute path starts with `/`, so it works regardless of your current local directory.",
    },
    {
      id: "echo", topic: "Text output", commands: ["echo"],
      prompt: "What does `echo hello` do?",
      options: ["Prints hello in the terminal", "Creates a file named hello", "Renames your current folder", "Connects to a server"], answer: 0,
      why: "Without redirection, `echo` prints its text in the terminal and changes no files.",
    },
    {
      id: "replace", topic: "Writing text", commands: ["echo"],
      prompt: "What text is in note.txt after these two commands, run one at a time?",
      context: "echo first > note.txt\necho second > note.txt",
      options: ["first", "second", "first, then second on a new line", "The file is empty"], answer: 1,
      why: "`>` replaces the file's previous text. After the second command, only second remains, followed by a newline.",
    },
    {
      id: "append", topic: "Writing text", commands: ["echo"],
      prompt: "Which command adds second as a new last line and keeps the first line?",
      context: "note.txt already contains: first",
      options: ["`echo second > note.txt`", "`touch note.txt`", "`echo second >> note.txt`", "`cat note.txt`"], answer: 2,
      why: "`>>` appends text. `>` would replace the text already in the file.",
    },
    {
      id: "copy", topic: "Organizing files", commands: ["cp"],
      prompt: "report.txt exists, but backup.txt does not. What does this command do?",
      context: "cp report.txt backup.txt",
      options: ["Deletes report.txt", "Moves report.txt to a new name", "Creates an empty backup.txt", "Creates a copy; report.txt stays too"], answer: 3,
      why: "`cp` copies the file's contents and keeps the original. In this simulator, it refuses to overwrite an existing destination.",
    },
    {
      id: "move", topic: "Organizing files", commands: ["mv"],
      prompt: "old.txt exists, but new.txt does not. What happens after `mv old.txt new.txt`?",
      options: ["The file is renamed; old.txt is gone and new.txt has its text", "Both names keep a copy", "The text is erased", "Your current directory changes"], answer: 0,
      why: "`mv` moves or renames a file or directory. The source no longer exists at its old path.",
    },
    {
      id: "remove", topic: "Removing a file", commands: ["rm"],
      prompt: "What does `rm draft.txt` do when draft.txt is a file in this lab?",
      options: ["Reads its text", "Removes that one simulated file", "Removes your real computer's files", "Removes the folder and everything in it"], answer: 1,
      why: "`rm file` removes one virtual file. This lab does not support recursive removal and never touches your real files.",
    },
    {
      id: "identity", topic: "Your simulated user", commands: ["whoami"],
      prompt: "Which command shows your username on the current simulated computer?",
      options: ["`pwd`", "`ls -l`", "`whoami`", "`echo username`"], answer: 2,
      why: "`whoami` prints your simulated username. On the training server, it prints analyst.",
    },
    {
      id: "ping", topic: "Network simulation", commands: ["ping"],
      prompt: "What happens when you run `ping server.cyberlab.local` in this app?",
      options: ["A real internet scan begins", "You enter the server", "A file is downloaded", "Three fictional network-check replies appear"], answer: 3,
      why: "`ping` prints three predetermined replies here. The app does not send real network traffic.",
    },
    {
      id: "ssh", topic: "Network simulation", commands: ["ssh"],
      prompt: "What does this command do in the app?",
      context: "ssh analyst@server.cyberlab.local",
      options: ["Switches to a separate fictional server filesystem", "Copies all local files to the server", "Scans the internet", "Deletes your local work"], answer: 0,
      why: "`ssh` enters the fictional training server as analyst. Local files stay in your local CyberLab. No real connection is made.",
    },
    {
      id: "exit", topic: "Returning to the lab", commands: ["exit"],
      prompt: "While on the fictional server, which command restores your previous local directory?",
      options: ["`cd ~`", "`exit`", "`clear`", "`help`"], answer: 1,
      why: "`exit` leaves the simulated server and returns to your saved local directory. `cd ~` on the server stays on the server.",
    },
    {
      id: "clear", topic: "A tidy terminal", commands: ["clear"],
      prompt: "What changes when you run `clear`?",
      options: ["Your files are deleted", "Your answers and XP reset", "The terminal display is cleared; files and location stay", "You leave the server"], answer: 2,
      why: "`clear` tidies terminal output. It does not delete files, change your location, or reset progress.",
    },
    {
      id: "help", topic: "Finding a reference", commands: ["help"],
      prompt: "Which command lists the commands and usage supported by this teaching shell?",
      options: ["`paths`", "`whoami`", "`ls`", "`help`"], answer: 3,
      why: "`help` shows this simulator's command guide. `paths` is a lesson idea, not a command.",
    },
  ];
}
