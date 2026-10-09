import { describe, expect, it } from "vitest";
import {
  checkCount,
  inspectNumber,
  matchingNumbers,
} from "../src/data/funMath";

describe("worksheet remainder puzzle", () => {
  it("has exactly the 20 expected matches, with no skipped candidates", () => {
    expect(matchingNumbers).toEqual([
      142, 187, 232, 277, 322, 367, 412, 457, 502, 547, 592, 637, 682, 727, 772,
      817, 862, 907, 952, 997,
    ]);
    for (let n = 100; n <= 999; n++) {
      const check = inspectNumber(String(n))!;
      expect(check.divisions.every((d) => d.matches)).toBe(
        matchingNumbers.includes(n),
      );
      for (const d of check.divisions) {
        expect(d.divisor * d.quotient + d.remainder).toBe(n);
        expect(d.remainder).toBeLessThan(d.divisor);
      }
    }
  });
  it.each([
    "",
    "99",
    "1000",
    "142.5",
    "1e2",
    "NaN",
    "-142",
    "9007199254740992",
  ])("rejects invalid candidate %s", (value) => {
    expect(inspectNumber(value)).toBeNull();
  });
  it("distinguishes matching, one-clue, and nonmatching candidates", () => {
    expect(inspectNumber(" 142 ")!.divisions.map((d) => d.matches)).toEqual([
      true,
      true,
    ]);
    expect(inspectNumber("127")!.divisions.map((d) => d.matches)).toEqual([
      false,
      true,
    ]);
    expect(inspectNumber("100")!.divisions.map((d) => d.matches)).toEqual([
      false,
      false,
    ]);
  });
  it("checks a count rather than just a candidate and explains common mistakes", () => {
    expect(checkCount("20").correct).toBe(true);
    expect(checkCount(" 20 ").correct).toBe(true);
    for (const value of ["", "19", "21", "142", "2e1", "20.0", "20.5"])
      expect(checkCount(value).correct).toBe(false);
    expect(checkCount("19").message).toContain("starting number");
    expect(checkCount("21").message).toContain("1042");
  });
});

it("accepts full-width digits and explains a jump-size guess", () => {
  expect(checkCount("２０").correct).toBe(true);
  expect(checkCount("020").correct).toBe(true);
  expect(inspectNumber("１４２")?.number).toBe(142);
  expect(checkCount("45").message).toContain("jump size");
});

it("verifies the table cycle, endpoint arithmetic and independent block count", () => {
  const firstCycle = Array.from({ length: 9 }, (_, i) => (102 + 5 * i) % 9);
  expect(firstCycle).toEqual([3, 8, 4, 0, 5, 1, 6, 2, 7]);
  expect(Array.from({ length: 9 }, (_, i) => (147 + 5 * i) % 9)).toEqual(
    firstCycle,
  );
  expect(999 - 142).toBe(857);
  expect(45 * 19).toBe(855);
  expect(142 + 45 * 19).toBe(997);
  expect(9 * 110 + 7).toBe(997);
  expect(5 * 199 + 2).toBe(997);
  for (let start = 100; start <= 955; start += 45) {
    expect(
      matchingNumbers.filter((n) => n >= start && n < start + 45),
    ).toHaveLength(1);
  }
});
