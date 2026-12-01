import "server-only";

import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// The public source pages read the same SQLite files the Tafsir and Hadith MCP
// servers use, directly and read-only, so a page needs no MCP round trip.
const databases = new Map<string, DatabaseSync>();

function openReadOnly(filePath: string) {
  let database = databases.get(filePath);

  if (!database) {
    database = new DatabaseSync(filePath, { readOnly: true });
    databases.set(filePath, database);
  }

  return database;
}

export function quranDatabase() {
  const configured = process.env.TAFSIR_DB_PATH?.trim();

  // tafsir-mcp keeps its database here when TAFSIR_DB_PATH is unset (local development).
  return openReadOnly(configured || path.join(os.homedir(), ".cache", "tafsir-mcp", "quran.db"));
}

export function hadithDatabase() {
  const configured = process.env.HADITH_MCP_DB_PATH?.trim();

  if (!configured) {
    throw new Error("HADITH_MCP_DB_PATH is not set.");
  }

  return openReadOnly(configured);
}
