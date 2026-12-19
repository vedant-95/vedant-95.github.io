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
me.onclick = e => { if (meMoved) { meMoved = false; return; } if (!e.target.closest(".icon")) me.classList.toggle("open"); };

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
  const r = tile.getBoundingClientRect(), wr = tile.closest(".window").getBoundingClientRect(), pw = 420;
  preview.style.left = Math.max(10, Math.min(r.left + 20, innerWidth - pw - 10)) + "px";
  preview.style.top = Math.max(10, Math.min(wr.bottom - 24, innerHeight - (b.video ? 380 : 120))) + "px";
  preview.style.zIndex = z + 1;
  preview.classList.add("on");
});
document.addEventListener("mouseout", e => {
  const tile = e.target.closest(".tile");
  if (tile && !tile.contains(e.relatedTarget)) preview.classList.remove("on");
});
