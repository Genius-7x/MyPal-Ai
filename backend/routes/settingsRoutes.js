const express = require("express");
const router = express.Router();
const { db } = require("../server");

// Save or update settings
router.post("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { voice, AIName, personality } = req.body;

    await db.collection("settings").doc(userId).set({
      userId,
      voice,
      AIName,
      personality,
      updatedAt: new Date(),
    });

    res.json({ success: true });
  } catch (err) {
    console.error("❌ Error saving settings:", err.message);
    res.status(500).json({ error: "Failed to save settings" });
  }
});

// Get settings for a user
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const doc = await db.collection("settings").doc(userId).get();

    if (!doc.exists) {
      return res.json({});
    }

    res.json({ id: doc.id, ...doc.data() });
  } catch (err) {
    console.error("❌ Error fetching settings:", err.message);
    res.status(500).json({ error: "Failed to fetch settings" });
  }
});

module.exports = router;
