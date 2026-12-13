import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequireAuth } from "../src/middleware/auth.js";
import { requireAdmin, requireSelfOrAdmin } from "../src/middleware/guards.js";
import { mockNext, mockReq, mockRes } from "./helpers.js";

const fakeClerkClient = (email = "User@Example.com") => () => ({
  users: {
    getUser: async () => ({
      primaryEmailAddressId: "em_1",
      emailAddresses: [{ id: "em_1", emailAddress: email }],
    }),
  },
});

test("requireAuth: 500 when auth is not configured", async () => {
  const requireAuth = createRequireAuth({ secretKey: undefined });
  const res = mockRes();
  const next = mockNext();
  await requireAuth(mockReq(), res, next);
  assert.equal(res.statusCode, 500);
  assert.equal(next.calls, 0);
});

test("requireAuth: 401 with no token", async () => {
  const requireAuth = createRequireAuth({
    secretKey: "sk_test_dummy",
    verifyToken: async () => {
      throw new Error("must not be called without a token");
    },
  });
  for (const headers of [{}, { authorization: "Token abc" }, { authorization: "Bearer " }]) {
    const res = mockRes();
    const next = mockNext();
    await requireAuth(mockReq({ headers }), res, next);
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { error: "Missing authentication token" });
    assert.equal(next.calls, 0);
  }
});

test("requireAuth: 401 with a bad token (injected verify rejects)", async () => {
  const requireAuth = createRequireAuth({
    secretKey: "sk_test_dummy",
    verifyToken: async () => {
      throw new Error("invalid signature");
    },
  });
  const res = mockRes();
  const next = mockNext();
  await requireAuth(
    mockReq({ headers: { authorization: "Bearer bad.token.value" } }),
    res,
    next
  );
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { error: "Invalid or expired token" });
  assert.equal(next.calls, 0);
});

test("requireAuth: valid token populates req.auth (email lowercased, DB role)", async () => {
  const requireAuth = createRequireAuth({
    secretKey: "sk_test_dummy",
    verifyToken: async (token, opts) => {
      assert.equal(token, "good.token.value");
      assert.equal(opts.secretKey, "sk_test_dummy");
      return { sub: "user_123" };
    },
    createClerkClient: fakeClerkClient(),
    findUser: async (email) => {
      assert.equal(email, "user@example.com");
      return { email, role: "admin" };
    },
  });
  const req = mockReq({ headers: { authorization: "Bearer good.token.value" } });
  const res = mockRes();
  const next = mockNext();
  await requireAuth(req, res, next);
  assert.equal(next.calls, 1);
  assert.deepEqual(req.auth, {
    userId: "user_123",
    email: "user@example.com",
    role: "admin",
  });
});

test("requireAuth: unknown DB user defaults to role 'user'", async () => {
  const requireAuth = createRequireAuth({
    secretKey: "sk_test_dummy",
    verifyToken: async () => ({ sub: "user_456" }),
    createClerkClient: fakeClerkClient("new@example.com"),
    findUser: async () => null,
  });
  const req = mockReq({ headers: { authorization: "Bearer good.token.value" } });
  const next = mockNext();
  await requireAuth(req, mockRes(), next);
  assert.equal(next.calls, 1);
  assert.equal(req.auth.role, "user");
});

test("requireAdmin: 403 for non-admin / unauthenticated, passes admin", () => {
  for (const auth of [{ role: "user" }, undefined]) {
    const res = mockRes();
    const next = mockNext();
    requireAdmin(mockReq({ auth }), res, next);
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { error: "Access denied: Admins only" });
    assert.equal(next.calls, 0);
  }
  const res = mockRes();
  const next = mockNext();
  requireAdmin(mockReq({ auth: { role: "admin" } }), res, next);
  assert.equal(next.calls, 1);
});

test("requireSelfOrAdmin: self and admin pass, others get 403", () => {
  const cases = [
    // [auth, paramEmail, shouldPass]
    [{ email: "a@example.com", role: "user" }, "a@example.com", true],
    [{ email: "a@example.com", role: "user" }, "A@Example.com", true],
    [{ email: "root@example.com", role: "admin" }, "a@example.com", true],
    [{ email: "b@example.com", role: "user" }, "a@example.com", false],
    [undefined, "a@example.com", false],
  ];
  for (const [auth, email, shouldPass] of cases) {
    const res = mockRes();
    const next = mockNext();
    requireSelfOrAdmin(mockReq({ auth, params: { email } }), res, next);
    assert.equal(next.calls, shouldPass ? 1 : 0, JSON.stringify({ auth, email }));
    if (!shouldPass) assert.equal(res.statusCode, 403);
  }
});
