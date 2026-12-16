import assert from "node:assert/strict";
import test from "node:test";
import { createEntry, parseDate, upsertEntry, updateEntry } from "./registry.mjs";

test("creates a registry entry and counts distinct game names", () => {
  const entry = createEntry(
    {
      id: "list-id",
      name: "Example list",
      note: "A description",
      timestamp: 1234567890000,
      tags: ["Tag"],
      games: [{ title: "Game A" }, { title: "Game A" }, { title: "Game B" }],
    },
    "https://example.com/list.json",
    "Author",
    parseDate("16122026"),
  );

  assert.deepEqual(entry, {
    id: "list-id",
    name: "Example list",
    description: "A description",
    url: "https://example.com/list.json",
    author: "Author",
    created_at: 1234567890000,
    updated_at: Date.UTC(2026, 11, 16),
    tags: ["Tag"],
    games: { total: 3, unique: 2 },
  });
});

test("parses strict ddmmyyyy dates as UTC timestamps", () => {
  assert.equal(parseDate("29022024"), Date.UTC(2024, 1, 29));
  assert.throws(() => parseDate("29022023"), /valid calendar date/);
  assert.throws(() => parseDate("2024-02-29"), /ddmmyyyy format/);
});

test("updates registry data while preserving author and creation date", () => {
  const existing = {
    ...createEntry(
      {
        id: "list-id",
        name: "Old name",
        note: "Old description",
        timestamp: 1000,
        tags: [],
        games: [],
      },
      "https://example.com/old.json",
      "Original author",
      2000,
    ),
    custom: "preserved",
  };
  const incoming = createEntry(
    {
      id: "list-id",
      name: "New name",
      note: "New description",
      timestamp: 3000,
      tags: ["New tag"],
      games: [{ title: "Game" }],
    },
    "https://example.com/new.json",
    "",
    4000,
  );

  assert.deepEqual(updateEntry(existing, incoming), {
    ...incoming,
    author: "Original author",
    created_at: 1000,
    custom: "preserved",
  });
});

test("upserts by id, adding missing entries and updating matching entries", () => {
  const lists = [];
  const entry = {
    id: "list-id",
    name: "Example list",
    author: "",
    created_at: 1000,
    updated_at: 2000,
  };
  assert.equal(upsertEntry(lists, entry), "Added");
  assert.equal(lists.length, 1);

  assert.equal(upsertEntry(lists, { ...entry, name: "Updated list" }), "Updated");
  assert.equal(lists.length, 1);
  assert.equal(lists[0].name, "Updated list");
  assert.equal(lists[0].created_at, 1000);
});
