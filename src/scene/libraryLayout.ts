import type { LibraryEntry } from "../data/types.ts";

export const SHELF_COUNT = 6;
export const SHELF_WIDTH = 3.45;
export const SHELF_PITCH = 0.68;
export const CASE_PITCH = 4.05;

export interface PlacedBook {
  entry: LibraryEntry;
  caseIndex: number;
  position: [number, number, number];
  size: [number, number, number];
  paper: string;
  ink: string;
}

const LOOK: Record<LibraryEntry["kind"], { paper: string; ink: string; height: number }> = {
  insikt: { paper: "#f4f4f2", ink: "#111113", height: 0.56 },
  lardom: { paper: "#d8d8dc", ink: "#111113", height: 0.52 },
  anteckning: { paper: "#f7f7f5", ink: "#141416", height: 0.5 },
  citat: { paper: "#1c1c1f", ink: "#f5f5f7", height: 0.48 },
};

const ROW_START = 0;

export function layoutBooks(entries: LibraryEntry[]): PlacedBook[] {
  const placed: PlacedBook[] = [];
  let bookcase = 0;
  let shelf = ROW_START;
  let cursor = -1.2;
  for (const entry of entries) {
    const look = LOOK[entry.kind];
    const width = 0.78;
    if (cursor + width > 1.45) {
      shelf += 1;
      cursor = -1.2;
    }
    if (shelf >= SHELF_COUNT - 1) {
      bookcase += 1;
      shelf = ROW_START;
      cursor = -1.2;
    }
    const surface = 0.1 + shelf * SHELF_PITCH;
    placed.push({
      entry,
      caseIndex: bookcase,
      position: [bookcase * CASE_PITCH + cursor + width / 2, surface + look.height / 2, 0.05],
      size: [width, look.height, 0.16],
      paper: look.paper,
      ink: look.ink,
    });
    cursor += width + 0.028;
  }
  return placed;
}

export function caseCount(entries: LibraryEntry[]): number {
  const placed = layoutBooks(entries);
  if (!placed.length) return 1;
  return placed.reduce((max, book) => Math.max(max, book.caseIndex), 0) + 1;
}
