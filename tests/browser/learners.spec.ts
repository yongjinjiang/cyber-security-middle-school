import { test, expect, type Page } from "@playwright/test";
import { advance, freshState } from "../../src/hooks/useAcademy";
async function start(page: Page, name: string) {
  await page.getByRole("textbox", { name: "First name" }).fill(name);
  await page.getByRole("textbox", { name: "First name" }).press("Enter");
}
async function switchTo(page: Page, name: string) {
  await page.getByRole("button", { name: "Switch learner" }).click();
  await start(page, name);
}
async function run(page: Page, command: string) {
  const terminal = page.getByRole("textbox", { name: "Terminal command" });
  await terminal.fill(command);
  await terminal.press("Enter");
}
test("onboarding, Emma → Alex → Emma, refresh and reset keep learners isolated", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Welcome to Cyber Security Lab!" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Your name and progress stay on this device. No account is required.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Terminal command" }),
  ).toHaveCount(0);
  await start(page, "   ");
  await expect(page.getByRole("alert")).toHaveText(
    "Please enter your first name.",
  );
  await start(page, "  Emma  ");
  await expect(
    page.getByRole("heading", { name: "Ready to explore, Emma?" }),
  ).toBeVisible();
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "emma@cyberlab:~$",
  );
  await run(page, "pwd");
  await expect(page.locator(".terminal-entry").last()).toContainText(
    "/home/emma",
  );
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await run(page, "touch emma-note.txt");
  await page.getByRole("tab", { name: "Learn commands" }).click();
  await expect(page.locator(".examples")).toContainText("/home/emma");
  await page
    .getByRole("button", { name: "B You see the same path twice" })
    .click();
  await expect(page.getByText("1/15")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Ready to explore, Emma?" }),
  ).toBeVisible();
  await expect(page.getByText("1/15")).toBeVisible();
  await expect(page.locator(".tree")).toContainText("emma-note.txt");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/sonya/i);
  await switchTo(page, "Alex");
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "alex@cyberlab:~$",
  );
  await expect(page.locator(".path-bar")).toContainText("/home/alex");
  await expect(page.getByText("0/15")).toBeVisible();
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  await expect(page.locator(".tree")).not.toContainText("emma-note.txt");
  await expect(page.locator(".terminal-log")).toBeEmpty();
  await run(page, "touch alex-note.txt");
  await run(page, "ssh analyst@server.cyberlab.local");
  await run(page, "touch alex-server.txt");
  await switchTo(page, "Emma");
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "emma@cyberlab:~$",
  );
  await expect(page.locator(".tree")).toContainText("emma-note.txt");
  await expect(page.locator(".tree")).not.toContainText("alex-note.txt");
  await expect(page.getByText("1/15")).toBeVisible();
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await switchTo(page, "Alex");
  await expect(page.locator(".tree")).toContainText("alex-server.txt");
  await page
    .getByRole("button", { name: "Reset progress", exact: true })
    .click();
  await page.getByRole("button", { name: "Reset all progress" }).click();
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "alex@cyberlab:~$",
  );
  await switchTo(page, "Emma");
  await expect(page.locator(".tree")).toContainText("emma-note.txt");
  await expect(page.getByText("1/15")).toBeVisible();
  await page.getByRole("button", { name: "Switch learner" }).click();
  await page.getByRole("button", { name: "Back to my workspace" }).click();
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  const saved = await page.evaluate(() => ({
    current: JSON.parse(localStorage.getItem("cyberlab.profile.current")!),
    emma: JSON.parse(localStorage.getItem("cyberlab.student.emma.state")!),
    alex: JSON.parse(localStorage.getItem("cyberlab.student.alex.state")!),
  }));
  expect(saved.current).toEqual({ displayName: "Emma", username: "emma" });
  expect(saved.emma.state.sessions.clue.shell.fs["/home/emma"]).toBeDefined();
  expect(saved.alex.state.sessions.clue.shell.fs["/home/emma"]).toBeUndefined();
  expect(errors).toEqual([]);
});
test("onboarding works offline after loading and sends no learner data", async ({
  page,
  context,
}) => {
  const requests: { url: string; body: string | null }[] = [];
  page.on("request", (r) =>
    requests.push({ url: r.url(), body: r.postData() }),
  );
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await start(page, "Emma");
  await run(page, "pwd");
  await switchTo(page, "Alex");
  await run(page, "pwd");
  await switchTo(page, "Emma");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  expect(
    requests.every(
      (r) =>
        new URL(r.url).origin === "http://127.0.0.1:5173" &&
        !r.body &&
        !/Emma|Alex/.test(r.url),
    ),
  ).toBe(true);
});
test("blocked storage keeps separate learner workspaces in the current tab", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Storage disabled", "SecurityError");
    };
    Storage.prototype.getItem = () => {
      throw new DOMException("Storage disabled", "SecurityError");
    };
  });
  await page.goto("/");
  await start(page, "Emma");
  await run(page, "pwd");
  await run(page, "touch keep.txt");
  await expect(
    page.getByText("Saving unavailable — keep this tab open"),
  ).toBeVisible();
  await switchTo(page, "Alex");
  await expect(page.locator(".tree")).not.toContainText("keep.txt");
  await switchTo(page, "Emma");
  await expect(page.locator(".tree")).toContainText("keep.txt");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
});
test("legacy work is preserved without being assigned to Emma", async ({
  page,
}) => {
  const legacy = { displayName: "Sonya", username: "sonya" };
  const state = advance(freshState(legacy), "pwd", legacy).state;
  await page.addInitScript(
    (old) => localStorage.setItem("cyber-academy-v1", JSON.stringify(old)),
    state,
  );
  await page.goto("/");
  await start(page, "Emma");
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/sonya/i);
  await switchTo(page, "Sonya");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await expect(page.locator(".path-bar")).toContainText("/home/sonya");
});
test("onboarding fits mobile and handles an invalid saved profile", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "cyberlab.profile.current",
      JSON.stringify({ displayName: "<script>", username: "../../bad" }),
    ),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("textbox", { name: "First name" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await start(page, "Émma");
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "emma@cyberlab:~$",
  );
  await switchTo(page, "Emma");
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "emma2@cyberlab:~$",
  );
  await switchTo(page, "Émma");
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "emma@cyberlab:~$",
  );
});

test("a numbered demo name starts fresh and preserves the original learner", async ({
  page,
}) => {
  await page.goto("/");
  await start(page, "Sonya");
  await run(page, "pwd");
  await run(page, "touch original.txt");
  await switchTo(page, "Sonya1");
  await expect(page.locator(".command-form .prompt")).toHaveText(
    "sonya1@cyberlab:~$",
  );
  await expect(page.locator(".path-bar")).toContainText("/home/sonya1");
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  await expect(page.locator(".tree")).not.toContainText("original.txt");
  await run(page, "touch demo.txt");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Ready to explore, Sonya1?" }),
  ).toBeVisible();
  await expect(page.locator(".tree")).toContainText("demo.txt");
  await switchTo(page, "Sonya");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await expect(page.locator(".tree")).toContainText("original.txt");
  await expect(page.locator(".tree")).not.toContainText("demo.txt");
});
