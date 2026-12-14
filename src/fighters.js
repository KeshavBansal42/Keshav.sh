import * as T from "three";
import { bakeCostume } from "./scenery.js";

// Elliptical cross sections follow the folds of a garment or the edge of a
// plate. Keep the corners sharp when the rigid surfaces are baked together.
function profile(rows, sides) {
  const vertices = [],
    indices = [];
  for (let i = 0; i < rows.length; i++) {
    const [y, rx, rz, x = 0, z = 0, fold = 0] = rows[i];
    for (let j = 0; j < sides; j++) {
      const angle = ((j + 0.5) * 2 * Math.PI) / sides;
      const radius = j % 2 ? 1 - fold : 1;
      vertices.push(
        x + Math.cos(angle) * rx * radius,
        y,
        z + Math.sin(angle) * rz * radius,
      );
      const a = sides * i + j,
        b = sides * i + ((j + 1) % sides);
      if (i > 0) indices.push(a - sides, a, b - sides, a, b, b - sides);
      if (j > 0 && j < sides - 1) {
        if (i === 0) indices.push(0, a, b);
        if (i === rows.length - 1) indices.push(i * sides, b, a);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  return geo;
}

const dark = 0x100f20,
  red = 0xf52b15,
  gold = 0xffb744;
export function makeFighter(scene, enemy, { group, part, costume, rock }) {
  const root = group(scene),
    body = group(root, 0, 0.93),
    arm = group(body, 0.43, 0.59, 0.39),
    tail = group(body, -0.19, 1.04),
    coat = enemy ? 0x812030 : 0x204066,
    plate = enemy ? 0x391328 : 0x172139,
    edge = enemy ? 0xe88128 : 0x839fbb,
    trim = enemy ? gold : 0xffc175,
    cord = enemy ? 0xec3d1c : 0x45c5cc;
  const segments = [body, arm];
  function shell(parent, color, rows, sides = 10) {
    return part(parent, color, 0, 0, 1, 1, 1, 0, 0, profile(rows, sides));
  }
  function cutout(parent, color, points, depth, z = 0) {
    const outline = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const geometry = new T.ExtrudeGeometry(outline, {
      depth,
      bevelEnabled: false,
    });
    return part(parent, color, 0, 0, 1, 1, 1, 0, z - depth / 2, geometry);
  }
  // Layered waist, pleated coat and overlapping cuirass.
  shell(
    body,
    coat,
    [
      [-0.34, 0.56, 0.46, -0.065, 0, 0.16],
      [-0.12, 0.46, 0.43, 0, 0, 0.09],
      [0.28, 0.31, 0.29],
    ],
    20,
  );
  shell(body, plate, [
    [0.13, 0.33, 0.31],
    [0.73, 0.42, 0.38],
    [0.87, 0.34, 0.34],
    [1.07, 0.18, 0.22],
  ]);
  for (let i = 0; i < 4; i++) {
    const h = 0.28 + i * 0.125,
      r = 0.35 + i * 0.018;
    shell(body, i % 2 ? plate : coat, [
      [h, r, r * 0.93],
      [h + 0.135, r - 0.009, r * 0.93 - 0.01],
    ]);
    shell(body, i === 0 ? trim : edge, [
      [h, r + 0.006, r * 0.93 + 0.006],
      [h + 0.024, r + 0.007, r * 0.93 + 0.006],
    ]);
  }
  shell(body, dark, [
    [0.124, 0.374, 0.35],
    [0.269, 0.38, 0.352],
  ]);
  shell(body, enemy ? red : 0xc82121, [
    [0.175, 0.386, 0.36],
    [0.225, 0.386, 0.36],
  ]);
  for (const side of [-1, 1]) {
    // Side panels have a flared hem and paired cords down the front.
    for (let i = 0; i < 4; i++) {
      let h = 0.12 - i * 0.113,
        x = -0.05 - i * 0.018,
        z = side * (0.36 + i * 0.033),
        w = 0.56 + i * 0.047;
      part(body, i % 2 ? plate : dark, x, h, w, 0.131, 0.081, 0.04, z);
      part(body, i === 3 ? trim : edge, x, h - 0.055, w, 0.019, 0.088, 0.04, z);
      for (let j of [-1, 1])
        part(
          body,
          cord,
          x + j * w * 0.31,
          h + 0.005,
          0.042,
          0.042,
          0.095,
          0.82,
          z,
        );
    }
    part(
      body,
      trim,
      0.055,
      0.19,
      0.113,
      0.113,
      0.034,
      Math.PI / 4,
      side * 0.367,
    );
    part(
      body,
      plate,
      0.055,
      0.19,
      0.065,
      0.065,
      0.036,
      Math.PI / 4,
      side * 0.371,
    );
  }
  // All headgear and face details share a pivot at the collar.
  const neck = group(body, 0, 1.07);
  const head = group(neck, 0, -1.07);
  segments.push(head);
  // Dark masks frame narrow, luminous eyes, visible even in profile.
  shell(
    head,
    dark,
    [
      [1.0, 0.18, 0.18, 0.08],
      [1.18, 0.288, 0.246, 0.104],
      [1.45, 0.311, 0.275, 0.076],
      [1.59, 0.21, 0.22, 0.057],
    ],
    12,
  );
  shell(
    head,
    enemy ? 0x681529 : 0x20213a,
    [
      [1.05, 0.174, 0.178, 0.183],
      [1.175, 0.277, 0.25, 0.177],
      [1.27, 0.259, 0.251, 0.159],
    ],
    10,
  );
  for (let s of [-1, 1]) {
    const eye = cutout(
      head,
      enemy ? 0xff5a24 : 0xffdf85,
      [
        [0.17, 1.394],
        [0.406, 1.328],
        [0.362, 1.284],
        [0.242, 1.318],
      ],
      0.058,
      s * 0.185,
    );
    eye.rotation.y = s * 0.42;
    eye.position.z += s * 0.114;
    eye.material.emissive.setHex(enemy ? 0xff3012 : 0xff9a27);
    part(head, plate, 0.256, 1.402, 0.339, 0.048, 0.128, -0.22, s * 0.197);
    if (enemy) {
      cutout(
        head,
        trim,
        [
          [0.319, 1.21],
          [0.45, 1.29],
          [0.4, 1.166],
          [0.333, 1.138],
        ],
        0.074,
        s * 0.184,
      );
      for (let j = 0; j < 3; j++)
        part(
          head,
          edge,
          0.2 + j * 0.05,
          1.18,
          0.018,
          0.086,
          0.04,
          -0.36,
          s * 0.236,
        );
    }
  }
  if (enemy) {
    // Flared kabuto, swept gold crest and three overlapping neck plates.
    for (let i = 0; i < 3; i++) {
      const y = 1.055 + i * 0.135,
        x = -0.249 + i * 0.037,
        r = 0.386 - i * 0.033;
      shell(head, plate, [
        [y, 0.34, r, x],
        [y + 0.17, 0.254, r - 0.035, x + 0.017],
      ]);
      shell(head, gold, [
        [y, 0.346, r + 0.006, x],
        [y + 0.024, 0.34, r + 0.006, x],
      ]);
    }
    shell(
      head,
      dark,
      [
        [1.409, 0.487, 0.404, 0.036],
        [1.47, 0.39, 0.38, 0.025],
        [1.643, 0.302, 0.3, 0.02],
        [1.732, 0.142, 0.132],
      ],
      12,
    );
    shell(
      head,
      edge,
      [
        [1.41, 0.5, 0.412, 0.04],
        [1.436, 0.475, 0.408, 0.04],
      ],
      12,
    );
    shell(head, trim, [
      [1.728, 0.135, 0.13],
      [1.772, 0.083, 0.075],
    ]);
    for (const side of [-1, 1]) {
      cutout(
        head,
        gold,
        [
          [-0.135, 1.54],
          [0.08, 1.48],
          [0.365, 1.681],
          [0.617, 2.14],
          [0.306, 1.88],
          [0.05, 1.717],
          [-0.28, 1.783],
          [-0.562, 2.02],
          [-0.427, 1.693],
        ],
        0.064,
        side * 0.326,
      );
      cutout(
        head,
        0xb85c21,
        [
          [0.078, 1.493],
          [0.36, 1.68],
          [0.6, 2.12],
          [0.28, 1.74],
        ],
        0.068,
        side * 0.326,
      );
      part(head, plate, -0.021, 1.585, 0.213, 0.213, 0.112, 0.78, side * 0.355);
      part(head, red, -0.021, 1.585, 0.122, 0.122, 0.119, 0.78, side * 0.355);
    }
  } else {
    // Rolled straw brim with a dark underside and fine radial seams.
    shell(
      head,
      0x49202a,
      [
        [1.476, 0.794, 0.794, 0.091],
        [1.508, 0.804, 0.804, 0.091],
        [1.838, 0.259, 0.259, 0.057],
        [1.909, 0.076, 0.076, 0.05],
      ],
      24,
    );
    shell(
      head,
      0xe59747,
      [
        [1.474, 0.808, 0.808, 0.091],
        [1.501, 0.809, 0.809, 0.091],
      ],
      24,
    );
    shell(
      head,
      0xb35527,
      [
        [1.8, 0.32, 0.32, 0.064],
        [1.846, 0.258, 0.258, 0.057],
      ],
      24,
    );
    for (let j = 0; j < 24; j++) {
      const a = ((j + 0.5) * Math.PI) / 12;
      const rib = part(
        head,
        j % 3 ? 0xa85a31 : 0xf9b552,
        0.074 + 0.531 * Math.cos(a),
        1.678,
        0.014,
        0.014,
        0.653,
        0,
        0.531 * Math.sin(a),
      );
      rib.rotation.set(0.547, Math.PI / 2 - a, 0, "YXZ");
    }
    shell(body, 0xff5225, [
      [0.892, 0.301, 0.315],
      [0.96, 0.381, 0.378],
      [1.096, 0.338, 0.326],
    ]);
    shell(body, red, [
      [0.948, 0.381, 0.38, -0.016],
      [1.066, 0.399, 0.356, -0.027],
      [1.13, 0.359, 0.326, 0.002],
    ]);
    part(body, red, -0.328, 1.025, 0.333, 0.291, 0.331, 0.62, 0, rock);
    part(body, red, -0.371, 0.16, 0.24, 0.288, 0.35, 0.28, 0, rock);
  }
  // All limb pieces run from local y=0 to y=1. The pose solver places the
  // joints each frame, keeping hands connected as the wrist turns.
  function limb(parent) {
    const node = group(parent);
    segments.push(node);
    return node;
  }
  const arms = [],
    legs = [];
  for (let side of [-1, 1]) {
    const upper = limb(body),
      lower = limb(body);
    shell(upper, coat, [
      [0, 0.142, 0.147],
      [0.21, 0.19, 0.188],
      [0.96, 0.144, 0.134],
      [1, 0.102, 0.106],
    ]);
    shell(lower, dark, [
      [-0.04, 0.109, 0.112],
      [0.18, 0.14, 0.141],
      [1, 0.091, 0.09],
    ]);
    for (let j = 0; j < 3; j++) {
      const h = 0.146 + j * 0.232,
        r = 0.156 - j * 0.014;
      shell(
        lower,
        j === 2 ? edge : plate,
        [
          [h, r, r],
          [h + 0.222, r - 0.021, r - 0.021],
        ],
        8,
      );
      shell(
        lower,
        j === 0 ? trim : edge,
        [
          [h, r + 0.005, r + 0.005],
          [h + 0.048, r + 0.005, r + 0.005],
        ],
        8,
      );
    }
    part(lower, dark, 0, 1, 0.257, 0.516, 0.26, 0, 0, rock);
    const pauldron = limb(body);
    for (let i = 0; i < (enemy ? 4 : 2); i++) {
      const y = -0.067 - i * 0.092,
        r = (enemy ? 0.286 : 0.21) + 0.023 * i;
      shell(
        pauldron,
        i % 2 ? plate : coat,
        [
          [y, r, r * 0.69, 0, side * 0.033 * i],
          [y + 0.116, r - 0.024, r * 0.63, 0, side * 0.033 * i],
        ],
        8,
      );
      shell(
        pauldron,
        i === 0 ? trim : edge,
        [
          [y, r + 0.004, r * 0.71, 0, side * 0.033 * i],
          [y + 0.018, r + 0.004, r * 0.71, 0, side * 0.033 * i],
        ],
        8,
      );
    }
    shell(
      pauldron,
      plate,
      [
        [0.038, enemy ? 0.267 : 0.187, 0.154],
        [0.115, 0.152, 0.107],
      ],
      8,
    );
    part(
      pauldron,
      trim,
      0,
      -0.023,
      0.102,
      0.102,
      0.038,
      0.785,
      side * (enemy ? 0.18 : 0.135),
    );
    arms.push({ upper, lower, pauldron, side });
    const thigh = limb(root),
      shin = limb(root),
      foot = limb(root);
    shell(
      thigh,
      coat,
      [
        [0, 0.198, 0.194],
        [0.62, 0.223, 0.202, 0, 0, 0.13],
        [1.12, 0.149, 0.15],
      ],
      12,
    );
    shell(shin, dark, [
      [-0.06, 0.139, 0.136],
      [0.23, 0.157, 0.156],
      [1, 0.098, 0.111],
    ]);
    for (let i = 0; i < 3; i++) {
      const y = 0.15 + i * 0.255,
        r = 0.17 - 0.015 * i;
      shell(
        shin,
        plate,
        [
          [y, r, r],
          [y + 0.24, r - 0.017, r - 0.017],
        ],
        8,
      );
      shell(
        shin,
        i === 2 ? trim : edge,
        [
          [y, r + 0.005, r + 0.005],
          [y + 0.042, r + 0.005, r + 0.005],
        ],
        8,
      );
    }
    shell(
      foot,
      dark,
      [
        [0.024, 0.238, 0.141, 0.063],
        [0.117, 0.214, 0.137, 0.043],
        [0.196, 0.112, 0.107],
      ],
      8,
    );
    shell(
      foot,
      0x593237,
      [
        [0, 0.241, 0.148, 0.066],
        [0.035, 0.242, 0.148, 0.066],
      ],
      8,
    );
    part(foot, edge, 0.118, 0.128, 0.052, 0.042, 0.251, -0.41);
    legs.push({ thigh, shin, foot, side });
  }
  part(arm, dark, 0.102, 0, 0.655, 0.085, 0.093);
  for (let i = 0; i < 5; i++)
    part(arm, trim, -0.17 + i * 0.084, 0, 0.041, 0.047, 0.098, 0.785);
  part(arm, gold, 0.42, 0, 0.07, 0.335, 0.242);
  part(arm, plate, 0.443, 0, 0.042, 0.295, 0.272);
  const blade = [
    [0.46, 0.05],
    [1.25, 0.053],
    [1.84, 0.096],
    [2.02, 0.122],
    [1.889, 0.035],
    [1.28, -0.034],
    [0.46, -0.057],
  ];
  cutout(arm, enemy ? 0xf9a327 : 0xa2cde8, blade, 0.066);
  cutout(
    arm,
    0xe7faff,
    [
      [0.46, -0.015],
      [1.28, 0.002],
      [1.87, 0.058],
      [2.02, 0.122],
      ...blade.slice(4),
    ],
    0.07,
  ).material.emissive.setHex(0x91bedc);
  for (const segment of segments) bakeCostume(segment, costume);
  return {
    root,
    body,
    neck,
    arm,
    tail,
    legs,
    arms,
    previousX: 0,
    stride: 0,
    motion: 0,
    lean: -0.11,
    lift: 0.93,
    reachPose: 0.26,
  };
}

const start = new T.Vector3(),
  end = new T.Vector3(),
  joint = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0),
  direction = new T.Vector3(),
  bend = new T.Vector3();

function connect(part, from, to) {
  part.position.copy(from);
  direction.subVectors(to, from);
  part.scale.y = direction.length();
  part.quaternion.setFromUnitVectors(axis, direction.normalize());
}

// Place each knee or elbow on the intersection of the joint circles. Project
// the bend direction onto their plane so the elbow won't flip at full reach.
function solve(first, second, length, x, y, z) {
  direction.subVectors(end, start);
  const half = direction.length() * 0.5;
  direction.normalize();
  bend.set(x, y, z);
  bend.addScaledVector(direction, -bend.dot(direction)).normalize();
  joint
    .lerpVectors(start, end, 0.5)
    .addScaledVector(
      bend,
      Math.sqrt(Math.max(0.002, length * length - half * half)),
    );
  connect(first, start, joint);
  connect(second, joint, end);
}

function eyeHeight(f) {
  return f.root.position.y + f.root.scale.y * (f.body.position.y + 1.33);
}

// Keep the outer edge of the animated prop above the bridge, including
// during blends between actions. Solve in the actor's local vertical plane
// before solving the elbow, so the hand stays attached on either side.
const inverse = new T.Quaternion();
function clearDeck({ root, body, arm }) {
  const height =
    (root.position.y + 1) / root.scale.y +
    body.position.y +
    direction.copy(arm.position).applyQuaternion(body.quaternion).y;
  const minSlope = (0.11 - height) / 2.02;
  inverse.multiplyQuaternions(body.quaternion, arm.quaternion).invert();
  direction.copy(axis).applyQuaternion(inverse);
  if (direction.x >= minSlope) return;
  const radius = Math.hypot(direction.x, direction.y);
  if (radius < 0.0001) return;
  const limit = Math.asin(T.MathUtils.clamp(minSlope / radius, -1, 1));
  arm.rotateZ(limit - Math.atan2(direction.x, direction.y));
}

export function poseLimbs(f, tuck, opponent) {
  const { body, neck, arm, motion, stride } = f;
  clearDeck(f);
  // Keep the eyes on the other fighter as the shoulders turn or a jump peaks.
  if (opponent) {
    const gap = Math.max(
      1.5,
      Math.abs(f.root.position.x - opponent.root.position.x),
    );
    const gaze = Math.atan2(eyeHeight(opponent) - eyeHeight(f), gap);
    const tilt = T.MathUtils.clamp(
      gaze * 0.72 - body.rotation.z * 0.44,
      -0.32,
      0.34,
    );
    neck.rotation.set(
      0,
      -body.rotation.y * 0.6,
      tilt * T.MathUtils.smoothstep(body.rotation.z, -1.03, -0.48),
    );
  } else neck.rotation.set(0, 0, 0);
  for (const { side, upper, lower, pauldron } of f.arms) {
    start.set(0.015, 0.83, side * 0.338);
    if (side > 0) {
      end.set(0.281, 0, 0).applyQuaternion(arm.quaternion).add(arm.position);
    } else {
      // Counterbalance turns and jumps with the free arm.
      const swing = Math.sin(stride) * motion;
      const extend = Math.min(1, Math.abs(body.rotation.y) + tuck);
      end.set(
        0.32 + 0.17 * swing + 0.23 * body.rotation.y - 0.54 * tuck,
        0.319 + 0.22 * extend - 0.08 * swing,
        -0.364 - 0.31 * extend,
      );
    }
    solve(upper, lower, 0.422, -0.36, -1, side * 0.49);
    pauldron.position.copy(start);
    pauldron.rotation.z =
      side * 0.04 + T.MathUtils.clamp((end.y - 0.45) * 0.4, -0.28, 0.42);
  }
  const crouch = T.MathUtils.clamp((0.93 - body.position.y) / 0.47, 0, 1);
  for (const { side, thigh, shin, foot } of f.legs) {
    const cycle = side * Math.sin(stride),
      lift = Math.max(0, side * Math.cos(stride));
    const x =
      side * (0.468 + 0.13 * crouch) +
      cycle * motion * 0.269 +
      tuck * (side > 0 ? 0.09 : -0.26);
    const y = 0.154 * lift * motion + tuck * (side > 0 ? 0.344 : 0.206);
    foot.position.set(x, y, side * 0.17);
    foot.rotation.z = -0.21 * motion * lift - 0.39 * tuck;
    foot.rotation.y = side < 0 ? 0.542 : -0.112;
    start.set(side * 0.122, Math.max(0.269, body.position.y), side * 0.129);
    end.set(x, y + 0.109, side * 0.17);
    solve(thigh, shin, 0.473, 1, 0.12, side * 0.24);
  }
}
