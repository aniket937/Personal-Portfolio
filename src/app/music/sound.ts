import { song, store, reduced } from "./catalogue";

type Cue = "chain" | "lift" | "settle" | "page" | "select" | "close" | "needle";
const trim = {
  chain: 0.045,
  lift: 0.032,
  settle: 0.033,
  page: 0.65,
  select: 0.072,
  close: 0.027,
  needle: 0.084,
};
export type Status =
  "idle" | "cueing" | "playing" | "paused" | "ended" | "error";
export type Transport = { id: number; status: Status };
type Voice = { node: AudioBufferSourceNode; level: GainNode };
type Bed = "room" | "groove";
function level(context: AudioContext, parent: AudioNode, value: number) {
  const g = context.createGain();
  g.gain.value = value;
  g.connect(parent);
  return g;
}
function mixer(volume: number) {
  const ctx = new AudioContext();
  const master = level(ctx, ctx.destination, volume);
  return {
    ctx,
    master,
    music: level(ctx, master, 0.86),
    fx: level(ctx, master, 0.84),
    room: level(ctx, master, 0.36),
    groove: level(ctx, master, 0.095),
  };
}
// Fold the head into the tail once. A native buffer loop then crosses the seam
// without scheduling short-lived sources or relying on foreground timers.
function seamless(ctx: AudioContext, b: AudioBuffer) {
  const overlap = Math.min(
    Math.floor(b.sampleRate * 0.6),
    Math.floor(b.length / 4),
  );
  const n = b.length - overlap;
  const out = ctx.createBuffer(b.numberOfChannels, n, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) {
    const data = b.getChannelData(c),
      to = out.getChannelData(c);
    to.set(data.subarray(overlap));
    for (let j = 0; j < overlap; j++) {
      const f = j / overlap;
      to[n - overlap + j] = data[n + j] * (1 - f) + data[j] * f;
    }
  }
  return out;
}
export class Sound {
  private mix?: ReturnType<typeof mixer>;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private abort = new AbortController();
  private op = 0;
  private active?: Voice;
  private needle?: Voice;
  private groove?: Voice;
  private room?: Voice;
  private rain = false;
  private start = 0;
  private position = 0;
  private cueStart = 0;
  private drop = Infinity;
  private armFrom = 0;
  private armAngle = 0;
  private returnTime = 0;
  private motor = 0;
  private resuming = false;
  private angle = 0;
  private raf = 0;
  private last = 0;
  private state: Transport = { id: 0, status: "idle" };
  volume = 0.72;
  muted = false;
  constructor(
    private deck: HTMLElement,
    private change: (s: Transport) => void,
  ) {}
  private update(status: Status, id = this.state.id) {
    this.state = { status, id };
    this.change(this.state);
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (stamp: number) => {
    this.raf = 0;
    const dt = this.last ? Math.min((stamp - this.last) / 1000, 0.1) : 0;
    this.last = stamp;
    const now = this.mix?.ctx.currentTime ?? 0;
    const { status } = this.state;
    const turning = status === "cueing" || status === "playing";
    this.motor = turning
      ? Math.min(1, this.motor + dt / 0.59)
      : Math.max(0, this.motor - dt / 0.72);
    const still = reduced();
    if (!still) this.angle = (this.angle + dt * this.motor * 200) % 360;
    const progress = this.active
      ? Math.max(0, now - this.start)
      : this.position;
    const ease = (n: number) => {
      const f = Math.min(1, Math.max(n, 0));
      return f * f * (3 - 2 * f);
    };
    let lift = 0;
    if (turning) {
      const t = now - this.cueStart,
        f = ease((t - 0.18) / 0.99);
      this.armAngle =
        this.armFrom +
        (13.3 - this.armFrom) * f +
        (!this.resuming && this.armFrom > 8
          ? -1.3 * Math.sin(f * Math.PI)
          : 0) +
        0.8 *
          Math.min(1, progress / (this.active?.node.buffer?.duration || 15));
      lift =
        (this.resuming ? 1 : ease(t / 0.22)) *
        (1 - ease((now - this.drop + 0.11) / 0.17));
      if (status === "cueing" && now >= this.start && this.active)
        this.update("playing");
    } else if (status === "paused") {
      lift = 1;
    } else
      this.armAngle = this.armFrom * (1 - ease((now - this.returnTime) / 0.95));
    if (!still) this.deck.style.setProperty("--angle", this.angle + "deg");
    this.deck.style.setProperty(
      "--arm",
      (still ? (turning || status === "paused" ? 13.3 : 0) : this.armAngle) +
        "deg",
    );
    this.deck.style.setProperty("--raise", String(lift));
    if (
      turning ||
      this.motor > 0 ||
      (this.armAngle > 0.01 && status !== "paused")
    ) {
      if (!this.raf) this.raf = requestAnimationFrame(this.frame);
    } else this.last = 0;
  };
  private async unlock() {
    const bus = (this.mix ??= mixer(this.muted ? 0 : this.volume));
    if (bus.ctx.state !== "running") {
      let timer = 0;
      try {
        await Promise.race([
          bus.ctx.resume(),
          new Promise<never>((_, reject) => {
            timer = window.setTimeout(
              () => reject(Error("Audio blocked")),
              2500,
            );
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
    if (bus.ctx.state !== "running" || this.abort.signal.aborted)
      throw Error("Audio unavailable");
    return bus;
  }
  private load(path: string) {
    const ctx = this.mix!.ctx;
    let pending = this.buffers.get(path);
    if (!pending) {
      pending = fetch("/room/" + path, {
        signal: AbortSignal.any([
          this.abort.signal,
          AbortSignal.timeout(15000),
        ]),
      })
        .then(async (res) => {
          if (!res.ok || res.status === 204) throw Error("Missing audio");
          return ctx.decodeAudioData(await res.arrayBuffer());
        })
        .catch((e) => {
          this.buffers.delete(path);
          throw e;
        });
      this.buffers.set(path, pending);
      if (path.startsWith("music/")) {
        const tracks = [...this.buffers.keys()].filter((k) =>
          k.startsWith("music/"),
        );
        if (tracks.length > 2) this.buffers.delete(tracks[0]);
      }
    }
    return pending;
  }
  private voice(
    buffer: AudioBuffer,
    group: GainNode,
    at: number,
    offset = 0,
    loop = false,
    fade = 0.005,
  ): Voice {
    const ctx = this.mix!.ctx,
      node = ctx.createBufferSource(),
      gain = level(ctx, group, 0);
    node.buffer = loop ? seamless(ctx, buffer) : buffer;
    node.loop = loop;
    node.connect(gain);
    gain.gain.setValueAtTime(0, at).linearRampToValueAtTime(1, at + fade);
    node.start(at, offset);
    return { node, level: gain };
  }
  private stop(v?: Voice) {
    if (!v || !this.mix) return;
    const t = this.mix.ctx.currentTime;
    v.node.onended = null;
    v.level.gain.cancelScheduledValues(t);
    v.level.gain.setTargetAtTime(0, t, 0.012);
    v.node.stop(t + 0.064);
  }
  async fx(name: Cue) {
    try {
      const bus = await this.unlock();
      const b = await this.load("fx/" + name + ".audio");
      if (!this.abort.signal.aborted)
        this.voice(b, bus.fx, bus.ctx.currentTime, trim[name]);
    } catch {
      /* Silent interactions stay usable. */
    }
  }
  async ambience(on: boolean) {
    this.rain = on;
    this.stop(this.room);
    this.room = undefined;
    if (on) {
      try {
        const bus = await this.unlock(),
          buf = await this.bed("room");
        if (this.rain && !this.room && !this.abort.signal.aborted)
          this.room = this.voice(
            buf,
            bus.room,
            bus.ctx.currentTime,
            0,
            true,
            0.6,
          );
      } catch {
        this.rain = false;
      }
    }
    return this.rain;
  }
  private bed(name: Bed) {
    return this.load("fx/" + name + ".audio");
  }
  setVolume(volume: number, muted: boolean) {
    this.volume = Math.min(1, Math.max(0.02, volume));
    this.muted = muted;
    store("volume", String(this.volume));
    store("mute", String(muted));
    if (this.mix)
      this.mix.master.gain.setTargetAtTime(
        muted ? 0 : this.volume,
        this.mix.ctx.currentTime,
        0.016,
      );
  }
  private clear() {
    this.stop(this.active);
    this.stop(this.needle);
    this.stop(this.groove);
    this.active = this.needle = this.groove = undefined;
  }
  private park(status: "ended" | "error") {
    this.armFrom = this.armAngle;
    this.returnTime = this.mix?.ctx.currentTime ?? 0;
    this.clear();
    this.position = 0;
    this.update(status);
  }
  async choose(id = this.state.id || 10) {
    const op = ++this.op;
    const same = id === this.state.id;
    if (
      same &&
      (this.state.status === "playing" || this.state.status === "cueing")
    ) {
      this.position = this.active
        ? Math.max(0, this.mix!.ctx.currentTime - this.start)
        : 0;
      this.clear();
      this.update("paused");
      return;
    }
    const resume = same && this.state.status === "paused" && this.position > 0;
    this.resuming = resume;
    if (!resume) this.position = 0;
    this.clear();
    this.armFrom = this.armAngle;
    this.drop = Infinity;
    this.cueStart = this.mix?.ctx.currentTime ?? 0;
    this.update("cueing", id);
    try {
      const bus = await this.unlock();
      if (op !== this.op) return;
      const { ctx } = bus;
      this.cueStart = ctx.currentTime;
      const [buf, needle, groove] = await Promise.all([
        this.load(song(id).src),
        this.load("fx/needle.audio").catch(() => null),
        this.bed("groove").catch(() => null),
      ]);
      if (op !== this.op) return;
      this.drop = Math.max(
        ctx.currentTime + 0.018,
        this.cueStart + (resume ? 0.07 : 1.07),
      );
      const when = this.drop + (resume ? 0.08 : 0.32);
      if (needle && !resume)
        this.needle = this.voice(needle, bus.fx, this.drop, trim.needle);
      if (groove)
        this.groove = this.voice(groove, bus.groove, this.drop, 0, true, 0.12);
      this.start = when - this.position;
      this.active = this.voice(
        buf,
        bus.music,
        when,
        this.position,
        false,
        0.045,
      );
      this.active.node.onended = () => {
        if (op === this.op) this.park("ended");
      };
    } catch {
      if (op === this.op) this.park("error");
    }
  }
  destroy() {
    ++this.op;
    this.abort.abort();
    cancelAnimationFrame(this.raf);
    this.clear();
    this.buffers.clear();
    void this.mix?.ctx.close();
  }
}
