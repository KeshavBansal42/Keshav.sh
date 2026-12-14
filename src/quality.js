// A slow frame during shader compilation or tab activation should not soften
// the scene. Require sustained load and a much longer recovery before resizing.
export function resolutionBudget(width, height, dpr) {
  const ceiling = Math.min(
    dpr,
    1.6,
    1800 / width,
    Math.sqrt(2200000 / (width * height)),
  );
  const floor = Math.min(
    ceiling,
    Math.max(ceiling * 0.58, Math.min(1, 800 / width)),
  );
  let ratio = ceiling,
    slow = 0,
    healthy = 0,
    warm = 12;
  return {
    get ratio() {
      return ratio;
    },
    sample(ms, playing) {
      if (ms > 160 || ms < 1 || warm > 0) {
        if (warm > 0) warm--;
        return;
      }
      const late = ms > (playing ? 28 : 46);
      slow = Math.min(28, Math.max(0, slow + (late ? 2 : -1)));
      healthy =
        ms <= (playing ? 19 : 36)
          ? Math.min(300, healthy + 1)
          : Math.max(0, healthy - 8);
      let next = ratio;
      if (slow >= 28) next = Math.max(floor, ratio * 0.82);
      else if (healthy >= 300) next = Math.min(ceiling, ratio * 1.08);
      if (Math.abs(next - ratio) < 0.005) return;
      ratio = next;
      slow = healthy = 0;
      warm = 18;
      return ratio;
    },
  };
}
