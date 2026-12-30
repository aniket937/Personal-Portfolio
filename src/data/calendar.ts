export type Day = { date: string; count: number; level: number };
export function parseCalendar(html: string): Day[] {
  // GitHub emits one row per weekday. Pair each cell with its accessible tooltip before sorting.
  const counts = new Map<string, number>();
  for (const [, id, n] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  )) {
    counts.set(
      id,
      n.toLowerCase() === "no" ? 0 : Number(n.replaceAll(",", "")),
    );
  }
  const days: Day[] = [];
  for (const [cell] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="(\d{4}-\d\d-\d\d)"/)?.[1];
    const count = counts.get(cell.match(/\bid="([^"]+)"/)?.[1] ?? "");
    const level = Number(cell.match(/data-level="([0-4])"/)?.[1]);
    if (!date || count === undefined || !Number.isInteger(level))
      throw Error("Incomplete GitHub calendar");
    days.push({ date, count, level });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  if (
    days.length < 365 ||
    days.length > 372 ||
    days.some(
      (d, i) =>
        i && Date.parse(d.date) - Date.parse(days[i - 1].date) !== 86400000,
    )
  )
    throw Error("Invalid GitHub date range");
  const total = html.match(
    /id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?/i,
  )?.[1];
  if (
    total &&
    Number(total.replaceAll(",", "")) !==
      days.reduce((sum, d) => sum + d.count, 0)
  )
    throw Error("Daily counts disagree with GitHub total");
  return days;
}
