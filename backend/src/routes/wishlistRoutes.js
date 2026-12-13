import express from "express"
import Wishlist from "../models/wishlist.js"
import { requireAuth, requireSelfOrAdmin } from "../middleware/auth.js"

const router = express.Router()

// POST /api/wishlist
router.post("/", requireAuth, async (req, res) => {
  try {
    const { places } = req.body
    const email = req.auth.email

    if (!places || !Array.isArray(places)) {
      return res.status(400).json({ error: "Invalid request body" })
    }

    const created = await Promise.all(
      places.map((place) =>
        Wishlist.create({
          userEmail: email,
          placeName: place.name,
          visitDate: place.visitDate,
        })
      )
    )

    res.status(201).json(created)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to add place(s)" })
  }
})

// GET /api/wishlist/user/:email
router.get("/user/:email", requireAuth, requireSelfOrAdmin, async (req, res) => {
  try {
    const list = await Wishlist.find({ userEmail: req.params.email }).sort({ visitDate: 1 })
    res.json(list)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to fetch wishlist" })
  }
})

// POST /api/wishlist/delete
router.post("/delete", requireAuth, async (req, res) => {
  try {
    const { placeName } = req.body
    const email = req.auth.email

    if (!placeName) {
      return res.status(400).json({ error: "Missing email or placeName" })
    }

    const deleted = await Wishlist.findOneAndDelete({ userEmail: email, placeName })

    if (!deleted) {
      return res.status(404).json({ error: "Place not found" })
    }

    res.status(200).json({ message: "Place deleted" })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to delete wishlist item" })
  }
})

// POST /api/wishlist/update
router.post("/update", requireAuth, async (req, res) => {
  try {
    const { placeName, visitDate } = req.body
    const email = req.auth.email

    if (!placeName || !visitDate) {
      return res.status(400).json({ error: "Missing fields" })
    }

    const updated = await Wishlist.findOneAndUpdate(
      { userEmail: email, placeName },
      { visitDate: new Date(visitDate) },
      { new: true }
    )

    if (!updated) {
      return res.status(404).json({ error: "Place not found" })
    }

    res.json(updated)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Failed to update place" })
  }
})

export default router
