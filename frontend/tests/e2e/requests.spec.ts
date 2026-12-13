import { expect, test } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

test("production API transport honors caller cancellation, timeouts and blob responses", async ({ page }) => {
  test.setTimeout(90_000);
  const directory = await mkdtemp(path.join(tmpdir(), "followtrace-requests-"));
  try {
    await build(directory, "requests.tsx");
    await page.route("http://localhost:8000/component", route => route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }));
    await page.route("**/transport-blob", route => route.fulfill({ contentType: "text/csv", body: "synthetic_blob" }));
    let filename = "followtrace_growth_2026-01-01_2026-02-01.csv";
    await page.route("**/transport-download", route => route.fulfill({ contentType: "text/csv", headers: { "Content-Disposition": `attachment; filename="${filename}"` }, body: "synthetic_download" }));
    const pending: (() => void)[] = [];
    await page.route(/\/transport-(abort|timeout)$/, async route => {
      await new Promise<void>(resolve => pending.push(resolve));
      await route.fulfill({ json: {} }).catch(() => {});
    });
    await page.goto("http://localhost:8000/component");
    await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    await page.getByRole("button", { name: "Read blob" }).click();
    await expect(page.getByLabel("Request result")).toHaveText("synthetic_blob");
    await page.getByRole("button", { name: "Read download" }).click();
    await expect(page.getByLabel("Request result")).toHaveText(filename + "|synthetic_download");
    filename = "unsafe.html";
    await page.getByRole("button", { name: "Read download" }).click();
    await expect(page.getByLabel("Request result")).toHaveText("null|synthetic_download");
    await page.getByRole("button", { name: "Start cancellable request" }).click();
    await expect.poll(() => pending.length).toBe(1);
    await page.getByRole("button", { name: "Cancel request" }).click();
    await expect(page.getByLabel("Request result")).not.toHaveText("Pending");
    await expect(page.getByLabel("Request result")).not.toHaveText("API request timed out");
    await page.getByRole("button", { name: "Start timeout" }).click();
    await expect(page.getByLabel("Request result")).toHaveText("API request timed out");
    pending.forEach(resolve => resolve());
  } finally { await rm(directory, { recursive: true, force: true }); }
});
