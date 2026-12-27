/* ---------- G.A.B.Y.'s mind. At rest it's drawn into the background, where the forest grows out of it (09-scene.js). With the easter egg on (08-chat.js),
   her portrait shows instead, with the same light woven through her hair and head and never past her outline ---------- */
const MIND = (() => {
  const canvas = $("#mind"), ctx = canvas.getContext("2d"), glow = document.createElement("canvas"), gx = glow.getContext("2d");
  const rnd = (a, b) => a + Math.random() * (b - a), els = [];
  const unit = () => { const z = rnd(-1, 1), t = rnd(0, 6.2832), r = Math.sqrt(1 - z * z); return [r * Math.cos(t), r * Math.sin(t), z]; };
  const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  // Orange, brown and tan, with a little blue so it belongs to the navy behind it
  const HUES = [[255, 138, 31], [255, 138, 31], [255, 170, 90], [186, 116, 66], [150, 88, 48], [92, 134, 224]];
  const tint = () => `rgb(${HUES[Math.floor(Math.random() * HUES.length)].map(v => Math.round(Math.min(255, v + rnd(-14, 14))))})`;
  const arc = (c, n, rho, a0, len, w, a, more) => {
    const u = nrm(cross(n, Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = cross(n, u), k = Math.max(2, Math.ceil(len * rho * 24)), pts = [];
    for (let i = 0; i <= k; i++){ const t = a0 + len * i / k, p = Math.cos(t), s = Math.sin(t); pts.push([0, 1, 2].map(j => c[j] + rho * (p * u[j] + s * v[j]))); }
    els.push({ pts, w, a, col:tint(), ph:rnd(0, 6.3), fl:rnd(.6, 3), ...more });
  };
  for (let b = 0; b < 23; b++){
    const eq = b < 3, n = eq ? nrm([rnd(-.25, .25), 1, rnd(-.25, .25)]) : unit(), h = rnd(-.55, .55) * (eq ? .4 : 1), rho = Math.sqrt(Math.max(.05, rnd(.82, 1) ** 2 - h * h));
    let t = rnd(0, 6.28); const end = t + 6.28 * rnd(.5, 1);
    while (t < end){ const len = rnd(.04, .45); arc(n.map(v => v * h), n, rho, t, len, rnd(.6, 2.2), rnd(.35, 1)); t += len + rnd(.02, .3); }
  }
  for (let i = 0; i < 90; i++) arc([0, 0, 0], unit(), rnd(.35, .95), rnd(0, 6.28), rnd(.08, .9), rnd(.5, 1.6), rnd(.2, .7));
  for (let i = 0; i < 300; i++){ const p = unit(), r = rnd(.3, 1.02), q = p.map(v => v * r), d = nrm(cross([0, 1, 0], p)), L = rnd(.015, .09); els.push({ pts:[q, q.map((v, j) => v + d[j] * L)], w:rnd(.8, 2.4), a:rnd(.3, 1), col:tint(), ph:rnd(0, 6.3), fl:rnd(1, 6) }); }
  for (let i = 0; i < 16; i++) arc([0, 0, 0].map(() => rnd(-.03, .03)), unit(), rnd(.05, .17), rnd(0, 6.28), rnd(2, 6.28), rnd(.8, 2.2), rnd(.6, 1), { core:true, col:"rgb(255,230,196)" });
  const portrait = new Image(); portrait.onload = () => { draw(clock); start(); };
  /* The light inside her head. Places are measured across the portrait: 0 to 1, left to right and top to bottom */
  const SEEN = .36;   // how solid her portrait is: 0 is invisible, 1 is solid
  const THINK = [.51, .235], HEAD = { x:.5, y:.42, rx:.45, ry:.43 }, layer = document.createElement("canvas"), lx = layer.getContext("2d"), woven = [];
  { const b = Uint8Array.from(atob(LINES), c => c.charCodeAt(0)); let i = 0; const at = () => { const v = (b[i] << 8 | b[i + 1]) / 65535; i += 2; return v; };
    while (i < b.length){ const onFace = b[i] >> 6, n = b[i++] & 63; woven.push({ onFace, col:["rgb(255,138,31)", "rgb(255,170,90)", "rgb(214,122,60)", "rgb(255,205,150)"][Math.floor(Math.random() * 4)], pts:Array.from({ length:n }, () => [at(), at()]) }); } }
  // The portrait and the lines along her hair hold still, so they're drawn once per size and reused every frame
  const kept = { h:0, face:document.createElement("canvas"), hair:document.createElement("canvas") };
  function prepare(w, h, dpr, lw){
    if (kept.h === h) return; kept.h = h; for (const c of [kept.face, kept.hair]){ c.width = w; c.height = h; }
    kept.face.getContext("2d").drawImage(portrait, 0, 0, w, h);
    const x = kept.hair.getContext("2d"); x.globalCompositeOperation = "lighter"; x.lineCap = "round"; x.lineWidth = Math.max(.7 * dpr, 1.2 * lw);
    for (const l of woven){ x.globalAlpha = l.onFace ? .4 : .5; x.strokeStyle = l.col; x.beginPath(); l.pts.forEach((q, i) => x[i ? "lineTo" : "moveTo"](q[0] * w, q[1] * h)); x.stroke(); }
  }
  function weave(t, x, y, w, h, dpr, lw, rot){
    if (layer.width !== W || layer.height !== H){ layer.width = W; layer.height = H; }
    lx.globalCompositeOperation = "source-over"; lx.globalAlpha = 1; lx.clearRect(0, 0, W, H); lx.lineCap = "round";
    // Light runs outward along her own hair, stronger while she talks
    lx.drawImage(kept.hair, x, y, w, h); const wave = lx.createRadialGradient(x + THINK[0] * w, y + THINK[1] * h, 0, x + THINK[0] * w, y + THINK[1] * h, w * .9);
    for (let i = 0; i <= 12; i++) wave.addColorStop(i / 12, `rgba(0,0,0,${Math.min(1, .35 + .65 * (.5 + .5 * Math.sin(t * 2 - i * .8)) + energy * .5)})`);
    lx.globalCompositeOperation = "destination-in"; lx.fillStyle = wave; lx.fillRect(0, 0, W, H); lx.globalCompositeOperation = "lighter";
    const gl = lx.createRadialGradient(x + THINK[0] * w, y + THINK[1] * h, 0, x + THINK[0] * w, y + THINK[1] * h, w * .34); gl.addColorStop(0, `rgba(255,160,70,${.3 + energy * .35})`); gl.addColorStop(1, "rgba(255,138,31,0)"); lx.fillStyle = gl; lx.fillRect(0, 0, W, H);
    // The brain, shrunk to the size of her head
    for (const e of els){
      const pts = e.pts.map(p => { const q = e.core ? rot(p, -t * .6, t * .35) : rot(p, t * .16, .38); return e.core ? [THINK[0] + q[0] * .75, THINK[1] - q[1] * .42, q[2]] : [HEAD.x + q[0] * HEAD.rx, HEAD.y - q[1] * HEAD.ry, q[2]]; }), m = pts[pts.length >> 1];
      const face = ((m[0] - .5) / .27) ** 2 + ((m[1] - .52) / .2) ** 2 < 1;   // faint across her features
      lx.globalAlpha = Math.min(1, e.a * (e.core ? .85 : (face ? .42 : .95) * (.35 + .65 * (m[2] + 1) / 2)) * (.7 + energy * .5) * (.82 + .18 * Math.sin(t * e.fl + e.ph)));
      lx.strokeStyle = e.col; lx.lineWidth = Math.max(.6 * dpr, e.w * lw * .8); lx.beginPath(); pts.forEach((q, i) => lx[i ? "lineTo" : "moveTo"](x + q[0] * w, y + q[1] * h)); lx.stroke();
    }
    gx.globalCompositeOperation = "copy"; gx.drawImage(layer, 0, 0, glow.width, glow.height); lx.globalAlpha = .6 + energy * .35; lx.drawImage(glow, 0, 0, W, H);
    lx.globalCompositeOperation = "destination-in"; lx.globalAlpha = 1; lx.drawImage(kept.face, x, y, w, h);   // nothing shows past her outline
  }
  /* ---------- Changing from one to the other ----------
     mix runs from 0 (the brain) to 1 (her face). On the way up, the brain spins faster and faster and lurches twice as it tries to change, its lines
     pull loose into long threads, and the threads weave her face from the top of her head down. Going back is the same thing in reverse. */
  const TURN = [7, 6], K = 18, TAU = 6.2832, ASPECT = 900 / 1033;   // seconds to become her face and to go back; points along each thread; her portrait's width over its height
  const ease = (v, from, len) => { const x = Math.min(1, Math.max(0, (v - from) / len)); return x * x * (3 - 2 * x); }, bump = (v, at, len) => Math.max(0, 1 - ((v - at) / len) ** 2);
  const rgb = c => c.match(/\d+/g).map(Number), along = pts => Array.from({ length:K }, (_, j) => { const x = j / (K - 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)); return pts[i].map((v, n) => v + (pts[i + 1][n] - v) * (x - i)); });
  const trail = document.createElement("canvas"), tx = trail.getContext("2d");
  let threads = null, spun = 0;
  // Every line of the brain and every line of her face gets at least one thread. Where a line has several, they share its brightness.
  function spool(){
    const from = els.filter(e => !e.core).sort(() => Math.random() - .5), n = Math.max(from.length, woven.length), split = (i, len) => Math.floor((n - 1 - i % len) / len) + 1;
    threads = Array.from({ length:n }, (_, i) => { const e = from[i % from.length], l = woven[i % woven.length], b = along(l.pts);
      return { e, a:along(e.pts), b, ca:rgb(e.col), cb:rgb(l.col), aa:1 / split(i, from.length), ab:(l.onFace ? .4 : .5) / split(i, woven.length), off:.31 + rnd(0, .13), on:.5 + b[0][1] * .17 + rnd(0, .05), th:rnd(0, TAU), r:Math.sqrt(rnd(.03, .86)), len:rnd(.5, 1.5), ph:rnd(0, TAU) }; });
  }
  function change(t, m, cx, cy, R, lw, dpr, rot, ay, ax, px, py, pw, ph){
    if (!threads) spool(); if (trail.width !== W || trail.height !== H){ trail.width = W; trail.height = H; }
    const heat = ease(m, 0, .22) * (1 - ease(m, .74, .16)), keep = (.72 * heat) ** Math.max(.2, step * 60), dim = 1 - .55 * heat, try1 = bump(m, .15, .045) * .3 + bump(m, .25, .05) * .5;
    // Moving light leaves a tail
    tx.globalCompositeOperation = "destination-out"; tx.globalAlpha = 1 - keep; tx.fillStyle = "#000"; tx.fillRect(0, 0, W, H); tx.globalCompositeOperation = "lighter"; tx.lineCap = tx.lineJoin = "round";
    const shake = .15 * ease(m, .04, .2) * (1 - ease(m, .4, .15)) + try1 * .22, sq = shake * .7 * Math.sin(spun * .9);
    const bend = q => { const f = Math.atan2(q[1], q[0]), s = 1 + shake * (.6 * Math.sin(3 * f + spun * .7) + .4 * Math.sin(5 * f - spun * 1.1)); let x = q[0] * s * (1 + sq), y = q[1] * s * (1 - sq);
      const d = Math.hypot(x, y); if (d > .85){ const soft = 1 + ((.85 + .28 * Math.tanh((d - .85) / .28)) / d - 1) * Math.min(1, shake * 12); x *= soft; y *= soft; }   // it strains without leaving the frame
      return [cx + x * R, cy - y * R]; };
    for (const h of threads){
      const w1 = h.r * R, swirl = h.th + spun * .3 / (.55 + h.r), src = h.a.map(p => rot(p, ay, ax)), depth = src[K >> 1][2], u1 = ease(m, h.off, .17), u2 = ease(m, h.on, .24);
      tx.beginPath();
      for (let j = 0; j < K; j++){
        const s = j / (K - 1), f = Math.max(ease(m, h.off + s * .07, .13), try1 * .45 * s), g = ease(m, h.on + s * .08, .18); let [x, y] = bend(src[j]);
        // Loose: a long wavy thread circling the middle. It lets go from one end, and lands on her face the same way.
        if (f){ const an = swirl + (s - .5) * h.len / (.35 + h.r), rr = w1 * (1 + .15 * Math.sin(s * 7 + t * 3 + h.ph)) + R * .06 * Math.sin(s * 4 + h.ph); x += (cx + Math.cos(an) * rr - x) * f; y += (cy - Math.sin(an) * rr * .96 - y) * f; }
        if (g){ x += (px + h.b[j][0] * pw - x) * g; y += (py + h.b[j][1] * ph - y) * g; }
        tx[j ? "lineTo" : "moveTo"](x, y);
      }
      const e = h.e, a0 = h.aa * e.a * (.3 + .7 * (depth + 1) / 2) * (.66 + energy * .5) * (.82 + .18 * Math.sin(t * e.fl + e.ph)), a1 = a0 + (.35 - a0) * u1;
      tx.globalAlpha = Math.min(1, (a1 + (h.ab - a1) * u2) * dim); tx.strokeStyle = `rgb(${h.ca.map((v, n) => Math.round(v + (h.cb[n] - v) * u2))})`;
      const w0 = Math.max(.55 * dpr, e.w * lw); tx.lineWidth = w0 + (Math.max(.7 * dpr, 1.2 * lw) - w0) * u2; tx.stroke();
    }
    // The bright middle strains, then climbs to where her thoughts are
    const up = ease(m, .5, .3), big = 1 + shake * 2.2 + try1 * .9;
    for (const e of els) if (e.core){
      tx.globalAlpha = Math.min(1, e.a * (.66 + energy * .5 + heat * .3) * dim); tx.strokeStyle = e.col; tx.lineWidth = Math.max(.55 * dpr, e.w * lw); tx.beginPath();
      e.pts.forEach((p, i) => { const q = rot(rot(p, -t * .9 - spun * .5, t * .55), ay, ax), k = rot(p, -t * .6 - spun * .5, t * .35), x = cx + q[0] * R * big, y = cy - q[1] * R * big; tx[i ? "lineTo" : "moveTo"](x + (px + (THINK[0] + k[0] * .75) * pw - x) * up, y + (py + (THINK[1] - k[1] * .42) * ph - y) * up); }); tx.stroke();
    }
  }
  const SIZE = .29;   // the brain's radius at rest, as a share of the canvas. It grows to full size on the way to becoming her face
  const rot = (p, a, b) => { const x = p[0] * Math.cos(a) + p[2] * Math.sin(a), z = p[2] * Math.cos(a) - p[0] * Math.sin(a); return [x, p[1] * Math.cos(b) - z * Math.sin(b), p[1] * Math.sin(b) + z * Math.cos(b)]; };
  let mix = null, done = null;   // done: who to tell when she's finished changing
  let W = 0, H = 0, step = 0, seen = true, boost = 0, energy = 0, clock = 0, last = 0, running = false;
  function draw(t){
    const dpr = Math.min(1.5, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
    if (w !== W || h !== H){ W = canvas.width = w; H = canvas.height = h; glow.width = Math.ceil(W / 7); glow.height = Math.ceil(H / 7); }
    const visual = S.look === "visual", want = visual ? 1 : 0; if (visual && !portrait.src) portrait.src = "icons/gaby-visual.webp";
    if (mix === null || still()){ if (mix !== null && mix !== want) setTimeout(WEB.start, 0); mix = want; }
    else if (mix !== want){
      const to = mix + (visual ? step / TURN[0] : -step / TURN[1]);
      mix = visual && !portrait.complete ? Math.min(to, Math.max(mix, .29)) : Math.min(1, Math.max(0, to));   // until her portrait has loaded, the brain keeps spinning
      spun += step * 15 * ease(mix, 0, .3) * (1 - .8 * ease(mix, .5, .3));
    }
    const m = mix, moving = m > 0 && m < 1; if (!moving && done){ const f = done; done = null; setTimeout(f, 0); }
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .43, lw = Math.min(W, H) / 560, ay = t * .16 + spun, ax = .38 + Math.sin(t * .23) * .1;
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    const ready = portrait.naturalWidth > 0, face = ready ? ease(m, .86, .14) : 0, skin = ready ? ease(m, .76, .24) : 0, flare = moving ? ease(m, .05, .25) * (1 - ease(m, .6, .3)) * .25 : 0;
    if (!m){ if (plain()) brain(ctx, cx, cy, Math.min(W, H) * .48, 2); return; }   // in Advanced the background draws the brain
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * (.5 + m * .62)); g.addColorStop(0, `rgba(255,216,170,${Math.min(1, .45 + energy * .4 + flare)})`); g.addColorStop(.3, `rgba(255,138,31,${.15 + energy * .2 + flare * .5})`); g.addColorStop(1, "rgba(255,120,20,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const ph = R * 2.1 * (1 + energy * .012), pw = ph * (ready ? portrait.naturalWidth / portrait.naturalHeight : ASPECT), px = cx - pw / 2 + Math.sin(t * .4) * R * .015, py = cy - ph / 2 + Math.sin(t * .9) * R * .012;
    if (skin){   // her portrait comes up underneath the light
      prepare(Math.round(R * 2.1 * portrait.naturalWidth / portrait.naturalHeight), Math.round(R * 2.1), dpr, lw);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = skin * SEEN; ctx.drawImage(kept.face, px, py, pw, ph); ctx.globalCompositeOperation = "lighter";
    }
    if (m && face < 1){ change(t, m, cx, cy, R / .43 * (SIZE + (.43 - SIZE) * ease(m, 0, .3)), lw, dpr, rot, ay, ax, px, py, pw, ph); ctx.globalAlpha = 1 - face; ctx.drawImage(trail, 0, 0); }
    if (face < 1){ gx.globalCompositeOperation = "copy"; gx.drawImage(canvas, 0, 0, glow.width, glow.height); ctx.globalAlpha = (.7 + energy * .4) * (1 - face); ctx.drawImage(glow, 0, 0, W, H); }
    if (face){ weave(t, px, py, pw, ph, dpr, lw, rot); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = face; ctx.drawImage(layer, 0, 0); }
    if ((!m || face === 1) && trail.width){ trail.width = trail.height = 0; threads = null; }
  }
  function frame(ms){
    if (still()) boost = energy = 0;
    if (document.hidden){ running = false; return; }
    const dt = Math.min(.1, (ms - (last || ms)) / 1000); last = ms; step = dt; boost *= .97; if (VOICE.speaking) boost = Math.max(boost, .55 + .35 * Math.sin(ms / 130) * Math.sin(ms / 310)); energy += (boost - energy) * .1; clock += dt * (1 + energy * 2); if (seen) draw(clock);
    if (still()) running = false; else requestAnimationFrame(frame);
  }
  // She rests while she's scrolled out of sight, and the greeting catches up when she's back
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was){ if (S.user) renderHome(); start(); } }).observe(canvas);
  const start = () => { if (!running){ running = true; last = step = 0; if (seen) draw(clock); requestAnimationFrame(frame); } };
  document.addEventListener("visibilitychange", start); addEventListener("resize", start);
  /* The brain at rest, drawn into the background */
  function brain(g, cx, cy, R, thin = 1){
    if (mix) return; const t = clock, ay = t * .16 + spun, ax = .38 + Math.sin(t * .23) * .1;
    for (const [i, e] of els.entries()){ if (!e.core && i % thin) continue;   // a small one has room for fewer threads
      const pts = e.pts.map(p => rot(e.core ? rot(p, -t * .9 - spun * .5, t * .55) : p, ay, ax)), depth = pts[pts.length >> 1][2];
      g.globalAlpha = Math.min(1, e.a * (e.core ? 1 : .3 + .7 * (depth + 1) / 2) * (thin > 1 ? 2.6 : 1) * (1.15 + energy * .5) * (.82 + .18 * Math.sin(t * e.fl + e.ph)));
      g.strokeStyle = e.col; const big = thin > 1 && e.core ? 1.7 : 1; g.lineWidth = Math.max(thin > 1 ? 1.1 : .8, e.w * R / 125); g.beginPath(); pts.forEach((q, i) => g[i ? "lineTo" : "moveTo"](cx + q[0] * R * big, cy - q[1] * R * big)); g.stroke();
    }
  }
  return { SIZE, brain, energy:() => energy, start, settled:fn => { done = fn; start(); }, kick:() => { boost = 1; start(); } };
})();
