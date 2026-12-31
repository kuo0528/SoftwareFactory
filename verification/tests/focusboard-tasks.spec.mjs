import { expect, test } from "@playwright/test";

test("focusboard-tasks: create, validate, toggle, filter, delete, and persist tasks across reload", async ({
  page,
  request
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(msg.text());
    }
  });

  const healthResponse = await request.get("/health");
  expect(healthResponse.status()).toBe(200);
  expect(await healthResponse.json()).toEqual({ status: "ok", app: "focusboard" });

  const pageResponse = await page.goto("/", { waitUntil: "networkidle" });
  expect(pageResponse).not.toBeNull();
  expect(pageResponse.status()).toBe(200);

  await expect(page.getByTestId("task-empty")).toBeVisible();
  await expect(page.getByTestId("task-count")).toHaveText("0 tasks remaining");
  await expect(page.getByTestId("task-error")).toBeHidden();

  await page.getByTestId("task-input").fill("   ");
  await page.getByTestId("task-submit").click();
  await expect(page.getByTestId("task-error")).toBeVisible();
  await expect(page.getByTestId("task-error")).toHaveAttribute("role", "alert");
  await expect(page.getByTestId("task-item")).toHaveCount(0);

  await page.getByTestId("task-input").fill("Draft MVP-1 spec");
  await page.getByTestId("task-submit").click();
  await page.getByTestId("task-input").fill("Record Playwright proof");
  await page.getByTestId("task-submit").click();

  await expect(page.getByTestId("task-error")).toBeHidden();
  await expect(page.getByTestId("task-empty")).toBeHidden();
  await expect(page.getByTestId("task-item")).toHaveCount(2);
  await expect(page.getByTestId("task-count")).toHaveText("2 tasks remaining");

  const firstItem = page.getByTestId("task-item").nth(0);
  await firstItem.getByTestId("task-toggle").click();
  await expect(firstItem.getByTestId("task-toggle")).toBeChecked();
  await expect(firstItem).toHaveAttribute("data-completed", "true");
  await expect(page.getByTestId("task-count")).toHaveText("1 task remaining");

  await page.getByTestId("filter-active").click();
  await expect(page.getByTestId("filter-active")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("filter-all")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("filter-completed")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("task-item")).toHaveCount(1);
  await expect(page.getByTestId("task-item").first()).toContainText("Record Playwright proof");

  await page.getByTestId("filter-completed").click();
  await expect(page.getByTestId("filter-completed")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("filter-active")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("task-item")).toHaveCount(1);
  await expect(page.getByTestId("task-item").first()).toContainText("Draft MVP-1 spec");

  await page.getByTestId("filter-all").click();
  await expect(page.getByTestId("filter-all")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("task-item")).toHaveCount(2);

  await page.getByTestId("task-item").nth(0).getByTestId("task-delete").click();
  await expect(page.getByTestId("task-item")).toHaveCount(1);
  await expect(page.getByTestId("task-item").first()).toContainText("Record Playwright proof");
  await expect(page.getByTestId("task-count")).toHaveText("1 task remaining");

  const storedBeforeReload = await page.evaluate(() => window.localStorage.getItem("focusboard.tasks.v1"));
  expect(storedBeforeReload).not.toBeNull();
  expect(JSON.parse(storedBeforeReload).map((item) => item.title)).toEqual(["Record Playwright proof"]);

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("task-item")).toHaveCount(1);
  await expect(page.getByTestId("task-item").first()).toContainText("Record Playwright proof");
  await expect(page.getByTestId("task-item").first().getByTestId("task-toggle")).not.toBeChecked();
  await expect(page.getByTestId("task-count")).toHaveText("1 task remaining");

  const storedAfterReload = await page.evaluate(() => window.localStorage.getItem("focusboard.tasks.v1"));
  expect(storedAfterReload).toBe(storedBeforeReload);
  expect(errors, `Unexpected runtime errors: ${errors.join(" | ")}`).toEqual([]);
});
