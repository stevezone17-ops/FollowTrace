import { expect, test, type Page } from "@playwright/test";

async function openAuthForm(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  // The navbar renders this control only after hydration. Early typing can
  // otherwise be discarded when React attaches the form's event handlers.
  await expect(
    page.getByRole("button", { name: /^Switch to (light|dark) mode$/ })
  ).toBeEnabled({ timeout: 15_000 });
}

function trackRuntimeErrors(page: Page) {
  const runtimeErrors: string[] = [];

  page.on("pageerror", (err) => {
    runtimeErrors.push(`pageerror: ${err.message}`);
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (
        text.toLowerCase().includes("hydrat") ||
        text.toLowerCase().includes("did not match") ||
        text.includes("Date.now()")
      ) {
        runtimeErrors.push(`console.error: ${text}`);
      }
    }
  });

  return runtimeErrors;
}

test.describe("FollowTrace Phase 2 Authentication E2E", () => {
  test("sign-in page renders without hydration errors and validates/submits", async ({
    page,
  }) => {
    const errors = trackRuntimeErrors(page);

    await openAuthForm(page, "/sign-in");
    await expect(page.getByRole("heading", { name: "Sign in to FollowTrace" })).toBeVisible();

    // Verify password visibility toggle
    const pwInput = page.locator("#signin-password");
    await expect(pwInput).toHaveAttribute("type", "password");
    await expect(async () => {
      await page.getByRole("button", { name: "Show password" }).click();
      await expect(pwInput).toHaveAttribute("type", "text", { timeout: 750 });
    }).toPass({ timeout: 15_000 });
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(pwInput).toHaveAttribute("type", "password");

    // Client-side validation on empty submit
    await page.getByRole("button", { name: "Sign In" }).click();
    await expect(page.locator("#signin-email-error")).toContainText("Email address is required");
    await expect(page.locator("#signin-password-error")).toContainText("Password is required");

    // Real Supabase invalid-credentials submission
    await page.fill("#signin-email", "e2e-invalid@example.com");
    await page.fill("#signin-password", "WrongPass123");
    const [tokenRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/auth/v1/token")),
      page.getByRole("button", { name: "Sign In" }).click(),
    ]);
    expect(tokenRes.status()).toBe(400);
    await expect(page.getByText("Invalid login credentials")).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("sign-up page renders without hydration errors and validates passwords", async ({
    page,
  }) => {
    const errors = trackRuntimeErrors(page);

    await openAuthForm(page, "/sign-up");
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();

    await page.fill("#signup-email", "newuser@example.com");
    await page.fill("#signup-password", "FollowTrace2026");
    await page.fill("#signup-confirm-password", "Mismatch123");
    await page.getByRole("button", { name: "Create Account" }).click();

    await expect(page.locator("#signup-confirm-error")).toContainText(
      "Passwords do not match"
    );
    expect(errors).toEqual([]);
  });

  test("protected routes redirect unauthenticated users to sign-in", async ({
    page,
  }) => {
    for (const route of ["/dashboard", "/settings/profile", "/settings/security"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(page.url()).toContain(`/sign-in?next=${encodeURIComponent(route)}`);
    }
  });

  test("auth callback handles expired and invalid links cleanly without loops", async ({
    page,
  }) => {
    await page.goto("/auth/callback?error=access_denied&error_code=otp_expired", {
      waitUntil: "domcontentloaded",
    });
    expect(page.url()).toContain("/sign-in?message=");
    await expect(
      page.getByText("This authentication link has expired.")
    ).toBeVisible();

    await page.goto("/auth/callback?code=consumed-or-invalid-code", {
      waitUntil: "domcontentloaded",
    });
    expect(page.url()).toContain("/sign-in?message=");
  });

  test("forgot-password shows anti-enumeration confirmation", async ({ page }) => {
    const errors = trackRuntimeErrors(page);

    await openAuthForm(page, "/forgot-password");
    await page.fill("#forgot-email", "any-user@example.com");
    await page.getByRole("button", { name: "Send Reset Link" }).click();

    await expect(
      page.getByText("If an account exists for that email address")
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("live authenticated lifecycle (requires E2E_TEST_EMAIL & E2E_TEST_PASSWORD)", async ({
    page,
  }) => {
    const testEmail = process.env.E2E_TEST_EMAIL;
    const testPassword = process.env.E2E_TEST_PASSWORD;
    test.skip(!testEmail || !testPassword, "Live E2E credentials not provided.");

    const errors = trackRuntimeErrors(page);

    // 1. Sign in
    await openAuthForm(page, "/sign-in");
    await page.fill("#signin-email", testEmail!);
    await page.fill("#signin-password", testPassword!);
    await Promise.all([
      page.waitForURL("**/dashboard"),
      page.getByRole("button", { name: "Sign In" }).click(),
    ]);

    // 2. Dashboard renders and survives refresh
    await expect(page.getByText("Authenticated Session")).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/dashboard");
    await expect(page.getByText("Authenticated Session")).toBeVisible();

    // 3. Backend JWT verification succeeds
    await expect(page.getByText("API Verified")).toBeVisible({ timeout: 10_000 });

    // 4. Profile settings load & persist
    await page.getByRole("link", { name: "Profile Settings", exact: true }).click();
    await expect(page).toHaveURL(/\/settings\/profile$/);
    const displayNameInput = page.locator("#profile-display-name");
    await displayNameInput.fill("FollowTrace E2E");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(page.getByText("Profile settings saved.")).toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(displayNameInput).toHaveValue("FollowTrace E2E");

    // 5. Sign out clears session
    await page.getByRole("button", { name: "Sign Out" }).click();
    await page.waitForURL("**/sign-in");
    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/sign-in?next=%2Fdashboard");

    expect(errors).toEqual([]);
  });
});
