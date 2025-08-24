// assets/js/auth.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

// ✅ Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyAnwJZ3vXmkt-yc_3SfS0tfsxdl3yfPkO8",
  authDomain: "mypal-ai-41bb7.firebaseapp.com",
  projectId: "mypal-ai-41bb7",
  storageBucket: "mypal-ai-41bb7.firebasestorage.app",
  messagingSenderId: "402069506682",
  appId: "1:402069506682:web:72c558fcca81cfee3d49c3"
};

// ✅ Initialize Firebase
const app = initializeApp(firebaseConfig);

// ✅ Initialize Auth
const auth = getAuth(app);

// ==========================
// Core Auth Functions
// ==========================
export async function signup(email, password) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error) {
    throw error;
  }
}

export async function login(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);

    // ✅ Remember Me logic
    const rememberMeCheckbox = document.getElementById("rememberMe");
    if (rememberMeCheckbox && rememberMeCheckbox.checked) {
      localStorage.setItem("rememberedEmail", email);
    } else {
      localStorage.removeItem("rememberedEmail");
    }

    return userCredential.user;
  } catch (error) {
    throw error;
  }
}

export async function logout() {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
}

// ✅ Forgot Password
export async function forgotPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    throw error;
  }
}

// ✅ Auto-fill Remember Me on page load
window.addEventListener("load", () => {
  const savedEmail = localStorage.getItem("rememberedEmail");
  if (savedEmail) {
    const emailField = document.getElementById("authEmail"); // matches your index.html input id
    const rememberMeCheckbox = document.getElementById("rememberMe");
    if (emailField) emailField.value = savedEmail;
    if (rememberMeCheckbox) rememberMeCheckbox.checked = true;
  }
});

// ==========================
// Forgot Password Wiring
// ==========================
window.addEventListener("DOMContentLoaded", () => {
  const forgotPasswordLink = document.getElementById("forgotPasswordLink");
  const emailField = document.getElementById("authEmail");

  if (forgotPasswordLink && emailField) {
    forgotPasswordLink.addEventListener("click", async (e) => {
      e.preventDefault();
      const email = emailField.value.trim();

      if (!email) {
        alert("⚠ Please enter your email first!");
        return;
      }

      try {
        await forgotPassword(email);
        alert("✅ Password reset email sent! Check your inbox.");
      } catch (err) {
        alert("❌ " + err.message);
      }
    });
  }
});

// ✅ Export auth
export { auth };
