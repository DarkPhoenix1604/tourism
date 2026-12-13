// Pure authorization guards. They assume requireAuth has already
// populated req.auth; kept dependency-free so they are unit-testable.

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
