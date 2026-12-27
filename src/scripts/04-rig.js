/* ---------- RIG: role, industry, location in; one clean Boolean out ---------- */
const INDUSTRIES = "Accounting,Advertising,Aerospace,Agriculture,Architecture,Automotive,Banking,Biotechnology,Commercial construction,Consulting,Consumer goods,Cybersecurity,Defense,E-commerce,Education,Energy,Engineering,Entertainment,Event planning,Fashion,Film and television,Financial services,Fitness,Food and beverage,Government,Healthcare,Hospitality,Human resources,Insurance,Interior design,Legal services,Logistics,Manufacturing,Marketing,Media,Medical devices,Mental health,Nonprofit,Oil and gas,Pharmaceutical,Private equity,Public relations,Real estate,Renewable energy,Residential construction,Restaurants,Retail,SaaS,Semiconductors,Software,Sports,Supply chain,Telecommunications,Transportation,Travel and tourism,Utilities,Veterinary,Video games,Wholesale".split(",");
const rigPrompt = () => fill(PROMPTS.boolean, { ROLE:S.rig.role.trim(), INDUSTRY:S.rig.industry.trim() || "(open to any)", LOCATION:S.rig.location.trim() || "(open to any, so leave out the location group)" });
const rigReady = () => { if (S.rig.role.trim()) return true; toast("Add the role you're looking for first"); $("#r-role").focus(); return false; };

