import { getDoc, setDoc, updateDoc, arrayUnion, doc } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { db } from "./firebaseConfig.js";
import { saveMemory, loadMemory, getAllChats, clearMemory, togglePinMemory } from "./memory.js";
import { sendMessage } from "./main.js"; // Re-added this import

// --- DOM Elements ---
const newChatBtn = document.querySelector(".new-chat-btn");
const chatHistoryList = document.getElementById("chat-history-list");
const aiResponseBox = document.getElementById("aiResponse");
const userInput = document.getElementById("userInput");

// --- State ---
let currentChatId = null;
let currentMessages = [];

// --- Helpers ---
function generateChatName(userMsg, aiMsg) {
    let name = `${userMsg.slice(0, 15)} - ${aiMsg.slice(0, 15)}`;
    name = name.replace(/[^a-z0-9_\- ]/gi, "");
    return name || `Chat_${Date.now()}`;
}

function getUserId() {
    return localStorage.getItem("mypal_userId");
}

function getAIName() {
    return localStorage.getItem("aiName") || "AI";
}

function markActiveLink(chatId) {
    [...chatHistoryList.children].forEach(a => a.classList.remove("active"));
    const activeLink = [...chatHistoryList.children].find(a => a.dataset.chatId === chatId);
    if (activeLink) activeLink.classList.add("active");
}

// --- Add Message ---
export function addMessage(sender, text) {
    if (!currentChatId) return;

    const msgObj = { sender, text, timestamp: Date.now() };
    currentMessages.push(msgObj);
    saveMemory(currentChatId, currentMessages);

    const userId = getUserId();
    if (userId) {
        const chatDoc = doc(db, "chats", userId, "chatList", currentChatId);
        updateDoc(chatDoc, { messages: arrayUnion(msgObj) }).catch(() => {
            setDoc(chatDoc, { messages: [msgObj], createdAt: Date.now() });
        });
    }

    const p = document.createElement("p");
    const aiName = getAIName();
    p.textContent = sender === "user" ? `You: ${text}` : `${aiName}: ${text}`;
    aiResponseBox.appendChild(p);
    aiResponseBox.scrollTop = aiResponseBox.scrollHeight;
}

// --- Create Chat Menu ---
function createChatMenu(chatName) {
    const wrapper = document.createElement("div");
    wrapper.className = "chat-menu-wrapper";

    const btn = document.createElement("button");
    btn.className = "chat-menu-btn";
    btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-ellipsis-vertical"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
    `;

    const dropdown = document.createElement("div");
    dropdown.className = "chat-menu-dropdown";

    dropdown.innerHTML = `
        <button class="rename">Rename</button>
        <button class="pin">${loadMemory(chatName)?.pinned ? "Unpin" : "Pin"}</button>
        <button class="share">Share</button>
        <button class="delete">Delete</button>
    `;

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        document.querySelectorAll(".chat-menu-dropdown").forEach(d => d.classList.remove("show"));
        dropdown.classList.toggle("show");
    });

    dropdown.querySelector(".rename").addEventListener("click", () => renameChat(chatName));
    dropdown.querySelector(".share").addEventListener("click", () => shareChat(chatName));
    dropdown.querySelector(".pin").addEventListener("click", () => {
        pinChat(chatName);
        dropdown.querySelector(".pin").textContent = loadMemory(chatName)?.pinned ? "Unpin" : "Pin";
    });
    dropdown.querySelector(".delete").addEventListener("click", () => deleteChat(chatName));

    wrapper.appendChild(btn);
    wrapper.appendChild(dropdown);

    document.addEventListener("click", (e) => {
        // Only hide if the click is not inside a menu wrapper
        if (!wrapper.contains(e.target)) {
            dropdown.classList.remove("show");
        }
    });

    return wrapper;
}

// --- Populate Chats ---
export function populateRecentChats() {
    if (!chatHistoryList) return;

    chatHistoryList.innerHTML = "";
    const allChats = getAllChats();
    const aiName = getAIName();

    Object.keys(allChats)
        .sort((a,b) => (allChats[b].pinned ? 1 : 0) - (allChats[a].pinned ? 1 : 0))
        .forEach(chatName => {
            const link = document.createElement("a");
            link.href = "#";
            link.className = "chat-link";
            link.textContent = chatName;
            link.dataset.chatId = chatName;
            link.addEventListener("click", (e) => {
                e.preventDefault();
                loadChat(chatName, aiName);
            });

            const menu = createChatMenu(chatName);
            link.appendChild(menu);

            chatHistoryList.appendChild(link);
        });
}

// --- Load Chat ---
export function loadChat(chatId, ai_name = null) {
    currentChatId = chatId;
    currentMessages = loadMemory(chatId) || [];
    const aiName = ai_name || getAIName();

    aiResponseBox.innerHTML = "";
    if (!currentMessages.length) {
        aiResponseBox.innerHTML = `<div class="welcome-box"><p>I'm <strong>${aiName}</strong>, your personal AI. Ask me anything!</p></div>`;
    } else {
        currentMessages.forEach(msg => {
            const p = document.createElement("p");
            p.textContent = msg.sender === "user" ? `You: ${msg.text}` : `${aiName}: ${msg.text}`;
            aiResponseBox.appendChild(p);
        });
    }

    aiResponseBox.scrollTop = aiResponseBox.scrollHeight;
    markActiveLink(chatId);
}

