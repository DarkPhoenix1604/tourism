import { verifyToken, createClerkClient } from "@clerk/backend";
import { User } from "../models/user.js";

// Verifies the Clerk session JWT sent as `Authorization: Bearer <token>`.
// Email/role come from Clerk + our DB, never from client-supplied headers.
export async function requireAuth(req, res, next) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ error: "Server auth is not configured" });
  }
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Missing authentication token" });
  }
  try {
    const payload = await verifyToken(token, { secretKey });
    const clerk = createClerkClient({ secretKey });
    const clerkUser = await clerk.users.getUser(payload.sub);
    const primary =
      clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId) ||
      clerkUser.emailAddresses[0];
    if (!primary) return res.status(401).json({ error: "No email on account" });
    const email = primary.emailAddress.toLowerCase();
    const dbUser = await User.findOne({ email });
    req.auth = { userId: payload.sub, email, role: dbUser?.role || "user" };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireAdmin(req, res, next) {
  if (req.auth?.role !== "admin") {
    return res.status(403).json({ error: "Access denied: Admins only" });
  }
  next();
}

// Allow only the owner of :email (or an admin) through.
export function requireSelfOrAdmin(req, res, next) {
  const target = (req.params.email || "").toLowerCase();
  if (req.auth?.role === "admin" || req.auth?.email === target) return next();
  return res.status(403).json({ error: "Access denied" });
}
