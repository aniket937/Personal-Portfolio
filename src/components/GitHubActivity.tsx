import { Octocat } from "./Octocat";
import { useContent } from "./ContentProvider";
import s from "./activity.module.css";
const colors = ["#151b23", "#033a16", "#196c2e", "#2ea043", "#56d364"];
const months = [
  "Dec",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function GitHubActivity() {
  const {
    profile,
    calendar: { total, rows, period },
  } = useContent();
  const weeks = Array.from(rows[0], (_, week) =>
    rows.map((row) => Number(row[week]) > 0),
  );
  const activity = weeks.flat();
  const longest = activity.reduce(
    ({ run, best }, day) => {
      const next = day ? run + 1 : 0;
      return { run: next, best: Math.max(best, next) };
    },
    { run: 0, best: 0 },
  ).best;
  const stats = [
    ["Contributions", total],
    ["Active days", activity.filter(Boolean).length],
    ["Active weeks", weeks.filter((week) => week.some(Boolean)).length],
    ["Longest streak", longest + " days"],
  ] as const;

  return (
    <section className={s.activity} data-calendar>
      <div className={s.heading}>
        <small>@{profile.github.split("/").pop()}</small>
        <h1>
          GitHub <em>Activity</em>
        </h1>
        <Octocat />
      </div>
      <div className={s.board}>
        <h2>
          {total} contributions {period}
        </h2>
        <div
          className={s.frame}

          aria-label="GitHub contribution calendar snapshot"
          role="group"
        >
          <div className={s.calendar}>
            <div className={s.months}>
              {months.map((m, i) => (
                <div
                  key={i}
                  style={{
                    gridColumn: [
                      1, 3, 7, 11, 16, 20, 25, 29, 33, 38, 43, 47, 51,
                    ][i],
                  }}
                >
                  {m}
                </div>
              ))}
            </div>
            {rows.map((r, d) => (
              <div className={s.row} key={d}>
                <div>{d % 2 === 1 ? days[d] : ""}</div>
                {[...r].map((cell, w) => (
                  <i
                    key={w}
                    title={
                      cell === "-"
                        ? ""
                        : days[d] +
                          ", week " +
                          (w + 1) +
                          " · " +
                          [
                            "No activity",
                            "Low activity",
                            "Moderate activity",
                            "High activity",
                            "Highest activity",
                          ][+cell]
                    }
                    style={{ background: colors[+cell] }}
                  />
                ))}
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
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className={s.link}>
        Profile snapshot{" "}
        {profile.github && (
          <a href={profile.github} target="_blank" rel="noreferrer">
            Open GitHub ↗
          </a>
        )}
      </div>
    </section>
  );
}
