import * as T from "three";

// Each rigid segment keeps a single vertex-coloured surface. Leave emissive
// accents separate so that their light survives the evening shadows.
export function bakeCostume(parent, material) {
  const rigid = parent.children.filter(
    (part) => part.isMesh && part.material.emissive.getHex() === 0,
  );
  if (rigid.length < 2) return;
  const positions = [],
    colors = [],
    point = new T.Vector3();
  for (const part of rigid) {
    const { index, attributes } = part.geometry;
    const { r, g, b } = part.material.color;
    part.updateMatrix();
    for (let i = 0; i < (index || attributes.position).count; i++) {
      point
        .fromBufferAttribute(attributes.position, index ? index.getX(i) : i)
        .applyMatrix4(part.matrix);
      positions.push(point.x, point.y, point.z);
      colors.push(r, g, b);
    }
    parent.remove(part);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  parent.add(new T.Mesh(geometry, material));
}

export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.18, "#ffffff99");
  gradient.addColorStop(0.53, "#ffffff32");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}

// Reuse a soft radial map for the pools on the planks and the light in the air.
export function lanternLight(scene, positions, map) {
  const geometry = new T.PlaneGeometry();
  const make = (color, opacity) =>
    new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({
        color,
        map,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
      positions.length,
    );
  const haze = make(0xff7b24, 0.55);
  const pools = make(0xff7526, 0.38);
  const marker = new T.Object3D();
  positions.forEach(([x, z], i) => {
    marker.position.set(x, -0.99, z * 0.89);
    marker.rotation.x = -Math.PI / 2;
    marker.scale.set(3.9, 3, 1);
    marker.updateMatrix();
    pools.setMatrixAt(i, marker.matrix);
  });
  scene.add(haze, pools);
  haze.frustumCulled = false;
  return (camera, t) => {
    positions.forEach(([x, z], i) => {
      marker.position.set(x, 0.43, z);
      marker.quaternion.copy(camera.quaternion);
      marker.translateZ(0.33);
      marker.scale.setScalar(
        2.55 + 0.08 * Math.sin(i + 4 * t) + 0.04 * Math.sin(i + 9 * t),
      );
      marker.updateMatrix();
      haze.setMatrixAt(i, marker.matrix);
    });
    haze.instanceMatrix.needsUpdate = true;
  };
}

export function timberTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f9ece3";
  ctx.fillRect(0, 0, 128, 1024);
  for (let i = 0; i < 380; i++) {
    const x = Math.random() * 128,
      y = Math.random() * 1350 - 326;
    ctx.strokeStyle = i % 3 ? "#57273018" : "#fff5e247";
    ctx.lineWidth = Math.random() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x - 4,
      y + 75,
      x + 4,
      y + 142,
      x,
      y + Math.random() * 345,
    );
    ctx.stroke();
  }
  ctx.fillStyle = "#ffdaa677";
  ctx.fillRect(0, 0, 2, 1024);
  ctx.fillStyle = "#34192188";
  ctx.fillRect(124, 0, 4, 1024);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A folded, tapered strip stays continuous as the wind travels down it.
