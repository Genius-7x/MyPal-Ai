// personality.js
const defaultPersonality = {
  tone: "friendly",
  style: "casual",
  humor: true,
  curiosity: false
};

function getPersonality() {
  const stored = localStorage.getItem("mypalPersonality");
  return stored ? JSON.parse(stored) : defaultPersonality;
}

function setPersonality(newTraits) {
  localStorage.setItem("mypalPersonality", JSON.stringify(newTraits));
}
