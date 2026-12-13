import test from "node:test";
import assert from "node:assert/strict";
import { duel } from "../src/duel.js";

function match() {
  let ui;
  const game = duel(
    (data) => (ui = data),
    () => {},
    () => 0.55,
  );
  const frames = (n) => {
    for (let i = 0; i < n; i++) game.step(1 / 60);
    return ui;
  };
  const press = (k) => {
    game.input(k, true);
    game.input(k, false);
  };
  return { game, frames, press };
}
test("impacts resume, AI can finish a round and rematch resets health", () => {
  const { frames, press } = match();
  const result = frames(3600);
  assert.equal(result.over, "Defeat");
  assert.equal(result.hp, 0);
  press("r");
  const fresh = frames(1);
  assert.equal(fresh.round, 2);
  assert.equal(fresh.hp, 100);
  assert.equal(fresh.foe, 100);
});
test("movement and evasion", () => {
  const { game, frames, press } = match();
  game.input("a", true);
  frames(12);
  assert.ok(game.player.x < -3);
  game.clear();
  game.input("d", true);
  frames(20);
  assert.ok(game.player.x > -2.75);
  game.clear();
  game.input("s", true);
  frames(1);
  assert.ok(game.player.duck);
  game.clear();
  press("w");
  frames(12);
  assert.ok(game.player.y > 0.6);
});
test("out of range attacks miss, timed counters can win", () => {
  const { game, frames, press } = match();
  press("j");
  assert.equal(frames(28).foe, 100);
  game.input("d", true);
  for (let n = 0; n < 1800; n++) {
    const a = game.enemy.action;
    game.input(" ", Boolean(a && !a.resolved && a.wind - a.time < 0.12));
    if (game.enemy.stun > 0.5 && !game.player.action) press("k");
    if (frames(1).over) break;
  }
  assert.equal(frames(1).over, "Victory");
});
test("guard at impact parries and stuns", () => {
  const { game, frames } = match();
  for (let i = 0; i < 200; i++) {
    const action = game.enemy.action;
    if (action && action.wind - action.time < 0.1) break;
    frames(1);
  }
  game.input(" ", true);
  assert.equal(frames(9).hp, 100);
  assert.ok(game.enemy.stun > 0);
});
test("a short guard tap is registered between frames", () => {
  const { game, frames, press } = match();
  press(" ");
  frames(4);
  assert.equal(game.player.guard, true);
  frames(10);
  assert.equal(game.player.guard, false);
});
test("attacks differ in damage and cost, and the Warden reads repeated cuts", () => {
  for (const [key, damage, cost] of [
    ["j", 10, 12],
    ["k", 23, 30],
    ["l", 14, 19],
  ]) {
    const { game, press, frames } = match();
    game.player.x = 1;
    press(key);
    frames(30);
    assert.equal(game.enemy.hp, 100 - damage);
    assert.equal(game.player.energy, 100 - cost);
  }
  const { game, press, frames } = match();
  game.player.x = 0.8;
  for (let i = 0; i < 2; i++) {
    press("j");
    frames(31);
  }
  press("j");
  frames(11);
  assert.equal(game.enemy.guard, true);
});
