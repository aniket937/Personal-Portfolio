import { useLayoutEffect, useRef } from "react";
import { update } from "../experience/state";
import css from "./site.module.css";

const scripts = [
  { lang: "en", hello: "Hello", letters: "HELLO", ink: "#96afff" },
  { lang: "el", hello: "Γεια", letters: "ΓΕΙΑ", ink: "#ffd592" },
  { lang: "ru", hello: "Привет", letters: "ПРИВЕТ", ink: "#c4efe0" },
  { lang: "ar", hello: "مرحبا", letters: "مرحبا", ink: "#ffaabb" },
  { lang: "he", hello: "שלום", letters: "שלום", ink: "#cfb5ff" },
  { lang: "hi", hello: "नमस्ते", letters: "नमसत", ink: "#ff9679" },
];
const slots = [3, 4, 5, 2, 0, 1];
function ease(t: number, start: number, end: number) {
  const v = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return v * v * (3 - 2 * v);
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function ImageReel() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = root.current!;
    const cards = Array.from(el.querySelectorAll("figure"));
    cards.forEach((card, i) => {
      const alphabet = scripts[i].letters;
      card.textContent = alphabet[Math.floor(Math.random() * alphabet.length)];
    });
    const greeting = el.querySelector("strong")!;
    let frame = 0,
      revealing = false;
    let w = 0,
      h = 0;
    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const start = performance.now();
    function draw(now: number) {
      const t = (now - start) / 1000;
      const compact = w < h;
      const stageHeight = Math.min(h, w * 1.02);
      const fan = ease(t, 0.15, 1.14),
        orbit = ease(t, 1.12, 1.86),
        lineup = ease(t, 3.18, 3.97),
        zoom = ease(t, 4.06, 4.94);
      const turn = (ease(t, 1.34, 3.86) * Math.PI * 5) / 3;
      const unit = Math.min(w * 0.177, h * 0.29);
      const spread = Math.min(0.139 * w, 0.244 * h);
      cards.forEach((card, i) => {
        const lead = i === 5;
        const offset = i - 2.5;
        const angle = (slots[i] * Math.PI) / 3 + turn;
        const column = [-1.7, -2.55, 1.15, -1, 1.95, 0][i];
        let x = offset * mix(unit * 0.075, spread, fan);
        let y =
          -stageHeight * 0.112 +
          offset * offset * unit * mix(0.005, 0.049, fan);
        let tilt = offset * mix(4, 10, fan);
        const radius = Math.min(w * 0.38, h * 0.62);
        x = mix(x, radius * Math.cos(angle), orbit);
        y = mix(y, Math.min(h * 0.32, w * 0.5) * Math.sin(angle), orbit);
        tilt = mix(tilt, 19 * Math.cos(angle * 2 + i), orbit);
        x = mix(x, column * unit * 1.08, lineup);
        y = mix(
          y,
          (lead ? 0 : 0.09) * stageHeight + Math.abs(column) * unit * 0.12,
          lineup,
        );
        tilt = mix(tilt, column * 4, lineup);
        const scale = mix(
          mix(
            (compact ? 1.5 : 0.86) * (1 - fan) + fan * 1.03,
            compact ? 0.97 : 0.65,
            orbit,
          ),
          lead ? (compact ? 1.9 : 1.28) : 1 - 0.12 * Math.abs(column),
          lineup,
        );
        const width = unit * scale;
        const cw = lead ? mix(width, w + 2, zoom) : width;
        const ch = lead ? mix((width * 4) / 3, h + 2, zoom) : (width * 4) / 3;
        card.style.fontSize =
          (lead ? mix(width, Math.min(w, h * 0.84), zoom) : width) * 0.77 +
          "px";
        card.style.width = cw + "px";
        card.style.height = ch + "px";
        card.style.transform =
          "translate(-50%,-50%) translate(" +
          x +
          "px," +
          y +
          "px) rotate(" +
          tilt +
          "deg)";
      });
      const index = [1.05, 1.64, 2.2, 2.76, 3.32].filter((x) => t >= x).length;
      if (greeting.textContent !== scripts[index].hello) {
        greeting.lang = scripts[index].lang;
        greeting.textContent = scripts[index].hello;
        greeting.animate(
          [
            { opacity: 0, translate: "0 8px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration: 190 },
        );
      }
      greeting.style.transform =
        "translate(-50%,-50%) translateY(" +
        stageHeight * (0.28 * (1 - orbit) - (compact ? 0.38 : 0.346) * lineup) +
        "px) scale(" +
        (1 - 0.26 * orbit) +
        ")";
      greeting.style.opacity = String(1 - ease(t, 3.94, 4.35));
      cards[5].style.filter = "brightness(" + (1 - ease(t, 4.72, 5)) + ")";
      if (t >= 4.48 && !revealing) {
        revealing = true;
        update({ revealing: true });
      }
      if (t >= 5) {
        update({ intro: false, revealing: false });
        return;
      }
      frame = requestAnimationFrame(draw);
    }
    draw(start);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={root} className={css.reel} aria-hidden="true">
      <strong dir="auto">Hello</strong>
      {slots.map((slot, i) => (
        <figure
          key={slot}
          lang={scripts[i].lang}
          style={{ color: scripts[i].ink }}
        >
          {scripts[i].letters[0]}
        </figure>
      ))}
    </div>
  );
}
