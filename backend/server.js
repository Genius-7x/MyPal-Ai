require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const fs = require("fs");
const { ChatOpenAI } = require("@langchain/openai");
const admin = require("firebase-admin");

// ========================
// Firebase Admin Setup
// ========================
const serviceAccount = require("./serviceAccountKey.json");
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});
const db = admin.firestore();
module.exports.db = db;

// ========================
// Express App Setup
// ========================
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

// ========================
// File storage for AI Profiles (backend)
// ========================
const PROFILES_FILE = "./profiles.json";
const ACTIVE_PROFILE_FILE = "./activeProfile.json";

// Helpers
const readProfiles = () => JSON.parse(fs.existsSync(PROFILES_FILE) ? fs.readFileSync(PROFILES_FILE) : "[]");
const writeProfiles = (data) => fs.writeFileSync(PROFILES_FILE, JSON.stringify(data, null, 2));
const readActiveProfile = () => fs.existsSync(ACTIVE_PROFILE_FILE) ? JSON.parse(fs.readFileSync(ACTIVE_PROFILE_FILE)) : null;
const writeActiveProfile = (profile) => fs.writeFileSync(ACTIVE_PROFILE_FILE, JSON.stringify(profile, null, 2));

// ========================
// GPT-5 Online Model Setup
// ========================
const chatModel = new ChatOpenAI({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: "gpt-5",
  temperature: 0.8,
});

// ========================
// AI Ask Endpoint
// ========================
app.post("/api/ask", async (req, res) => {
  const { prompt, userId } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt is required." });

  const activeProfile = readActiveProfile();
  const personality = activeProfile ? activeProfile.personality : "friendly and helpful companion";
  const baseInstruction = `You are an AI with the following personality: ${personality}. Respond accordingly.`;

  try {
    console.log("🌐 Using online GPT-5...");
    const response = await chatModel.invoke([
      { role: "system", content: baseInstruction },
      { role: "user", content: prompt },
    ]);
    const finalResponse = response.content;

    // Save chat history in Firebase
    if (userId) {
      await db.collection("users").doc(userId).collection("chatHistory").add({
        prompt,
        response: finalResponse,
        timestamp: new Date(),
      });
    }

    return res.json({ response: finalResponse });
  } catch (err) {
    console.error("❌ AI processing error:", err.message);
    return res.status(500).json({ error: "AI service failed." });
  }
});

// ========================
// AI Profiles Endpoints
// ========================

// Get all profiles
app.get("/api/profiles", (req, res) => {
  res.json(readProfiles());
});

// Add new profile
app.post("/api/profiles", (req, res) => {
  const profiles = readProfiles();
  profiles.push(req.body);
  writeProfiles(profiles);
  res.json({ message: "Profile added" });
});

// Delete profile
app.delete("/api/profiles/:name", (req, res) => {
  let profiles = readProfiles();
  profiles = profiles.filter(p => p.name !== req.params.name);
  writeProfiles(profiles);

  const activeProfile = readActiveProfile();
  if (activeProfile && activeProfile.name === req.params.name) {
    fs.unlinkSync(ACTIVE_PROFILE_FILE);
  }

  res.json({ message: "Profile deleted" });
});

// Switch active profile
app.put("/api/profiles/active", (req, res) => {
  writeActiveProfile(req.body);
  res.json({ message: "Active profile updated" });
});

// ========================
// Start Server
// ========================
app.listen(port, () => {
  console.log(`✅ MyPal AI server running at http://localhost:${port}`);
});
