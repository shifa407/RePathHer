import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const db = new Database("repath_her.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users_auth (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    auth_id INTEGER,
    name TEXT,
    age INTEGER,
    education TEXT,
    year_gap INTEGER,
    interests TEXT,
    skills TEXT,
    points INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(auth_id) REFERENCES users_auth(id)
  );
`);

// Migration: Add auth_id column if it doesn't exist
try {
  db.exec("ALTER TABLE users ADD COLUMN auth_id INTEGER");
} catch (e) {}

// Migration: Add points column if it doesn't exist
try {
  db.exec("ALTER TABLE users ADD COLUMN points INTEGER DEFAULT 0");
} catch (e) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS community_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT,
    message TEXT,
    type TEXT, -- 'user' or 'mentor'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Auth Routes
  app.post("/api/signup", (req, res) => {
    const { username, password } = req.body;
    try {
      const stmt = db.prepare("INSERT INTO users_auth (username, password) VALUES (?, ?)");
      const info = stmt.run(username, password);
      res.json({ success: true, userId: info.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ success: false, error: "Username already exists" });
    }
  });

  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users_auth WHERE username = ? AND password = ?").get(username, password);
    if (user) {
      const profile = db.prepare("SELECT * FROM users WHERE auth_id = ?").get(user.id);
      res.json({ success: true, user: { id: user.id, username: user.username }, profile });
    } else {
      res.status(401).json({ success: false, error: "Invalid credentials" });
    }
  });

  // API Routes
  app.post("/api/user", (req, res) => {
    const { auth_id, name, age, education, year_gap, interests, skills } = req.body;
    const stmt = db.prepare("INSERT INTO users (auth_id, name, age, education, year_gap, interests, skills) VALUES (?, ?, ?, ?, ?, ?, ?)");
    const info = stmt.run(auth_id, name, age, education, year_gap, interests, skills);
    res.json({ id: info.lastInsertRowid });
  });

  app.post("/api/user/points", (req, res) => {
    const { userId, points } = req.body;
    const stmt = db.prepare("UPDATE users SET points = points + ? WHERE id = ?");
    stmt.run(points, userId);
    const user = db.prepare("SELECT points FROM users WHERE id = ?").get(userId);
    res.json({ success: true, points: user.points });
  });

  app.get("/api/user/:id", (req, res) => {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    res.json(user);
  });

  app.get("/api/messages", (req, res) => {
    const messages = db.prepare("SELECT * FROM community_messages ORDER BY created_at DESC LIMIT 50").all();
    res.json(messages);
  });

  app.post("/api/messages", (req, res) => {
    const { user_name, message, type } = req.body;
    const stmt = db.prepare("INSERT INTO community_messages (user_name, message, type) VALUES (?, ?, ?)");
    stmt.run(user_name, message, type || 'user');
    res.json({ success: true });
  });

  // News Mock API (In a real app, this would fetch from a news API)
  app.get("/api/news", (req, res) => {
    res.json([
      { id: 1, title: "New Government Scheme for Women Entrepreneurs launched in Tamil Nadu." },
      { id: 2, title: "Tech giants announce returnship programs for women with career gaps." },
      { id: 3, title: "Skill development workshops for rural women to start next month." },
      { id: 4, title: "Legal reforms: Equal pay for equal work act strengthened." }
    ]);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
