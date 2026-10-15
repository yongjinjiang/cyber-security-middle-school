import { expect, test, type Page } from "@playwright/test";
import { createFinalTest, FINAL_TEST_DURATION } from "../../src/data/finalTest";
import { finishFinalTest, freshFinalTest, updateFinalTest } from "../../src/data/finalTestState";

const fixedTime = new Date("2026-10-15T12:00:00Z");
const key = (name: string) => `cyberlab.student.${name}.final-test`;
const testView = (page: Page) => page.locator(".test-page");
const jump = (page: Page, n: number) => page.getByRole("button", { name: new RegExp(`^Question ${n},`) });
async function onboard(page: Page, name = "Emma") {
  await page.getByRole("textbox", { name: "First name" }).fill(name);
  await page.getByRole("button", { name: "Start Learning" }).click();
}
async function openTest(page: Page) {
  await page.getByRole("button", { name: "Final test", exact: true }).click();
}
async function begin(page: Page, name = "Emma") {
  await page.goto("/#final-test");
  await onboard(page, name);
  await page.getByRole("button", { name: "Begin 30-minute test" }).click();
}
async function saved(page: Page, name = "emma") {
  return page.evaluate(storageKey => JSON.parse(localStorage.getItem(storageKey)!), key(name));
}
async function run(page: Page, command: string) {
  const input = page.getByRole("textbox", { name: "Terminal command" });
  await input.fill(command);
  await input.press("Enter");
}
async function submit(page: Page) {
  await page.getByRole("button", { name: "Submit test", exact: true }).click();
  await page.getByRole("button", { name: "Confirm submission" }).click();
}

