import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { seedDatabase } from "./seed";

const globalForDb = globalThis as unknown as {
  __petcareDb?: Database.Database;
  __petcareDbPath?: string;
};

export function initializeSchema(db: Database.Database): void {
  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");


  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      species TEXT NOT NULL CHECK (species IN ('dog', 'cat')),
      birth_date TEXT NOT NULL,
      breed TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS care_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN ('vaccine', 'deworming')),
      product_name TEXT NOT NULL,
      vet_name TEXT NOT NULL,
      administered_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1
    );
  `);
}

export function createDatabase(dbPath: string): Database.Database {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  initializeSchema(db);
  seedDatabase(db);
  return db;
}

export function getDb(): Database.Database {
  const dbPath =
    process.env.PETCARE_DB_PATH ||
    path.join(process.cwd(), "data", "petcare.db");

  if (!globalForDb.__petcareDb || globalForDb.__petcareDbPath !== dbPath) {
    if (globalForDb.__petcareDb) {
      globalForDb.__petcareDb.close();
    }
    globalForDb.__petcareDb = createDatabase(dbPath);
    globalForDb.__petcareDbPath = dbPath;
  }

  return globalForDb.__petcareDb;
}
