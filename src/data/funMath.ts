/** Small, reusable problem data. No learner data or network requests. */
export const remainderPuzzle = {
  id: "two-remainders",
  title: "The two-remainder mystery",
  question:
    "How many 3-digit numbers have a remainder of 7 when divided by 9, and a remainder of 2 when divided by 5?",
  min: 100,
  max: 999,
  rules: [
    { divisor: 9, remainder: 7 },
    { divisor: 5, remainder: 2 },
  ],
} as const;

export function inspectNumber(value: string) {
  const normalized = value.normalize("NFKC").trim();
  if (!/^\d+$/.test(normalized)) return null;
  const n = Number(normalized);
  if (
    !Number.isSafeInteger(n) ||
    n < remainderPuzzle.min ||
    n > remainderPuzzle.max
  )
    return null;
  return {
    number: n,
    divisions: remainderPuzzle.rules.map(({ divisor, remainder }) => ({
      divisor,
      quotient: Math.floor(n / divisor),
      remainder: n % divisor,
      matches: n % divisor === remainder,
    })),
  };
}

export const matchingNumbers = Array.from(
  { length: remainderPuzzle.max - remainderPuzzle.min + 1 },
  (_, i) => remainderPuzzle.min + i,
).filter((n) =>
  remainderPuzzle.rules.every((r) => n % r.divisor === r.remainder),
);

export function checkCount(value: string): {
  correct: boolean;
  message: string;
} {
  const normalized = value.normalize("NFKC").trim();
  if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(Number(normalized)))
    return {
      correct: false,
      message: "Enter a whole-number count, such as 12. No decimals needed.",
    };
  const n = Number(normalized);
  if (n === matchingNumbers.length)
    return {
      correct: true,
      message:
        "Exactly! There are 20 numbers. From 142 to 997, there are 19 jumps of 45. Count the starting number too: 19 + 1 = 20.",
    };
  if (n === 19)
    return {
      correct: false,
      message:
        "You may have counted the jumps. Three stepping stones have only two gaps. Remember to count the starting number too!",
    };
  if (n === 21)
    return {
      correct: false,
      message:
        "Check your endpoints. 97 is too small and 1042 is too big: we only want numbers from 100 to 999.",
    };
  if (n === 45)
    return {
      correct: false,
      message:
        "45 is the jump size. Now count how many matching numbers fit from 100 to 999, including the first one.",
    };
  if (n === 142)
    return {
      correct: false,
      message:
        "142 is the first number that fits. The question asks how many numbers fit altogether, not which number comes first.",
    };
  return {
    correct: false,
    message:
      "Keep investigating! Find the first match, look for a repeating jump, and stop before 1000. The guided solution below can help.",
  };
}
