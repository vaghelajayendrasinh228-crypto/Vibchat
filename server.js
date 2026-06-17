const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
const ai = new GoogleGenAI({
apiKey: process.env.GEMINI_API_KEY,
});

// MongoDB
mongoose.connect(process.env.MONGODB_URI)
.then(() => console.log("✅ MongoDB Connected"))
.catch(err => console.log("❌ MongoDB Error:", err));

// Chat Model
const Chat = mongoose.model("Chat", {
userId: String,
message: String,
reply: String,
createdAt: {
type: Date,
default: Date.now
}
});

// DB Test
app.get("/db-test", (req, res) => {
res.json({
status:
mongoose.connection.readyState === 1
? "MongoDB Connected"
: "MongoDB Not Connected"
});
});
app.get("/api/chat", (req, res) => {
  res.json({
    success: true,
    message: "API is working"
  });
});

// Chat API
app.post("/api/chat", async (req, res) => {
try {
const { message } = req.body;

if (!message) {
  return res.status(400).json({
    error: "Message required"
  });
}

const response = await ai.models.generateContent({
  model: "gemini-2.5-flash",
  contents: message,
});

const aiReply = response.text;

await Chat.create({
  userId: "guest",
  message,
  reply: aiReply
});

res.json({
  success: true,
  reply: aiReply
});

} catch (err) {
res.status(500).json({
success: false,
error: err.message
});
}
});

// Chat History
app.get("/api/chats", async (req, res) => {
try {
const chats = await Chat.find()
.sort({ createdAt: -1 })
.limit(50);

res.json(chats);

} catch (err) {
res.status(500).json({
error: err.message
});
}
});

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
