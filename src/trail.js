import * as T from "three";

// Sweep the animated blade's world-space edge into a short, tapering ribbon.
export function bladeTrail(scene, arm) {
  const count = 18,
    positions = new T.BufferAttribute(new Float32Array(count * 6), 3);
  const geometry = new T.BufferGeometry(),
    indices = [],
    colors = [];
  for (let j = 0; j < count; j++) {
    const k = 2 * j,
      fade = (1 - j / count) ** 2;
    colors.push(0.22 * fade, 0.038 * fade, 0, fade, 0.78 * fade, 0.39 * fade);
    if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
  });
  const ribbon = new T.Mesh(geometry, material);
  ribbon.frustumCulled = false;
  scene.add(ribbon);
  const point = new T.Vector3();
  let samples = 0,
    previous = 0;
  return (time, strength) => {
    ribbon.visible = strength > 0;
    if (!ribbon.visible) {
      samples = 0;
      return;
    }
    if (time - previous < 14) return;
    previous = time;
    positions.array.copyWithin(6, 0, -6);
    arm.updateWorldMatrix(true, false);
    for (let j = 0; j < 2; j++) {
      point.set(j ? 2.03 : 0.67, 0, 0).applyMatrix4(arm.matrixWorld);
      positions.setXYZ(j, point.x, point.y, point.z);
    }
    samples = Math.min(samples + 1, count);
    geometry.setDrawRange(0, (samples - 1) * 6);
    positions.needsUpdate = true;
    material.opacity = strength;
  };
}
