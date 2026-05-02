// ============================================================
//  AI Tutor Chatbot — Frontend Script
//  Handles: UI interactions, message history, API calls
// ============================================================

// ── Constants ────────────────────────────────────────────────
const MAX_HISTORY = 10; // Keep last 10 messages in memory (to stay within token limits)

// ── State ─────────────────────────────────────────────────────
// conversationHistory stores the messages array we send to the API
// It keeps context so the AI remembers what was said earlier
let conversationHistory = [];
let isWaiting = false; // Prevent sending multiple messages at once

// ── DOM References ────────────────────────────────────────────
const messagesArea   = document.getElementById("messagesArea");
const welcomeScreen  = document.getElementById("welcomeScreen");
const userInput      = document.getElementById("userInput");
const sendBtn        = document.getElementById("sendBtn");
const statusDot      = document.getElementById("statusDot");
const statusLabel    = document.getElementById("statusLabel");
const msgCount       = document.getElementById("msgCount");
const newChatBtn     = document.getElementById("newChatBtn");
const mobileMenuBtn  = document.getElementById("mobileMenuBtn");
const sidebar        = document.querySelector(".sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");

// ── Initialization ────────────────────────────────────────────
userInput.focus();
updateMemoryCount();

// ── Auto-resize Textarea ──────────────────────────────────────
// Makes the input box grow as the user types more lines
userInput.addEventListener("input", () => {
  userInput.style.height = "auto"; // Reset first
  userInput.style.height = Math.min(userInput.scrollHeight, 160) + "px";
});

// ── Send on Enter (Shift+Enter = new line) ────────────────────
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault(); // Stop the default newline
    sendMessage();
  }
});

sendBtn.addEventListener("click", sendMessage);

// ── Topic Chips (Suggested Questions) ────────────────────────
document.querySelectorAll(".topic-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const topic = chip.dataset.topic;
    userInput.value = topic;
    userInput.dispatchEvent(new Event("input")); // Trigger resize
    sendMessage();
    closeSidebar(); // Close sidebar on mobile after selecting a topic
  });
});

// ── New Chat Button ───────────────────────────────────────────
newChatBtn.addEventListener("click", () => {
  clearChat();
  closeSidebar();
});

// ── Mobile Sidebar Toggle ─────────────────────────────────────
mobileMenuBtn.addEventListener("click", () => {
  sidebar.classList.add("open");
  sidebarOverlay.classList.add("open");
});

sidebarOverlay.addEventListener("click", closeSidebar);

function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("open");
}

// ── Main: Send Message ────────────────────────────────────────
async function sendMessage() {
  const text = userInput.value.trim();

  // Don't send empty messages or while waiting for a reply
  if (!text || isWaiting) return;

  // Hide the welcome screen once the user starts chatting
  hideWelcome();

  // Add user message to the UI
  appendMessage("user", text);

  // Add to conversation history (this is sent to the API)
  conversationHistory.push({ role: "user", content: text });

  // Trim history to avoid exceeding token limits
  // Keep only the last MAX_HISTORY messages
  if (conversationHistory.length > MAX_HISTORY) {
    conversationHistory = conversationHistory.slice(-MAX_HISTORY);
  }

  // Clear and reset the input
  userInput.value = "";
  userInput.style.height = "auto";

  // Show "Thinking..." state
  setWaiting(true);

  // Show the animated typing indicator
  const typingEl = showTypingIndicator();

  try {
    // ── API Call ──────────────────────────────────────────────
    // We call OUR backend (/api/chat), NOT Cerebras directly
    // This keeps the API key safe on the server!
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: conversationHistory, // Send full conversation history
      }),
    });

    // Remove typing indicator
    typingEl.remove();

    // Handle HTTP errors
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `Server error (${response.status})`);
    }

    // Parse the response
    const data = await response.json();
    const aiReply = data.reply;

    // Add AI reply to conversation history
    conversationHistory.push({ role: "assistant", content: aiReply });

    // Show the AI reply in the UI
    appendMessage("ai", aiReply);

    // Update the memory counter in the sidebar
    updateMemoryCount();

  } catch (error) {
    // Remove typing indicator on error
    typingEl.remove();

    // Show a friendly error message
    appendError(error.message);

    // Remove the failed user message from history
    conversationHistory.pop();

    console.error("Chat error:", error);
  } finally {
    // Always re-enable input when done
    setWaiting(false);
    userInput.focus();
  }
}

// ── Append a Message to the Chat ─────────────────────────────
// role = "user" or "ai"
// text = message content (supports basic markdown-like formatting)
function appendMessage(role, text) {
  const msgEl = document.createElement("div");
  msgEl.className = `message ${role}`;

  const avatarText = role === "user" ? "You" : "✦";

  msgEl.innerHTML = `
    <div class="message-avatar">${avatarText}</div>
    <div class="message-body">
      <div class="message-role">${role === "user" ? "You" : "AI Tutor"}</div>
      <div class="message-bubble">${formatMessage(text)}</div>
    </div>
  `;

  messagesArea.appendChild(msgEl);
  scrollToBottom();
  return msgEl;
}

