// The renderer reads a short history of pose data. No input, score, network
// activity or canvas pixels are recorded. Slots are reused after three seconds.
const hz = 60,
  capacity = hz * 3;

function capture(out, actor) {
  for (const field of ["dir", "x", "y", "hp", "dash", "guard", "duck", "stun"])
    out[field] = actor[field];
  out.footfall = actor.footfall ? { ...actor.footfall } : null;
  const a = actor.action;
  out.action = a
    ? { key: a.key, time: a.time, wind: a.wind, recovery: a.recovery }
    : null;
}

export function finishReplay() {
  const frames = Array.from({ length: capacity }, () => ({
    player: {},
    enemy: {},
    impact: null,
  }));
  let head = 0,
    size = 0,
    cursor = -1,
    position = 0,
    paused = false,
    seeked = false;
  const view = { player: null, enemy: null, impact: null };
  function at(i) {
    return frames[(head - size + i + capacity) % capacity];
  }
  return {
    get playing() {
      return cursor >= 0;
    },
    get size() {
      return size;
    },
    get frame() {
      return Math.min(size - 1, Math.floor(position));
    },
    get slow() {
      return position >= size - hz / 2;
    },
    get paused() {
      return paused;
    },
    get still() {
      return paused && !seeked;
    },
    reset() {
      head = size = 0;
      cursor = -1;
      paused = seeked = false;
    },
    record(player, enemy, impact) {
      const slot = frames[head];
      capture(slot.player, player);
      capture(slot.enemy, enemy);
      slot.impact = impact;
      head = (head + 1) % capacity;
      size = Math.min(size + 1, capacity);
    },
    toggle() {
      paused = seeked = false;
      if (cursor >= 0 || !size) {
        cursor = -1;
        return;
      }
      cursor = position = 0;
    },
    pause() {
      if (cursor >= 0) paused = !paused;
    },
    seek(frame) {
      if (cursor < 0 || !Number.isFinite(frame)) return;
      position = Math.min(size - 1, Math.max(0, Math.floor(frame)));
      // A seek is silent. Only play impacts crossed during forward playback.
      cursor = position + 1;
      paused = seeked = true;
    },
    advance(dt) {
      if (cursor < 0) return null;
      // Slow down only the decisive half-second. Hold the final pose briefly.
      if (!paused) position += dt * hz * (this.slow ? 0.45 : 1);
      if (position >= size + 16) {
        cursor = -1;
        return null;
      }
      const end = this.frame;
      view.seeked = seeked;
      seeked = false;
      view.impact = null;
      while (cursor <= end) {
        const frame = at(cursor++);
        if (frame.impact) view.impact = frame.impact;
      }
      const current = at(end);
      view.player = current.player;
      view.enemy = current.enemy;
      return view;
    },
  };
}
