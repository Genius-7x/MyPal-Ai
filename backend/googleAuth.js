// backend/googleAuth.js
import fs from "fs";
import path from "path";
import { google } from "googleapis";

// Load credentials.json
const KEYFILEPATH = path.join(process.cwd(), "credentials.json");
const SCOPES = ["https://www.googleapis.com/auth/homegraph"];

let authClient;

export async function authorizeGoogle() {
  if (!authClient) {
    const credentials = JSON.parse(fs.readFileSync(KEYFILEPATH, "utf8"));
    const { client_id, client_secret, redirect_uris } = credentials.web;

    authClient = new google.auth.OAuth2(
      client_id,
      client_secret,
      redirect_uris[0]
    );

    console.log("✅ Google Auth client initialized");
  }
  return authClient;
}
