// Verify a Clerk (Svix) webhook delivery.
//
// Returns { ok: true, event } on success, or
// { ok: false, reason, status, message } where reason is one of
// "missing-secret" | "missing-headers" | "invalid-signature".
// The route maps those to the same responses as before the extraction.
//
// `Webhook` (the svix class) is injectable for tests; when omitted it is
// loaded lazily so importing this module needs no dependencies.
export async function verifyWebhookEvent({ body, headers = {}, secret, Webhook: WebhookClass } = {}) {
  if (!secret) {
    return {
      ok: false,
      reason: "missing-secret",
      status: 500,
      message: "CLERK_WEBHOOK_SECRET is not set in environment variables.",
    };
  }

  const svixId = headers["svix-id"];
  const svixTimestamp = headers["svix-timestamp"];
  const svixSignature = headers["svix-signature"];
  if (!svixId || !svixTimestamp || !svixSignature) {
    return {
      ok: false,
      reason: "missing-headers",
      status: 400,
      message: "Error: Missing Svix headers",
    };
  }

  const WebhookImpl = WebhookClass ?? (await import("svix")).Webhook;
  try {
    const event = new WebhookImpl(secret).verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
    return { ok: true, event };
  } catch (err) {
    return {
      ok: false,
      reason: "invalid-signature",
      status: 400,
      message: "Error: Invalid webhook signature",
      error: err,
    };
  }
}
