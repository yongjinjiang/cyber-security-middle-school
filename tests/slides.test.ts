import { describe, it, expect } from "vitest";
import { loadSlides, parseSlide } from "../src/slides";
import { createShell } from "../src/engine/filesystem";
import { execute } from "../src/engine/commandExecutor";
import { kindOf } from "../src/components/BuildingView";

const profile = { displayName: "Emma", username: "emma" };
const slides = loadSlides(profile);

describe("command slides", () => {
  it("loads every slide in file order with unique ids", () => {
    expect(slides.length).toBeGreaterThanOrEqual(15);
    expect(slides[0].id).toBe("building");
    expect(new Set(slides.map((s) => s.id)).size).toBe(slides.length);
    for (const s of slides) {
      expect(s.title).toBeTruthy();
      expect(s.html).toContain("s-block");
      expect(s.tries.length).toBeGreaterThan(0);
      expect(s.html).not.toContain("{user}");
    }
  });
  it("fills in the learner's name", () => {
    expect(slides[0].html).toContain("/home/emma/notes/commands.txt");
  });
  it.each(slides.map((s) => [s.id, s.tries] as const))(
    "runs every demo command on %s in a fresh lab",
    (_, tries) => {
      let shell = createShell(profile);
      for (const line of tries) {
        const result = execute(shell, line, profile);
        expect(result.ok, `${line}: ${result.output}`).toBe(true);
        shell = result.shell;
      }
    },
  );
  it("rejects slides without the required metadata", () => {
    expect(() => parseSlide("99-x.html", "<p>no article</p>")).toThrow();
    expect(() =>
      parseSlide("99-x.html", '<article data-title="x"></article>'),
    ).toThrow();
    expect(
      parseSlide(
        "99-x.html",
        '<article data-command="ls" data-title="T" data-try="ls | pwd"><p>Hi</p></article>',
      ),
    ).toMatchObject({ id: "x", tries: ["ls", "pwd"], html: "<p>Hi</p>" });
    expect(
      parseSlide(
        "99-x.html",
        '<article data-command="echo · >" data-title="T" data-try="echo a > f | cat f &amp;&gt;"><p>Hi</p></article>',
      ),
    ).toMatchObject({ command: "echo · >", tries: ["echo a > f", "cat f &>"] });
  });
  it("names building spaces by depth", () => {
    const fs = createShell(profile).fs;
    expect(kindOf(fs, "/")).toBe("front door");
    expect(kindOf(fs, "/home")).toBe("floor");
    expect(kindOf(fs, "/home/emma")).toBe("room");
    expect(kindOf(fs, "/home/emma/notes")).toBe("cabinet");
    expect(kindOf(fs, "/home/emma/notes/commands.txt")).toBe("paper");
  });
});
