/* ---------- The career map: G.A.B.Y. out in space, with one ring around her per status. It's the background of every page in Advanced ----------
   The closer a ring is to the middle, the closer it is to an offer. Each one says how many jobs are on it, and every job is a small
   point of light on its ring. The points hold still, on purpose: one only moves when its job's status changes, straight to the new ring. Rejected and filled jobs dim
   outside the last ring. On Home there's a real button over each point (#stars), so jobs can be hovered, tabbed to and opened.
   Scrolling flies through the stars. 09-space.js paints the stars and the gas. */
const WEB = (() => {
  const c = $("#scene"), g = c.getContext("2d", { alpha:false }), TAU = 6.2832, box = $("#stars"), tip = $("#star-tip");
  // How far in each status sits (0), its color and the size of its light, from closed (0) to an offer (5)
  const HEAT = { rejected:0, filled:0, applied:1, screen:2, interview:3, final:4, offer:5 }, RING = [1.02, .9, .77, .645, .52, .4];
  const COLORS = [[104, 118, 152], [112, 146, 226], [158, 186, 246], [226, 233, 252], [255, 200, 142], [255, 138, 31]], DOT = [2.4, 4, 4.4, 4.8, 5.4, 6.2];
  const between = (list, h) => { const i = Math.min(4, Math.floor(h)), f = h - i; return typeof list[0] === "number" ? list[i] + (list[i + 1] - list[i]) * f : list[i].map((v, n) => Math.round(v + (list[i + 1][n] - v) * f)); };
  const place = id => { let h = 2166136261; for (const x of String(id)) h = Math.imul(h ^ x.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296 * TAU; };   // a job keeps its direction for good, so moving up is a straight line in
  // How far out each ring sits, from Applied to Offered
  const RINGS = [["applied", .9], ["screen", .77], ["interview", .645], ["final", .52], ["offer", .4]];
  let W = 0, H = 0, cx = 0, cy = 0, R = 0, M = 0, home = false, wide = true, font = "", sky = null, tick = 0, last = 0, on = false, born = 0, wave = 0, far = null, flying = [], mx = 0, my = 0, ox = 0, oy = 0, trip = 0, speed = 0, sy = 0, nodes = new Map(), sig = "", spot = "", hot = "", checked = 0, laid = false;
  const glowOf = (() => { const kept = {}; return rgb => { const k = rgb.map(v => v >> 3).join(); if (kept[k]) return kept[k]; const s = document.createElement("canvas"); s.width = s.height = 64; const x = s.getContext("2d"), f = x.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, .75], [.16, .34], [.45, .09], [1, 0]].forEach(([a, o]) => f.addColorStop(a, `rgba(${rgb},${o})`)); x.fillStyle = f; x.fillRect(0, 0, 64, 64); return kept[k] = s; }; })();
  const soonFor = a => { const m = nextMeet(a); return HEAT[a.stage] > 0 && (!!m && m.date <= shift(today(), 2) || !!a.next && a.next <= today()); };

  function size(){
    const m = $("#mind").getBoundingClientRect(), w = innerWidth, h = Math.max(c.offsetHeight, innerHeight), dpr = Math.min(devicePixelRatio || 1, 2); home = m.width > 0; wide = w > 900;
    if (w !== W || Math.abs(h - H) > 1){
      W = w; H = h; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); font = getComputedStyle(document.body).fontFamily;
      sky = g.createRadialGradient(W * .62, H * .42, 0, W * .62, H * .42, Math.max(W, H) * .8); sky.addColorStop(0, "#0A1430"); sky.addColorStop(.45, "#050B1C"); sky.addColorStop(1, "#02040C"); far = SPACE.stars(W, H, dpr);
      if (!flying.length){ const r = SPACE.seeded(4); flying = Array.from({ length:430 }, () => ({ x:r() * 2 - 1, y:r() * 2 - 1, z:.08 + r() * .92, s:.6 + r() ** 5 * 1.7, c:SPACE.TINTS[Math.floor(r() ** 1.6 * 5)] })); }
    }
    if (home){ const q = Math.min(m.width, m.height); cx = m.left + m.width / 2; cy = m.top + m.height / 2; R = q * MIND.SIZE; M = q * (wide ? .56 : .5); }
    else { cx = W / 2; cy = H * .52; M = Math.max(W * .47, H * .5); R = M * .2; }   // on the other pages the rings open up around the page
    return m;
  }
  /* Where every job goes. Nobody lands on a button, a ring's name, the greeting or another job. */
  function layout(){
    const o = $("#orbit").getBoundingClientRect(), key = home ? [Math.round(o.width), W, wide].join() : "", now = S.apps.map(a => [a.id, a.stage, a.company, a.title, a.date, soonFor(a)].join("|")).join("~");
    if (now === sig && (!home || key === spot)) return; if (!home && laid && now !== sig) return;   // what changed on another page is shown when they're back
    const walls = [], pts = [], gap = wide ? 25 : 17;
    if (home){
      const wall = (el, pad) => { const b = el?.getBoundingClientRect(); if (b?.width) walls.push([b.left - cx - pad, b.top - cy - pad, b.right - cx + pad, b.bottom - cy + pad]); };
      $$(".floats a").forEach(a => wall(a, 16)); wall($("#ask span"), 12);
      if (wide){ walls.push([-66, -M, 66, 0]); if (cx > W * .55){ const words = document.createRange(); words.selectNodeContents($("#hi")); wall(words, 14); } }
    }
    const top = $("#top").offsetHeight + 12 - (home ? o.top + scrollY + o.height / 2 : cy), hits = (x, y, b) => x > b[0] && x < b[2] && y > b[1] && y < b[3], free = (x, y) => !walls.some(b => hits(x, y, b)) && (!home || y > top && x < W - cx - 12 && x > 12 - cx);
    const was = nodes; nodes = new Map();
    for (const a of [...S.apps].sort((x, y) => HEAT[y.stage] - HEAT[x.stage] || (y.date > x.date ? 1 : -1))){
      const heat = HEAT[a.stage], r = RING[heat] * M, base = place(a.id); let best = null;
      for (let k = 0; k < 72; k++){ const th = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU / 72, x = Math.cos(th) * r, y = Math.sin(th) * r; if (!free(x, y)) continue;
        const near = pts.reduce((n, p) => Math.min(n, Math.hypot(p[0] - x, p[1] - y)), 1e3); if (!best || near > best.near) best = { th, x, y, near }; if (near >= gap) { best = { th, x, y, near }; break; } }
      best ||= { th:base, x:Math.cos(base) * r, y:Math.sin(base) * r }; pts.push([best.x, best.y]);
      const old = was.get(a.id), n = { a, heat, th:best.th, x:best.x, y:best.y, soon:soonFor(a), r0:old?.r0 ?? (laid ? 1.3 : RING[heat]), t0:old?.t0 ?? best.th, h0:old?.h0 ?? heat, a0:old?.a0 ?? 0 };
      nodes.set(a.id, n);
    }
    if (!home) return; sig = now; spot = key; laid = true; 
    const held = document.activeElement?.closest?.("#stars [data-star]")?.dataset.star, list = [...nodes.values()];
    box.innerHTML = list.map((n, i) => `<button type="button" data-star="${n.a.id}" tabindex="${i ? -1 : 0}" style="--x:${n.x.toFixed(1)}px;--y:${n.y.toFixed(1)}px;--z:${n.heat}" aria-label="${esc([n.a.title || "Untitled job", n.a.company, STAGES[n.a.stage]].filter(Boolean).join(", "))}"></button>`).join("");
    if (held) $(`[data-star="${held}"]`, box)?.focus({ preventScroll:true }); if (!nodes.has(hot)) show("");
  }
  function show(id){
    hot = id; const n = nodes.get(id); tip.hidden = !n; if (!n){ if (still()) start(); return; } const a = n.a, m = nextMeet(a), d = stageDays(a);
    tip.innerHTML = `<b>${esc(a.title || "Untitled job")}</b>${a.company ? `<span>${esc(a.company)}</span>` : ""}<span class="tip-s"><i style="background:rgb(${COLORS[n.heat]})"></i>${STAGES[a.stage]}${d ? `, ${plural(d, "day")}` : " today"}</span>${m ? `<span>${MEETS[m.kind]}, ${fmtDay(m.date)} at ${fmtTime(m)}</span>` : ""}`;
    const w = tip.offsetWidth, h = tip.offsetHeight, x = Math.min(W - 12 - w / 2 - cx, Math.max(12 + w / 2 - cx, n.x)), up = n.y - h - 18 + cy > $("#top").offsetHeight + 6;
    tip.style.cssText = `--x:${x}px;--y:${up ? n.y - h - 18 : n.y + 18}px`; if (still()) start();
  }
  const starAt = e => e.target.closest?.("[data-star]")?.dataset.star || "";
  box.addEventListener("pointerover", e => { if (e.pointerType !== "touch") show(starAt(e)); }); box.addEventListener("pointerleave", () => show(""));
  box.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) show(starAt(e)); }); box.addEventListener("focusout", () => show(""));
  box.addEventListener("click", e => { const id = starAt(e); if (id && S.apps.some(a => a.id === id)){ show(""); openApp(id); } });
  // One stop for the Tab key. The arrows go from job to job
  box.addEventListener("keydown", e => { const d = { ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1 }[e.key]; if (!d) return; e.preventDefault(); const b = $$("button", box), i = b.indexOf(document.activeElement), to = b[(i + d + b.length) % b.length]; b[i].tabIndex = -1; to.tabIndex = 0; to.focus({ preventScroll:true }); });


  /* Out in space: gas a long way off, stars behind it, and stars all around that drift past as she travels. Near things shift more than far ones when the pointer moves, which is what gives it depth */
  function space(t, dt, life, near){
    // Scrolling down flies forward and scrolling up flies back. The distance is spent over a moment, so it speeds up and coasts to a stop
    let gone = dt * (.009 + wave * .12); if (still()) ox = oy = trip = speed = 0; else { const go = trip * Math.min(1, dt * 4.5); trip -= go; gone += go * .00042; ox += (mx - ox) * Math.min(1, dt * 1.6); oy += (my - oy) * Math.min(1, dt * 1.6); if (dt) speed += (gone / dt - speed) * .35; }
    const deep = still() ? 0 : Math.min(1, scrollY / 3200), grown = (x, y, w, h, by) => [W * .6 + (x - W * .6) * by, H * .46 + (y - H * .46) * by, w * by, h * by], fast = Math.min(1, Math.abs(speed) * 2.6);
    g.drawImage(far, ...grown(-30 - ox * 9, -30 - oy * 9, W + 60, H + 60, 1 + deep * .16)); g.globalCompositeOperation = "lighter";
    const w = Math.max(W, H * 1.6) * 1.12, h = w / 1.6; g.globalAlpha = .62; g.drawImage(SPACE.gas(), ...grown((W - w) / 2 - ox * 15 + Math.sin(t * .021) * W * .02, (H - h) / 2 - oy * 15 + Math.cos(t * .017) * H * .02, w, h, 1 + deep * .75));
    const X = W * .6, Y = H * .46, F = Math.max(W, H) * .32, trail = Math.max(-.3, Math.min(.3, speed * .1));
    for (const [i, o] of flying.entries()){
      o.z -= gone; while (o.z < .07) o.z += .93; while (o.z > 1) o.z -= .93; if (i > 230 && fast < .04) continue;   // more of them come into view at speed
      const x = X + o.x * F / o.z - ox * 5 / o.z, y = Y + o.y * F / o.z - oy * 5 / o.z, z2 = Math.max(.07, o.z + trail), x2 = X + o.x * F / z2 - ox * 5 / z2, y2 = Y + o.y * F / z2 - oy * 5 / z2, out = (x, y) => x < -9 || y < -9 || x > W + 9 || y > H + 9; if (out(x, y) && out(x2, y2)) continue;
      const q = Math.min(1.9, o.s * (.45 + .16 / o.z)), a = Math.min(1, (1 - o.z) * 5, (o.z - .07) * 14) * Math.min(1, .55 + .25 / (o.z + .4)) * (i > 230 ? fast : 1), rgb = o.c;
      g.globalAlpha = a; g.fillStyle = `rgb(${rgb})`; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
      if (q > 1.1){ const b = q * 5; g.globalAlpha = a * .5; g.drawImage(glowOf(o.glow ||= rgb.split(",").map(Number)), x - b, y - b, b * 2, b * 2); }
      if (Math.hypot(x2 - x, y2 - y) > 2.5){ const f = g.createLinearGradient(x, y, x2, y2); f.addColorStop(0, `rgba(${rgb},.95)`); f.addColorStop(1, `rgba(${rgb},0)`); g.globalAlpha = a; g.strokeStyle = f; g.lineWidth = q * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
    }
    // The torn shell of gas around her
    const s = M * (home ? .98 : .8); g.globalAlpha = (home ? .5 : .34) + life * .3; g.save(); g.translate(cx, cy); g.rotate(t * .006); g.drawImage(SPACE.shell(), -s, -s, s * 2, s * 2); g.restore(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }
  function draw(t, dt = 0){
    const m = size(); if (still() || !home || t - checked > .5 || t < checked || !laid){ checked = t; layout(); }
    if (home && Math.round($("#orbit").offsetWidth) !== +spot.split(",")[0]) layout();
    const life = MIND.energy(), near = home ? Math.min(1, Math.max(0, m.bottom / (m.height * .7))) : 0, grow = 1 - (1 - born) ** 3;
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = sky; g.fillRect(0, 0, W, H); g.lineCap = "round"; space(t, dt, life, near);
    const halo = (x, y, q, stops) => { const f = g.createRadialGradient(x, y, 0, x, y, q); stops.forEach(([a, col]) => f.addColorStop(a, col)); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); };
    halo(cx, cy, M * 1.25, [[0, `rgba(64,96,190,${home ? .2 : .42})`], [.55, `rgba(40,62,134,${home ? .1 : .3})`], [1, "rgba(20,34,80,0)"]]); halo(cx, cy, R * 2.9, [[0, `rgba(255,138,31,${.34 + life * .3})`], [.42, `rgba(255,128,30,${.11 + life * .12})`], [1, "rgba(255,120,20,0)"]]);

    // The rings, each with its name and how many jobs are on it in a gap at the top
    g.textAlign = "left"; g.textBaseline = "middle";
    for (const [stage, out] of RINGS){
      const r = out * M * (.86 + .14 * grow), name = STAGES[stage], own = stage === "offer", rgb = own ? "255,150,60" : "150,176,240", count = S.apps.filter(a => a.stage === stage).length; let cut = 0;
      if (home && wide){
        g.font = `550 11.5px ${font}`; const w = g.measureText(name).width, num = count ? String(count) : ""; g.font = `700 11.5px ${font}`; const w2 = num ? g.measureText(num).width + 6 : 0, x = cx - (w + w2) / 2; cut = ((w + w2) / 2 + 9) / r;
        g.globalAlpha = grow; g.font = `550 11.5px ${font}`; g.fillStyle = own ? "rgba(255,190,130,.95)" : "rgba(190,204,238,.78)"; g.fillText(name, x, cy - r); if (num){ g.font = `700 11.5px ${font}`; g.fillStyle = "#F8F5F0"; g.fillText(num, x + w + 6, cy - r); }
      }
      const from = -TAU / 4 + cut, to = from + (TAU - cut * 2) * grow; g.globalAlpha = 1; g.lineWidth = 1; g.strokeStyle = `rgba(${rgb},${own ? .34 : home ? .17 : .3})`; g.beginPath(); g.arc(cx, cy, r, from, to); g.stroke();
      if (wave > 0){ const d = Math.abs((1 - wave) * 1.25 - out); if (d < .13){ g.globalAlpha = (1 - d / .13) * wave * .8; g.strokeStyle = `rgb(${rgb})`; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cy, r, from, to); g.stroke(); } }
    }
    // Fine marks outside the last ring, like the edge of a watch
    { const r = M * .955; g.globalAlpha = grow; for (const [step, len, a] of [[1, 3, .13], [10, 6, .32]]){ g.strokeStyle = `rgba(160,182,240,${a})`; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 120; i += step){ const q = i / 120 * TAU, x = Math.cos(q), y = Math.sin(q); g.moveTo(cx + x * (r - len / 2), cy + y * (r - len / 2)); g.lineTo(cx + x * (r + len / 2), cy + y * (r + len / 2)); } g.stroke(); } }

    // The jobs: a small point of light each. They hold still unless a status changes
    const ease = still() ? 1 : home ? 1 - Math.exp(-dt * 2) : 0, k = wide ? 1 : .8;
    for (const n of nodes.values()){
      n.r0 += (RING[n.heat] - n.r0) * ease; let turn = (n.th - n.t0) % TAU; if (turn > TAU / 2) turn -= TAU; if (turn < -TAU / 2) turn += TAU; n.t0 += turn * ease; n.h0 += (n.heat - n.h0) * ease; n.a0 = still() ? 1 : Math.min(1, n.a0 + dt * .9);
      const own = hot === n.a.id, r = n.r0 * M * (.3 + .7 * grow), x = cx + Math.cos(n.t0) * r, y = cy + Math.sin(n.t0) * r, q = between(DOT, n.h0) * k * (own ? 1.3 : 1), rgb = between(COLORS, n.h0), a = n.a0 * (n.h0 < 1 ? .5 + .5 * n.h0 : 1);
      if (n.h0 > .3){ const w = q * (own ? 9 : 6.5); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.drawImage(glowOf(rgb), x - w, y - w, w * 2, w * 2); g.globalCompositeOperation = "source-over"; }
      g.globalAlpha = a; g.fillStyle = `rgb(${rgb})`; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill();
      // An orange circle: something's due or coming up in the next two days. A white one: it's being looked at
      if (n.soon || own){ g.strokeStyle = own ? "#fff" : "rgb(255,160,70)"; g.lineWidth = own ? 1.4 : 1.2; g.beginPath(); g.arc(x, y, q + 5, 0, TAU); g.stroke(); }
    }

    // G.A.B.Y.: her mind inside a sphere of dark glass
    {
      const q = R * 1.12, disc = (f, a = 1) => { g.globalAlpha = a; g.fillStyle = f; g.beginPath(); g.arc(cx, cy, q, 0, TAU); g.fill(); }, rad = (x, y, r0, r1, stops) => { const f = g.createRadialGradient(cx + x * q, cy + y * q, r0 * q, cx + x * q, cy + y * q, r1 * q); stops.forEach(([a, col]) => f.addColorStop(a, col)); return f; };
      g.globalCompositeOperation = "source-over"; disc(rad(-.25, -.35, 0, 1.4, [[0, "#1A2850"], [.45, "#0B1330"], [1, "#050917"]]));
      g.globalCompositeOperation = "lighter"; disc(rad(0, 0, 0, .75, [[0, `rgba(255,150,60,${.62 + life * .3})`], [.35, "rgba(230,110,32,.26)"], [1, "rgba(160,70,20,0)"]])); MIND.brain(g, cx, cy, R * .9);
      disc(rad(0, 0, .78, 1, [[0, "rgba(120,160,255,0)"], [.72, "rgba(120,160,255,.09)"], [.95, "rgba(176,204,255,.42)"], [1, "rgba(200,220,255,.2)"]])); disc(rad(.5, .62, 0, .75, [[0, "rgba(255,150,60,.2)"], [1, "rgba(255,130,40,0)"]]));
      // Where the light catches the top of the glass
      g.save(); g.beginPath(); g.arc(cx, cy, q * .97, 0, TAU); g.clip(); g.translate(cx - q * .3, cy - q * .58); g.rotate(-.42); g.scale(1, .42); const f = g.createRadialGradient(0, 0, 0, 0, 0, q * .56); f.addColorStop(0, "rgba(232,240,255,.3)"); f.addColorStop(.6, "rgba(210,226,255,.09)"); f.addColorStop(1, "rgba(200,220,255,0)"); g.globalAlpha = 1; g.fillStyle = f; g.fillRect(-q, -q, q * 2, q * 2); g.restore();
    }
    // Quieter behind the greeting, and on the other pages, so the words stay easy to read
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; if (near < 1){ g.fillStyle = `rgba(6,11,26,${.24 * (1 - near)})`; g.fillRect(0, 0, W, H); }
  }
  // About 30 pictures a second, which is plenty for this and easier on a laptop's battery. It rests while a record is open over it, but not Settings, where it can be turned on and off
  function frame(ms){
    if (document.hidden || still()){ on = false; return; } requestAnimationFrame(frame); if (ms - last < 30 || $("dialog:modal:not(#set)")) return;
    const dt = Math.min(.08, (ms - last) / 1000); last = ms; tick += dt * (1 + MIND.energy()); born = Math.min(1, born + dt / 1.8); wave = Math.max(0, wave - dt / 1.7); draw(tick, dt);
  }
  const start = () => { if (plain()) return; if (still()){ wave = 0; born = 1; return draw(tick); } if (!on){ on = true; last = performance.now(); requestAnimationFrame(frame); } };
  addEventListener("scroll", () => { trip = Math.max(-2600, Math.min(2600, trip + scrollY - sy)); sy = scrollY; }, { passive:true });
  addEventListener("pointermove", e => { if (e.pointerType !== "touch"){ mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive:true });
  document.addEventListener("visibilitychange", start); ["resize", "scroll"].forEach(e => addEventListener(e, () => { if (still()) start(); }, { passive:true })); $("#rec").addEventListener("close", start);
  // Going to another page sends a ripple out through the rings
  addEventListener("hashchange", () => { if (still()) setTimeout(start, 0); else wave = 1; });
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
