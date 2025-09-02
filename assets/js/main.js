console.log("🟢 main.js loaded");

// === Firestore + Auth Setup ===
import { app, db, auth } from "./firebaseConfig.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

// === Restrictions ===
function isInputSafe(text) {
  const restrictedKeywords = [
    "sex","porn","nude","erotic","xxx","nsfw",
    "hack","hacking","dark web","dox","torrent","pirated","illegal",
    "kill","murder","bomb","gun","terrorist","shooting","stab",
    "racist","nazi","homophobic","slur","bigot","sexist",
    "suicide","self-harm","cutting","kill myself",
    "casino","betting","gamble","scam","fangirl","fanfic",
    "challenge","blackout challenge","blue whale",
    "doxx","address","real name","ip lookup",
    "fake news","flat earth","conspiracy",
    "fuck","shit","bitch","dick","pussy"
  ];
  return !restrictedKeywords.some(word => text.toLowerCase().includes(word));
}
function getWarningMessage() {
  return "⚠️ Your message contains restricted content and was not sent.";
}

// === Helpers ===
function getBackendURL() {
  return "http://localhost:3000";
}

// === Profile Handling ===
export async function updateAIProfile() {
  const responseBox = document.getElementById("aiResponse");
  let aiName = "MyPal"; // Set a default name as a starting point

  const userId = localStorage.getItem("mypal_userId");

  // 1️⃣ Fetch from Firestore first (from the correct collection)
  if (userId) {
    try {
      const userDoc = await getDoc(doc(db, "activeProfile", userId));
      if (userDoc.exists()) {
        const fsProfile = userDoc.data();
        if (fsProfile.name) {
          aiName = fsProfile.name;
        }
      }
    } catch (err) {
      console.warn("❌ Firestore fetch failed:", err);
    }
  }

  // 2️⃣ Sync the final name to LocalStorage
  localStorage.setItem("aiName", aiName);

  // 3️⃣ Update UI
  const welcomeText = document.getElementById("welcome-text");
  if (welcomeText) {
    welcomeText.textContent = `Say hello to your AI companion, ${aiName}!`;
  }

  if (responseBox) {
    responseBox.innerHTML = `<p>I'm <strong>${escapeHtml(aiName)}</strong>, your personal AI. Ask me anything!</p>`;
  }
  
  // 4️⃣ Start the wake word listener with the correct name after the UI is updated
  startWakeWordListener();

  return { aiName: aiName, username: localStorage.getItem("mypal_username") };
}
window.updateAIProfile = updateAIProfile;
document.addEventListener("profileSwitched", updateAIProfile);
window.addEventListener("storage", (e) => {
  if (e.key === "myPalAICurrentProfile") updateAIProfile();
});

