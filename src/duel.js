// Distances are bridge units and times are seconds.
const moves = {
  j: {
    name: "Cut",
    wind: 0.16,
    recovery: 0.24,
    damage: 10,
    reach: 2.78,
    cost: 12,
    step: 0.26,
  },
  k: {
    name: "Crush",
    wind: 0.42,
    recovery: 0.46,
    damage: 23,
    reach: 3.08,
    cost: 30,
    step: 0.63,
  },
  l: {
    name: "Sweep",
    wind: 0.26,
    recovery: 0.34,
    damage: 14,
    reach: 2.94,
    cost: 19,
    step: 0.41,
  },
};
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
function fighter(dir) {
  return {
    dir,
    x: -dir * 2.75,
    y: 0,
    vy: 0,
    vx: 0,
    hp: 100,
    energy: 100,
    guard: false,
    guardTime: 0,
    duck: false,
    stun: 0,
    action: null,
    combo: 0,
    chain: 0,
  };
}
export function duel(emit, sfx, random = Math.random) {
  const player = fighter(1),
    enemy = fighter(-1),
    held = new Set();
  let clock = 0,
    guardUntil = 0,
    decision = 1.05,
    retreat = 0,
    defend = 0,
    freeze = 0,
    feedback = "",
    expires = 0,
    buffer = null,
    over = "",
    lastMove = "",
    repeat = 0,
    lastUI = "",
    round = 1,
    wins = 0,
    losses = 0;
  const game = {
    player,
    enemy,
    impact: null,
    step,
    input,
    clear() {
      held.clear();
      guardUntil = 0;
      buffer = null;
    },
  };
  function notify(label) {
    feedback = label;
    expires = clock + 0.54;
  }
  function publish() {
    const a = enemy.action;
    const hint =
      over ||
      (a && !a.resolved
        ? a.name + " incoming"
        : clock < expires
          ? feedback
          : player.guard
            ? "Guarding"
            : player.duck
              ? "Crouching"
              : "Fight");
    const ui = {
      round,
      wins,
      losses,
      over,
      hint,
      hp: player.hp,
      foe: enemy.hp,
      energy: Math.floor(player.energy),
      guard: Math.floor(enemy.energy),
    };
    const id = JSON.stringify(ui);
    if (lastUI !== id) {
      lastUI = id;
      emit(ui);
    }
  }
  function input(key, down) {
    if (!down) {
      held.delete(key);
      return;
    }
    if (over) {
      if (key === "r") {
        Object.assign(player, fighter(1));
        Object.assign(enemy, fighter(-1));
        round++;
        over = "";
        decision = clock + 1;
        retreat = defend = expires = repeat = 0;
        lastMove = "";
        game.clear();
        publish();
      }
      return;
    }
    if (held.has(key)) return;
    held.add(key);
    if (key === " ") guardUntil = clock + 0.15;
    if (key === "w" && !player.y && !player.stun && !player.action)
      player.vy = 6.7;
    if (Object.hasOwn(moves, key)) buffer = { key, until: clock + 0.22 };
  }
  function start(f, key) {
    const m = moves[key];
    if (f.energy < m.cost) {
      if (f === player) notify("Recover stamina");
      return;
    }
    f.energy -= m.cost;
    f.guard = f.duck = false;
    f.action = {
      ...m,
      key,
      time: 0,
      wind: m.wind + (f === enemy ? 0.23 : 0),
      resolved: false,
    };
    if (f === player) {
      repeat = lastMove === key ? repeat + 1 : 0;
      lastMove = key;
      if (
        !enemy.action &&
        !enemy.stun &&
        enemy.energy > 20 &&
        random() < 0.12 + 0.34 * repeat
      )
        defend = clock + 0.6;
    }
  }
  function think(dt, gap) {
    if (enemy.action || enemy.stun) return;
    const tired = enemy.energy < 23;
    const backing = (clock < retreat || tired) && enemy.x < 6.25;
    enemy.duck = false;
    if (clock < defend) {
      enemy.guard = true;
      return;
    }
    enemy.guard = false;
    if (backing) {
      enemy.x += dt * 2.4;
      return;
    }
    if (gap > 3.04) {
      enemy.x -= dt * (gap > 4 ? 3.55 : 2.2);
      return;
    }
    if (clock < decision) {
      if (gap < 2.1) enemy.x += dt * 1.35;
      return;
    }
    const roll = random();
    let key =
      player.guard || player.duck
        ? "k"
        : player.y > 0.1
          ? "j"
          : roll < 0.35
            ? "l"
            : roll < 0.69
              ? "j"
              : "k";
    if (enemy.energy < moves[key].cost) key = "j";
    if (enemy.energy >= moves[key].cost) {
      start(enemy, key);
      decision =
        clock +
        enemy.action.wind +
        moves[key].recovery +
        0.28 +
        random() * 0.48;
      if (random() < 0.32) retreat = decision + 0.12;
    }
  }
  function strike(f, target, a) {
    a.resolved = true;
    const gap = enemy.x - player.x;
    if (
      gap > a.reach ||
      (a.key === "j" && target.duck) ||
      (a.key === "l" && target.y > 0.25) ||
      Math.abs(f.y - target.y) > 1.04
    ) {
      notify("Evaded");
      return;
    }
    const parry = target === player && target.guard && target.guardTime < 0.18;
    const broken =
      target.guard && !parry && (target.energy < a.cost + 6 || a.key === "k");
    const block = target.guard && !broken;
    game.impact = {
      x: target.x + target.dir * 0.83,
      y: a.key === "l" ? -0.52 : 0.62,
    };
    freeze = block ? 0.05 : 0.085;
    sfx(
      block ? "lock" : a.key === "k" ? "push" : "hit",
      a.key === "j" ? 0 : a.key === "k" ? 1 : 2,
    );
    if (parry) {
      f.stun = 0.72;
      f.action = null;
      f.vx = -f.dir * 3.7;
      target.energy = Math.min(100, target.energy + 18);
      notify("Parry!");
      return;
    }
    if (block) {
      target.energy -= a.cost + 6;
      target.vx = f.dir * 2.6;
      notify("Blocked");
      if (target === enemy) {
        decision = clock + 0.26;
        defend = clock + 0.15;
      }
      return;
    }
    if (broken) {
      target.energy = 0;
      target.guard = false;
    }
    f.combo = f.chain > 0 ? f.combo + 1 : 1;
    f.chain = 1;
    target.chain = 0;
    target.hp = Math.max(0, target.hp - a.damage);
    target.vx = f.dir * (a.key === "k" ? 9 : 4);
    target.stun = broken ? 0.54 : a.key === "j" ? 0.2 : 0.31;
    target.action = null;
    target.duck = false;
    if (target === enemy) {
      decision = clock + 0.38;
      defend = 0;
    }
    notify(
      broken
        ? "Guard break"
        : f.combo > 1
          ? f.combo + " hit combo"
          : f === player
            ? "Hit!"
            : "−" + a.damage,
    );
    if (!target.hp) {
      over = target === enemy ? "Victory" : "Defeat";
      if (target === enemy) wins++;
      else losses++;
      game.clear();
    }
  }
  function tick(dt) {
    clock += dt;
    const gap = enemy.x - player.x;
    if (!player.stun && !player.action) {
      player.guard =
        (held.has(" ") || clock < guardUntil) && !player.y && player.energy > 0;
      player.duck = held.has("s") && !player.y && !player.guard;
      if (buffer && clock <= buffer.until) {
        start(player, buffer.key);
        buffer = null;
      }
    }
    player.x +=
      (Number(held.has("d")) - Number(held.has("a"))) *
      dt *
      (player.stun
        ? 0
        : player.action
          ? 1
          : player.duck || player.guard
            ? 1.55
            : 4.5);
    think(dt, gap);
    for (const f of [player, enemy]) {
      f.guardTime = f.guard ? f.guardTime + dt : 0;
      f.chain = Math.max(0, f.chain - dt);
      f.stun = Math.max(0, f.stun - dt);
      f.x += f.vx * dt;
      f.vx *= Math.exp(-8 * dt);
      f.vy -= 18 * dt;
      f.y = Math.max(0, f.y + f.vy * dt);
      if (!f.y) f.vy = 0;
      const a = f.action;
      if (!a) {
        if (!f.guard) f.energy = Math.min(100, f.energy + dt * 26);
        continue;
      }
      a.time += dt;
      if (a.time < a.wind) f.x += (f.dir * a.step * dt) / a.wind;
      if (!a.swung && a.time >= a.wind - 0.14) {
        sfx("swing", a.key === "j" ? 0 : a.key === "k" ? 1 : 2);
        a.swung = true;
      }
      if (!a.resolved && a.time >= a.wind)
        strike(f, f === player ? enemy : player, a);
      if (a.time >= a.wind + a.recovery) f.action = null;
      if (freeze) break;
    }
    player.x = clamp(player.x, -6.5, 4.96);
    enemy.x = clamp(enemy.x, -4.96, 6.5);
    if (enemy.x - player.x < 1.54) {
      const middle = clamp((enemy.x + player.x) / 2, -5.73, 5.73);
      player.x = middle - 0.77;
      enemy.x = middle + 0.77;
    }
  }
  function step(dt) {
    game.impact = null;
    if (freeze > 0) freeze = Math.max(0, freeze - dt);
    else if (!over)
      while (dt > 0 && !freeze) {
        const delta = Math.min(dt, 1 / 90);
        tick(delta);
        dt -= delta;
      }
    publish();
  }
  return game;
}

