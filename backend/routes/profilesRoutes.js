const express = require("express");
const router = express.Router();
const { db } = require("../server"); // Initialized Firestore
const admin = require("firebase-admin");

// ==========================
// Get all AI profiles
// ==========================
router.get("/", async (req, res) => {
  try {
    const snapshot = await db.collection("aiProfiles").get();
    const profiles = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    res.json({ success: true, profiles });
  } catch (err) {
    console.error("Error fetching profiles:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================
// Create or update a profile
// ==========================
router.post("/", async (req, res) => {
  const { name, personality, plugins = [] } = req.body;
  if (!name) return res.status(400).json({ success: false, error: "Profile name is required" });

  try {
    await db.collection("aiProfiles").doc(name).set({
      personality: personality || "friendly",
      plugins,
      stats: { uses: 0, messages: 0 }
    }, { merge: true });

    res.json({ success: true, message: `Profile "${name}" saved successfully.` });
  } catch (err) {
    console.error("Error saving profile:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================
// Delete a profile
// ==========================
router.delete("/:name", async (req, res) => {
  const { name } = req.params;
  if (!name) return res.status(400).json({ success: false, error: "Profile name is required" });

  try {
    await db.collection("aiProfiles").doc(name).delete();
    res.json({ success: true, message: `Profile "${name}" deleted successfully.` });
  } catch (err) {
    console.error("Error deleting profile:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================
// Set active profile
// ==========================
router.put("/active", async (req, res) => {
  const profile = req.body;
  if (!profile?.name) return res.status(400).json({ success: false, error: "Profile data is required" });

  try {
    await db.collection("settings").doc("activeProfile").set(profile, { merge: true });
    res.json({ success: true, message: `Active profile set to "${profile.name}".` });
  } catch (err) {
    console.error("Error setting active profile:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ==========================
// Get active profile
// ==========================
router.get("/active", async (req, res) => {
  try {
    const doc = await db.collection("settings").doc("activeProfile").get();
    if (!doc.exists) return res.json({ success: true, profile: null });
    res.json({ success: true, profile: doc.data() });
  } catch (err) {
    console.error("Error fetching active profile:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
