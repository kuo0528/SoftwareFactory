import { expect, test } from "@playwright/test";

test("smoke: application loads without console or page errors and survives reload", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(msg.text());
    }
  });

  const targetUrl = process.env.APP_URL || "http://127.0.0.1:3000";
  const response = await page.goto(targetUrl, { waitUntil: "networkidle" });
  expect(response, "Expected an HTTP response from APP_URL").not.toBeNull();
  expect(response.status()).toBeLessThan(400);

  await expect(page.locator("body")).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("body")).toBeVisible();

  expect(errors, `Unexpected runtime errors: ${errors.join(" | ")}`).toEqual([]);
});
