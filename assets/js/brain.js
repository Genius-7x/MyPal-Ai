// brain.js
import { GPT4All } from "gpt4all";

let gpt4all; // offline brain instance

// Initialize offline brain
async function initOfflineBrain() {
    if (!gpt4all) {
        gpt4all = new GPT4All("ggml-gpt4all-j-v1.3-groovy", { modelPath: "./models" });
        await gpt4all.init();
    }
}

// Ask GPT-5 online brain
async function askOnlineBrain(prompt) {
    const apiKey = localStorage.getItem("openai_api_key");
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: "gpt-5", // replace with actual GPT-5 API model name
            messages: [{ role: "user", content: prompt }]
        })
    });

    const data = await response.json();
    return data.choices[0]?.message?.content || "No response from GPT-5.";
}

// Ask GPT4All offline brain
async function askOfflineBrain(prompt) {
    await initOfflineBrain();
    return await gpt4all.prompt(prompt);
}

// Smart auto-switch function
export async function askAI(prompt) {
    if (navigator.onLine) {
        try {
            return await askOnlineBrain(prompt);
        } catch (err) {
            console.warn("Online brain failed, using offline brain...");
            return await askOfflineBrain(prompt);
        }
    } else {
        return await askOfflineBrain(prompt);
    }
}
