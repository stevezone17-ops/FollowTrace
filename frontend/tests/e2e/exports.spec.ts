import { expect, test } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

let directory: string;
test.beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "followtrace-component-"));
  await build(directory);
});
test.afterAll(async () => { if (directory) await rm(directory, { recursive: true, force: true }); });

test("mobile export selection, loading, validation, drop, results and filters", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("http://localhost:8000/component", r => r.fulfill({
    contentType: "text/html", body: '<meta name="viewport" content="width=device-width"><div id="root"></div>',
  }));
  await page.goto("http://localhost:8000/component");
  await page.addScriptTag({ path: path.join(directory, "workspace.js") });
  await page.route("**/api/v1/snapshots*", r=>r.fulfill({json:[]}));
  const endpoint = "**/api/v1/exports/process";
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route(endpoint, async r => {
    await pending;
    await r.fulfill({ status: 422, json: { error: {message:"Incomplete export"} } });
  });
  await page.getByLabel("Instagram export files").setInputFiles({
    name: "following.json", mimeType: "application/json", buffer: Buffer.from("[]"),
  });
  await page.getByRole("button", {name:"Analyze export"}).click();
  await expect(page.getByRole("status")).toBeVisible();
  release();
  await expect(page.getByRole("alert")).toContainText("Incomplete export");
  await page.unroute(endpoint);
  await page.route(endpoint, r => r.fulfill({json:{
    followers:1, following:1, mutual:1, not_following_back:0, followers_only:0,
    reciprocity:100, mutual_percentage:100, valid:2, invalid:0, duplicates:0,
    accounts:Array.from({length:30}, (_, index) => ({
      username: index === 0 ? "demo_mutual" : `sample_${String(index).padStart(2, "0")}`,
      category:"Mutual",timestamp:null,url:"https://www.instagram.com/demo_mutual/",
    })),
  }}));
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    for (const name of ["followers_1.json", "following.json"]) {
      data.items.add(new File(["[]"], name, {type:"application/json"}));
    }
    return data;
  });
  await page.getByText("Drop one ZIP", {exact:false}).dispatchEvent("drop", { dataTransfer:transfer });
  await expect(page.getByText("followers_1.json", {exact:false})).toBeVisible();
  await page.getByRole("button", {name:"Analyze export"}).click();
  await expect(page.getByRole("link", {name:"demo_mutual"})).toBeVisible();
  await page.getByRole("button", {name:"Next",exact:true}).click();
  await expect(page.getByRole("link", {name:"sample_29",exact:true})).toBeVisible();
  await page.getByRole("button", {name:"Previous",exact:true}).click();
  await page.getByRole("button", {name:"Username A to Z",exact:true}).click();
  await expect(page.locator("tbody a").first()).toHaveText("sample_29");
  await page.getByRole("button", {name:"Username Z to A",exact:true}).click();
  await expect(page.locator("tbody a").first()).toHaveText("demo_mutual");
  await page.getByLabel("Search accounts").fill("absent");
  await expect(page.getByText("0 matching accounts")).toBeVisible();
  await page.getByLabel("Search accounts").fill("");
  await page.getByLabel("Relationship category").selectOption("Mutual");
  await expect(page.getByRole("link", {name:"demo_mutual"})).toBeVisible();
  await page.getByRole("button", {name:"Reset"}).click();
  await expect(page.getByRole("heading", {name:"Export results"})).toHaveCount(0);
});
