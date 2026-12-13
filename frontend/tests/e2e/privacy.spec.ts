import { expect, test } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

test("privacy deletion requires scoped confirmation and successful reauthentication", async ({ page }) => {
  test.setTimeout(90_000);
  const directory = await mkdtemp(path.join(tmpdir(), "followtrace-privacy-"));
  try {
    await build(directory, "privacy.tsx", { syntheticAuth: true });
    await page.route("http://localhost:8000/component", route => route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }));
    let authorized = false;
    const deleted: { url: string; body: unknown }[] = [];
    await page.route("**/fixture/reauth", route => route.fulfill({ status: authorized ? 200 : 401 }));
    await page.route("**/api/v1/workspaces/**", route => {
      deleted.push({ url: route.request().url(), body: route.request().postDataJSON() });
      return route.fulfill({ json: { status: "deleted" } });
    });
    await page.goto("http://localhost:8000/component");
    await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    const open = page.getByRole("button", { name: "Delete this Instagram workspace", exact: true });
    await open.click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(page.getByRole("button", { name: "Permanently delete data" })).toBeDisabled();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(page.getByRole("alertdialog")).not.toBeVisible();
    expect(deleted).toHaveLength(0);
    await open.click();
    await page.getByLabel("Deletion confirmation").fill("wrong-account");
    await page.getByLabel("Confirm current password").fill("synthetic-fixture-only");
    await expect(page.getByRole("button", { name: "Permanently delete data" })).toBeDisabled();
    await page.getByLabel("Deletion confirmation").fill("synthetic_account");
    await page.getByLabel("Confirm current password").fill("synthetic-fixture-only");
    await page.getByRole("button", { name: "Permanently delete data" }).click();
    await expect(page.getByRole("alert")).toHaveText("Current password verification failed.");
    expect(deleted).toHaveLength(0);
    await expect(page.getByLabel("Confirm current password")).toHaveValue("");
    authorized = true;
    await page.getByLabel("Confirm current password").fill("synthetic-fixture-only");
    await page.getByRole("button", { name: "Permanently delete data" }).click();
    await expect(page.getByLabel("Deletion result")).toHaveText("workspace");
    expect(deleted[0].url).toContain("/synthetic-workspace/delete");
    expect(deleted[0].body).toEqual({ confirmation: "synthetic_account" });
    await page.getByRole("button", { name: "Delete all analytics data", exact: true }).click();
    await page.getByLabel("Deletion confirmation").fill("DELETE ALL ANALYTICS");
    await page.getByLabel("Confirm current password").fill("synthetic-fixture-only");
    await page.getByRole("button", { name: "Permanently delete data" }).click();
    await expect(page.getByLabel("Deletion result")).toHaveText("all");
    expect(deleted[1].url).toContain("/delete-all/confirm");
    expect(deleted[1].body).toEqual({ confirmation: "DELETE ALL ANALYTICS" });
  } finally { await rm(directory, { recursive: true, force: true }); }
});
