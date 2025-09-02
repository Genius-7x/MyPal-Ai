import { db, auth } from "./firebaseConfig.js";
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

// DOM elements
const profileList = document.getElementById("profileList");
const profileNameInput = document.getElementById("profileNameInput");
const profilePersonalitySelect = document.getElementById("profilePersonalitySelect");
const profileVoiceSelect = document.getElementById("profileVoiceSelect"); // New element reference
const addProfileBtn = document.getElementById("addProfileBtn");
const pluginsSection = document.getElementById("pluginsSection");
const statsContainer = document.getElementById("statsContainer");

let profiles = JSON.parse(localStorage.getItem("aiProfiles")) || [];
let activeProfile = JSON.parse(localStorage.getItem("myPalAICurrentProfile")) || null;

profiles = profiles.map(p => ({ ...p, plugins: p.plugins || [], voice: p.voice || "default" }));

// Load all profiles
async function loadProfiles(userId) {
  try {
    if (!userId) return;
    const snapshot = await getDocs(collection(db, "profiles", userId, "list"));
    profiles = snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data(),
      plugins: docSnap.data().plugins || [],
      voice: docSnap.data().voice || "default"
    }));
    localStorage.setItem("aiProfiles", JSON.stringify(profiles));
  } catch (err) {
    console.warn("⚠️ Firestore fetch failed, using localStorage", err.message);
  }
}

// Save profile
async function saveProfile(profile, userId) {
  const index = profiles.findIndex(p => p.id === profile.id);
  if (index > -1) profiles[index] = profile;
  else profiles.push(profile);

  localStorage.setItem("aiProfiles", JSON.stringify(profiles));

  try {
    if (userId) {
      await setDoc(doc(db, "profiles", userId, "list", profile.id), profile, { merge: true });
    }
  } catch (err) {
    console.warn("⚠️ Firestore save failed", err.message);
  }

  renderProfiles();
  if (activeProfile?.id === profile.id) renderStats(profile.id);

  window.dispatchEvent(new StorageEvent("storage", {
    key: "myPalAICurrentProfile",
    newValue: JSON.stringify(profile)
  }));
}

// Switch active profile
async function switchActiveProfile(profile, userId) {
  activeProfile = { ...profile, voice: profile.voice || "default" };
  localStorage.setItem("myPalAICurrentProfile", JSON.stringify(activeProfile));
  localStorage.setItem("mypal_username", profile.name);

  try {
    if (userId) {
      await setDoc(doc(db, "activeProfile", userId), activeProfile, { merge: true });
    }
  } catch (err) {
    console.error("⚠️ Failed to update active profile:", err);
  }

  window.dispatchEvent(new StorageEvent("storage", {
    key: "myPalAICurrentProfile",
    newValue: JSON.stringify(activeProfile)
  }));

  renderProfiles();
  renderPlugins(activeProfile);
  renderStats(activeProfile.id);
}

// Add new profile
addProfileBtn.addEventListener("click", async () => {
  const name = profileNameInput.value.trim();
  const personality = profilePersonalitySelect.value;
  const voice = profileVoiceSelect.value; // Get the voice value
  if (!name) return alert("Enter a name!");

  const profile = {
    id: name,
    name,
    personality,
    plugins: [],
    voice, // Add the voice property
  };

  const userId = auth.currentUser?.uid || null;
  await saveProfile(profile, userId);
  profileNameInput.value = "";
  switchActiveProfile(profile, userId);
});

// Render profiles
function renderProfiles() {
  profileList.innerHTML = "";
  profiles.forEach(profile => {
    const div = document.createElement("div");
    div.className = "profile-item";
    if (activeProfile?.id === profile.id) div.style.border = "2px solid #00ffc3";

    // Updated to display the voice
    const voiceDisplay = profile.voice === "default" ? "Default" :
      profile.voice === "Google UK English Female" ? "Female" :
      profile.voice === "Google UK English Male" ? "Male" :
      "Robotic";
    
    div.textContent = `${profile.name} (${profile.personality}, Voice: ${voiceDisplay})`;

    const switchBtn = document.createElement("button");
    switchBtn.textContent = "Switch";
    switchBtn.className = "btn switch-btn";
    switchBtn.onclick = () => switchActiveProfile(profile, auth.currentUser?.uid);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "btn delete-btn";
    deleteBtn.onclick = async () => {
      profiles = profiles.filter(p => p.id !== profile.id);
      localStorage.setItem("aiProfiles", JSON.stringify(profiles));

      if (activeProfile?.id === profile.id) {
        localStorage.removeItem("myPalAICurrentProfile");
        localStorage.removeItem("mypal_username");
        activeProfile = null;
        pluginsSection.innerHTML = "";
        statsContainer.innerHTML = "";
      }

      try {
        if (auth.currentUser) {
          await deleteDoc(doc(db, "profiles", auth.currentUser.uid, "list", profile.id));
        }
      } catch {
        console.warn("⚠️ Firestore delete failed");
      }

      renderProfiles();

      if (!activeProfile) {
        window.dispatchEvent(new StorageEvent("storage", {
          key: "myPalAICurrentProfile",
          newValue: null
        }));
      }
    };

    div.appendChild(switchBtn);
    div.appendChild(deleteBtn);
    profileList.appendChild(div);
  });
}

