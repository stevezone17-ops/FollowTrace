import { expect, test } from "@playwright/test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

test("private CSV and JSON downloads preserve selected snapshot and filters", async ({ page }) => {
  test.setTimeout(90_000);
  const directory = await mkdtemp(path.join(tmpdir(), "followtrace-reports-"));
  try {
    await build(directory, "reports.tsx");
    await page.route("http://localhost:8000/component", route => route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }));
    await page.route("**/api/v1/snapshots**", route => route.fulfill({ json: [
      { id: "old", export_date: "2026-01-01", follower_count: 2 },
      { id: "new", export_date: "2026-02-01", follower_count: 3 },
    ] }));
    const requests: Record<string, unknown>[] = [];
    let fail = false;
    await page.route("**/api/v1/workspaces/*/reports", route => {
      const payload = route.request().postDataJSON(); requests.push(payload);
      if (fail) return route.fulfill({ status: 503 });
      return route.fulfill({ contentType: payload.format === "csv" ? "text/csv" : "application/json", headers: payload.category === "growth" ? { "Content-Disposition": 'attachment; filename="followtrace_growth_2026-01-01_2026-02-01.csv"' } : {}, body: payload.format === "csv" ? 'record_type,username\r\ndata,synthetic_alpha\r\n' : JSON.stringify({ metadata: { record_count: 1 }, records: [{ username: "synthetic_alpha" }] }) });
    });
    await page.goto("http://localhost:8000/component");
    await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    await expect(page.getByRole("button", { name: "Download report", exact: true })).toBeDisabled();
    await page.getByLabel("Report snapshot", { exact: true }).selectOption("new");
    await page.getByLabel("Report username search").fill("alpha");
    await page.getByLabel("Report sort order").selectOption("desc");
    const csvDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download report", exact: true }).click();
    const csv = await csvDownload;
    expect(csv.suggestedFilename()).toBe("followtrace_followers_2026-02-01.csv");
    expect(await readFile((await csv.path())!, "utf8")).toContain("synthetic_alpha");
    expect(requests[0]).toMatchObject({ snapshot_id: "new", search: "alpha", order: "desc", format: "csv" });
    await page.getByLabel("Report category").selectOption("lost_followers");
    await page.getByLabel("Report earlier snapshot").selectOption("old");
    await page.getByLabel("Report later snapshot").selectOption("new");
    await page.getByLabel("Report format").selectOption("json");
    const jsonDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download report", exact: true }).click();
    const json = await jsonDownload;
    expect(json.suggestedFilename()).toBe("followtrace_lost_followers_2026-01-01_2026-02-01.json");
    expect(JSON.parse(await readFile((await json.path())!, "utf8")).metadata.record_count).toBe(1);
    expect(requests[1]).not.toHaveProperty("snapshot_id");
    expect(requests[1]).toMatchObject({ earlier_id: "old", later_id: "new" });
    await page.getByLabel("Report category").selectOption("growth");
    await page.getByLabel("Report format").selectOption("csv");
    const summaryDownload = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download report", exact: true }).click();
    expect((await summaryDownload).suggestedFilename()).toBe("followtrace_growth_2026-01-01_2026-02-01.csv");
    expect(requests[2]).not.toHaveProperty("snapshot_id");
    fail = true;
    await page.getByRole("button", { name: "Download report", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
  } finally { await rm(directory, { recursive: true, force: true }); }
});
