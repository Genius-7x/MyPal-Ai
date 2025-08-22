import { GPT4All } from "gpt4all";

let gpt;

async function initOfflineBrain() {
    gpt = new GPT4All("ggml-gpt4all-j-v1.3-groovy", { modelPath: "./models" });
    await gpt.init();
}

export async function askOfflineBrain(prompt) {
    if (!gpt) await initOfflineBrain();
    const response = await gpt.prompt(prompt);
    return response;
}
