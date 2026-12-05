import { expect, test } from "@playwright/test";

import { db, pickRole, setRole, signUp } from "./helpers";

test("a contributor's question goes live only after an admin approves it", async ({ browser }) => {
  const admin = await browser.newPage();
  const writer = await browser.newPage();
  const prompt = "What does Array.prototype.at(-1) return?";

  await signUp(admin, "Ada Admin", "ada-review@e2e.dev");
  await setRole("ada-review@e2e.dev", "admin");
  await signUp(writer, "Wren Writer", "wren@e2e.dev");

  // Players don't learn the contributor area exists.
  expect((await writer.goto("/contribute"))?.status()).toBe(404);

  // The admin promotes them from the users table.
  await admin.goto("/admin/users");
  await pickRole(admin, "Wren Writer", "Contributor");
  await expect(admin.getByText("Now a contributor").first()).toBeVisible();

  // The contributor proposes a question. No status picker: an admin decides.
  await writer.goto("/contribute/new");
  await expect(writer.locator("#q-status")).toHaveCount(0);
  await writer.fill("#q-prompt", prompt);
  for (const [i, text] of ["The first item", "The last item", "undefined"].entries()) {
    await writer.getByLabel(`Option ${"ABC"[i]}`, { exact: true }).fill(text);
  }
  await writer.getByLabel("Option D", { exact: true }).fill("It throws");
  await writer.getByLabel("Option B is correct").click();
  await writer.fill("#q-explanation", "Negative indexes count back from the end.");
  await writer.getByRole("button", { name: "Submit for review" }).click();
  await writer.waitForURL(/\/contribute\/submissions\/[a-f\d]{24}$/);
  const submissionUrl = writer.url();

  // Not live yet.
  expect(await db().collection("questions").countDocuments({ prompt })).toBe(0);

  // The admin sends it back with a note.
  await admin.goto("/admin/review");
  await admin.getByRole("link", { name: prompt }).click();
  await expect(async () => {
    await admin.getByRole("button", { name: "Request changes", pressed: false }).click();
    await expect(admin.locator("#review-note")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await admin.fill("#review-note", "Mention that it returns undefined for an empty array.");
  await admin.getByRole("button", { name: /Apply decisions/ }).click();
  await expect(admin.getByText("Decisions applied").first()).toBeVisible();

  // The contributor reads the note, fixes the explanation and resubmits.
  await writer.goto(submissionUrl);
  await expect(writer.getByRole("main")).toContainText(/changes requested/i);
  await expect(writer.getByRole("main")).toContainText("returns undefined for an empty array");
  await writer.fill(
    "#q-explanation",
    "Negative indexes count back from the end; an empty array gives undefined."
  );
  await writer.getByRole("button", { name: "Resubmit" }).click();
  await expect(writer.getByText("Resubmitted").first()).toBeVisible();

  // The admin approves it with the keyboard, and it goes live.
  await admin.goto("/admin/review");
  await admin.getByRole("link", { name: prompt }).click();
  // The shortcut works once the page has hydrated, so retry it until it takes.
  const apply = admin.getByRole("button", { name: /Apply decisions \(1 ✓, 0 ✎, 0 ✕\)/ });

  await expect(async () => {
    await admin.keyboard.press("a");
    await expect(apply).toBeEnabled({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await apply.click();
  await admin.waitForURL("/admin/review");

  await expect
    .poll(() => db().collection("questions").findOne({ prompt }))
    .toMatchObject({ status: "published", explanation: expect.stringContaining("empty array") });

  await writer.goto(submissionUrl);
  await expect(writer.getByRole("main")).toContainText(/approved/i);

  // Specs share one database, and later ones count the seeded React questions.
  await db().collection("questions").deleteOne({ prompt });
});

test("an admin can fix a proposed question and approve their version", async ({ browser }) => {
  const admin = await browser.newPage();
  const writer = await browser.newPage();
  const typo = "Wich hook memoizes a callback?";
  const fixed = "Which hook memoizes a callback?";

  await signUp(admin, "Ed Editor", "ed@e2e.dev");
  await setRole("ed@e2e.dev", "admin");
  await signUp(writer, "Tia Typo", "tia@e2e.dev");
  await setRole("tia@e2e.dev", "contributor");

  await writer.goto("/contribute/new");
  await writer.fill("#q-prompt", typo);
  for (const [i, text] of ["useMemo", "useCallback", "useRef", "useId"].entries()) {
    await writer.getByLabel(`Option ${"ABCD"[i]}`, { exact: true }).fill(text);
  }
  await writer.getByLabel("Option B is correct").click();
  await writer.fill("#q-explanation", "useCallback keeps the same function between renders.");
  await writer.getByRole("button", { name: "Submit for review" }).click();
  await writer.waitForURL(/\/contribute\/submissions\/[a-f\d]{24}$/);
  const submissionUrl = writer.url();

  // The admin fixes the typo instead of sending it back.
  await admin.goto("/admin/review");
  await admin.getByRole("link", { name: typo }).click();
  await expect(async () => {
    await admin.getByRole("button", { name: "Edit and approve" }).click();
    await expect(admin.locator("#q-prompt")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await admin.fill("#q-prompt", fixed);
  await admin.getByRole("button", { name: "Approve my version" }).click();
  await expect(admin.getByRole("main")).toContainText("Approving your edited version");
  await admin.getByRole("button", { name: /Apply decisions \(1 ✓, 0 ✎, 0 ✕\)/ }).click();
  await admin.waitForURL("/admin/review");

  await expect
    .poll(() => db().collection("questions").findOne({ prompt: fixed }))
    .toMatchObject({ status: "published" });
  expect(await db().collection("questions").countDocuments({ prompt: typo })).toBe(0);

  await writer.goto(submissionUrl);
  await expect(writer.getByRole("main")).toContainText("An admin adjusted this question");

  await db().collection("questions").deleteOne({ prompt: fixed });
});

test("withdrawing the only question removes the submission without an error", async ({ page }) => {
  const prompt = "Is this question about to be withdrawn?";

  await signUp(page, "Will Withdraw", "will@e2e.dev");
  await setRole("will@e2e.dev", "contributor");

  await page.goto("/contribute/new");
  await page.fill("#q-prompt", prompt);
  for (const [i, text] of ["Yes", "No"].entries()) {
    await page.getByLabel(`Option ${"AB"[i]}`, { exact: true }).fill(text);
  }
  await page.getByRole("button", { name: "Remove option C" }).click();
  await page.getByRole("button", { name: "Remove option C" }).click();
  await page.getByLabel("Option A is correct").click();
  await page.fill("#q-explanation", "It is withdrawn right after this.");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.waitForURL(/\/contribute\/submissions\/[a-f\d]{24}$/);

  // Retried until hydrated; only opens the dialog, never clicks its confirm button.
  // By name: toasts are dialogs too.
  const dialog = page.getByRole("dialog", { name: "Withdraw question 1?" });

  await expect(async () => {
    if (!(await dialog.isVisible())) {
      await page.getByRole("button", { name: "Withdraw", exact: true }).click({ timeout: 1000 });
    }
    await expect(dialog).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  await dialog.getByRole("button", { name: "Withdraw" }).click();

  await page.waitForURL("/contribute");
  await expect(page.getByText("Question withdrawn").first()).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(prompt);
  expect(
    await db().collection("submissions").countDocuments({ "items.fields.prompt": prompt })
  ).toBe(0);
});

test("an admin can decline a proposed question with a reason", async ({ browser }) => {
  const admin = await browser.newPage();
  const writer = await browser.newPage();
  const prompt = "Is jQuery the best way to build a React app?";
  const reason = "Opinion question with no single right answer.";

  await signUp(admin, "Dana Admin", "dana@e2e.dev");
  await setRole("dana@e2e.dev", "admin");
  await signUp(writer, "Opi Nion", "opi@e2e.dev");
  await setRole("opi@e2e.dev", "contributor");

  await writer.goto("/contribute/new");
  await writer.fill("#q-prompt", prompt);
  for (const [i, text] of ["Yes", "No", "Sometimes", "Always"].entries()) {
    await writer.getByLabel(`Option ${"ABCD"[i]}`, { exact: true }).fill(text);
  }
  await writer.getByLabel("Option B is correct").click();
  await writer.fill("#q-explanation", "React manages the DOM itself.");
  await writer.getByRole("button", { name: "Submit for review" }).click();
  await writer.waitForURL(/\/contribute\/submissions\/[a-f\d]{24}$/);
  const submissionUrl = writer.url();

  await admin.goto("/admin/review");
  await admin.getByRole("link", { name: prompt }).click();
  const note = admin.getByLabel("Reason for declining");

  await expect(async () => {
    await admin
      .getByRole("button", { name: "Decline", exact: true, pressed: false })
      .click({ timeout: 1000 });
    await expect(note).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });

  // A reason is required.
  const apply = admin.getByRole("button", { name: /Apply decisions \(0 ✓, 0 ✎, 1 ✕\)/ });

  await expect(apply).toBeDisabled();
  await note.fill(reason);
  await apply.click();
  await admin.waitForURL("/admin/review");

  expect(await db().collection("questions").countDocuments({ prompt })).toBe(0);

  await writer.goto(submissionUrl);
  const main = writer.getByRole("main");

  await expect(main).toContainText(/declined this submission/i);
  await expect(main).toContainText(reason);
  await expect(main.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);
  await expect(main.getByRole("button", { name: "Fix", exact: true })).toHaveCount(0);
});

test("a contributor can replace and remove a picked import file", async ({ page }) => {
  await signUp(page, "Ivy Import", "ivy@e2e.dev");
  await setRole("ivy@e2e.dev", "contributor");
  await page.goto("/contribute/import");

  const main = page.getByRole("main");
  const picker = page.locator('input[type="file"]');
  const example = main.locator("details", { hasText: "Example file" });
  const row = {
    type: "single",
    prompt: "Which hook keeps a value between renders without re-rendering?",
    options: ["useRef", "useState", "useMemo", "useEffect"],
    correct: [0],
    explanation: "A ref holds a mutable value, and changing it doesn't trigger a render.",
    difficulty: "easy",
  };
  const file = (name: string, questions: object[]) => ({
    name,
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, category: "react", questions })),
  });

  // Before a file is picked, the guide is open.
  await expect(example).toHaveAttribute("open", "");

  await picker.setInputFiles(file("first.json", [row, { ...row, prompt: "?" }]));
  await expect(main).toContainText("first.json");
  await expect(main).toContainText(/2 row\(s\)\s*·\s*1 valid/);
  await expect(main.getByRole("button", { name: /submit 1 valid/i })).toBeVisible();
  await expect(example).not.toHaveAttribute("open");

  // Picking another file replaces the first one and its preview.
  await picker.setInputFiles(file("second.json", [row]));
  await expect(main).toContainText("second.json");
  await expect(main).not.toContainText("first.json");
  await expect(main).toContainText(/1 row\(s\)\s*·\s*1 valid/);

  // Removing it brings the drop zone back, with nothing to submit.
  await main.getByRole("button", { name: "Remove second.json" }).click();
  await expect(main).toContainText(/drop a \.json file/i);
  await expect(main).not.toContainText("second.json");
  await expect(main.getByRole("button", { name: /submit/i })).toHaveCount(0);
  await expect(picker).toBeFocused();
  await expect(example).toHaveAttribute("open", "");
});