test("full test flow preserves answers, question, REPL draft and review across resources", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.clock.install({ time: fixedTime });
  await page.clock.pauseAt(new Date(fixedTime.getTime() + 1000));
  await begin(page);
  await expect(page.getByRole("timer")).toHaveText("30:00");
  await expect(page.getByRole("heading", { name: "Which command shows your current working directory?" })).toBeFocused();
  await expect(page.locator(".test-explanation")).toHaveCount(0);
  await page.getByRole("radio").nth(0).check();
  await jump(page, 2).click();
  await page.getByRole("radio").nth(0).check();
  await jump(page, 10).click();
  const academyBefore = await page.evaluate(() => localStorage.getItem("cyberlab.student.emma.state"));
  await page.getByRole("button", { name: "Open practice REPL" }).click();
  await run(page, "touch helper-only.txt");
  await page.getByRole("textbox", { name: "Terminal command" }).fill("cat ");
  await page.clock.fastForward("02:05");
  for (const view of ["Academy", "Command slides", "Keyboard tricks", "Fun math"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
    await expect(page.getByRole("button", { name: "Return to test" })).toBeVisible();
    await expect(testView(page)).toBeHidden();
    if (view === "Academy") {
      await expect(page.locator(".tree")).not.toContainText("helper-only.txt");
      await page.getByRole("tab", { name: "Learn commands" }).click();
    }
    await openTest(page);
    await expect(jump(page, 10)).toHaveAttribute("aria-current", "step");
    await expect(page.getByRole("textbox", { name: "Terminal command" })).toHaveValue("cat ");
    await expect(page.locator("#test-repl .terminal-log")).toContainText("helper-only.txt");
  }
  expect(await page.evaluate(() => localStorage.getItem("cyberlab.student.emma.state"))).toBe(academyBefore);
  await page.getByRole("button", { name: "Field guide" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await expect(jump(page, 10)).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("timer")).toHaveText("27:55");
  await jump(page, 1).click();
  await expect(page.getByRole("radio").nth(0)).toBeChecked();
  await page.getByRole("button", { name: "Submit test", exact: true }).click();
  await expect(page.getByRole("region", { name: "Confirm test submission" })).toContainText("18 unanswered questions");
  await page.getByRole("button", { name: "Keep working" }).click();
  await submit(page);
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("1/20");
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("02:05");
  const result = (await saved(page)).result;
  await page.getByRole("button", { name: "Review answers" }).click();
  await jump(page, 2).click();
  await expect(page.locator(".test-explanation")).toContainText("Incorrect · Correct answer: B");
  await expect(page.getByRole("radio").nth(0)).toBeChecked();
  for (const radio of await page.getByRole("radio").all()) await expect(radio).toBeDisabled();
  await jump(page, 20).click();
  await expect(page.locator(".test-explanation")).toContainText("Unanswered");
  await page.getByRole("button", { name: "Open practice REPL" }).click();
  await run(page, "help");
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  await expect(page.getByRole("region", { name: "Final test result" })).toContainText("Score 1/20 · 5%");
  await expect(page.getByRole("region", { name: "Final test result" })).toContainText("Time spent 02:05");
  await page.clock.fastForward("40:00");
  await openTest(page);
  await expect(jump(page, 20)).toHaveAttribute("aria-current", "step");
  await page.reload();
  await expect(jump(page, 20)).toHaveAttribute("aria-current", "step");
  expect((await saved(page)).result).toEqual(result);
  expect(errors).toEqual([]);
});

test("deadline submits while reading resources, announces warnings, and caps elapsed time", async ({ page }) => {
  await page.clock.install({ time: fixedTime });
  await begin(page);
  await page.getByRole("radio").nth(0).check();
  await page.getByRole("button", { name: "Command slides", exact: true }).click();
  await page.clock.fastForward("25:00");
  await expect(page.locator(".test-running-banner [role=status]")).toHaveText("Five minutes or less remain.");
  await page.clock.fastForward("04:00");
  await expect(page.locator(".test-running-banner [role=status]")).toHaveText("One minute or less remains.");
  await page.clock.fastForward("02:00");
  await expect(page.locator(".test-finished-banner")).toContainText("submitted automatically");
  await expect(page.locator(".slides-page")).toBeVisible();
  expect((await saved(page)).result).toMatchObject({ correct: 1, usedMs: FINAL_TEST_DURATION, reason: "timeout" });
  await openTest(page);
  await expect(page.locator(".test-finished-banner")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("30:00");
  await page.reload();
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("30:00");
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  await expect(page.locator(".test-finished-banner")).toHaveCount(0);
});

test("every question can be answered and earns its own point", async ({ page }) => {
  await begin(page);
  const questions = createFinalTest({ displayName: "Emma", username: "emma" });
  for (let i = 0; i < questions.length; i++) {
    await jump(page, i + 1).click();
    await page.getByRole("radio").nth(questions[i].answer).check();
  }
  await expect(page.getByRole("heading", { name: "20/20 answered" })).toBeVisible();
  await submit(page);
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("20/20");
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("100%");
});

test("reload or learner-switch screen after the deadline submits the original answers", async ({ page }) => {
  await page.clock.install({ time: fixedTime });
  await begin(page);
  await page.getByRole("radio").nth(0).check();
  const deadline = (await saved(page)).startedAt + FINAL_TEST_DURATION;
  await page.getByRole("button", { name: "Switch learner" }).click();
  await page.clock.setSystemTime(deadline + 60_000);
  await page.getByRole("button", { name: "Back to my workspace" }).click();
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("30:00");
  expect((await saved(page)).result.correct).toBe(1);
  await page.reload();
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("30:00");
});

test("an answer at the deadline is rejected even before the timeout callback runs", async ({ page }) => {
  await page.clock.install({ time: fixedTime });
  await begin(page);
  const deadline = (await saved(page)).startedAt + FINAL_TEST_DURATION;
  await page.clock.setSystemTime(deadline);
  await page.getByRole("radio").nth(0).click();
  await expect(page.getByRole("region", { name: "Test summary" })).toBeVisible();
  expect((await saved(page)).result.correct).toBe(0);
  expect((await saved(page)).answers).toEqual({});
});

test("learner isolation and explicit reset clear only the active learner test and helper", async ({ page }) => {
  await begin(page);
  await page.getByRole("radio").nth(0).check();
  await jump(page, 8).click();
  await page.getByRole("button", { name: "Switch learner" }).click();
  await onboard(page, "Alex");
  await expect(page.getByRole("button", { name: "Begin 30-minute test" })).toBeVisible();
  await page.getByRole("button", { name: "Begin 30-minute test" }).click();
  await submit(page);
  const alex = await saved(page, "alex");
  await page.getByRole("button", { name: "Switch learner" }).click();
  await onboard(page, "Emma");
  await expect(jump(page, 8)).toHaveAttribute("aria-current", "step");
  await jump(page, 1).click();
  await expect(page.getByRole("radio").nth(0)).toBeChecked();
  await page.getByRole("button", { name: "Open practice REPL" }).click();
  await run(page, "touch discard.txt");
  const beforeId = (await saved(page)).attemptId;
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  await page.getByRole("button", { name: "Reset progress", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("final test answers and result");
  await page.getByRole("button", { name: "Reset all progress" }).click();
  await openTest(page);
  await expect(page.getByRole("button", { name: "Begin 30-minute test" })).toBeVisible();
  expect((await saved(page)).attemptId).not.toBe(beforeId);
  await page.getByRole("button", { name: "Begin 30-minute test" }).click();
  await page.getByRole("button", { name: "Open practice REPL" }).click();
  await expect(page.locator("#test-repl .terminal-log")).toBeEmpty();
  expect(await saved(page, "alex")).toEqual(alex);
});

test("blocked storage still preserves test state across app tabs and learner switches", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException("Blocked", "SecurityError"); };
    Storage.prototype.setItem = () => { throw new DOMException("Blocked", "SecurityError"); };
  });
  await begin(page);
  await page.getByRole("radio").nth(0).check();
  await jump(page, 4).click();
  await expect(page.getByRole("alert")).toContainText("Test saving unavailable");
  await page.getByRole("button", { name: "Fun math", exact: true }).click();
  await openTest(page);
  await expect(jump(page, 4)).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Switch learner" }).click();
  await onboard(page, "Alex");
  await expect(page.getByRole("button", { name: "Begin 30-minute test" })).toBeVisible();
  await page.getByRole("button", { name: "Switch learner" }).click();
  await onboard(page, "Emma");
  await expect(jump(page, 4)).toHaveAttribute("aria-current", "step");
  await jump(page, 1).click();
  await expect(page.getByRole("radio").nth(0)).toBeChecked();
});

