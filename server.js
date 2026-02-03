import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDatabase, createEntryRepository } from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DB_PATH =
  process.env.DIARY_DB_PATH ||
  path.join(__dirname, "data", "diary.sqlite");

const db = createDatabase(DB_PATH);
const entries = createEntryRepository(db);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/entries", (req, res) => {
  res.json({ entries: entries.list() });
});

app.post("/api/entries", (req, res) => {
  const { date, content } = req.body ?? {};
  if (!date || !content) {
    res.status(400).json({
      error: "date と content は必須です。",
    });
    return;
  }

  const created = entries.create({ date, content });
  res.status(201).json({ entry: created });
});

app.listen(PORT, () => {
  console.log(`Diary app listening on http://localhost:${PORT}`);
});
