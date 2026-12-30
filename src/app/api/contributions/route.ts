import { parseCalendar } from "../../../data/calendar";
import { profile } from "../../../data/profile";
import saved from "../../../data/calendar-snapshot.json";

export async function GET(req: Request) {
  const username = new URL(profile.github).pathname.split("/")[1];
  const year = new URL(req.url).searchParams.get("year");
  const today = new Date().toISOString().slice(0, 10);
  if (
    year !== null &&
    (!/^\d{4}$/.test(year) ||
      Number(year) < profile.githubSince ||
      year > today.slice(0, 4))
  )
    return Response.json({ error: "Invalid year" }, { status: 400 });
  const url = new URL(
    "https://github.com/users/" +
      encodeURIComponent(username) +
      "/contributions",
  );
  if (year) {
    url.searchParams.set("from", year + "-01-01");
    url.searchParams.set("to", year + "-12-31");
  }
  try {
    const response = await fetch(url, {
      headers: { "Accept-Language": "en-US" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw Error("GitHub returned " + response.status);
    const days = parseCalendar(await response.text());
    if (year && days[0].date !== year + "-01-01") throw Error("Wrong year");
    return Response.json({
      username,
      days: year ? days.filter((d) => d.date <= today) : days,
      saved: false,
    });
  } catch (error) {
    console.warn("GitHub calendar refresh failed", error);
    if (year || saved.username !== username)
      return Response.json({ error: "Calendar unavailable" }, { status: 503 });
    return Response.json({ ...saved, saved: true });
  }
}
