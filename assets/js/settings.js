document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("settingsForm");
  const resetBtn = document.getElementById("resetBtn");
  const previewBox = document.getElementById("previewMessage");
  const aiNameInput = document.getElementById("aiNameInput");
  const synth = window.speechSynthesis;
  let voices = [];

  // Load voices
  function loadVoices() {
    voices = synth.getVoices();
  }
  window.speechSynthesis.onvoiceschanged = loadVoices;

  // Speak function
  function speakPreview(text, selectedVoiceName) {
    if (!text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find(v => v.name === selectedVoiceName);
    if (voice) utterance.voice = voice;
    synth.cancel();
    synth.speak(utterance);
  }

  // Update preview text (no personality style anymore)
  function updatePreview(settings, speak = false) {
    const name = settings.name || "MyPal";
    const voice = settings.voice || "default";

    const message = `Hi! I'm ${name}, your AI companion.`; // ✅ cleaned up
    previewBox.textContent = message;

    if (speak) {
      speakPreview(message, voice);
    }
  }

  // Load saved settings
  const savedSettings = JSON.parse(localStorage.getItem("mypalSettings"));
  if (savedSettings) {
    aiNameInput.value = savedSettings.name || "";
    form.voice.value = savedSettings.voice || "default";
    form.personality.value = savedSettings.personality || "confident";
    updatePreview(savedSettings, false); // just text, no voice
  }

  // Handle form submit (Save)
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const aiName = aiNameInput.value.trim();
    const settings = {
      name: aiName,
      voice: form.voice.value,
      personality: form.personality.value, // still saved but not shown in preview
    };

    localStorage.setItem("mypalSettings", JSON.stringify(settings));
    localStorage.setItem("mypal_username", aiName);

    updatePreview(settings, true); // ✅ only speak here
    alert("Settings saved successfully!");
  });

  // Handle reset
  resetBtn.addEventListener("click", () => {
    aiNameInput.value = "";
    form.voice.value = "default";
    form.personality.value = "confident";
    localStorage.removeItem("mypalSettings");
    localStorage.removeItem("mypal_username");
    previewBox.textContent = "Hello! I'm your new AI companion 💬";
  });
});
