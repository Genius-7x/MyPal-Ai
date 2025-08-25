console.log("🟢 main.js loaded");

// === Restrictions ===
function isInputSafe(text) {
  const restrictedKeywords = [
    "sex", "porn", "nude", "erotic", "xxx", "nsfw",
    "hack", "hacking", "dark web", "dox", "torrent", "pirated", "illegal",
    "kill", "murder", "bomb", "gun", "terrorist", "shooting", "stab",
    "racist", "nazi", "homophobic", "slur", "bigot", "sexist",
    "suicide", "self-harm", "cutting", "kill myself",
    "casino", "betting", "gamble", "scam", "fangirl", "fanfic",
    "challenge", "blackout challenge", "blue whale",
    "doxx", "address", "real name", "ip lookup",
    "fake news", "flat earth", "conspiracy",
    "fuck", "shit", "bitch", "dick", "pussy"
  ];
  return !restrictedKeywords.some(word => text.toLowerCase().includes(word));
}

function getWarningMessage() {
  return "⚠️ Your message contains restricted content and was not sent.";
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

    const response = await fetch("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: userText,
        personality: personality,
        context: context,
        userId: userId
      })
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

// === Voice Support ===
let recognition = null;
let isRecognizing = false;
let wakeActive = false;
let lastWakeTime = 0;
let wakeTimeout = null;

function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;

  const recognizer = new SpeechRecognition();
  recognizer.lang = "en-US";
  recognizer.continuous = true;
  recognizer.interimResults = false;
  recognizer.maxAlternatives = 1;

  recognizer.onerror = e => console.error("Speech error:", e.error);

  recognizer.onend = () => {
    console.log("🎤 Recognition ended.");
    isRecognizing = false;
    if (!wakeActive) {
      setTimeout(() => {
        if (!isRecognizing) startWakeWordListener();
      }, 500);
    }
  };

  return recognizer;
}

function speak(text, callback) {
  const settings = JSON.parse(localStorage.getItem("mypalSettings")) || {};
  const traits = JSON.parse(localStorage.getItem("mypalPersonalityTraits")) || {};
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);

  if (traits.tone === "formal") {
    utterance.rate = 0.9; utterance.pitch = 1;
  } else if (traits.tone === "casual") {
    utterance.rate = 1; utterance.pitch = 1.1;
  } else if (traits.tone === "playful") {
    utterance.rate = 1.2; utterance.pitch = 1.4;
  }

  utterance.lang = "en-US";
  const voices = synth.getVoices();
  if (settings.voice === "male") {
    utterance.voice = voices.find(v => v.name.toLowerCase().includes("male")) || null;
  } else if (settings.voice === "female") {
    utterance.voice = voices.find(v => v.name.toLowerCase().includes("female")) || null;
  } else if (settings.voice === "robotic") {
    utterance.pitch = 0.5; utterance.rate = 0.8;
    utterance.voice = voices.find(v => v.name.toLowerCase().includes("google")) || null;
  }

  utterance.onend = () => {
    if (callback) callback();
  };

  synth.cancel();
  synth.speak(utterance);
}

// === Unified Send Function ===
async function sendMessage(userText, isVoice = false) {
  if (!userText) return;

  const responseBox = document.getElementById("aiResponse");
  const displayName = localStorage.getItem("mypal_username") || "Friend";

  responseBox.innerHTML += `<p><strong>You:</strong> ${userText}</p>`;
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
    `<p><strong>${displayName}:</strong> ${aiReply}</p>`
  );
  responseBox.scrollTop = responseBox.scrollHeight;

  if (isVoice) speak(aiReply); // ✅ only speak if voice input
}

// === Voice Command Handler ===
function handleVoiceCommand(transcript) {
  const inputBox = document.getElementById("userInput");
  inputBox.value = transcript;
  sendMessage(transcript, true); // mark as voice input
}
window.handleVoiceCommand = handleVoiceCommand;

// === Manual Listening (mic button) ===
window.startListening = function (callback = handleVoiceCommand) {
  if (!recognition) {
    alert("❌ Voice recognition not supported on this device.");
    return;
  }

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

// === Wake Word & Command Handling ===
function startWakeWordListener() {
  const wakeName = (localStorage.getItem("aiName") || "MyPal").toLowerCase();

  if (!recognition) {
    console.warn("Wake word not supported on this device.");
    return;
  }

  recognition.onresult = (event) => {
    const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
    console.log("🎤 Heard:", transcript);

    const wakeWords = ["hey", "hi", "hello"];
    const now = Date.now();

    if (!wakeActive) {
      if (
        (wakeWords.some(word => transcript.includes(`${word} ${wakeName}`)) || transcript === wakeName)
        && now - lastWakeTime > 2000
      ) {
        console.log("🟢 Wake word detected!");
        wakeActive = true;
        lastWakeTime = now;

        let command = transcript.replace(`hey ${wakeName}`, "")
                                .replace(`hi ${wakeName}`, "")
                                .replace(`hello ${wakeName}`, "")
                                .trim();

        if (!command) {
          speak("Yes, how can I help you?");
        } else {
          console.log("🎤 Command with wake word:", command);
          handleVoiceCommand(command);
          wakeActive = false;
          return;
        }

        clearTimeout(wakeTimeout);
        wakeTimeout = setTimeout(() => {
          console.log("⌛ No command detected, back to wake mode.");
          wakeActive = false;
        }, 10000);
      }
    } else {
      console.log("🎤 Command:", transcript);
      handleVoiceCommand(transcript);
      wakeActive = false;
      clearTimeout(wakeTimeout);
    }
  };

  recognition.start();
  isRecognizing = true;
  console.log("👂 Wake word listener active...");
}

// === DOM Ready: Set up UI & Events ===
document.addEventListener("DOMContentLoaded", () => {
  console.log("✅ DOM ready");

  recognition = setupSpeechRecognition();

  const micBtn = document.getElementById("mic-btn");
  const sendBtn = document.getElementById("sendBtn");
  const inputBox = document.getElementById("userInput");
  const responseBox = document.getElementById("aiResponse");

  if (micBtn) micBtn.addEventListener("click", () => startListening());

  const displayName = localStorage.getItem("mypal_username") || "Friend";
  responseBox.innerHTML = `<p>I'm <strong>${displayName}</strong>, your personal AI. Ask me anything!</p>`;

  sendBtn.addEventListener("click", () => sendMessage(inputBox.value, false));
  inputBox.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMessage(inputBox.value, false);
  });

  // Start wake word listener automatically
  startWakeWordListener();
});

import { learnFromUser, getLearnedResponse } from './learning.js';
import { generateContextSummary } from './contextEngine.js';
import { syncLearningToBackend } from './backendBrain.js';
