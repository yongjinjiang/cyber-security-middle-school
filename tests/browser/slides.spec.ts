import { test, expect } from "@playwright/test";

test("command slides show history, a sandbox REPL, and before/after buildings", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("textbox", { name: "First name" }).fill("Mia");
  await page.getByRole("button", { name: "Start Learning" }).click();
  await page.getByRole("button", { name: "Command slides" }).click();
  await expect(page).toHaveURL(/#slides\/building$/);
  await expect(
    page.getByRole("heading", { name: "Your computer is a building" }),
  ).toBeVisible();
  await expect(page.locator(".slide-body")).toContainText(
    "/home/mia/notes/commands.txt",
  );

  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/#slides\/pwd$/);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Take the elevator" }),
  ).toBeVisible();

  // Demo button runs in the REPL and the "you are here" marker moves.
  // Demo steps are numbered; the next one is highlighted and later ones explain why.
  const step2 = page.getByRole("button", { name: "Step 2: cd public" });
  await expect(step2).toHaveAttribute("title", /Do step 1 first/);
  await page
    .getByRole("button", { name: "Step 1 (next): cd /cyberlab" })
    .click();
  await expect(
    page.getByRole("button", { name: "Step 1 (done): cd /cyberlab" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Step 2 (next): cd public" }),
  ).toHaveClass(/is-next/);
  await expect(page.locator(".terminal-log")).toContainText("cd /cyberlab");
  const after = page.locator(".diff-panels figure").last();
  await expect(after.locator('.is-here[data-path="/cyberlab"]')).toBeVisible();
  await expect(page.locator(".diff-effect")).toContainText(
    "Rode the elevator to the “cyberlab” floor",
  );

  // File changes: new item glows in "after", removed item marked in "before".
  await page.goto("/#slides/rm");
  await expect(
    page.getByRole("heading", { name: "The paper shredder" }),
  ).toBeVisible();
  const terminal = page.getByRole("textbox", { name: "Terminal command" });
  await terminal.fill("touch oops.txt");
  await terminal.press("Enter");
  await expect(page.locator(".diff-panels .paper.is-added")).toContainText(
    "oops.txt",
  );
  await terminal.fill("rm oops.txt");
  await terminal.press("Enter");
  await expect(
    page.locator(".diff-panels figure").first().locator(".paper.is-removed"),
  ).toContainText("oops.txt");
  await expect(page.locator(".diff-effect")).toContainText("Shredded");

  // Non-file commands get an illustrative effect and an unchanged building.
  await page.getByRole("button", { name: /ping/ }).first().click();
  await page
    .getByRole("button", { name: "Step 1 (next): ping server.cyberlab.local" })
    .click();
  await expect(page.locator(".diff-heading")).toContainText(
    "Nothing in the building changed",
  );

  // The slide sandbox never touches mission progress.
  await page.getByRole("button", { name: "Academy" }).click();
  await expect(page.getByText("0/8")).toBeVisible();
  await expect(page.locator(".terminal-log")).not.toContainText("ping");

  // Every slide fits narrow phones without sideways scrolling.
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const id of ["building", "paths", "mv", "echo", "ssh"]) {
      await page.goto(`/#slides/${id}`);
      await expect(page.locator(".slide-card h1")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${id} at ${width}px`,
      ).toBeLessThanOrEqual(width);
    }
  }
  expect(errors).toEqual([]);
});
