const express = require("express");
const router = express.Router();
const { db } = require("../server");

// Save a new user
router.post("/", async (req, res) => {
  try {
    const { name, email, preferences } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: "Name and email are required" });
    }

    const docRef = await db.collection("users").add({
      name,
      email,
      preferences: preferences || {},
      createdAt: new Date(),
    });

    res.json({ success: true, id: docRef.id });
  } catch (err) {
    console.error("❌ Error saving user:", err.message);
    res.status(500).json({ error: "Failed to save user" });
  }
});

module.exports = router;
