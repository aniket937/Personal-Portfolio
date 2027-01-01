import scene from "./scene.json";
import catalogue from "./tracks.json";
export const books = scene.books;
export type Book = (typeof books)[number];
export type Song = (typeof catalogue.tracks)[number] & {
  label?: string;
  memory?: string;
};
export const songs: Song[] = catalogue.tracks;
export function song(id: number) {
  return songs.find((t) => t.id === id)!;
}
export const art = (name: string) => "url('/room/art/" + name + ".webp')";
export const box = ([left, top, width, height]: number[]) => ({
  left,
  top,
  width,
  height,
});
export const layers: Record<string, number[]> = scene.layers;
export const pageWidth = 763.5,
  pageHeight = 937;
export function prefs(name: string, fallback: string) {
  try {
    return localStorage.getItem("tanu:" + name) ?? fallback;
  } catch {
    return fallback;
  }
}
export function store(name: string, value: string) {
  try {
    localStorage.setItem("tanu:" + name, value);
  } catch {}
}
export const draftMemory = "A little music for the long way home.\n— Tanu";
export function reduced() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
