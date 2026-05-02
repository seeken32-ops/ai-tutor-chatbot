# 🎓 AI Tutor Chatbot

A fully working AI tutor chatbot powered by the **Cerebras FREE API** — no paid services, no credit card required. Built with Node.js + Express on the backend and plain HTML/CSS/JS on the frontend.

---

## ✨ Features

- 🤖 **AI Tutor behavior** — patient, step-by-step explanations
- 💬 **ChatGPT-style UI** — clean, dark-themed chat interface
- 🧠 **Conversation memory** — remembers last 10 messages for context
- 📚 **Suggested topics** — clickable quick-start topics
- 📱 **Mobile-responsive** — works on phones and tablets
- 🔒 **API key protected** — key stays on the server, never exposed to browser
- ⚡ **100% FREE** — uses Cerebras free tier forever

---

## 📁 Project Structure

```
ai-tutor-chatbot/
├── server.js          ← Backend (Node.js + Express)
├── package.json       ← Project config & dependencies
├── .env               ← Your secret API key (NOT on GitHub)
├── .env.example       ← Template for .env (safe to share)
├── .gitignore         ← Protects .env and node_modules
└── public/
    ├── index.html     ← Frontend HTML
    ├── style.css      ← Styling
    └── script.js      ← Frontend JavaScript
```

---

## 🚀 Setup Guide (VS Code)

### Step 1: Get your FREE Cerebras API Key

1. Go to **https://cloud.cerebras.ai**
2. Click **Sign Up** (no credit card needed!)
3. After logging in, go to **API Keys** in the sidebar
4. Click **Create API Key**
5. Copy the key — you'll need it in Step 4

### Step 2: Install Node.js (if you haven't)

Download from **https://nodejs.org** — install the **LTS version**

Verify it worked by opening a terminal and typing:
```bash
node --version    # Should show v18 or higher
npm --version     # Should show 8 or higher
```

### Step 3: Download / Clone this project

Option A — Clone with Git:
```bash
git clone https://github.com/YOUR_USERNAME/ai-tutor-chatbot.git
cd ai-tutor-chatbot
```

Option B — Download ZIP:
- Download and extract the ZIP
- Open the folder in VS Code (`File → Open Folder`)

### Step 4: Create your `.env` file

In the project root folder, create a file called exactly `.env` (note the dot at the start):

```
CEREBRAS_API_KEY=your_actual_api_key_here
```

Replace `your_actual_api_key_here` with the key you copied in Step 1.

> ⚠️ **IMPORTANT**: Never share this file or upload it to GitHub. The `.gitignore` already protects it.

### Step 5: Install dependencies

Open a terminal in VS Code (`Terminal → New Terminal`) and run:

```bash
npm install
```

This installs Express, Axios, and dotenv automatically.

### Step 6: Start the server

```bash
node server.js
```

You should see:
```
╔════════════════════════════════════════╗
║      🎓 AI Tutor Chatbot Server        ║
╠════════════════════════════════════════╣
║  Running at: http://localhost:3000      ║
║  Press Ctrl+C to stop                  ║
╚════════════════════════════════════════╝
```

### Step 7: Open in browser

Go to: **http://localhost:3000**

🎉 Your AI Tutor is ready to use!

---

## 🔄 Development Mode (auto-restart)

Instead of `node server.js`, use:
```bash
npm run dev
```

This uses `nodemon` to automatically restart the server when you save changes.

---

## 📤 Upload to GitHub

```bash
# Initialize git (if not already)
git init
git add .
git commit -m "Initial commit: AI Tutor Chatbot"

# Create a repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/ai-tutor-chatbot.git
git push -u origin main
```

> ✅ The `.gitignore` file already excludes `.env` and `node_modules` — your API key is safe!

---

## 🔧 Customization

### Change the AI model

In `server.js`, find this line:
```javascript
model: "llama-3.3-70b",
```

Available free Cerebras models:
- `llama-3.3-70b` (recommended — fast & smart)
- `llama3.1-8b` (faster, lighter)

### Change the system prompt (AI personality)

In `server.js`, edit the `systemPrompt.content` string to change how the AI behaves.

### Change the memory length

In `public/script.js`, edit:
```javascript
const MAX_HISTORY = 10; // Change this number
```

---

## ❓ Troubleshooting

| Problem | Solution |
|---------|----------|
| `CEREBRAS_API_KEY is not set` | Make sure you created `.env` with your key |
| `Invalid API key` | Double-check the key is correct in `.env` |
| `Cannot find module 'express'` | Run `npm install` first |
| `Port 3000 already in use` | Add `PORT=3001` to your `.env` file |
| Page not loading | Make sure server is running with `node server.js` |

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Backend | Node.js + Express | Server & API proxy |
| HTTP Client | Axios | Call Cerebras API |
| AI API | Cerebras (FREE) | Language model |
| Frontend | HTML + CSS + JS | Chat UI |
| Security | dotenv | Hide API key |

---

## 📄 License

MIT License — free to use, modify, and share.