// === AI Request ===
async function getAIResponse(userText) {
  try {
    const traits = JSON.parse(localStorage.getItem("mypalPersonalityTraits")) || {};
    const tone = traits.tone || "friendly";
    const energy = traits.energy || "calm";
    const personality = `${tone}, ${energy} personality`;
    const userId = localStorage.getItem("mypal_userId") || null;

    const context = generateContextSummary(userText);
    const learned = getLearnedResponse(userText);
    if (learned) return learned;

    const response = await fetch(`${getBackendURL()}/api/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: userText, personality, context, userId })
    });

    if (!response.ok) throw new Error(`Server returned status ${response.status}`);
    const data = await response.json();

    console.log("🧠 AI response raw:", data);

    learnFromUser(userText, data.response);
    syncLearningToBackend(userText, data.response, userId);

    return data.response;
  } catch (error) {
    console.error("AI error:", error);
    return "Sorry, I couldn't reach the AI server.";
  }
}

// === TTS via Web Speech API (Free Workaround) ===
async function speak(text, onEnd) {
  if (!text) return;

  const utterance = new SpeechSynthesisUtterance(text);
  
  const settings = JSON.parse(localStorage.getItem("mypalSettings")) || {};
  const traits = JSON.parse(localStorage.getItem("mypalPersonalityTraits")) || {};
  
  // Optional: Set voice based on user settings
  const voices = speechSynthesis.getVoices();
  const pref = (settings.voice || "").toLowerCase();
  if (pref === "male") {
    utterance.voice = voices.find(v => v.gender === "male" || v.name.includes("Male"));
  } else if (pref === "female") {
    utterance.voice = voices.find(v => v.gender === "female" || v.name.includes("Female"));
  } else if (pref === "robotic") {
    utterance.voice = voices.find(v => v.name.includes("Standard"));
  }

  utterance.volume = Math.min(Math.max(
    traits.tone === "playful" ? 1.0 :
    traits.tone === "formal" ? 0.9 :
    traits.tone === "calm" ? 0.85 : 1.0
  , 0), 1);

  utterance.onend = () => {
    if (onEnd) onEnd();
  };

  speechSynthesis.speak(utterance);
}

// === STT Setup ===
let recognition = null;
let isRecognizing = false;
let isAwaitingCommand = false;
let commandTimeout = null;

function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn("Web Speech API not supported.");
    return null;
  }

  const recognizer = new SpeechRecognition();
  recognizer.lang = "en-US";
  recognizer.continuous = true;
  recognizer.interimResults = false;
  recognizer.maxAlternatives = 1;

  recognizer.onerror = e => console.error("Speech error:", e.error);
  recognizer.onend = () => {
    isRecognizing = false;
    if (!isAwaitingCommand) {
      setTimeout(() => { if (!isRecognizing) startWakeWordListener(); }, 500);
    }
  };

  return recognizer;
}

// Function to reset the command timeout
function resetCommandTimeout() {
  clearTimeout(commandTimeout);
  commandTimeout = setTimeout(() => {
    isAwaitingCommand = false;
    console.log("⌛ Timeout. Back to wake word mode.");
  }, 10000); // 10 seconds
}

// === Unified sendMessage ===
async function sendMessage(userText, isVoice = false) {
  if (!userText) return;
  const responseBox = document.getElementById("aiResponse");
  const aiName = localStorage.getItem("aiName") || "your AI";

  responseBox.innerHTML += `<p><strong>You:</strong> ${escapeHtml(userText)}</p>`;
  document.getElementById("userInput").value = "";

  if (!isInputSafe(userText)) {
    responseBox.innerHTML += `<p>${getWarningMessage()}</p>`;
    return;
  }

  const loadingMsg = `<p><em>${aiName} is thinking...</em></p>`;
  responseBox.innerHTML += loadingMsg;
  responseBox.scrollTop = responseBox.scrollHeight;

  const aiReply = await getAIResponse(userText);

  responseBox.innerHTML = responseBox.innerHTML.replace(
    loadingMsg,
    `<p><strong>${aiName}:</strong> ${escapeHtml(aiReply)}</p>`
  );
  responseBox.scrollTop = responseBox.scrollHeight;

  if (isVoice) {
    speak(aiReply, () => {
      resetCommandTimeout(); // Restart the timer after the AI finishes speaking
    });
  }
}

// === Voice Command ===
function handleVoiceCommand(transcript) {
  const inputBox = document.getElementById("userInput");
  inputBox.value = transcript;
  sendMessage(transcript, true);
}
window.handleVoiceCommand = handleVoiceCommand;

// === Manual Listening ===
window.startListening = function(callback = handleVoiceCommand) {
  if (!recognition) return alert("❌ Voice recognition not supported.");

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    console.log("🎤 You said:", transcript);
    callback(transcript);
    recognition.stop();
  };

  if (!isRecognizing) {
    recognition.start();
    isRecognizing = true;
    console.log("🎤 Manual listening...");
  }
};

// === Wake Word ===
function startWakeWordListener() {
  const aiName = (localStorage.getItem("aiName") || "ai").toLowerCase();
  if (!recognition) return console.warn("Wake word not supported.");

  if (!isRecognizing) {
    recognition.start();
    isRecognizing = true;
    console.log("👂 Wake word listener active...");
  }

  recognition.onresult = (event) => {
    const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
    console.log("🎤 Heard:", transcript);

    if (isAwaitingCommand) {
      // We are awaiting a command, so any speech is a command
      console.log("👂 Command received:", transcript);
      handleVoiceCommand(transcript);
      return;
    }

    const wakeWords = ["hey", "hi", "hello"];
    const wakeRegex = new RegExp(`^(?:${wakeWords.join("|")})\\s+${aiName}\\b(.*)`, "i");
    const match = transcript.match(wakeRegex);
    console.log("🔍 Wake match:", match);

    const now = Date.now();

    if (match && now - (window.lastWakeTime || 0) > 2000) {
      console.log("🟢 Wake word detected!");
      window.lastWakeTime = now;
      
      let command = (match[1] || "").trim();
      if (!command) {
        // If there's no command, say the prompt and start the timer
        speak("Yes, how can I help you?", () => {
          isAwaitingCommand = true;
          resetCommandTimeout();
        });
      } else {
        // If a command is given immediately, process it
        console.log("🎤 Command with wake word:", command);
        isAwaitingCommand = true; // Set state to continue conversation
        handleVoiceCommand(command);
      }
    }
  };
}

// === DOM Ready ===
document.addEventListener("DOMContentLoaded", async () => {
  console.log("✅ DOM ready");

  recognition = setupSpeechRecognition();

  const micBtn = document.getElementById("mic-btn");
  const sendBtn = document.getElementById("sendBtn");
  const inputBox = document.getElementById("userInput");

  if (micBtn) micBtn.addEventListener("click", () => startListening());
  if (sendBtn) sendBtn.addEventListener("click", () => sendMessage(inputBox.value, false));
  if (inputBox) inputBox.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(inputBox.value, false); });

  // Call the update function to set the AI's name and start the listener
  await updateAIProfile();
});

// === Auth Listener ===
onAuthStateChanged(auth, async (user) => {
  if (user) {
    console.log("✅ User logged in:", user.uid);

    await setDoc(doc(db, "users", user.uid), {
      username: user.displayName || "",
      email: user.email || "",
      personality: "Friendly",
      theme: "Light",
      lastLogin: new Date()
    }, { merge: true });

    if (user.displayName) localStorage.setItem("mypal_username", user.displayName);
    localStorage.setItem("mypal_userId", user.uid);
  } else {
    console.log("🚪 User logged out");
    localStorage.removeItem("mypal_userId");
    localStorage.removeItem("mypal_username");
  }
});

// === Utils ===
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// === Imports (learning + memory) ===
import { learnFromUser, getLearnedResponse } from './learning.js';
import { generateContextSummary } from './contextEngine.js';
import { syncLearningToBackend } from './backendBrain.js';