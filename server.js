// ============================================================
//  AI Tutor Chatbot - Backend Server
//  Uses Cerebras FREE API (OpenAI-compatible format)
// ============================================================

require("dotenv").config();

const express = require("express");
const axios = require("axios");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ── Health Check ──────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    apiKeySet: !!process.env.CEREBRAS_API_KEY,
    apiKeyPrefix: process.env.CEREBRAS_API_KEY
      ? process.env.CEREBRAS_API_KEY.substring(0, 8) + "..."
      : "NOT SET",
  });
});

// ── Diagnostic: list available models from Cerebras ──────────
// Visit http://localhost:3000/api/models to see current model IDs
app.get("/api/models", async (req, res) => {
  if (!process.env.CEREBRAS_API_KEY) {
    return res.status(500).json({ error: "CEREBRAS_API_KEY not set in .env" });
  }
  try {
    const response = await axios.get("https://api.cerebras.ai/v1/models", {
      headers: {
        Authorization: `Bearer ${process.env.CEREBRAS_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 10000,
    });
    const models = response.data.data.map((m) => m.id);
    res.json({ models });
  } catch (err) {
    res.status(500).json({
      error: err.message,
      details: err.response?.data,
    });
  }
});

// ── Chat Endpoint ─────────────────────────────────────────────
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    if (!process.env.CEREBRAS_API_KEY) {
      return res.status(500).json({
        error: "CEREBRAS_API_KEY is not set. Please check your .env file.",
      });
    }

    const systemPrompt = {
      role: "system",
      content: `You are an expert, patient, and encouraging AI tutor. Your mission is to help students truly UNDERSTAND, not just get answers.

TEACHING STYLE:
- Always break explanations into clear, numbered steps
- Use simple, everyday language — avoid jargon unless you explain it
- Give real-world examples and analogies to make concepts stick
- After explaining, ask a guiding question to check understanding
- When a student is stuck, guide them with hints — do not just give the answer
- Be warm, encouraging, and celebrate progress

FORMAT YOUR RESPONSES LIKE THIS:
1. Brief, friendly acknowledgment of the question
2. Step-by-step explanation (use numbered lists)
3. A concrete example
4. A follow-up question OR an invitation to ask more

Keep responses focused and digestible.`,
    };

    const fullMessages = [systemPrompt, ...messages];

    // Model name confirmed from Cerebras official docs (May 2026)
    // Visit /api/models to see all currently available model IDs
    const MODEL = "llama3.1-8b";

    console.log(`[Chat] model=${MODEL} messages=${fullMessages.length}`);

    const response = await axios.post(
      "https://api.cerebras.ai/v1/chat/completions",
      {
        model: MODEL,
        messages: fullMessages,
        max_tokens: 1024,
        temperature: 0.7,
        stream: false,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.CEREBRAS_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    const aiMessage = response.data.choices[0].message.content;
    res.json({ reply: aiMessage });

  } catch (error) {
    // ── Detailed error logging ─────────────────────────────────
    console.error("\n===== CEREBRAS API ERROR =====");
    console.error("Message :", error.message);
    if (error.response) {
      console.error("Status  :", error.response.status);
      console.error("Body    :", JSON.stringify(error.response.data, null, 2));
    }
    console.error("==============================\n");

    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      if (status === 401) {
        return res.status(401).json({
          error: "Invalid API key. Check your CEREBRAS_API_KEY in .env",
        });
      } else if (status === 404) {
        return res.status(404).json({
          error: `Model not found. Visit http://localhost:${PORT}/api/models to see valid IDs.`,
          details: data,
        });
      } else if (status === 429) {
        return res.status(429).json({
          error: "Rate limit reached. Please wait a moment and try again.",
        });
      } else {
        return res.status(status).json({
          error: `Cerebras API error (${status}): ${data?.error?.message || JSON.stringify(data)}`,
        });
      }
    } else if (error.code === "ECONNABORTED") {
      return res.status(504).json({ error: "Request timed out. Try again." });
    } else {
      return res.status(500).json({ error: `Server error: ${error.message}` });
    }
  }
});

// ── Start Server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log("╔════════════════════════════════════════════╗");
  console.log("║       🎓 AI Tutor Chatbot Server           ║");
  console.log("╠════════════════════════════════════════════╣");
  console.log(`║  App   → http://localhost:${PORT}             ║`);
  console.log(`║  Check → http://localhost:${PORT}/api/models  ║`);
  console.log("║  Ctrl+C to stop                            ║");
  console.log("╚════════════════════════════════════════════╝");

  if (!process.env.CEREBRAS_API_KEY) {
    console.warn("\n⚠️  WARNING: CEREBRAS_API_KEY not set in .env!\n");
  } else {
    console.log(`✅ API key loaded: ${process.env.CEREBRAS_API_KEY.substring(0, 8)}...`);
  }
});
