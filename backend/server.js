// ========================
// Dependencies
// ========================
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const fs = require("fs");
const path = require("path");
const { ChatOpenAI } = require("@langchain/openai");
const admin = require("firebase-admin");
const textToSpeech = require("@google-cloud/text-to-speech");
const speech = require("@google-cloud/speech");

// ========================
// Firebase Admin Setup
// ========================
const serviceAccount = require("./serviceAccountKey.json");
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});
const db = admin.firestore();

// ========================
// Express App Setup
// ========================
const app = express();
const port = process.env.PORT || 3000;
app.use(cors());
app.use(bodyParser.json({ limit: "50mb" }));

// ========================
// File storage for AI Profiles
// ========================
const PROFILES_FILE = "./profiles.json";
const ACTIVE_PROFILE_FILE = "./activeProfile.json";

const readProfiles = () =>
  JSON.parse(fs.existsSync(PROFILES_FILE) ? fs.readFileSync(PROFILES_FILE) : "[]");
const writeProfiles = (data) =>
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(data, null, 2));
const readActiveProfile = () =>
  fs.existsSync(ACTIVE_PROFILE_FILE)
    ? JSON.parse(fs.readFileSync(ACTIVE_PROFILE_FILE))
    : null;
const writeActiveProfile = (profile) =>
  fs.writeFileSync(ACTIVE_PROFILE_FILE, JSON.stringify(profile, null, 2));

// ========================
// Helper Modules
// ========================
let tryCreateReminderFromText = async () => null;
try {
  ({ tryCreateReminderFromText } = require("./reminders.js"));
} catch (err) {
  console.warn("⚠️ reminders.js not found. Reminder feature disabled.");
}

// ========================
// GPT-5 Online Model Setup
// ========================
const chatModel = new ChatOpenAI({
  openAIApiKey: process.env.OPENAI_API_KEY,
  modelName: "gpt-5",
  temperature: 1,
});

// ========================
// Google TTS & STT Setup
// ========================
const ttsClient = new textToSpeech.TextToSpeechClient();
const sttClient = new speech.SpeechClient();

// ========================
// TTS Endpoint
// ========================
app.post("/api/tts", async (req, res) => {
  try {
    const {
      text,
      voiceName = "en-US-Wavenet-F",
      languageCode = "en-US",
      gender = "FEMALE",
    } = req.body;

    const ttsRequest = {
      input: { text },
      voice: { languageCode, name: voiceName, ssmlGender: gender },
      audioConfig: { audioEncoding: "MP3" },
    };

    const [response] = await ttsClient.synthesizeSpeech(ttsRequest);

    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Disposition": `inline; filename="speech.mp3"`,
    });
    res.send(response.audioContent);
  } catch (err) {
    console.error("TTS Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ========================
// STT Endpoint
// ========================
app.post("/api/stt", async (req, res) => {
  try {
    const { audioBase64, languageCode = "en-US" } = req.body;
    const audioBuffer = Buffer.from(audioBase64, "base64");

    const sttRequest = {
      audio: { content: audioBuffer.toString("base64") },
      config: {
        encoding: "LINEAR16",
        sampleRateHertz: 16000,
        languageCode,
      },
    };

    const [response] = await sttClient.recognize(sttRequest);
    const transcription = response.results
      .map((r) => r.alternatives[0].transcript)
      .join(" ");

    res.json({ success: true, transcript: transcription });
  } catch (err) {
    console.error("STT Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ========================
// AI Ask Endpoint
// ========================
app.post("/api/ask", async (req, res) => {
  const { prompt, userId } = req.body;
  if (!prompt) return res.status(400).json({ error: "Prompt is required." });

  const activeProfile = readActiveProfile();
  const personality =
    activeProfile?.personality || "friendly and helpful companion";

  const baseInstruction = `
You are MyPal AI. Your personality is: ${personality}.
You can:
- Answer user questions naturally
- Set reminders if the user says "remind me..."
- Respond with a friendly confirmation if an action is performed
- Never say you can't perform an action if the system handles it
Be concise and friendly.
`;

  try {
    let finalResponse = "";

    const reminderCreated = await tryCreateReminderFromText(prompt);
    if (reminderCreated) {
      finalResponse = `✅ Got it! I’ve scheduled your reminder: "${reminderCreated.text}" at ${new Date(
        reminderCreated.at
      ).toLocaleTimeString()}.`;
    } else {
      console.log("🌐 Using online GPT-5...");
      const response = await chatModel.invoke([
        { role: "system", content: baseInstruction },
        { role: "user", content: prompt },
      ]);
      finalResponse = response.content;
    }

    if (userId) {
      await db.collection("users").doc(userId).collection("chatHistory").add({
        prompt,
        response: finalResponse,
        timestamp: new Date(),
      });
    }

    res.json({ response: finalResponse });
  } catch (err) {
    console.error("❌ AI processing error:", err);
    res.status(500).json({ error: "AI service failed." });
  }
});

// ========================
// AI Learning Endpoint
// ========================
app.post("/api/learn", async (req, res) => {
  const { prompt, response: aiResponse, userId } = req.body;
  if (!prompt || !aiResponse || !userId)
    return res
      .status(400)
      .json({ error: "Missing prompt, response, or userId" });

  try {
    await db.collection("users").doc(userId).collection("learning").add({
      prompt,
      response: aiResponse,
      timestamp: new Date(),
    });
    console.log("Learning data saved:", { prompt, aiResponse, userId });
    res.json({ success: true });
  } catch (err) {
    console.error("Learning save failed:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ========================
// AI Profiles Endpoints
// ========================
app.get("/api/profiles", (req, res) => res.json(readProfiles()));

app.post("/api/profiles", (req, res) => {
  const profiles = readProfiles();
  profiles.push(req.body);
  writeProfiles(profiles);
  res.json({ message: "Profile added" });
});

app.delete("/api/profiles/:name", (req, res) => {
  let profiles = readProfiles();
  profiles = profiles.filter((p) => p.name !== req.params.name);
  writeProfiles(profiles);

  const activeProfile = readActiveProfile();
  if (activeProfile && activeProfile.name === req.params.name) {
    fs.unlinkSync(ACTIVE_PROFILE_FILE);
  }

  res.json({ message: "Profile deleted" });
});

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
