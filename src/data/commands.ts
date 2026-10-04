export const commands = [
  ["pwd", "pwd", "Print your current directory."],
  [
    "ls",
    "ls [-a] [-l] [path]",
    "List entries; -a includes hidden names, -l shows details.",
  ],
  ["cd", "cd [directory]", "Change location; .. means parent, / means root."],
  ["mkdir", "mkdir directory", "Create one directory (its parent must exist)."],
  ["touch", "touch file", "Create an empty file; preserve existing content."],
  ["cat", "cat file", "Display the text inside a file."],
  ["cp", "cp source destination", "Copy a file; keep the original."],
  ["mv", "mv source destination", "Move or rename a file or directory."],
  ["rm", "rm file", "Remove one file from this simulation."],
  [
    "ping",
    "ping server.cyberlab.local",
    "Simulate three network check replies.",
  ],
  [
    "ssh",
    "ssh analyst@server.cyberlab.local",
    "Enter the fictional training server.",
  ],
  ["exit", "exit", "Leave the fictional server and return to the lab."],
  [
    "echo",
    "echo text [> file | >> file]",
    "Print text; > writes it into a file, >> adds it to the end.",
  ],
  ["whoami", "whoami", "Show your simulated username."],
  ["clear", "clear", "Clear terminal output; keep files and progress."],
  ["help", "help", "Show this guide."],
] as const;
