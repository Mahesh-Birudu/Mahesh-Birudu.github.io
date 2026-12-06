const assert = require("node:assert/strict");
const test = require("node:test");
const { getVideoId } = require("../out/tests/youtubeUrl.js");

const videoId = "dQw4w9WgXcQ";

test("extracts IDs from standard, shortened, embed, and shorts URLs", () => {
  assert.equal(getVideoId(`https://www.youtube.com/watch?v=${videoId}&feature=share`), videoId);
  assert.equal(getVideoId(`https://youtu.be/${videoId}?t=30`), videoId);
  assert.equal(getVideoId(`https://www.youtube.com/embed/${videoId}`), videoId);
  assert.equal(getVideoId(`https://youtube.com/shorts/${videoId}`), videoId);
});

test("rejects malformed and non-YouTube URLs", () => {
  assert.equal(getVideoId("not a URL"), null);
  assert.equal(getVideoId(`https://youtube.com.example.org/watch?v=${videoId}`), null);
  assert.equal(getVideoId("https://www.youtube.com/watch?v=short"), null);
});
