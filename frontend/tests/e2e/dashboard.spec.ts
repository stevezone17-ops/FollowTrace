import { expect, test } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";
import { productionStyles } from "../browser-fixture/production-styles";
import AxeBuilder from "@axe-core/playwright";

test("styled dashboard navigation, relationships and privacy work across viewports and themes", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const directory = await mkdtemp(path.join(tmpdir(), "followtrace-dashboard-"));
  try {
    await build(directory, "dashboard.tsx");
    const workspace = { id: "synthetic-workspace", handle: "synthetic_studio", display_name: "Studio account", created_at: "2026-01-01T00:00:00Z", last_accessed_at: null };
    const snapshot = { id: "snapshot-1", dataset_id: workspace.id, export_date: "2026-01-01", uploaded_at: "2026-01-02T00:00:00Z", follower_count: 200, following_count: 100, mutual_count: 80, warnings: ["Synthetic demonstration dataset"], instagram_datasets: { handle: workspace.handle } };
    const runtimeErrors: string[] = [];
    page.on("pageerror", error => runtimeErrors.push(error.message));
    await page.route("http://localhost:8000/component", route => route.fulfill({ contentType: "text/html", body: '<!doctype html><html lang="en"><head><title>Synthetic FollowTrace dashboard</title><meta name="viewport" content="width=device-width"></head><body><main id="root"></main></body></html>' }));
    await page.route("**/api/v1/workspaces**", route => {
      const url = new URL(route.request().url());
      if (url.pathname.endsWith("/overview")) return route.fulfill({ json: snapshot });
      if (url.pathname.endsWith("/growth")) {
        const offset = Number(url.searchParams.get("offset"));
        return route.fulfill({ json: { total: 101, points: [{ ...snapshot, id: `growth-${offset}`, net_growth: offset ? 2 : null, new_followers: offset ? 3 : null, lost_followers: offset ? 1 : null }] } });
      }
      if (url.pathname.endsWith("/relationships")) {
        const category = url.searchParams.get("category")!;
        const search = url.searchParams.get("search")!;
        const offset = Number(url.searchParams.get("offset"));
        let rows = Array.from({ length: 30 }, (_, index) => ({ username: `synthetic_${String(index).padStart(2, "0")}`, category, relationship_timestamp: index ? 1704067200 : null }));
        if (search) rows = rows.filter(row => row.username.includes(search));
        if (url.searchParams.get("order") === "desc") rows.reverse();
        return route.fulfill({ json: { total: rows.length, records: rows.slice(offset, offset + 25) } });
      }
      return route.fulfill({ json: route.request().method() === "POST" ? workspace : [workspace] });
    });
    await page.route("**/api/v1/snapshots**", route => route.fulfill({ json: [snapshot] }));
    await page.goto("http://localhost:8000/component");
    await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    await productionStyles(page);
    async function navigate(name: string) {
      const button = page.getByRole("button", { name, exact: true });
      if (!await button.isVisible()) await page.getByRole("button", { name: "Toggle workspace navigation" }).click();
      await button.click();
    }
    for (const width of [320, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(dark => document.documentElement.classList.toggle("dark", dark), width === 768 || width === 1440);
      await navigate("Overview");
      await expect(page.getByRole("heading", { name: "Studio account", exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const overviewAudit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(overviewAudit.violations.map(item => ({ id: item.id, impact: item.impact }))).toEqual([]);
      await navigate("Followers");
      await expect(page.getByRole("link", { name: "synthetic_00", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Next records", exact: true }).click();
      await expect(page.getByRole("link", { name: "synthetic_25", exact: true })).toBeVisible();
      await page.getByLabel("Relationship username search").fill("29");
      await expect(page.getByRole("link", { name: "synthetic_29", exact: true })).toBeVisible();
      await expect(page.getByText("1 matching records")).toBeVisible();
      const relationshipsAudit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(relationshipsAudit.violations.map(item => ({ id: item.id, impact: item.impact }))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await navigate("Privacy & Data");
      await page.getByRole("button", { name: "Delete this Instagram workspace" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      const dialogAudit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(dialogAudit.violations.map(item => ({ id: item.id, impact: item.impact }))).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("alertdialog")).not.toBeVisible();
    }
    await navigate("Overview");
    await navigate("Growth Analytics");
    await page.getByRole("button", { name: "Next growth page", exact: true }).click();
    await expect(page.getByText("101 saved snapshots · Page 2")).toBeVisible();
    await page.getByText("Accessible chart data", { exact: true }).click();
    await expect(page.getByRole("cell", { name: "2", exact: true })).toBeVisible();
    await navigate("Overview");
    await page.getByRole("button", { name: "Collapse sidebar", exact: true }).click();
    await expect(page.getByRole("button", { name: "Expand sidebar", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Expand sidebar", exact: true }).click();
    await page.screenshot({ path: testInfo.outputPath("synthetic-dashboard-dark.png"), fullPage: true });
    expect(runtimeErrors).toEqual([]);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
