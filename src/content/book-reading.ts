export type BookFormat = "ebook" | "paper";

type BookEdition = { format: BookFormat; url: string };

// Public cards checked on 23 October 2026. Website purchases do not grant
// in-app entitlements: no payment or entitlement API is connected here.
export const bookEditions: Record<string, BookEdition | undefined> = {
  game: {
    format: "paper",
    url: "https://hamiliya.global/books/igra-v-zhizn-instrukcziya-kotoruyu-nam-zabyvayut-vydat-pri-rozhdenii/",
  },
  codes: {
    format: "ebook",
    url: "https://hamiliya.global/books/czifrovye-kody/",
  },
  absolute: {
    format: "ebook",
    url: "https://hamiliya.global/books/ustrojstvo-absolyuta/",
  },
};

export type ReadingPage =
  | { title: string; paragraphs: string[]; image?: never }
  | { title: string; image: string; paragraphs?: never };
export type ReadingDocument = {
  id: string;
  source: string;
  sourceLabel: string;
  pages: ReadingPage[];
};

// The open edition includes the reader, without publisher text or page images.
export const bookExcerpts: Record<string, ReadingDocument | undefined> = {};
