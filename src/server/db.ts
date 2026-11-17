// The database: one SQLite file at data/app.db.
//
// Why SQLite and not Postgres? Everything (website + scanner) runs on ONE
// server, so we don't need a database server that several machines talk to
// over the network. SQLite is a library that stores the whole database in a
// single file: nothing to install, nothing to run, no password, and it's
// built into Node.js (node:sqlite). It is fast and safe for this size:
// it handles many readers and one writer at a time, and we write rarely
// (a few updates per scan).
//
// If we ever need several scanner machines, the same tables move to Postgres
// almost unchanged. That's the "how would you scale it" interview answer.

import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

const FILE = process.env.DB_PATH ?? path.join(process.cwd(), "data", "app.db");

function open(): DatabaseSync {
  if (FILE !== ":memory:") mkdirSync(path.dirname(FILE), { recursive: true });
  const db = new DatabaseSync(FILE);
  db.exec(`
    -- If the file is briefly locked by another process, wait up to 5 s
    -- instead of failing. Must come first: the next line needs a lock.
    PRAGMA busy_timeout = 5000;
    -- WAL ("write-ahead log") lets the website read while a scan writes.
    PRAGMA journal_mode = WAL;

    -- One row per scan. This is the job queue AND the history.
    CREATE TABLE IF NOT EXISTS scans (
      id          TEXT PRIMARY KEY,           -- random UUID, also the URL of the results page
      url         TEXT NOT NULL,
      options     TEXT NOT NULL,              -- JSON: { version, level, bestPractice }
      status      TEXT NOT NULL CHECK (status IN ('queued','running','done','error')),
      progress    TEXT NOT NULL,              -- e.g. "Loading the page", shown to the visitor
      error       TEXT,                       -- message for the visitor if it failed
      attempts    INTEGER NOT NULL DEFAULT 0, -- how many times a scanner has started it
      created_at  INTEGER NOT NULL,           -- milliseconds since 1970
      started_at  INTEGER,
      finished_at INTEGER
    );
    -- The queue query asks "oldest queued scan?"; this index answers it instantly.
    CREATE INDEX IF NOT EXISTS scans_queue ON scans (status, created_at);

    -- One row per scan request, for the rate limit. We store a hash of the
    -- IP address, not the address itself (less personal data kept).
    CREATE TABLE IF NOT EXISTS rate_hits (
      ip_hash TEXT NOT NULL,
      at      INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS rate_hits_ip ON rate_hits (ip_hash, at);
    CREATE INDEX IF NOT EXISTS rate_hits_at ON rate_hits (at);

    -- One row per page load requested against a target site (all visitors
    -- together), so the scanner can't be pointed at one site over and over.
    -- Only the site's host name is stored, nothing about the visitor.
    CREATE TABLE IF NOT EXISTS target_hits (
      host TEXT NOT NULL,
      at   INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS target_hits_host ON target_hits (host, at);
    CREATE INDEX IF NOT EXISTS target_hits_at ON target_hits (at);

    -- Sites whose owners asked not to be scanned (or that were abused).
    -- Matches the host and every subdomain of it.
    CREATE TABLE IF NOT EXISTS blocked_hosts (
      host     TEXT PRIMARY KEY,
      added_at INTEGER NOT NULL,
      note     TEXT
    );

    -- Step 7a: one row per SITE scan. Its pages are ordinary rows in "scans"
    -- that point back here through scans.site_id, so they share the queue,
    -- the crash recovery and the clean-up with single-page scans.
    CREATE TABLE IF NOT EXISTS sites (
      id          TEXT PRIMARY KEY,
      url         TEXT NOT NULL,              -- the start page
      options     TEXT NOT NULL,              -- JSON, same as scans.options
      page_limit  INTEGER NOT NULL,
      status      TEXT NOT NULL CHECK (status IN ('running','done','error')),
      error       TEXT,
      discovery   TEXT,                       -- JSON: robots.txt rules + sitemap URLs, once fetched
      expanded    INTEGER NOT NULL DEFAULT 0, -- 1 once the other pages have been queued
      created_at  INTEGER NOT NULL,
      finished_at INTEGER
    );

    -- Step 7b: accounts. Sign-in is by emailed link; there are no passwords.
    CREATE TABLE IF NOT EXISTS users (
      id         TEXT PRIMARY KEY,
      email      TEXT NOT NULL UNIQUE,        -- lower-cased
      created_at INTEGER NOT NULL
    );
    -- One row per emailed sign-in link. We store a HASH of the token, never
    -- the token itself: someone who copies the database can't sign in with it.
    CREATE TABLE IF NOT EXISTS login_tokens (
      token_hash TEXT PRIMARY KEY,
      email      TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      used_at    INTEGER                      -- each link works once
    );
    CREATE INDEX IF NOT EXISTS login_tokens_email ON login_tokens (email, created_at);
    -- One row per signed-in browser. Again only the hash of the cookie value.
    CREATE TABLE IF NOT EXISTS sessions (
      id_hash    TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    -- "Continue with Google / GitHub": which outside account belongs to which
    -- user. Matched by the provider's permanent id ("subject"), because
    -- people can change the email address on their Google or GitHub account.
    CREATE TABLE IF NOT EXISTS identities (
      provider   TEXT NOT NULL,               -- 'google' | 'github'
      subject    TEXT NOT NULL,               -- the provider's id for this person
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (provider, subject)
    );
    -- Step 8's checklist answers, saved to the account instead of the browser.
    CREATE TABLE IF NOT EXISTS checklist_answers (
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scan_id    TEXT NOT NULL,
      answers    TEXT NOT NULL,               -- JSON, cleaned by cleanAnswers()
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, scan_id)
    );
  `);
  db.exec(`PRAGMA foreign_keys = ON`);
  // Upgrading an existing database: add columns that aren't there yet.
  // (SQLite has no "ADD COLUMN IF NOT EXISTS".)
  const addColumn = (table: string, col: string, type: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`);
  };
  addColumn("scans", "site_id", "TEXT");
  addColumn("scans", "user_id", "TEXT"); // who started it, if signed in
  addColumn("sites", "user_id", "TEXT");
  db.exec(`CREATE INDEX IF NOT EXISTS scans_site ON scans (site_id, created_at)`);
  db.exec(`CREATE INDEX IF NOT EXISTS scans_user ON scans (user_id, created_at)`);
  db.exec(`CREATE INDEX IF NOT EXISTS sites_user ON sites (user_id, created_at)`);
  return db;
}

// One connection for the whole process, opened LAZILY on first use.
// Opening it as soon as the file is imported broke "next build": the build
// imports every route in 7 parallel processes, which all tried to create the
// tables at once and locked each other out. Builds never need the database.
// (Kept on globalThis so hot reloading in development doesn't reopen it.)
const g = globalThis as unknown as { __db?: DatabaseSync };
export const db = (): DatabaseSync => (g.__db ??= open());

/** Prepare SQL statements once, on first use (same reason as above). */
export function statements<T>(make: (d: DatabaseSync) => T): () => T {
  let cached: T | undefined;
  return () => (cached ??= make(db()));
}
