import { expect, test } from "@playwright/test";

import { pickRole, setRole, signIn, signUp } from "./helpers";

test("admins manage content and users; a banned user learns why", async ({ browser }) => {
  const admin = await browser.newPage();
  const player = await browser.newPage();

  await signUp(admin, "Ada Admin", "ada@e2e.dev");
  await setRole("ada@e2e.dev", "admin");
  await signUp(player, "Grace Player", "grace@e2e.dev");

  // Non-admins don't even learn the admin area exists.
  expect((await player.goto("/admin/users"))?.status()).toBe(404);

  // Content: create a category and a question.
  await admin.goto("/admin/categories");
  await admin.getByRole("button", { name: "New category" }).click();
  await admin.fill("#category-name", "CSS Tricks");
  await expect(admin.locator("#category-slug")).toHaveValue("css-tricks");
  await admin.getByRole("button", { name: "Create", exact: true }).click();
  // One table per track, so look for the row rather than a single tbody.
  await expect(admin.getByRole("row", { name: /CSS Tricks/ })).toBeVisible();

  await admin.goto("/admin/questions/new");
  await admin.fill("#q-prompt", "Which values are falsy in JavaScript?");
  for (const [i, text] of ["0", "''", "[]", "{}"].entries()) {
    await admin.getByLabel(`Option ${"ABCD"[i]}`, { exact: true }).fill(text);
  }
  await admin.getByText("Multiple", { exact: true }).click();
  await admin.getByLabel("Option A is correct").click();
  await admin.getByLabel("Option B is correct").click();
  await admin.fill("#q-explanation", "0 and '' are falsy; arrays and objects are always truthy.");
  await admin.getByRole("button", { name: "Create", exact: true }).click();
  await admin.waitForURL("/admin/questions");
  await expect(admin.locator("tbody tr").first()).toContainText("falsy");

  // Users: promote, demote, ban.
  await admin.goto("/admin/users");
  await expect(admin.getByRole("button", { name: "Actions for Ada Admin" })).toHaveCount(0);

  const actions = () => admin.getByRole("button", { name: "Actions for Grace Player" });

  const setRoleTo = (label: string) => pickRole(admin, "Grace Player", label);

  await setRoleTo("Admin");
  await expect(admin.getByText("Now an admin").first()).toBeVisible();
  expect((await player.goto("/admin"))?.status()).toBe(200);

  await setRoleTo("Player");
  await expect(admin.getByText("Now a player").first()).toBeVisible();

  await actions().click();
  await admin.getByRole("menuitem", { name: "Ban…" }).click();
  await admin.fill("#ban-reason", "Spamming answers");
  await admin.getByRole("dialog").getByRole("button", { name: "Ban" }).click();
  await expect(admin.getByText("User banned").first()).toBeVisible();

  // The ban ends the player's session, and sign-in explains it.
  await player.goto("/profile");
  await expect(player).toHaveURL(/\/sign-in/);
  await signIn(player, "grace@e2e.dev");

  const notice = player.getByRole("alert").filter({ hasText: /suspended/i });

  await expect(notice).toContainText("Spamming answers");
  await expect(notice.getByRole("link", { name: "contact support" })).toHaveAttribute(
    "href",
    /^mailto:/
  );

  // Unban: the player can sign in again.
  await actions().click();
  await admin.getByRole("menuitem", { name: "Unban" }).click();
  await expect(admin.getByText("Ban lifted").first()).toBeVisible();
  await signIn(player, "grace@e2e.dev");
  await player.waitForURL("/profile");
});

test("unknown pages show the 404 screen", async ({ page }) => {
  const response = await page.goto("/no-such-stage");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("main")).toContainText("stage not found");
});
