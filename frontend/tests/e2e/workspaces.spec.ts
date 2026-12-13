import { expect, test } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

test("account selection, editing, creation and snapshot isolation", async ({ page }) => {
  test.setTimeout(90_000);
  const directory = await mkdtemp(path.join(tmpdir(), "followtrace-accounts-"));
  const runtimeErrors: string[] = [];
  page.on("pageerror", error => runtimeErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") runtimeErrors.push(message.text()); });
  try {
    await build(directory, "accounts.tsx");
    const accounts = ["alpha", "beta"].map((handle, index) => ({
      id: String(index), handle: `synthetic_${handle}`, display_name: handle,
      created_at: "2026-01-01T00:00:00Z", last_accessed_at: null,
    }));
    let recent = "0";
    const requested: string[] = [];
    await page.route("http://localhost:8000/component", route => route.fulfill({
      contentType: "text/html", body: '<meta name="viewport" content="width=device-width"><div id="root"></div>',
    }));
    await page.route("**/api/v1/workspaces**", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname.endsWith("/access")) {
        recent = url.pathname.split("/").at(-2)!;
        return route.fulfill({ json: accounts.find(account => account.id === recent) });
      }
      if (request.method() === "PATCH") {
        const account = accounts.find(account => account.id === recent)!;
        Object.assign(account, request.postDataJSON());
        return route.fulfill({ json: account });
      }
      if (request.method() === "POST") {
        const account = { ...accounts[0], ...request.postDataJSON(), id: "2" };
        accounts.push(account); return route.fulfill({ json: account });
      }
      return route.fulfill({ json: [...accounts].sort((a, b) => Number(b.id === recent) - Number(a.id === recent)) });
    });
    await page.route("**/api/v1/snapshots**", route => {
      const workspace = new URL(route.request().url()).searchParams.get("workspace")!;
      requested.push(workspace);
      return route.fulfill({ json: [] });
    });
    await page.goto("http://localhost:8000/component");
    await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    await expect(page.getByLabel("Instagram workspace")).toHaveValue("0");
    await expect.poll(() => requested.at(-1)).toBe("0");
    await page.getByLabel("Instagram workspace").selectOption("1");
    await expect.poll(() => requested.at(-1)).toBe("1");
    await page.getByRole("button", { name: "Manage accounts", exact: true }).click();
    await page.getByRole("button", { name: "Edit selected account" }).click();
    await page.getByLabel("Display name (optional)").fill("Edited beta");
    await page.getByRole("button", { name: "Save account", exact: true }).click();
    await expect(page.getByLabel("Instagram workspace")).toContainText("Edited beta");
    await page.getByLabel("Instagram handle", { exact: true }).fill("synthetic_gamma");
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(page.getByLabel("Instagram workspace")).toHaveValue("2");
    expect(runtimeErrors).toEqual([]);
    await page.getByRole("button", { name: "Toggle workspace navigation", exact: true }).click();
    await page.getByRole("button", { name: "Upload Export", exact: true }).click();
    await expect.poll(() => requested.at(-1)).toBe("2");
    await page.reload();
    await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    await expect(page.getByLabel("Instagram workspace")).toHaveValue("2");
  } finally { await rm(directory, { recursive: true, force: true }); }
});
