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
      profile = { name: "", voice: "default", personality: "confident", plugins: [] };
      localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));
    }

    aiNameInput.value = profile.name || "";
    form.voice.value = profile.voice || "default";
    form.personality.value = profile.personality || "confident";

    // Sync name for results.html
    if (profile.name) localStorage.setItem("mypal_username", profile.name);

    updatePreview(profile, false);
  }

  loadActiveProfile();

  // Save profile (sync with dashboard.js logic)
  async function saveProfile(profile) {
    let profiles = JSON.parse(localStorage.getItem("aiProfiles")) || [];

    // normalize
    profiles = profiles.map(p => ({ ...p, plugins: p.plugins || [] }));

    const index = profiles.findIndex(p => p.name === profile.name);
    if (index > -1) {
      profiles[index] = profile;
    } else {
      profiles.push(profile);
    }

    localStorage.setItem("aiProfiles", JSON.stringify(profiles));
    localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));
    localStorage.setItem("mypal_username", profile.name);

    try {
      await fetch("http://localhost:3000/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
      await fetch("http://localhost:3000/api/profiles/active", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
    } catch (err) {
      console.warn("Backend save failed, local only.", err);
    }
  }

  // Save settings handler
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const profile = {
      name: aiNameInput.value.trim(),
      voice: form.voice.value,
      personality: form.personality.value,
      plugins: JSON.parse(localStorage.getItem("myPalAICurrentProfile"))?.plugins || []
    };

    await saveProfile(profile);
    updatePreview(profile, true);
    alert("Settings saved successfully!");
  });

  // Reset settings handler
  resetBtn.addEventListener("click", async () => {
    const defaultProfile = { name: "", voice: "default", personality: "confident", plugins: [] };

    await saveProfile(defaultProfile);

    aiNameInput.value = "";
    form.voice.value = "default";
    form.personality.value = "confident";
    previewBox.textContent = "Hello! I'm your new AI companion 💬";
  });
});
