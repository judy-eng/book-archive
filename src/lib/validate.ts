import type { ArchiveData } from "./types";

export function validateArchive(value: unknown): ArchiveData | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Partial<ArchiveData>;
  if (v.version !== 1) return null;
  if (!Array.isArray(v.books) || !Array.isArray(v.categories) || !Array.isArray(v.quotes)) {
    return null;
  }
  const ok =
    v.books.every((b) => b && typeof b.id === "string" && typeof b.title === "string") &&
    v.categories.every((c) => c && typeof c.id === "string" && typeof c.name === "string") &&
    v.quotes.every(
      (q) =>
        q &&
        typeof q.id === "string" &&
        typeof q.bookId === "string" &&
        typeof q.text === "string" &&
        Array.isArray(q.categoryIds) &&
        typeof q.viewCount === "number",
    );
  return ok ? (v as ArchiveData) : null;
}
