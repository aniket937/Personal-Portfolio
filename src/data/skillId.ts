import { skills } from "./skills";
export function skillId(name: string, position: number) {
  const i = skills.findIndex(
    (skill) => skill.name.toLowerCase() === name.toLowerCase(),
  );
  return i < 0 ? skills.length + position : i;
}