export function scarf(tail) {
  const count = 24,
    n = count + 1;
  const positions = new T.BufferAttribute(new Float32Array(n * 9), 3);
  const indices = [],
    colors = [];
  for (let i = 0; i < n; i++) {
    const j = i * 3;
    if (i)
      indices.push(
        j - 3,
        j - 2,
        j,
        j,
        j - 2,
        j + 1,
        j - 2,
        j - 1,
        j + 1,
        j + 1,
        j - 1,
        j + 2,
      );
    colors.push(0.45, 0.006, 0.008, 0.9, 0.015, 0.004, 1, 0.057, 0.011);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", positions.setUsage(T.DynamicDrawUsage));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const cloth = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      flatShading: true,
    }),
  );
  cloth.frustumCulled = false;
  tail.add(cloth);
  return (t, speed) => {
    for (let i = 0; i < n; i++) {
      const v = i / count,
        wave = 4.3 * t - v * 6.6;
      const x = -v * 1.94,
        y =
          v *
          (0.165 +
            0.32 * speed +
            0.135 * Math.sin(wave) +
            0.072 * Math.sin(wave * 1.92));
      const z = v * 0.149 * Math.sin(3 * t - 4.1 * v),
        w = 0.124 - 0.076 * v;
      positions.setXYZ(i * 3, x, y - w, z);
      positions.setXYZ(i * 3 + 1, x + 0.177 * v ** 10, y, z + 0.038);
      positions.setXYZ(i * 3 + 2, x - 0.126 * v ** 6, y + w, z - 0.035);
    }
    positions.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

// Fold a maple silhouette along its midrib. A single mesh carries the whole gust.
export function wind(scene) {
  const edge = [
    [0, 0.5],
    [0.11, 0.2],
    [0.32, 0.32],
    [0.25, 0.06],
    [0.49, 0.12],
    [0.29, -0.12],
    [0.36, -0.23],
    [0.045, -0.2],
    [0.02, -0.48],
    [-0.02, -0.48],
    [-0.045, -0.2],
    [-0.36, -0.23],
    [-0.29, -0.12],
    [-0.49, 0.12],
    [-0.25, 0.06],
    [-0.32, 0.32],
    [-0.11, 0.2],
  ];
  const vertices = [],
    tints = [];
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i],
      b = edge[(i + 1) % edge.length];
    vertices.push(0, -0.1, 0.085, ...a, 0, ...b, 0);
    const lit = i < edge.length / 2 ? 1 : 0.72;
    tints.push(0.58, 0.31, 0.32, lit, lit, lit, lit, lit, lit);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  const leaves = 98,
    flakes = 185,
    perFootfall = 14;
  const foliage = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    leaves + perFootfall * 2,
  );
  const snow = new T.InstancedMesh(
    new T.OctahedronGeometry(0.5),
    new T.MeshBasicMaterial({ color: 0xe6f4ff }),
    flakes + perFootfall * 2,
  );
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.5),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    38,
  );
  const dummy = new T.Object3D();
  const palette = [0xcc1912, 0xff5522, 0xe1331d, 0xff9636].map(
    (c) => new T.Color(c),
  );
  for (let i = 0; i < foliage.count; i++) foliage.setColorAt(i, palette[i % 4]);
  for (const group of [foliage, snow, sparks]) {
    group.frustumCulled = false;
    scene.add(group);
  }
  // Reuse the last instance slots for leaves or loose snow kicked up on
  // contact. Keep their origin fixed to the bridge as the fighter moves on.
  function scatter(cloud, night, event) {
    if (!event) return;
    const { x, time, drift } = event;
    for (let i = 0; i < perFootfall; i++) {
      const angle = i * 2.399;
      const vy = 1.1 + (i % 5) * 0.376;
      const h = vy * time - 5.1 * time * time;
      if (h < 0) continue;
      const radius = 0.25 + time * (1.28 + i * 0.112);
      const fade = Math.max(0, 1 - (5.1 * time) / vy);
      dummy.position.set(
        x + Math.cos(angle) * radius + drift * time * 1.78,
        -0.948 + h,
        Math.sin(angle) * radius * 0.72,
      );
      dummy.rotation.set(i + time * 8, angle + time * 4, i - time * 6);
      dummy.scale.setScalar((night ? 0.072 : 0.156) * Math.sqrt(fade));
      dummy.updateMatrix();
      cloud.setMatrixAt(cloud.count++, dummy.matrix);
    }
  }
  return (t, night, age, point, counter, finale, frame) => {
    foliage.visible = !night;
    snow.visible = night;
    const cloud = night ? snow : foliage;
    cloud.count = night ? flakes : leaves;
    for (let i = 0; i < cloud.count; i++) {
      const speed = night ? 0.33 : 1.62;
      const breeze = Math.sin(0.71 * t + i);
      const x = ((i * 17.33 + t * speed * (1 + (i % 3) * 0.36)) % 32) - 16;
      const y = 7 - ((i * 1.93 + t * (0.65 + 0.17 * (i % 4))) % 9);
      dummy.position.set(
        x + 0.85 * breeze,
        y + 0.27 * Math.sin(t * 1.65 + i),
        ((i * 37) % 13) - 8 + 0.44 * breeze,
      );
      dummy.rotation.set(i + t * 1.3, i + 0.7 * t, 3 * breeze + i);
      dummy.scale.setScalar((night ? 0.036 : 0.14) * (1 + 0.19 * (i % 5)));
      dummy.updateMatrix();
      cloud.setMatrixAt(i, dummy.matrix);
    }
    scatter(cloud, night, frame?.player.footfall);
    scatter(cloud, night, frame?.enemy.footfall);
    cloud.instanceMatrix.needsUpdate = true;
    sparks.visible = age < 0.54;
    if (!sparks.visible) return;
    const fade = 1 - age / 0.54;
    sparks.material.color.setHex(counter ? 0x9af3ff : 0xffc25b);
    sparks.material.opacity = fade;
    for (let i = 0; i < sparks.count; i++) {
      const angle = i * 2.4;
      const radius =
        Math.sqrt(age) * (finale ? 5.3 : 3.3) * (0.4 + (i % 7) * 0.12);
      dummy.position.set(
        point.x + Math.cos(angle) * radius,
        point.y + Math.sin(angle) * radius - 4 * age * age,
        point.z + Math.sin(i) * radius * 0.6,
      );
      dummy.rotation.set(0, 0, angle);
      dummy.scale.set((0.24 + (i % 4) * 0.16) * fade, 0.06 * fade, 0.05 * fade);
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  };
}

