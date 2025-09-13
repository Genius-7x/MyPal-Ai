// memory.js
const STORAGE_KEY = "mypal_chats";

// Save chat/messages to localStorage
export function saveMemory(chatName, messages) {
    if (!chatName) return;
    try {
        const storedChats = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        storedChats[chatName] = storedChats[chatName] || {};
        storedChats[chatName].messages = messages;
        storedChats[chatName].pinned = storedChats[chatName].pinned || false;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(storedChats));
    } catch (err) {
        console.error("saveMemory error:", err);
    }
}

// Load chat/messages from localStorage
export function loadMemory(chatName) {
    try {
        const storedChats = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        return storedChats[chatName]?.messages || [];
    } catch {
        return [];
    }
}

// Remove a specific chat
export function clearMemory(chatName) {
    try {
        const storedChats = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        delete storedChats[chatName];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(storedChats));
    } catch (err) {
        console.error("clearMemory error:", err);
    }
}

// Get all saved chats
export function getAllChats() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
        return {};
    }
}

// Toggle pin/unpin a chat
export function togglePinMemory(chatName) {
    const storedChats = getAllChats();
    if (!storedChats[chatName]) return;
    storedChats[chatName].pinned = !storedChats[chatName].pinned;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedChats));
}
