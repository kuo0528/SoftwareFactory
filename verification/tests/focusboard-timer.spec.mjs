import { expect, test } from "@playwright/test";

test("focusboard-timer: defaults, validation, start/pause/reset, task binding, pomodoro increment, reload persistence, and focused delete", async ({
  page
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(msg.text());
    }
  });

  const response = await page.goto("/", { waitUntil: "networkidle" });
  expect(response).not.toBeNull();
  expect(response.status()).toBe(200);

  await expect(page.getByTestId("timer-panel")).toBeVisible();
  await expect(page.getByTestId("timer-mode")).toHaveAttribute("data-mode", "focus");
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "idle");
  await expect(page.getByTestId("timer-display")).toHaveText("25:00");
  await expect(page.getByTestId("timer-display")).toHaveAttribute("data-remaining-seconds", "1500");
  await expect(page.getByTestId("timer-preset-standard")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("timer-active-task")).toContainText("Free focus");
  await expect(page.getByTestId("timer-error")).toBeHidden();

  await page.getByTestId("timer-focus-minutes").fill("0");
  await page.getByTestId("timer-apply-settings").click();
  await expect(page.getByTestId("timer-error")).toBeVisible();
  await expect(page.getByTestId("timer-error")).toHaveAttribute("role", "alert");
  await expect(page.getByTestId("timer-display")).toHaveText("25:00");

  await page.getByTestId("timer-focus-minutes").fill("15");
  await page.getByTestId("timer-break-minutes").fill("3");
  await page.getByTestId("timer-apply-settings").click();
  await expect(page.getByTestId("timer-error")).toBeHidden();
  await expect(page.getByTestId("timer-display")).toHaveText("15:00");

  await page.getByTestId("timer-mode-break").click();
  await expect(page.getByTestId("timer-mode")).toHaveAttribute("data-mode", "break");
  await expect(page.getByTestId("timer-display")).toHaveText("03:00");
  await page.getByTestId("timer-mode-focus").click();
  await expect(page.getByTestId("timer-display")).toHaveText("15:00");

  await page.getByTestId("timer-preset-standard").click();
  await expect(page.getByTestId("timer-display")).toHaveText("25:00");
  await page.getByTestId("timer-preset-test").click();
  await expect(page.getByTestId("timer-preset-test")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("timer-display")).toHaveText("00:03");

  await page.getByTestId("task-input").fill("Deep Work API");
  await page.getByTestId("task-submit").click();
  await page.getByTestId("task-input").fill("Write Verification Docs");
  await page.getByTestId("task-submit").click();

  const firstTask = page.getByTestId("task-item").nth(0);
  const secondTask = page.getByTestId("task-item").nth(1);
  await firstTask.getByTestId("task-focus").click();
  await expect(firstTask).toHaveAttribute("data-focused", "true");
  await expect(firstTask.getByTestId("task-focus")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("timer-active-task")).toContainText("Deep Work API");

  await page.getByTestId("timer-start").click();
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "running");
  await expect(page.getByTestId("timer-display")).toHaveText("00:02", { timeout: 4000 });

  await page.getByTestId("timer-pause").click();
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "paused");
  await expect(page.getByTestId("timer-start")).toHaveText("Resume");

  await secondTask.getByTestId("task-focus").click();
  await expect(secondTask).toHaveAttribute("data-focused", "true");
  await expect(firstTask).toHaveAttribute("data-focused", "false");
  await expect(page.getByTestId("timer-active-task")).toContainText("Write Verification Docs");
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "paused");
  await expect(page.getByTestId("timer-display")).toHaveText("00:02");

  await page.getByTestId("timer-start").click();
  await expect(page.getByTestId("timer-mode")).toHaveAttribute("data-mode", "break", {
    timeout: 6000
  });
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "idle");
  await expect(page.getByTestId("timer-display")).toHaveText("00:02");
  await expect(page.getByTestId("timer-announcement")).toBeVisible();
  await expect(secondTask.getByTestId("task-pomodoros")).toHaveAttribute("data-pomodoro-count", "1");
  await expect(firstTask.getByTestId("task-pomodoros")).toHaveAttribute("data-pomodoro-count", "0");

  await page.reload({ waitUntil: "networkidle" });
  const reloadedSecondTask = page.getByTestId("task-item").nth(1);
  await expect(reloadedSecondTask.getByTestId("task-pomodoros")).toHaveAttribute(
    "data-pomodoro-count",
    "1"
  );
  await expect(reloadedSecondTask).toHaveAttribute("data-focused", "true");
  await expect(page.getByTestId("timer-mode")).toHaveAttribute("data-mode", "break");
  await expect(page.getByTestId("timer-display")).toHaveText("00:02");

  await page.getByTestId("timer-start").click();
  await expect(page.getByTestId("timer-mode")).toHaveAttribute("data-mode", "focus", {
    timeout: 5000
  });
  await expect(page.getByTestId("timer-display")).toHaveText("00:03");
  await expect(reloadedSecondTask.getByTestId("task-pomodoros")).toHaveAttribute(
    "data-pomodoro-count",
    "1"
  );

  await page.getByTestId("timer-start").click();
  await expect(page.getByTestId("timer-display")).toHaveText("00:02", { timeout: 4000 });
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "paused");
  await expect(page.getByTestId("timer-display")).toHaveText("00:02");

  await page.getByTestId("timer-reset").click();
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "idle");
  await expect(page.getByTestId("timer-display")).toHaveText("00:03");

  await page.getByTestId("timer-start").click();
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "running");
  await page.getByTestId("task-item").nth(1).getByTestId("task-delete").click();
  await expect(page.getByTestId("task-item")).toHaveCount(1);
  await expect(page.getByTestId("timer-status")).toHaveAttribute("data-status", "idle");
  await expect(page.getByTestId("timer-display")).toHaveText("00:03");
  await expect(page.getByTestId("timer-active-task")).toContainText("Free focus");

  const storedTasks = await page.evaluate(() => window.localStorage.getItem("focusboard.tasks.v1"));
  const storedTimer = await page.evaluate(() => window.localStorage.getItem("focusboard.timer.v1"));
  expect(storedTasks).not.toBeNull();
  expect(storedTimer).not.toBeNull();
  expect(JSON.parse(storedTimer).activeTaskId).toBeNull();
  expect(errors, `Unexpected runtime errors: ${errors.join(" | ")}`).toEqual([]);
});