// ── Format Message Text ───────────────────────────────────────
// Converts basic markdown-like syntax to HTML for readability
// This is a lightweight formatter — not a full markdown parser
function formatMessage(text) {
  // Escape HTML to prevent XSS attacks
  let html = escapeHtml(text);

  // Code blocks (``` ... ```)
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (match, lang, code) => {
    return `<pre><code>${code.trim()}</code></pre>`;
  });

  // Inline code (`code`)
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Bold (**text**)
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  // Italic (*text*)
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");

  // Numbered lists (1. item)
  html = html.replace(/^(\d+)\.\s+(.+)$/gm, "<li>$2</li>");
  html = html.replace(/(<li>.*<\/li>)/s, (match) => {
    // Wrap consecutive <li> in <ol>
    return `<ol>${match}</ol>`;
  });

  // Bullet lists (- item or • item)
  html = html.replace(/^[-•]\s+(.+)$/gm, "<li>$1</li>");

  // Headings (### Heading)
  html = html.replace(/^###\s+(.+)$/gm, "<h3>$1</h3>");
  html = html.replace(/^##\s+(.+)$/gm, "<h2>$1</h2>");
  html = html.replace(/^#\s+(.+)$/gm, "<h1>$1</h1>");

  // Convert newlines to <br> (but not inside code blocks)
  // Split around pre blocks, only add <br> to non-pre sections
  const parts = html.split(/(<pre>[\s\S]*?<\/pre>)/);
  html = parts
    .map((part, i) =>
      i % 2 === 0
        ? part.replace(/\n/g, "<br>")
        : part
    )
    .join("");

  // Wrap bare <li> items not inside lists
  html = html.replace(/(<li>(?:(?!<\/[ou]l>).)*<\/li>)/gs, (match) => {
    if (!match.includes("<ol>") && !match.includes("<ul>")) {
      return `<ul>${match}</ul>`;
    }
    return match;
  });

  return html;
}

// Prevent XSS: escape HTML special characters
function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

// ── Show Typing Indicator ─────────────────────────────────────
function showTypingIndicator() {
  const el = document.createElement("div");
  el.className = "message ai typing-indicator";
  el.innerHTML = `
    <div class="message-avatar">✦</div>
    <div class="message-body">
      <div class="message-role">AI Tutor</div>
      <div class="message-bubble">
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
        <span class="typing-dot"></span>
      </div>
    </div>
  `;
  messagesArea.appendChild(el);
  scrollToBottom();
  return el;
}

// ── Show Error Message ────────────────────────────────────────
function appendError(message) {
  const el = document.createElement("div");
  el.className = "message ai";
  el.innerHTML = `
    <div class="message-avatar">✦</div>
    <div class="message-body">
      <div class="message-role">AI Tutor</div>
      <div class="error-message">
        ⚠️ ${escapeHtml(message)}
      </div>
    </div>
  `;
  messagesArea.appendChild(el);
  scrollToBottom();
}

// ── Set Waiting State ─────────────────────────────────────────
function setWaiting(waiting) {
  isWaiting = waiting;
  sendBtn.disabled = waiting;
  userInput.disabled = waiting;

  if (waiting) {
    statusDot.classList.add("thinking");
    statusLabel.textContent = "Thinking…";
  } else {
    statusDot.classList.remove("thinking");
    statusLabel.textContent = "Ready";
  }
}

// ── Hide Welcome Screen ───────────────────────────────────────
function hideWelcome() {
  if (welcomeScreen) {
    welcomeScreen.style.opacity = "0";
    welcomeScreen.style.transform = "translateY(-10px)";
    welcomeScreen.style.transition = "opacity 0.3s, transform 0.3s";
    setTimeout(() => welcomeScreen.remove(), 300);
  }
}

// ── Clear Chat ────────────────────────────────────────────────
function clearChat() {
  conversationHistory = [];
  updateMemoryCount();

  // Remove all messages
  const messages = messagesArea.querySelectorAll(".message");
  messages.forEach((m) => m.remove());

  // Re-add welcome screen
  if (!document.getElementById("welcomeScreen")) {
    const welcome = document.createElement("div");
    welcome.id = "welcomeScreen";
    welcome.className = "welcome-screen";
    welcome.innerHTML = `
      <div class="welcome-icon">✦</div>
      <h1 class="welcome-title">What would you<br/>like to learn today?</h1>
      <p class="welcome-subtitle">
        I'm your personal AI tutor. I'll explain anything step-by-step,
        use examples, and make sure you truly understand — not just get an answer.
      </p>
      <div class="welcome-features">
        <div class="feature-card"><span class="feature-icon">📋</span><span>Step-by-step<br/>explanations</span></div>
        <div class="feature-card"><span class="feature-icon">💡</span><span>Real examples<br/>& analogies</span></div>
        <div class="feature-card"><span class="feature-icon">🧠</span><span>Guiding<br/>questions</span></div>
        <div class="feature-card"><span class="feature-icon">♾️</span><span>Any subject,<br/>any level</span></div>
      </div>
    `;
    messagesArea.prepend(welcome);
  }
}

// ── Update Memory Counter ─────────────────────────────────────
function updateMemoryCount() {
  msgCount.textContent = conversationHistory.length;
}

// ── Scroll Chat to Bottom ─────────────────────────────────────
function scrollToBottom() {
  messagesArea.scrollTop = messagesArea.scrollHeight;
}
