import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registryPath = path.join(root, "data", "registry.json");

export function parseDate(date) {
  const match = /^(\d{2})(\d{2})(\d{4})$/.exec(date);
  if (!match) {
    throw new TypeError("Date must use the ddmmyyyy format.");
  }

  const [, day, month, year] = match.map(Number);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsedDate = new Date(timestamp);
  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    throw new TypeError("Date must be a valid calendar date.");
  }
  return timestamp;
}

export function createEntry(source, url, author, updatedAt = Date.now()) {
  if (
    !source ||
    typeof source.id !== "string" ||
    typeof source.name !== "string" ||
    typeof source.note !== "string" ||
    typeof source.timestamp !== "number" ||
    !Array.isArray(source.tags) ||
    !Array.isArray(source.games)
  ) {
    throw new TypeError("Source JSON must contain id, name, note, timestamp, tags, and games.");
  }

  const gameTitles = source.games.map((game) => game.title);
  if (gameTitles.some((title) => typeof title !== "string")) {
    throw new TypeError("Every game must contain a title.");
  }

  return {
    id: source.id,
    name: source.name,
    description: source.note,
    url,
    author,
    created_at: source.timestamp,
    updated_at: updatedAt,
    tags: source.tags,
    games: {
      total: source.games.length,
      unique: new Set(gameTitles).size,
    },
  };
}

export function updateEntry(existing, incoming) {
  return {
    ...existing,
    ...incoming,
    author: incoming.author || existing.author,
    created_at: existing.created_at,
  };
}

export function upsertEntry(lists, incoming) {
  const index = lists.findIndex((entry) => entry.id === incoming.id);
  if (index === -1) {
    lists.push(incoming);
    return "Added";
  }
  lists[index] = updateEntry(lists[index], incoming);
  return "Updated";
}

async function main() {
  const [, , url, date, author = ""] = process.argv;
  if (!url || process.argv.length > 5) {
    throw new Error("Usage: node scripts/registry.mjs <url> [ddmmyyyy] [author]");
  }
  if (!["http:", "https:"].includes(new URL(url).protocol)) {
    throw new Error("URL must use http or https.");
  }

  const updatedAt = date ? parseDate(date) : Date.now();
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download source JSON: ${response.status} ${response.statusText}`);
  }
  const source = await response.json();
  const entry = createEntry(source, url, author ?? "", updatedAt);
  const registry = JSON.parse(await fs.readFile(registryPath, "utf8"));
  if (!Array.isArray(registry.lists)) {
    throw new TypeError("Registry JSON must contain a lists array.");
  }

  const action = upsertEntry(registry.lists, entry);

  const temporaryPath = `${registryPath}.${process.pid}.tmp`;
  try {
    await fs.writeFile(temporaryPath, `${JSON.stringify(registry, null, 4)}\n`);
    await fs.rename(temporaryPath, registryPath);
  } finally {
    await fs.rm(temporaryPath, { force: true });
  }
  console.log(`${action} "${entry.name}" in data/registry.json.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
