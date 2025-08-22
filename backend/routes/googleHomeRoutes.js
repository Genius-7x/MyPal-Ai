const express = require("express");
const { controlGoogleHome } = require("../deviceModules/googleHome.js");

const router = express.Router();

// POST /google/home/voice
router.post("/voice", async (req, res) => {
  const { command } = req.body;

  if (!command) {
    return res.status(400).json({ error: "Command is required." });
  }

  try {
    const result = await controlGoogleHome(command.toLowerCase());
    res.json(result);
  } catch (err) {
    console.error("❌ Google Home route error:", err);
    res.status(500).json({ error: "Failed to process command." });
  }
});

module.exports = router;
