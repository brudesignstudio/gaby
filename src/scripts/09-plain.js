/* ---------- The Normal version: plain color, big tiles, no map. Its pictures are the person's own numbers and words ---------- */
const PLAIN = {
  hero(){
    if (!S.apps.length) return "";
    const now = weekStart(today()), weeks = Array.from({ length:8 }, (_, i) => { const w = shift(now, -7 * (7 - i)); return { w, n:S.apps.filter(a => weekStart(a.date) === w).length }; }), top = Math.max(1, ...weeks.map(x => x.n)), day = w => fromISO(w).toLocaleDateString("en-US", { month:"short", day:"numeric" });
    return `<p class="weeks-cap">Applications per week</p><ol class="weeks">${weeks.map((x, i) => `<li><b>${x.n}</b><span>${i === 7 ? "This week" : day(x.w)}</span><i style="--h:${6 + x.n / top * 190}px"></i></li>`).join("")}</ol>`;
  },
  rig(){
    const r = S.rig, row = (k, v) => `<li><b>${k}</b><span>${esc(v || "Not set yet")}</span></li>`;
    return `<ul class="pic pic-list">${row("Role", r.role)}${row("Industry", r.industry)}${row("Location", r.location)}${r.bool ? `<li class="code"><div>${esc(r.bool)}</div></li>` : ""}</ul>`;
  },
  resume(){
    const lines = S.cv.text.split("\n").map(l => l.trim()).filter(Boolean).slice(0, 26), name = S.cv.name || S.user;
    return `<div class="pic pic-paper" aria-hidden="true"><b>${esc(name)}</b>${lines.length ? lines.filter(l => l.toLowerCase() !== name.toLowerCase()).map(l => `<p${l.length < 40 && l === l.toUpperCase() && /[A-Z]/.test(l) ? ' class="h"' : ""}>${esc(l)}</p>`).join("") : [62, 100, 94, 88, 40, 100, 96, 72, 90].map(w => `<u style="width:${w}%"></u>`).join("")}</div>`;
  },
  match(){
    const r = S.job.result, C = 2 * Math.PI * 50;
    return `<ul class="pic pic-rings">${SCORES.map(([k, n]) => `<li><div class="ring"><svg viewBox="0 0 118 118" aria-hidden="true"><circle cx="59" cy="59" r="50"/>${r?.[k] ? `<circle class="arc" cx="59" cy="59" r="50" stroke-dasharray="${r[k] / 100 * C} ${C}"/>` : ""}</svg><b>${r ? r[k] + "%" : `<span class="sr">No score yet</span>`}</b></div>${n}</li>`).join("")}</ul>`;
  },
  tracker(){
    const n = Object.keys(STAGES).map(k => [k, S.apps.filter(a => a.stage === k).length]), top = Math.max(1, ...n.map(x => x[1]));
    return `<ul class="pic pic-bars">${n.map(([k, c]) => `<li class="s-${k}"><span>${STAGES[k]}</span><i style="--n:${c / top * 100}%"></i><b>${c}</b></li>`).join("")}</ul>`;
  }
};
function renderPlain(){
  const on = plain() && !!S.user, job = S.job.result && [S.job.title, S.job.company].filter(Boolean).join(" at "), live = S.apps.filter(a => INTERVIEWING.includes(a.stage)).length;
  const tile = (to, name, line, label, tone) => `<section class="big-tile ${tone}"><h2>${name}</h2><p>${esc(line)}</p><a class="btn primary" href="#${to}">${label}</a>${PLAIN[to]()}</section>`;
  $("#hero-art").innerHTML = on ? PLAIN.hero() : "";
  $("#plain-home").innerHTML = on ? tile("rig", "RIG", "Find the jobs worth your time.", "Find jobs", "cream") + tile("resume", "My Resume", "Upload it once. Use it for every job.", "Open my resume", "cocoa")
    + tile("match", "Job Match", job || "See if it's worth applying.", "Score a job", "") + tile("tracker", "Applications", S.apps.length ? `${plural(S.apps.length, "application")}, ${live} in interviews.` : "Every job in one place.", "See my applications", "cream") : "";
}
/* In Normal her brain is a small button in the corner of every page. In Advanced it's the middle of Home */
function applyVersion(){
  document.documentElement.classList.toggle("normal", plain());
  const home = plain() ? document.body : $("#view-home"), orbit = $("#orbit"); if (orbit.parentElement !== home) home.append(orbit);
  $("#view-home").hidden = plain() && pageNow() !== "home"; applySound();
}
/* Typing Advanced or Normal in the chat. True if it switched */
function setVersion(v){
  if (S.version === v) return false;
  S.version = v; save("version", true); applyVersion(); renderHome(); applyMotion(); if ($("#set").open) renderSettings(); toSection(pageNow()); return true;
}
