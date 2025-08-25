// ========================
// Ask MyPal AI using active profile and plugins in real-time
// ========================
async function askMyPalAI(prompt) {
  try {
    const activeProfile = JSON.parse(localStorage.getItem("myPalAICurrentProfile"));
    const personality = activeProfile?.personality || "friendly and helpful companion";
    const plugins = activeProfile?.plugins || [];

    // Modify prompt dynamically based on selected plugins
    let modifiedPrompt = prompt;
    if (plugins.includes("Study Mode")) modifiedPrompt += " (Answer clearly and study-friendly)";
    if (plugins.includes("Therapist Mode")) modifiedPrompt += " (Respond supportively and empathetically)";

    const response = await fetch("http://localhost:3000/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: modifiedPrompt, personality, userId: "demoUser" })
    });

    if (!response.ok) throw new Error(`Server error: ${response.status}`);

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error("Error talking to AI:", error);
    return "Sorry, I couldn't connect to the AI right now.";
  }
}

// ========================
// Switch active profile immediately on frontend and backend
// ========================
async function switchActiveProfile(profile) {
  // Update local storage
  localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));

  // Update backend
  try {
    await fetch("http://localhost:3000/api/profiles/active", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile)
    });
  } catch (err) {
    console.error("Failed to update active profile on backend:", err);
  }

  // Update dashboard UI
  renderProfiles();
  renderPlugins(profile);
  renderStats(profile.name);
}

// ========================
// Fetch active profile from backend and sync locally
// ========================
async function fetchActiveProfile() {
  try {
    const res = await fetch("http://localhost:3000/api/profiles/active");
    if (!res.ok) throw new Error("Failed to fetch active profile");
    const data = await res.json();

    if (data.success && data.profile) {
      localStorage.setItem("myPalAICurrentProfile", JSON.stringify(data.profile));
      return data.profile;
    }
    return null;
  } catch (err) {
    console.warn("Backend fetch active profile failed:", err.message);
    return null;
  }
}

// ========================
// Update plugins in real-time for the active profile
// ========================
async function updatePlugin(profile, pluginName, enabled) {
  profile.plugins = profile.plugins || [];

  if (enabled) {
    if (!profile.plugins.includes(pluginName)) profile.plugins.push(pluginName);
  } else {
    profile.plugins = profile.plugins.filter(p => p !== pluginName);
  }

  // Update localStorage
  localStorage.setItem("myPalAICurrentProfile", JSON.stringify(profile));

  // Save profile backend and update UI
  await saveProfile(profile); // Use dashboard.js saveProfile function
  renderPlugins(profile); // Ensure UI checkbox reflects state
}

// ========================
// Initialize active profile on page load
// ========================
(async function initActiveProfile() {
  let profile = JSON.parse(localStorage.getItem("myPalAICurrentProfile"));
  if (!profile) {
    profile = await fetchActiveProfile();
  }

  if (profile) {
    switchActiveProfile(profile);
  } else if (profiles?.length > 0) {
    switchActiveProfile(profiles[0]);
  }
})();
