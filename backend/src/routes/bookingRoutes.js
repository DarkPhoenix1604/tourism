import express from "express";
import crypto from "crypto";
import Booking from "../models/bookings.js";
import Explore from "../models/explore.js";
import { requireAuth, requireAdmin, requireSelfOrAdmin } from "../middleware/auth.js";

const router = express.Router();

// Create a booking — only after verifying the Razorpay payment signature.
// Amount, package name and user email are derived server-side.
router.post("/", requireAuth, async (req, res) => {
  try {
    const {
      invoiceId, paymentMethod, bookingDate, numPeople,
      razorpayOrderId, razorpayPaymentId, razorpaySignature,
    } = req.body;

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) return res.status(500).json({ error: "Payments are not configured" });
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: "Missing payment details" });
    }
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");
    const sigBuf = Buffer.from(razorpaySignature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(400).json({ error: "Payment verification failed" });
    }

    // Idempotent: same payment submitted twice returns the existing booking.
    const existing = await Booking.findOne({ razorpayPaymentId });
    if (existing) return res.status(200).json(existing);

    const pkg = await Explore.findById(invoiceId);
    if (!pkg) return res.status(404).json({ error: "Package not found" });
    const people = Number(numPeople);
    if (!Number.isInteger(people) || people < 1) {
      return res.status(400).json({ error: "Invalid numPeople" });
    }

    const booking = new Booking({
      invoiceId: pkg._id,
      packageName: pkg.name,
      paymentMethod,
      paymentAmount: pkg.price * people,
      bookingDate,
      paymentDate: new Date(),
      numPeople: people,
      userEmail: req.auth.email,
      razorpayOrderId,
      razorpayPaymentId,
    });
    await booking.save();
    res.status(201).json(booking);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: "Booking already recorded" });
    res.status(500).json({ error: "Failed to create booking" });
  }
});

// Get all bookings (admin only)
router.get("/all", requireAuth, requireAdmin, async (req, res) => {
  try {
    const allBookings = await Booking.find().sort({ paymentDate: -1 });
    res.json(allBookings);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch all bookings" });
  }
});

// Get bookings for a specific user (self or admin)
router.get("/user/:email", requireAuth, requireSelfOrAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find({ userEmail: req.params.email.toLowerCase() }).sort({ paymentDate: -1 });
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

export default router;
