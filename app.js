let z = 1000;
const mobile = () => window.innerWidth <= 768;
const desktop = document.querySelector(".desktop");
const tasks = document.getElementById("tasks");
const CTRL = `<div class="ctrl"><button class="min" aria-label="minimize"></button><button class="max" aria-label="maximize"></button><button class="x" aria-label="close"></button></div>`;

// XP behaviour: the front window gets the bright title bar and a pressed taskbar button.
function front(win) {
  win.style.zIndex = ++z;
  document.querySelectorAll(".window.active").forEach(w => w.classList.remove("active"));
  document.querySelectorAll(".task.on").forEach(t => t.classList.remove("on"));
  win.classList.add("active");
  win._task?.classList.add("on");
}
function restore(win) { win.classList.remove("minimized"); front(win); }
function minimize(win) { win.classList.add("minimized"); win.classList.remove("active"); win._task?.classList.remove("on"); }

function addTask(win, title, img) {
  const t = document.createElement("button");
  t.className = "task";
  t.innerHTML = (img ? `<img src="${img}" alt="">` : "") + `<span>${title}</span>`;
  t.onclick = () => win.classList.contains("active") && !win.classList.contains("minimized") ? minimize(win) : restore(win);
  tasks.appendChild(t);
  win._task = t;
}

function setupWindow(win, { closable }) {
  const head = win.querySelector("header");
  head.insertAdjacentHTML("beforeend", CTRL);
  win.addEventListener("pointerdown", () => front(win));
  win.querySelector(".min").onclick = () => minimize(win);
  win.querySelector(".max").onclick = () => win.classList.toggle("maxed");
  head.ondblclick = e => { if (!e.target.closest("button")) win.classList.toggle("maxed"); };
  win.querySelector(".x").onclick = () => closable ? (win._task?.remove(), win.remove()) : minimize(win);
  head.addEventListener("pointerdown", e => {
    if (mobile() || e.target.closest("button") || win.classList.contains("maxed")) return;
    const r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    if (win.parentElement !== desktop) {                       // detach from the column on first drag
      win.style.position = "absolute"; win.style.left = r.left + "px"; win.style.top = r.top + "px";
      desktop.appendChild(win);
    }
    const move = ev => {
      const maxY = window.innerHeight - 30 - 30;
      win.style.left = Math.max(-win.offsetWidth + 60, Math.min(window.innerWidth - 60, ev.clientX - dx)) + "px";
      win.style.top = Math.max(0, Math.min(maxY, ev.clientY - dy)) + "px";
    };
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  });
}

let opened = 0;
function openFolder(f) {
  let win = document.getElementById("f-" + f.id);
  if (!win) {
    win = document.createElement("section");
    win.className = "window folder"; win.id = "f-" + f.id;
    win.innerHTML = `<header><img class="ico" src="${f.img}" alt=""><span class="title">${f.title}</span></header><div class="body">${f.html}</div>`;
    const n = opened++ % 6, w = f.width || 440;
    if (f.width) win.style.width = w + "px";
    desktop.appendChild(win);
    win.style.left = Math.max(10, (window.innerWidth - win.offsetWidth) / 2 + n * 30) + "px";
    win.style.top = (40 + n * 30) + "px";
    setupWindow(win, { closable: true });
    addTask(win, f.title, f.img);
    if (f.onOpen) window[f.onOpen]?.(win);
  }
  restore(win);
}

const link = (f, cls, inner) => {
  const ext = f.href.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
  return `<a class="${cls}" href="${f.href}"${ext}>${inner}</a>`;
};
const iconHTML = f => {
  const inner = `${f.img ? `<img src="${f.img}" alt="">` : ICONS[f.icon]}<span>${f.label}</span>`;
  return f.href ? link(f, "icon", inner) : `<button class="icon" data-id="${f.id}">${inner}</button>`;
};
// side: "left" / "right" = desktop columns, "top" = above the photo, "corner" = bottom-right.
["left", "right", "top", "corner"].forEach(side =>
  document.getElementById("icons-" + side).innerHTML = FOLDERS.filter(f => f.side === side).map(iconHTML).join(""));
document.querySelectorAll("button.icon").forEach(b => b.onclick = () => openFolder(FOLDERS.find(f => f.id === b.dataset.id)));

