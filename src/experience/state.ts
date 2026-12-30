import { create } from "zustand";
export const useScene = create(() => ({
  reduced: false,
  initialized: false,
  intro: false,
  revealing: false,
  ready: false,
  failed: false,
  lost: false,
  step: 0,
  region: -1,
  skill: 0,
  yaw: 0,
  pitch: 0,
  expanded: false,
}));
export const update = useScene.setState;
export type Settings = ReturnType<typeof useScene.getState>;
export function formation(i: number, s: Settings) {
  // Home leaves the particle pool dispersed behind the photograph.
  if (i === 0 || i === 1 || i === 10 || i === 11) return -2;
  if (i === 7) return -2;
  if (i === 13) return 14;
  if (i === 12) return 10;
  if (i === 8) return s.skill < 0 ? -2 : 20 + s.skill;
  if (i === 3 && s.expanded) return 13;
  return i;
}
