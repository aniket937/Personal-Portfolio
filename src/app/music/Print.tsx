import { type Book, type Song, song, pageWidth } from "./catalogue";
import type { Transport } from "./sound";
import s from "./room.module.css";

export type PaperProps = {
  book: Book;
  ids: number[];
  page: number;
  left: boolean;
  transport: Transport;
  choose: (id: number) => void;
  index: boolean;
  artist: string;
  filter: (name: string) => void;
};
const red = "#823418",
  gold = "#885219",
  ink = "#292a36";
const caps = "RoomMono",
  serif = "RoomSerif",
  italic = "RoomItalic",
  hand = "RoomHand";
const icons: Record<string, string> = {
  monsoon:
    "M-72 10 Q-95 -31 -57 -36 Q-28 -95 14 -54 Q44 -60 52 -30 Q95 -23 74 10Z M-50 27l-14 24m48-24-14 24m48-24-14 24m48-24-14 24",
  "old-hindi":
    "M0 80 Q-14 12 10 -22 C-56 -10 -63 -90 0 -57 C59 -92 57 -19 10 -22 Q-28 -49 0 -57 Q24 -37 10 -22 M0 35 Q-56 42 -57 1 Q-15 -3 0 35 Q17 -3 58 -8 Q54 29 0 35",
  "slow-sundays":
    "M-96 55 Q-42 11 -7 -24 Q45 -80 70 -31 L90 -25 L69 -18 Q48 52 -21 28Z M-43 18 Q-21 -19 25 -19 Q9 12 -43 18 M-93 65 Q-22 49 89 61 M15 34L10 54 M37 27L32 56",
  "road-trips":
    "M-118 49 L-44 -35 L-22 -14 L16 -61 L113 49Z M-68 -8L-41 -16L-26 4 L16 -61 L24 -12 L36 -23 L68 2 M-74 47L-22 -14 M17 -33L-30 49 M36 -8L80 47",
  "on-repeat":
    "M0 68 C-16 48 -99 -6 -61 -49 Q-30 -79 0 -40 Q39 -81 65 -38 Q88 1 0 68Z",
  indie:
    "M-42 78 Q-20 37 37 -78 M-11 23 Q-69 22 -62 -26 Q-16 -18 -11 23 Q19 -16 63 -2 Q38 40 -11 23 M19 -37Q-22 -33 -26 -71 Q18 -75 19 -37",
  ghazals:
    "M0 84V3 M0 3C-94 53 -87 -47 -27 -28 C-94 -99 -2 -110 0 -45 C11 -110 90 -76 30 -31 C92 -52 91 49 0 3 M0 65Q-44 63 -58 28 Q-16 27 0 65 Q22 26 62 28 Q46 65 0 65",
  favourites:
    "M-42 0a42 42 0 1 0 84 0a42 42 0 1 0 -84 0 M-22 12 Q0 32 22 12 M-27 -7 Q-20 -16 -11 -7 M11 -7Q20 -16 27 -7",
};
function motif(book: Book) {
  return (
    <g transform="translate(352 271)">
      {Array.from({ length: 52 }, (_, i) => {
        const a = i * 2.4,
          r = 92 + ((i * 37) % 94);
        return (
          <path
            key={i}
            fill={i % 3 ? gold : ink}
            transform={`translate(${Math.cos(a) * r} ${Math.sin(a) * r * 0.57}) scale(${0.15 + (i % 7 === 0 ? 0.72 : 0.11)})`}
            d="M0 -12L2 -2 12 0 2 2 0 12 -2 2 -12 0 -2 -2Z"
          />
        );
      })}
      {book.id === "after-hours" ? (
        <g fill={gold}>
          <path
            d="M37 -75 A69 69 0 1 0 37 49 Q-33 6 37 -75"
            transform="rotate(-19)"
          />
          <path d="M40 -43L44 -25L58 -22L44 -18L40 -1L36 -18L21 -22L36 -25Z" />
        </g>
      ) : (
        <path
          stroke={gold}
          fill="none"
          strokeWidth="4"
          strokeLinejoin="round"
          d={icons[book.id]}
        />
      )}
    </g>
  );
}
function rule(y: number) {
  return (
    <g fill={gold} transform={"translate(352 " + y + ")"}>
      <path stroke={gold} strokeWidth="1.6" d="M-192 0H-28M28 0H192" />
      <path d="M0 -13L2 -2L14 0L2 2L0 13L-2 2L-14 0L-2 -2Z" />
      <circle r="3" cx="19" />
      <circle r="3" cx="-19" />
    </g>
  );
}
function lines(value: string, limit: number) {
  const words = value.split(" "),
    out: string[] = [];
  let row = "";
  for (const word of words) {
    if (row && (row + " " + word).length > limit) {
      out.push(row);
      row = "";
    }
    row += (row ? " " : "") + word;
  }
  if (row) out.push(row);
  return out;
}
function duration(t: Song) {
  const n = Math.round(t.seconds);
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
function caption(book: Book, page: number) {
  if (book.id === "after-hours")
    return ["", "Dusk", "Midnight", "Blue Hour"][page] || "Encore";
  return ["Prelude", "Interlude", "Reprise"][(page - 1) % 3];
}
function rowText(
  value: string,
  y: number,
  font: string,
  size: number,
  max: number,
  limit: number,
) {
  const split = lines(value, limit);
  const multi = split.length > 1;
  const display =
    split.length > 2 ? [split[0], split.slice(1).join(" ")] : split;
  return display.map((text, i) => (
    <text
      key={i}
      x="159"
      y={y + (multi ? (i - 0.5) * size * 0.74 : 0)}
      fontFamily={font}
      fontSize={multi ? size * 0.69 : size}
      fill={font === serif ? "#311d19" : "#553724"}
      textLength={
        text.length > (multi ? limit * 1.3 : limit * 0.86) ? max : undefined
      }
      lengthAdjust="spacingAndGlyphs"
    >
      {text}
    </text>
  ));
}
export function Print({
  book,
  ids,
  page,
  left,
  transport,
  choose,
  index,
  artist,
  filter,
}: PaperProps) {
  const tracks = ids.slice((page - 1) * 4, page * 4);
  const title = page === 0 || !tracks.length;
  const x = left ? 60 : 0;
  const note = lines(book.note, 28);
  const names = Array.from(new Set(book.trackIds.map((id) => song(id).artist)));
  const showIndex = index && book.id === "favourites";
  return (
    <div className={s.print} style={{ left: x }} data-print={page}>
      <svg
        width="704"
        height="937"
        data-y="0"
        role="img"
        aria-label={
          showIndex
            ? "Artists"
            : title
              ? book.title + ". " + book.note + " - Tanu"
              : artist || caption(book, page)
        }
        textAnchor="middle"
        fill={ink}
      >
        <text
          x="352"
          y="126"
          fontFamily={caps}
          fontSize="22"
          fill={red}
          letterSpacing="7"
        >
          {title ? "TANU’S COLLECTION" : book.title.toUpperCase()}
        </text>
        {showIndex ? (
          <>
            <text x="352" y="225" fontFamily={italic} fontSize="78">
              Artists
            </text>
            {rule(259)}
          </>
        ) : title ? (
          <>
            {motif(book)}
            <text
              x="352"
              y="478"
              fontFamily={italic}
              fontSize={book.title.length > 10 ? 95 : 110}
            >
              {book.title}
            </text>
            {rule(534)}
            <g transform="rotate(-2.6 352 636)" fontFamily={hand} fontSize="46">
              {note.map((str, i) => (
                <text key={i} x="352" y={622 + i * 57}>
                  {str}
                </text>
              ))}
              <text
                x="405"
                y={Math.min(816, 663 + note.length * 57)}
                fontSize="55"
              >
                — Tanu
              </text>
            </g>
          </>
        ) : (
          <>
            <text
              x="352"
              y="206"
              fontFamily={italic}
              fontSize={artist ? 61 : 84}
            >
              {artist || caption(book, page)}
            </text>
            {rule(240)}
            <path
              stroke={gold}
              strokeWidth="1.5"
              d="M292 838H326 M378 838H412"
            />
            <text
              x="352"
              y="847"
              fontSize="25"
              fill={red}
              fontFamily="RoomLora"
            >
              {page}
            </text>
          </>
        )}
      </svg>
      {showIndex ? (
        <div className={s.artists}>
          {names.map((name) => (
            <button key={name} onClick={() => filter(name)}>
              {name}
            </button>
          ))}
          <button onClick={() => filter("")}>Back to the book</button>
        </div>
      ) : title ? (
        book.id === "favourites" && !artist ? (
          <button className={s.index} onClick={() => filter("*")}>
            Artist index
          </button>
        ) : (
          <span className={s.credit}>Instrumental previews</span>
        )
      ) : (
        tracks.map((id, i) => {
          const t = song(id),
            selected = transport.id === id && transport.status !== "error",
            y = 260 + i * 138;
          return (
            <button
              key={i}
              className={s.song}
              data-song={id}
              style={{ top: y }}
              onClick={() => choose(id)}
              aria-label={
                t.label || t.title + " by " + t.artist + ", " + duration(t)
              }
              aria-pressed={selected && transport.status === "playing"}
            >
              <svg width="704" height="138" data-y={y} aria-hidden="true">
                <text x="95" y="60" fontFamily={caps} fontSize="26" fill={red}>
                  {String((page - 1) * 4 + i + 1).padStart(2, "0")}
                </text>
                {rowText(t.title, 62, serif, 53, 347, 17)}
                {rowText(t.artist, 109, "RoomLoraItalic", 33, 392, 25)}
                <text
                  x="611"
                  y="61"
                  textAnchor="end"
                  fontFamily={caps}
                  fontSize="30"
                  fill="#311d19"
                >
                  {duration(t)}
                </text>
                {i < tracks.length - 1 && (
                  <path
                    d="M101 137H603"
                    stroke="#ae7937"
                    strokeOpacity=".6"
                    strokeWidth="2"
                  />
                )}
                {selected && (
                  <path
                    className={s.mark}
                    stroke="#94351d"
                    fill="none"
                    strokeWidth="3.3"
                    strokeOpacity={
                      transport.status === "paused" ||
                      transport.status === "ended"
                        ? 0.53
                        : 0.97
                    }
                    pathLength="1"
                    d="M535 17C439 -1 193 3 91 43S136 142 376 132S678 83 624 44Q596 23 492 12"
                  />
                )}
              </svg>
            </button>
          );
        })
      )}
      {artist && !showIndex && !title && (
        <button className={s.index} onClick={() => filter("")}>
          Back to the book
        </button>
      )}
    </div>
  );
}
export { pageWidth };
