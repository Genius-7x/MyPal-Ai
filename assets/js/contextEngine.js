// contextEngine.js

function getContextTraits() {
  const traits = JSON.parse(localStorage.getItem("mypalPersonalityTraits")) || {};
  return {
    tone: traits.tone || "casual",
    focus: traits.focus || "motivation",
    energy: traits.responseStyle || "supportive"
  };
}

function getMoodTag(input) {
  if (/sad|depressed|tired|hopeless/i.test(input)) return "lowMood";
  if (/excited|happy|won|great/i.test(input)) return "highMood";
  return "neutral";
}

function generateContextSummary(input) {
  const mood = getMoodTag(input);
  const traits = getContextTraits();
  return `User is in a ${mood} state. Respond with a ${traits.tone}, ${traits.energy} tone focusing on ${traits.focus}.`;
}

export { getContextTraits, getMoodTag, generateContextSummary };