test("a second browser tab syncs answers, completed results, and explicit resets", async ({ page, context }) => {
  await begin(page);
  const other = await context.newPage();
  await other.goto("/#final-test");
  await page.getByRole("radio").nth(0).check();
  await expect(other.getByRole("radio").nth(0)).toBeChecked();
  await submit(page);
  await expect(other.getByRole("region", { name: "Test summary" })).toContainText("1/20");
  const result = (await saved(page)).result;
  await other.getByRole("button", { name: "Review answers" }).click();
  await jump(other, 12).click();
  expect((await saved(other)).result).toEqual(result);
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  await page.getByRole("button", { name: "Reset progress", exact: true }).click();
  await page.getByRole("button", { name: "Reset all progress" }).click();
  await expect(other.getByRole("button", { name: "Begin 30-minute test" })).toBeVisible();
  await other.close();
});

test("corrupt and changed-bank saves recover while historical results survive", async ({ page }) => {
  await page.goto("/#final-test");
  await onboard(page);
  await page.evaluate(storageKey => localStorage.setItem(storageKey, '{"version":1,"answers":null}'), key("emma"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Begin 30-minute test" })).toBeVisible();
  await expect(page.getByText("The saved test could not be read. You can start a fresh test.")).toBeVisible();
  await page.getByRole("button", { name: "Begin 30-minute test" }).click();
  await page.getByRole("button", { name: "Switch learner" }).click();
  await page.evaluate(storageKey => {
    const attempt = JSON.parse(localStorage.getItem(storageKey)!);
    attempt.bankVersion = "older-bank";
    localStorage.setItem(storageKey, JSON.stringify(attempt));
  }, key("emma"));
  await page.getByRole("button", { name: "Back to my workspace" }).click();
  await expect(page.getByText(/earlier unfinished test was cleared/)).toBeVisible();
  const questions = createFinalTest({ displayName: "Emma", username: "emma" });
  const running = updateFinalTest(freshFinalTest(questions, "historical"), { type: "start", attemptId: "historical" }, questions, 1000);
  const previous = finishFinalTest(running, questions, 61_000);
  previous.bankVersion = "older-bank";
  previous.result = { ...previous.result!, bankVersion: "older-bank", correct: 8, total: 10 };
  await page.evaluate(({ storageKey, value }) => localStorage.setItem(storageKey, JSON.stringify(value)), { storageKey: key("emma"), value: previous });
  await page.reload();
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("8/10");
  await expect(page.getByRole("region", { name: "Test summary" })).toContainText("01:00");
  await expect(page.getByRole("button", { name: "Review answers" })).toHaveCount(0);
});

test("stale windows cannot alter a submitted result or answer into a reset paper", async ({ page, context }) => {
  await begin(page);
  const stale = await context.newPage();
  await stale.addInitScript(() => {
    window.addEventListener("storage", event => event.stopImmediatePropagation(), true);
    window.addEventListener("focus", event => event.stopImmediatePropagation(), true);
    document.addEventListener("visibilitychange", event => event.stopImmediatePropagation(), true);
  });
  await stale.goto("/#final-test");
  await expect(stale.getByRole("radio").nth(0)).toBeVisible();
  await page.getByRole("radio").nth(0).check();
  await submit(page);
  await stale.getByRole("radio").nth(1).click();
  await expect(stale.getByRole("region", { name: "Test summary" })).toContainText("1/20");
  expect((await saved(page)).answers).toEqual({ location: 0 });
  const reset = async () => {
    await page.getByRole("button", { name: "Academy", exact: true }).click();
    await page.getByRole("button", { name: "Reset progress", exact: true }).click();
    await page.getByRole("button", { name: "Reset all progress" }).click();
  };
  await reset();
  await openTest(page);
  await page.getByRole("button", { name: "Begin 30-minute test" }).click();
  await stale.reload();
  await expect(stale.getByRole("radio").nth(0)).toBeVisible();
  await reset();
  await stale.getByRole("radio").nth(0).click();
  await expect(stale.getByRole("button", { name: "Begin 30-minute test" })).toBeVisible();
  expect(await saved(page)).toMatchObject({ status: "idle", answers: {}, result: null });
  await stale.close();
});

test("unchanged focus and visibility checks avoid duplicate test saves", async ({ page }) => {
  await begin(page);
  const writes = await page.evaluate(() => {
    let count = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.endsWith(".final-test")) count++;
      original.call(this, key, value);
    };
    for (let i = 0; i < 3; i++) {
      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
    }
    return count;
  });
  expect(writes).toBe(0);
});

test("test and helper fit narrow screens with unique input labels and keyboard navigation", async ({ page }) => {
  await begin(page, "Responsive");
  await page.getByRole("button", { name: "Open practice REPL" }).click();
  await run(page, "help");
  for (const width of [320, 390, 600, 760, 768, 1024, 1280, 1340, 1366, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.locator(".app-header").evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(width);
    await jump(page, 20).click();
    await expect(jump(page, 20)).toBeInViewport();
    await page.getByRole("button", { name: "Final test", exact: true }).focus();
    await expect(page.getByRole("button", { name: "Final test", exact: true })).toBeInViewport();
  }
  await page.setViewportSize({ width: 1366, height: 1000 });
  await page.screenshot({ path: "/tmp/final-test-desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.screenshot({ path: "/tmp/final-test-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  const ids = await page.locator(".command-form input").evaluateAll(inputs => inputs.map(input => input.id));
  expect(new Set(ids).size).toBe(ids.length);
  await openTest(page);
  await jump(page, 1).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Which command shows your current working directory?" })).toBeFocused();
});
