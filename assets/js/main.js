console.log("🟢 main.js loaded");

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
  // If you deploy, swap to your prod URL (or read from env injected at build).
  return "http://localhost:3000";
}

// === AI Request (backend proxy on port 3000) ===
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

// === TTS via Backend (/api/tts) ===
async function speak(text, onEnd) {
  if (!text) return;

  const settings = JSON.parse(localStorage.getItem("mypalSettings")) || {};
  const traits = JSON.parse(localStorage.getItem("mypalPersonalityTraits")) || {};

  // Map your UI selections to Google voices
  // You can later expose these as selectable per-language.
  let voiceName = "en-US-Wavenet-F"; // default female
  let gender = "FEMALE";
  const pref = (settings.voice || "").toLowerCase();
  if (pref === "male") { voiceName = "en-US-Wavenet-D"; gender = "MALE"; }
  else if (pref === "female") { voiceName = "en-US-Wavenet-F"; gender = "FEMALE"; }
  else if (pref === "robotic") { voiceName = "en-US-Standard-C"; gender = "NEUTRAL"; }

  // (Optional) influence pace/pitch later via SSML on server.
  try {
    const resp = await fetch(`${getBackendURL()}/api/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        voiceName,
        languageCode: "en-US",
        gender
      })
    });

    if (!resp.ok) {
      console.error("TTS HTTP error:", resp.status, await resp.text());
      return;
    }

    const arrayBuf = await resp.arrayBuffer();
    const blob = new Blob([arrayBuf], { type: "audio/mpeg" });
    const url = URL.createObjectURL(blob);

    const audio = new Audio(url);

    // Lightweight tone/pace shaping client-side (volume only here).
    // Rate/pitch are best done via SSML in backend if needed.
    audio.volume = Math.min(Math.max(
      traits.tone === "playful" ? 1.0 :
      traits.tone === "formal" ? 0.9 :
      traits.tone === "calm" ? 0.85 : 1.0
    , 0), 1);

    audio.onended = () => {
      URL.revokeObjectURL(url);
      if (onEnd) onEnd();
    };

    await audio.play();
  } catch (e) {
    console.error("TTS play error:", e);
  }
}

// === STT (Web Speech API primary) ===
let recognition = null;
let isRecognizing = false;
let wakeActive = false;
let lastWakeTime = 0;
let wakeTimeout = null;

function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn("Web Speech API not supported. (We can add backend STT fallback later.)");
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
    if (!wakeActive) {
      setTimeout(() => { if (!isRecognizing) startWakeWordListener(); }, 500);
    }
  };

  return recognizer;
}

// === Unified sendMessage ===
async function sendMessage(userText, isVoice = false) {
  if (!userText) return;
  const responseBox = document.getElementById("aiResponse");
  const displayName = localStorage.getItem("mypal_username") || "Friend";

  responseBox.innerHTML += `<p><strong>You:</strong> ${escapeHtml(userText)}</p>`;
  document.getElementById("userInput").value = "";

  if (!isInputSafe(userText)) {
    responseBox.innerHTML += `<p>${getWarningMessage()}</p>`;
    return;
  }

  const loadingMsg = `<p><em>${displayName} is thinking...</em></p>`;
  responseBox.innerHTML += loadingMsg;
  responseBox.scrollTop = responseBox.scrollHeight;

  const aiReply = await getAIResponse(userText);

  responseBox.innerHTML = responseBox.innerHTML.replace(
    loadingMsg,
    `<p><strong>${displayName}:</strong> ${escapeHtml(aiReply)}</p>`
  );
  responseBox.scrollTop = responseBox.scrollHeight;

  // ✅ Speak only if the message originated from voice or if you want always-speak behavior.
  if (isVoice) speak(aiReply);
}

// === Voice Command Handler ===
function handleVoiceCommand(transcript) {
  const inputBox = document.getElementById("userInput");
  inputBox.value = transcript;
  sendMessage(transcript, true);
}
window.handleVoiceCommand = handleVoiceCommand;

// === Manual Listening (mic button) ===
window.startListening = function(callback = handleVoiceCommand) {
  if (!recognition) return alert("❌ Voice recognition not supported on this device.");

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

// === Wake Word Listener ===
function startWakeWordListener() {
  const aiName = (localStorage.getItem("aiName") || "mypal").toLowerCase();
  if (!recognition) return console.warn("Wake word not supported.");

  recognition.onresult = (event) => {
    const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
    console.log("🎤 Heard:", transcript);

    const wakeWords = ["hey", "hi", "hello"];
    const wakeRegex = new RegExp(`^(?:${wakeWords.join("|")})\\s+${aiName}\\b(.*)`, "i");
    const match = transcript.match(wakeRegex);
    console.log("🔍 Wake match:", match);

    const now = Date.now();

    if (!wakeActive && match && now - lastWakeTime > 2000) {
      console.log("🟢 Wake word detected!");
      wakeActive = true;
      lastWakeTime = now;

      let command = (match[1] || "").trim();
      if (!command) {
        speak("Yes, how can I help you?", () => { wakeActive = false; });
      } else {
        console.log("🎤 Command with wake word:", command);
        handleVoiceCommand(command);
      }

      clearTimeout(wakeTimeout);
      wakeTimeout = setTimeout(() => {
        console.log("⌛ Timeout, back to wake mode.");
        wakeActive = false;
      }, 10000);

    } else if (wakeActive) {
      console.log("🎤 Command during wakeActive:", transcript);
      handleVoiceCommand(transcript);
      clearTimeout(wakeTimeout);
      wakeActive = false;
    }
  };

  if (!isRecognizing) {
    recognition.start();
    isRecognizing = true;
    console.log("👂 Wake word listener active...");
  }
}

// === DOM Ready ===
document.addEventListener("DOMContentLoaded", () => {
  console.log("✅ DOM ready");

  recognition = setupSpeechRecognition();

  const micBtn = document.getElementById("mic-btn");
  const sendBtn = document.getElementById("sendBtn");
  const inputBox = document.getElementById("userInput");
  const responseBox = document.getElementById("aiResponse");

  if (micBtn) micBtn.addEventListener("click", () => startListening());

  const displayName = localStorage.getItem("mypal_username") || "Friend";
  responseBox.innerHTML = `<p>I'm <strong>${escapeHtml(displayName)}</strong>, your personal AI. Ask me anything!</p>`;

  if (sendBtn) sendBtn.addEventListener("click", () => sendMessage(inputBox.value, false));
  if (inputBox) inputBox.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(inputBox.value, false); });

  startWakeWordListener();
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
