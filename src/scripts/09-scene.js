/* ---------- The night valley behind the glass, and the glass that bends it ----------
   Glass only looks like glass with something behind it. The ridges are drawn once, the same every time, and only again if the window's width changes. */
function drawScene(){
  const c = $("#scene"), W = innerWidth, H = Math.max(c.offsetHeight, innerHeight), dpr = Math.min(devicePixelRatio || 1, 1.5), g = c.getContext("2d");
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  c.width = W * dpr; c.height = H * dpr; g.scale(dpr, dpr);
  const fade = (y0, y1, ...stops) => { const f = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([at, col]) => f.addColorStop(at, col)); return f; };
  g.fillStyle = fade(0, H, [0, "#070E22"], [.3, "#10234E"], [.5, "#2A3A66"], [.62, "#5C4149"], [1, "#0A1328"]); g.fillRect(0, 0, W, H);
  // The last light, low in the gap between the mountains
  const R = Math.max(W, H) * .5, sun = g.createRadialGradient(W * .56, H * .6, 0, W * .56, H * .6, R);
  sun.addColorStop(0, "rgba(255,158,72,.62)"); sun.addColorStop(.22, "rgba(226,122,58,.34)"); sun.addColorStop(1, "rgba(120,70,60,0)"); g.fillStyle = sun; g.fillRect(0, 0, W, H);
  /* Each ridge is a few octaves of smooth noise, lifted at the sides so the valley opens in the middle */
  const ridge = (base, tall, rough, lift, top, bottom, trees) => {
    const waves = [1, 2.3, 5.1, 11, 23, 47].map((f, i) => { const p = Array.from({ length:80 }, rnd); return x => { const t = x * f * 1.6 + i * 3.7, n = Math.floor(t), s = t - n, e = s * s * (3 - 2 * s); return ((p[n % 80] * (1 - e) + p[(n + 1) % 80] * e) - .5) * rough ** i; }; });
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 2; x += trees ? 3 : 2){ const u = x / Math.max(W, 700), v = Math.abs(x / W - .56) * 1.7; g.lineTo(x, H * (base - tall * waves.reduce((s, w) => s + w(u), 0) - lift * v ** 1.6) - (trees ? rnd() ** 2 * trees : 0)); }
    g.lineTo(W + 2, H); g.closePath(); g.fillStyle = fade(H * (base - tall - lift * .6), H * (base + .3), [0, top], [1, bottom]); g.fill();
  };
  const mist = (y, h, a) => { g.fillStyle = fade(H * (y - h), H * (y + h), [0, "rgba(190,170,176,0)"], [.5, `rgba(190,170,176,${a})`], [1, "rgba(190,170,176,0)"]); g.fillRect(0, H * (y - h), W, H * h * 2); };
  ridge(.6, .13, .5, .16, "#3B4670", "#6A4D56"); mist(.64, .09, .16);
  ridge(.67, .13, .5, .3, "#26345F", "#40384F"); mist(.72, .08, .1);
  ridge(.77, .12, .52, .38, "#17254B", "#232B4A"); mist(.83, .07, .06);
  ridge(.88, .09, .5, .4, "#0F1A38", "#111C3A", 9);
  ridge(.98, .07, .5, .34, "#081024", "#060C1C", 20);
  // Darker at the top, where the bar and the headings sit, and a little grain so the sky doesn't show bands
  g.fillStyle = fade(0, H, [0, "rgba(5,10,24,.5)"], [.45, "rgba(5,10,24,.2)"], [1, "rgba(5,10,24,.3)"]); g.fillRect(0, 0, W, H);
  const n = document.createElement("canvas"); n.width = n.height = 256; const q = n.getContext("2d"), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4){ d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 7; } q.putImageData(d, 0, 0);
  g.fillStyle = g.createPattern(n, "repeat"); g.fillRect(0, 0, W, H);
}
drawScene();
{ let w = innerWidth, t; addEventListener("resize", () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(drawScene, 120); }); }

/* The bend at the edge of real glass. A small picture says how far to shift each point behind the surface: none in the middle, more toward the rim.
   Only Chrome and Edge can use one on what's behind an element. Safari and Firefox keep the blur and the rim. */
const LENS = "chrome" in window && /Chrome\//.test(navigator.userAgent) && !IOS && !matchMedia("(prefers-reduced-transparency:reduce)").matches;
function lensFor(w, h, r){
  const id = `lens-${w}-${h}-${r}`; if (document.getElementById(id)) return id;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), px = g.createImageData(w, h), D = px.data, edge = Math.min(20, h * .36);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4){
    // Distance in from a rounded rectangle's edge, and which way that edge faces
    const X = x + .5 - w / 2, Y = y + .5 - h / 2, ax = Math.abs(X) - (w / 2 - r), ay = Math.abs(Y) - (h / 2 - r), corner = ax > 0 && ay > 0, len = Math.hypot(ax, ay) || 1;
    const inside = r - (corner ? len : Math.max(ax, ay)), nx = corner ? ax / len : ax > ay ? 1 : 0, ny = corner ? ay / len : ax > ay ? 0 : 1, k = Math.max(0, 1 - Math.max(0, inside) / edge) ** 2;
    D[i] = 128 - Math.sign(X) * nx * k * 127; D[i + 1] = 128 - Math.sign(Y) * ny * k * 127; D[i + 2] = 128; D[i + 3] = 255;
  }
  g.putImageData(px, 0, 0);
  $("#lenses").insertAdjacentHTML("beforeend", `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="map" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="map" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter>`);
  return id;
}
if (LENS){
  const fit = new ResizeObserver(es => { for (const { target:el } of es){
    const bar = el.id === "top", s = bar ? getComputedStyle(el, "::before") : getComputedStyle(el), w = Math.round(bar ? parseFloat(s.width) : el.offsetWidth), h = Math.round(bar ? parseFloat(s.height) : el.offsetHeight);
    if (!w || !h) continue; const old = el.dataset.lens, id = lensFor(w, h, Math.min(parseFloat(s.borderTopLeftRadius) || 0, h / 2, w / 2)); if (old === id) continue;
    el.dataset.lens = id; el.style.setProperty("--lens", `url(#${id})`);
    if (old && !$(`[data-lens="${old}"]`)) document.getElementById(old)?.remove();
  } });
  [$("#top"), ...$$(".floats a"), $("#ask span")].forEach(el => fit.observe(el));
}
