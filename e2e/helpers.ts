import { type Page, expect } from "@playwright/test";
import { MongoClient } from "mongodb";
import { readFileSync } from "node:fs";

import { PASSWORD } from "./constants";

let client: MongoClient | null = null;

/** The e2e database, for test setup and for looking up answers. */
export function db() {
  client ??= new MongoClient(process.env.MONGODB_URI!);

  return client.db(process.env.MONGODB_DB);
}

/** The newest link emailed to `email` (from the EMAIL_OUTBOX_FILE written by the console mailer). */
export async function emailedLink(email: string, after = 0) {
  for (let i = 0; i < 40; i++) {
    const lines = readFileSync(process.env.EMAIL_OUTBOX_FILE!, { encoding: "utf8", flag: "a+" })
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { to: string; text: string });
    const mine = lines.filter((m) => m.to === email);

    if (mine.length > after) {
      const link = mine.at(-1)!.text.match(/https?:\/\/\S+/)?.[0];

      if (link) return { link, count: mine.length };
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`no email for ${email}`);
}

/** Sign up and follow the verification link, which signs the user in. */
export async function signUp(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await page.fill("#sign-up-name", name);
  await page.fill("#sign-up-email", email);
  await page.fill("#sign-up-password", PASSWORD);
  await page.fill("#sign-up-confirm", PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/check-email/);

  const { link, count } = await emailedLink(email);

  await page.goto(link);
  await page.waitForLoadState("networkidle");

  return count;
}

export async function signIn(page: Page, email: string, next = "/profile") {
  await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
  await page.fill("#sign-in-email", email);
  await page.fill("#sign-in-password", PASSWORD);
  await page.click('form button[type="submit"]');
}

/**
 * Pick a role from a user's actions menu (Role submenu). Retried: a click
 * that lands before the users table hydrates opens nothing.
 */
export async function pickRole(page: Page, userName: string, label: string) {
  await expect(async () => {
    await page.getByRole("button", { name: `Actions for ${userName}` }).click({ timeout: 2000 });
    await page.getByRole("menuitem", { name: "Role" }).hover({ timeout: 2000 });
    await page.getByRole("menuitemradio", { name: label, exact: true }).click({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
}

export async function setRole(email: string, role: "admin" | "contributor" | "user") {
  await db().collection("user").updateOne({ email }, { $set: { role } });
}

/** Start a 5-question React quiz from the setup page. */
export async function startReactQuiz(page: Page) {
  await page.goto("/play/react");
  await page.locator("label", { hasText: /^5$/ }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await page.waitForURL(/\/quiz\/[a-f0-9]{24}$/);
}

type StoredQuestion = {
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionIds: string[];
};

/** Markdown marks don't survive rendering, so compare prompts without them. */
const plain = (text: string) => text.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();

/**
 * The stored question behind what's on screen. Prompts are stored as markdown
 * but read back rendered, so match the options exactly (they're plain text)
 * and the prompt without its markdown.
 */
async function findShownQuestion(prompt: string, options: string[]) {
  const candidates = await db()
    .collection<StoredQuestion>("questions")
    .find({ "options.text": { $all: options }, options: { $size: options.length } })
    .toArray();
  const question = candidates.find((q) => plain(q.prompt) === plain(prompt));

  if (!question) throw new Error(`No stored question matches "${prompt}"`);

  return question;
}

/**
 * Answer every question on screen, right or wrong per `right(index)`, using
 * the answer key from the database, then open the results.
 */
export async function playThrough(page: Page, right: (index: number) => boolean) {
  const header = await page.getByText(/^Question \d+ of \d+$/).innerText();
  const total = Number(header.match(/of (\d+)/)![1]);

  for (let i = 0; i < total; i++) {
    await page.getByText(`Question ${i + 1} of ${total}`, { exact: true }).waitFor();

    const buttons = page.locator(
      '[role=radiogroup] button, [role=group][aria-label^="Pick"] button'
    );
    const prompt = (await page.locator('main [data-slot="markdown"]').first().innerText()).trim();
    const texts = (await buttons.allInnerTexts()).map((t) => t.slice(1).trim());
    const question = await findShownQuestion(prompt, texts);
    const correct = question.options
      .filter((o) => question.correctOptionIds.includes(o.id))
      .map((o) => o.text);
    const picks = right(i) ? correct : [texts.find((t) => !correct.includes(t))!];

    for (const text of picks) await buttons.filter({ hasText: text }).first().click();
    await page.getByRole("button", { name: "Submit" }).click();
    // The verdict under the question, not some other status on the page.
    await expect(page.getByRole("main").getByRole("status").first()).toBeVisible();
    if (i < total - 1) await page.getByRole("button", { name: "Next" }).click();
  }
  await page.getByRole("button", { name: "See results" }).click();
  await page.waitForURL(/\/results$/);

  return total;
}
