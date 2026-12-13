import { expect, test } from "@playwright/test";
import { createHmac } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

test("real database workspace analytics, private downloads and two-user isolation", async ({ page, request }) => {
  test.skip(process.env.FOLLOWTRACE_DATABASE_E2E !== "1", "Requires the isolated PostgreSQL/PostgREST rig.");
  test.setTimeout(120_000);
  const api = "http://127.0.0.1:18082";
  const directory = await mkdtemp(path.join(tmpdir(), "followtrace-platform-db-"));
  const token = (subject: string) => {
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const now = Math.floor(Date.now() / 1000);
    const prefix = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({ sub: subject, role: "authenticated", aud: "authenticated", iss: api + "/auth/v1", exp: now + 900, amr: [{ method: "password", timestamp: now }] });
    return prefix + "." + createHmac("sha256", "synthetic-phase4-local-test-secret-123456789").update(prefix).digest("base64url");
  };
  const first = token("00000000-0000-0000-0000-000000000001");
  const second = token("00000000-0000-0000-0000-000000000002");
  const auth = { Authorization: "Bearer " + first };
  const foreign = { Authorization: "Bearer " + second };
  process.env.FOLLOWTRACE_TEST_API = api; process.env.FOLLOWTRACE_TEST_TOKEN = first;
  let workspaceId = "";
  try {
    const created = await request.post(api + "/api/v1/workspaces", { headers: auth, data: { handle: "synthetic_phase5_integration", display_name: "Synthetic integration" } });
    expect(created.status()).toBe(201); workspaceId = (await created.json()).id;
    const save = async (followers: string[], following: string[], day: string) => {
      const response = await request.post(api + "/api/v1/snapshots", { headers: { ...auth, "X-Instagram-Account": "synthetic_phase5_integration", "X-Instagram-Workspace": workspaceId, "X-Export-Date": day }, data: [
        { name: "followers_1.json", content: JSON.stringify(followers.map(title => ({ title }))) },
        { name: "following.json", content: JSON.stringify(following.map(title => ({ title }))) },
      ] });
      expect(response.status()).toBe(200); return response.json();
    };
    const old = await save(["alpha", "beta"], ["alpha", "gamma"], "2026-01-01");
    const latest = await save(["beta", "delta"], ["beta", "gamma", "delta"], "2026-02-01");
    const scope = api + "/api/v1/workspaces/" + workspaceId;
    const relationships = await request.get(`${scope}/snapshots/${latest.id}/relationships?category=mutual&order=desc&limit=1`, { headers: auth });
    expect((await relationships.json()).records[0].username).toBe("delta");
    const growth = await request.get(scope + "/growth?limit=1&offset=1", { headers: auth });
    expect((await growth.json()).points[0]).toMatchObject({ new_followers: 1, lost_followers: 1, net_growth: 0 });
    expect((await request.get(scope, { headers: foreign })).status()).toBe(404);
    expect((await request.post(scope + "/reports", { headers: foreign, data: { snapshot_id: latest.id } })).status()).toBe(404);
    const direct = await request.get(`${api}/rest/v1/instagram_relationships?snapshot_id=eq.${latest.id}`, { headers: foreign });
    expect(await direct.json()).toEqual([]);
    expect((await request.get(scope)).status()).toBe(401);
    const changes = await request.post(scope + "/reports", { headers: auth, data: { category: "relationship_changes", format: "json", earlier_id: old.id, later_id: latest.id } });
    expect((await changes.json()).metadata.record_count).toBe(5);
    await build(directory, "dashboard.tsx");
    await page.route(api + "/component", route => route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' }));
    await page.goto(api + "/component"); await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    await expect(page.getByRole("heading", { name: "Synthetic integration", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Reports", exact: true }).click();
    await page.getByLabel("Report snapshot", { exact: true }).selectOption(latest.id);
    await page.getByLabel("Report username search").fill("delta");
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download report", exact: true }).click();
    const downloaded = await downloading;
    const csv = await readFile((await downloaded.path())!, "utf8");
    expect(csv).toContain("delta"); expect(csv).not.toContain("beta");
    await page.reload(); await page.addScriptTag({ path: path.join(directory, "workspace.js") });
    await expect(page.getByRole("heading", { name: "Synthetic integration", exact: true })).toBeVisible();
  } finally {
    if (workspaceId) {
      const deleted = await request.post(`${api}/api/v1/workspaces/${workspaceId}/delete`, { headers: auth, data: { confirmation: "synthetic_phase5_integration" } });
      expect(deleted.status()).toBe(200);
    }
    delete process.env.FOLLOWTRACE_TEST_API; delete process.env.FOLLOWTRACE_TEST_TOKEN;
    await rm(directory, { recursive: true, force: true });
  }
});
