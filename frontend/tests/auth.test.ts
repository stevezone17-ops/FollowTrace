import assert from "node:assert/strict";
import test from "node:test";
import {
  validateEmail,
  validatePassword,
  validateSignInInput,
  validateSignUpInput,
} from "../lib/auth-validation.ts";
import {
  isAuthCallbackRoute,
  isGuestOnlyRoute,
  isProtectedRoute,
  sanitizeRedirectPath,
} from "../lib/redirect.ts";

test("validateEmail rejects empty and invalid addresses", () => {
  assert.ok(validateEmail("") !== null);
  assert.ok(validateEmail("not-an-email") !== null);
  assert.equal(validateEmail("maya@example.com"), null);
});

test("validatePassword enforces minimum length and letter+number complexity", () => {
  assert.ok(validatePassword("short1") !== null);
  assert.ok(validatePassword("onlyletters") !== null);
  assert.ok(validatePassword("12345678") !== null);
  assert.equal(validatePassword("FollowTrace2026"), null);
});

test("validateSignUpInput requires matching confirmation password", () => {
  const mismatch = validateSignUpInput({
    email: "maya@example.com",
    password: "FollowTrace2026",
    confirmPassword: "DifferentPassword1",
  });
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.errors.confirmPassword);

  const valid = validateSignUpInput({
    email: "maya@example.com",
    password: "FollowTrace2026",
    confirmPassword: "FollowTrace2026",
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test("validateSignInInput requires email and password", () => {
  const empty = validateSignInInput({ email: "", password: "" });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.password);

  const ok = validateSignInInput({
    email: "maya@example.com",
    password: "any-password",
  });
  assert.equal(ok.valid, true);
});

test("sanitizeRedirectPath blocks open-redirect attempts", () => {
  assert.equal(sanitizeRedirectPath("https://evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("//evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/\\evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("javascript:alert(1)"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/settings/profile"), "/settings/profile");
  assert.equal(
    sanitizeRedirectPath("/dashboard?tab=overview"),
    "/dashboard?tab=overview"
  );
});

test("route classification prevents callback interception and protects dashboard/settings", () => {
  assert.equal(isProtectedRoute("/dashboard"), true);
  assert.equal(isProtectedRoute("/settings/profile"), true);
  assert.equal(isProtectedRoute("/settings/security"), true);
  assert.equal(isProtectedRoute("/sign-in"), false);

  assert.equal(isAuthCallbackRoute("/auth/callback"), true);
  assert.equal(isAuthCallbackRoute("/auth/confirm"), true);
  assert.equal(isAuthCallbackRoute("/auth/signout"), true);
  assert.equal(isAuthCallbackRoute("/dashboard"), false);

  assert.equal(isGuestOnlyRoute("/sign-in"), true);
  assert.equal(isGuestOnlyRoute("/sign-up"), true);
  assert.equal(isGuestOnlyRoute("/dashboard"), false);
});
