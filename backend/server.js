require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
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
// Import Modular Routes
// ========================
const saveUserRoute = require("./routes/saveUser");
const googleHomeRoutes = require("./routes/googleHomeRoutes"); // Google Home control routes
const memoryRoutes = require("./routes/memoryRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const formsRoutes = require("./routes/formsRoutes");

// ========================
// Express App Setup
// ========================
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());

// Mount routes
app.use("/api/user", saveUserRoute);
app.use("/api/memory", memoryRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/forms", formsRoutes);
app.use("/google/home", googleHomeRoutes);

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
  const { prompt, personality, userId } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required." });
  }

  const baseInstruction = personality
    ? `You are an AI with the following personality: ${personality}. Respond accordingly.`
    : `You are a helpful and friendly AI companion.`;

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
// Start Server
// ========================
app.listen(port, () => {
  console.log(`✅ MyPal AI server running at http://localhost:${port}`);
});
