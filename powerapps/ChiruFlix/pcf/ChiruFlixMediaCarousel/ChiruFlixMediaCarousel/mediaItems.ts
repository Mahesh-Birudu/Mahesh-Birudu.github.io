export interface MediaItem {
  id: string;
  title: string;
  thumbnailUrl: string;
  videoUrl: string;
  movie: string;
  category: string;
  channel: string;
  genre: string;
}

export interface MediaItemsResult {
  items: MediaItem[];
  error: string;
}

type JsonRecord = Record<string, unknown>;

function readText(record: JsonRecord, ...keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }

  return "";
}

function readIdentifier(record: JsonRecord, index: number, title: string): string {
  const value = record.ID ?? record.Id ?? record.id;
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return `${title}:${index}`;
}

export function parseMediaItems(raw: string): MediaItemsResult {
  if (!raw.trim()) {
    return { items: [], error: "" };
  }

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { items: [], error: "ItemsJson must contain valid JSON." };
  }

  if (!Array.isArray(value)) {
    return { items: [], error: "ItemsJson must contain a JSON array." };
  }

  const items: MediaItem[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const row: unknown = value[index];
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      return { items: [], error: `Item ${index + 1} must be an object.` };
    }

    const record = row as JsonRecord;
    const title = readText(record, "Title", "title");
    if (!title) {
      return { items: [], error: `Item ${index + 1} is missing a title.` };
    }

    items.push({
      id: readIdentifier(record, index, title),
      title,
      thumbnailUrl: readText(record, "ThumbnailURL", "ThumbnailUrl", "thumbnailUrl"),
      videoUrl: readText(record, "YouTubeURL", "VideoUrl", "videoUrl"),
      movie: readText(record, "Movie", "movie"),
      category: readText(record, "Category", "category"),
      channel: readText(record, "Channel", "channel"),
      genre: readText(record, "Genre", "genre")
    });
  }

  return { items, error: "" };
}
