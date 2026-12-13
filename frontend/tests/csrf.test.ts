import assert from "node:assert/strict";
import test from "node:test";
import { isSameOriginPost } from "../lib/csrf.ts";

test("cookie-authenticated POST rejects foreign, null, missing and cross-site origins", () => {
  const url = "https://followtrace.example/auth/signout";
  assert.equal(isSameOriginPost(url, "https://followtrace.example", "same-origin"), true);
  for (const origin of [null, "null", "https://evil.example", "http://followtrace.example", "https://followtrace.example.evil.test"]) {
    assert.equal(isSameOriginPost(url, origin, "same-origin"), false);
  }
  assert.equal(isSameOriginPost(url, "https://followtrace.example", "cross-site"), false);
  assert.equal(isSameOriginPost("http://localhost:3000/auth/signout", "http://localhost:3000", "same-origin"), true);
});