// Reviews: a window that is open on arrival (close or minimise it, and the taskbar brings it back).
// Each review shows the person's name linked to their site, then their words, folded after a few lines.
const reviews = document.getElementById("reviews");
document.getElementById("reviews-list").innerHTML = REVIEWS.map(r => `
  <article class="review">
    <div class="rv-head">${r.img ? `<img src="${r.img}" alt="">` : ""}<div>
      <a class="rv-name" href="${r.url}" target="_blank" rel="noopener">${r.name}</a>
      <a class="rv-site" href="${r.url}" target="_blank" rel="noopener">${r.site}</a></div></div>
    <div class="rv-text">${r.text.map(p => `<p>${p}</p>`).join("")}</div>
    <button type="button" class="rv-more" aria-expanded="false">Read full review</button>
  </article>`).join("");
reviews.addEventListener("click", e => {
  const b = e.target.closest(".rv-more");
  if (!b) return;
  const open = b.closest(".review").classList.toggle("open");
  b.textContent = open ? "Show less" : "Read full review";
  b.setAttribute("aria-expanded", open);
});
setupWindow(reviews, { closable: false });
addTask(reviews, "Reviews", "img/icons/star.svg");
front(reviews);

// The spinning photo (with Contact Me above it) can be dragged around on desktop; a plain click still toggles the hello balloon.
const me = document.getElementById("me");
let meMoved = false;
me.querySelector(".spin").draggable = false;
me.addEventListener("pointerdown", e => {
  if (mobile() || e.target.closest(".icon") || e.target.closest(".hello")) return;
  const r = me.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
  meMoved = false;
  const move = ev => {
    if (!meMoved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
    meMoved = true; me.classList.add("dragging");
    me.style.transform = "none";
    me.style.left = Math.max(-r.width / 2, Math.min(innerWidth - r.width / 2, r.left + ev.clientX - sx)) + "px";
    me.style.top = Math.max(-r.height / 2, Math.min(innerHeight - 30 - r.height / 3, r.top + ev.clientY - sy)) + "px";
  };
  const up = () => { me.classList.remove("dragging"); removeEventListener("pointermove", move); removeEventListener("pointerup", up); };
  addEventListener("pointermove", move); addEventListener("pointerup", up);
});
me.onclick = e => { if (meMoved) { meMoved = false; return; } if (!e.target.closest(".icon")) { me.classList.remove("intro"); me.classList.toggle("open"); } };
// The balloon shows on arrival; once a mouse has been over the photo and leaves, it only shows on hover.
me.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") me.classList.remove("intro"); });

// Gaming window: live Dota 2 stats from OpenDota's free public API (no key needed).
const DOTA_ID = 88101533;
const MEDALS = ["", "Herald", "Guardian", "Crusader", "Archon", "Legend", "Ancient", "Divine", "Immortal"];
async function loadDota(win) {
  const box = win.querySelector("#dota-stats");
  const get = path => fetch(`https://api.opendota.com/api/players/${DOTA_ID}${path}`).then(r => { if (!r.ok) throw r.status; return r.json(); });
  try {
    const [p, wl, recent] = await Promise.all([get(""), get("/wl"), get("/recentMatches")]);
    const t = p.rank_tier || 0, medal = t ? MEDALS[Math.floor(t / 10)] + (t % 10 && t < 80 ? " " + (t % 10) : "") : "Unranked";
    const total = wl.win + wl.lose, rate = total ? (100 * wl.win / total).toFixed(1) : "0";
    const rw = recent.filter(m => (m.player_slot < 128) === m.radiant_win).length;
    box.innerHTML = `<div class="stats dota-stats">
      <div><b>${medal}</b>current rank</div>
      <div><b>${rate}%</b>win rate over ${total.toLocaleString()} games</div>
      <div><b>${rw}-${recent.length - rw}</b>last ${recent.length} games</div></div>`;
  } catch (e) { box.innerHTML = ""; }
}

// Financial markets window: when maximised, a row of recent shorts, newest on the left.
// data/shorts.json is refreshed by .github/workflows/youtube-sync.yml from the channel's RSS feed.
async function loadShorts(win) {
  let list = [];
  try { list = await fetch("data/shorts.json", { cache: "no-cache" }).then(r => r.json()); } catch (e) { return; }
  list = list.filter(v => /^[\w-]{11}$/.test(v.id));
  if (!list.length) return;
  win.classList.add("has-shorts");
  const row = win.querySelector("#nahf-shorts");
  const draw = () => {
    if (!win.classList.contains("maxed")) { row.innerHTML = ""; row.dataset.n = ""; return; }
    const card = 230, gap = 28;                               // roomy cards, never crowded
    const n = Math.max(1, Math.min(list.length, Math.floor((row.clientWidth + gap) / (card + gap))));
    if (row.dataset.n == n) return;
    row.dataset.n = n;
    row.innerHTML = "";
    list.slice(0, n).forEach((v, i) => {
      const f = document.createElement("figure");
      f.innerHTML = `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}" allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy"></iframe></div><figcaption></figcaption>`;
      f.querySelector("iframe").title = v.title;
      f.querySelector("figcaption").textContent = (i ? "" : "Latest: ") + v.title;
      row.appendChild(f);
    });
  };
  new MutationObserver(draw).observe(win, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", draw);
  draw();
}

// Financial markets window, maximised: stats, growth vs the S&P 500, positions and all-time ranking.
// data/markets.json holds percentages only. It is built from the private trading ledger with
// tools/markets/build_markets.py, and the S&P column is filled by tools/markets/sync_spy.py
// (see HANDOFF.md); the ledger itself never goes in this repo.
function loadMarkets(win) {
  loadShorts(win);
  fetch("data/markets.json", { cache: "no-cache" }).then(r => r.json()).then(m => drawMarkets(win, m)).catch(() => {});
}
function drawMarkets(win, m) {
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const pct = (v, d = 1) => (v > 0 ? "+" : v < 0 ? "\u2212" : "") + Math.abs(v).toFixed(d) + "%";
  const tone = v => v > 0 ? "up" : v < 0 ? "down" : "";
  const fmt = iso => new Date(iso + "T12:00:00").toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  const st = m.stats;
  win.classList.add("has-markets");
  win.querySelector(".nahf-stats").innerHTML = [
    [pct(st.total, 2), "return on money put in", tone(st.total)],
    [pct(st.twr, 1), `vs ${pct(st.spy, 1)} for the S&amp;P 500 since ${fmt(m.since)}`, tone(st.twr - st.spy)],
    [pct(st.best.chg, 2), `best day (Day ${esc(st.best.day)})`, "up"],
    [pct(st.worst.chg, 2), `worst day (Day ${esc(st.worst.day)})`, "down"],
    [esc(st.days), "trading days posted", ""]
  ].map(([b, t, c]) => `<div><b class="${c}">${b}</b>${t}</div>`).join("");
  win.querySelector(".nahf-pos tbody").innerHTML = m.positions.map(p =>
    `<tr><td>${esc(p.t)}${p.short ? ' <small>short</small>' : ""}</td><td><span class="bar" style="--w:${Math.min(100, p.w)}%"></span>${p.w.toFixed(1)}%</td><td class="${tone(p.pl)}">${p.pl == null ? "" : pct(p.pl)}</td></tr>`).join("");
  const rank = (title, list, cls) => `<h5>${title}</h5>` + list.map(c =>
    `<div class="rk"><span>${esc(c.t)}</span><i class="${cls}" style="--w:${Math.min(100, 100 * Math.abs(c.c) / Math.abs(m.winners[0]?.c || 1))}%"></i><b class="${tone(c.c)}">${pct(c.c, 2)}</b></div>`).join("");
  win.querySelector(".nahf-rank").innerHTML = rank(`Top ${m.winners.length}`, m.winners, "up") + rank(`Bottom ${m.losers.length}`, m.losers, "down");
  win.querySelector(".nahf-upd").textContent = `Updated ${fmt(m.updated)}. Not financial advice.`;

  const RANGES = [["1M", 1], ["3M", 3], ["6M", 6], ["1Y", 12], ["5Y", 60], ["All", 0]];
  const box = win.querySelector(".ranges"), svg = win.querySelector(".nahf-chart svg"), note = win.querySelector(".nahf-note");
  let cur = "All";
  box.innerHTML = RANGES.map(([k]) => `<button type="button" data-r="${k}">${k}</button>`).join("");
  box.onclick = e => { const b = e.target.closest("button"); if (b) { cur = b.dataset.r; draw(); } };
  const draw = () => {
    box.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.r === cur));
    const months = RANGES.find(r => r[0] === cur)[1], end = new Date(m.updated + "T12:00:00");
    const from = new Date(end); from.setMonth(from.getMonth() - months);
    let pts = m.series.filter(s => s.s != null && (!months || new Date(s.d + "T12:00:00") >= from));
    const clipped = months && new Date(m.since + "T12:00:00") > from;
    if (pts.length < 2) pts = m.series.slice(-2);
    const p0 = pts[0], re = (v, b) => 100 * ((1 + v / 100) / (1 + b / 100) - 1);
    const P = pts.map(s => re(s.p, p0.p)), S = pts.map(s => re(s.s, p0.s));
    const W = svg.clientWidth || 600, H = 240, L = 44, R = 92, T = 12, B = 26;
    const lo = Math.min(0, ...P, ...S), hi = Math.max(0, ...P, ...S), pad = (hi - lo) * .08 || 1;
    const y = v => T + (H - T - B) * (1 - (v - lo + pad) / (hi - lo + 2 * pad));
    const x = i => L + (W - L - R) * i / (pts.length - 1);
    const line = (A, c) => `<polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" points="${A.map((v, i) => x(i).toFixed(1) + "," + y(v).toFixed(1)).join(" ")}"/>`;
    const step = (hi - lo) > 12 ? 5 : (hi - lo) > 5 ? 2 : 1, ticks = [];
    for (let v = Math.ceil((lo - pad) / step) * step; v <= hi + pad; v += step) ticks.push(v);
    const lab = (A, c, name) => `<text x="${x(A.length - 1) + 6}" y="${y(A[A.length - 1]) + 4}" fill="${c}" font-weight="700">${name} ${pct(A[A.length - 1])}</text>`;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H);
    svg.innerHTML = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? "#e3e3e3" : "#999"}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" fill="#666">${v > 0 ? "+" : ""}${v}%</text>`).join("") +
      `<text x="${L}" y="${H - 6}" fill="#666">${fmt(p0.day === "0" ? m.since : p0.d)}</text><text x="${W - R}" y="${H - 6}" fill="#666" text-anchor="end">${fmt(pts[pts.length - 1].d)}</text>` +
      line(S, "#1a3cff") + line(P, "#2f8f1f") + lab(P, "#2f8f1f", "Me") + lab(S, "#1a3cff", "S&amp;P");
    note.textContent = (clipped || !months ? `Tracking started ${fmt(m.since)}, so this shows everything so far. ` : "") +
      "My line is time-weighted, so money I add doesn't count as growth. S&P 500 is SPY's daily close.";
  };
  new ResizeObserver(() => win.classList.contains("maxed") && draw()).observe(svg);
  draw();
}

