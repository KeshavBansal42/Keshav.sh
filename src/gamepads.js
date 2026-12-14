// A single controller joins P2 in local play, leaving WASD for P1. Keep
// assignments stable across hot-plugs, even when browser indices have gaps.
export function controllers(
  local,
  onInput,
  onStart,
  onChange,
  onDisconnect,
  onReplay,
) {
  const slots = local ? [1, 0] : [0];
  const assigned = new Map();
  function poll(pads, inactive = false) {
    let changed = false,
      lost = false,
      start = false,
      replay = false;
    for (const [index, padState] of assigned) {
      if (pads[index]?.connected) continue;
      for (const key of padState.held) onInput(key, false, padState.side);
      assigned.delete(index);
      changed = true;
      lost = true;
    }
    for (const pad of pads) {
      if (!pad?.connected || pad.mapping !== "standard") continue;
      if (!assigned.has(pad.index)) {
        const side = slots.find(
          (slot) =>
            ![...assigned.values()].some((state) => state.side === slot),
        );
        if (side === undefined) continue;
        assigned.set(pad.index, { side, held: new Set(), start: false });
        changed = true;
      }
      const state = assigned.get(pad.index);
      const pressed = (button) => pad.buttons[button]?.pressed;
      const update = (key, down) => {
        // Re-read held directions and guard when play resumes. Face buttons
        // still require a fresh press before they can trigger another move.
        if (inactive && ["a", "d", "s", " "].includes(key)) {
          state.held.delete(key);
          return;
        }
        if (Boolean(down) === state.held.has(key)) return;
        if (down) state.held.add(key);
        else state.held.delete(key);
        if (!inactive) onInput(key, Boolean(down), state.side);
      };
      // Hysteresis stops a drifting stick from repeatedly triggering dashes.
      const tilt = (key, amount) =>
        amount > (state.held.has(key) ? 0.35 : 0.62);
      update("a", pressed(14) || tilt("a", -pad.axes[0]));
      update("d", pressed(15) || tilt("d", pad.axes[0]));
      update("w", pressed(12) || pressed(0));
      update("s", pressed(13) || tilt("s", pad.axes[1]));
      update("j", pressed(2));
      update("k", pressed(3));
      update("l", pressed(1));
      update(" ", pressed(4) || pressed(5));
      if (pressed(9) && !state.start) start = true;
      if (pressed(8) && !state.select) replay = true;
      state.select = pressed(8);
      state.start = pressed(9);
    }
    // Two pads pressing Start together should pause only once.
    if (lost) onDisconnect();
    else if (start) onStart();
    else if (replay) onReplay?.();
    if (changed) onChange([...assigned.values()].map((p) => p.side));
  }
  return poll;
}
