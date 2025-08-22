# MyPal AI (Prototype - Free Mode)

Welcome to **MyPal AI** – a futuristic browser-based personal AI assistant. This version is a fully offline, customizable, and safe AI experience.

---

## 🌐 Live Pages
- `index.html` – Homepage with intro and navigation
- `create.html` – Personality quiz to create your AI
- `results.html` – Interactive AI chat
- `settings.html` – Change name, voice, personality
- `about.html` – Learn more about the project

## 📁 File Structure
```
MyPal-AI/
│
├── index.html
├── create.html
├── results.html
├── settings.html
├── about.html
├── manifest.json
├── service-worker.js
│
├── assets/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── test.js
│   │   ├── results.js
│   │   ├── settings.js
│   │   ├── restrictions.js
│   │   ├── speech.js
│   │   └── memory.js
│   └── images/
│       ├── icon-192.png
│       └── icon-512.png
```

## 🛠 Features
- Customizable AI name, mood, personality
- Text-to-speech and voice input support
- Offline local memory via `localStorage`
- Content restriction filtering (18R+ and safety rules)
- PWA support for mobile installation (via manifest + service worker)

## 🚫 Safety & Restrictions
All AI responses are filtered client-side to block unsafe or unethical content. Keywords related to violence, hate speech, hacking, adult content, etc., are detected and blocked.

## 🚀 How to Use
1. Open `index.html` in your browser.
2. Click **Get Started** → fill the test in `create.html`
3. View your AI in `results.html` and interact!

## 📦 PWA Setup
- `manifest.json` defines the app's installable metadata.
- `service-worker.js` caches assets for offline use.

## 📜 License
This is a free educational prototype. No backend, tracking, or external APIs are used.

---
© 2025 MyPal AI