// Start button: decorative for now (see START_MENU in content.js).
const start = document.getElementById("start");
start.onclick = () => { start.classList.add("down"); setTimeout(() => start.classList.remove("down"), 180); };

const clock = document.getElementById("clock");
const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
tick(); setInterval(tick, 10000);

function showJob(job) {
  const body = job.closest(".body");
  body.querySelectorAll(".job.on").forEach(x => x.classList.remove("on"));
  job.classList.add("on");
  body.querySelector(".tl-info").innerHTML = jobInfo(JOBS[job.dataset.i]);
}
document.addEventListener("click", e => {
  const job = e.target.closest(".job");
  if (!job) return;
  job.closest(".chart").querySelectorAll(".job.pinned").forEach(x => x.classList.remove("pinned"));
  job.classList.add("pinned");
  showJob(job);
});
document.addEventListener("mouseout", e => {
  const chart = e.target.closest(".chart");
  if (!chart || chart.contains(e.relatedTarget)) return;
  const pinned = chart.querySelector(".job.pinned") || chart.querySelector(`.job[data-i="${JOBS.findIndex(j => j.now)}"]`);
  if (pinned) showJob(pinned);
});

const preview = document.createElement("div");
preview.className = "preview";
document.body.appendChild(preview);
document.addEventListener("mouseover", e => {
  const job = e.target.closest(".job");
  if (job) showJob(job);
  const tile = e.target.closest(".tile");
  if (!tile || mobile() || preview.dataset.i === tile.dataset.i && preview.classList.contains("on")) return;
  const b = BUILDS[tile.dataset.i];
  preview.dataset.i = tile.dataset.i;
  preview.innerHTML = `<div class="bar"><i></i><i></i><i></i><span>${new URL(b.url).host}</span></div>` +
    (b.video ? `<video src="${b.video}" autoplay muted loop playsinline></video>` : "") + `<p><b>${b.name}</b><br>${b.text}</p>`;
  // Sit just under the hovered tile (flip above it if there is no room), not at the window's bottom edge.
  const r = tile.getBoundingClientRect(), pw = 420, ph = b.video ? 360 : 100, floor = innerHeight - 40;
  const top = r.bottom + 8 + ph <= floor ? r.bottom + 8 : r.top - ph - 8;
  preview.style.left = Math.max(10, Math.min(r.left + 20, innerWidth - pw - 10)) + "px";
  preview.style.top = Math.max(10, Math.min(top, floor - ph)) + "px";
  preview.style.zIndex = z + 1;
  preview.classList.add("on");
});
document.addEventListener("mouseout", e => {
  const tile = e.target.closest(".tile");
  if (tile && !tile.contains(e.relatedTarget)) preview.classList.remove("on");
});
