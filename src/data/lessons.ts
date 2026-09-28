import { learnerHome, type UserProfile } from "../profile/profile";
export interface Question {
  prompt: string;
  options: string[];
  answer: number;
  why: string;
}
export interface Lesson {
  command: string;
  meaning: string;
  title: string;
  concept: string;
  syntax: string;
  examples: string[];
  change: string;
  mistake: string;
  quiz: Question;
}
export function createLessons(profile: UserProfile): Lesson[] {
  const home = learnerHome(profile);
  return [
    {
      command: "pwd",
      meaning: "print working directory",
      title: "Start with where you are.",
      concept:
        "Think of folders as rooms in a building. Your working directory is the room you are standing in. pwd reads the address on its door.",
      syntax: "pwd",
      examples: [`pwd → ${home}`],
      change: "Nothing moves. The terminal prints your current path.",
      mistake:
        "pwd shows your location, not the files inside it. Use ls for those.",
      quiz: {
        prompt: "You run pwd twice without moving. What happens?",
        options: [
          "You move up two folders",
          "You see the same path twice",
          "Two folders are created",
        ],
        answer: 1,
        why: "pwd only reads your location. It never changes your working directory.",
      },
    },
    {
      command: "ls",
      meaning: "list",
      title: "Look around your current folder.",
      concept:
        "A directory can hold files and other directories. ls shows their names, like looking at a room’s contents without opening every box.",
      syntax: "ls [-a] [-l] [path]",
      examples: ["ls", "ls -a /cyberlab/vault"],
      change:
        "Only the display changes. -a includes hidden names; -l adds details.",
      mistake:
        "A file beginning with a dot is hidden from a plain ls. Hidden does not mean encrypted or protected.",
      quiz: {
        prompt:
          "ls shows nothing in a folder. Could there still be a hidden file?",
        options: [
          "No, the folder must be empty",
          "Yes. Try ls -a",
          "Only if you use cd first",
        ],
        answer: 1,
        why: "Plain ls skips dot-prefixed names. The -a flag includes them.",
      },
    },
    {
      command: "cd",
      meaning: "change directory",
      title: "Move yourself, not your files.",
      concept:
        "cd changes the folder you are working in. A relative path starts from where you are. An absolute path starts at the root, /.",
      syntax: "cd [directory]",
      examples: ["cd school", "cd /cyberlab/public"],
      change:
        "Your working directory and prompt change. The files stay where they were.",
      mistake:
        "cd needs a directory. You cannot cd into a text file. Two dots (..) mean the parent directory.",
      quiz: {
        prompt: `You are in ${home}. What will cd .. do?`,
        options: [
          `Delete ${profile.username}`,
          "Move you to /home",
          "Move you to /cyberlab",
        ],
        answer: 1,
        why: `The parent is one level above your current directory. The parent of ${home} is /home.`,
      },
    },
    {
      command: "mkdir",
      meaning: "make directory",
      title: "Give your files a home.",
      concept:
        "mkdir creates a new folder. You can use folders to group school notes, evidence, or projects so that they are easier to find.",
      syntax: "mkdir directory",
      examples: ["mkdir practice", "mkdir /tmp/evidence"],
      change:
        "A new directory appears in the file tree. Your location stays the same.",
      mistake:
        "Making a directory does not enter it. Run cd afterward if you want to work inside it.",
      quiz: {
        prompt: `From ${home} you run mkdir practice. Where are you now?`,
        options: [`${home}/practice`, `${home}`, "/"],
        answer: 1,
        why: "mkdir makes a directory; only cd changes your working directory.",
      },
    },
    {
      command: "touch",
      meaning: "touch a file’s timestamp",
      title: "Create a blank page.",
      concept:
        "In this lab, touch creates an empty file if it does not exist. On real Linux it also updates timestamps, like marking when a file was last touched.",
      syntax: "touch filename",
      examples: ["touch ideas.txt", "touch /tmp/checklist.txt"],
      change: "A new empty file appears. Existing file contents are preserved.",
      mistake: "touch does not put words in a file or erase an existing file.",
      quiz: {
        prompt:
          "notes.txt already contains text. You run touch notes.txt. What happens to the text?",
        options: [
          "It disappears",
          "It stays the same",
          "It becomes the file name",
        ],
        answer: 1,
        why: "touch does not replace file content. A new file is empty only when it did not already exist.",
      },
    },
    {
      command: "cat",
      meaning: "concatenate (join together)",
      title: "Read what is inside.",
      concept:
        "cat can join file contents on real Linux. Here, we use it to display one text file. A file name is a label; cat lets you read the actual information.",
      syntax: "cat filename",
      examples: ["cat notes/commands.txt", "cat /cyberlab/public/welcome.txt"],
      change: "The text appears in the terminal. The file itself is unchanged.",
      mistake:
        "ls lists names; cat reads contents. A folder is not a text file.",
      quiz: {
        prompt: "Which command helps you read the clue in welcome.txt?",
        options: ["ls welcome.txt", "cat welcome.txt", "cd welcome.txt"],
        answer: 1,
        why: "cat displays the text inside the file. ls only shows its name or details.",
      },
    },
    {
      command: "cp",
      meaning: "copy",
      title: "Make a second copy.",
      concept:
        "cp duplicates a file. This is useful when you want a backup or a working copy while keeping the original evidence intact.",
      syntax: "cp source destination",
      examples: [
        "cp report.txt backup.txt",
        "cp /cyberlab/public/report.txt /tmp",
      ],
      change:
        "The destination gets a copy of the content. The source still exists.",
      mistake:
        "The order matters: source first, destination second. This lab refuses to overwrite an existing destination.",
      quiz: {
        prompt: "After cp report.txt backup.txt, what exists?",
        options: [
          "Only backup.txt",
          "Both files with the same content",
          "Only report.txt",
        ],
        answer: 1,
        why: "Copying adds a second file. It does not rename or delete the original.",
      },
    },
    {
      command: "mv",
      meaning: "move",
      title: "A new address. The same file.",
      concept:
        "mv changes a file’s location or name. Renaming is a kind of move: the item gets a new path without leaving a copy behind.",
      syntax: "mv source destination",
      examples: ["mv draft.txt final.txt", "mv final.txt school/"],
      change:
        "The old path disappears and the new path appears. Content stays the same.",
      mistake: "Unlike cp, mv does not leave the original at the old path.",
      quiz: {
        prompt: "You run mv draft.txt final.txt. How many copies do you have?",
        options: ["Two", "One, now named final.txt", "None"],
        answer: 1,
        why: "mv renames or relocates the same item. Use cp when you want an extra copy.",
      },
    },
    {
      command: "rm",
      meaning: "remove",
      title: "Check before you remove.",
      concept:
        "rm removes a file. In this lab, you can restart a mission to restore its files. On a real system, rm usually does not send a file to the trash.",
      syntax: "rm filename",
      examples: ["rm scratch.txt", "rm /tmp/old-copy.txt"],
      change: "The file disappears from the virtual filesystem.",
      mistake:
        "Read the path carefully. This lab supports individual files only, not recursive directory deletion.",
      quiz: {
        prompt: "What should you do before removing a file?",
        options: [
          "Check the name and whether you need its contents",
          "Assume it goes to the trash",
          "Run rm on every folder",
        ],
        answer: 0,
        why: "A careful analyst checks first. On real Linux, a removed file may be difficult or impossible to recover.",
      },
    },
    {
      command: "ping",
      meaning: "named for a sonar echo",
      title: "Ask, “Can you hear me?”",
      concept:
        "A real ping sends small network messages and waits for replies. An IP address identifies a network interface, a little like a delivery address. Here, all replies are fictional.",
      syntax: "ping server.cyberlab.local",
      examples: ["ping server.cyberlab.local", "ping 10.0.0.15"],
      change:
        "You see three simulated replies. No file changes and no network traffic occurs.",
      mistake:
        "A ping reply does not prove that a website or every service is working. No reply does not always mean a computer is off.",
      quiz: {
        prompt: "A computer replies to ping. What is the best conclusion?",
        options: [
          "Every app is working",
          "The computer appears reachable",
          "You have signed into it",
        ],
        answer: 1,
        why: "A reply is a reachability clue. Ping does not sign in or test every application.",
      },
    },
    {
      command: "ssh",
      meaning: "Secure Shell",
      title: "Visit another computer—with permission.",
      concept:
        "SSH securely opens a command-line session on another computer over a network. You need permission and an authorized account. Our lab switches to a fictional server instead.",
      syntax: "ssh analyst@server.cyberlab.local",
      examples: [
        "ssh analyst@server.cyberlab.local",
        "exit → return to CyberLab",
      ],
      change:
        "The prompt, working directory, and tree switch to the simulated remote machine. Local files stay in the lab.",
      mistake:
        "After connecting, commands apply to the remote machine. Check your prompt! Never connect to a system without permission.",
      quiz: {
        prompt: "After SSH connects, where does ls look?",
        options: [
          "On the remote machine",
          "On every computer on the internet",
          "Always on your original laptop",
        ],
        answer: 0,
        why: "The session is now on the remote computer. exit brings you back to your local session.",
      },
    },
  ];
}
export const glossary = [
  ["File", "A named item that holds information, such as a text note."],
  ["Directory / folder", "A container for files and other directories."],
  ["Path", "An address that tells you where a file or directory is."],
  [
    "Working directory",
    "The folder your terminal is currently working in. pwd shows it.",
  ],
  ["Parent directory", "The folder one level above. Use .. to refer to it."],
  ["Root directory", "The top of a filesystem, written as /."],
  [
    "Absolute path",
    "A complete address starting with /, such as /cyberlab/logs.",
  ],
  [
    "Relative path",
    "An address starting from your working directory, such as notes/commands.txt.",
  ],
  ["Command", "An instruction, such as ls or cp."],
  [
    "Argument",
    "Information given to a command: in cat notes.txt, notes.txt is the argument.",
  ],
  [
    "Option / flag",
    "A switch that changes behavior: -a in ls -a includes hidden entries.",
  ],
  [
    "Remote machine",
    "Another computer that you access through a network session.",
  ],
  [
    "IP address",
    "An address used to identify a network interface, such as our fictional 10.0.0.15.",
  ],
  [
    "Ping",
    "A network reachability check that sends a message and listens for a reply.",
  ],
  [
    "SSH",
    "Secure Shell: an encrypted way to use an authorized command line on another computer.",
  ],
];
export function createReflections(lessons: Lesson[]): Record<string, Question> {
  return {
    cd: lessons[2].quiz,
    mkdir: {
      prompt: "You just made a directory. Did creating it move you inside?",
      options: [
        "Yes, automatically",
        "No. Creating and entering are different actions",
      ],
      answer: 1,
      why: "mkdir creates a folder; cd changes your location. Check the highlighted directory in the tree.",
    },
    cp: lessons[6].quiz,
    mv: lessons[7].quiz,
    rm: lessons[8].quiz,
    ssh: lessons[10].quiz,
  };
}
