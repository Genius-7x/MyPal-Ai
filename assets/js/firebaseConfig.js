// firebase.js

// Import Firebase core and optional services via CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-analytics.js";
// You can add other services here when needed:
// import { getFirestore } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
// import { getAuth } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
// import { getStorage } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-storage.js";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyAnwJZ3vXmkt-yc_3SfS0tfsxdl3yfPkO8",
  authDomain: "mypal-ai-41bb7.firebaseapp.com",
  projectId: "mypal-ai-41bb7",
  storageBucket: "mypal-ai-41bb7.appspot.com",
  messagingSenderId: "402069506682",
  appId: "1:402069506682:web:72c558fcca81cfee3d49c3",
  measurementId: "G-N79WZ49399"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Export app for use in other modules
export { app };