// --- New Chat ---
export function initNewChat() {
    if (!newChatBtn) return;
    if (newChatBtn.dataset.listenerAttached) return;
    newChatBtn.dataset.listenerAttached = "true";

    newChatBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const aiName = getAIName();
        aiResponseBox.innerHTML = `<div class="welcome-box"><p>I'm <strong>${aiName}</strong>, your personal AI. Ask me anything!</p></div>`;
        aiResponseBox.scrollTop = 0;
        userInput.value = "";
        currentMessages = [];

        const loader = document.querySelector(".typing-indicator");
        if (loader) loader.remove();

        currentChatId = `chat_${Date.now()}`;
        saveMemory(currentChatId, []);

        const userId = getUserId();
        if (userId) setDoc(doc(db, "chats", userId, "chatList", currentChatId), { messages: [], createdAt: Date.now() });

        const link = document.createElement("a");
        link.href = "#";
        link.className = "chat-link";
        link.textContent = "New Chat";
        link.dataset.chatId = currentChatId;
        link.addEventListener("click", (e) => {
            e.preventDefault();
            loadChat(currentChatId, aiName);
        });

        const menu = createChatMenu(currentChatId);
        link.appendChild(menu);

        chatHistoryList.prepend(link);
        markActiveLink(currentChatId);
    });
}

// --- Rename Chat ---
export function trySetChatName(firstUserMsg, firstAIReply) {
    if (!currentChatId || !currentChatId.startsWith("chat_")) return;

    const newName = generateChatName(firstUserMsg, firstAIReply);
    saveMemory(newName, currentMessages);

    const stored = getAllChats();
    if (stored[currentChatId]) {
        delete stored[currentChatId];
        localStorage.setItem("mypal_chats", JSON.stringify(stored));
    }

    currentChatId = newName;
    populateRecentChats();
}

// --- Chat Actions ---
export function deleteChat(chatId) {
    clearMemory(chatId);
    populateRecentChats();
    if (currentChatId === chatId) {
        currentChatId = null;
        currentMessages = [];
        aiResponseBox.innerHTML = "<p>Select a chat or start a new one!</p>";
    }
}

export function pinChat(chatId) {
    togglePinMemory(chatId);
    populateRecentChats();
}

export function shareChat(chatId) {
    const messages = loadMemory(chatId);
    if (!messages.length) return;
    const text = messages.map(msg => `${msg.sender}: ${msg.text}`).join("\n");
    // Using a simple alert for now since clipboard.writeText is restricted in some environments
    navigator.clipboard.writeText(text).then(() => alert("Chat copied to clipboard!"));
}

export function renameChat(chatId) {
    const newName = prompt("Enter new chat name:");
    if (!newName) return;
    const allChats = getAllChats();
    if (!allChats[chatId]) return;

    allChats[newName] = allChats[chatId];
    delete allChats[chatId];
    localStorage.setItem("mypal_chats", JSON.stringify(allChats));

    if (currentChatId === chatId) currentChatId = newName;
    populateRecentChats();
}
