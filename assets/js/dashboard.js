// ========================
// DOM Elements
// ========================
const profileList = document.getElementById("profileList");
const profileNameInput = document.getElementById("profileNameInput");
const profilePersonalitySelect = document.getElementById("profilePersonalitySelect");
const addProfileBtn = document.getElementById("addProfileBtn");

const pluginsSection = document.getElementById("pluginsSection");
const statsContainer = document.getElementById("statsContainer");

// ========================
// State
// ========================
let profiles = JSON.parse(localStorage.getItem("aiProfiles")) || [];
let activeProfile = JSON.parse(localStorage.getItem("myPalAICurrentProfile"));

// Normalize profiles to always have plugins + voice
profiles = profiles.map(p => ({ 
  ...p, 
  plugins: p.plugins || [], 
  voice: p.voice || "default" 
}));

// ========================
// Load profiles from backend
// ========================
async function loadProfiles() {
  try {
    const res = await fetch("http://localhost:3000/api/profiles");
    if (!res.ok) throw new Error("Failed to fetch profiles");
    const data = await res.json();

    if (data.success && Array.isArray(data.profiles)) {
      profiles = data.profiles.map(p => ({
        name: p.id,
        personality: p.personality,
        plugins: p.plugins || [],
        voice: p.voice || "default"   // ✅ include voice
      }));
      localStorage.setItem("aiProfiles", JSON.stringify(profiles));
    }
  } catch (err) {
    console.warn("Backend fetch failed, using localStorage", err.message);
  }
}

// ========================
// Save profile
// ========================
async function saveProfile(profile) {
  const index = profiles.findIndex(p => p.name === profile.name);
  if (index > -1) profiles[index] = profile;
  else profiles.push(profile);

  localStorage.setItem("aiProfiles", JSON.stringify(profiles));

  try {
    await fetch("http://localhost:3000/api/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile)
    });
  } catch (err) {
    console.warn("Backend save failed", err.message);
  }

  renderProfiles();
  if (activeProfile?.name === profile.name) renderStats(profile.name);
}

// ========================
// Switch active profile
// ========================
async function switchActiveProfile(profile) {
  activeProfile = { ...profile, voice: profile.voice || "default" }; // ✅ ensure voice carried
  localStorage.setItem("myPalAICurrentProfile", JSON.stringify(activeProfile));
  localStorage.setItem("mypal_username", profile.name);

  try {
    await fetch("http://localhost:3000/api/profiles/active", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(activeProfile)
    });
  } catch (err) {
    console.error("Failed to update active profile on backend:", err);
  }

  renderProfiles();
  renderPlugins(activeProfile);
  renderStats(activeProfile.name);
}

// ========================
// Add new profile (dashboard UI)
// ========================
addProfileBtn.addEventListener("click", () => {
  const name = profileNameInput.value.trim();
  const personality = profilePersonalitySelect.value;
  if (!name) return alert("Enter a name!");

  // ✅ new profiles include voice = default
  const profile = { name, personality, plugins: [], voice: "default" };
  saveProfile(profile);
  profileNameInput.value = "";
  switchActiveProfile(profile);
});

// ========================
// Render profiles
// ========================
function renderProfiles() {
  profileList.innerHTML = "";

  profiles.forEach(profile => {
    const div = document.createElement("div");
    div.className = "profile-item";
    if (activeProfile?.name === profile.name) div.style.border = "2px solid #00ffc3";

    // ✅ show voice in listing
    div.textContent = `${profile.name} (${profile.personality}, Voice: ${profile.voice || "default"})`;

    const switchBtn = document.createElement("button");
    switchBtn.textContent = "Switch";
    switchBtn.className = "btn";
    switchBtn.onclick = () => switchActiveProfile(profile);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "btn";
    deleteBtn.onclick = async () => {
      profiles = profiles.filter(p => p.name !== profile.name);
      localStorage.setItem("aiProfiles", JSON.stringify(profiles));

      if (activeProfile?.name === profile.name) {
        localStorage.removeItem("myPalAICurrentProfile");
        localStorage.removeItem("mypal_username");
        activeProfile = null;
        pluginsSection.innerHTML = "";
        statsContainer.innerHTML = "";
      }

      try {
        await fetch(`http://localhost:3000/api/profiles/${profile.name}`, { method: "DELETE" });
      } catch {
        console.warn("Backend delete failed");
      }

      renderProfiles();
    };

    div.appendChild(switchBtn);
    div.appendChild(deleteBtn);
    profileList.appendChild(div);
  });
}

// ========================
// Render Plugins
// ========================
function renderPlugins(profile) {
  profile.plugins = profile.plugins || [];

  pluginsSection.innerHTML = "<h3>Plugins</h3>";
  const availablePlugins = ["Study Mode", "Therapist Mode"];

  availablePlugins.forEach(plugin => {
    const div = document.createElement("div");
    div.className = "plugin-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = `${profile.name}-${plugin}`;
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
      await saveProfile(profile);
    });

    const label = document.createElement("label");
    label.htmlFor = checkbox.id;
    label.textContent = plugin;

    div.appendChild(checkbox);
    div.appendChild(label);
    pluginsSection.appendChild(div);
  });
}

// ========================
// Stats
// ========================
function recordInteraction(profileName, promptLength = 1) {
  const stats = JSON.parse(localStorage.getItem("interactionStats")) || {};
  if (!stats[profileName]) stats[profileName] = { uses: 0, messages: 0 };

  stats[profileName].uses += 1;
  stats[profileName].messages += promptLength;
  localStorage.setItem("interactionStats", JSON.stringify(stats));

  fetch("http://localhost:3000/api/stats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profileName, uses: 1, messages: promptLength })
  }).catch(() => console.warn("Backend stats failed"));

  renderStats(profileName);
}

function renderStats(profileName) {
  const stats = JSON.parse(localStorage.getItem("interactionStats")) || {};
  const profileStats = stats[profileName] || { uses: 0, messages: 0 };

  statsContainer.innerHTML = `
    <h3>${profileName} Stats</h3>
    <p>Total Uses: ${profileStats.uses}</p>
    <p>Messages Sent: ${profileStats.messages}</p>
  `;
}

// ========================
// Sync with settings.html (listen for changes)
// ========================
window.addEventListener("storage", e => {
  if (e.key === "myPalAICurrentProfile" && e.newValue) {
    const newProfile = JSON.parse(e.newValue);

    // Ensure it's added to aiProfiles
    const index = profiles.findIndex(p => p.name === newProfile.name);
    if (index > -1) {
      profiles[index] = newProfile;
    } else {
      profiles.push(newProfile);
    }

    localStorage.setItem("aiProfiles", JSON.stringify(profiles));
    activeProfile = newProfile;

    renderProfiles();
    renderPlugins(newProfile);
    renderStats(newProfile.name);
  }
});

// ========================
// Initial load
// ========================
(async function init() {
  await loadProfiles();
  profiles = profiles.map(p => ({ ...p, plugins: p.plugins || [], voice: p.voice || "default" })); // normalize
  renderProfiles();

  if (activeProfile) {
    activeProfile.plugins = activeProfile.plugins || [];
    activeProfile.voice = activeProfile.voice || "default"; // ✅ ensure voice
    renderPlugins(activeProfile);
    renderStats(activeProfile.name);
  } else if (profiles.length > 0) {
    switchActiveProfile(profiles[0]);
  }
})();
