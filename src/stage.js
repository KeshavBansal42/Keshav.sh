import * as T from "three";
import { makeFighter } from "./fighters";
import { glowTexture, lanternLight, timberTexture } from "./scenery";

// One tier of a cedar. Break up the rim with alternating drooping tips
// and gaps so adjacent instanced boughs do not read as stacked cones.
function cedarTier() {
  const positions = [];
  const rim = Array.from({ length: 22 }, (_, i) => {
    const angle = (i * Math.PI) / 11;
    const length = (i % 2 ? 0.25 : 0.49) * (1 + 0.15 * Math.sin(i * 11.38));
    return [
      length * Math.sin(angle),
      -0.5 * length + 0.048 * Math.cos(i * 1.7),
      length * Math.cos(angle),
    ];
  });
  const top = [0.036, 0.64, 0],
    bottom = [0, -0.154, 0];
  rim.forEach((v, i) => {
    const next = rim[(i + 1) % rim.length];
    positions.push(...top, ...v, ...next, ...bottom, ...next, ...v);
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Palette and primitives are shared within one arena, never between renderers.
export function buildStage(scene) {
  const dark = 0x140f1b,
    gold = 0xffac39,
    box = new T.BoxGeometry(),
    rock = new T.DodecahedronGeometry(0.5),
    eaves = new T.LatheGeometry(
      [
        new T.Vector2(0, 0.0),
        new T.Vector2(0.43, 0.0),
        new T.Vector2(0.488, 0.073),
        new T.Vector2(0.39, 0.068),
        new T.Vector2(0.22, 0.134),
        new T.Vector2(0.06, 0.25),
        new T.Vector2(0, 0.25),
      ],
      8,
    ),
    bough = cedarTier(),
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
  let ground = group(scene);
  const lanterns = [];
  const glow = glowTexture(),
    grain = timberTexture();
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
    ).material.map = grain;
    for (let z of [-2.7, 2.7])
      part(ground, dark, i * 0.62, -0.998, 0.055, 0.012, 0.055, 0, z);
  }
  {
    const z = -3.4;
    for (let y of [-0.8, -0.25]) part(ground, wood, 0, y, 40, 0.12, 0.14, 0, z);
    for (let i = -6; i <= 6; i++) {
      let x = i * 3;
      part(ground, lacquer, x, -0.53, 0.21, 1.19, 0.21, 0, z);
      part(ground, gold, x, 0.055, 0.23, 0.07, 0.23, 0, z);
      if (i % 2) {
        lanterns.push([x, z]);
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
        // Wooden glazing and flared roof match the pagoda in the valley.
        part(ground, dark, x, 0.749, 1, 1, 1, 0, z, eaves);
        part(ground, gold, x, 1.032, 0.1, 0.115, 0.1, 0, z);
        for (const y of [0.133, 0.712])
          part(ground, wood, x, y, 0.478, 0.083, 0.478, 0, z);
        for (const y of [0.245, 0.612])
          part(ground, wood, x, y, 0.403, 0.022, 0.403, 0, z);
        for (const a of [-0.185, 0.185])
          for (const b of [-0.185, 0.185])
            part(ground, dark, x + a, 0.42, 0.046, 0.643, 0.046, 0, z + b);
      }
    }
    // Reinforced bridge edge and gold caps on the gate posts.
    for (const side of [-1, 1]) {
      part(ground, wood, 0, -1.17, 40, 0.37, 0.22, 0, side * 3.46);
      part(ground, lacquer, 0, -1.02, 40, 0.06, 0.23, 0, side * 3.46);
      for (let i = -10; i <= 10; i++) {
        part(ground, dark, i * 1.86, -1.12, 0.14, 0.43, 0.26, 0, side * 3.46);
      }
    }
    // Long supports keep the bridge anchored when portrait framing opens up.
    for (let x = -18; x <= 18; x += 6) {
      for (const z of [-2.6, 2.6]) {
        part(ground, wood, x, -9, 0.52, 16, 0.5, 0, z);
        for (const dir of [-1, 1])
          part(
            ground,
            wood,
            x + dir * 1.24,
            -2.52,
            0.29,
            3.86,
            0.32,
            -dir * 0.74,
            z,
          );
        part(ground, dark, x, -1.49, 0.71, 0.27, 0.67, 0, z);
      }
      part(ground, dark, x, -1.35, 0.8, 0.32, 7);
    }
    for (let k = 0; k < 3; k++) {
      let x = 9 + k * 4;
      for (let j of [-1, 1]) {
        part(ground, lacquer, x, 2, 0.48, 6, 0.48, 0, j * 2.65);
        part(ground, dark, x, -0.25, 0.55, 1.5, 0.55, 0, j * 2.65);
        for (const y of [0.51, 3.61, 4.55])
          part(ground, gold, x, y, 0.55, 0.072, 0.55, 0, j * 2.65);
        part(ground, wood, x, 4.62, 0.64, 0.15, 1, 0, j * 2.65);
      }
      part(ground, lacquer, x, 3.9, 0.37, 0.32, 8);
      part(ground, lacquer, x, 4.95, 0.58, 0.52, 9);
      part(ground, dark, x, 5.31, 0.85, 0.23, 9.6);
      part(ground, gold, x, 4.38, 0.64, 1, 0.75);
    }
    // Keep the positive-Z camera corridor clear on portrait screens.
    for (let i = 0; i < 19; i++) {
      const x = -11 - ((i * 9.17) % 14),
        z = -9 - ((i * 5.74) % 15),
        h = 3 + ((i * 6.32) % 10);
      // Frame the valley, leaving a continuous sightline across the bridge.
      part(ground, wood, x, -5, 0.4, h + 6, 0.4, 0, z);
      const top = -1.15 + h * 0.46;
      if (i % 4) {
        for (let j = 0; j < 7; j++) {
          const w = 3.55 - j * 0.418;
          const needles = part(
            ground,
            0x201525,
            x,
            top - 4.64 + j * 0.82,
            w,
            2.14,
            w,
            0,
            z,
            bough,
          );
          needles.rotation.y = i * 3.82 + j * 1.47;
        }
      } else {
        // A second silhouette for the maples across the ravine.
        for (let j = 0; j < 8; j++) {
          const angle = j * 2.4,
            spread = (8 - j) * 0.269;
          const dx = spread * Math.cos(angle),
            dz = spread * Math.sin(angle);
          const branch = part(
            ground,
            wood,
            x + dx * 0.5,
            top + j * 0.31 - 2.79,
            0.158,
            2.6,
            0.155,
            0,
            z + dz * 0.5,
          );
          branch.rotation.set(dz * 0.46, 0, -dx * 0.46);
          part(
            ground,
            j < 3 ? 0x711929 : 0xb62714,
            x + dx,
            top + j * 0.31 - 1.85,
            3.2,
            1.25,
            2.87,
            dx * 0.1,
            z + dz,
            rock,
          );
        }
      }
    }
  }
  const lightLanterns = lanternLight(scene, lanterns, glow);
  const costume = new T.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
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
  const kit = { group, part, costume, rock };
  return {
    hero: makeFighter(scene, false, kit),
    boss: makeFighter(scene, true, kit),
    glow,
    lightLanterns,
    resources: [grain, glow, box, rock, eaves, bough, ...mats.values()],
  };
}
