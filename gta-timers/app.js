// [id, icon, name, description, minutes, runs to full (0 = no counter), unconfirmed]
const groups = {
  "Businesses": [
    ["bunker","🔫","Bunker resupply","One supply bar, fully upgraded.",140,5],
    ["acid","🧪","Acid lab resupply","One supply bar, equipment upgrade.",240,1],
    ["mc","🏍️","MC business resupply","Coke, meth, cash and so on.",150,0,1],
    ["safe","🪩","Nightclub safe","Time to fill from empty at high popularity.",240,0]
  ],
  "Heists": [
    ["fleeca","🏦","The Fleeca Job","Two-player bank job.",48],
    ["prison","🚓","The Prison Break","Four-player breakout.",48],
    ["humane","🔬","Humane Labs Raid","Steal from the research lab.",48],
    ["series","💊","Series A Funding","Drug trade takedown.",48],
    ["pacific","💰","Pacific Standard Job","The big apartment bank job.",48],
    ["dd1","🛰️","Doomsday act 1","The Data Breaches.",48],
    ["dd2","🚀","Doomsday act 2","The Bogdan Problem.",48],
    ["dd3","☢️","Doomsday act 3","The Doomsday Scenario.",48],
    ["casino","🎰","Diamond Casino Heist","Rob the casino vault.",48],
    ["cayosolo","🏝️","Cayo Perico (solo)","Island heist, done alone.",144],
    ["cayocrew","🛥️","Cayo Perico (crew)","Island heist with others.",48],
    ["kortzsolo","🖼️","Kortz Center (solo)","Art heist, done alone.",144],
    ["kortzcrew","🗿","Kortz Center (crew)","Art heist with others.",48],
    ["cluck","🐔","Cluckin' Bell Farm Raid","Free to start, soloable.",60],
    ["knoway","🚕","KnoWay Out","Robbery contract.",48,0,1]
  ],
  "Side missions": [
    ["payphone","☎️","Payphone hit","Agency assassination.",10],
    ["security","🛡️","Security contract","Agency job.",5],
    ["dre","🎧","Dr. Dre contract","Agency VIP contract finale.",48],
    ["auto","🔧","Auto Shop contract","Robbery contract finale.",48],
    ["vip","💼","VIP work","Same job again, such as Headhunter.",10],
    ["terror","🚚","Terrorbyte client job","Between client jobs.",30],
    ["club","📦","Nightclub goods sourcing","Between sourcing missions.",20],
    ["fooligan","🤡","Fooligan job","Dax's acid lab jobs.",48]
  ]
};

const KEY = "gta-timers";
let state = {};
try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
const fmt = ms => {
  const s = Math.floor(ms / 1000);
  return [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, "0")).join(":");
};
const cards = [];

for (const [title, items] of Object.entries(groups)) {
  const h = document.createElement("h2"), grid = document.createElement("div");
  h.textContent = title; grid.className = "grid"; app.append(h, grid);
  for (const [id, icon, name, desc, mins, max, unsure] of items) {
    const s = state[id] ||= { mins, runs: 0, end: 0 };
    const el = document.createElement("article");
    el.innerHTML = `<div class="pic">${icon}</div><div class="body"><h3>${name}</h3><p>${desc}</p>
      <div class="time"></div>
      <div class="row"><button class="go">Start</button><button class="reset">Reset</button></div>
      <small class="status"></small>
      <small><label>Minutes <input type="number" min="1" value="${s.mins}"></label>${unsure ? " (unconfirmed)" : ""}</small></div>`;
    const q = x => el.querySelector(x);
    // Optional own screenshot: img/<id>.jpg replaces the icon
    const img = new Image();
    img.onerror = () => { if (img.src.endsWith(".jpg")) img.src = `img/${id}.svg`; };
    img.onload = () => { q(".pic").style.backgroundImage = `url(${img.src})`; q(".pic").textContent = ""; };
    img.src = `img/${id}.jpg`;
    q(".go").onclick = () => {
      s.end = Date.now() + s.mins * 60000;
      if (max) s.runs = s.runs >= max ? 1 : s.runs + 1;
      save(); tick();
    };
    q(".reset").onclick = () => { s.end = 0; s.runs = 0; save(); tick(); };
    q("input").onchange = e => { s.mins = Number(e.target.value) > 0 ? Number(e.target.value) : mins; e.target.value = s.mins; save(); tick(); };
    grid.append(el);
    cards.push({ el, s, max, q });
  }
}

