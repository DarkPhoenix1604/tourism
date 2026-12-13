import crypto from "crypto";

// Timing-safe check of the Razorpay checkout signature:
// HMAC-SHA256(`${orderId}|${paymentId}`, secret) as hex.
// Returns false (never throws) for missing/malformed inputs.
export function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  if (typeof signature !== "string") return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

// Error string if the Razorpay payment fields are absent, else null.
export function validatePaymentDetails(body = {}) {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return "Missing payment details";
  }
  return null;
}

// Error string if the booking input is invalid, else null.
// Syntactic checks only — package existence / amount stay in the route,
// where they are derived server-side.
export function validateBookingInput(body = {}) {
  const paymentError = validatePaymentDetails(body);
  if (paymentError) return paymentError;
  const people = Number(body.numPeople);
  if (!Number.isInteger(people) || people < 1) {
    return "Invalid numPeople";
  }
  return null;
}
