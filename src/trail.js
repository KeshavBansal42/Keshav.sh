import * as T from "three";

// A narrow glint at the tip and a translucent inner wash share one draw call.
// Sample along the arc at roughly 120 Hz, even on lower frame rate displays.
export function bladeTrail(scene, arm, opponent = false) {
  const count = 21,
    rows = [0.64, 0.89, 0.968, 1],
    stride = rows.length * 3;
  const positions = new T.BufferAttribute(new Float32Array(count * stride), 3);
  const geometry = new T.BufferGeometry(),
    indices = [],
    colors = [];
  const ink = opponent ? [1, 0.24, 0.055] : [0.11, 0.68, 1];
  for (let i = 0; i < count; i++) {
    const fade = (1 - i / (count - 1)) ** 1.7;
    for (let j = 0; j < rows.length; j++) {
      const index = i * rows.length + j,
        earlier = index - rows.length;
      if (i && j)
        indices.push(
          earlier - 1,
          index - 1,
          index,
          earlier - 1,
          index,
          earlier,
        );
      const glow = [0, 0.125, 0.29, 0.91][j];
      for (const c of ink)
        colors.push(fade * (c * glow + (j === 3 ? 0.28 : 0)));
    }
  }
  geometry.setAttribute("position", positions.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
    forceSinglePass: true,
  });
  const ribbon = new T.Mesh(geometry, material);
  ribbon.frustumCulled = false;
  scene.add(ribbon);
  const oldGrip = new T.Vector3(),
    grip = new T.Vector3(),
    origin = new T.Vector3(),
    oldRay = new T.Vector3(),
    ray = new T.Vector3(),
    direction = new T.Vector3(),
    point = new T.Vector3();
  let samples = 0,
    previous = 0;
  return (time, strength) => {
    ribbon.visible = strength > 0;
    if (!ribbon.visible) {
      samples = 0;
      return;
    }
    arm.updateWorldMatrix(true, false);
    grip.set(0.28, 0, 0).applyMatrix4(arm.matrixWorld);
    ray.set(2.02, 0.122, 0).applyMatrix4(arm.matrixWorld).sub(grip);
    const elapsed = time - previous;
    // Start a fresh stroke on pause, camera cuts and replay seeks.
    if (elapsed > 110 || grip.distanceToSquared(oldGrip) > 2.25) samples = 0;
    const steps = samples
      ? T.MathUtils.clamp(Math.round(elapsed * 0.12), 1, 12)
      : 1;
    positions.array.copyWithin(steps * stride, 0, -steps * stride);
    const length = ray.length();
    for (let i = 0; i < steps; i++) {
      const mix = i / steps;
      origin.lerpVectors(grip, oldGrip, mix);
      direction.lerpVectors(ray, oldRay, mix).setLength(length);
      for (let j = 0; j < rows.length; j++) {
        point.copy(origin).addScaledVector(direction, rows[j]);
        positions.setXYZ(i * rows.length + j, point.x, point.y, point.z);
      }
    }
    oldGrip.copy(grip);
    oldRay.copy(ray);
    previous = time;
    samples = Math.min(count, samples + steps);
    geometry.setDrawRange(0, (samples - 1) * (rows.length - 1) * 6);
    positions.needsUpdate = true;
    material.opacity = Math.min(1, strength) * 0.82;
  };
}