// A distant flock in camera space moves at the same depth as the painted sky.
// Each wing has a shoulder and a tip which lags the downstroke.
export function flock(camera) {
  const geometry = new T.BufferGeometry();
  const count = 7;
  const points = new T.BufferAttribute(new Float32Array(count * 9 * 3), 3);
  geometry.setAttribute("position", points);
  const indices = [];
  for (let i = 0; i < count; i++) {
    const center = i * 9;
    for (const j of [center + 1, center + 5]) {
      indices.push(center, j, j + 1, center, j + 1, j + 2, j + 1, j + 2, j + 3);
    }
  }
  geometry.setIndex(indices);
  const birds = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0x471a25,
      side: T.DoubleSide,
      depthWrite: false,
      fog: false,
    }),
  );
  birds.frustumCulled = false;
  camera.add(birds);
  return (time, night, show) => {
    const phase = (time % 24) / 15;
    birds.visible = show && phase < 1;
    if (!birds.visible) return;
    birds.material.color.setHex(night ? 0x101a34 : 0x491524);
    const height = 2 * Math.tan((camera.fov * Math.PI) / 360) * 120;
    const width = height * camera.aspect;
    const size = Math.min(width * 0.017, height * 0.012);
    for (let i = 0; i < count; i++) {
      const row = Math.ceil(i / 2);
      const direction = i % 2 ? 1 : -1;
      const wing = time * 4.2 + Math.sin(i * 43) * 0.9;
      const x = width * (phase * 1.3 - 0.57) - row * size * 2.12;
      const y =
        height * (0.045 + 0.038 * Math.sin(phase * 4)) +
        size * (direction * row * 1.28 + 0.59 * Math.cos(time * 1.4 + i));
      const spread = size * (1 - 0.06 * row);
      const center = i * 9;
      points.setXYZ(center, x, y, -120);
      for (const side of [-1, 1]) {
        const base = center + (side === 1 ? 1 : 5);
        const elbow = spread * (0.2 + 0.33 * Math.sin(wing));
        points.setXYZ(base, x + side * spread * 0.11, y + spread * 0.21, -120);
        points.setXYZ(base + 1, x + side * spread * 0.54, y + elbow, -120);
        points.setXYZ(
          base + 2,
          x + side * spread * 0.51,
          y + elbow - spread * 0.16,
          -120,
        );
        points.setXYZ(
          base + 3,
          x + side * spread,
          y + spread * 0.67 * Math.sin(wing - 0.52),
          -120,
        );
      }
    }
    points.needsUpdate = true;
  };
}

// Project the feet and torso onto the planks. A single instanced pass keeps
// each foot grounded, even when the camera turns or a fighter crouches.
export function bridgeShadows(scene, map, fighters) {
  const marks = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      color: 0x100818,
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    }),
    fighters.length * 6,
  );
  marks.frustumCulled = false;
  marks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(marks);
  const point = new T.Vector3(),
    stamp = new T.Object3D();
  let index;
  function place(x, z, width, depth, angle) {
    stamp.position.set(x, -0.987, z);
    stamp.rotation.set(-Math.PI / 2, angle, 0, "YXZ");
    stamp.scale.set(width, depth, 1);
    stamp.updateMatrix();
    marks.setMatrixAt(index++, stamp.matrix);
  }
  return (night) => {
    index = 0;
    for (const { root, body, legs } of fighters) {
      const scale = root.scale.y,
        lift = Math.max(0, root.position.y + 1);
      root.updateMatrixWorld(true);
      for (const { foot } of legs) {
        point.set(0.04, 0, 0).applyMatrix4(foot.matrixWorld);
        const w = scale * Math.max(0, 1 - (1 + point.y) * 2.8);
        place(
          point.x,
          point.z,
          w * 0.56,
          w * 0.32,
          foot.rotation.y + root.rotation.y,
        );
      }
      const width = scale / (1 + 0.4 * lift);
      place(
        root.position.x,
        root.position.z,
        1.62 * width,
        0.9 * width,
        root.rotation.y,
      );
      for (let i = 0; i < 3; i++) {
        point.set(0, i * 0.65, 0).applyMatrix4(body.matrixWorld);
        const d = (point.y + 1) * (night ? 0.35 : 0.69);
        place(
          point.x - 0.43 * d,
          point.z + 0.74 * d,
          0.94 * width,
          1.14 * width,
          -0.5,
        );
      }
    }
    marks.instanceMatrix.needsUpdate = true;
  };
}
