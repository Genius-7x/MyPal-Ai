const chatInput_grow = document.getElementById("userInput");

console.log("🟢 main.js loaded");

// === Firestore + Auth Setup ===
import { app, db, auth } from "./firebaseConfig.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { tryCreateReminderFromText } from "./reminders.js";

// 1. Imports
import { initNewChat, addMessage, loadChat, populateRecentChats, trySetChatName } from "./new-chat.js";
import { initSaveChat } from "./save-chat.js";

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

// === Helpers ===
function getBackendURL() {
    return "http://localhost:3000";
}

// === Profile Handling ===
export async function updateAIProfile() {
    const responseBox = document.getElementById("aiResponse");
    let aiName = "MyPal";

    const userId = localStorage.getItem("mypal_userId");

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

    localStorage.setItem("aiName", aiName);

    const welcomeText = document.getElementById("welcome-text");
    if (welcomeText) {
        welcomeText.textContent = `Say hello to your AI companion, ${aiName}!`;
    }

    if (responseBox) {
        responseBox.innerHTML = `<p>I'm <strong>${escapeHtml(aiName)}</strong>, your personal AI. Ask me anything!</p>`;
    }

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
let isSpeaking = false;
async function speak(text, onEnd) {
    if (!text) return;
    // 🚩 FIX: Stop recognition BEFORE speaking to prevent self-listening
    if (recognition && isRecognizing) {
        recognition.stop();
    }

    const utterance = new SpeechSynthesisUtterance(text);

    const settings = JSON.parse(localStorage.getItem("mypalSettings")) || {};
    const traits = JSON.parse(localStorage.getItem("mypalPersonalityTraits")) || {};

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
        traits.tone === "calm" ? 0.85 : 1.0,
        0
    ), 1);

    utterance.onstart = () => {
        isSpeaking = true;
    };

    utterance.onend = () => {
        isSpeaking = false;
        // 🚩 FINAL FIX: Wait 1 second before restarting recognition
        console.log("⌛ AI finished speaking. Waiting 1 second before restarting listener...");
        setTimeout(() => {
            startWakeWordListener();
        }, 1000); // 1000ms (1 second) delay
        if (onEnd) onEnd();
    };

    speechSynthesis.speak(utterance);
}

// === STT Setup ===
let recognition = null;
let isRecognizing = false;
let isAwaitingCommand = false;
let commandTimeout = null;
let restartTimeout = null;
let isMicActive = false; // 🚩 NEW: Safety flag to prevent double-clicks

function setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        console.warn("Web Speech API not supported.");
        return null;
    }

    const recognizer = new SpeechRecognition();
    recognizer.lang = "en-US";
    recognizer.interimResults = false;
    recognizer.maxAlternatives = 1;

    recognizer.onerror = e => {
        console.error("Speech error:", e.error);
    };

    return recognizer;
}

function restartRecognition() {
    if (isRecognizing || isMicActive || (recognition && (recognition.state === 'listening' || recognition.state === 'starting'))) {
        console.warn("🟡 Recognition is already active. Skipping restart.");
        return;
    }
    try {
        isMicActive = true; // 🚩 NEW: Set the safety flag
        recognition.continuous = true;
        recognition.start();
        isRecognizing = true;
        console.log("👂 Wake word listener active...");
    } catch (e) {
        console.error("❌ Failed to start recognition:", e);
        isMicActive = false; // 🚩 NEW: Reset the safety flag on failure
    }
}

function resetCommandTimeout() {
    clearTimeout(commandTimeout);
    commandTimeout = setTimeout(() => {
        isAwaitingCommand = false;
        console.log("⌛ Timeout. Back to wake word mode.");
        recognition.stop();
    }, 10000);
}

// === Unified sendMessage ===
async function sendMessage(userText, isVoice = false) {
    if (!userText) return;
    const responseBox = document.getElementById("aiResponse");
    const aiName = localStorage.getItem("aiName") || "your AI";

    responseBox.innerHTML += `<p><strong>You:</strong> ${escapeHtml(userText)}</p>`;
    document.getElementById("userInput").value = "";
    if (responseBox) {
        responseBox.scrollTop = responseBox.scrollHeight;
        // ensure page also scrolls so the growing input is visible
        window.scrollTo(0, document.body.scrollHeight);
    }

    if (!isInputSafe(userText)) {
        responseBox.innerHTML += `<p>${getWarningMessage()}</p>`;
        return;
    }

    // Try to create a reminder if the message starts with "remind me..."
    tryCreateReminderFromText(userText);

    const loadingMsg = `<p><em>${aiName} is thinking...</em></p>`;
    responseBox.innerHTML += loadingMsg;

    const aiReply = await getAIResponse(userText);

    // 3. Hook AI responses to memory
    addMessage("user", userText);
    addMessage("ai", aiReply);
    trySetChatName(userText, aiReply);

    responseBox.innerHTML = responseBox.innerHTML.replace(
        loadingMsg,
        `<p><strong>${aiName}:</strong> ${escapeHtml(aiReply)}</p>`
    );
    if (responseBox) {
        responseBox.scrollTop = responseBox.scrollHeight;
        // ensure page also scrolls so the growing input is visible
        window.scrollTo(0, document.body.scrollHeight);
    }

    if (isVoice) {
        speak(aiReply, () => {
            resetCommandTimeout();
        });
    }
}

