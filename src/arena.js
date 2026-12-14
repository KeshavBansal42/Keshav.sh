import { duelFraming } from "./framing";
import { resolutionBudget } from "./quality";
import { buildStage } from "./stage";
import { landscape } from "./landscape";
import { poseLimbs } from "./fighters";
import { scarf, wind, flock, bridgeShadows } from "./scenery";
import { duel, animateFighter } from "./duel";
import { paperMotion, strikes } from "./paperMotion";
import { bladeTrail } from "./trail";
import * as T from "three";
export function create(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(41, 1, 0.08, 180);
  scene.add(cam);
  const birds = flock(cam);
  const pointer = new T.Vector2();
  function track(e) {
    if (e.pointerType !== "mouse") return;
    pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  }
  function center() {
    pointer.set(0, 0);
  }
  const skies = [landscape()];
  let night = false,
    previousSky;
  const bg = new T.CanvasTexture(skies[0]);
  bg.colorSpace = T.SRGBColorSpace;
  scene.background = bg;
  let budget,
    dirty = true;
  function clearSky() {
    previousSky?.remove();
    previousSky = null;
  }
  function resize() {
    clearSky();
    cam.aspect = innerWidth / Math.max(1, innerHeight);
    cam.updateProjectionMatrix();
    bg.repeat.x = Math.min(1, cam.aspect / 2);
    bg.offset.x = (1 - bg.repeat.x) / 2;
    dirty = true;
    budget = resolutionBudget(innerWidth, innerHeight, devicePixelRatio);
    renderer.setPixelRatio(budget.ratio);
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", track);
  document.addEventListener("pointerleave", center);
  const ambient = new T.HemisphereLight(0xffd2be, 0x784963, 1.6);
  scene.add(ambient);
  let light = new T.DirectionalLight(0xffc078, 4);
  light.position.set(1, 4, -2);
  scene.add(light);

  scene.fog = new T.FogExp2(0xd66b54, 0.046);
  const key = new T.DirectionalLight(0xffe3bf, 1.75);
  key.position.set(3, 5, 5);
  scene.add(key);
  const { hero, boss, glow, lightLanterns, resources } = buildStage(scene);
  const flutter = scarf(hero.tail);
  const shadows = bridgeShadows(scene, glow, [hero, boss]);
  const trail = bladeTrail(scene, hero.arm);
  const wardenTrail = bladeTrail(scene, boss.arm, true);
  const pulse = (t, start, peak, end) =>
    smooth(t, start, peak) * (1 - smooth(t, peak, end));
  const breeze = wind(scene);
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = preference.matches;
  let papers = paperMotion(cam, reduced);
  function changeMotion() {
    reduced = preference.matches;
    papers = paperMotion(cam, reduced);
    clearSky();
    dirty = true;
  }
  preference.addEventListener("change", changeMotion);
  let mode = "home",
    chapter = 0,
    since = 0;
  const flash = new T.PointLight(0xff8833, 0, 5);
  scene.add(flash);
  const burst = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  const ring = new T.Mesh(
    new T.RingGeometry(0.94, 1, 48),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  let hitKind = "hit";
  scene.add(burst, ring);
  const target = new T.Vector3();
  const contact = new T.Vector3(1.94, 1.04, 0.51);
  const axis = new T.Vector3(1, 0, 0),
    local = new T.Vector3(),
    pose = new T.Quaternion();
  function lockPose(f, point, weight) {
    f.body.worldToLocal(local.copy(point)).sub(f.arm.position).normalize();
    f.arm.quaternion.slerp(pose.setFromUnitVectors(axis, local), weight);
  }
  let job,
    paused = false,
    suspendedAt = null,
    last = 0;
  // Real time drives the camera. The fighters cross contact in stretched time.
  function phase(seconds) {
    if (seconds < 0.42) return (seconds / 0.42) * 0.36;
    if (seconds < 4.55) return 0.36 + ((seconds - 0.42) / 4.13) * 0.31;
    return Math.min(1, 0.67 + ((seconds - 4.55) * 0.33) / 0.94);
  }
  // Successive marks on the bridge. Every exit is also the next entrance.
  const marks = [
    [-2.95, 2.95],
    [-0.46, 3.35],
    [0.94, 4.38],
    [2, 5.63],
    [3.95, 7.15],
  ];
  const smooth = T.MathUtils.smoothstep,
    mix = T.MathUtils.lerp;
  let fight,
    hudBottom = 0.2,
    controlsTop = 0.8;
  let cueSound,
    openedLock = false,
    papersReady = false,
    locked = false,
    opened = false,
    flashTime = -Infinity;
  const rig = {
    angle: -0.77,
    range: 10,
    height: 2.7,
    aim: 0.93,
    focus: 0,
    roll: 0,
  };
  function render(time) {
    const active = !!(job || fight);
    if (
      paused ||
      suspendedAt !== null ||
      (!dirty && (fight?.paused || fight?.replay.still))
    ) {
      last = time;
      return;
    }
    if (time - last < (active ? 15 : 32)) return;
    if (reduced && mode === "home" && !dirty) return;
    const ratio = budget.sample(time - last, active);
    if (ratio) renderer.setPixelRatio(ratio);
    dirty = false;
    const dt = Math.min(0.08, (time - last) / 1000);
    last = time;
    const seconds = job ? Math.max(0, (time - job.start) / 1000) : 0;
    const cinematic = job && mode === "story";
    const story = mode === "story";
    const elapsed = Math.max(0, (time - since) / 1000);
    const u = cinematic ? phase(seconds) : Math.min(1, seconds / 0.95);
    const [hx, bx] = marks[story ? chapter : 0];
    const [nextH, nextB] = marks[Math.min(chapter + 1, 4)];
    const drive = smooth(seconds, 2.02, 3.48);

    const stagger = Math.sin(Math.PI * drive);
    const finish = story && (chapter === 4 || (chapter === 3 && job));
    const fall = chapter === 4 ? 1 : smooth(seconds, 2.23, 4.55);
    let t = reduced ? 0 : time * 0.001,
      n = job?.n ?? 0,
      p = Math.sin(Math.PI * u),
      strike = Math.max(0, 1 - Math.abs(u - 0.48) * 4),
      recoil = Math.max(0, Math.sin(((u - 0.48) * Math.PI) / 0.52));
    let scale = 1,
      distance = 2.95;
    for (let f of [hero, boss]) {
      let enemy = f === boss,
        s = enemy ? -1 : 1,
        a = enemy === (n === 4),
        size = scale * (enemy ? 1.19 : 1);
      f.root.scale.set(s * size, size, size);
      f.root.position.set(
        s *
          (-distance +
            (a ? p * (distance * 2 - 2.45 * scale) : -recoil * 0.4 * scale)),
        -1,
        a ? 0.4 * p : 0,
      );
      f.root.rotation.y =
        s * 0.13 * Math.sin(t * 1.4) + p * (n === 3 ? 1 : -1) * 0.33;
      f.body.rotation.y = 0.16 * Math.sin(t * 2) + strike * 0.56;
      f.root.position.y +=
        a && n === 2
          ? Math.sin(Math.PI * Math.min(1, u / 0.61)) ** 2 * 1.55
          : 0;
      f.body.rotation.z =
        -0.12 +
        0.03 * Math.sin(t * 3 + s) +
        (a ? -0.37 * strike : 0.45 * recoil);
      f.body.position.y = 0.93 + 0.03 * Math.sin(t * 3 + s);
      f.tail.rotation.y = 0.34 * Math.sin(t * 3);
      f.tail.rotation.z = 0.12 * Math.sin(t * 5);
      f.arm.rotation.z =
        (enemy ? -0.19 : 0.27) +
        (a
          ? (n === 1 ? -1 : 1) *
            (p * (n === 3 ? 0.42 : 1.35) - strike * (n === 3 ? 0.41 : 1.85))
          : n === 5
            ? p * 1.2
            : recoil);
    }

    hero.arm.rotation.x = boss.arm.rotation.x = boss.arm.rotation.y = 0;
    hero.arm.rotation.y = 0;
    hero.arm.position.x = boss.arm.position.x = 0.43;
    hero.arm.position.y = boss.arm.position.y = 0.59;
    contact.set(1.94, 1.04, 0.51);
    const defense = mode === "story" && (chapter === 0 || chapter === 2);
    const approach = smooth(elapsed, 0, 0.78);
    const push = T.MathUtils.smoothstep(seconds, 0, 3.9);
    const release = smooth(seconds, 3.65, 4.54);
    const bind = approach * (1 - release);
    if (story) {
      hero.root.position.x = hx;
      boss.root.position.x = bx;
    }
    if (job && n < 4 && !defense) {
      const sweep = T.MathUtils.smoothstep(u, 0.33, 0.63);
      const wind = p * (1 - 2 * sweep);
      hero.body.rotation.y =
        0.14 * Math.sin(t * 2) + wind * [0.76, -0.45, 0.21, 1.1][n];
      hero.arm.rotation.z =
        0.27 +
        p * [-0.04, -0.06, -0.47, 0.05][n] +
        wind * [0.54, -0.65, 1.64, 0.18][n];
      hero.arm.rotation.y = wind * [0.92, -1.12, 0.14, 1.18][n];
      hero.body.position.y -= n === 1 ? 0.34 * p * (1 - sweep) : 0;
      hero.arm.position.y += n === 2 ? 0.46 * wind : 0;
      hero.arm.position.x += n === 0 ? 0.32 * strike : 0;
      if (n === 3) {
        hero.root.rotation.y +=
          Math.PI * 2 * T.MathUtils.smoothstep(u, 0.02, 0.45);
        hero.root.position.z += 0.85 * Math.sin(u * Math.PI * 2);
      }
      if (n === 1) {
        boss.arm.rotation.z += 1.15 * p;
        boss.body.rotation.z -= 0.38 * p;
        boss.root.position.z -= 0.75 * p;
      } else if (n === 3) {
        boss.arm.rotation.z += 1.7 * p - 2.5 * recoil;
        boss.root.position.x += 1.55 * recoil;
        boss.body.rotation.z += 0.74 * recoil;
        boss.body.position.y -= 0.55 * recoil;
        hero.root.position.x += 0.75 * recoil;
      } else if (n === 2) {
        boss.arm.rotation.z += 1.65 * p;
        boss.body.position.y -= 0.4 * p;
      } else boss.arm.rotation.z += 0.54 * p;
      boss.body.rotation.y -= 0.68 * recoil;
      if (story) {
        const close = smooth(seconds, 0, 1.93);
        const follow = smooth(seconds, 2.13, 4.88);
        hero.root.position.x = mix(mix(hx, bx - 2.65, close), nextH, follow);
        boss.root.position.x =
          mix(bx, nextB, drive) + stagger * (n === 3 ? 0.46 : 0.16);
        boss.root.position.y += 0.12 * stagger;
        boss.body.rotation.z += 0.32 * stagger;
        hero.root.position.z =
          0.16 * p + (n === 3 ? 0.62 * Math.sin(2 * Math.PI * u) : 0);
        contact.set(bx - 1.26, n === 1 ? 0.85 : 1.08, 0.28);
      }
    } else if (mode === "story" && !job) {
      boss.arm.rotation.z += 0.26 + 0.19 * Math.sin(t * 2);
      boss.body.rotation.z += 0.09 * Math.sin(t * 3);
    }
    if (defense) {
      const low = chapter === 2;
      const start = low ? 2.16 : -0.78;
      const center =
        start + (low ? 1.03 : 1.45) * push + 0.018 * Math.sin(t * 16);
      const opening = Math.sin(approach * Math.PI);
      const shove = smooth(seconds, 3.65, 4.32);
      const brace =
        smooth(seconds, 3.02, 3.56) * (1 - smooth(seconds, 3.56, 3.83));
      hero.body.position.y -= brace * 0.14;
      boss.body.position.y -= brace * 0.11;
      const step = Math.sin(Math.PI * shove);
      const advance = smooth(seconds, 3.84, 5.49);
      hero.root.position.set(
        mix(mix(hx, center - 1.27, approach), nextH, advance),
        -1,
        low ? -0.55 * bind : 0,
      );
      boss.root.position.set(
        mix(mix(bx, center + 1.27, approach), nextB, shove) + 0.23 * step,
        -1 + 0.12 * step,
        low ? 0.4 * bind : 0,
      );
      hero.body.rotation.z = (-0.14 - 0.28 * push) * bind;
      boss.body.rotation.z =
        (-0.44 + 0.59 * push) * bind + 0.48 * step - 0.12 * release;
      hero.body.position.y -= low ? 0.38 * bind : 0;
      boss.body.position.y -= low ? 0.24 * bind : 0;
      hero.root.rotation.y = low ? -0.42 * bind : 0;
      boss.root.rotation.y = low ? 0.53 * bind : 0;
      hero.body.rotation.y = low ? -push * bind : 0;
      boss.body.rotation.y = low ? push * bind : 0;
      hero.arm.rotation.set(0, 0, 0.27 + bind * push);
      boss.arm.rotation.set(
        0,
        low ? opening * 1.7 : 0,
        -0.19 + opening * (low ? -0.4 : 2.2) + push * bind * 1.4,
      );
      contact.set(
        center,
        (low ? 0.41 : 1.21) + 0.26 * push + 0.035 * Math.sin(t * 12),
        0.41,
      );
    }
    if (story && chapter < 4) {
      const ready = defense
        ? 1 - approach + release
        : 1 - smooth(seconds, 0, 0.45) + smooth(seconds, 4.85, 5.49);
      boss.arm.rotation.z = mix(
        boss.arm.rotation.z,
        0.14 + 0.09 * Math.sin(t * 2),
        ready,
      );
      hero.body.rotation.z = mix(hero.body.rotation.z, -0.12, ready);
      boss.body.rotation.z = mix(boss.body.rotation.z, -0.12, ready);
    }
    if (cinematic && !defense) {
      const windup =
        smooth(seconds, 0.19, 1.52) * (1 - smooth(seconds, 1.52, 2.02));
      const through =
        smooth(seconds, 2.02, 2.58) * (1 - smooth(seconds, 2.58, 4.85));
      if (n === 3) {
        hero.body.position.y -= 0.32 * windup + 0.18 * through;
        hero.arm.rotation.z += 1.36 * windup - 0.52 * through;
        hero.body.rotation.z += 0.27 * windup - 0.34 * through;
        hero.arm.rotation.y -= 0.68 * through;
        hero.root.position.z += 0.5 * through;
        boss.arm.rotation.z -= 1.12 * through;
      } else {
        hero.root.position.y +=
          0.33 * Math.sin(Math.PI * smooth(seconds, 1.42, 2.72));
        hero.arm.rotation.z += 0.56 * through;
      }
    }
    // Stage each exchange around a distinct silhouette and rhythm.
    let jump = 0,
      wardenJump = 0,
      heroArc = 0,
      bossArc = 0;
    let secondLock = 0;
    if (defense) {
      const turn = pulse(seconds, 0.08, 1.48, 3.56);
      const rebound = pulse(seconds, 3.61, 4.04, 5.24);
      const entry = pulse(elapsed, 0, 0.36, 0.74);
      if (chapter === 0) {
        // Overhead arrival, buckling knees, then a high release.
        wardenJump = Math.max(0, 4 * (elapsed / 0.69) * (1 - elapsed / 0.69));
        boss.root.position.y += wardenJump * 1.03;
        boss.arm.rotation.z += entry * 0.98 + rebound * 1.24;
        hero.body.position.y -= 0.24 * pulse(elapsed, 0.5, 0.74, 1.23);
        hero.body.rotation.y -= 0.54 * turn;
        contact.y += 0.42 * turn;
        hero.arm.rotation.z += 1.2 * rebound;
        boss.body.rotation.y += 0.91 * rebound;
        boss.root.position.z -= 0.54 * rebound;
      } else {
        // Low sidestep into a turning bind. Carry both actors around the pivot.
        const orbit = 1.03 * turn;
        const slide = Math.sin(orbit) * 1.18;
        const inset = 1.18 * (1 - Math.cos(orbit));
        hero.root.position.x += inset;
        boss.root.position.x -= inset;
        hero.root.position.z += slide + 0.7 * entry;
        boss.root.position.z -= slide;
        hero.root.rotation.y += orbit;
        boss.root.rotation.y += orbit;
        hero.body.position.y += 0.27 * turn;
        contact.y += 0.74 * turn;
        contact.z += 0.26 * turn;
        boss.arm.rotation.y -= 1.3 * entry;
        // Break the bind, wind up, then cut across as the paper stars arrive.
        const draw = pulse(seconds, 2.32, 3.02, 3.61);
        hero.body.rotation.y -= 0.78 * draw;
        hero.arm.rotation.z += 1.58 * draw;
        hero.arm.rotation.y -= 1.65 * rebound;
        hero.body.rotation.z -= 0.31 * rebound;
        if (job && seconds > 3.16 && !job.swung) {
          job.swung = true;
          cueSound("swing");
        }
        hero.body.rotation.y -= 0.75 * rebound;
        boss.root.position.y += 0.35 * rebound;
        boss.body.rotation.z += 0.49 * rebound;
      }
      bossArc = pulse(elapsed, 0.14, 0.59, 0.94) + 0.62 * rebound;
      heroArc = pulse(seconds, 3.58, 4.03, 4.66);
    } else if (cinematic && n === 1) {
      // A quick return cut interrupts the slow rising arc.
      const reverse = pulse(seconds, 2.27, 2.72, 3.16);
      const follow = pulse(seconds, 3.16, 3.56, 4.94);
      hero.root.position.x += 1.08 * pulse(seconds, 2.45, 3.16, 4.33);
      hero.arm.rotation.y += 1.68 * reverse - 1.35 * follow;
      hero.arm.rotation.z -= 1.28 * follow;
      hero.body.rotation.y += 0.96 * reverse - 0.84 * follow;
      hero.body.position.y -= 0.24 * follow;
      boss.body.rotation.z += 0.39 * follow;
      boss.arm.rotation.z -= 1.83 * reverse;
      boss.root.position.z += 0.6 * reverse;
      secondLock = 1 - smooth(Math.abs(seconds - 3.16), 0.045, 0.26);
      if (secondLock > 0)
        contact.set(
          (hero.root.position.x + boss.root.position.x) / 2,
          1.08,
          0.14,
        );
      if (seconds >= 2.75 && !job.returning) {
        job.returning = true;
        cueSound("swing");
      }
      if (seconds >= 3.16 && !job.returned) {
        job.returned = true;
        secondLock = 1;
        flashTime = time;
        cueSound("hit");
      }
      heroArc = pulse(seconds, 2.49, 3.16, 3.93);
      bossArc = 0.65 * reverse;
    } else if (cinematic && n === 3) {
      // Compress, vault through a half-turn, then land in a long low stance.
      const flight = Math.min(1, Math.max(0, (seconds - 0.75) / 1.49));
      jump = 4 * flight * (1 - flight);
      const land = pulse(seconds, 2.16, 2.36, 3.1);
      hero.root.position.y += jump * 1.48;
      hero.body.position.y -= 0.29 * land;
      hero.body.rotation.z += 0.37 * jump - 0.32 * land;
      hero.arm.rotation.z += 0.49 * jump;
      hero.root.rotation.y +=
        2 * Math.PI * (smooth(seconds, 0.71, 1.87) - smooth(u, 0.02, 0.45));
      boss.body.rotation.z += 0.31 * jump;
      boss.arm.rotation.z += 0.71 * jump;
      heroArc = pulse(seconds, 0.69, 1.51, 2.25);
    }
    if (finish) {
      boss.body.position.y = mix(boss.body.position.y, 0.31, fall);
      boss.body.rotation.z = mix(boss.body.rotation.z, -0.9, fall);
      boss.arm.rotation.z = mix(boss.arm.rotation.z, 0.76, fall);
    }
    const showcase = story && chapter === 2;
    const hop = smooth(elapsed, 0.79, 1.52);
    const retreat = showcase ? hop * (1 - smooth(seconds, 1.07, 2.24)) : 0;
    let paperHit;
    if (showcase) {
      const air = 4 * hop * (1 - hop);
      jump = air;
      hero.root.position.x -= 1.63 * retreat;
      hero.root.position.y += 0.81 * air;
      hero.root.position.z = mix(hero.root.position.z, 0, retreat);
      hero.root.rotation.y = mix(hero.root.rotation.y, -0.52, retreat);
      hero.body.rotation.y *= 1 - retreat;
      hero.body.position.y +=
        0.32 * retreat - 0.21 * pulse(elapsed, 1.37, 1.54, 1.94);
      hero.body.rotation.z = mix(hero.body.rotation.z, -0.04, retreat);
      hero.arm.rotation.z = mix(hero.arm.rotation.z, -0.37, retreat);
      hero.arm.rotation.y -= 0.98 * retreat;
      hero.body.rotation.y += 0.19 * retreat;
      boss.root.position.x += 0.64 * retreat;
      boss.root.position.z -= 1.43 * retreat;
      boss.body.rotation.z += 0.32 * retreat;
      for (const [index, hit] of strikes.entries()) {
        const reaction = pulse(
          seconds,
          hit.time,
          hit.time + 0.09,
          hit.time + 0.33,
        );
        boss.body.rotation.z += 0.18 * reaction;
        boss.body.rotation.y += (index % 2 ? -0.34 : 0.34) * reaction;
        if (job && seconds >= hit.time && index === (job.impacts ?? 0)) {
          job.impacts = index + 1;
          paperHit = hit;
          flashTime = time;
          cueSound("paper", index);
        }
      }
    }
    // Lock both animated blades to the point used by sparks and audio.
    const crossing = job && u >= 0.48 && job.hit;
    const weight =
      secondLock ||
      (defense
        ? (1 - retreat) *
          smooth(bind, 0.52, 0.98) *
          (chapter === 2 ? 1 - pulse(seconds, 2.32, 3.02, 3.61) : 1)
        : crossing
          ? 1
          : 1 - smooth(Math.abs(u - 0.48), 0.006, 0.068));
    if (weight > 0) {
      lockPose(hero, contact, weight);
      lockPose(boss, contact, weight);
    }
    if (defense && !opened && elapsed >= 0.18) {
      opened = true;
      cueSound("swing");
    }
    if (
      defense &&
      !locked &&
      approach >= 0.98 &&
      seconds < 3.65 &&
      (!showcase || !openedLock)
    ) {
      openedLock = true;
      locked = true;
      flashTime = time;
      cueSound("lock");
    }
    if (job && defense && !job.pushed && seconds >= 3.61) {
      job.pushed = true;
      flashTime = time;
      cueSound("push");
    }
    if (locked && (release > 0.02 || (showcase && elapsed >= 1.03))) {
      locked = false;
      cueSound("release");
    }
    if (cinematic && !defense && !job.swung && seconds >= 1.56) {
      job.swung = true;
      cueSound("swing");
    }
    if (crossing) {
      if (!defense) flashTime = time;
      job.hit();
      job.hit = null;
    }
    let frame;
    if (fight) {
      const playback = fight.replay.advance(dt);
      frame = playback || fight;
      if (!fight.paused) fight.step(playback ? 0 : dt);
      if (playback?.seeked) {
        flashTime = -Infinity;
        trail(time, 0);
        wardenTrail(time, 0);
        hero.previousX = frame.player.x;
        boss.previousX = frame.enemy.x;
      }
      if (playback?.impact)
        cueSound(playback.impact.kind === "parry" ? "lock" : "hit", 0);
      const spacing = frame.enemy.x - frame.player.x;
      heroArc = animateFighter(
        hero,
        frame.player,
        dt,
        t,
        reduced,
        spacing,
        playback?.seeked,
      );
      bossArc = animateFighter(
        boss,
        frame.enemy,
        dt,
        t,
        reduced,
        spacing,
        playback?.seeked,
      );
      jump = frame.player.y * 0.7;
      wardenJump = frame.enemy.y * 0.7;
      if (mode === "versus") boss.root.scale.set(-1, 1, 1);
      if (frame.impact) {
        flashTime = time;
        hitKind = frame.impact.kind;
        contact.set(frame.impact.x, frame.impact.y, 0.4);
      }
      // During a clash, hold the contact pose at the actual spark position
      // before blending the arms into the two recoil poses.
      if (hitKind === "clash" && time - flashTime < 190) {
        const bind = 1 - smooth(time - flashTime, 78, 190);
        const point = frame.impact ? contact : flash.position;
        lockPose(hero, point, bind);
        lockPose(boss, point, bind);
      }
    }
    // Advance alternating feet by distance travelled, including backward recovery.
    for (const f of [hero, boss]) {
      const dx = f.root.position.x - f.previousX;
      f.previousX = f.root.position.x;
      if ((story || fight) && !reduced && Math.abs(dx) < 1) {
        f.stride += dx * (f === hero ? 1 : -1) * 4.4;
        f.motion = mix(
          f.motion,
          Math.min(1, Math.abs(dx) / Math.max(0.001, dt * 1.2)),
          1 - Math.exp(-dt * 14),
        );
      } else f.motion = 0;
      const opponent = f === hero ? boss : hero;
      poseLimbs(
        f,
        f === hero ? jump : wardenJump,
        story || fight ? opponent : null,
      );
    }
    shadows(night);
    flutter(t, hero.motion);
    const mobile = cam.aspect < 0.85;
    const age = reduced ? 0 : (time - since) * 0.001;

    const drift = Math.sin(age * 0.46);
    let angle = mode === "home" ? -0.77 + 0.14 * drift : -1.04 + 0.12 * drift;
    let range = Math.max(10, 10 / cam.aspect),
      height = 2.7,
      aim = 1.08,
      focus = 0;
    if (mobile) {
      angle = -1.07 + 0.05 * drift;
      range = Math.max(
        13.6 + 1.2 * (1 - smooth(innerHeight, 610, 770)),
        6.3 / cam.aspect,
      );
      focus = -0.45;
      height = 3.04;
      aim = 0.27 + 0.31 * smooth(innerHeight, 650, 940);
    }
    if (mode === "home" && !mobile && innerHeight <= 640) {
      // Leave the center of the bridge clear for the compact project paper.
      angle += 0.16;
      range += 0.44;
    }
    if (mode === "home" && !reduced) {
      angle += pointer.x * (mobile ? 0.055 : 0.12);
      height += pointer.y * 0.42;
    }
    if (job && !reduced) {
      angle += p * [0.86, 0.5, 1.24, 0.66, 0.32, 0.42][n];
      range -= p * (range - (mobile ? Math.max(9, 5 / cam.aspect) : 6.6));
      height += p * [-0.9, 1.2, 2.3, -1.6, 0, 0.4][n];
      focus = focus * (1 - p) + p * (n === 4 ? -1 : 1) * 1.65;
      aim += n === 2 ? p * 0.63 : 0;
    }

    if (story) {
      const separation = boss.root.position.x - hero.root.position.x;
      focus = (boss.root.position.x + hero.root.position.x) / 2;
      const travel = defense ? push : smooth(seconds, 0, 4.96);
      const pan = [-0.54, 0.58, 0.59, -0.8, 0.38];
      angle = mix(pan[chapter], pan[Math.min(4, chapter + 1)], travel);
      if (chapter === 1) angle -= 1.16 * Math.sin(Math.PI * travel);
      if (!reduced) angle += 0.055 * Math.sin(t * 0.92);
      else angle = -0.45;
      range = mobile
        ? Math.max(8, (separation + 1.95) / (cam.aspect * 0.74))
        : 5.9 + 0.77 * (separation - 2);
      if (!reduced) range -= 0.44 * Math.sin(Math.PI * travel);
      height = mix(
        1.65,
        3.1,
        chapter === 2
          ? approach * (1 - release)
          : chapter === 1
            ? Math.sin(Math.PI * travel)
            : 0,
      );
      aim = chapter === 2 ? 0.48 : 0.78;
    }
    if (cinematic && !reduced) {
      const dolly = Math.sin(Math.PI * smooth(seconds, 0.45, 3.94));
      const finale = n === 3;
      if (!defense) {
        height -= (finale ? 1.28 : 0.64) * dolly;
        angle += (finale ? 0.32 : -0.18) * dolly;
        range -= (mobile ? 0.42 : 1.06) * dolly;
      } else {
        range -=
          (mobile ? 0.28 : 0.68) *
          smooth(seconds, 2.1, 3.58) *
          (1 - smooth(seconds, 3.58, 4.53));
      }
    }
    const arc =
      cinematic && !defense && !reduced
        ? smooth(seconds, 1.3, 1.89) * (1 - smooth(seconds, 2.58, 3.25))
        : 0;
    if (!reduced) {
      aim += 0.83 * jump + 0.46 * wardenJump;
      height += 1.16 * jump + 0.66 * wardenJump;
      range += 0.87 * jump;
      if (defense && chapter === 2)
        angle += 0.74 * pulse(seconds, 0.08, 1.48, 3.56);
    }
    trail(time, reduced ? 0 : Math.max(arc, heroArc));
    wardenTrail(time, reduced ? 0 : bossArc);
    if (story && chapter === 2) {
      const reveal =
        smooth(elapsed, 0.74, 1.78) * (1 - smooth(seconds, 0.36, 1.57));
      focus = mix(focus, hero.root.position.x, reveal);
      angle = mix(angle, mobile ? 0.96 : 1.12, reveal);
      height = mix(height, 0.59, reveal);
      aim = mix(aim, mobile ? 0.66 : 0.48, reveal);
      range = mix(range, mobile ? 8.4 : 5.18, reveal);
    }
    let verticalFit = 0;
    if (fight) {
      const replaying = fight.replay.playing && !reduced;
      angle = replaying ? 0.33 : -0.08;
      focus = (frame.enemy.x + frame.player.x) / 2;
      const framing = duelFraming(
        mode === "versus",
        frame,
        cam.aspect,
        replaying ? 0.12 : hudBottom,
        replaying ? 0.86 : controlsTop,
      );
      range = framing.range;
      if (!fight.finished) verticalFit = framing.vertical;
      aim = framing.aim;
      const lift = Math.max(frame.player.y, frame.enemy.y);
      height = (replaying ? 1.04 : 1.7) + 0.25 * lift;
      if (!reduced && (!frame.player.hp || !frame.enemy.hp)) {
        angle = -0.42;
        height = 1.12;
        range *= 0.91;
      }
    }
    // Exponential damping keeps the orbit continuous even if input is delayed.
    const response =
      reduced || frame?.seeked ? 1 : 1 - Math.exp(-dt * (story ? 5 : 10));
    rig.angle = angle = mix(rig.angle, angle, response);
    // Zoom out fast enough to keep both participants on screen on a retreat.
    const fit = fight
      ? (frame.enemy.x - frame.player.x + 1.62) / (0.74 * cam.aspect)
      : 0;
    rig.range = range = Math.max(
      fit,
      verticalFit,
      mix(rig.range, range, response),
    );
    scene.fog.density = Math.min(0.046, 0.39 / range);
    rig.height = height = mix(rig.height, height, response);
    const focusLag = fight
      ? Math.max(
          0.02,
          (range * cam.aspect * 0.74 - (frame.enemy.x - frame.player.x + 1.5)) /
            2,
        )
      : Infinity;
    rig.focus = focus = T.MathUtils.clamp(
      mix(rig.focus, focus, response),
      focus - focusLag,
      focus + focusLag,
    );
    rig.aim = aim = mix(
      rig.aim,
      aim,
      fight ? Math.max(response, 1 - Math.exp(-dt * 18)) : response,
    );
    rig.roll = mix(
      rig.roll,
      cinematic && !reduced ? 0.048 * p * Math.sin(seconds * 1.2 + n) : 0,
      response,
    );
    const ageOfHit = (time - flashTime) / 1000;
    const impact = Math.max(0, 1 - ageOfHit / 0.17);
    if (ageOfHit === 0) flash.position.copy(contact);
    if (paperHit)
      flash.position
        .set(paperHit.x, paperHit.y, paperHit.z)
        .add(boss.root.position);
    flash.intensity = impact * (n === 3 ? 47 : job?.pushed ? 38 : 24);
    const counter = hitKind === "parry" || hitKind === "clash";
    const tint = counter ? 0x73edff : hitKind === "break" ? 0xff4922 : 0xffb041;
    if (reduced) flash.intensity *= 0.22;
    flash.color.setHex(tint);
    burst.visible = !reduced && impact > 0;
    if (burst.visible) {
      burst.position.copy(flash.position);
      burst.material.color.setHex(tint);
      burst.material.opacity = impact;
      burst.scale.set(3.5 * impact + 0.7, 1.9 * impact + 0.3, 1);
    }
    ring.visible =
      !reduced && ageOfHit < 0.25 && (counter || hitKind === "break");
    if (ring.visible) {
      ring.position.copy(flash.position);
      ring.material.color.setHex(tint);
      ring.material.opacity = (1 - ageOfHit * 4) ** 2;
      ring.scale.setScalar(0.14 + Math.sqrt(ageOfHit) * 3.6);
    }
    if (fight && !reduced && impact > 0) {
      const kick = Math.sin(ageOfHit * 52) * impact * impact;
      height += kick * 0.08;
      range -= impact * (counter ? 0.22 : 0.13);
    }
    cam.position.set(
      focus + Math.sin(angle) * range,
      height,
      Math.cos(angle) * range,
    );
    target.set(focus, aim, 0);
    cam.lookAt(target);
    cam.rotateZ(rig.roll);
    if (ring.visible) ring.quaternion.copy(cam.quaternion);
    if (
      showcase &&
      papers(hero.root, boss.root, elapsed, seconds) &&
      !papersReady &&
      openedLock
    ) {
      papersReady = true;
      cueSound("papersReady");
    }
    lightLanterns(cam, t);
    birds(age + 4, night, !reduced && mode === "home");
    bg.offset.x = (1 - bg.repeat.x) / 2 - angle * 0.038 * bg.repeat.x;
    bg.wrapS = T.MirroredRepeatWrapping;
    breeze(
      t,
      night,
      reduced ? Infinity : ageOfHit,
      flash.position,
      counter,
      n === 3,
      reduced ? null : frame,
    );
    renderer.render(scene, cam);
    if (!canvas.hasAttribute("data-live")) canvas.setAttribute("data-live", "");
    if (job && u === 1 && job.done) {
      const done = job.done;
      job.done = null;
      if (!story) job = null;
      done();
    }
  }
  renderer.setAnimationLoop(render);
  return {
    suspend(hidden) {
      if (hidden && suspendedAt === null) suspendedAt = performance.now();
      if (!hidden && suspendedAt !== null) {
        const delay = performance.now() - suspendedAt;
        since += delay;
        if (job) job.start += delay;
        flashTime += delay;
        suspendedAt = null;
        dirty = true;
      }
    },
    setNight(next) {
      if (night === next) return;
      if (
        !reduced &&
        !dirty &&
        canvas.hasAttribute("data-live") &&
        canvas.animate &&
        !suspendedAt
      ) {
        // Copy the current render once. Keep the active scene moving underneath.
        clearSky();
        const layer = document.createElement("canvas");
        layer.width = canvas.width;
        layer.height = canvas.height;
        const ctx = layer.getContext("2d");
        renderer.render(scene, cam);
        ctx.drawImage(canvas, 0, 0);
        layer.setAttribute("aria-hidden", "true");
        layer.style.opacity = "1";
        layer.style.pointerEvents = "none";
        canvas.after(layer);
        layer.animate(
          [
            { clipPath: "polygon(-25% 0,100% 0,100% 100%,0 100%)" },
            { clipPath: "polygon(100% 0,100% 0,100% 100%,125% 100%)" },
          ],
          {
            duration: 520,
            easing: "ease-in-out",
            fill: "forwards",
          },
        ).onfinish = () => {
          layer.remove();
          if (previousSky === layer) previousSky = null;
        };
        previousSky = layer;
      }
      night = next;
      dirty = true;
      const index = Number(night);
      skies[index] ??= landscape(night);
      bg.image = skies[index];
      bg.needsUpdate = true;
      ambient.color.setHex(night ? 0x97bbff : 0xffd2be);
      ambient.groundColor.setHex(night ? 0x48385e : 0x784963);
      key.color.setHex(night ? 0x92aaff : 0xffe3bf);
      light.color.setHex(night ? 0x80caff : 0xffc078);
      light.intensity = night ? 3.3 : 4;
      scene.fog.color.setHex(night ? 0x35598b : 0xd66b54);
    },
    setFightBounds(top, bottom) {
      hudBottom = top;
      controlsTop = bottom;
      dirty = true;
    },
    startFight(publish, local) {
      fight = duel(
        publish,
        (type, index, pan) => cueSound(type, index, pan),
        Math.random,
        local,
      );
      return fight;
    },
    stopFight() {
      fight = null;
    },
    play(n, hit, done) {
      job = { n, hit, done, start: performance.now() };
    },
    bound() {
      return locked;
    },
    direct(next, index, onSound) {
      dirty = true;
      cueSound = onSound;
      if (mode !== next) {
        clearSky();
        hitKind = "hit";
        flashTime = -Infinity;
      }
      if (mode !== next || index !== chapter) {
        since = performance.now();
        job = null;
        opened = false;
        openedLock = false;
        papersReady = false;
        locked = false;
      }
      if (index !== 2 || next !== "story") papers(null);
      mode = next;
      chapter = index;

      paused = mode === "fallback";
    },
    dispose() {
      preference.removeEventListener("change", changeMotion);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", track);
      document.removeEventListener("pointerleave", center);
      clearSky();
      renderer.setAnimationLoop(null);
      canvas.removeAttribute("data-live");
      // Shared materials and primitives must only be released once.
      const owned = new Set([bg, ...resources]);
      scene.traverse((o) => {
        if (o.isInstancedMesh) owned.add(o);
        if (o.geometry && !o.isSprite) owned.add(o.geometry);
        if (o.material) owned.add(o.material);
      });
      for (const resource of owned) resource.dispose();
      renderer.dispose();
    },
  };
}
