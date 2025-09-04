// settings.js
import { db, auth } from "./firebaseConfig.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("settingsForm");
  const resetBtn = document.getElementById("resetBtn");
  const previewBox = document.getElementById("previewMessage");
  const aiNameInput = document.getElementById("aiNameInput");
  const remindersToggle = document.getElementById("remindersToggle");

  const synth = window.speechSynthesis;
  let voices = [];

  function loadVoices() {
    voices = synth.getVoices();
  }
  window.speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices();

  function speakPreview(text, selectedVoiceName) {
    if (!text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find(v => v.name === selectedVoiceName);
    if (voice) utterance.voice = voice;
    synth.cancel();
    synth.speak(utterance);
  }

  function updatePreview(profile, speak = false) {
    const name = profile.name || "MyPal";
    const voice = profile.voice || "default";
    const message = `Hi! I'm ${name}, your AI companion.`;
    previewBox.textContent = message;
    if (speak) speakPreview(message, voice);
  }

  function defaultProfile() {
    return { 
      id: "default", 
      name: "", 
      voice: "default", 
      personality: "confident", 
      reminders: "off",   // default to off
      plugins: [] 
    };
  }

  async function loadActiveProfile(userId) {
    let profile = defaultProfile();

    try {
      if (userId) {
        const snap = await getDoc(doc(db, "activeProfile", userId));
        if (snap.exists()) profile = snap.data();
      }
    } catch (err) {
      console.warn("⚠️ Firestore fetch failed:", err);
    }

    const cached = JSON.parse(localStorage.getItem("myPalAICurrentProfile"));
    if (cached) profile = { ...profile, ...cached };

    aiNameInput.value = profile.name || "";
    form.voice.value = profile.voice || "default";
    form.personality.value = profile.personality || "confident";
    remindersToggle.value = profile.reminders || "off";

    if (profile.name) localStorage.setItem("mypal_username", profile.name);
    localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));
    localStorage.setItem("mypal.reminders.enabled", profile.reminders); // 🔹 sync toggle separately

    updatePreview(profile, false);
  }

  async function saveProfile(profile, userId) {
    try {
      if (userId) {
        await setDoc(doc(db, "profiles", userId, "list", profile.id), profile, { merge: true });
        await setDoc(doc(db, "activeProfile", userId), profile, { merge: true });
      }
    } catch (err) {
      console.warn("⚠️ Firestore save failed:", err);
    }

    localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));
    localStorage.setItem("mypal_username", profile.name);
    localStorage.setItem("mypal.reminders.enabled", profile.reminders); // 🔹 save reminders toggle

    window.dispatchEvent(new StorageEvent("storage", {
      key: "myPalAICurrentProfile",
      newValue: JSON.stringify(profile)
    }));
  }

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      console.log("✅ User logged in:", user.uid);
      await loadActiveProfile(user.uid);
    } else {
      console.log("🚪 User logged out");
      await loadActiveProfile(null);
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const userId = auth.currentUser?.uid || null;
    if (!userId) return alert("⚠️ Please login first");

    const profile = {
      id: aiNameInput.value.trim() || "default",
      name: aiNameInput.value.trim(),
      voice: form.voice.value,
      personality: form.personality.value,
      reminders: remindersToggle.value, // 🔹 save reminders state
      plugins: JSON.parse(localStorage.getItem("myPalAICurrentProfile"))?.plugins || []
    };

    await saveProfile(profile, userId);
    updatePreview(profile, true);
    alert("✅ Settings saved!");
  });

  resetBtn.addEventListener("click", async () => {
    const userId = auth.currentUser?.uid || null;
    const profile = defaultProfile();

    await saveProfile(profile, userId);

    aiNameInput.value = "";
    form.voice.value = "default";
    form.personality.value = "confident";
    remindersToggle.value = "off";
    previewBox.textContent = "Hello! I'm your new AI companion 💬";
  });
});