// === Voice Command ===
function handleVoiceCommand(transcript) {
    if (recognition) {
        recognition.stop();
    }

    const inputBox = document.getElementById("userInput");
    inputBox.value = transcript;
    sendMessage(transcript, true);
    resetCommandTimeout();
}
window.handleVoiceCommand = handleVoiceCommand;

// === Manual Listening (PERMANENTLY FIXED) ===
window.startListening = function() {
    if (!recognition) {
        alert("❌ Voice recognition not supported.");
        return;
    }

    // 🚩 NEW: Immediately check if the mic is already in use
    if (isMicActive) {
        console.warn("🟡 Mic is already active. Ignoring rapid click.");
        return;
    }

    isMicActive = true; // 🚩 NEW: Set the safety flag
    console.log("🟡 Manual mic button pressed. Stopping wake word listener...");

    recognition.stop();

    const waitForStop = new Promise((resolve) => {
        const onEnd = () => {
            console.log("✅ Previous session ended. Safe to start new one.");
            recognition.removeEventListener('end', onEnd);
            resolve();
        };
        recognition.addEventListener('end', onEnd);
    });

    waitForStop.then(() => {
        recognition.continuous = false;
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log("🎤 Manual command heard:", transcript);
            handleVoiceCommand(transcript);
            isMicActive = false; // 🚩 NEW: Reset the flag after a successful command
        };

        recognition.onend = () => {
            console.log("🎤 Manual listening session ended. Restoring wake word listener...");
            isMicActive = false; // 🚩 NEW: Reset the flag on end
            startWakeWordListener();
        };

        try {
            recognition.start();
            isRecognizing = true;
            console.log("🎤 Manual listening active...");
        } catch (e) {
            console.error("❌ Failed to start manual recognition:", e);
            isMicActive = false; // 🚩 NEW: Reset the flag on failure
            startWakeWordListener();
        }
    });
};

// === Wake Word ===
function startWakeWordListener() {
    const aiName = (localStorage.getItem("aiName") || "ai").toLowerCase();
    if (!recognition) return console.warn("Wake word not supported.");

    recognition.onend = () => {
        isRecognizing = false;
        isMicActive = false; // 🚩 NEW: Reset on end for wake word as well
        console.log("🎤 Recognition ended. Restarting...");
        restartTimeout = setTimeout(restartRecognition, 500);
    };

    recognition.onresult = (event) => {
        if (isSpeaking) {
            console.log("🟡 Ignoring result while AI is speaking.");
            return;
        }

        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
        console.log("🎤 Heard:", transcript);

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
                isAwaitingCommand = true;
                speak("Yes, how can I help you?", () => {
                    resetCommandTimeout();
                });
            } else {
                console.log("🎤 Command with wake word:", command);
                isAwaitingCommand = true;
                handleVoiceCommand(command);
            }
        } else if (isAwaitingCommand) {
            console.log("👂 Command received:", transcript);
            handleVoiceCommand(transcript);
        }
    };

    restartRecognition();
}

// === DOM Ready ===
document.addEventListener("DOMContentLoaded", async () => {
    console.log("✅ DOM ready");

    recognition = setupSpeechRecognition();

    const chatForm = document.getElementById("chat-form");
    const chatInput = document.getElementById("userInput");

    if (chatForm && chatInput) {
        chatForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const text = chatInput.value.trim();
            if (!text) return;

            sendMessage(text, false);
            chatInput.value = "";
        });
    }

    // auto-grow & keep page scrolled so user sees what they type
    const chatInput_grow = document.getElementById("chat-input") || document.getElementById("userInput");
    const aiResponse_grow = document.getElementById("aiResponse");
    if (chatInput_grow) {
        chatInput_grow.style.overflow = "hidden";
        const resize = () => {
            chatInput_grow.style.height = "auto";
            chatInput_grow.style.height = chatInput_grow.scrollHeight + "px";
            // keep page scrolled down to show typing area
            window.scrollTo(0, document.body.scrollHeight);
            // also keep chat box scrolled to bottom
            if (aiResponse_grow) aiResponse_grow.scrollTop = aiResponse_grow.scrollHeight;
        };
        chatInput_grow.addEventListener("input", resize);
        // call once to initialize correct height
        setTimeout(resize, 0);
    }

    const micBtn = document.getElementById("mic-btn");
    const sendBtn = document.getElementById("sendBtn");

    if (micBtn) micBtn.addEventListener("click", () => window.startListening());
    if (sendBtn) sendBtn.addEventListener("click", () => sendMessage(chatInput.value, false));
    if (chatInput) chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage(chatInput.value, false); });

    // Initialize chat system
    initNewChat();
    populateRecentChats();
    initSaveChat();

    // Load the last active chat
    const lastChatId = localStorage.getItem("lastChatId");
    if (lastChatId) {
        await loadChat(lastChatId);
    }
    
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

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js")
        .then(() => console.log("✅ Service Worker registered"))
        .catch(err => console.error("❌ Service Worker failed:", err));
}

// === Exports for other modules ===
export { sendMessage };             // for new-chat.js
export { sendMessage as aiRespond }; // for save-chat.js
