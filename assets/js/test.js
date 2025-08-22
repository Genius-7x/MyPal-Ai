// test.js

document.addEventListener("DOMContentLoaded", function () {
  const submitBtn = document.getElementById("submitTestBtn");
  if (submitBtn) {
    submitBtn.addEventListener("click", handleTestSubmit);
  } 
});

function handleTestSubmit() {
  const answers = collectUserAnswers();
  const result = calculatePersonality(answers);

  // Save result for results page
  localStorage.setItem("personalityResult", result);

  // Redirect to results page
  window.location.href = "results.html";
}

function collectUserAnswers() {
  // Simple placeholder: collect checked radio buttons
  const selected = document.querySelectorAll('input[type="radio"]:checked');
  return Array.from(selected).map(input => input.value);
}

function calculatePersonality(answers) {
  // Placeholder logic — customize based on your test
  if (answers.includes("logical") && answers.includes("caring")) {
    return "You are logical and caring. You value truth and empathy.";
  } else if (answers.includes("creative")) {
    return "You are creative and curious, full of imagination.";
  } else {
    return "You have a unique and balanced personality.";
  }
}
