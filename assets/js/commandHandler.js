import { tryCreateReminderFromText } from "./reminders.js";

export async function handleUserCommand(userId, prompt) {
  // 1. Try parsing as a reminder
  const reminderCreated = await tryCreateReminderFromText(prompt);

  let gptResponse = "";
  if (reminderCreated) {
    gptResponse = `✅ Got it! I’ve scheduled your reminder.`;
  } else {
    // 2. Fallback to GPT-5 response
    const response = await chatModel.invoke([
      { role: "system", content: "You are a helpful AI assistant." },
      { role: "user", content: prompt }
    ]);
    gptResponse = response.content;
  }

  return gptResponse;
}
