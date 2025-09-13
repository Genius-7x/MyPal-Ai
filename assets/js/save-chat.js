// save-chat.js
import { addMessage } from "./new-chat.js";
import { aiRespond } from "./main.js"; // Assuming your AI response logic

const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("userInput");
const aiResponseBox = document.getElementById("aiResponse");
const chatHistoryList = document.getElementById("chat-history-list");

// --- Render chat messages ---
function renderChat(chatArray) {
    aiResponseBox.innerHTML = "";
    chatArray.forEach(msg => {
        const p = document.createElement("p");
        p.textContent = msg.sender === "user" ? `You: ${msg.text}` : `AI: ${msg.text}`;
        aiResponseBox.appendChild(p);
    });
    aiResponseBox.scrollTop = aiResponseBox.scrollHeight;
}

// --- Submit message ---
export function initSaveChat() {
    if (!chatForm) return;

    chatForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const message = userInput.value.trim();
        if (!message) return;

        // Add user message
        addMessage("user", message);

        // Update UI immediately
        renderChat(JSON.parse(localStorage.getItem(currentChatId)) || []);

        // Clear input
        userInput.value = "";

        // Get AI response
        const aiReply = await sendMessage(message); // use your main.js logic
        addMessage("ai", aiReply);

        // Re-render chat
        renderChat(JSON.parse(localStorage.getItem(currentChatId)) || []);
    });
}
