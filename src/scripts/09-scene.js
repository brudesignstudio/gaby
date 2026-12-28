/* ---------- The hive mind: G.A.B.Y.'s brain, feeding an enchanted forest. It's the background of every page ----------
   Her light leaves the brain orange, runs along the ground as a root, glows gold and green up the trunk, and opens into blue leaves. Every strand is one unbroken line from her to a branch tip, and light runs along it.
   The trees are painted once per window size and kept as three pictures (far, middle, near); only the brain, the moving light and the twinkling leaves are drawn fresh each time. */
const WEB = (() => {
  const c = $("#scene"), g = c.getContext("2d", { alpha:false }), soft = document.createElement("canvas"), sg = soft.getContext("2d"), TAU = 6.2832;
  let seed = 1; const r = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (seed - 1) / 2147483646 * (b - a); }, pick = a => a[Math.floor(r() * a.length)];
  // The color of her light on its way from the brain (0), up the trunk (about .5), to the last leaf (1)
  const STOPS = [[0, 255, 138, 31], [.3, 250, 156, 52], [.42, 232, 214, 84], [.5, 112, 206, 62], [.62, 26, 150, 82], [.8, 36, 128, 176], [1, 92, 120, 240]];
  const TONE = Array.from({ length:65 }, (_, i) => { const u = i / 64, k = Math.max(1, STOPS.findIndex(q => q[0] >= u)), a = STOPS[k - 1], b = STOPS[k], f = (u - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(n => Math.round(a[n] + (b[n] - a[n]) * f)).join(); }), tone = u => TONE[Math.round(Math.min(1, Math.max(0, u)) * 64)];
  const LEAF = ["30,84,206", "36,116,214", "28,142,172", "70,84,214", "92,160,236", "40,104,226", "128,92,210"], BLOOM = ["255,104,190", "232,140,255", "196,236,255"], puffs = {};
  /* The wind. Trunks stay planted and the crowns lean back and forth, more the higher and nearer they are, with a slower ripple running through */
  const LEAN = [2.2, 5, 8], PAD = 14, STRIP = 14; let ground = 1;
  const sway = (y, l, t) => { const k = Math.max(0, 1 - y / ground); return still() ? 0 : k * LEAN[l] * (Math.sin(t * .95 + l * .9) + .45 * Math.sin(t * 1.7 + y * .014 + l * 2)); };
  function wave(k, l, t){ const n = k.width / W; for (let y = 0; y < H; y += STRIP){ const h = Math.min(STRIP, H - y); g.drawImage(k, 0, Math.round(y * n), k.width, Math.round(h * n), sway(y, l, t) - PAD, y, W + PAD * 2, h); } }
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, layers = [], strands = [], tips = [], pulses = [], motes = [], spark = [], glows = [], hearts = [], smoke = [], shine = [], tick = 0, last = 0, on = false, rush = 0;

  /* A soft, uneven cloud of one color. Leaves, mist and smoke are all made of these */
  function puff(color){
    const list = puffs[color] ||= Array.from({ length:3 }, () => { const k = document.createElement("canvas"), x = k.getContext("2d"); k.width = k.height = 160;
      for (let i = 0; i < 54; i++){ const a = r(0, TAU), d = r() ** .75 * 52, q = r(8, 30) * (1 - d / 100), px = 80 + Math.cos(a) * d, py = 80 + Math.sin(a) * d, f = x.createRadialGradient(px, py, 0, px, py, q); f.addColorStop(0, `rgba(${color},.2)`); f.addColorStop(1, `rgba(${color},0)`); x.fillStyle = f; x.fillRect(px - q, py - q, q * 2, q * 2); } return k; });
    return pick(list);
  }
  const cloud = (x, color, px, py, w, h, a) => { x.globalAlpha = Math.min(1, a); x.drawImage(puff(color), px - w / 2, py - h / 2, w, h); };
  /* A crooked limb and everything growing from it. Notes the limb itself for painting, and gives back one list of points per tip. The strands inside braid around each other */
  function limb(x, y, ang, len, wide, depth, up, out){
    const n = depth > 2 ? 3 : 2, p = [[x, y]]; let a = ang; for (let i = 0; i < n; i++){ a += r(-.24, .24); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; p.push([x, y]); }
    out.push({ p, w0:wide, w1:depth ? wide * .66 : .4, t0:up, t1:up + (1 - up) * (depth ? .34 : 1) }); let kids = [[]];
    if (depth){ const m = up < .5 || r() < .16 ? 3 : 2, open = r(.85, 1.35); kids = []; for (let i = 0; i < m; i++) kids.push(...limb(x, y, a + (i / (m - 1) - .5) * open + r(-.14, .14), len * r(.64, .9), wide * r(.5, .66), depth - 1, up + (1 - up) * .34, out)); }
    return kids.map((q, k) => [...p.slice(1).map((v, j) => { const o = Math.sin(k * 2.4 + j * 1.5) * wide * .36; return [v[0] - Math.sin(ang) * o, v[1] + Math.cos(ang) * o]; }), ...q]);
  }
  /* Bark: a dark tapering shape with her light glowing down the middle of it */
  function bark(x, { p:q, w0, w1, t0, t1, flare = 0 }, dim){
    const p = bend(q), n = p.length - 1, a = p[0], b = p[n], fill = (k, col, al) => { const L = [], Q = []; p.forEach((v, i) => { const u = p[Math.max(0, i - 1)], w = p[Math.min(n, i + 1)], d = Math.hypot(w[0] - u[0], w[1] - u[1]) || 1, h = (w0 + (w1 - w0) * i / n) * (1 + flare * (1 - i / n) ** 4) * k / 2, nx = -(w[1] - u[1]) / d * h, ny = (w[0] - u[0]) / d * h; L.push([v[0] + nx, v[1] + ny]); Q.unshift([v[0] - nx, v[1] - ny]); });
      const f = x.createLinearGradient(a[0], a[1], b[0], b[1]); [0, .5, 1].forEach(s => f.addColorStop(s, `rgba(${col || tone(t0 + (t1 - t0) * s)},${al})`)); x.globalAlpha = 1; x.fillStyle = f; x.beginPath(); [...L, ...Q].forEach((v, i) => x[i ? "lineTo" : "moveTo"](v[0], v[1])); x.fill(); };
    x.globalCompositeOperation = "source-over"; fill(1.4, "3,12,20", .22 * dim); fill(1.08, "4,16,22", .78 * dim); x.globalCompositeOperation = "lighter"; const high = t0 > .6 ? .5 : 1; fill(.9, "", .1 * dim * high); fill(.45, "", .13 * dim * high);
    // Fibers twisting up the bark, bright ones and dark ones
    const m = w0 < 5 ? 0 : Math.round(Math.min(34, w0 * .55)); x.lineCap = "round"; for (let k = 0; k < m; k++){ const ph = r(0, TAU), f = r(1.4, 4.2), dark = k % 3 === 0; x.globalCompositeOperation = dark ? "source-over" : "lighter"; x.globalAlpha = dim * (dark ? .5 : r(.1, .42)); x.strokeStyle = `rgb(${dark ? "3,16,18" : tone(t0 + (t1 - t0) * r(0, .8) - r(0, .05))})`; x.lineWidth = dark ? r(.8, 2.4) : r(.5, 1.5); x.beginPath();
      for (let i = 0; i <= n * 3; i++){ const u = i / (n * 3), z = Math.min(n - 1, Math.floor(u * n)), g2 = u * n - z, A = p[z], B = p[z + 1], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, h = (w0 + (w1 - w0) * u) * (1 + flare * (1 - u) ** 4) * .5 * Math.sin(ph + u * f * 2); x[i ? "lineTo" : "moveTo"](A[0] + (B[0] - A[0]) * g2 - (B[1] - A[1]) / d * h, A[1] + (B[1] - A[1]) * g2 + (B[0] - A[0]) / d * h); } x.stroke(); }
  }
  /* Rounds the corners the way a circuit board does: straight runs, short bends */
  function bend(p){
    const out = [p[0]];
    for (let i = 1; i < p.length - 1; i++){ const [a, b, d] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, ld = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1, k = Math.min(la, ld) * .46, s = [b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la], e = [b[0] + (d[0] - b[0]) * k / ld, b[1] + (d[1] - b[1]) * k / ld];
      for (const t of [0, .5, 1]) out.push([0, 1].map(j => s[j] * (1 - t) ** 2 + 2 * b[j] * t * (1 - t) + e[j] * t * t)); }
    out.push(p.at(-1)); return out;
  }
  function strand(x, points, layer, size, from, dim, root){
    const p = bend(points), at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const long = at.at(-1), cut = Math.min(at.length - 2, from * 3), s = { p, at, long, layer, size, from:at[cut] || 1 }; strands.push(s);
    x.globalCompositeOperation = "lighter"; x.lineWidth = .45 + .5 * size;
    for (let i = root ? 0 : cut; i < p.length - 1; i += 3){ x.globalAlpha = dim * (i < cut ? .42 : .3); x.strokeStyle = `rgb(${tone(ripe(s, at[i]))})`; x.beginPath(); x.moveTo(p[i][0], p[i][1]); for (let j = i + 1; j <= Math.min(i + 3, p.length - 1); j++) x.lineTo(p[j][0], p[j][1]); x.stroke(); }
    return p.at(-1);
  }
  /* How far along its way from brain to leaf the light is, at a distance d down a strand */
  const ripe = (s, d) => d < s.from ? .42 * d / s.from : .42 + .58 * (d - s.from) / (s.long - s.from || 1);
  /* The leaves around one tip: glowing cloud, fine speckles, now and then a blossom. behind: the part that goes in back of the branches */
  function leaves(x, [tx, ty], q, layer, dim, behind){
    x.globalCompositeOperation = "lighter";
    if (behind){ for (let i = 0; i < 2; i++) cloud(x, pick(LEAF), tx + r(-.4, .4) * q, ty + r(-.35, .35) * q, q * r(1.5, 2.5), q * r(1.2, 1.9), dim * .5); return; }
    if (r() < .5) cloud(x, pick(LEAF), tx + r(-.4, .4) * q, ty + r(-.4, .3) * q, q * r(.8, 1.5), q * r(.7, 1.2), dim * .55);
    const n = layer ? 16 : 6; for (let i = 0; i < n; i++){ const a = r(0, TAU), d = r() ** .6 * q * .85, w = r(.7, 1.3 + layer * .7); x.globalAlpha = dim * r(.25, .95); x.fillStyle = `rgb(${pick(LEAF)})`; x.beginPath(); x.ellipse(tx + Math.cos(a) * d, ty + Math.sin(a) * d * .8, w, w * .6, a, 0, TAU); x.fill(); }
    if (r() < (layer ? .3 : .12)){ const bx = tx + r(-.5, .5) * q, by = ty + r(-.5, .4) * q, col = pick(BLOOM); cloud(x, col, bx, by, q * .7, q * .6, dim * .5); for (let i = 0; i < 5; i++){ x.globalAlpha = dim * r(.6, 1); x.fillStyle = `rgb(${col})`; x.beginPath(); x.arc(bx + r(-.2, .2) * q, by + r(-.16, .16) * q, r(.6, 1 + layer * .6), 0, TAU); x.fill(); } tips.push({ x:bx, y:by, layer, q:q * .55, color:col, ph:r(0, TAU), sp:r(.7, 2.2) }); }
  }
  /* The whole crown of a tree: banks of cloud with thousands of small leaves, so branches show through as dark lines */
  function crownOf(x, tip, q, layer, dim, Z, heart){
    const xs = tip.map(p => p[0]), ys = tip.map(p => p[1]), l = Math.min(...xs), w = Math.max(...xs) - l, u = Math.min(...ys), h = Math.max(...ys) - u, mx = l + w / 2, my = u + h * .5, at = () => { const a = r(0, TAU), d = r() ** .55; return [mx + Math.cos(a) * d * w * .56, my + Math.sin(a) * d * h * .58]; };
    x.globalCompositeOperation = "source-over"; for (let i = 0; i < 7; i++){ const [a, b] = at(); cloud(x, "8,34,74", a, b, w * .6, h * .7, dim * .5); }
    x.globalCompositeOperation = "lighter"; for (let i = 0; i < (layer ? 26 : 9); i++){ const [a, b] = at(), z = r(.22, .46); cloud(x, pick(LEAF), a, b, w * z, w * z * r(.6, .85), dim * r(.22, .5)); }
    if (layer) for (let k = 0; k < 3; k++) glows.push({ x:mx + r(-.2, .2) * w, y:my + r(-.15, .15) * h, w:w * r(.45, .7), dx:w * .16, dy:h * .1, ph:r(0, TAU), layer, k:puff(pick(LEAF.slice(1, 5))), a:dim });
    if (heart){ const [a, b] = heart, z = w * .15; x.globalCompositeOperation = "lighter"; cloud(x, "60,190,190", a, b, z * 3.4, z * 3.6, dim * .7); cloud(x, "170,240,250", a, b, z * 1.5, z * 2.3, dim * .9); cloud(x, "235,252,255", a, b + z * .2, z * .8, z * 1.5, dim); hearts.push({ x:a, y:b, w:z * 2.4, h:z * 3, k:puff("150,232,245"), layer, a:dim * .75, ph:r(0, TAU), sp:1.1 }); }
    const main = x; return n => { [main, ...Z].forEach(x => x.globalCompositeOperation = "lighter");
      if (layer) for (let i = 0; i < n * .16; i++){ const [a, b] = at(), col = r() < .72 ? BLOOM[0] : BLOOM[1], z = r(.18, .42) * q, x = pick([main, main, ...Z]); cloud(x, col, a, b, z * 2.6, z * 2, dim * .8); x.fillStyle = `rgb(${col})`; for (let j = 0; j < 9; j++){ x.globalAlpha = dim * r(.5, 1); x.beginPath(); x.ellipse(a + r(-z, z), b + r(-z, z) * .7, r(.8, 2.1), r(.6, 1.2), r(0, 3), 0, TAU); x.fill(); } }
      if (layer) for (let i = 0; i < n * .05; i++){ let [a, b] = at(), d = r(0, TAU); main.globalAlpha = dim * r(.35, .8); main.strokeStyle = `rgb(${BLOOM[r() < .8 ? 0 : 1]})`; main.lineWidth = r(.5, 1.1); main.beginPath(); main.moveTo(a, b); for (let j = 0; j < 5; j++){ d += r(-.7, .7); a += Math.cos(d) * q * .16; b += Math.sin(d) * q * .11; main.lineTo(a, b); } main.stroke(); }
      for (let i = 0; i < n; i++){ const [a, b] = at(), z = r(1.5, q * .32), col = r() < .06 ? pick(BLOOM) : pick(LEAF), x = pick([main, ...Z]); x.fillStyle = `rgb(${col})`; for (let j = 0; j < 5; j++){ const c = r(.5, 1 + layer * .55); x.globalAlpha = dim * r(.3, .95); x.beginPath(); x.ellipse(a + r(-z, z), b + r(-z, z) * .7, c, c * .6, r(0, 3), 0, TAU); x.fill(); } } };
  }
  function grow(){
    seed = 9127; strands = []; tips = []; glows = []; hearts = []; const small = W < 700, sky = Math.min(cy + R * .8, H * .74), foot = sky + (H - sky) * .3, big = Math.max(W, H); ground = H * .97; shine = [0, 1].map(() => { const k = document.createElement("canvas"); k.width = W; k.height = H; return k; }); const Z = shine.map(k => k.getContext("2d"));
    layers = [0, 1, 2].map(() => { const k = document.createElement("canvas"); k.width = W * dpr; k.height = H * dpr; k.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0); return k; }); const X = layers.map(k => k.getContext("2d")), DIM = [.5, .8, .95];
    // Mist: teal in the middle, rust and dark smoke toward the edges
    const mist = (x, col, n, x0, x1, y0, y1, w, a, op = "source-over") => { x.globalCompositeOperation = op; for (let i = 0; i < n; i++){ const q = big * w * r(.6, 1.4); cloud(x, col, r(x0, x1) * W, r(y0, y1) * H, q, q * r(.4, .7), a); } }, line = sky / H;
    mist(X[0], "24,116,100", small ? 7 : 14, 0, 1, line - .26, line + .14, .42, .34, "lighter"); mist(X[0], "20,58,140", small ? 6 : 11, 0, 1, 0, line - .1, .5, .32, "lighter"); mist(X[0], "112,44,22", 5, .9, 1.06, 0, .5, .4, .4); mist(X[0], "96,40,24", 4, -.06, .06, .5, 1, .4, .4); mist(X[0], "2,6,14", small ? 9 : 20, 0, 1, 0, .8, .34, .62); mist(X[0], "30,130,84", small ? 4 : 9, 0, 1, line - .12, line + .1, .3, .3, "lighter");
    // The far trees are little more than glowing clouds. The nearest ones frame the screen
    const trees = [], put = (x, s, layer, depth) => trees.push({ x, s, layer, depth }), far = Math.round(W / (small ? 74 : 104)), mid = Math.round(W / (small ? 150 : 215));
    for (let i = 0; i < far; i++) put((i + r(.1, .9)) / far * W * 1.1 - W * .05, r(.05, .18), 0, 3);
    for (let i = 0; i < mid; i++){ const x = (i + r(.2, .8)) / mid * W * 1.12 - W * .06; if (Math.abs(x - cx) > R * 1.1) put(x, r(.28, .46), 1, 4); }
    for (const f of small ? [-.02, 1.03] : [.03, .33, .945]) if (Math.abs(f * W - cx) > Math.max(R * 1.45, W * .13)) put(f * W + r(-.01, .01) * W, r(.76, .92), 2, 5);
    trees.sort((a, b) => a.x - b.x).forEach((v, i) => v.fan = (i / Math.max(1, trees.length - 1) - .5) * 2.3);
    for (const { x, s, layer, depth, fan } of trees.sort((a, b) => a.s - b.s)){
      const g2 = X[layer], dim = DIM[layer], y = sky + (H * 1.01 - sky) * s ** 1.15, h = H * (.15 + .7 * s) * r(.92, 1.1), wide = 3 + 96 * s ** 1.3, limbs = [], crown = limb(x, y, -Math.PI / 2 + r(-.08, .08), h * .25, wide, depth, .42, limbs), q = h * (layer ? .1 : .16);
      const a = [cx + Math.sin(fan) * R * 1.35, cy + Math.cos(fan) * R * 1.12 + (foot - cy - R) * .35], b = [cx + (x - cx) * .32, y + wide * .5], away = Math.sign(x - cx) || 1, e = [x - away * wide * .5, y + wide * .12], root = [.2, .42, .62, .8, .93].map(u => [a[0] * (1 - u) ** 2 + 2 * b[0] * u * (1 - u) + e[0] * u * u + r(-1, 1) * wide * .22, a[1] * (1 - u) ** 2 + 2 * b[1] * u * (1 - u) + e[1] * u * u + r(-1, 1) * wide * .3]);
      const out = [cx + Math.sin(fan) * R * .95, cy + Math.cos(fan) * R * .95], tip = crown.map(p => p.at(-1));
      // Light pooled behind the trunk, then leaves, bark, strands and the front leaves
      g2.globalCompositeOperation = "lighter"; cloud(g2, "70,190,110", x, y - h * .22, h * .5, h * .62, dim * .32); cloud(g2, "24,120,84", x, y - h * .16, h * 1.2, h * .5, dim * .55); cloud(g2, "70,190,40", x, y + h * .015, wide * 4.2, h * .13, dim * .85); limbs[0].flare = 1.1; const scatter = crownOf(g2, tip, q, layer, dim, Z, layer && [x + r(-.02, .02) * h, y - h * .44]); tip.forEach((p, i) => i % 2 || leaves(g2, p, q, layer, dim, true));
      if (layer){ bark(g2, { p:[out, a, ...root, [x, y - wide * .3]], w0:2 + 4 * s, w1:wide * .34, t0:.02, t1:.36 }, dim * .8); const spread = [];   // the root that feeds it, then the ones it puts down itself
        for (let k = 0; k < 13; k++) limb(x + (k / 12 - .5) * wide * 1.5, y - wide * .1, Math.PI * (1.06 - k * .094) + r(-.12, .12), h * r(.06, .15), wide * r(.12, .22), 2, .5, spread); spread.forEach(l => { l.t0 = .54; l.t1 = .62; bark(g2, l, dim * .32); }); }
      limbs.sort((a, b) => a.w0 - b.w0).forEach(l => bark(g2, l, dim));
      g2.globalCompositeOperation = "lighter"; cloud(g2, "255,196,70", x, y - h * .13, wide * 1.5, h * .24, dim * .8); cloud(g2, "255,150,50", x, y - h * .08, wide * .9, h * .15, dim * .7);   // her light, still gold, in the heart of the trunk
      if (layer) hearts.push({ x, y:y - h * .12, w:wide * 1.3, h:h * .24, k:puff("236,236,96"), layer, a:dim * .7, ph:r(0, TAU), sp:.8 });
      crown.forEach((p, k) => { const o = Math.sin(k * 2.4) * wide * .4, thin = (v, i = 0) => { const z = Math.sin(k * 2.4 + i * 1.7) * wide * .2; return [v[0] + z * .5, v[1] + z]; }; strand(g2, [[cx + Math.sin(fan) * R * .5, cy + Math.cos(fan) * R * .5], out, thin(a), ...root.map(thin), [x + o, y], ...p], layer, s, 8, dim, k % (layer ? 5 : 6) === 1); });
      scatter(layer ? 90 + Math.round(420 * s) : 26); tip.forEach((p, i) => i % 2 && leaves(g2, p, q, layer, dim * .8, false));
    }
    // Her own crown: the brain is the heart of the tallest tree
    const n = small ? 6 : 9, own = []; for (let i = 0; i < n; i++){ const a = -Math.PI - .1 + i * (Math.PI + .2) / (n - 1) + r(-.07, .07), x = cx + Math.cos(a) * R * .93, y = cy + Math.sin(a) * R * .93, limbs = [], h = H * (small ? .075 : .115) * r(.85, 1.15); own.push({ a, limbs, crown:limb(x, y, a, h, small ? 8 : 13, 3, .3, limbs), x, y }); }
    const q = H * (small ? .035 : .052), scatter = crownOf(X[1], own.flatMap(o => o.crown.map(p => p.at(-1))), q, 1, .8, Z); for (const o of own) o.crown.forEach(p => leaves(X[1], p.at(-1), q, 1, .8, true));
    for (const o of own){ o.limbs.forEach(l => bark(X[1], l, .85)); o.crown.forEach(p => strand(X[1], [[cx + Math.cos(o.a) * R * .4, cy + Math.sin(o.a) * R * .4], [o.x, o.y], ...p], 1, .5, 1, .8, true)); o.crown.forEach(p => leaves(X[1], p.at(-1), q, 1, .75, false)); }
    scatter(small ? 130 : 420);
    mist(X[2], "3,8,18", small ? 5 : 9, -.05, 1.05, .9, 1.06, .3, .75); mist(X[2], "48,170,140", small ? 3 : 7, 0, 1, line + .05, .98, .3, .16, "lighter");
    // Nothing grows in front of her
    [...X, ...Z].forEach(x => { const f = x.createRadialGradient(cx, cy, 0, cx, cy, R * 1.4); f.addColorStop(0, "rgba(0,0,0,.94)"); f.addColorStop(.5, "rgba(0,0,0,.88)"); f.addColorStop(.75, "rgba(0,0,0,.5)"); f.addColorStop(1, "rgba(0,0,0,0)"); x.globalCompositeOperation = "destination-out"; x.globalAlpha = 1; x.fillStyle = f; x.fillRect(cx - R * 1.4, cy - R * 1.4, R * 2.4, R * 2.4); }); const clear = p => Math.hypot(p.x - cx, p.y - cy) > R * 1.2; tips = tips.filter(clear); hearts = hearts.filter(clear);
    smoke = Array.from({ length:small ? 6 : 12 }, (_, i) => { const dark = i % 3 > 0, left = i % 2; return { x:(left ? r(-.05, .24) : r(.8, 1.05)) * W, y:r(.3, .98) * H, w:big * r(.16, .34), k:puff(dark ? "2,7,10" : "24,110,120"), op:dark ? "source-over" : "lighter", a:dark ? .7 : .34, ph:r(0, TAU) }; });
    // The glow around everything
    layers.forEach((k, l) => { const s = document.createElement("canvas"), x = X[l]; s.width = Math.ceil(W / 6); s.height = Math.ceil(H / 6); s.getContext("2d").drawImage(k, 0, 0, s.width, s.height); x.globalCompositeOperation = "lighter"; x.globalAlpha = .22; x.drawImage(s, 0, 0, W, H); });
    spark = BLOOM.map(puff); pulses = Array.from({ length:small ? 70 : 150 }, () => light({}, true)); motes = Array.from({ length:small ? 30 : 70 }, () => ({ x:r(0, W), y:r(0, H), v:r(4, 14), s:r(1, 2.6), ph:r(0, TAU), color:pick(["150,225,255", "255,205,120", "190,240,150", "255,200,240"]) }));
  }
  function light(u, anywhere){ const s = pick(strands); return Object.assign(u, { s, back:r() < .14, v:r(90, 210) * (.45 + s.size), len:r(26, 80) * (.4 + s.size), d:anywhere ? r(0, s.long) : 0, a:r(.6, 1), out:0 }); }
  const where = (s, d) => { let i = 1; while (i < s.at.length - 1 && s.at[i] < d) i++; const u = (d - s.at[i - 1]) / (s.at[i] - s.at[i - 1] || 1), a = s.p[i - 1], b = s.p[i]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, i]; };

  function size(){
    const m = $("#mind").getBoundingClientRect(), w = innerWidth, h = Math.max(c.offsetHeight, innerHeight), shown = m.width > 0, x = shown ? m.left + m.width / 2 : w * .5, y = shown ? m.top + scrollY + m.height / 2 : h * .45, q = shown ? Math.min(m.width, m.height) * MIND.SIZE : Math.min(w, h) * .2;
    if (w === W && Math.abs(h - H) < 2 && Math.abs(x - cx) < 3 && Math.abs(y - cy) < 3 && Math.abs(q - R) < 2) return shown ? m : null;
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = w; H = h; cx = x; cy = y; R = q; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); soft.width = Math.ceil(W / 7); soft.height = Math.ceil(H / 7); grow(); return shown ? m : null;
  }
  function draw(t){
    const m = size(), near = m ? Math.min(1, Math.max(0, m.bottom / (m.height * .7))) : 0, life = MIND.energy();
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#040A1A"); sky.addColorStop(.6, "#07262F"); sky.addColorStop(1, "#030A0C"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter"; g.lineCap = g.lineJoin = "round";
    const halo = (x, y, q, stops) => { const f = g.createRadialGradient(x, y, 0, x, y, q); stops.forEach(([a, col]) => f.addColorStop(a, col)); g.fillStyle = f; g.fillRect(0, 0, W, H); };
    halo(cx, cy + R * .8, Math.max(W, H) * .6, [[0, "rgba(24,120,120,.3)"], [.5, "rgba(18,80,110,.16)"], [1, "rgba(10,36,60,0)"]]); g.globalCompositeOperation = "source-over"; halo(cx, cy, R * 2.5, [[0, `rgba(196,98,34,${.62 + life * .25})`], [.4, "rgba(110,56,34,.42)"], [1, "rgba(40,30,60,0)"]]);
    layers.forEach((k, i) => {
      if (i === 2) for (const o of smoke){ g.globalCompositeOperation = o.op; g.globalAlpha = o.a * (.7 + .3 * Math.sin(t * .4 + o.ph)); g.drawImage(o.k, o.x + Math.sin(t * .22 + o.ph) * o.w * .1 - o.w / 2, o.y + Math.cos(t * .3 + o.ph) * o.w * .04 - o.w * .3, o.w, o.w * .6); }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; wave(k, i, t); });
    // The leaves are split in two sets that brighten in turn, so the crowns shimmer
    g.globalCompositeOperation = "lighter"; shine.forEach((k, i) => { g.globalAlpha = .3 + .7 * Math.sin(t * 1.35 + i * 1.57) ** 2; wave(k, 1, t); });
    const X = (x, l, y) => x * (W + PAD * 2) / W - PAD + sway(y, l, t), Y = y => y;
    for (const o of hearts){ g.globalAlpha = o.a * (.25 + .5 * Math.sin(t * o.sp + o.ph) ** 2 + .12 * Math.sin(t * 5.1 + o.ph)); if (g.globalAlpha) g.drawImage(o.k, X(o.x, o.layer, o.y) - o.w / 2, o.y - o.h / 2, o.w, o.h); }
    for (const o of glows){ g.globalAlpha = o.a * (.1 + .16 * Math.sin(t * .35 + o.ph) ** 2); g.drawImage(o.k, X(o.x + Math.sin(t * .17 + o.ph) * o.dx, o.layer, o.y) - o.w / 2, Y(o.y + Math.cos(t * .21 + o.ph) * o.dy) - o.w * .36, o.w, o.w * .72); }   // light drifting through the crowns
    for (const p of tips){ const a = Math.sin(t * p.sp + p.ph) ** 2 * [.4, .7, .85][p.layer]; if (a < .04) continue; g.globalAlpha = a; g.drawImage(spark[BLOOM.indexOf(p.color)], X(p.x, p.layer, p.y) - p.q / 2, p.y - p.q / 2, p.q, p.q); }
    for (const u of pulses){ const s = u.s, l = s.layer;
      if (u.out){ if (u.back) continue; const [x, y] = s.p.at(-1), q = (12 + 46 * s.size) * (1.5 - u.out * .5); g.globalAlpha = u.out * .9; g.drawImage(spark[2], X(x, l, y) - q / 2, y - q / 2, q, q); continue; }   // the leaves light up when it reaches them
      const h0 = Math.max(0, u.d - u.len), h1 = Math.min(s.long, u.d), [a, b] = u.back ? [s.long - h1, s.long - h0] : [h0, h1], p = where(s, a), q = where(s, b);
      g.globalAlpha = u.a * [.55, .85, 1][l]; g.strokeStyle = `rgb(${tone(ripe(s, (a + b) / 2))})`; g.lineWidth = 1 + 1.9 * s.size; g.beginPath(); g.moveTo(X(p[0], l, p[1]), p[1]); for (let i = p[2]; i < q[2]; i++) g.lineTo(X(s.p[i][0], l, s.p[i][1]), s.p[i][1]); g.lineTo(X(q[0], l, q[1]), q[1]); g.stroke(); }
    for (const o of motes){ g.globalAlpha = .16 + .3 * Math.sin(t * .8 + o.ph) ** 2; g.fillStyle = `rgb(${o.color})`; g.beginPath(); g.arc(o.x + Math.sin(t * .3 + o.ph) * 14, o.y, o.s * .6, 0, TAU); g.fill(); }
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