/* Puts any Boolean in the house format: quotes around every phrase, parentheses around every group, AND, OR and NOT in caps (from P.I.P.E.R.) */
function cleanBoolean(text){
  let s = answerText(text).replace(/[“”„‟″]/g, '"').replace(/[‘’]/g, "'");
  const block = /```[a-z]*\n?([\s\S]*?)```/i.exec(s); if (block) s = block[1];
  s = s.replace(/`/g, "");
  const lines = s.split("\n").map(l => l.trim()).filter(Boolean);
  // Drop the chat around the string: keep lines with quoted terms, or with nothing but operators and parentheses
  if (lines.length > 1 && s.includes('"')) s = lines.filter(l => l.includes('"') || /^[\s()]*((AND|OR|NOT)[\s()]*)*$/i.test(l)).join(" "); else s = lines.join(" ");
  if (!/["()]|\b(AND|OR)\b/.test(s)) return "";
  s = s.replace(/^[^"(]*?:\s*(?=["(])/, "");
  const toks = []; let buf = "";
  const flush = () => { const t = buf.replace(/\s+/g, " ").trim().replace(/^[,;.]+|[,;.]+$/g, "").trim(); if (/[\p{L}\d]/u.test(t)) toks.push({ t:"ph", v:t }); buf = ""; };
  for (let i = 0; i < s.length;){
    const ch = s[i];
    if (ch === '"'){ flush(); const j = s.indexOf('"', i + 1), v = (j < 0 ? s.slice(i + 1) : s.slice(i + 1, j)).replace(/\s+/g, " ").trim(); if (v) toks.push({ t:"ph", v }); i = j < 0 ? s.length : j + 1; continue; }
    if (ch === "(" || ch === ")"){ flush(); toks.push({ t:ch }); i++; continue; }
    const m = /^(AND|OR|NOT)(?![A-Za-z0-9])/i.exec(s.slice(i));
    if (m && (i === 0 || /[\s()"]/.test(s[i - 1]))){ flush(); toks.push({ t:"op", v:m[1].toUpperCase() }); i += m[1].length; continue; }
    buf += ch; i++;
  }
  flush();
  const clean = [];
  for (const tk of toks){
    const prev = clean.at(-1);
    if (tk.t === "op"){ if (tk.v === "NOT"){ if (prev?.t === "op") clean.pop(); clean.push(tk); continue; } if (!prev || prev.t === "op" || prev.t === "(") continue; }
    if (tk.t === ")" && prev?.t === "("){ clean.pop(); continue; }
    if (tk.t === ")" && prev?.t === "op") clean.pop();
    clean.push(tk);
  }
  while (clean.at(-1)?.t === "op") clean.pop();
  let out = "", prev = null, depth = 0;
  for (const tk of clean){
    if (tk.t === ")" && !depth) continue;
    if ((tk.t === "ph" || tk.t === "(") && prev && (prev.t === "ph" || prev.t === ")")) out += " AND ";
    if (tk.t === "ph") out += depth ? `"${tk.v}"` : `("${tk.v}")`;
    else if (tk.t === "op") out += ` ${tk.v} `;
    else { out += tk.t; depth += tk.t === "(" ? 1 : -1; }
    prev = tk;
  }
  return (out + ")".repeat(Math.max(0, depth))).replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").trim();
}
const boolHTML = s => s.split(/("[^"]*")/).map((p, i) => i % 2 ? `<span>${esc(p)}</span>` : esc(p).replace(/\b(AND|OR|NOT)\b/g, "<b>$1</b>")).join("");

/* Job boards have their own location box, which works better than city names inside the search. So the links move it there. */
function splitLocation(bool, place){
  const groups = bool.split(/ AND (?=\()/), city = place.split(",")[0].trim().toLowerCase();
  if (!city || groups.length < 2) return { q:bool, where:place.trim() };
  const i = groups.findIndex(g => (g.match(/"[^"]*"/g) || []).some(t => t.slice(1, -1).toLowerCase().split(",")[0].trim() === city));
  return i < 0 ? { q:bool, where:"" } : { q:groups.filter((_, n) => n !== i).join(" AND "), where:place.trim() };
}
/* Where each button goes. These are the addresses the LinkedIn, Indeed and ZipRecruiter iPhone apps have registered, so iOS opens the app if it's installed.
   ZipRecruiter gets the plain job title: it doesn't say that its job search understands Boolean. */
function boardUrls(rig, ios = IOS){
  const { q, where } = splitLocation(rig.bool, rig.location), place = rig.location.trim(), remote = /\bremote\b/i.test(place), enc = encodeURIComponent, w = remote ? "" : where;
  const title = rig.role.trim() || (/"([^"]+)"/.exec(rig.bool)?.[1] ?? ""), city = /^([^,]+),\s*([A-Za-z]{2})$/.exec(place), slug = s => enc(s.trim().replace(/[^\p{L}\d]+/gu, "-").replace(/^-|-$/g, ""));
  return {
    linkedin:"https://www.linkedin.com/jobs/search?keywords=" + enc(q) + (w ? "&location=" + enc(w) : "") + (remote ? "&f_WT=2" : ""),
    indeed:"https://www.indeed.com/jobs?q=" + enc(q) + (where ? "&l=" + enc(where) : ""),
    ziprecruiter:ios && city && slug(title) ? `https://www.ziprecruiter.com/Jobs/${slug(title)}/-in-${slug(city[1])},${city[2].toUpperCase()}` : "https://www.ziprecruiter.com/jobs-search?search=" + enc(title) + (place ? "&location=" + enc(remote ? "Remote" : place) : "")
  };
}
const BOARDS = { linkedin:"LinkedIn", indeed:"Indeed", ziprecruiter:"ZipRecruiter" };
function useBoolean(how){
  const t = $("#r-answer").value, st = $("#r-status"); st.textContent = "";
  if (S.rig.answer !== t){ S.rig.answer = t; save("rig"); }
  if (!t.trim()) return;
  const own = isOwnPrompt(t), s = own ? "" : cleanBoolean(t);
  if (s){ if (s !== S.rig.bool){ S.rig.bool = s; save("rig"); renderBool(); } if (how === "paste") st.textContent = "Ready to use."; return; }
  if (how !== "type") st.textContent = own ? `That's the prompt, not the answer. Send it in ${llm().name} first, then copy what comes back.` : "There's no Boolean search in that text. Copy just the search and paste it again.";
}
function renderBool(){
  const s = S.rig.bool; $("#r-out").hidden = !s; if (!s) return;
  $("#r-bool").innerHTML = boolHTML(s);
  const { q, where } = splitLocation(s, S.rig.location), urls = boardUrls(S.rig); for (const b in urls) $("#go-" + b).href = urls[b];
  $("#board-hint").textContent = q !== s ? `LinkedIn and Indeed get ${where} in their own location box, with the city names left out of the search. Copy search gives you all of it. ` : "";
  $("#board-hint").textContent += "ZipRecruiter gets your job title and location in plain words.";
}
const RIG_IN = { role:"#r-role", industry:"#r-ind", location:"#r-geo" };
function renderRig(){ for (const k in RIG_IN) $(RIG_IN[k]).value = S.rig[k]; $("#r-answer").value = S.rig.answer; renderBool(); }
for (const k in RIG_IN) $(RIG_IN[k]).addEventListener("input", e => { S.rig[k] = e.target.value; save("rig"); if (k !== "industry") renderBool(); });
$("#industries").innerHTML = INDUSTRIES.map(i => `<option value="${esc(i)}">`).join("");
$("#rig-form").addEventListener("submit", e => { e.preventDefault(); $("#rig-open").click(); });
$("#rig-form").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input") && !e.isComposing){ e.preventDefault(); $("#rig-open").click(); } });
handOff($("#rig-open"), { ready:rigReady, prompt:rigPrompt, inUrl:true });
$("#rig-copy").addEventListener("click", () => copyPrompt(rigReady, rigPrompt));
/* For anyone who doesn't know their RIG yet: the resume goes to the AI, which asks questions first and then suggests three directions. It has a resume in it, so it goes by clipboard. */
const findPrompt = () => fill(PROMPTS["find-rig"], jobVars());
const findReady = () => { if (S.cv.text.trim()) return true; toast("Add your resume first, so there's something to go on", 6000, { label:"Go to My Resume", fn:() => { location.hash = "resume"; } }); return false; };
handOff($("#find-open"), { ready:findReady, prompt:findPrompt });
$("#find-copy").addEventListener("click", () => copyPrompt(findReady, findPrompt));
$("#rig-paste").addEventListener("click", () => pasteInto($("#r-answer")));
answerBox($("#r-answer"), useBoolean, t => /\)\s*AND\s*\(/i.test(t));
$("#rig-copy-bool").addEventListener("click", async () => toast(await copyText(S.rig.bool) ? "Search copied. Paste it into any job board." : "Copying was blocked. Select the search and copy it."));
