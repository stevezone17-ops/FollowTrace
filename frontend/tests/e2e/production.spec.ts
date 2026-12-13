import { expect, test } from "@playwright/test";

test.skip(process.env.FOLLOWTRACE_APP_E2E !== "1", "Requires the separate production-build web server.");

test("production server enforces guest routes, response headers and cross-origin sign-out rejection", async ({ page, request, baseURL }) => {
  const response = await page.goto("/sign-in");
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?next=/);
  const foreign = await request.post("/auth/signout", { headers: { Origin: "https://untrusted.example" }, maxRedirects: 0 });
  expect(foreign.status()).toBe(403);
  const absent = await request.post("/auth/signout", { maxRedirects: 0 });
  expect(absent.status()).toBe(403);
  const same = await request.post("/auth/signout", { headers: { Origin: baseURL!, "Sec-Fetch-Site": "same-origin" }, maxRedirects: 0 });
  expect(same.status()).toBe(303);
  expect(same.headers().location).toContain("/sign-in");
  const policy = await page.goto("/data-policy");
  expect(policy?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Data Processing Notice", exact: true })).toBeVisible();
  await expect(page.getByText("Draft · Requires legal review before commercial release", { exact: true })).toBeVisible();
  expect((await request.get("/privacy")).status()).toBe(200);
  expect((await request.get("/terms")).status()).toBe(200);
});
