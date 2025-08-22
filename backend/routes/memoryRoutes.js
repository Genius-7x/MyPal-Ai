const express = require("express");
const router = express.Router();
const { db } = require("../server");

// Save a memory
router.post("/", async (req, res) => {
  try {
    const { userId, interaction, response } = req.body;

    if (!userId || !interaction || !response) {
      return res.status(400).json({ error: "userId, interaction, and response are required" });
    }

    const docRef = await db.collection("memories").add({
      userId,
      interaction,
      response,
      timestamp: new Date(),
    });

    res.json({ success: true, id: docRef.id });
  } catch (err) {
    console.error("❌ Error saving memory:", err.message);
    res.status(500).json({ error: "Failed to save memory" });
  }
});

// Get memories for a user
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const snapshot = await db.collection("memories").where("userId", "==", userId).get();

    if (snapshot.empty) {
      return res.json([]);
    }

    const memories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(memories);
  } catch (err) {
    console.error("❌ Error fetching memories:", err.message);
    res.status(500).json({ error: "Failed to fetch memories" });
  }
});

module.exports = router;
