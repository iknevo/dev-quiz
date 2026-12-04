import { expect, test } from "@playwright/test";

import { PASSWORD } from "./constants";
import { emailedLink, signUp } from "./helpers";

const NEW_PASSWORD = "pixel-pass-456";

test("settings: rename, change the password, then delete the account by email", async ({
  page,
}) => {
  const email = "sam@e2e.dev";
  const sent = await signUp(page, "Sam Settings", email);

  await page.goto("/settings");
  await page.fill("#settings-name", "Samira Settings");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Name saved")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Account menu for Samira Settings" })
  ).toBeVisible();

  await page.fill("#settings-current-password", "wrong-password");
  await page.fill("#settings-new-password", NEW_PASSWORD);
  await page.fill("#settings-confirm-password", NEW_PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("main")).toContainText("That password isn't right.");

  await page.fill("#settings-current-password", PASSWORD);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();

  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByRole("button", { name: "Email me the link" }).click();
  await page.waitForURL(/check-email\?type=delete/);

  const { link } = await emailedLink(email, sent);

  await page.goto(link);
  await page.waitForURL(/\/sign-in\?deleted=1/);
  await expect(page.getByRole("main")).toContainText(
    "Your account and all its data have been deleted."
  );

  await page.fill("#sign-in-email", email);
  await page.fill("#sign-in-password", NEW_PASSWORD);
  await page.click('form button[type="submit"]');
  await expect(page.getByRole("main")).toContainText("That email and password don't match.");
});
