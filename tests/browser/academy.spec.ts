import { test, expect, type Page } from "@playwright/test";
async function enterAcademy(page: Page) {
  await page.goto("/");
  if (await page.getByRole("textbox", { name: "First name" }).isVisible()) {
    await page.getByRole("textbox", { name: "First name" }).fill("Emma");
    await page.getByRole("button", { name: "Start Learning" }).click();
  }
}
test("mission, shell, quiz, history, persistence, and reset work together", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await enterAcademy(page);
  const terminal = page.getByRole("textbox", { name: "Terminal command" });
  const run = async (command: string) => {
    await terminal.fill(command);
    await terminal.press("Enter");
  };
  await expect(
    page.getByRole("heading", { name: "Ready to explore, Emma?" }),
  ).toBeVisible();
  await run("pwd");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await run("ls");
  await run("cd /cyberlab/public");
  await expect(page.locator(".tree-row.current")).toContainText("public");
  await page
    .getByRole("button", { name: "B Your working directory changed" })
    .click();
  await run("cat welcome.txt");
  await expect(
    page.getByRole("heading", { name: "Mission accomplished, Emma." }),
  ).toBeVisible();
  await expect(page.locator(".terminal-log")).toContainText("ORBIT");
  await page.getByRole("tab", { name: "Learn commands" }).click();
  await page.getByRole("button", { name: "A You move up two folders" }).click();
  await expect(page.getByText("Not quite.", { exact: false })).toBeVisible();
  await page
    .getByRole("button", { name: "B You see the same path twice" })
    .click();
  await expect(page.getByText("1/15")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1/15")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Mission accomplished, Emma." }),
  ).toBeVisible();
  await run("touch /tmp/new.txt");
  await expect(page.locator(".tree-row.changed")).toContainText("new.txt");
  await terminal.press("ArrowUp");
  await expect(terminal).toHaveValue("touch /tmp/new.txt");
  await terminal.fill("pw");
  await terminal.press("Tab");
  await expect(terminal).toHaveValue("pwd");
  await run("nonsense");
  await expect(page.locator(".terminal-log")).toContainText(
    "is not in this lab",
  );
  await page
    .getByRole("button", { name: "Reset progress", exact: true })
    .click();
  await page.getByRole("button", { name: "Keep exploring" }).click();
  await expect(page.getByText("1/15")).toBeVisible();
  await page
    .getByRole("button", { name: "Reset progress", exact: true })
    .click();
  await page.getByRole("button", { name: "Reset all progress" }).click();
  await expect(page.getByText("0/15")).toBeVisible();
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  expect(errors).toEqual([]);
});
test("network mission switches machines and returns home", async ({ page }) => {
  await enterAcademy(page);
  await page.getByLabel("Choose a mission").selectOption("4");
  const input = page.getByRole("textbox", { name: "Terminal command" });
  for (const command of [
    "ping server.cyberlab.local",
    "ssh analyst@server.cyberlab.local",
    "pwd",
    "cat status.txt",
    "exit",
  ]) {
    await input.fill(command);
    await input.press("Enter");
  }
  await expect(
    page.getByRole("heading", { name: "Mission accomplished, Emma." }),
  ).toBeVisible();
  await expect(page.locator(".path-bar")).toContainText("/home/emma");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Mission accomplished, Emma." }),
  ).toBeVisible();
});
test("tablet and mobile avoid horizontal overflow; guide is keyboard accessible", async ({
  page,
}) => {
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await enterAcademy(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.getByRole("button", { name: "Field guide" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});
test("corrupt storage recovers cleanly", async ({ page }) => {
  await enterAcademy(page);
  await page.evaluate(() =>
    localStorage.setItem(
      "cyberlab.student.emma.state",
      JSON.stringify({
        profile: { displayName: "Emma", username: "emma" },
        state: { version: 1, activeMission: 400 },
      }),
    ),
  );
  await page.reload();
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
});
test("all fifteen command quizzes give feedback and persist mastery", async ({
  page,
}) => {
  await enterAcademy(page);
  await page.getByRole("tab", { name: "Learn commands" }).click();
  const commands = [
    "pwd",
    "ls",
    "cd",
    "mkdir",
    "touch",
    "cat",
    "cp",
    "mv",
    "rm",
    "ping",
    "ssh",
    "paths",
    "echo",
    "whoami",
    "clear",
  ];
  for (const command of commands) {
    await page
      .locator(".command-selector")
      .getByRole("button", { name: command, exact: true })
      .click();
    await page
      .locator(".learning-content .answer")
      .nth(command === "rm" || command === "ssh" ? 0 : 1)
      .click();
    await expect(page.locator(".learning-content .quiz-feedback")).toHaveClass(
      /positive/,
    );
  }
  await expect(page.getByText("15/15")).toBeVisible();
  await page.reload();
  await expect(page.getByText("15/15")).toBeVisible();
});
test("remaining missions complete through the visible terminal", async ({
  page,
}) => {
  await enterAcademy(page);
  const walkthroughs = [
    [
      "mkdir /home/emma/missions/evidence",
      "cp /cyberlab/public/report.txt missions/evidence",
      "mv missions/evidence/report.txt missions/evidence/case-01.txt",
      "touch /tmp/scratch.txt",
      "rm /tmp/scratch.txt",
    ],
    [
      "cd /cyberlab/vault",
      "ls -a",
      "cp .config-backup /home/emma/missions/config.txt",
      "cat /home/emma/missions/config.txt",
    ],
    ["cd /cyberlab/logs", "ls", "cat access.log"],
  ];
  const extra = [
    ["cd /cyberlab/public", "cd ..", "cd logs", "cd ~", "ls ~/school"],
    [
      "whoami",
      "echo Day 1: lab looks safe > ~/missions/field-notes.txt",
      "echo Backup finished at 09:05 >> ~/missions/field-notes.txt",
      "cat ~/missions/field-notes.txt",
      "clear",
    ],
    [
      "cp ~/notes/commands.txt ~/notes/commands.bak",
      "echo oops > ~/notes/commands.txt",
      "cat ~/notes/commands.txt",
      "rm ~/notes/commands.txt",
      "mv ~/notes/commands.bak ~/notes/commands.txt",
      "cat ~/notes/commands.txt",
    ],
  ];
  for (let i = 0; i < walkthroughs.length; i++) {
    await page.getByLabel("Choose a mission").selectOption(String(i + 1));
    for (const command of walkthroughs[i]) {
      await page
        .getByRole("textbox", { name: "Terminal command" })
        .fill(command);
      await page
        .getByRole("textbox", { name: "Terminal command" })
        .press("Enter");
    }
    await expect(
      page.getByRole("heading", { name: "Mission accomplished, Emma." }),
    ).toBeVisible();
  }
  for (let i = 0; i < extra.length; i++) {
    await page.getByLabel("Choose a mission").selectOption(String(i + 5));
    for (const command of extra[i]) {
      await page
        .getByRole("textbox", { name: "Terminal command" })
        .fill(command);
      await page
        .getByRole("textbox", { name: "Terminal command" })
        .press("Enter");
      // The overwrite step opens a "pause & think" question; answer it.
      const think = page.getByRole("button", {
        name: "B They were replaced by the new words",
      });
      if ((await think.isVisible()) && (await think.isEnabled()))
        await think.click();
    }
    await expect(
      page.getByRole("heading", { name: "Mission accomplished, Emma." }),
    ).toBeVisible();
  }
  // Missions 1 and 5 are played in other tests, so 6 of 8 are done here.
  await expect(page.getByText("6/8")).toBeVisible();
  await page.getByLabel("Choose a mission").selectOption("1");
  await expect(
    page.getByRole("heading", { name: "Mission accomplished, Emma." }),
  ).toBeVisible();
  await expect(page.locator(".tree")).toContainText("case-01.txt");
  await page.reload();
  await expect(page.locator(".tree")).toContainText("case-01.txt");
});
