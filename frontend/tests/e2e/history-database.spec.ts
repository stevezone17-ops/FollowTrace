import { expect, test } from "@playwright/test";
import { createHmac } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

test("persists two exports and compares them against isolated PostgreSQL",async ({page,request})=>{
  test.skip(process.env.FOLLOWTRACE_DATABASE_E2E!=="1","Requires local PostgreSQL integration rig.");
  test.setTimeout(120_000);
  const directory=await mkdtemp(path.join(tmpdir(),"followtrace-database-"));
  const encode=(value:unknown)=>Buffer.from(JSON.stringify(value)).toString("base64url");
  const prefix=encode({alg:"HS256",typ:"JWT"})+"."+encode({
    sub:"00000000-0000-0000-0000-000000000001",role:"authenticated",aud:"authenticated",
    iss:"http://127.0.0.1:18082/auth/v1",exp:Math.floor(Date.now()/1000)+900,
  });
  const token=prefix+"."+createHmac("sha256","synthetic-phase4-local-test-secret-123456789").update(prefix).digest("base64url");
  const auth={Authorization:"Bearer "+token};
  process.env.FOLLOWTRACE_TEST_API="http://127.0.0.1:18082";
  process.env.FOLLOWTRACE_TEST_TOKEN=token;
  try {
    const previous=await request.get("http://127.0.0.1:18082/api/v1/snapshots",{headers:auth});
    expect(previous.ok()).toBeTruthy();
    for(const item of await previous.json()){
      await request.delete("http://127.0.0.1:18082/api/v1/snapshots/"+item.id,{headers:auth});
    }
    await build(directory);
    await page.route("http://127.0.0.1:18082/component",r=>r.fulfill({contentType:"text/html",body:'<div id="root"></div>'}));
    await page.goto("http://127.0.0.1:18082/component");
    await page.addScriptTag({path:path.join(directory,"workspace.js")});
    const save=async (followers:string[],following:string[],day:string)=>{
      const list=(names:string[])=>JSON.stringify(names.map(value=>({string_list_data:[{value}]})));
      await page.getByLabel("Instagram export files").setInputFiles([
        {name:"followers_1.json",mimeType:"application/json",buffer:Buffer.from(list(followers))},
        {name:"following.json",mimeType:"application/json",buffer:Buffer.from(list(following))},
      ]);
      await page.getByRole("button",{name:"Analyze export",exact:true}).click();
      await expect(page.getByRole("heading",{name:"Export results"})).toBeVisible();
      await page.getByLabel("Instagram account",{exact:true}).fill("synthetic_account");
      await page.getByLabel("Export date",{exact:true}).fill(day);
      await page.getByRole("checkbox").check();
      await page.getByRole("button",{name:"Save snapshot",exact:true}).click();
      await expect(page.getByText("Snapshot saved.",{exact:true})).toBeVisible({timeout:20000});
    };
    await save(["alpha","beta"],["alpha","gamma"],"2026-01-01");
    await save(["beta","delta"],["beta","gamma","delta"],"2026-02-01");
    const response=await request.get("http://127.0.0.1:18082/api/v1/snapshots",{headers:auth});
    const snapshots=await response.json();
    expect(snapshots).toHaveLength(2);
    await page.getByLabel("Earlier snapshot").selectOption(snapshots[0].id);
    await page.getByLabel("Later snapshot").selectOption(snapshots[1].id);
    await page.getByRole("button",{name:"Compare snapshots",exact:true}).click();
    await expect(page.getByText("1 matching changes")).toBeVisible({timeout:30000});
    await expect(page.getByText("alpha",{exact:true})).toBeVisible();
    const comparison=await request.get("http://127.0.0.1:18082/api/v1/snapshots/compare?earlier="+snapshots[0].id+"&later="+snapshots[1].id,{headers:auth});
    expect((await comparison.json()).counts).toMatchObject({new_followers:1,lost_followers:1,retained_followers:1,newly_mutual:2});
    for(const snapshot of snapshots){
      await request.delete("http://127.0.0.1:18082/api/v1/snapshots/"+snapshot.id,{headers:auth});
    }
  } finally {
    delete process.env.FOLLOWTRACE_TEST_API;delete process.env.FOLLOWTRACE_TEST_TOKEN;
    await rm(directory,{recursive:true,force:true});
  }
});
