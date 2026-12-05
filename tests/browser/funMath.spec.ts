import { expect, test } from "@playwright/test";

test("Fun math supports discovery, complete solution, navigation and isolated progress", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("textbox", { name: "First name" }).fill("MathExplorer");
  await page.getByRole("button", { name: "Start Learning" }).click();
  const terminal = page.getByRole("textbox", { name: "Terminal command" });
  await terminal.fill("pwd");
  await terminal.press("Enter");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  const before = await page.evaluate(() =>
    localStorage.getItem("cyberlab.student.mathexplorer.state"),
  );
  await page.getByRole("button", { name: "Fun math", exact: true }).click();
  await expect(page).toHaveURL(/#fun-math$/);
  await expect(
    page.getByRole("heading", { name: "The two-remainder mystery" }),
  ).toBeVisible();
  await expect(page.locator(".math-step")).toHaveCount(0);
  const number = page.getByLabel("Try any whole number from 100 to 999");
  await number.fill("１４２");
  await expect(page.locator(".math-division.is-match")).toHaveCount(2);
  await expect(page.locator("#math-number-result")).toContainText(
    "142 = 9 × 15 + 7",
  );
  await number.fill("127");
  await expect(page.locator(".math-division.is-match")).toHaveCount(1);
  await number.fill("1000");
  await expect(page.locator("#math-number-result")).toContainText(
    "Enter a whole number",
  );
  const count = page.getByLabel("How many numbers fit?");
  await count.fill("19");
  await count.press("Enter");
  await expect(page.getByRole("status")).toContainText("starting number");
  await count.fill("２０");
  await count.press("Enter");
  await expect(page.getByRole("status")).toContainText("Exactly!");
  await page.getByRole("button", { name: "Start the guided solution" }).click();
  await expect(page.locator(".math-step")).toHaveCount(1);
  await expect(page.locator(".math-step").first()).toBeFocused();
  await page.getByRole("button", { name: "Show step 2" }).click();
  await expect(page.locator(".math-step").nth(1)).toBeFocused();
  await expect(page.locator("#math-step-1")).toBeInViewport();
  await expect(
    page.getByRole("row", { name: "142 142 = 9 × 15 + 7 7 ✓ Both clues!" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show all steps" }).click();
  await expect(page.locator(".math-step")).toHaveCount(5);
  await expect(page.locator(".math-number-list li")).toHaveCount(20);
  await page
    .getByRole("button", { name: "Next match (+45)", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Jump explorer" }),
  ).toContainText("187 · 1 jump · 2 numbers visited");
  for (let i = 1; i < 19; i++)
    await page
      .getByRole("button", { name: "Next match (+45)", exact: true })
      .click();
  await expect(
    page.getByRole("button", { name: "Next match (+45)", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("region", { name: "Jump explorer" }),
  ).toContainText("997 · 19 jumps · 20 numbers visited");
  await expect(page.getByRole("button", { name: "Back to 142" })).toBeFocused();
  await page.getByRole("button", { name: "Back to 142" }).click();
  await expect(
    page.getByRole("region", { name: "Jump explorer" }),
  ).toContainText("142 · 0 jumps · 1 number visited");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("cyberlab.student.mathexplorer.state"),
    ),
  ).toBe(before);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "The two-remainder mystery" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "The two-remainder mystery" }),
  ).toBeVisible();
  for (const width of [320, 390, 700, 768, 1024, 1200, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole("button", { name: "Show all steps" }).click();
    // The reveal scrolls/focuses on the next animation frame. Let that finish
    // before testing whether focusing the header scrolls it into view.
    await expect(page.locator(".math-step").first()).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByRole("button", { name: "Fun math", exact: true }).focus();
    await expect(
      page.getByRole("button", { name: "Fun math", exact: true }),
    ).toBeInViewport();
    await page.getByRole("button", { name: "Hide solution" }).click();
    await expect(page.locator("#solution-title")).toBeFocused();
    for (const name of ["Academy", "Fun math"]) {
      await page.getByRole("button", { name, exact: true }).click();
      const bounds = await page.evaluate(() => ({
        header: document.querySelector(".app-header")!.getBoundingClientRect()
          .bottom,
        main: document.querySelector("main")!.getBoundingClientRect().top,
        nav: document.querySelector(".view-switch")!.getBoundingClientRect()
          .bottom,
      }));
      expect(bounds.nav).toBeLessThanOrEqual(bounds.header);
      expect(bounds.header).toBeLessThanOrEqual(bounds.main);
    }
  }
  expect(errors).toEqual([]);
});

test("Fun math cold deep links survive onboarding and browser history", async ({
  page,
}) => {
  await page.goto("/#fun-math");
  await page.getByRole("textbox", { name: "First name" }).fill("ColdStart");
  await page.getByRole("button", { name: "Start Learning" }).click();
  await expect(
    page.getByRole("heading", { name: "The two-remainder mystery" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Academy", exact: true }).click();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "The two-remainder mystery" }),
  ).toBeVisible();
  await page.goForward();
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  await page.goto("/#fun-math");
  await expect(
    page.getByRole("heading", { name: "The two-remainder mystery" }),
  ).toBeVisible();
});

test("all views keep account controls aligned and phone headers compact", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "First name" }).fill("Ann");
  await page.getByRole("button", { name: "Start Learning" }).click();
  for (const width of [320, 390, 600, 760, 1280, 1340, 1366, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of [
      "Academy",
      "Command slides",
      "Keyboard tricks",
      "Hardening lab",
      "Fun math",
    ]) {
      await page.getByRole("button", { name, exact: true }).click();
      const bounds = await page.evaluate(() => {
        const rect = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect();
        const brand = rect(".brand"),
          controls = rect(".header-right"),
          header = rect(".app-header"),
          nav = rect(".view-switch");
        return {
          brandCenter: brand.top + brand.height / 2,
          controlsCenter: controls.top + controls.height / 2,
          headerHeight: header.height,
          headerBottom: header.bottom,
          navBottom: nav.bottom,
          scroll: document.querySelector(".app-header")!.scrollWidth,
        };
      });
      expect(
        Math.abs(bounds.brandCenter - bounds.controlsCenter),
      ).toBeLessThanOrEqual(1);
      expect(bounds.navBottom).toBeLessThanOrEqual(bounds.headerBottom);
      expect(bounds.scroll).toBeLessThanOrEqual(width);
      if (width <= 760 || width > 1340)
        expect(bounds.headerHeight).toBeLessThanOrEqual(88);
    }
  }
});
