import express from "express";
import Explore from "../models/explore.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// ✅ GET: All packages
router.get("/packages", async (req, res) => {
  try {
    const allPackages = await Explore.find();
    res.json(allPackages);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ✅ GET: Single package by ID
router.get("/packages/:id", async (req, res) => {
  try {
    const pkg = await Explore.findById(req.params.id);
    if (!pkg) return res.status(404).json({ error: "Package not found" });
    res.json(pkg);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// POST: Create new package (admin only)
router.post("/packages", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, images } = req.body;

    const newPackage = new Explore({ name, description, price, images });
    await newPackage.save();

    res.status(201).json(newPackage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
