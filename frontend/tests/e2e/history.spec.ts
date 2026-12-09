import { expect, test } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import build from "../browser-fixture/build.cjs";

test("save consent, history, comparison, chart and deletion confirmation", async ({page})=>{
  test.setTimeout(90_000);
  const directory=await mkdtemp(path.join(tmpdir(),"followtrace-history-"));
  try {
    await build(directory);
    const rows = ["2026-01-01","2026-02-01"].map((day,index)=>({
      id:String(index),dataset_id:"account",export_date:day,uploaded_at:day+"T00:00:00Z",
      follower_count:2,following_count:index+2,mutual_count:index+1,warnings:[],
      instagram_datasets:{handle:"synthetic_account"},
    }));
    let stored = rows;
    await page.route("http://localhost:8000/component",r=>r.fulfill({contentType:"text/html",body:'<div id="root"></div>'}));
    await page.route("**/api/v1/snapshots**",r=>{
      const url=new URL(r.request().url());
      if(r.request().method()==="DELETE"){stored=rows.slice(0,1);return r.fulfill({json:{status:"deleted"}});}
      if(r.request().method()==="POST")return r.fulfill({json:rows[0]});
      if(url.pathname.endsWith("/growth")) return r.fulfill({json:rows});
      if(url.pathname.endsWith("/compare")) return r.fulfill({json:{
        from_date:"2026-01-01",to_date:"2026-02-01",counts:{new_followers:1,lost_followers:1},
        records:["alpha"],total:1,warnings:["Accounts absent in later export."],
        net_follower_growth:0,net_following_growth:1,follower_growth_percentage:0,
        retention_percentage:50,reciprocity_change:16.67,
      }});
      if(url.pathname.endsWith("/0"))return r.fulfill({json:{snapshot:rows[0],records:[]}});
      return r.fulfill({json:stored});
    });
    await page.route("**/api/v1/exports/process",r=>r.fulfill({json:{
      followers:2,following:2,mutual:1,not_following_back:1,followers_only:1,reciprocity:50,
      mutual_percentage:33.33,valid:4,invalid:0,duplicates:0,accounts:[],
    }}));
    await page.goto("http://localhost:8000/component");
    await page.addScriptTag({path:path.join(directory,"workspace.js")});
    await expect(page.getByRole("cell",{name:"synthetic_account",exact:true})).toHaveCount(2);
    await page.getByRole("button",{name:"View details",exact:true}).first().click();
    await expect(page.getByRole("region",{name:"Growth analytics"})).toBeVisible();
    await page.getByLabel("Earlier snapshot").selectOption("0");
    await page.getByLabel("Later snapshot").selectOption("1");
    await page.getByRole("button",{name:"Compare snapshots",exact:true}).click();
    await expect(page.getByText("1 matching changes")).toBeVisible();
    await page.getByRole("button",{name:"Delete",exact:true}).last().click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.getByRole("button",{name:"Cancel",exact:true}).click();
    await expect(page.getByRole("cell",{name:"synthetic_account",exact:true})).toHaveCount(2);
    await page.getByRole("button",{name:"Delete",exact:true}).last().click();
    await page.getByRole("button",{name:"Confirm deletion",exact:true}).click();
    await expect(page.getByRole("cell",{name:"synthetic_account",exact:true})).toHaveCount(1);
    await page.getByLabel("Instagram export files").setInputFiles({
      name:"following.json",mimeType:"application/json",buffer:Buffer.from("[]"),
    });
    await page.getByRole("button",{name:"Analyze export",exact:true}).click();
    await expect(page.getByRole("button",{name:"Save snapshot",exact:true})).toBeDisabled();
    await page.getByLabel("Instagram account",{exact:true}).fill("synthetic_account");
    await page.getByLabel("Export date",{exact:true}).fill("2026-02-01");
    await page.getByRole("checkbox").check();
    await page.getByRole("button",{name:"Save snapshot",exact:true}).click();
    await expect(page.getByText("Snapshot saved.",{exact:true})).toBeVisible();
  } finally { await rm(directory,{recursive:true,force:true}); }
});
