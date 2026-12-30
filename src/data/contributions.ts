// Offline defaults for the editable backup in the studio.
import snapshot from "./calendar-snapshot.json";
export const total = snapshot.days.reduce((sum, day) => sum + day.count, 0);
export const rows = Array.from({ length: 7 }, (_, weekday) =>
  Array.from(
    { length: 53 },
    (_, week) => snapshot.days[week * 7 + weekday]?.level ?? "-",
  ).join(""),
);
