import sqlite3 from 'sqlite3'
import { open, Database } from 'sqlite'

let db: Database<sqlite3.Database, sqlite3.Statement>

export async function initDb() {
  db = await open({
    filename: './database.db',
    driver: sqlite3.Database,
  })

  // Create tables
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      profile TEXT
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      recruiter_id TEXT NOT NULL,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT NOT NULL,
      type TEXT NOT NULL,
      salary TEXT NOT NULL,
      department TEXT NOT NULL,
      description TEXT NOT NULL,
      requirements TEXT NOT NULL,
      responsibilities TEXT NOT NULL,
      benefits TEXT NOT NULL,
      posted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      deadline DATETIME NOT NULL,
      status TEXT NOT NULL,
      FOREIGN KEY (recruiter_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL,
      applicant_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      cover_letter TEXT,
      resume TEXT,
      FOREIGN KEY (job_id) REFERENCES jobs(id),
      FOREIGN KEY (applicant_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      type TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `)

  return db
}

export async function query(text: string, params?: any[]) {
  if (!db) {
    await initDb()
  }
  return db.all(text, params)
}

export async function queryOne(text: string, params?: any[]) {
  if (!db) {
    await initDb()
  }
  return db.get(text, params)
}

export async function run(text: string, params?: any[]) {
  if (!db) {
    await initDb()
  }
  return db.run(text, params)
}

export const getDb = () => db
