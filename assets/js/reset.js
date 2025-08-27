import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth, confirmPasswordReset } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { firebaseConfig } from "./firebaseConfig.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Extract reset code from URL
const urlParams = new URLSearchParams(window.location.search);
const oobCode = urlParams.get("oobCode");

// DOM elements
const resetForm = document.getElementById("resetForm");
const resetMessage = document.getElementById("resetMessage");

// Utility: speak a message
function speak(message) {
  if ("speechSynthesis" in window) {
    const utter = new SpeechSynthesisUtterance(message);
    window.speechSynthesis.speak(utter);
  }
}

// Handle password reset
resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  // Password mismatch
  if (newPassword !== confirmPassword) {
    const msg = "Passwords do not match.";
    resetMessage.textContent = `❌ ${msg}`;
    resetMessage.style.color = "red";
    speak(msg);
    return;
  }

  // Invalid reset link
  if (!oobCode) {
    const msg = "Invalid or expired reset link.";
    resetMessage.textContent = `⚠️ ${msg}`;
    resetMessage.style.color = "red";
    speak(msg);
    return;
  }

  try {
    // Confirm password reset
    await confirmPasswordReset(auth, oobCode, newPassword);

    const msg = "Password updated successfully! Redirecting to Sign In.";
    resetMessage.textContent = `✅ ${msg}`;
    resetMessage.style.color = "green";
    resetForm.reset();
    speak(msg);

    // Redirect to homepage and open Sign In modal
    setTimeout(() => {
      window.location.href = "index.html#sign-in";
    }, 3000);

  } catch (error) {
    const msg = `Error: ${error.message}`;
    console.error(error);
    resetMessage.textContent = `⚠️ ${msg}`;
    resetMessage.style.color = "red";
    speak(msg);
  }
});

// Toggle password visibility
window.togglePassword = function(inputId, toggleElement) {
  const input = document.getElementById(inputId);
  if (input.type === "password") {
    input.type = "text";
    toggleElement.textContent = "🙈";
  } else {
    input.type = "password";
    toggleElement.textContent = "👁️";
  }
};
