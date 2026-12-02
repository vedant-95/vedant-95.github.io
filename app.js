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
  }
  restore(win);
}

document.getElementById("icons").innerHTML = FOLDERS.map(f => {
  const inner = `${f.img ? `<img src="${f.img}" alt="">` : ICONS[f.icon]}<span>${f.label}</span>`;
  if (!f.href) return `<button class="icon" data-id="${f.id}">${inner}</button>`;
  const ext = f.href.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
  return `<a class="icon" href="${f.href}"${ext}>${inner}</a>`;
}).join("");
document.querySelectorAll("button.icon").forEach(b => b.onclick = () => openFolder(FOLDERS.find(f => f.id === b.dataset.id)));

document.getElementById("status").innerHTML = STATUS;
document.getElementById("reviews").innerHTML = REVIEWS.map(r =>
  `<div class="review"><div class="face">${r.name[0]}</div><div><b>${r.name}</b>, <em>${r.role}</em><p>${r.text}</p></div></div>`).join("");
document.querySelectorAll(".boxes .window").forEach(w => { setupWindow(w, { closable: false }); addTask(w, w.dataset.title); });

// Every role is its own stacked <span>; only opacity changes, the text never does (avoids stale letters on iOS Safari).
let ri = 0; const role = document.getElementById("role");
role.innerHTML = ROLES.map((r, i) => `<span${i ? "" : ' class="on"'}>${r}</span>`).join("");
const roles = role.children;
setInterval(() => { roles[ri].classList.remove("on"); ri = (ri + 1) % roles.length; setTimeout(() => roles[ri].classList.add("on"), 300); }, 2200);

document.getElementById("me").onclick = e => e.currentTarget.classList.toggle("open");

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
front(document.getElementById("w-intro"));
