export type ReaderPosition = {
  page: number;
  bookmark: number | null;
  size: number;
  night: boolean;
  zoom: number;
};

export const initialReaderPosition: ReaderPosition = {
  page: 0,
  bookmark: null,
  size: 20,
  night: false,
  zoom: 1,
};

export function parseReaderPosition(
  raw: string | null,
  pageCount: number,
): ReaderPosition {
  if (!Number.isInteger(pageCount) || pageCount < 1)
    throw new Error("Missing reading document");
  if (raw === null) return { ...initialReaderPosition };
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid reader position");
  const entry = value as Record<string, unknown>;
  const validPage = (page: unknown) =>
    Number.isInteger(page) &&
    typeof page === "number" &&
    page >= 0 &&
    page < pageCount;
  if (
    !validPage(entry.page) ||
    (entry.bookmark != null && !validPage(entry.bookmark)) ||
    (entry.size !== undefined &&
      (typeof entry.size !== "number" ||
        !Number.isInteger(entry.size) ||
        entry.size < 16 ||
        entry.size > 28)) ||
    (entry.night !== undefined && typeof entry.night !== "boolean") ||
    (entry.zoom !== undefined &&
      (typeof entry.zoom !== "number" ||
        ![1, 1.25, 1.5, 1.75, 2].includes(entry.zoom)))
  ) {
    throw new Error("Invalid reader position");
  }
  return {
    page: entry.page as number,
    bookmark: (entry.bookmark ?? null) as number | null,
    size: (entry.size ?? 20) as number,
    night: (entry.night ?? false) as boolean,
    zoom: (entry.zoom ?? 1) as number,
  };
}
