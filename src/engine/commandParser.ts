export function parseCommand(line: string): string[] {
  const words: string[] = [];
  let word = "";
  let quote = "";
  let started = false;
  for (const char of line.trim()) {
    if (quote) {
      if (char === quote) quote = "";
      else word += char;
      started = true;
    } else if (char === '"' || char === "'") {
      quote = char;
      started = true;
    } else if (/\s/.test(char)) {
      if (started) {
        words.push(word);
        word = "";
        started = false;
      }
    } else {
      word += char;
      started = true;
    }
  }
  if (quote)
    throw new Error("An opening quote needs a matching closing quote.");
  if (started) words.push(word);
  return words;
}
export interface Redirect {
  mode: ">" | ">>";
  target: string;
}
// Split `echo hi > note.txt` (or `>>`, spaces optional) into the command and
// its redirect. A > inside quotes is ordinary text.
export function splitRedirect(line: string): {
  command: string;
  redirect?: Redirect;
} {
  let quote = "";
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") quote = char;
    else if (char === ">") {
      const mode = line[i + 1] === ">" ? ">>" : ">";
      const rest = parseCommand(line.slice(i + mode.length));
      if (rest.length !== 1 || rest[0].includes(">"))
        throw new Error(
          `Put one file name after ${mode}, like: echo hello ${mode} note.txt`,
        );
      return { command: line.slice(0, i), redirect: { mode, target: rest[0] } };
    }
  }
  return { command: line };
}
