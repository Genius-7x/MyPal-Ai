// firebaseConfig.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-analytics.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js"; // <-- add this

const firebaseConfig = {
  apiKey: "AIzaSyAnwJZ3vXmkt-yc_3SfS0tfsxdl3yfPkO8",
  authDomain: "mypal-ai-41bb7.firebaseapp.com",
  projectId: "mypal-ai-41bb7",
  storageBucket: "mypal-ai-41bb7.appspot.com",
  messagingSenderId: "402069506682",
  appId: "1:402069506682:web:72c558fcca81cfee3d49c3",
  measurementId: "G-N79WZ49399"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const auth = getAuth(app); // <-- initialize Auth here

export { app, db, auth, firebaseConfig };
