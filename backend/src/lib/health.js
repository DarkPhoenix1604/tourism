// Health check handler (no auth, no env details) for uptime pings /
// cold-start checks. `startedAt` is injectable for tests.
export function createHealthHandler(startedAt = Date.now()) {
  return (req, res) => {
    res.json({
      status: "ok",
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    });
  };
}

export const healthHandler = createHealthHandler();
