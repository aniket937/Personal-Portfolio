import { useGitHubCalendar } from "./useGitHubCalendar";
import { Octocat } from "./Octocat";
import { useContent } from "./ContentProvider";
import s from "./activity.module.css";
const colors = ["#151b23", "#033a16", "#196c2e", "#2ea043", "#56d364"];
const month = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
});
const dateLabel = new Intl.DateTimeFormat("en", {
  dateStyle: "long",
  timeZone: "UTC",
});
const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function GitHubActivity() {
  const { profile, calendar } = useContent();
  const username = profile.github.split("/").filter(Boolean).at(-1) ?? "";
  const result = useGitHubCalendar(username);
  const live = result?.graph?.days;
  const offset = live ? new Date(live[0].date).getUTCDay() : 0;
  const width = live
    ? Math.ceil((live.length + offset) / 7)
    : calendar.rows[0].length;
  const total = live
    ? live.reduce((sum, item) => sum + item.count, 0)
    : calendar.total;
  const period = live ? "in the last year" : calendar.period;
  const weeks = Array.from({ length: width }, (_, w) =>
    days.map((_, d) => {
      if (live) return live[w * 7 + d - offset];
      const level = calendar.rows[d][w];
      return level === "-"
        ? undefined
        : { level: Number(level), date: "", count: Number(level) > 0 ? 1 : 0 };
    }),
  );
  const months: { label: string; column: number }[] = [];
  for (const [i, week] of weeks.entries()) {
    const start = week.find((day) => day?.date.endsWith("-01"));
    if (start && i < width - 1)
      months.push({ label: month.format(new Date(start.date)), column: i + 1 });
  }
  let longest = 0,
    run = 0,
    activeDays = 0,
    activeWeeks = 0;
  for (const week of weeks) {
    let active = false;
    for (const day of week) {
      if (day && day.count > 0) {
        active = true;
        activeDays++;
        longest = Math.max(longest, ++run);
      } else run = 0;
    }
    if (active) activeWeeks++;
  }
  const stats = [
    ["Contributions", total],
    ["Active days", activeDays],
    ["Active weeks", activeWeeks],
    ["Longest streak", longest + " days"],
  ] as const;

  return (
    <section className={s.activity} data-calendar>
      <div className={s.heading}>
        <small>@{username}</small>
        <h1>
          GitHub <em>Activity</em>
        </h1>
        <Octocat />
      </div>
      <div className={s.board}>
        <h2>
          {result
            ? total + " contributions " + period
            : "Loading GitHub contributions..."}
        </h2>
        <div
          className={s.frame}
          aria-label="GitHub contribution calendar"
          aria-busy={!result}
          role="group"
        >
          <div className={s.calendar}>
            <div className={s.months}>
              {months.map(({ label, column }) => (
                <div key={column} style={{ gridColumn: column }}>
                  {label}
                </div>
              ))}
            </div>
            {days.map((name, d) => (
              <div className={s.row} key={name}>
                <div>{d % 2 === 1 ? name : ""}</div>
                {weeks.map((week, w) => {
                  const day = result ? week[d] : undefined;
                  const title = day?.date
                    ? (day.count || "No") +
                      (day.count === 1
                        ? " contribution on "
                        : " contributions on ") +
                      dateLabel.format(new Date(day.date))
                    : day
                      ? name + ", week " + (w + 1)
                      : undefined;
                  return (
                    <i
                      key={w}
                      title={title}
                      aria-label={title}
                      data-date={day?.date || undefined}
                      data-level={day?.level}
                      style={{
                        background: day
                          ? colors[day.level]
                          : result
                            ? "transparent"
                            : colors[0],
                      }}
                    />
                  );
                })}
              </div>
            ))}
            <div className={s.legend}>
              <a
                href="https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile"
                target="_blank"
                rel="noreferrer"
              >
                Learn how we count contributions
              </a>{" "}
              Less{" "}
              {colors.map((c) => (
                <i key={c} style={{ background: c }} />
              ))}{" "}
              More
            </div>
          </div>
        </div>
      </div>
      <dl className={s.stats}>
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{result ? value : "..."}</dd>
          </div>
        ))}
      </dl>
      <div className={s.link}>
        {!result
          ? "Syncing"
          : result.stale
            ? live
              ? "Last synced data"
              : "Saved snapshot"
            : "Public contributions"}
        {profile.github && (
          <a href={profile.github} target="_blank" rel="noreferrer">
            Open GitHub ↗
          </a>
        )}
      </div>
    </section>
  );
}
