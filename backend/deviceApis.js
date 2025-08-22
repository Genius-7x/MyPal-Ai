// backend/deviceApis.js

import fetch from 'node-fetch';
import dotenv from 'dotenv';
dotenv.config();

// Refresh & get OAuth token from Amazon LWA
export async function getAlexaToken() {
  const res = await fetch('https://api.amazon.com/auth/o2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: process.env.ALEXA_REFRESH_TOKEN,
      client_id: process.env.ALEXA_CLIENT_ID,
      client_secret: process.env.ALEXA_CLIENT_SECRET
    })
  });

  const data = await res.json();
  if (!data.access_token) throw new Error('Failed to get Alexa token');
  return data.access_token;
}
