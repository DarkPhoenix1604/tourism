import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyWebhookEvent } from "../src/lib/webhookVerify.js";

const HEADERS = {
  "svix-id": "msg_123",
  "svix-timestamp": "1700000000",
  "svix-signature": "v1,abc123",
};
const BODY = Buffer.from(JSON.stringify({ type: "user.created", data: {} }));

class AcceptingWebhook {
  constructor(secret) {
    this.secret = secret;
  }
  verify(body, headers) {
    AcceptingWebhook.lastCall = { secret: this.secret, body, headers };
    return JSON.parse(body.toString());
  }
}

class RejectingWebhook {
  verify() {
    throw new Error("No matching signature found");
  }
}

test("webhook: missing secret is rejected before verification", async () => {
  for (const secret of [undefined, ""]) {
    const result = await verifyWebhookEvent({
      body: BODY,
      headers: HEADERS,
      secret,
      Webhook: AcceptingWebhook,
    });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "missing-secret");
    assert.equal(result.status, 500);
  }
});

test("webhook: missing Svix headers are rejected (400)", async () => {
  for (const missing of Object.keys(HEADERS)) {
    const headers = { ...HEADERS };
    delete headers[missing];
    const result = await verifyWebhookEvent({
      body: BODY,
      headers,
      secret: "whsec_dummy",
      Webhook: AcceptingWebhook,
    });
    assert.equal(result.ok, false, `missing ${missing}`);
    assert.equal(result.reason, "missing-headers");
    assert.equal(result.status, 400);
    assert.equal(result.message, "Error: Missing Svix headers");
  }
  const noHeaders = await verifyWebhookEvent({
    body: BODY,
    secret: "whsec_dummy",
    Webhook: AcceptingWebhook,
  });
  assert.equal(noHeaders.reason, "missing-headers");
});

test("webhook: bad signature is rejected (400)", async () => {
  const result = await verifyWebhookEvent({
    body: BODY,
    headers: HEADERS,
    secret: "whsec_dummy",
    Webhook: RejectingWebhook,
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "invalid-signature");
  assert.equal(result.status, 400);
  assert.equal(result.message, "Error: Invalid webhook signature");
});

test("webhook: valid signature returns the event, headers/body passed through", async () => {
  const result = await verifyWebhookEvent({
    body: BODY,
    headers: HEADERS,
    secret: "whsec_dummy",
    Webhook: AcceptingWebhook,
  });
  assert.equal(result.ok, true);
  assert.equal(result.event.type, "user.created");
  assert.equal(AcceptingWebhook.lastCall.secret, "whsec_dummy");
  assert.equal(AcceptingWebhook.lastCall.body, BODY);
  assert.deepEqual(AcceptingWebhook.lastCall.headers, HEADERS);
});
