import { duel, animateFighter } from "./duel";
import { paperMotion, strikes } from "./paperMotion";
import { bladeTrail } from "./trail";
import * as T from "three";
function landscape() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d"),
    sky = g.createLinearGradient(0, 0, 0, 730);
  sky.addColorStop(0, "#922036");
  sky.addColorStop(0.55, "#fb5132");
  sky.addColorStop(1, "#ffbc65");
  g.fillStyle = sky;
  g.fillRect(0, 0, 2048, 1024);
  g.fillStyle = "#fff1b1";
  g.beginPath();
  g.arc(1024, 501, 156, 0, 7);
  g.fill();
  let r = Math.random;
  for (let i = 0; i < 150; i++) {
    g.fillStyle = "#ffe8aa35";
    g.fillRect(r() * 2048, 355 + r() * 300, r() * 310, r() * 3);
  }
  for (let j = 0; j < 4; j++) {
    g.fillStyle = ["#de5337", "#b03633", "#762033", "#40162a"][j];
    g.beginPath();
    g.moveTo(0, 1024);
    for (let x = 0; x <= 2048; x += 2) {
      let y =
        565 +
        j * 56 -
        Math.abs(x - 1024) * 0.23 +
        50 * Math.sin(x * 0.013 + j * 8) +
        17 * Math.sin(x * 0.044) +
        r() * 10;
      g.lineTo(x, y);
      if (j > 1 && r() < 0.25) {
        let h = r() * 50;
        g.fillRect(x, y - h, 2, h + 6);
        for (let k = 0; k < 7; k++)
          g.fillRect(x - k, y - h + (k * h) / 7, k * 2, 5);
      }
    }
    g.lineTo(2048, 1024);
    g.fill();
    if (j === 2) {
      g.save();
      g.translate(1530, 562);
      g.fillStyle = "#501528";
      g.fillRect(-2, -296, 4, 300);
      for (let k = 0; k < 5; k++) {
        g.fillRect(-37, -45, 74, 80);
        g.beginPath();
        g.moveTo(0, -96);
        g.quadraticCurveTo(66, -39, 99, -64);
        g.lineTo(70, -37);
        g.lineTo(-70, -37);
        g.lineTo(-99, -64);
        g.quadraticCurveTo(-66, -39, 0, -96);
        g.fill();
        g.translate(0, -48);
        g.scale(0.9, 0.97);
      }
      g.restore();
    }
  }
  for (let i = 0; i < 150000; i++) {
    g.fillStyle = r() < 0.5 ? "#34002015" : "#fff8cc19";
    g.fillRect(r() * 2048, r() * 740, 1.6, 1.6);
  }
  return c;
}
export function create(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(41, 1, 0.08, 90);
  const bg = new T.CanvasTexture(landscape());
  bg.colorSpace = T.SRGBColorSpace;
  scene.background = bg;
  let width;
  function resize() {
    width = (10 * innerWidth) / innerHeight;
    cam.aspect = width / 10;
    cam.updateProjectionMatrix();
    bg.repeat.x = Math.min(1, width / 20);
    bg.offset.x = (1 - bg.repeat.x) / 2;
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, 1800 / innerWidth));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  window.addEventListener("resize", resize);
  const dark = 0x140f1b,
    red = 0xf32c15,
    gold = 0xffac39,
    box = new T.BoxGeometry(),
    rock = new T.DodecahedronGeometry(0.5),
    cone = new T.ConeGeometry(0.5, 1, 9),
    mats = new Map();
  function group(parent, x = 0, y = 0, z = 0) {
    let a = new T.Group();
    parent.add(a);
    a.position.set(x, y, z);
    return a;
  }
  function part(parent, color, x, y, w, h, d, angle = 0, z = 0, geo = box) {
    if (!mats.has(color))
      mats.set(color, new T.MeshLambertMaterial({ color, flatShading: true }));
    let a = new T.Mesh(geo, mats.get(color));
    parent.add(a);
    a.position.set(x, y, z);
    a.scale.set(w, h, d);
    a.rotation.z = angle;
    return a;
  }
  scene.add(new T.HemisphereLight(0xffd2be, 0x784963, 1.6));
  let light = new T.DirectionalLight(0xffc078, 4);
  light.position.set(1, 4, -2);
  scene.add(light);

  scene.fog = new T.FogExp2(0xd66b54, 0.046);
  const key = new T.DirectionalLight(0xffe3bf, 1.75);
  key.position.set(3, 5, 5);
  scene.add(key);
  let ground = group(scene);
  const wood = 0x482128,
    lacquer = 0x981f14;
  for (let i = -32; i <= 32; i++) {
    part(
      ground,
      [0x633d36, 0x543132, 0x583836][(i + 33) % 3],
      i * 0.62,
      -1.1,
      0.608,
      0.2,
      7,
    );
    for (let z of [-2.7, 2.7])
      part(ground, dark, i * 0.62, -0.998, 0.055, 0.012, 0.055, 0, z);
  }
  for (let side of [-1, 1]) {
    let z = side * 3.4;
    for (let y of [-0.8, -0.25]) part(ground, wood, 0, y, 40, 0.12, 0.14, 0, z);
    for (let i = -6; i <= 6; i++) {
      let x = i * 3;
      part(ground, lacquer, x, -0.53, 0.21, 1.19, 0.21, 0, z);
      part(ground, gold, x, 0.055, 0.23, 0.07, 0.23, 0, z);
      if (i % 2 && (side < 0 || Math.abs(i) > 1)) {
        part(
          ground,
          0xffb441,
          x,
          0.43,
          0.38,
          0.68,
          0.38,
          0,
          z,
        ).material.emissive.setHex(0xff7722);
        part(ground, dark, x, 0.89, 0.94, 0.34, 0.94, 0, z, cone);
        for (let d of [-0.18, 0.18])
          part(
            ground,
            wood,
            x,
            0.43,
            0.4,
            0.036,
            0.4,
            0,
            z + d * 0.01,
          ).position.y += d;
      }
    }
    for (let k = 0; k < 3; k++) {
      if (side < 0) break;
      let x = 9 + k * 4;
      for (let j of [-1, 1]) {
        part(ground, lacquer, x, 2, 0.48, 6, 0.48, 0, j * 2.65);
        part(ground, dark, x, -0.25, 0.55, 1.5, 0.55, 0, j * 2.65);
      }
      part(ground, lacquer, x, 3.9, 0.37, 0.32, 8);
      part(ground, lacquer, x, 4.95, 0.58, 0.52, 9);
      part(ground, dark, x, 5.31, 0.85, 0.23, 9.6);
      part(ground, gold, x, 4.38, 0.64, 1, 0.75);
    }
    // Keep the positive-Z camera corridor clear on portrait screens.
    if (side > 0) continue;
    for (let i = 0; i < 56; i++) {
      let x = Math.random() * 50 - 25,
        z = side * (9 + Math.random() * 15),
        h = 3 + Math.random() * 10;
      part(ground, wood, x, -2, 0.4, h, 0.4, 0, z);
      for (let j = 0; j < 4; j++)
        part(
          ground,
          i % 4 ? 0x271724 : 0x90201b,
          x,
          -3 + h * 0.44 + j * 1.1,
          4 - j * 0.68,
          4,
          4 - j * 0.68,
          0,
          z,
          cone,
        );
    }
  }
  // Batch stationary scenery by shared material and geometry.
  const batches = new Map();
  for (const mesh of ground.children) {
    const id = mesh.geometry.id + "-" + mesh.material.id;
    if (!batches.has(id)) batches.set(id, []);
    batches.get(id).push(mesh);
  }
  ground.clear();
  for (const meshes of batches.values()) {
    const first = meshes[0],
      batch = new T.InstancedMesh(
        first.geometry,
        first.material,
        meshes.length,
      );
    meshes.forEach((mesh, i) => {
      mesh.updateMatrix();
      batch.setMatrixAt(i, mesh.matrix);
    });
    ground.add(batch);
  }
  function fighter(enemy) {
    let root = group(scene),
      body = group(root, 0, 0.93),
      cloth = enemy ? 0x741b21 : 0x293044;
    const legs = [];
    for (let s of [-1, 1]) {
      const leg = group(root, 0, 0.94);
      legs.push(leg);
      part(leg, dark, s * 0.29, -0.43, 0.31, 1, 0.35, s * 0.45);
      part(leg, cloth, s * 0.23, -0.21, 0.5, 0.72, 0.55, s * 0.45, 0, rock);
      part(leg, dark, s * 0.49, -0.85, 0.46, 0.18, 0.36);
      part(body, cloth, s * 0.23, 0.05, 0.48, 0.77, 0.65, s * 0.42);
    }
    part(body, cloth, 0, 0.58, 0.78, 1.16, 0.76, 0, 0, rock);
    part(body, dark, 0, 0.29, 0.69, 0.19, 0.65);
    part(body, dark, 0.09, 1.28, 0.55, 0.65, 0.58, 0, 0, rock);
    part(
      body,
      enemy ? red : gold,
      0.27,
      1.32,
      enemy ? 0.24 : 0.04,
      0.045,
      0.48,
      0.12,
    );
    let tail = group(body, -0.12, 1.04);
    if (enemy) {
      for (let s of [-1, 1]) {
        part(
          body,
          gold,
          0.09 + s * 0.29,
          1.68,
          0.22,
          0.76,
          0.24,
          -s * 0.54,
          0,
          cone,
        );
        for (let k = 0; k < 3; k++)
          part(
            body,
            k === 2 ? gold : dark,
            s * (0.38 + k * 0.046),
            0.98 - k * 0.12,
            0.47,
            0.12,
            0.8,
            -s * 0.24,
          );
      }
      part(body, dark, 0.06, 1.56, 0.85, 0.38, 0.85, 0, 0, cone);
    } else {
      part(body, 0x352028, 0.12, 1.73, 1.57, 0.46, 1.57, 0, 0, cone);
      part(body, red, 0, 1.04, 0.76, 0.21, 0.68);
      for (let k = 0; k < 6; k++)
        part(
          tail,
          red,
          -0.23 - k * 0.32,
          0.12 * Math.sin(k),
          0.4,
          0.21 - k * 0.021,
          0.12,
          -0.34 * Math.cos(k),
        );
    }
    part(body, dark, 0.18, 0.77, 0.32, 0.69, 0.4, 0.83, 0.35);
    let arm = group(body, 0.43, 0.59, 0.39);
    part(arm, cloth, 0.14, 0, 0.55, 0.23, 0.28);
    part(arm, gold, 0.42, 0, 0.08, 0.38, 0.24);
    part(arm, enemy ? gold : 0xffffff, 1.21, 0, 1.55, 0.07, 0.09);
    part(arm, dark, 0.32, 0, 0.22, 0.25, 0.3);

    const shadow = new T.Mesh(
      new T.CircleGeometry(1, 28),
      new T.MeshBasicMaterial({
        color: 0x100b15,
        transparent: true,
        opacity: 0.58,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1.06, 0.52, 1);
    scene.add(shadow);
    part(body, cloth, 0.04, 0.68, 0.35, 0.86, 0.4, 0.28, -0.38);
    part(body, dark, 0.22, 0.36, 0.34, 0.27, 0.35, 0, -0.38);
    for (let k = 0; k < 4; k++) {
      part(
        body,
        enemy ? gold : 0x987147,
        0,
        0.36 + k * 0.115,
        0.71,
        0.032,
        0.69,
      );
      part(
        body,
        enemy ? dark : 0x393648,
        -0.04,
        0.05 - k * 0.09,
        0.81 + k * 0.075,
        0.1,
        0.78,
      );
    }
    if (!enemy) {
      for (let k = 0; k < 16; k++) {
        let a = (k * Math.PI) / 8;
        part(
          body,
          0xae743c,
          0.12 + 0.36 * Math.cos(a),
          1.74,
          0.022,
          0.022,
          0.8,
          0,
          0.36 * Math.sin(a),
        ).rotation.set(0.54, Math.PI / 2 - a, 0, "YXZ");
      }
      part(body, 0x321d21, 0.27, 1.21, 0.28, 0.2, 0.47);
      for (let side of [-1, 1]) {
        part(
          body,
          0xffd996,
          0.392,
          1.326,
          0.034,
          0.037,
          0.126,
          0,
          side * 0.123,
        ).material.emissive.setHex(0xf98929);
        part(
          body,
          dark,
          0.38,
          1.392,
          0.06,
          0.056,
          0.224,
          0,
          side * 0.12,
        ).rotation.x = -side * 0.2;
      }
      part(body, red, -0.34, 0.28, 0.26, 0.27, 0.38, 0.3);
    }
    part(
      arm,
      0xe7faff,
      1.21,
      -0.035,
      1.56,
      0.025,
      0.099,
    ).material.emissive.setHex(0x91bedc);
    return {
      root,
      body,
      arm,
      tail,
      shadow,
      legs,
      previousX: 0,
      stride: 0,
      motion: 0,
    };
  }
  let hero = fighter(false),
    boss = fighter(true);
  const trail = bladeTrail(scene, hero.arm);
  const wardenTrail = bladeTrail(scene, boss.arm);
  const pulse = (t, start, peak, end) =>
    smooth(t, start, peak) * (1 - smooth(t, peak, end));
  let leaves = new T.InstancedMesh(
      box,
      new T.MeshBasicMaterial({ color: red }),
      85,
    ),
    dummy = new T.Object3D();
  scene.add(leaves);
  const spark = new T.Color(0xffe099),
    ember = new T.Color(red);
  leaves.material.color.set(0xffffff);
  for (let i = 0; i < 85; i++) leaves.setColorAt(i, ember);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const papers = paperMotion(cam, reduced);
  let mode = "home",
    chapter = 0,
    since = 0;
  const flash = new T.PointLight(0xff8833, 0, 5);
  scene.add(flash);
  const target = new T.Vector3();
  const contact = new T.Vector3(1.94, 1.04, 0.51);
  const axis = new T.Vector3(1, 0, 0),
    local = new T.Vector3(),
    pose = new T.Quaternion();
  let job,
    paused = false,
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
  let fight;
  let cueSound,
    openedLock = false,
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
    if (paused || time - last < (job || fight ? 15 : 32)) return;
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
    hero.arm.position.x = 0.43;
    hero.arm.position.y = 0.59;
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
        wind * [0.54, -1.48, 1.64, 0.18][n];
      hero.arm.rotation.y = wind * [0.92, -0.23, 0.14, 1.18][n];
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
        hero.arm.rotation.z += 1.36 * windup - 0.98 * through;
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
      hero.arm.rotation.z -= 1.55 * follow;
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
      boss.arm.rotation.z = mix(boss.arm.rotation.z, -0.45, fall);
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
    if (weight > 0)
      for (const f of [hero, boss]) {
        f.body
          .worldToLocal(local.copy(contact))
          .sub(f.arm.position)
          .normalize();
        f.arm.quaternion.slerp(pose.setFromUnitVectors(axis, local), weight);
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
    if (fight) {
      fight.step(dt);
      heroArc = animateFighter(hero, fight.player);
      bossArc = animateFighter(boss, fight.enemy);
      jump = fight.player.y * 0.7;
      if (fight.impact) {
        flashTime = time;
        contact.set(fight.impact.x, fight.impact.y, 0.4);
      }
    }
    for (const f of [hero, boss])
      f.shadow.position.set(f.root.position.x, -0.984, f.root.position.z);

    // Advance alternating feet by distance travelled, including backward recovery.
    for (const f of [hero, boss]) {
      const dx = f.root.position.x - f.previousX;
      f.previousX = f.root.position.x;
      if ((story || fight) && !reduced && Math.abs(dx) < 1) {
        f.stride += dx * 5.3;
        f.motion = mix(
          f.motion,
          Math.min(1, Math.abs(dx) / Math.max(0.001, dt * 1.2)),
          1 - Math.exp(-dt * 14),
        );
      } else f.motion = 0;
      for (let j = 0; j < 2; j++) {
        const phase = f.stride + j * Math.PI;
        const leg = f.legs[j];
        const tuck = f === hero ? jump : wardenJump;
        leg.rotation.z =
          0.24 * Math.sin(phase) * f.motion + tuck * (j ? 0.58 : -0.79);
        leg.position.y =
          0.94 +
          0.105 * Math.max(0, Math.cos(phase)) * f.motion -
          (j ? 1 : -1) * 0.49 * Math.sin(leg.rotation.z);
      }
    }
    const mobile = cam.aspect < 0.85;
    const age = reduced ? 0 : (time - since) * 0.001;

    const drift = Math.sin(age * 0.46);
    let angle = mode === "home" ? -0.77 + 0.14 * drift : -1.04 + 0.12 * drift;
    let range = Math.max(10, 10 / cam.aspect),
      height = 2.7,
      aim = 0.93,
      focus = 0;
    if (mobile) {
      angle = -1.17 + 0.05 * drift;
      range = Math.max(11.5, 5.7 / cam.aspect);
      focus = -0.45;
      height = 3.6;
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
    if (fight) {
      const gap = fight.enemy.x - fight.player.x;
      angle = -0.08;
      focus = (fight.enemy.x + fight.player.x) / 2;
      range = Math.max(8.2, (gap + 2.95) / (0.72 * cam.aspect));
      aim = mobile ? -0.01 : 0.65;
      height = 1.7;
    }
    // Exponential damping keeps the orbit continuous even if input is delayed.
    const response = 1 - Math.exp(-dt * (story ? 5 : 10));
    rig.angle = angle = mix(rig.angle, angle, response);
    rig.range = range = mix(rig.range, range, response);
    rig.height = height = mix(rig.height, height, response);
    rig.focus = focus = mix(rig.focus, focus, response);
    rig.aim = aim = mix(rig.aim, aim, response);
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
    cam.position.set(
      focus + Math.sin(angle) * range,
      height,
      Math.cos(angle) * range,
    );
    target.set(focus, aim, 0);
    cam.lookAt(target);
    cam.rotateZ(rig.roll);
    if (story && chapter === 2) papers(hero.root, boss.root, elapsed, seconds);
    bg.offset.x = (1 - bg.repeat.x) / 2 - angle * 0.14;
    bg.wrapS = T.MirroredRepeatWrapping;
    for (let i = 0; i < 85; i++) {
      if (i < 30 && ageOfHit < 0.54) {
        const h = Math.sqrt(ageOfHit) * (n === 3 ? 5 : 3);
        dummy.position.set(
          flash.position.x + Math.sin(i * 8) * h,
          flash.position.y + Math.cos(i * 8) * h - h * h * 0.2,
          flash.position.z + Math.sin(i) * h,
        );
        dummy.scale.set(0.19, 0.035, 0.03);
        dummy.rotation.set(0, 0, i * 8);
      } else {
        dummy.position.set(
          ((t * (1 + (i % 3)) + i * 23) % 30) - 15,
          6 - ((t * 0.7 + i * 13) % 9),
          (i % 13) - 6,
        );
        dummy.rotation.set(i + t, i, t * 4 + i);
        dummy.scale.set(0.125, 0.045, 0.02);
      }
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
      if (i < 30) leaves.setColorAt(i, ageOfHit < 0.54 ? spark : ember);
    }
    leaves.instanceColor.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
    if (job && u === 1 && job.done) {
      const done = job.done;
      job.done = null;
      if (!story) job = null;
      done();
    }
  }
  renderer.setAnimationLoop(render);
  return {
    startFight(publish) {
      fight = duel(publish, (type, index) => cueSound(type, index));
      return fight;
    },
    stopFight() {
      fight = null;
    },
    input(key, down) {
      fight?.input(key, down);
    },
    play(n, hit, done) {
      job = { n, hit, done, start: performance.now() };
    },
    bound() {
      return locked;
    },
    direct(next, index, onSound) {
      cueSound = onSound;
      if (mode !== next || index !== chapter) {
        since = performance.now();
        job = null;
        opened = false;
        openedLock = false;
        locked = false;
      }
      if (index !== 2 || next !== "story") papers(null);
      mode = next;
      chapter = index;

      paused = mode === "quick" || mode === "fallback";
    },
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.dispose();
      });
      bg.dispose();
      renderer.dispose();
    },
  };
}
