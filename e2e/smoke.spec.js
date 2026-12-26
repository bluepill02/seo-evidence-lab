import { test, expect } from "@playwright/test";

test("production homepage and CTR example work", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto("./");
  expect(response.status()).toBe(200);
  await expect(page).toHaveTitle(/SEO Evidence Lab/);
  await page.getByRole("button", { name: "Calculate decomposition" }).click();
  const ctr = page.locator("#ctr");
  await expect(ctr.getByText("8.40%", { exact: true })).toBeVisible();
  await expect(ctr.getByText("5.20%", { exact: true })).toBeVisible();
  await expect(ctr.getByText("-3.20 pp", { exact: true })).toHaveCount(2);
  await expect(ctr.getByText("0.00 pp", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("invalid input is rejected and example can be restored", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .getByRole("textbox", { name: "CSV data" })
    .fill("segment,i0,c0,i1,c1\nInvalid,0,1,10,1");
  await page.getByRole("button", { name: "Calculate decomposition" }).click();
  await expect(page.locator("#ctr").getByRole("alert")).toContainText(
    "positive impressions",
  );
  await page.getByRole("button", { name: "Load example" }).click();
  await expect(page.locator("#ctr").getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "Calculate decomposition" }).click();
  await expect(page.getByText("8.40%", { exact: true })).toBeVisible();
});

test("HTML comparison detects the example noindex change", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Compare snapshots" }).click();
  const regression = page.locator("#regression");
  await expect(
    regression.getByText("robots: changed", { exact: true }),
  ).toBeVisible();
  await expect(
    regression
      .locator("pre")
      .filter({ hasText: "After: robots: noindex,follow" }),
  ).toBeVisible();
  await expect(
    regression.getByText("canonical: unchanged", { exact: true }),
  ).toBeVisible();
});
