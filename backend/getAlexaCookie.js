// getAlexaCookie.js (ESM)
import AlexaCookie from 'alexa-cookie2';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

const OUT = './alexa-cookie.json';
const PORT = process.env.ALEXA_PROXY_PORT || 3456;
const OWN_IP = process.env.ALEXA_PROXY_OWN_IP || 'localhost'; // change if calling from another machine
const AMAZON_PAGE = process.env.AMAZON_PAGE || 'amazon.com'; // e.g. 'amazon.com' or 'amazon.de' or 'amazon.co.jp'

console.log('Starting Alexa cookie proxy...');
console.log(`Open this URL in a browser (on the same machine or network): http://${OWN_IP}:${PORT}`);
console.log('Log in with the Amazon account that has your Alexa devices. When successful the script will save the cookie.');

const opts = {
  proxyOnly: true,
  proxyPort: Number(PORT),
  proxyOwnIp: OWN_IP,
  amazonPage: AMAZON_PAGE,
  // if you prefer automatic login (often fails with 2FA), add email/password here:
  // email: process.env.AMAZON_EMAIL, password: process.env.AMAZON_PASSWORD
};

AlexaCookie.generateAlexaCookie(opts, (err, result) => {
  if (err) {
    console.error('Failed to get cookie:', err);
    process.exit(1);
  }
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(`Saved cookie -> ${OUT}`);
  console.log('You can now run deviceControl.js to talk to Alexa.');
  process.exit(0);
});
