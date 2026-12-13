import express from "express";
import Razorpay from "razorpay";
import { v4 as uuidv4 } from "uuid";
import Explore from "../models/explore.js";
import { requireAuth } from "../middleware/auth.js";

// Creates a Razorpay order. The amount is computed server-side from the
// package price x numPeople (in paise) — never trusted from the client.
const router = express.Router();

router.post("/", requireAuth, async (req, res) => {
  const { packageId, numPeople } = req.body;

  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    return res.status(500).json({ error: "Payments are not configured" });
  }

  try {
    const pkg = await Explore.findById(packageId);
    if (!pkg) return res.status(404).json({ error: "Package not found" });
    const people = Number(numPeople);
    if (!Number.isInteger(people) || people < 1) {
      return res.status(400).json({ error: "Invalid numPeople" });
    }

    const razorpay = new Razorpay({ key_id, key_secret });
    const order = await razorpay.orders.create({
      amount: Math.round(pkg.price * people * 100), // paise
      currency: "INR",
      receipt: uuidv4(),
      payment_capture: 1,
    });

    res.status(200).json(order);
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    res.status(500).json({ error: "Failed to create Razorpay order" });
  }
});

export default router;
