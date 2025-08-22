import open from 'open';
import readline from 'readline';
import fetch from 'node-fetch';
import dotenv from 'dotenv';
dotenv.config();

const clientId = process.env.ALEXA_CLIENT_ID;
const clientSecret = process.env.ALEXA_CLIENT_SECRET;
const redirectUri = process.env.ALEXA_REDIRECT_URI;

const authUrl = `https://www.amazon.com/ap/oa?client_id=${clientId}&scope=alexa::smart_home&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}`;

console.log("Opening browser for Alexa auth...");
await open(authUrl);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('Paste the `code` from the redirected URL here: ', async (authCode) => {
  rl.close();

  const tokenRes = await fetch('https://api.amazon.com/auth/o2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: authCode.trim(),
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri
    })
  });

  const data = await tokenRes.json();
  console.log('Your Refresh Token:', data.refresh_token);
});
