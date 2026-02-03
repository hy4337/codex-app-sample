import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export function createDatabase(dbFilePath) {
  const dir = path.dirname(dbFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbFilePath);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  return db;
}

export function createEntryRepository(db) {
  const insertStmt = db.prepare(
    "INSERT INTO entries (date, content, created_at) VALUES (?, ?, ?)"
  );
  const listStmt = db.prepare(
    "SELECT id, date, content, created_at AS createdAt FROM entries ORDER BY date DESC, id DESC"
  );

  return {
    create({ date, content }) {
      const createdAt = new Date().toISOString();
      const result = insertStmt.run(date, content, createdAt);
      return {
        id: result.lastInsertRowid,
        date,
        content,
        createdAt,
      };
    },
    list() {
      return listStmt.all();
    },
  };
}
