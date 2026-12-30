import { scene } from "../data/projects";

import { links } from "../data/sections";
export const track = { position: 0, active: false };
export const stops: string[] = [
  ...links.map(([, path]) => path),
  "/research",
  "/contact",
];
export const lastStop = stops.length - 1;
export function coordinate(path: string) {
  if (path.startsWith("/work/")) return stops.indexOf("/work");
  return Math.max(0, stops.indexOf(path));
}
const frames = stops.map((path) => ({
  index: scene(path),
  step: path === "/about-me" ? -1 : 0,
}));
export function at(stop: number) {
  return frames[stop];
}
// Leave a short readable interval around each formation, without snapping.
export function fraction(position: number) {
  return Math.max(
    0,
    Math.min(1, (position - Math.floor(position) - 0.05) / 0.9),
  );
}
