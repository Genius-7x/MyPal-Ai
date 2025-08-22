const { GPT4All } = require("gpt4all"); // destructuring import
const path = require("path");

async function test() {
  const modelPath = path.resolve(__dirname, "models", "ggml-gpt4all-j-v1.3-groovy.bin");

  // Create the GPT4All instance
  const gpt4all = await GPT4All.create(modelPath);

  // Load the model
  await gpt4all.load();

  // Prompt it
  const response = await gpt4all.prompt("Hello, how are you?");
  console.log("Response:", response);
}

test().catch(console.error);
