/* ---------- What the career map's space is made of: stars and gas clouds. 09-scene.js puts them in place ----------
   Everything is painted from noise when it's first needed, so there are no pictures to load. */
const SPACE = (() => {
  const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let v = Math.imul(s ^ s >>> 15, 1 | s); v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v; return ((v ^ v >>> 14) >>> 0) / 4294967296; };
  const grid = (() => { const r = seeded(77); return Float32Array.from({ length:4096 }, r); })(), at = (x, y, z) => grid[(x * 73 + y * 179 + z * 283 + (x * y & 63) * 7) & 4095], mix = (a, b, f) => a + (b - a) * f, soft = v => v * v * (3 - 2 * v);
  function noise(x, y, z){
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = soft(x - X), h = soft(y - Y), k = soft(z - Z);
    return mix(mix(mix(at(X, Y, Z), at(X + 1, Y, Z), f), mix(at(X, Y + 1, Z), at(X + 1, Y + 1, Z), f), h), mix(mix(at(X, Y, Z + 1), at(X + 1, Y, Z + 1), f), mix(at(X, Y + 1, Z + 1), at(X + 1, Y + 1, Z + 1), f), h), k);
  }
  const cloud = (x, y, z, n) => { let v = 0, a = .5, sum = 0; for (let i = 0; i < n; i++){ v += a * noise(x, y, z); sum += a; a *= .52; x = x * 2.03 + 17; y = y * 2.03 + 5; z = z * 2.03 + 31; } return v / sum; };
  const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const paint = (w, h, fn) => { const c = sheet(w, h), x = c.getContext("2d"), im = x.createImageData(w, h), d = im.data; for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4){ const q = fn(i / w, j / h); d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = q[3]; } x.putImageData(im, 0, 0); return c; };
  const once = fn => { let kept; return () => kept ||= fn(); }, clip = v => v < 0 ? 0 : v > 1 ? 1 : v;

  // Gas far behind everything: mostly blue and teal, with rust where it's thickest
  const gas = once(() => paint(440, 275, (u, v) => {
    const x = u * 5, y = v * 3.1, wx = cloud(x, y, 3, 3), wy = cloud(x + 9, y + 4, 8, 3), n = cloud(x + wx * 2.6, y + wy * 2.6, 1, 5), m = cloud(x * .7 + wy * 1.5, y * .7, 14, 3), thick = clip((n - .44) * 3.1), warm = clip((m - .5) * 5), fine = .65 + .7 * Math.abs(wx - wy) * 2;
    return [mix(26, 168, warm) * fine, mix(74, 66, warm) * fine, mix(158, 52, warm) * fine, thick * thick * 150]; }));
  // The shell of gas around her, torn outward by her light: orange on one side, blue on the other
  const shell = once(() => paint(420, 420, (u, v) => {
    const x = u * 2 - 1, y = v * 2 - 1, r = Math.hypot(x, y), th = Math.atan2(y, x), c = Math.cos(th), s = Math.sin(th); if (r > 1 || r < .2) return [0, 0, 0, 0];
    const lump = cloud(c * 2.2 + 5, s * 2.2 + 5, 2, 3), ray = cloud(c * 11 + 20 + lump * 2, s * 11 + 20, r * 5, 4), web = 1 - Math.abs(cloud(x * 6 + 9, y * 6 + 9, 5, 4) * 2 - 1), edge = .4 + (lump - .5) * .32, d = (r - edge) / (r < edge ? .09 : .4), ring = Math.exp(-d * d * 2.4) * clip((1 - r) * 4);
    const side = clip(.5 + (x * .75 - y * .35) * 1.1 + (lump - .5)), a = ring * (.25 + 1.15 * clip((ray - .36) * 2.6)) * (.35 + web ** 6 * 1.7);
    return [mix(255, 112, side), mix(112, 150, side), mix(58, 255, side), clip(a) * 215]; }));

  // Stars too far away to move, and a few near enough to flare
  const TINTS = ["255,255,255", "214,226,255", "168,196,255", "255,226,196", "255,170,128"];
  function stars(W, H, dpr){
    const c = sheet(Math.ceil((W + 60) * dpr), Math.ceil((H + 60) * dpr)), x = c.getContext("2d"), r = seeded(9), tint = () => TINTS[Math.floor(r() ** 1.6 * 5)]; x.scale(dpr, dpr);
    for (let i = W * H / 1150; i > 0; i--){ const px = r() * (W + 60), py = r() * (H + 60), big = r() ** 9; x.fillStyle = `rgba(${tint()},${.16 + .5 * r() * r() + big * .3})`; const s = .55 + big * 1.5; x.beginPath(); x.arc(px, py, s * .7, 0, 6.3); x.fill(); }
    x.globalCompositeOperation = "lighter";
    for (let i = Math.max(5, Math.round(W * H / 105000)); i > 0; i--){ const col = tint(), px = r() * W + 30, py = r() * H + 30, q = 5 + r() * 11, f = x.createRadialGradient(px, py, 0, px, py, q); [[0, .95], [.1, .5], [.35, .1], [1, 0]].forEach(([a, o]) => f.addColorStop(a, `rgba(${col},${o})`)); x.fillStyle = f; x.fillRect(px - q, py - q, q * 2, q * 2);
      for (let k = 0; k < 4; k++){ const an = .785 + k * 1.571, l = q * 1.5, b = x.createLinearGradient(px, py, px + Math.cos(an) * l, py + Math.sin(an) * l); b.addColorStop(0, `rgba(${col},.55)`); b.addColorStop(1, `rgba(${col},0)`); x.strokeStyle = b; x.lineWidth = .7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l); x.stroke(); } }
    return c;
  }

  return { seeded, gas, shell, stars, TINTS };
})();
