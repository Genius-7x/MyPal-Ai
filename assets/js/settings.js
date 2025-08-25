document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("settingsForm");
  const resetBtn = document.getElementById("resetBtn");
  const previewBox = document.getElementById("previewMessage");
  const aiNameInput = document.getElementById("aiNameInput");
  const synth = window.speechSynthesis;
  let voices = [];

  // Load available voices
  function loadVoices() {
    voices = synth.getVoices();
  }
  window.speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices();

  // Speak preview function
  function speakPreview(text, selectedVoiceName) {
    if (!text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find(v => v.name === selectedVoiceName);
    if (voice) utterance.voice = voice;
    synth.cancel();
    synth.speak(utterance);
  }

  // Update preview text and optionally speak
  function updatePreview(profile, speak = false) {
    const name = profile.name || "MyPal";
    const voice = profile.voice || "default";

    const message = `Hi! I'm ${name}, your AI companion.`;
    previewBox.textContent = message;

    if (speak) speakPreview(message, voice);
  }

  // Load current profile or create default
  function loadActiveProfile() {
    let profile = JSON.parse(localStorage.getItem("myPalAICurrentProfile"));
    if (!profile) {
      profile = { name: "", voice: "default", personality: "confident" };
      localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));
    }

    aiNameInput.value = profile.name || "";
    form.voice.value = profile.voice || "default";
    form.personality.value = profile.personality || "confident";

    // Sync name for main.js / results.html
    if (profile.name) localStorage.setItem("mypal_username", profile.name);

    updatePreview(profile, false);
  }

  loadActiveProfile();

  // Save settings handler
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const profile = {
      name: aiNameInput.value.trim(),
      voice: form.voice.value,
      personality: form.personality.value,
    };

    // Update localStorage
    localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));
    localStorage.setItem("mypal_username", profile.name); // ✅ sync for results.html

    // Update backend profile
    try {
      await fetch("http://localhost:3000/api/profiles/active", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
    } catch (err) {
      console.warn("Backend update failed, saved locally only.", err);
    }

    updatePreview(profile, true);
    alert("Settings saved successfully!");
  });

  // Reset settings handler
  resetBtn.addEventListener("click", async () => {
    const defaultProfile = { name: "", voice: "default", personality: "confident" };
    localStorage.setItem("myPalAICurrentProfile", JSON.stringify(defaultProfile));
    localStorage.setItem("mypal_username", ""); // ✅ reset for results.html

    // Optionally reset backend profile
    try {
      await fetch("http://localhost:3000/api/profiles/active", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(defaultProfile)
      });
    } catch (err) {
      console.warn("Backend reset failed, local only.", err);
    }

    aiNameInput.value = "";
    form.voice.value = "default";
    form.personality.value = "confident";
    previewBox.textContent = "Hello! I'm your new AI companion 💬";
  });
});
