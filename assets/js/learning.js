// learning.js

// Basic in-memory learning model (can be upgraded to Firebase/DB)
const learningMemory = JSON.parse(localStorage.getItem("mypal_learning")) || {};

function learnFromUser(input, response) {
  if (!input || !response) return;

  learningMemory[input] = {
    response: response,
    lastUsed: new Date().toISOString()
  };

  localStorage.setItem("mypal_learning", JSON.stringify(learningMemory));
}

function getLearnedResponse(input) {
  return learningMemory[input]?.response || null;
}

function clearLearning() {
  localStorage.removeItem("mypal_learning");
}

export { learnFromUser, getLearnedResponse, clearLearning };
