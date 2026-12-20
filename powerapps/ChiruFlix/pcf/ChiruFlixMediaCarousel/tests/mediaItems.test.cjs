const assert = require("node:assert/strict");
const test = require("node:test");
const { parseMediaItems } = require("../out/tests/mediaItems.js");

test("parses SharePoint field names and preserves available metadata", () => {
  const result = parseMediaItems(
    JSON.stringify([
      {
        ID: 18,
        Title: "Featured title",
        Movie: "Feature",
        Category: "Movies",
        Channel: "ChiruFlix",
        Genre: "Action",
        ThumbnailURL: "https://example.test/thumbnail.jpg",
        YouTubeURL: "https://www.youtube.com/watch?v=abcdefghijk"
      }
    ])
  );

  assert.equal(result.error, "");
  assert.deepEqual(result.items[0], {
    id: "18",
    title: "Featured title",
    thumbnailUrl: "https://example.test/thumbnail.jpg",
    videoUrl: "https://www.youtube.com/watch?v=abcdefghijk",
    movie: "Feature",
    category: "Movies",
    channel: "ChiruFlix",
    genre: "Action"
  });
});

test("uses distinct fallback ids when rows have no SharePoint id", () => {
  const result = parseMediaItems(JSON.stringify([{ Title: "Same" }, { Title: "Same" }]));

  assert.deepEqual(result.items.map((item) => item.id), ["Same:0", "Same:1"]);
});

test("reports invalid JSON shapes and missing titles", () => {
  assert.match(parseMediaItems("{").error, /valid JSON/);
  assert.match(parseMediaItems('{"Title":"not an array"}').error, /array/);
  assert.match(parseMediaItems("[{}]").error, /missing a title/);
});

test("returns an empty result for a blank input", () => {
  assert.deepEqual(parseMediaItems("  "), { items: [], error: "" });
});
