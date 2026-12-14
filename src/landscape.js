export function landscape(night = false) {
  // Keep the same ridgelines and cloud formations when switching light.
  let seed = 408;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d"),
    sky = g.createLinearGradient(0, 0, 0, 730);
  sky.addColorStop(0, night ? "#050e28" : "#59182e");
  sky.addColorStop(0.51, night ? "#244d83" : "#e94331");
  sky.addColorStop(1, night ? "#82c3db" : "#ffbc65");
  g.fillStyle = sky;
  g.fillRect(0, 0, 2048, 1024);
  if (night) {
    const start = seed;
    for (let i = 0; i < 840; i++) {
      const size = r() ** 5 * 2 + 0.55;
      g.fillStyle = i % 3 ? "#c5e8ff88" : "#ffffff";
      g.fillRect(r() * 2048, r() * 545, size, size);
    }
    seed = start;
  }
  const halo = g.createRadialGradient(1024, 490, 80, 1024, 490, 430);
  halo.addColorStop(0, night ? "#bbfafffc" : "#ffdf71fc");
  halo.addColorStop(0.42, night ? "#60cbff94" : "#ffac38ab");
  halo.addColorStop(1, night ? "#4e91ff00" : "#ff632500");
  g.fillStyle = halo;
  g.fillRect(0, 0, 2048, 1024);
  g.fillStyle = night ? "#e2fbff" : "#fff4c3";
  g.beginPath();
  g.arc(1024, 490, 123, 0, 7);
  g.fill();

  for (let i = 0; i < 150; i++) {
    g.fillStyle = night ? "#aadcff29" : "#ffe8aa35";
    g.fillRect(r() * 2048, 355 + r() * 300, r() * 310, r() * 3);
  }
  // Thin banks of cloud catch the sunset.
  for (let i = 0; i < 36; i++) {
    const x = r() * 2048,
      y = 210 + r() * 380;
    g.fillStyle = night
      ? i % 2
        ? "#c9eaff18"
        : "#13295440"
      : i % 2
        ? "#ffbe7135"
        : "#8620392b";
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.ellipse(
        x + k * 36,
        y - r() * 6,
        40 + r() * 73,
        2 + r() * 8,
        0,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
  }
  for (let j = 0; j < 4; j++) {
    g.fillStyle = night
      ? ["#375487", "#213861", "#142344", "#09152a"][j]
      : ["#de5337", "#b03633", "#762033", "#40162a"][j];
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
      g.translate(1460, 580);
      g.fillStyle = night ? "#11193b" : "#501528";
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
        if (night) {
          g.fillStyle = "#ffbd71";
          for (let col = -2; col <= 2; col++)
            g.fillRect(col * 13 - 2, -30, 5, 9);
          g.fillStyle = "#11193b";
        }
        g.translate(0, -48);
        g.scale(0.9, 0.97);
      }
      g.restore();
    }
  }
  // A seamless grain tile avoids painting 150,000 individual strokes.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 192;
  const ctx = tile.getContext("2d");
  const noise = ctx.createImageData(192, 192);
  const dots = noise.data;
  for (let i = 0; i < dots.length; i += 4) {
    const dark = r() < 0.5;
    dots[i] = dark ? 52 : 255;
    dots[i + 1] = dark ? 0 : 248;
    dots[i + 2] = dark ? 32 : 204;
    dots[i + 3] = Math.floor(23 * r() ** 3);
  }
  ctx.putImageData(noise, 0, 0);
  g.fillStyle = g.createPattern(tile, "repeat");
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
