import type { Shortcut } from "../components/Terminal";
import {
  learnerShortcutsKey,
  readJSON,
  writeDevice,
} from "../profile/deviceStorage";

interface Trick {
  id: string;
  keys: string[][];
  name: string;
  what: string;
  challenge: string;
  /** Any of these terminal events counts as discovering the trick. */
  events: Shortcut[];
}

export const tricks: Trick[] = [
  {
    id: "tab",
    keys: [["Tab"]],
    name: "Finish the word",
    what: "When only one name fits, Tab types the rest of it for you. No more typos in long file names!",
    challenge: "Type `cat notes/com` and press Tab, then Enter.",
    events: ["tab"],
  },
  {
    id: "tab-list",
    keys: [["Tab"]],
    name: "Show the choices",
    what: "When several names fit, Tab fills in the part they share and shows every choice.",
    challenge: "Type `cd /cyberlab/` and press Tab.",
    events: ["tab-list"],
  },
  {
    id: "history",
    keys: [["↑"], ["↓"]],
    name: "Bring back old commands",
    what: "↑ steps back through the commands you already ran; ↓ comes forward again.",
    challenge: "Run any command, then press ↑.",
    events: ["history"],
  },
  {
    id: "bang",
    keys: [["!", "!"]],
    name: "Repeat the last command",
    what: "Type `!!` (say “bang bang”) and it turns into your previous command.",
    challenge: "Run `pwd`, then type `!!` and press Enter.",
    events: ["bang"],
  },
  {
    id: "ctrl-c",
    keys: [["Ctrl", "C"]],
    name: "Never mind!",
    what: "Ctrl+C throws away the line you are typing. On a real computer it also stops a command that keeps running, like a ping that never ends.",
    challenge: "Type some letters, then press Ctrl+C.",
    events: ["ctrl-c"],
  },
  {
    id: "ctrl-l",
    keys: [["Ctrl", "L"]],
    name: "Wipe the screen",
    what: "Ctrl+L cleans the screen, just like the `clear` command. Your files stay put.",
    challenge: "Run a few commands, then press Ctrl+L.",
    events: ["ctrl-l"],
  },
  {
    id: "jump",
    keys: [
      ["Ctrl", "A"],
      ["Ctrl", "E"],
    ],
    name: "Jump to the start or end",
    what: "Ctrl+A jumps to the start of the line, Ctrl+E to the end. Great for fixing a typo at the very beginning.",
    challenge:
      "Type `at notes/commands.txt` (oops, the c is missing!), press Ctrl+A, type `c`, then Enter.",
    events: ["ctrl-a", "ctrl-e"],
  },
  {
    id: "ctrl-u",
    keys: [["Ctrl", "U"]],
    name: "Erase what you typed",
    what: "Ctrl+U erases everything before the cursor in one go.",
    challenge: "Type a long command, then press Ctrl+U.",
    events: ["ctrl-u"],
  },
];

export function loadFound(username: string): string[] {
  const saved = readJSON(learnerShortcutsKey(username));
  return Array.isArray(saved)
    ? [
        ...new Set(
          saved.filter(
            (id): id is string =>
              typeof id === "string" && tricks.some((t) => t.id === id),
          ),
        ),
      ]
    : [];
}

/** Remember a trick used in any terminal; returns its id if it is new. */
export function recordShortcut(
  username: string,
  event: Shortcut,
): string | null {
  const trick = tricks.find((t) => t.events.includes(event));
  const found = loadFound(username);
  if (!trick || found.includes(trick.id)) return null;
  writeDevice(
    learnerShortcutsKey(username),
    JSON.stringify([...found, trick.id]),
  );
  return trick.id;
}
