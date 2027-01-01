import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { art, box, draftMemory, layers, reduced, type Song } from "./catalogue";
import scene from "./scene.json";
import type { Sound, Transport } from "./sound";
import s from "./room.module.css";
const { player } = scene;
function circle([x, y, r]: number[], size = r) {
  return box([x - size, y - size, 2 * size, 2 * size]);
}
export function Deck({
  sound,
  light,
  toggle,
  state,
  selected,
  small,
  photo,
  flip,
  zoom,
  reading,
}: {
  sound: Sound | null;
  light: boolean;
  toggle: () => void;
  state: Transport;
  selected: Song;
  small: boolean;
  photo: boolean;
  flip: () => void;
  zoom: () => void;
  reading: boolean;
}) {
  const [rain, setRain] = useState(false);
  const [volume, setLevel] = useState<number>();
  const [mute, setMute] = useState<boolean>();
  const [adjusting, setAdjusting] = useState(false);
  const current = volume ?? sound?.volume ?? 0.72,
    muted = mute ?? sound?.muted ?? false;
  const drag = useRef<{ y: number; volume: number; moved: boolean } | null>(
    null,
  );
  function change(value: number, m: boolean) {
    const v = Math.min(1, Math.max(0.02, value));
    sound?.setVolume(v, m);
    setLevel(v);
    setMute(m);
  }
  function key(e: KeyboardEvent) {
    const up = ["ArrowUp", "ArrowRight"].includes(e.key);
    if (up || ["ArrowDown", "ArrowLeft", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      change(
        e.key === "Home"
          ? 0.02
          : e.key === "End"
            ? 1
            : current + (up ? 0.05 : -0.05),
        false,
      );
    }
  }
  const chain = useRef<HTMLSpanElement>(null);
  function pull() {
    toggle();
    if (!reduced())
      chain.current?.animate(
        [
          { transform: "scaleY(1)" },
          { transform: "scaleY(1.18)", offset: 0.15 },
          { transform: "rotate(6deg)", offset: 0.34 },
          { transform: "rotate(-3deg)", offset: 0.53 },
          { transform: "rotate(1deg)", offset: 0.76 },
          { transform: "none" },
        ],
        { duration: 1110, easing: "ease-out" },
      );
  }
  const moving = state.status === "playing" || state.status === "cueing";
  const play =
    (state.status === "error" ? "Retry " : moving ? "Pause " : "Play ") +
    selected.title;
  return (
    <div className={s.equipment}>
      <div className={s.playerBody} />
      <div className={s.night} />
      <div className={s.day} />
      <div className={s.shade} />
      <div className={s.dust}>
        {Array.from({ length: 13 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 1170 + ((i * 71) % 435),
              top: 130 + ((i * 47) % 214),
              animationDuration: 7 + (i % 8) + "s",
              animationDelay: -i * 2.4 + "s",
            }}
          />
        ))}
      </div>
      <button
        className={s.lamp}
        onClick={pull}
        aria-label="Lamp shade"
        aria-pressed={light}
        title="Switch lamp"
      />
      <button
        className={s.base}
        onClick={pull}
        aria-label="Lamp base"
        aria-pressed={light}
        title="Switch lamp"
      />
      <button
        className={s.chain}
        onClick={pull}
        aria-pressed={light}
        aria-label="Pull lamp chain"
        title="Pull chain"
      >
        <span
          ref={chain}
          style={{ ...box([22, 0, 26, 77]), backgroundImage: art("chain") }}
        />
      </button>
      <button
        className={s.rain}
        onClick={() => {
          if (sound) void sound.ambience(!rain).then(setRain);
        }}
        aria-pressed={rain}
        aria-label="Rain ambience"
        title="Rain ambience"
      />
      <button
        className={s.glasses}
        title={reading ? "Change reading size" : "Read After Hours"}
        onClick={zoom}
        aria-label={reading ? "Change reading size" : "Read After Hours"}
      />
      <button
        className={s.vinyl}
        style={circle(player.disc)}
        aria-label={play}
        aria-pressed={moving}
        title={play}
        onClick={() => void sound?.choose()}
      >
        <span className={s.spin} />
      </button>
      <span
        className={s.label}
        style={{ ...box(layers.label), backgroundImage: art("label") }}
      />
      <span
        className={s.spindle}
        style={{ ...box(layers.spindle), backgroundImage: art("spindle") }}
      />
      <span
        className={s.arm}
        style={{ ...box(player.tonearm.box), backgroundImage: art("tonearm") }}
      />
      <button
        className={s.switch}
        aria-label={"Brass switch: " + play}
        title={play}
        aria-pressed={moving}
        onClick={() => void sound?.choose()}
        style={circle(player.transport, small ? 44 : 32)}
      />
      <div className={s.level}>
        <button
          className={s.knob}
          aria-label={
            "Volume " +
            (muted ? "muted" : Math.round(current * 100) + "%") +
            ", drag or use arrow keys, press to " +
            (muted ? "unmute" : "mute")
          }
          aria-pressed={muted}
          title="Volume · drag vertically or use arrows · press to mute"
          style={circle(player.volume, small ? 46 : 34)}
          onKeyDown={key}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { y: e.clientY, volume: current, moved: false };
            setAdjusting(true);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const distance = d.y - e.clientY;
            if (Math.abs(distance) > 3) d.moved = true;
            if (d.moved) change(d.volume + distance / 150, false);
          }}
          onLostPointerCapture={() => setAdjusting(false)}
          onPointerCancel={() => {
            drag.current = null;
            setAdjusting(false);
          }}
          onClick={(e) => {
            if (!e.detail || !drag.current?.moved) change(current, !muted);
            drag.current = null;
          }}
        >
          <span
            style={{
              transform:
                "rotate(" + (-132 + (muted ? 0 : current) * 264) + "deg)",
              backgroundImage: art("brass-knob"),
            }}
          />
          {adjusting && <output>{Math.round(current * 100)}%</output>}
        </button>
        {[-1, 1].map((direction) => (
          <button
            key={direction}
            className={s.step}
            aria-label={direction < 0 ? "Decrease volume" : "Increase volume"}
            onClick={() => change(current + direction * 0.1, false)}
          >
            {direction < 0 ? "\u2212" : "+"}
          </button>
        ))}
      </div>
      <button
        className={s.photo}
        aria-label={photo ? "Return photograph" : "Read photograph"}
        aria-pressed={photo}
        onClick={flip}
      >
        <span />
        <span>{selected.memory || draftMemory}</span>
      </button>
      <Link
        prefetch={false}
        className={s.return}
        href="/"
        title="Back to portfolio"
        aria-label="Back to portfolio"
      >
        ↶ Portfolio
      </Link>
      {state.status === "error" && (
        <button className={s.error} onClick={() => void sound?.choose()}>
          Try {selected.title} again
        </button>
      )}
    </div>
  );
}
