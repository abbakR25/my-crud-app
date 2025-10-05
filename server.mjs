// server.js
import express from "express";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(cors());
app.use(express.json());

// ------- SQLite setup -------
const db = await open({
    filename: "./crud.db",
    driver: sqlite3.Database
});

await db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    notes TEXT,
    created INTEGER,
    updated INTEGER
  )
`);

// ------- API routes -------
app.get("/items", async (req, res) => {
    const rows = await db.all("SELECT * FROM items ORDER BY id DESC");
    res.json(rows);
});

app.post("/items", async (req, res) => {
    const { title, notes } = req.body;
    if (!title) return res.status(400).json({ error: "Title required" });
    const now = Date.now();
    const result = await db.run(
        "INSERT INTO items (title, notes, created, updated) VALUES (?, ?, ?, ?)",
        [title, notes, now, now]
    );
    const newItem = await db.get("SELECT * FROM items WHERE id = ?", result.lastID);
    res.json(newItem);
});

app.put("/items/:id", async (req, res) => {
    const { id } = req.params;
    const { title, notes } = req.body;
    const now = Date.now();
    await db.run(
        "UPDATE items SET title=?, notes=?, updated=? WHERE id=?",
        [title, notes, now, id]
    );
    const updated = await db.get("SELECT * FROM items WHERE id = ?", id);
    res.json(updated);
});

app.delete("/items/:id", async (req, res) => {
    const { id } = req.params;
    await db.run("DELETE FROM items WHERE id = ?", id);
    res.json({ success: true });
});

// ------- Serve frontend files -------
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(__dirname));  // serve index.html, index.js, etc. from project folder

app.listen(3000, () => console.log("✅ Server running at http://localhost:3000"));
