import { expect, test, type Page } from "@playwright/test";

const start = async (page: Page, name: string, path = "/") => {
  await page.goto(path);
  await page.getByRole("textbox", { name: "First name" }).fill(name);
  await page.getByRole("button", { name: "Start Learning" }).click();
};
const total = (page: Page) => page.locator(".hard-total");

test("Hardening lab scores fixes, forensics and penalties, and saves per learner", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page, "Defender");
  const academyBefore = await page.evaluate(() =>
    localStorage.getItem("cyberlab.student.defender.state"),
  );
  await page
    .getByRole("button", { name: "Hardening lab", exact: true })
    .click();
  await expect(page).toHaveURL(/#hardening$/);
  await expect(
    page.getByRole("heading", { name: "Riverbend Library front-desk PC" }),
  ).toBeVisible();
  await expect(total(page)).toContainText("0 of 100 points");

  // Hidden evidence only appears after showing hidden files.
  const configPath = "C:\\ProgramData\\updater\\svc-config.txt";
  await expect(
    page.getByRole("button", { name: `Open ${configPath}` }),
  ).toHaveCount(0);
  await page.getByLabel("Show hidden files and folders").check();
  await page.getByRole("button", { name: `Open ${configPath}` }).click();
  await expect(page.getByLabel(`Contents of ${configPath}`)).toContainText(
    "listen_port=4444",
  );

  // Forensics: wrong, then right.
  const q1 = page.getByLabel(/Which network port number/);
  await q1.fill("80");
  await q1.press("Enter");
  await expect(page.getByText("Not correct yet")).toBeVisible();
  await q1.fill("4444");
  await q1.press("Enter");
  await expect(page.getByText("Solved · +10 points")).toBeVisible();
  await expect(total(page)).toContainText("10 of 100");

  // Fixes.
  await page.getByRole("button", { name: "Delete account frank" }).click();
  await page.getByRole("button", { name: "Remove admin from jortiz" }).click();
  await page.getByRole("button", { name: "Stop Telnet" }).click();
  await page
    .getByRole("checkbox", { name: /Windows Defender Firewall/ })
    .check();
  await page
    .getByRole("spinbutton", { name: "Minimum password length" })
    .fill("12");
  await expect(total(page)).toContainText("35 of 100");
  await expect(page.getByRole("list", { name: "Points earned" })).toContainText(
    "Removed unauthorized user frank",
  );

  // A trap: stopping a required service costs points.
  await page.getByRole("button", { name: "Stop Print Spooler" }).click();
  await expect(page.getByRole("list", { name: "Penalties" })).toContainText(
    "Stopped required service Print Spooler",
  );
  await expect(total(page)).toContainText("30 of 100");
  await page.getByRole("button", { name: "Start Print Spooler" }).click();
  await expect(page.getByRole("list", { name: "Penalties" })).toHaveCount(0);

  // README task: new standard user.
  const newUser = page.getByLabel("New account name");
  await newUser.fill("frank2!");
  await newUser.press("Enter");
  await expect(page.getByText("Use 1–20 lowercase letters")).toBeVisible();
  await newUser.fill("priya");
  await newUser.press("Enter");
  await expect(total(page)).toContainText("40 of 100");

  // Deleting evidence before answering loses the question.
  const notePath = "C:\\Users\\mchen\\Desktop\\message.txt";
  await page.getByRole("button", { name: `Delete ${notePath}` }).click();
  await expect(page.getByText("The evidence file was deleted")).toBeVisible();

  // Progress survives reload and stays with this learner only.
  await page.reload();
  await expect(total(page)).toContainText("40 of 100");
  await expect(page.getByText("Solved · +10 points")).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("cyberlab.student.defender.state"),
    ),
  ).toBe(academyBefore);

  // Answer key reveals what is left.
  await page.getByRole("button", { name: "Show answer key" }).click();
  await expect(
    page.getByRole("heading", { name: "Every scored item" }),
  ).toBeVisible();
  await expect(page.locator(".hard-key")).toContainText(
    "Removed hidden backdoor updater",
  );

  // Linux image is independent.
  await page.getByRole("button", { name: /Linux Mint 21/ }).click();
  await expect(
    page.getByRole("heading", { name: "Robotics club laptop" }),
  ).toBeVisible();
  await expect(total(page)).toContainText("0 of 100");
  await page.getByLabel("Show hidden files and folders").check();
  await expect(
    page.getByRole("button", { name: "Delete /usr/local/bin/.sysupdate" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Windows 11/ }).click();
  await expect(total(page)).toContainText("40 of 100");

  // Reset restores the original image after confirmation.
  await page.getByRole("button", { name: "Reset image" }).click();
  await page
    .getByRole("button", { name: "Yes, restore the original image" })
    .click();
  await expect(total(page)).toContainText("0 of 100");
  await expect(
    page.getByRole("button", { name: "Delete account frank" }),
  ).toBeVisible();

  // Another learner starts clean.
  await page.getByRole("button", { name: "Switch learner" }).click();
  await page.getByRole("textbox", { name: "First name" }).fill("Other");
  await page.getByRole("button", { name: "Start Learning" }).click();
  await expect(total(page)).toContainText("0 of 100");
  expect(errors).toEqual([]);
});

test("Hardening lab fits phones and desktops without sideways scrolling", async ({
  page,
}) => {
  await start(page, "Narrow", "/#hardening");
  await expect(
    page.getByRole("heading", { name: "Hardening lab" }),
  ).toBeVisible();
  await page.getByLabel("Show hidden files and folders").check();
  await page.getByRole("button", { name: "Show answer key" }).click();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    // On narrow screens the scoring report comes before the README.
    const order = await page.evaluate(() => ({
      report: document.querySelector(".hard-report")!.getBoundingClientRect()
        .top,
      readme: document.querySelector(".hard-readme")!.getBoundingClientRect()
        .top,
    }));
    if (width <= 1024) expect(order.report).toBeLessThan(order.readme);
  }
});
