// Load saved settings from localStorage
const aiName = localStorage.getItem("mypal_username") || "MyPal";
const voiceType = localStorage.getItem("aiVoice") || "default";
const aiPersonality = localStorage.getItem("aiPersonality") || "a calm and supportive companion";

// Show welcome message
const welcomeEl = document.getElementById("welcome-text");
if (welcomeEl) {
  welcomeEl.innerHTML = `Welcome back! I'm <strong>${aiName}</strong>.`;
}

// Handle user message and talk to backend
async function askAI(userMessage) {
  try {
    const response = await fetch("http://localhost:3000/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: userMessage,
        personality: aiPersonality
      }),
    });

    const data = await response.json();
    return data.reply;
  } catch (error) {
    console.error("Error talking to AI:", error);
    return "Sorry, I couldn't reach the AI. Please try again later.";
  }
}

// Handle UI input and output
const inputEl = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const chatBox = document.getElementById("chat-box");

sendBtn?.addEventListener("click", async () => {
  const userMessage = inputEl.value.trim();
  if (!userMessage) return;

  // Show user message
  chatBox.innerHTML += `<div class="user"><strong>You:</strong> ${userMessage}</div>`;
  inputEl.value = "";

  // Get AI response
  const aiReply = await askAI(userMessage);
  chatBox.innerHTML += `<div class="ai"><strong>${aiName}:</strong> ${aiReply}</div>`;

  // Scroll to latest
  chatBox.scrollTop = chatBox.scrollHeight;

  // Optionally speak the AI response
  if ("speechSynthesis" in window) {
    const utterance = new SpeechSynthesisUtterance(aiReply);
    utterance.voice = speechSynthesis.getVoices().find(v => v.name === voiceType) || null;
    speechSynthesis.speak(utterance);
  }
});
