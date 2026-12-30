import { parseCalendar } from "../../../data/calendar";
import { readStore } from "../../../server/store";
import { profile } from "../../../data/profile";
import saved from "../../../data/calendar-snapshot.json";

export async function GET(req: Request) {
  const { github } = (await readStore()).data.profile;
  const username = github.match(
    /^https?:\/\/(?:www\.)?github\.com\/([a-z0-9-]{1,39})\/?$/i,
  )?.[1];
  if (!username)
    return Response.json(
      { error: "No GitHub profile configured" },
      { status: 400 },
    );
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
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw Error("GitHub returned " + response.status);
    const days = parseCalendar(await response.text());
    if (year && days[0].date !== year + "-01-01") throw Error("Wrong year");
    return Response.json(
      {
        username,
        days: year ? days.filter((d) => d.date <= today) : days,
        saved: false,
      },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=300" } },
    );
  } catch (error) {
    console.warn("GitHub calendar refresh failed", error);
    if (year || saved.username !== username)
      return Response.json({ error: "Calendar unavailable" }, { status: 503 });
    return Response.json({ ...saved, saved: true });
  }
}
