// backend/routes/googleAuthRoutes.js
const express = require("express");
const { google } = require("googleapis");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const KEYFILEPATH = path.join(process.cwd(), "credentials.json");
const TOKEN_PATH = path.join(process.cwd(), "token.json");

// Safe scope for local testing
const SCOPES = ["https://www.googleapis.com/auth/userinfo.profile"];

// Step 1: Redirect user to Google login
router.get("/auth/google", (req, res) => {
  try {
    const credentials = JSON.parse(fs.readFileSync(KEYFILEPATH, "utf8"));
    const { client_id, client_secret, redirect_uris } = credentials.web;

    const oAuth2Client = new google.auth.OAuth2(
      client_id,
      client_secret,
      redirect_uris[0]
    );

    const authUrl = oAuth2Client.generateAuthUrl({
      access_type: "offline",
      scope: SCOPES,
    });

    res.redirect(authUrl);
  } catch (err) {
    console.error("❌ Error reading credentials.json:", err);
    res.status(500).send("❌ Failed to read credentials.json");
  }
});

// Step 2: Callback URL to save token.json
router.get("/oauth2callback", async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send("❌ No code returned from Google");

  try {
    const credentials = JSON.parse(fs.readFileSync(KEYFILEPATH, "utf8"));
    const { client_id, client_secret, redirect_uris } = credentials.web;

    const oAuth2Client = new google.auth.OAuth2(
      client_id,
      client_secret,
      redirect_uris[0]
    );

    // Exchange code for tokens
    const { tokens } = await oAuth2Client.getToken(code);
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
    console.log("✅ token.json created successfully!");
    res.send("✅ token.json generated! You can close this page now.");
  } catch (err) {
    console.error("❌ Error getting token:", err);
    res.status(500).send("❌ Failed to get token");
  }
});

module.exports = router;
