// backendBrain.js

async function syncLearningToBackend(prompt, response, userId) {
  try {
    await fetch("http://localhost:3000/api/learn", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, response, userId })
    });
  } catch (err) {
    console.warn("Learning sync failed:", err.message);
  }
}

export { syncLearningToBackend };
