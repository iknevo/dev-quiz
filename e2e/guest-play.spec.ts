import { expect, test } from "@playwright/test";

import { playThrough, startReactQuiz } from "./helpers";

test("a guest plays a quiz, sees every explanation and the results", async ({ page, browser }) => {
  const leaks: string[] = [];

  // Nothing served before an answer may carry the answer key or the explanation.
  page.on("response", async (response) => {
    if (!/quiz\.(start|next|state)/.test(response.url())) return;

    const body = await response.text().catch(() => "");

    if (/correctOptionIds|explanation/.test(body)) leaks.push(response.url());
  });

  await page.goto("/");
  await page.getByRole("link", { name: "Press start" }).click();
  await expect(page).toHaveURL("/play");
  await expect(page.getByRole("link", { name: /^React(?! Native)/ })).toBeVisible();

  await startReactQuiz(page);

  const html = await (await page.request.get(page.url())).text();

  expect(html).not.toMatch(/correctOptionIds|"explanation"/);

  await playThrough(page, (i) => i % 2 === 0);

  const main = page.getByRole("main");

  await expect(main).toContainText("3 / 5");
  await expect(main.locator("section [data-slot=pixel-frame]")).toHaveCount(5);
  await expect(main).toContainText("Playing as a guest");
  expect(leaks).toEqual([]);

  // Another browser can't open this guest's results.
  const other = await browser.newPage();
  const response = await other.goto(page.url());

  expect(response?.status()).toBe(404);
  await other.close();
});
