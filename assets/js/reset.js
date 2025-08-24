import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, confirmPasswordReset } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { firebaseConfig } from "./firebaseConfig.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Get the oobCode (reset code) from the URL
const urlParams = new URLSearchParams(window.location.search);
const oobCode = urlParams.get("oobCode");

// Get form + message container
const resetForm = document.getElementById("resetForm");
const resetMessage = document.getElementById("resetMessage");

if (!resetForm || !resetMessage) {
  console.error("❌ Missing #resetForm or #resetMessage in your HTML!");
}

resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (newPassword !== confirmPassword) {
    resetMessage.textContent = "❌ Passwords do not match.";
    resetMessage.style.color = "red";
    return;
  }

  if (!oobCode) {
    resetMessage.textContent = "⚠️ Invalid or expired reset link.";
    resetMessage.style.color = "red";
    return;
  }

  try {
    await confirmPasswordReset(auth, oobCode, newPassword);
    resetMessage.textContent = "✅ Password updated successfully! You can now log in.";
    resetMessage.style.color = "green";
    resetForm.reset();
  } catch (error) {
    console.error(error);
    resetMessage.textContent = `⚠️ Error: ${error.message}`;
    resetMessage.style.color = "red";
  }
});
