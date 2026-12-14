import { Vector3, MathUtils } from "three";
const { lerp, smoothstep } = MathUtils;
export const strikes = [
  { time: 2.36, x: -0.34, y: 1.94, z: 0.27 },
  { time: 2.79, x: 0.27, y: 1.48, z: 0.36 },
  { time: 3.19, x: -0.29, y: 0.83, z: 0.14 },
  { time: 3.72, x: 0.32, y: 2.13, z: -0.06 },
];
const corners = [
  [0, 0],
  [50, 1],
  [100, 0],
  [99, 50],
  [100, 100],
  [50, 99],
  [0, 100],
  [1, 50],
];
const star = [
  [50, 0],
  [62, 34],
  [100, 50],
  [66, 62],
  [50, 100],
  [38, 66],
  [0, 50],
  [34, 38],
];

// Project the actors into the same coordinates as the accessible paper links.
export function paperMotion(cam, reduced) {
  const origin = new Vector3(),
    goal = new Vector3();
  let sheets = [],
    width,
    height;
  return function update(hero, boss, age, seconds) {
    if (!hero) {
      sheets = [];
      return;
    }
    if (
      !sheets.length ||
      !sheets[0].node.isConnected ||
      width !== innerWidth ||
      height !== innerHeight
    ) {
      width = innerWidth;
      height = innerHeight;
      sheets = Array.from(document.querySelectorAll(".paper"), (node) => ({
        node,
        ink: node.firstElementChild,
        creases: node.querySelector(".creases"),
        flaps: node.lastElementChild.children,
        w: node.offsetWidth,
        h: node.offsetHeight,
      }));
    }
    cam.updateMatrixWorld();
    origin.copy(hero.position);
    origin.y += 1.53;
    origin.project(cam);

    const compact = height <= 520;
    const narrow = width < 781 && !compact;
    let ready = sheets.length === strikes.length;
    sheets.forEach(({ node, ink, creases, flaps, w, h }, i) => {
      const hit = strikes[i];
      goal.set(hit.x, hit.y, hit.z).add(boss.position).project(cam);
      const side = i % 2 ? 1 : -1,
        row = i < 2 ? -1 : 1;
      const enter = reduced
        ? 1
        : smoothstep(age, 1.48 + i * 0.095, 2.2 + i * 0.095);
      if (enter < 1) ready = false;
      // Fade the links in place for readers who prefer reduced motion.
      const fold = reduced ? 0 : smoothstep(seconds, i * 0.09, 1.16 + i * 0.09);
      const fly = reduced ? 0 : smoothstep(seconds, hit.time - 1.04, hit.time);
      const gone = reduced
        ? smoothstep(seconds, 0, 0.24)
        : smoothstep(seconds, hit.time, hit.time + 0.19);
      if (fold > 0 && fold < 1) {
        for (let j = 0; j < 4; j++) {
          const crease = smoothstep(fold, 0.06 + j * 0.09, 0.44 + j * 0.09);
          flaps[j].style.transform =
            "rotate(" +
            j * 90 +
            "deg) perspective(450px) rotateX(" +
            -179 * crease +
            "deg)";
          flaps[j].style.opacity = Math.sin(Math.PI * crease) ** 0.55;
        }
      }
      node.lastElementChild.style.opacity = fold > 0 && fold < 1 ? 1 : 0;
      const bob = reduced ? 0 : Math.sin(age * 1.65 + i * 1.8);
      const centerX = width * 0.5;
      const restX = centerX + side * (width * (narrow ? 0.256 : 0.295));
      // On short screens leave the top bar and the full dialogue strip clear.
      const restY = compact
        ? row < 0
          ? 50 + h / 2
          : height - 127 - h / 2
        : row < 0
          ? Math.max(65 + h / 2, height * (narrow ? 0.224 : 0.257))
          : Math.min(height - 191 - h / 2, height * (narrow ? 0.575 : 0.545));
      const x = lerp(
        lerp((origin.x + 1) * centerX, restX, enter),
        centerX * (1 + goal.x),
        fly,
      );
      const y = lerp(
        lerp((height * (1 - origin.y)) / 2, restY, enter),
        (height * (1 - goal.y)) / 2,
        fly,
      );
      const arc = reduced ? 0 : Math.sin(Math.PI * fly);
      const size = reduced
        ? 1
        : lerp(0.16, 1, enter) * (1 - 0.55 * fly) * (1 - 0.83 * gone);
      const sx = lerp(w, Math.min(82, width * 0.16), fold) / w;
      const sy = lerp(h, Math.min(82, width * 0.16), fold) / h;
      const tilt = reduced
        ? 0
        : side *
          ((row * 3 + bob * 1.3) * (compact ? 0.24 : 1) +
            fold * 115 +
            fly * 910);
      node.style.transform =
        "translate3d(" +
        (x - w / 2 + side * arc * width * (narrow ? 0.029 : 0.075)) +
        "px," +
        (y -
          h / 2 +
          bob * (compact ? 1 : 4) * (1 - fly) +
          row * arc * height * (narrow ? 0.13 : 0.18)) +
        "px,0) rotate(" +
        tilt +
        "deg) perspective(560px) rotateX(" +
        (reduced ? 0 : Math.sin(fold * Math.PI) * 25 * row) +
        "deg) scale(" +
        sx * size +
        "," +
        sy * size +
        ")";
      node.style.opacity = enter * (1 - gone);
      node.style.pointerEvents = enter > 0.8 && !seconds ? "auto" : "none";
      ink.style.opacity = 1 - smoothstep(fold, 0, 0.42);
      creases.style.opacity = smoothstep(fold, 0.48, 0.85);
      if ((fold > 0 && fold < 1) || fold !== node.lastFold) {
        const pinch = smoothstep(fold, 0.08, 0.72);
        node.style.clipPath =
          "polygon(" +
          corners
            .map(
              ([x, y], j) =>
                lerp(x, star[j][0], j % 2 ? fold : pinch) +
                "% " +
                lerp(y, star[j][1], j % 2 ? fold : pinch) +
                "%",
            )
            .join(",") +
          ")";
        node.lastFold = fold;
      }
    });
    return ready;
  };
}
