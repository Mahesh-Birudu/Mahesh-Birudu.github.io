const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  "youtu.be",
  "www.youtube.com",
  "youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com"
]);

export function getVideoId(value: string): string | null {
  const trimmedValue = value.trim();
  if (VIDEO_ID_PATTERN.test(trimmedValue)) {
    return trimmedValue;
  }

  let url: URL;
  try {
    url = new URL(trimmedValue);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  let candidate: string | null = null;

  if (host === "youtu.be") {
    candidate = segments[0] ?? null;
  } else if (url.pathname === "/watch") {
    candidate = url.searchParams.get("v");
  } else if (["embed", "shorts", "live", "v"].includes(segments[0] ?? "")) {
    candidate = segments[1] ?? null;
  }

  return candidate && VIDEO_ID_PATTERN.test(candidate) ? candidate : null;
}
