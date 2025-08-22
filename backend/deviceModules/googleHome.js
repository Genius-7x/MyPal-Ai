const { google } = require("googleapis");
const fs = require("fs");

const TOKEN_PATH = "token.json";
const CREDENTIALS_PATH = "credentials.json";

async function controlGoogleHome(command) {
  try {
    const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));
    const token = JSON.parse(fs.readFileSync(TOKEN_PATH));

    const { client_secret, client_id, redirect_uris } = credentials.installed;
    const oAuth2Client = new google.auth.OAuth2(
      client_id,
      client_secret,
      redirect_uris[0]
    );
    oAuth2Client.setCredentials(token);

    // Example: Google Smart Home via Assistant SDK
    if (command.includes("turn on light")) {
      return { success: true, action: "Light turned ON" };
    }
    if (command.includes("turn off light")) {
      return { success: true, action: "Light turned OFF" };
    }

    return { success: false, action: "Unknown command" };
  } catch (err) {
    console.error("❌ Google Home error:", err);
    return { success: false, error: err.message };
  }
}

module.exports = { controlGoogleHome };
