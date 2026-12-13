export { requireAdmin, requireSelfOrAdmin } from "./guards.js";

// Verifies the Clerk session JWT sent as `Authorization: Bearer <token>`.
// Email/role come from Clerk + our DB, never from client-supplied headers.
//
// Factory with injectable dependencies for tests:
//   createRequireAuth({ secretKey, verifyToken, createClerkClient, findUser })
// Anything not injected is loaded lazily (dynamic import) at request time,
// so importing this module needs no installed dependencies.
export function createRequireAuth(deps = {}) {
  return async function requireAuth(req, res, next) {
    const secretKey =
      "secretKey" in deps ? deps.secretKey : process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      return res.status(500).json({ error: "Server auth is not configured" });
    }
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: "Missing authentication token" });
    }
    try {
      const verifyToken =
        deps.verifyToken ?? (await import("@clerk/backend")).verifyToken;
      const payload = await verifyToken(token, { secretKey });
      const createClerkClient =
        deps.createClerkClient ??
        (await import("@clerk/backend")).createClerkClient;
      const clerk = createClerkClient({ secretKey });
      const clerkUser = await clerk.users.getUser(payload.sub);
      const primary =
        clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
        clerkUser.emailAddresses[0];
      if (!primary) return res.status(401).json({ error: "No email on account" });
      const email = primary.emailAddress.toLowerCase();
      const findUser =
        deps.findUser ??
        (async (userEmail) => {
          const { User } = await import("../models/user.js");
          return User.findOne({ email: userEmail });
        });
      const dbUser = await findUser(email);
      req.auth = { userId: payload.sub, email, role: dbUser?.role || "user" };
      next();
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
  };
}

export const requireAuth = createRequireAuth();