// Render plugins
function renderPlugins(profile) {
  profile.plugins = profile.plugins || [];
  pluginsSection.innerHTML = "<h3>Plugins</h3>";
  const availablePlugins = ["Study Mode", "Therapist Mode"];

  availablePlugins.forEach(plugin => {
    const div = document.createElement("div");
    div.className = "plugin-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = `${profile.id}-${plugin}`;
    checkbox.checked = profile.plugins.includes(plugin);

    checkbox.addEventListener("change", async () => {
      profile.plugins = profile.plugins || [];
      if (checkbox.checked) {
        if (!profile.plugins.includes(plugin)) profile.plugins.push(plugin);
      } else {
        profile.plugins = profile.plugins.filter(p => p !== plugin);
      }

      localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));
      localStorage.setItem("mypal_username", profile.name);

      await saveProfile(profile, auth.currentUser?.uid);
    });

    const label = document.createElement("label");
    label.htmlFor = checkbox.id;
    label.textContent = plugin;

    div.appendChild(checkbox);
    div.appendChild(label);
    pluginsSection.appendChild(div);
  });
}

// Stats
async function recordInteraction(profileId, promptLength = 1) {
  const statsRef = doc(db, "stats", profileId);
  let stats = { uses: 0, messages: 0 };

  try {
    const snap = await getDoc(statsRef);
    if (snap.exists()) stats = snap.data();
    stats.uses += 1;
    stats.messages += promptLength;
    await setDoc(statsRef, stats);
  } catch (err) {
    console.warn("⚠️ Firestore stats save failed", err);
  }

  const localStats = JSON.parse(localStorage.getItem("interactionStats")) || {};
  localStats[profileId] = stats;
  localStorage.setItem("interactionStats", JSON.stringify(localStats));

  renderStats(profileId);
}

async function renderStats(profileId) {
  let profileStats = { uses: 0, messages: 0 };
  try {
    const snap = await getDoc(doc(db, "stats", profileId));
    if (snap.exists()) profileStats = snap.data();
  } catch {
    const stats = JSON.parse(localStorage.getItem("interactionStats")) || {};
    profileStats = stats[profileId] || { uses: 0, messages: 0 };
  }

  statsContainer.innerHTML = `
    <h3>${profileId} Stats</h3>
    <p>Total Uses: ${profileStats.uses}</p>
    <p>Messages Sent: ${profileStats.messages}</p>
  `;
}

// Sync with settings.html
window.addEventListener("storage", e => {
  if (e.key === "myPalAICurrentProfile" && e.newValue) {
    const newProfile = JSON.parse(e.newValue);
    const index = profiles.findIndex(p => p.id === newProfile.id);
    if (index > -1) profiles[index] = newProfile;
    else profiles.push(newProfile);

    localStorage.setItem("aiProfiles", JSON.stringify(profiles));
    activeProfile = newProfile;

    renderProfiles();
    renderPlugins(newProfile);
    renderStats(newProfile.id);
  }
});

// Initial load
onAuthStateChanged(auth, async (user) => {
  if (user) {
    await loadProfiles(user.uid);

    try {
      const snap = await getDoc(doc(db, "activeProfile", user.uid));
      if (snap.exists()) {
        activeProfile = snap.data();
        localStorage.setItem("myPalAICurrentProfile", JSON.stringify(activeProfile));
        localStorage.setItem("mypal_username", activeProfile.name);
      }
    } catch (err) {
      console.warn("⚠️ Failed to fetch activeProfile:", err);
    }

    if (activeProfile) {
      renderPlugins(activeProfile);
      renderStats(activeProfile.id);
    } else if (profiles.length > 0) {
      switchActiveProfile(profiles[0], user.uid);
    }

    renderProfiles();
  }
});