export function animateFighter(model, f) {
  const { root, body, arm } = model;
  const a = f.action;
  const phase = a ? a.time / a.wind : 0;
  const wind = a ? Math.sin(Math.PI * Math.min(1, phase)) : 0;
  const swing = a ? Math.max(0, 1 - Math.abs(a.time - a.wind) / 0.19) : 0;
  const low = f.duck || a?.key === "l";
  const heavy = a?.key === "k";
  root.position.set(f.x, -1 + f.y, 0);
  root.rotation.y = 0.12 * f.dir;
  body.position.y =
    (!f.hp ? 0.27 : low ? 0.48 : 0.93) +
    0.025 * Math.sin(performance.now() / 185);
  body.rotation.z = !f.hp
    ? -0.88
    : f.stun
      ? 0.42
      : f.guard
        ? -0.28
        : -0.11 - 0.34 * swing;
  body.rotation.y = wind * 0.63 - swing * 0.6;
  arm.rotation.set(
    0,
    low ? wind * 1.55 - swing * 0.56 : 0,
    f.guard
      ? 1.28
      : f.stun
        ? -0.9
        : !f.hp
          ? -0.32
          : 0.26 + wind * (heavy ? 1.96 : 0.8) - swing * (heavy ? 0.6 : 0.22),
  );
  return swing;
}
