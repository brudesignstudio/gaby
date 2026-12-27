/* ---------- The hive mind: G.A.B.Y.'s brain, branching out into a digital forest. It's the background of every page ----------
   Every strand is one unbroken line: out of the brain, along the ground as a root, up a trunk, and out to the tip of a branch.
   Light runs along them both ways, so the whole forest reads as one mind. The trees are grown once per window size and kept as three pictures (far, middle, near);
   only the brain, the light and the tips are drawn fresh each time. */
const WEB = (() => {
  const c = $("#scene"), g = c.getContext("2d", { alpha:false }), soft = document.createElement("canvas"), sg = soft.getContext("2d"), TAU = 6.2832;
  let seed = 1; const r = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (seed - 1) / 2147483646 * (b - a); }, pick = a => a[Math.floor(r() * a.length)];
  const WARM = ["255,138,31", "255,138,31", "255,170,90", "214,122,62", "255,205,150"], COOL = ["92,134,224", "120,160,255", "92,134,224"];
  const BREATH = [.006, .014, .03];   // how much each picture swells as the forest breathes. The brain is the still point
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, layers = [], strands = [], tips = [], pulses = [], motes = [], tick = 0, last = 0, on = false, rush = 0;

  /* A limb and everything growing from it. Gives back one list of points per tip; strands that share a limb lie side by side and part where it forks */
  function limb(x, y, ang, len, depth, gap){
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len; let kids = [[]];
    if (depth){ const n = depth < 3 && r() < .35 ? 3 : 2, open = r(.62, .98); kids = [];
      for (let i = 0; i < n; i++){ let a = ang + (i / (n - 1) - .5) * open + r(-.1, .1); a += (-Math.PI / 2 - a) * .07; kids.push(...limb(ex, ey, Math.round(a / .1309) * .1309, len * r(.68, .86), depth - 1, gap)); } }
    return kids.map((p, k) => { const o = (k - (kids.length - 1) / 2) * Math.min(gap, gap * 15 / kids.length); return [[ex - Math.sin(ang) * o, ey + Math.cos(ang) * o], ...p]; });
  }
  /* Rounds the corners the way a circuit board does: straight runs, short bends */
  function bend(p){
    const out = [p[0]];
    for (let i = 1; i < p.length - 1; i++){ const [a, b, d] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, ld = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1, k = Math.min(la, ld) * .2, s = [b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la], e = [b[0] + (d[0] - b[0]) * k / ld, b[1] + (d[1] - b[1]) * k / ld];
      for (const t of [0, .5, 1]) out.push([0, 1].map(j => s[j] * (1 - t) ** 2 + 2 * b[j] * t * (1 - t) + e[j] * t * t)); }
    out.push(p.at(-1)); return out;
  }
  function add(points, layer, size, color, from, root = true){
    const p = bend(points), at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    strands.push({ p, joints:points.slice(from), root, at, long:at.at(-1), layer, size, color, from:at[Math.min(at.length - 1, from * 3)] }); tips.push({ x:p.at(-1)[0], y:p.at(-1)[1], layer, size, color, ph:r(0, TAU), sp:r(.6, 2.4), dot:r() < .5 });
  }
  // A tree is mostly one color, with a few strands of the other, so neighbors stay apart
  const hue = warm => pick((r() < .86) === warm ? WARM : COOL);
  function grow(){
    seed = 4211; strands = []; tips = []; const small = W < 700, sky = Math.min(cy + R * .8, H * .74), foot = sky + (H - sky) * .3;
    // The brain's own crown
    const n = small ? 7 : 11; for (let i = 0; i < n; i++){ const a = -Math.PI - .12 + i * (Math.PI + .24) / (n - 1) + r(-.06, .06), x = cx + Math.cos(a) * R * .97, y = cy + Math.sin(a) * R * .97, h = H * (small ? .06 : .095) * r(.8, 1.2);
      for (const p of limb(x, y, a, h, small ? 3 : 4, 2)) add([[cx + Math.cos(a) * R * .4, cy + Math.sin(a) * R * .4], [x, y], ...p], 1, .5, hue(i % 3 !== 1), 1); }
    // Far trees fill the skyline, the nearest ones frame the screen
    const trees = [], put = (x, s, layer, depth) => trees.push({ x, s, layer, depth });
    const far = Math.round(W / (small ? 46 : 62)), mid = Math.round(W / (small ? 110 : 165));
    for (let i = 0; i < far; i++) put((i + r(.1, .9)) / far * W * 1.1 - W * .05, r(.05, .17), 0, 3);
    for (let i = 0; i < mid; i++){ const x = (i + r(.15, .85)) / mid * W * 1.16 - W * .08; if (Math.abs(x - cx) > R * .75) put(x, r(.28, .46), 1, 4); }
    for (const f of small ? [-.03, 1.02] : [-.01, .21, .47, .95, 1.07]) if (Math.abs(f * W - cx) > Math.max(R * 1.45, W * .15)) put(f * W + r(-.02, .02) * W, r(.74, .98), 2, 5);
    trees.sort((a, b) => a.x - b.x).forEach((t, i) => {
      const { x, s, layer } = t, warm = r() < [.35, .6, .72][layer], fan = (i / (trees.length - 1) - .5) * 2.3, y = sky + (H * 1.02 - sky) * s ** 1.15, h = H * (.13 + .74 * s) * r(.9, 1.12), gap = .8 + 2.1 * s, crown = limb(x, y, -Math.PI / 2 + r(-.09, .09), h * .27, t.depth, gap), m = crown.length;
      crown.forEach((p, k) => { const q = (k - (m - 1) / 2), side = q * Math.min(gap, gap * 15 / m), a = [cx + Math.sin(fan) * R * 1.35 + q * .3, cy + Math.cos(fan) * R * 1.12 + (foot - cy - R) * .35], b = [cx + (x - cx) * .3, y + q * .3], e = [x + side, y], root = [.25, .5, .72, .88].map(u => [0, 1].map(j => a[j] * (1 - u) ** 2 + 2 * b[j] * u * (1 - u) + e[j] * u * u));
        add([[cx + Math.sin(fan) * R * .5, cy + Math.cos(fan) * R * .5], [cx + Math.sin(fan) * R * .95, cy + Math.cos(fan) * R * .95], a, ...root, e, ...p], layer, s, hue(warm), 7, k % 4 === 1); });
    });
    // Tips of neighboring branches touch, so the trees are joined above the ground too
    const joins = []; tips.forEach((a, i) => { if (r() > .3) return; const b = tips.slice(i + 1).find(b => b.layer === a.layer && Math.hypot(a.x - b.x, a.y - b.y) < 26 + 90 * a.size && Math.hypot(a.x - b.x, a.y - b.y) > 14); if (b) joins.push([a, b]); });
    layers = [0, 1, 2].map(l => {
      const k = document.createElement("canvas"), x = k.getContext("2d"); k.width = W * dpr; k.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineCap = x.lineJoin = "round"; const dim = [.3, .52, .7][l];
      const line = (p, from, to) => { x.beginPath(); for (let i = from; i <= to; i++) x[i > from ? "lineTo" : "moveTo"](p[i][0], p[i][1]); x.stroke(); };
      for (const s of strands) if (s.layer === l){ const split = Math.max(1, s.at.indexOf(s.from)); x.strokeStyle = `rgb(${s.color})`;
        if (s.root){ x.globalAlpha = dim * .62; x.lineWidth = .5 + .55 * s.size; line(s.p, 0, split); }
        x.globalAlpha = dim * r(.65, 1.1); x.lineWidth = .5 + .5 * s.size; line(s.p, split, s.p.length - 1);
        if (l && s.root) for (const [a, b] of s.joints.slice(0, -1)){ const q = 1.6 + 2.2 * s.size; x.globalAlpha = dim * 1.2; x.fillStyle = `rgb(${s.color})`; x.fillRect(a - q / 2, b - q / 2, q, q); } }   // a square joint, like the solder on a circuit board
      x.lineWidth = .6; for (const [a, b] of joins) if (a.layer === l){ x.globalAlpha = dim * .45; x.strokeStyle = `rgb(${a.color})`; x.beginPath(); x.moveTo(a.x, a.y); const e = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? [b.x - (b.x > a.x ? 1 : -1) * Math.abs(b.y - a.y), a.y] : [a.x, b.y - (b.y > a.y ? 1 : -1) * Math.abs(b.x - a.x)]; x.lineTo(...e); x.lineTo(b.x, b.y); x.stroke(); }
      // The glow around the strands
      const q = document.createElement("canvas"); q.width = Math.ceil(W / 5); q.height = Math.ceil(H / 5); q.getContext("2d").drawImage(k, 0, 0, q.width, q.height); x.globalCompositeOperation = "lighter"; x.globalAlpha = .55; x.drawImage(q, 0, 0, W, H); return k;
    });
    pulses = Array.from({ length:small ? 70 : 150 }, () => light({}, true)); motes = Array.from({ length:small ? 26 : 60 }, () => ({ x:r(0, W), y:r(0, H), v:r(5, 16), s:r(1, 2.4), ph:r(0, TAU), warm:r() < .65 }));
  }
  function light(u, anywhere){ const s = pick(strands); return Object.assign(u, { s, back:r() < .28, v:r(90, 210) * (.45 + s.size), len:r(26, 80) * (.4 + s.size), d:anywhere ? r(0, s.long) : 0, a:r(.6, 1), out:0 }); }
  const where = (s, d) => { let i = 1; while (i < s.at.length - 1 && s.at[i] < d) i++; const u = (d - s.at[i - 1]) / (s.at[i] - s.at[i - 1] || 1), a = s.p[i - 1], b = s.p[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, i]; };

  function size(){
    const m = $("#mind").getBoundingClientRect(), w = innerWidth, h = Math.max(c.offsetHeight, innerHeight), shown = m.width > 0, x = shown ? m.left + m.width / 2 : w * .5, y = shown ? m.top + scrollY + m.height / 2 : h * .45, q = shown ? Math.min(m.width, m.height) * MIND.SIZE : Math.min(w, h) * .2;
    if (w === W && Math.abs(h - H) < 2 && Math.abs(x - cx) < 3 && Math.abs(y - cy) < 3 && Math.abs(q - R) < 2) return shown ? m : null;
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = w; H = h; cx = x; cy = y; R = q; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); soft.width = Math.ceil(W / 7); soft.height = Math.ceil(H / 7); grow(); return shown ? m : null;
  }
  function draw(t){
    const m = size(), near = m ? Math.min(1, Math.max(0, m.bottom / (m.height * .7))) : 0, life = MIND.energy();
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#050B1C"); sky.addColorStop(.55, "#0D1B42"); sky.addColorStop(1, "#060C1E"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter"; g.lineCap = g.lineJoin = "round";
    const halo = (x, y, q, stops) => { const f = g.createRadialGradient(x, y, 0, x, y, q); stops.forEach(([a, col]) => f.addColorStop(a, col)); g.fillStyle = f; g.fillRect(0, 0, W, H); };
    halo(cx, cy + R * .8, Math.max(W, H) * .6, [[0, "rgba(44,74,160,.24)"], [.5, "rgba(30,52,120,.16)"], [1, "rgba(20,36,90,0)"]]); g.globalCompositeOperation = "source-over"; halo(cx, cy, R * 2.5, [[0, `rgba(196,98,34,${.62 + life * .25})`], [.4, "rgba(110,56,34,.42)"], [1, "rgba(40,30,60,0)"]]);
    const grown = BREATH.map((b, i) => 1 + b * (.5 + .5 * Math.sin(t * .32 - i * .5)));
    g.globalAlpha = 1; g.globalCompositeOperation = "screen"; layers.forEach((k, i) => { const z = grown[i]; g.drawImage(k, cx - cx * z, cy - cy * z, W * z, H * z); }); g.globalCompositeOperation = "lighter";
    const X = (x, l) => cx + (x - cx) * grown[l], Y = (y, l) => cy + (y - cy) * grown[l];
    for (const p of tips){ if (!p.dot && p.layer < 2) continue; const q = (p.layer ? 1.1 : .8) + 1.9 * p.size; g.globalAlpha = [.5, .75, .85][p.layer] * (.45 + .55 * Math.sin(t * p.sp + p.ph) ** 2); g.fillStyle = `rgb(${p.color})`; g.fillRect(X(p.x, p.layer) - q / 2, Y(p.y, p.layer) - q / 2, q, q); }
    for (const u of pulses){ const s = u.s, l = s.layer; if (u.out){ const [x, y] = u.back ? [cx, cy] : s.p.at(-1); if (u.back) continue; g.globalAlpha = u.out; g.fillStyle = "rgb(255,226,190)"; const q = (2 + 5 * s.size) * (1.6 - u.out * .6); g.fillRect(X(x, l) - q / 2, Y(y, l) - q / 2, q, q); continue; }
      const h0 = Math.max(0, u.d - u.len), h1 = Math.min(s.long, u.d), [a, b] = u.back ? [s.long - h1, s.long - h0] : [h0, h1], p = where(s, a), q = where(s, b);
      g.globalAlpha = u.a * [.6, .85, 1][l]; g.strokeStyle = u.a > .78 ? "rgb(255,226,190)" : `rgb(${s.color})`; g.lineWidth = .9 + 1.5 * s.size; g.beginPath(); g.moveTo(X(p[0], l), Y(p[1], l)); for (let i = p[2]; i < q[2]; i++) g.lineTo(X(s.p[i][0], l), Y(s.p[i][1], l)); g.lineTo(X(q[0], l), Y(q[1], l)); g.stroke(); }
    for (const o of motes){ g.globalAlpha = .16 + .3 * Math.sin(t * .8 + o.ph) ** 2; g.fillStyle = o.warm ? "rgb(255,180,110)" : "rgb(130,165,255)"; g.fillRect(o.x + Math.sin(t * .3 + o.ph) * 9, o.y, o.s, o.s); }
    MIND.brain(g, cx, cy, R);
    sg.globalCompositeOperation = "copy"; sg.drawImage(c, 0, 0, soft.width, soft.height); g.globalAlpha = .3; g.drawImage(soft, 0, 0, W, H);
    // Quieter behind the greeting, and on the pages below Home, so the words stay easy to read
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (near && cx > W * .6){ const v = g.createLinearGradient(0, 0, W * .56, 0); v.addColorStop(0, `rgba(6,13,32,${.8 * near})`); v.addColorStop(.62, `rgba(6,13,32,${.66 * near})`); v.addColorStop(1, "rgba(6,13,32,0)"); g.fillStyle = v; g.fillRect(0, 0, W * .56, H); }
    else if (near){ const v = g.createLinearGradient(0, cy + R, 0, H); v.addColorStop(0, "rgba(6,13,32,0)"); v.addColorStop(.35, `rgba(6,13,32,${.6 * near})`); v.addColorStop(1, `rgba(6,13,32,${.7 * near})`); g.fillStyle = v; g.fillRect(0, cy + R, W, H); }
    if (near < 1){ g.fillStyle = `rgba(6,13,32,${.45 * (1 - near)})`; g.fillRect(0, 0, W, H); }
  }
  // About 30 pictures a second, which is plenty for this and easier on a laptop's battery. It rests while a record is open over it, but not Settings, where it can be turned on and off
  function frame(ms){
    if (document.hidden || still()){ on = false; return; } requestAnimationFrame(frame); if (ms - last < 30 || $("dialog:modal:not(#set)")) return;
    const dt = Math.min(.08, (ms - last) / 1000); last = ms; tick += dt; rush *= .965; const fast = dt * (1 + rush * 3.5 + MIND.energy() * 1.2);
    for (const u of pulses){ if (u.out){ u.out -= dt * 2.2; if (u.out <= 0) light(u); } else if ((u.d += u.v * fast) > u.s.long + u.len) u.out = 1; }
    for (const o of motes){ o.y -= o.v * dt; if (o.y < -4) o.y = H + 4; }
    draw(tick);
  }
  const start = () => { if (plain()) return; if (still()){ rush = 0; return draw(tick); } if (!on){ on = true; last = performance.now(); requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", start); ["resize", "scroll"].forEach(e => addEventListener(e, () => { if (still()) start(); }, { passive:true }));
  // Going to another page sends a wave of light out through the forest
  addEventListener("hashchange", () => { if (still()) return; rush = 1; pulses.forEach((u, i) => { if (i % 3 === 0){ light(u); u.back = false; } }); });
  return { start };
})();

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
