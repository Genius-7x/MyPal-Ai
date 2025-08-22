// ai.js

async function askMyPalAI(prompt) {
  try {
    const personality = localStorage.getItem("aiPersonality") || "friendly and helpful companion";

    const response = await fetch("http://localhost:3000/api/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ prompt, personality })
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error("Error talking to AI:", error);
    return "Sorry, I couldn't connect to the AI right now.";
  }
}
