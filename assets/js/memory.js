// memory.js

// Save user memory to localStorage
function saveMemory(key, value) {
  localStorage.setItem(`mypal_${key}`, JSON.stringify(value));
}

// Load user memory from localStorage
function loadMemory(key) {
  const data = localStorage.getItem(`mypal_${key}`);
  return data ? JSON.parse(data) : null;
}

// Clear specific memory key
function clearMemory(key) {
  localStorage.removeItem(`mypal_${key}`);
}

// Example usage:
// saveMemory("username", "Oreoluwa");
// const name = loadMemory("username");