import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  validateBookingInput,
  verifyRazorpaySignature,
} from "../src/lib/payment.js";

const SECRET = "test_secret";
const sign = (orderId, paymentId, secret = SECRET) =>
  crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");

const validBody = () => ({
  numPeople: 2,
  razorpayOrderId: "order_123",
  razorpayPaymentId: "pay_456",
  razorpaySignature: sign("order_123", "pay_456"),
});

test("valid Razorpay signature passes", () => {
  assert.equal(
    verifyRazorpaySignature("order_123", "pay_456", sign("order_123", "pay_456"), SECRET),
    true
  );
});

test("bad Razorpay signature is rejected", () => {
  const wrongSecretSig = sign("order_123", "pay_456", "other_secret");
  assert.equal(verifyRazorpaySignature("order_123", "pay_456", wrongSecretSig, SECRET), false);
  // Signature for a different payment must not verify.
  assert.equal(
    verifyRazorpaySignature("order_123", "pay_999", sign("order_123", "pay_456"), SECRET),
    false
  );
});

test("malformed / missing signature inputs are rejected, not thrown", () => {
  assert.equal(verifyRazorpaySignature("order_123", "pay_456", "short", SECRET), false);
  assert.equal(verifyRazorpaySignature("order_123", "pay_456", "", SECRET), false);
  assert.equal(verifyRazorpaySignature("order_123", "pay_456", undefined, SECRET), false);
  assert.equal(verifyRazorpaySignature("order_123", "pay_456", 12345, SECRET), false);
  assert.equal(verifyRazorpaySignature("", "pay_456", sign("order_123", "pay_456"), SECRET), false);
  assert.equal(
    verifyRazorpaySignature("order_123", "pay_456", sign("order_123", "pay_456"), undefined),
    false
  );
});

test("booking validation: missing payment details", () => {
  assert.equal(validateBookingInput({ numPeople: 2 }), "Missing payment details");
  assert.equal(
    validateBookingInput({ ...validBody(), razorpaySignature: undefined }),
    "Missing payment details"
  );
  assert.equal(validateBookingInput({}), "Missing payment details");
  assert.equal(validateBookingInput(), "Missing payment details");
});

test("booking validation: bad numPeople", () => {
  for (const numPeople of [0, -1, 1.5, "abc", undefined, null]) {
    assert.equal(
      validateBookingInput({ ...validBody(), numPeople }),
      "Invalid numPeople",
      `numPeople=${String(numPeople)}`
    );
  }
});

test("booking validation: valid input passes (incl. numeric string)", () => {
  assert.equal(validateBookingInput(validBody()), null);
  assert.equal(validateBookingInput({ ...validBody(), numPeople: "3" }), null);
  assert.equal(validateBookingInput({ ...validBody(), numPeople: 1 }), null);
});
