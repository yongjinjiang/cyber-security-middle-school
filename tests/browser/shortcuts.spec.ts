import { test, expect } from "@playwright/test";

test("keyboard tricks page detects each shortcut and saves per learner", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("textbox", { name: "First name" }).fill("Kai");
  await page.getByRole("button", { name: "Start Learning" }).click();
  await page.getByRole("button", { name: "Keyboard tricks" }).click();
  await expect(page).toHaveURL(/#shortcuts$/);
  await expect(
    page.getByRole("heading", { name: "Keyboard tricks" }),
  ).toBeVisible();
  const score = page.locator(".tricks-score strong");
  await expect(score).toHaveText("0/8");
  const input = page.getByRole("textbox", { name: "Terminal command" });
  const log = page.locator(".terminal-log");

  // Tab completes a single match.
  await input.fill("cat notes/com");
  await input.press("Tab");
  await expect(input).toHaveValue("cat notes/commands.txt");
  await input.press("Enter");
  await expect(log).toContainText("A command is an instruction.");

  // Tab with several matches fills the shared part and lists choices.
  await input.fill("cd /cyberlab/");
  await input.press("Tab");
  await expect(page.locator(".completions")).toContainText("public");
  await input.fill("");

  // ↑ brings back history; !! repeats the last command.
  await input.fill("pwd");
  await input.press("Enter");
  await input.press("ArrowUp");
  await expect(input).toHaveValue("pwd");
  await input.fill("!!");
  await input.press("Enter");
  await expect(log.locator(".terminal-entry").last()).toContainText("pwd");
  await expect(log.locator(".terminal-entry").last()).toContainText(
    "/home/kai",
  );

  // Ctrl+C cancels the line without running it.
  await input.fill("rm notes/commands.txt");
  await input.press("Control+c");
  await expect(input).toHaveValue("");
  await expect(page.locator(".terminal-flash")).toContainText("^C");
  await expect(page.locator(".tree, .terminal-log")).not.toContainText(
    "rm notes/commands.txt",
  );

  // Ctrl+A jumps to the start to fix a typo; Ctrl+E jumps to the end.
  await input.fill("at notes/commands.txt");
  await input.press("Control+a");
  await input.press("c");
  await expect(input).toHaveValue("cat notes/commands.txt");
  await input.press("Control+e");
  await input.press("Enter");

  // Ctrl+U erases before the cursor.
  await input.fill("echo a very long line");
  await input.press("Control+u");
  await expect(input).toHaveValue("");

  // Ctrl+L clears the screen but, like bash, stays out of history.
  await input.press("Control+l");
  await expect(log.locator(".terminal-entry")).toHaveCount(0);
  await expect(page.locator(".trick-unlocked")).toContainText(
    "Wipe the screen",
  );
  await input.press("ArrowUp");
  await expect(input).toHaveValue("cat notes/commands.txt");
  await input.fill("");

  // Tab on an empty line moves focus on instead of trapping it.
  await input.press("Tab");
  await expect(input).not.toBeFocused();

  await expect(score).toHaveText("8/8");
  await page.reload();
  await expect(score).toHaveText("8/8");

  // Another learner starts with their own empty trick list.
  await page.getByRole("button", { name: "Switch learner" }).click();
  await page.getByRole("textbox", { name: "First name" }).fill("Kai1");
  await page.getByRole("button", { name: "Start Learning" }).click();
  await expect(page.locator(".tricks-score strong")).toHaveText("0/8");

  // Shortcuts also work in the Academy terminal.
  await page.getByRole("button", { name: "Academy" }).click();
  await page.getByRole("textbox", { name: "Terminal command" }).fill("pwd");
  await page.getByRole("textbox", { name: "Terminal command" }).press("Enter");
  await page.getByRole("textbox", { name: "Terminal command" }).fill("!!");
  await page.getByRole("textbox", { name: "Terminal command" }).press("Enter");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  // !! really ran pwd a second time.
  await expect(
    page.locator(".terminal-log .terminal-entry").filter({ hasText: "pwd" }),
  ).toHaveCount(2);
  // Tricks used in the Academy terminal count on the Keyboard tricks page too.
  await page.getByRole("button", { name: "Keyboard tricks" }).click();
  await expect(page.locator(".tricks-score strong")).toHaveText("1/8");
  await page.getByRole("button", { name: "Academy" }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Keyboard tricks" }).click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});

test("slide shortcuts preserve history and persist discoveries across views", async ({
  page,
}) => {
  await page.goto("/#slides/pwd");
  await page.getByRole("textbox", { name: "First name" }).fill("Mia");
  await page.getByRole("button", { name: "Start Learning" }).click();
  const input = page.getByRole("textbox", { name: "Terminal command" });
  const log = page.locator(".terminal-log");
  await input.fill("pwd");
  await input.press("Enter");
  await expect(log).toContainText("/home/mia");
  await input.press("Control+l");
  await expect(log.locator(".terminal-entry")).toHaveCount(0);
  await input.press("ArrowUp");
  await expect(input).toHaveValue("pwd");
  await input.fill("!!");
  await input.press("Enter");
  await expect(log).toContainText("/home/mia");
  await input.fill("cat notes/com");
  await input.press("Tab");
  await expect(input).toHaveValue("cat notes/commands.txt");
  await page
    .getByRole("button", { name: "Keyboard tricks", exact: true })
    .click();
  await expect(page.locator(".tricks-score strong")).toHaveText("4/8");
  await page.reload();
  await expect(page.locator(".tricks-score strong")).toHaveText("4/8");
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  await expect(page.getByText("0/8", { exact: true })).toBeVisible();
});