function tick() {
  for (const { el, s, max, q } of cards) {
    const left = s.end - Date.now(), ready = left <= 0;
    el.className = ready ? "card ready" : "card";
    q(".time").textContent = ready ? "Ready" : fmt(left + 999);
    let text = !s.end ? "Not started" : ready ? `Late by ${fmt(-left)}` : "Running";
    if (max) text += ` · resupply ${s.runs} of ${max}${ready && s.runs >= max ? ", full, go sell" : ""}`;
    q(".status").textContent = text;
  }
}
tick();
setInterval(tick, 1000);

// Tabs: show one section at a time
const nav = document.createElement("nav");
const grids = [...app.querySelectorAll(".grid")];
const show = i => grids.forEach((g, n) => { g.hidden = n !== i; nav.children[n].setAttribute("aria-pressed", n === i); });
Object.keys(groups).forEach((title, i) => {
  const b = document.createElement("button");
  b.textContent = title; b.onclick = () => show(i); nav.append(b);
});
app.prepend(nav);
show(0);

// Picture link: your own image address, saved in this browser only
for (const { s, q } of cards) {
  const b = document.createElement("button");
  const apply = () => {
    if (!s.pic) return;
    const test = new Image();
    test.onload = () => { q(".pic").textContent = ""; q(".pic").style.backgroundImage = `url(${JSON.stringify(s.pic)})`; };
    test.src = s.pic;
  };
  b.textContent = "Picture link";
  b.onclick = () => {
    const url = prompt("Paste an image address (leave empty to go back to the drawing)", s.pic || "");
    if (url === null) return;
    s.pic = url.trim(); save();
    if (s.pic) apply(); else location.reload();
  };
  q(".body").append(b);
  // Wait for the default drawing to load first, so it doesn't overwrite yours
  addEventListener("load", () => setTimeout(apply, 500));
  apply();
}

// Click a picture to see the official artwork on the wiki
const WIKI = "https://gta.fandom.com/wiki/";
const links = {"bunker": "File:Gunrunning-GTAO-Artwork.jpg", "casino": "The_Diamond_Casino_Heist", "cayosolo": "GTA_Online:_The_Cayo_Perico_Heist", "cayocrew": "GTA_Online:_The_Cayo_Perico_Heist", "fleeca": "Heists_in_GTA_Online", "prison": "Heists_in_GTA_Online", "humane": "Heists_in_GTA_Online", "series": "Heists_in_GTA_Online", "pacific": "Heists_in_GTA_Online", "kortzsolo": "Heists_in_GTA_Online", "kortzcrew": "Heists_in_GTA_Online", "cluck": "Heists_in_GTA_Online", "knoway": "Heists_in_GTA_Online", "dd1": "GTA_Online:_The_Doomsday_Heist", "dd2": "GTA_Online:_The_Doomsday_Heist", "dd3": "GTA_Online:_The_Doomsday_Heist", "payphone": "GTA_Online:_The_Contract", "security": "GTA_Online:_The_Contract", "dre": "GTA_Online:_The_Contract", "acid": "Updates_in_GTA_Online", "mc": "Updates_in_GTA_Online", "safe": "Updates_in_GTA_Online", "auto": "Updates_in_GTA_Online", "vip": "Updates_in_GTA_Online", "terror": "Updates_in_GTA_Online", "club": "Updates_in_GTA_Online", "fooligan": "Updates_in_GTA_Online"};
const ids = Object.values(groups).flat().map(item => item[0]);
cards.forEach(({ q }, i) => {
  const a = document.createElement("a");
  a.href = WIKI + (links[ids[i]] || "Grand_Theft_Auto_Online/Artwork");
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = "Artwork on GTA Wiki (© Rockstar Games)";
  q(".body").append(a);
  q(".pic").style.cursor = "pointer";
  q(".pic").onclick = () => a.click();
});
