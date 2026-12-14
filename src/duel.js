import { finishReplay } from "./replay.js";
// Distances are bridge units and times are seconds.
const tempos = {
  practice: {
    lead: 0.53,
    think: 0.8,
    step: 2.55,
    reaction: 0.27,
    defense: 0.04,
    adapt: 0.1,
  },
  standard: {
    lead: 0.23,
    think: 0.28,
    step: 3.55,
    reaction: 0.13,
    defense: 0.12,
    adapt: 0.34,
  },
  expert: {
    lead: 0.08,
    think: 0.09,
    step: 4.1,
    reaction: 0.1,
    defense: 0.24,
    adapt: 0.36,
  },
};
const parryWindow = 0.18;
const moves = {
  j: {
    name: "Cut",
    wind: 0.16,
    recovery: 0.25,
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
    guardUntil: 0,
    buffer: null,
    held: new Set(),
    tap: null,
    dash: 0,
    footfall: null,
    dashCooldown: 0,
    parryCooldown: 0,
    duck: false,
    stun: 0,
    action: null,
    hits: 0,
    parries: 0,
    best: 0,
    combo: 0,
    chain: 0,
    linkUntil: 0,
    previousHit: "",
    links: 0,
  };
}
export function duel(emit, sfx, random = Math.random, local = false) {
  const player = fighter(1),
    enemy = fighter(-1),
    fighters = [player, enemy];
  let clock = 0,
    remainder = 0,
    decision = 1.05,
    retreat = 0,
    defend = 0,
    tempo = tempos.standard,
    response = null,
    recent = -Infinity,
    freeze = 0,
    feedback = "",
    credited = "",
    expires = 0,
    introUntil = 1.35,
    over = "",
    lastMove = "",
    repeat = 0,
    lastUI = "",
    round = 1,
    wins = 0,
    losses = 0;
  const replay = finishReplay();
  let sample = 0;
  const game = {
    replay,
    player,
    enemy,
    impact: null,
    step,
    input,
    setTempo(key) {
      if (local || !Object.hasOwn(tempos, key)) return;
      tempo = tempos[key];
      response = null;
      if (!enemy.action) decision = clock + 0.35 + tempo.think;
    },
    get finished() {
      return !!over;
    },
    clear() {
      for (const f of fighters) {
        f.held.clear();
        f.guardUntil = 0;
        f.buffer = f.tap = null;
      }
    },
  };
  function notify(label, actor) {
    feedback = label;
    credited = !local || !actor ? "" : actor === player ? "P1" : "P2";
    expires = clock + 0.54;
  }
  function canParry(f) {
    // A held button cannot grant a fresh parry after a landing or recovery.
    return (
      (local || f === player) &&
      f.guard &&
      clock < f.guardUntil &&
      f.guardTime < parryWindow &&
      !f.parryCooldown
    );
  }
  // A successful hit opens two possible follow-ups. The third ends the chain.
  function linkChoices(f) {
    if (over || clock >= f.linkUntil || f.links >= 2) return "";
    return Object.keys(moves)
      .filter((key) => key !== f.previousHit && f.energy >= moves[key].cost - 6)
      .join("");
  }
  function publish() {
    const a = enemy.action;
    const choices = fighters.map(linkChoices);
    const opening = clock < introUntil;
    const hint = local
      ? clock < expires
        ? feedback
        : opening
          ? "First to two"
          : ""
      : over ||
        (a && !a.resolved
          ? a.name + " incoming"
          : clock < expires
            ? feedback
            : player.guard
              ? "Guarding"
              : player.duck
                ? "Crouching"
                : opening
                  ? "Fight"
                  : "");
    const ui = {
      round,
      watching: replay.playing,
      playback: replay.playing
        ? {
            frame: replay.frame,
            last: replay.size - 1,
            paused: replay.paused,
            slow: replay.slow,
          }
        : null,
      wins,
      losses,
      over,
      hint,
      credited: clock < expires ? credited : "",
      choices,
      linkTime: fighters.map((f, i) =>
        choices[i]
          ? Math.ceil(
              (100 * (f.linkUntil - clock)) /
                (moves[f.previousHit].recovery + 0.16),
            )
          : 0,
      ),
      inputs: fighters.map((f) => Array.from(f.held).join("")),
      summary: over
        ? fighters.map(({ hits, parries, best }) => ({ hits, parries, best }))
        : null,
      matchOver: local && (wins >= 2 || losses >= 2),
      stance: fighters.map((f) =>
        !f.hp
          ? "Down"
          : f.stun
            ? "Stunned"
            : f.action
              ? f.action.name
              : f.dash
                ? "Dash"
                : f.guard
                  ? canParry(f)
                    ? "Parry"
                    : "Guard"
                  : f.duck
                    ? "Duck"
                    : f.y
                      ? "Jump"
                      : "",
      ),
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
  function input(key, down, side = 0) {
    if (side !== 0 && (!local || side !== 1)) return;
    const f = fighters[side],
      held = f.held;
    if (!down) {
      held.delete(key);
      return;
    }
    if (over) {
      if (key === "v") {
        replay.toggle();
        publish();
      }
      if (key === "enter" && replay.playing) {
        replay.pause();
        publish();
      }
      if (key === "r") {
        replay.reset();
        sample = 0;
        Object.assign(player, fighter(1));
        Object.assign(enemy, fighter(-1));
        if (local && (wins >= 2 || losses >= 2)) {
          wins = losses = 0;
          round = 1;
        } else round++;
        freeze = remainder = 0;
        game.impact = null;
        over = "";
        introUntil = clock + 1.35;
        decision = clock + 1;
        retreat = defend = expires = repeat = 0;
        response = null;
        lastMove = "";
        game.clear();
        publish();
      }
      return;
    }
    if (held.has(key)) return;
    held.add(key);
    if (key === " ") f.guardUntil = clock + parryWindow;
    if (key === "a" || key === "d") {
      if (
        f.tap?.key === key &&
        f.tap.until >= clock &&
        !f.action &&
        !f.stun &&
        !f.y &&
        !f.vy &&
        !f.dashCooldown &&
        f.energy >= 15
      ) {
        f.vx = key === "d" ? 15 : -15;
        f.footfall = { x: f.x, drift: -Math.sign(f.vx), time: 0 };
        sfx("dash", 0, -f.dir * 0.48);
        f.dash = 0.13;
        f.linkUntil = 0;
        f.dashCooldown = 0.54;
        f.energy -= 15;
        f.guard = f.duck = false;
        f.tap = null;
      } else f.tap = { key, until: clock + 0.24 };
    }
    if (key === "w" && !f.y && !f.stun && !f.action && !f.dash) f.vy = 6.7;
    if (Object.hasOwn(moves, key)) {
      const linked = linkChoices(f).includes(key);
      f.buffer = { key, linked, until: clock + (linked ? 0.34 : 0.22) };
    }
  }
  function start(f, key, linked = false) {
    const m = moves[key];
    const cost = m.cost - (linked ? 6 : 0);
    if (f.energy < cost) {
      if (local || f === player)
        notify(
          local ? (f === player ? "P1 tired" : "P2 tired") : "Recover stamina",
        );
      return;
    }
    f.energy -= cost;
    f.linkUntil = 0;
    f.links = linked ? f.links + 1 : 0;
    f.guard = f.duck = false;
    f.action = {
      ...m,
      linked,
      key,
      time: 0,
      wind: m.wind + (!local && f === enemy ? tempo.lead : 0),
      resolved: false,
    };
    if (!local && f === player) {
      repeat = lastMove === key && clock - recent < 1.8 ? repeat + 1 : 0;
      recent = clock;
      lastMove = key;
      // Commit to a response only after the visible anticipation has begun.
      if (
        !enemy.action &&
        !enemy.stun &&
        enemy.energy > 20 &&
        !enemy.y &&
        random() < Math.min(0.9, tempo.defense + tempo.adapt * repeat)
      ) {
        response = { at: clock + tempo.reaction, move: key };
      }
    }
  }
  function think(dt, gap) {
    if (enemy.action || enemy.stun) {
      response = null;
      return;
    }
    if (response && clock >= response.at) {
      const { move } = response;
      response = null;
      if (gap < 3.45 && player.action && !player.action.resolved) {
        const sidestep =
          tempo === tempos.expert && repeat > 0 && enemy.energy >= 15;
        if (sidestep && move === "l") {
          enemy.vy = 6.7;
          enemy.guard = false;
          enemy.energy -= 15;
          decision = clock + 0.68;
        } else if (sidestep && move === "k" && enemy.x < 5.4) {
          enemy.vx = 12;
          enemy.guard = false;
          enemy.energy -= 15;
          retreat = clock + 0.2;
        } else {
          defend = clock + 0.34;
        }
      }
    }
    if (enemy.y || enemy.vy) return;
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
      enemy.x -= dt * (gap > 4 ? tempo.step : 2.2);
      return;
    }
    if (response || clock < decision) {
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
        tempo.think +
        random() * 0.48;
      if (random() < 0.32) retreat = decision + 0.12;
    }
  }
  function connects(f, target) {
    const a = f.action;
    return (
      enemy.x - player.x <= a.reach &&
      !(a.key === "j" && target.duck) &&
      !(a.key === "l" && target.y > 0.25) &&
      Math.abs(f.y - target.y) <= 1.04
    );
  }
  function breakChain(f) {
    f.chain = f.combo = f.linkUntil = f.links = 0;
  }
  // A local clash allows one 30 Hz input frame of overlap. Start it only
  // when a move actually lands and the other one can reach at this instant.
  function resolveContacts() {
    const ready = (f) =>
      f.action && !f.action.resolved && f.action.time >= f.action.wind;
    const left = ready(player),
      right = ready(enemy);
    if (!left && !right) return;
    const near = (f) =>
      f.action &&
      !f.action.resolved &&
      f.action.wind - f.action.time <= (local ? 1 / 30 : 0);
    if (
      near(player) &&
      near(enemy) &&
      connects(player, enemy) &&
      connects(enemy, player)
    ) {
      for (const f of fighters) {
        f.action = null;
        f.stun = 0.23;
        f.vx = -f.dir * 5.2;
        breakChain(f);
      }
      game.impact = {
        x: (player.x + enemy.x) / 2,
        y: 0.94 + (player.y + enemy.y) / 2,
        kind: "clash",
      };
      freeze = 0.095;
      notify("Clash!");
      sfx("lock", 1);
      return;
    }
    if (left) strike(player, enemy, player.action);
    if (right && enemy.action) strike(enemy, player, enemy.action);
  }
  function strike(f, target, a) {
    a.resolved = true;
    if (!connects(f, target)) {
      breakChain(f);
      if (enemy.x - player.x > a.reach) notify("Miss", f);
      else notify("Evaded", target);
      return;
    }
    const parry = canParry(target);
    const broken =
      target.guard && !parry && (target.energy < a.cost + 6 || a.key === "k");
    const block = target.guard && !broken;
    game.impact = {
      x: target.x + target.dir * 0.83,
      y: target.y + (a.key === "l" ? -0.52 : 0.62),
      kind: parry ? "parry" : block ? "block" : broken ? "break" : "hit",
    };
    freeze = block ? 0.05 : 0.085;
    sfx(
      parry ? "parry" : block ? "block" : a.key === "k" ? "push" : "hit",
      a.key === "j" ? 0 : a.key === "k" ? 1 : 2,
      f.dir * 0.32,
    );
    if (parry) {
      target.parries++;
      breakChain(f);
      target.parryCooldown = 0.6;
      f.stun = 0.72;
      f.action = null;
      f.vx = -f.dir * 3.7;
      target.energy = Math.min(100, target.energy + 18);
      notify("Parry!", target);
      return;
    }
    if (block) {
      breakChain(f);
      target.energy -= a.cost + 6;
      target.vx = f.dir * 2.6;
      notify("Blocked", target);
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
    f.hits++;
    f.best = Math.max(f.best, f.combo);
    f.chain = 1;
    f.previousHit = a.key;
    f.linkUntil = clock + a.recovery + 0.16;
    breakChain(target);
    target.buffer = null;
    target.hp = Math.max(0, target.hp - a.damage);
    target.vx = f.dir * (a.key === "k" ? 9 : 4);
    target.stun = broken ? 0.54 : a.key === "j" ? 0.2 : 0.31;
    target.action = null;
    target.dash = 0;
    target.duck = false;
    if (target === enemy) {
      decision = clock + 0.1 + tempo.think;
      defend = 0;
    }
    notify(
      broken
        ? "Guard break"
        : f.combo > 1
          ? f.combo + "-hit combo"
          : local
            ? a.damage + " damage"
            : f === player
              ? "Hit!"
              : "−" + a.damage,
      f,
    );
    if (!target.hp) {
      over = local
        ? target === enemy
          ? "Player 1 wins"
          : "Player 2 wins"
        : target === enemy
          ? "Victory"
          : "Defeat";
      sfx("round", 0);
      if (target === enemy) wins++;
      else losses++;
      game.clear();
    }
  }
  function gravity(f, dt) {
    if (f.footfall) {
      f.footfall.time += dt;
      if (f.footfall.time > 0.5) f.footfall = null;
    }
    if (!f.y && !f.vy) return;
    f.vy -= 18 * dt;
    f.y = Math.max(0, f.y + f.vy * dt);
    if (!f.y) {
      f.vy = 0;
      f.footfall = { x: f.x, drift: 0, time: 0 };
      if (!over) sfx("land", 0, -f.dir * 0.42);
    }
  }
  function settle(dt) {
    for (const f of fighters) {
      f.guard = f.duck = false;
      gravity(f, dt);
      f.x = clamp(f.x + f.vx * dt, -6.5, 6.5);
      f.vx *= Math.exp(-9 * dt);
      if (f.action) {
        f.action.time += dt;
        if (f.action.time >= f.action.wind + f.action.recovery) f.action = null;
      }
    }
  }
  function control(f, dt) {
    const { held, guardUntil, buffer } = f;
    const link = buffer?.linked && linkChoices(f).includes(buffer.key);
    const canCancel =
      link &&
      f.action?.resolved &&
      f.action.time >= f.action.wind + f.action.recovery * 0.65;
    if (!f.stun && (!f.action || canCancel) && !f.dash) {
      f.guard =
        (held.has(" ") || clock < guardUntil) && !f.y && !f.vy && f.energy > 0;
      f.duck = held.has("s") && !f.y && !f.vy && !f.guard;
      if (buffer && clock <= buffer.until) {
        start(f, buffer.key, link);
        f.buffer = null;
      }
    }
    f.x +=
      (Number(held.has("d")) - Number(held.has("a"))) *
      dt *
      (f.stun || f.dash ? 0 : f.action ? 1 : f.duck || f.guard ? 1.55 : 4.5);
  }
  function tick(dt) {
    clock += dt;
    const gap = enemy.x - player.x;
    control(player, dt);
    if (local) control(enemy, dt);
    else think(dt, gap);
    for (const f of fighters) {
      f.dash = Math.max(0, f.dash - dt);
      f.dashCooldown = Math.max(0, f.dashCooldown - dt);
      f.parryCooldown = Math.max(0, f.parryCooldown - dt);
      f.guardTime = f.guard ? f.guardTime + dt : 0;
      f.chain = Math.max(0, f.chain - dt);
      f.stun = Math.max(0, f.stun - dt);
      f.x += f.vx * dt;
      f.vx *= Math.exp(-8 * dt);
      gravity(f, dt);
      const a = f.action;
      if (!a) {
        if (!f.guard) f.energy = Math.min(100, f.energy + dt * 26);
        continue;
      }
      a.time += dt;
      if (a.time < a.wind) f.x += (f.dir * a.step * dt) / a.wind;
      if (!a.swung && a.time >= a.wind - 0.14) {
        sfx("swing", a.key === "j" ? 0 : a.key === "k" ? 1 : 2, -f.dir * 0.47);
        a.swung = true;
      }
      if (a.time >= a.wind + a.recovery) f.action = null;
    }
    player.x = clamp(player.x, -6.5, 4.96);
    enemy.x = clamp(enemy.x, -4.96, 6.5);
    if (enemy.x - player.x < 1.54) {
      const middle = clamp((enemy.x + player.x) / 2, -5.73, 5.73);
      player.x = middle - 0.77;
      enemy.x = middle + 0.77;
    }
    resolveContacts();
  }
  function step(dt) {
    game.impact = null;
    // Track input windows in simulation time, independently of render cadence.
    const quantum = 1 / 180;
    remainder += dt;
    while (remainder + 1e-10 >= quantum) {
      remainder -= quantum;
      const recording = !over;
      const before = game.impact;
      if (freeze > 0) freeze = Math.max(0, freeze - quantum);
      else if (!over) tick(quantum);
      else settle(quantum);
      if (recording) {
        sample++;
        if (sample === 3 || game.impact !== before) {
          replay.record(
            player,
            enemy,
            game.impact !== before ? game.impact : null,
          );
          sample = 0;
        }
      }
    }
    publish();
  }
  return game;
}

// Each gesture has anticipation, a short accent on contact, and a slower settle.
// These weights only affect the pose. The simulation owns all timing.
function ease(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
export function animateFighter(
  model,
  f,
  dt,
  time,
  reduced,
  spacing = 5,
  snap = false,
) {
  const { root, body, arm } = model;
  const a = f.action;
  const offset = a ? a.time - a.wind : -1;
  const heavy = a?.key === "k",
    sweep = a?.key === "l";
  const release = ease(
    (offset + (heavy ? 0.16 : 0.105)) / (heavy ? 0.19 : 0.14),
  );
  const draw = a ? ease(a.time / (a.wind * 0.62)) * (1 - release) : 0;
  const follow = a
    ? release * (1 - ease((offset - 0.06) / (a.recovery - 0.06)))
    : 0;
  const low = f.duck ? 1 : sweep ? Math.max(draw, follow) : 0;
  const dash = f.dash / 0.13;
  // Absorb the landing in the knees, then straighten. This is visual only.
  const sinceLanding =
    !reduced && f.footfall?.drift === 0 ? f.footfall.time : 1;
  const compress =
    ease(sinceLanding / 0.054) * (1 - ease((sinceLanding - 0.054) / 0.16));
  const hurt = Math.min(1, f.stun * 6);
  const breath = reduced ? 0 : Math.sin(time * 4 + f.dir) * 0.022;
  const down = !f.hp;
  const blend = reduced || snap ? 1 : 1 - Math.exp(-dt * (down ? 6 : 24));
  const smooth = (key, end) => (model[key] += (end - model[key]) * blend);
  root.position.set(f.x, -1 + f.y, 0);
  root.rotation.y = 0.12 * f.dir;
  body.position.y = smooth(
    "lift",
    down
      ? 0.32
      : 0.93 +
          breath -
          Math.max(0.47 * low, 0.212 * compress) -
          0.22 * dash -
          0.12 * Number(f.guard) -
          0.08 * hurt,
  );
  body.rotation.z =
    smooth(
      "lean",
      down ? -1.12 : -0.11 + hurt * 0.56 - dash * 0.42 - (f.guard ? 0.21 : 0),
    ) +
    0.18 * draw -
    0.29 * follow -
    0.156 * compress;
  body.rotation.y = draw * (sweep ? 1 : 0.62) - follow * (sweep ? 0.8 : 0.46);
  const close = ease((3.36 - spacing) / 1.72);
  const ready = down || f.guard || hurt ? 0 : close * (1 - draw) * (1 - follow);
  arm.position.x = 0.43 - 0.245 * ready + 0.166 * follow - 0.162 * draw;
  arm.position.y = 0.59 - 0.1 * ready + 0.24 * draw + 0.098 * follow;
  const rest = down
    ? 1.05
    : f.guard
      ? 1.32
      : hurt
        ? -0.42
        : 0.26 + breath * 2 + 0.926 * ready;
  arm.rotation.set(
    0,
    sweep ? draw * 1.1 - 0.42 * follow : 0,
    smooth("reachPose", rest) +
      draw * (heavy ? 2.05 : sweep ? -0.14 : 0.95) -
      follow * (heavy ? 0.5 : sweep ? 0.27 : 0.2),
  );
  return a ? ease((offset + 0.14) / 0.11) * (1 - ease(offset / 0.19)) : 0;
}
