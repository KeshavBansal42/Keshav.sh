// The camera looks across the bridge. Leave room for perspective at the near
// shoulder, including the Warden's taller helmet in solo mode.
export function duelFraming(local, frame, aspect, top, bottom) {
  const { player, enemy } = frame;
  const gap = enemy.x - player.x;
  const height = Math.max(2.96 + player.y, (local ? 3.12 : 3.71) + enemy.y);
  const visible = Math.max(0.31, bottom - top - 0.075);
  const vertical = height / (0.72 * visible);
  const horizontal = (gap + (aspect < 0.85 ? 2.24 : 2.95)) / (0.72 * aspect);
  const range = Math.max(vertical, horizontal, local ? 8.9 : 9.65);
  const bias = ((top + bottom) / 2 - 0.5) * Math.min(range * 0.74, 9);
  return { range, aim: height * 0.5 - 1 + bias, vertical };
}
