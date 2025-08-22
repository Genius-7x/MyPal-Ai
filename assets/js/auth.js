// assets/js/auth.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut 
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

// ==========================
// ✅ Firebase Config
// (replace with your own keys if needed)
// ==========================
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

// ✅ Export auth for onAuthStateChanged in index.html
export { auth };
