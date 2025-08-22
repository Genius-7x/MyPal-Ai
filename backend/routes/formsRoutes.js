const express = require("express");
const router = express.Router();
const { db } = require("../server");

// Save form submission
router.post("/", async (req, res) => {
  try {
    const { formType, answers } = req.body;

    if (!formType || !answers) {
      return res.status(400).json({ error: "formType and answers are required" });
    }

    const docRef = await db.collection("forms").add({
      formType,
      answers,
      submittedAt: new Date(),
    });

    res.json({ success: true, id: docRef.id });
  } catch (err) {
    console.error("❌ Error saving form:", err.message);
    res.status(500).json({ error: "Failed to save form" });
  }
});

// Get all forms (optional)
router.get("/", async (req, res) => {
  try {
    const snapshot = await db.collection("forms").get();

    if (snapshot.empty) {
      return res.json([]);
    }

    const forms = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(forms);
  } catch (err) {
    console.error("❌ Error fetching forms:", err.message);
    res.status(500).json({ error: "Failed to fetch forms" });
  }
});

module.exports = router;
