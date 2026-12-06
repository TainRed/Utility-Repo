(() => {
  /* ---------- tweakables ---------- */
  const KEY = 'pixel-cat-v1';
  const RATE = { food: -0.5, dirt: 0.4, mood: -0.2 }; // change per minute
  const NEGLECT_MOOD_LOSS = 1.2;  // extra mood loss per minute when hungry or dirty
  const AWAY_CAP_MIN = 180;       // most time that counts while the page was closed
  const AWAY_FLOOR = 10;          // being away never empties a bar completely
  const SPEED = 40;               // walk speed, px per second

  const $ = id => document.getElementById(id);
  const room = $('room'), cat = $('cat');
  const clamp = v => Math.max(0, Math.min(100, v));

  /* ---------- saving (localStorage; swap this object for cookies if you prefer) ---------- */
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage blocked */ } },
  };

  const s = { food: 70, mood: 70, dirt: 20, t: Date.now(), muted: false, ...store.get() };
  let last = s.t;

  const isSad = () => s.mood < 30 || s.food < 20;

  /* ---------- stats ---------- */
  function decay(min) {
    const neglected = s.food < 30 || s.dirt > 70;
    s.food = clamp(s.food + RATE.food * min);
    s.dirt = clamp(s.dirt + RATE.dirt * min);
    s.mood = clamp(s.mood + (RATE.mood - (neglected ? NEGLECT_MOOD_LOSS : 0)) * min);
  }

  function catchUp() {
    const now = Date.now();
    const min = Math.min((now - last) / 60000, AWAY_CAP_MIN);
    const away = min > 5;
    last = now;
    decay(min);
    if (away) {
      s.food = Math.max(s.food, AWAY_FLOOR);
      s.mood = Math.max(s.mood, AWAY_FLOOR);
      s.dirt = Math.min(s.dirt, 100 - AWAY_FLOOR);
    }
    render();
  }

  function render() {
    ['mood', 'food', 'dirt'].forEach(k => { $(k).style.width = s[k] + '%'; });
    cat.classList.toggle('dirty', s.dirt > 70);
    store.set({ ...s, t: Date.now() });
  }

  /* ---------- sound (generated, no files) ---------- */
  let ctx = null, armed = false;

  function arm() {          // browsers only allow audio after a click
    armed = true;
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  }

  function beep(from, dur = 0.12, type = 'square', to = from, delay = 0) {
    if (s.muted || !armed) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.linearRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.08, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  const sfx = {
    eat:  () => { beep(660, 0.08); beep(880, 0.08, 'square', 880, 0.1); },
    pet:  () => beep(520, 0.18, 'triangle', 780),
    wash: () => [0, 0.1, 0.2].forEach(d => beep(300, 0.08, 'triangle', 600, d)),
    sad:  () => { beep(700, 0.3, 'square', 350); beep(600, 0.4, 'square', 250, 0.35); },
  };

  /* ---------- cat movement ---------- */
  let x = 0, task = null, wake = null;
  const catW = () => cat.offsetWidth;
  const maxX = () => room.clientWidth - catW();
  const setAnim = a => { cat.dataset.anim = a; };
  const face = left => cat.classList.toggle('left', left);

  const sleep = ms => new Promise(r => {
    const id = setTimeout(r, ms);
    wake = () => { clearTimeout(id); r(); };
  });

  function freeze() {       // stop mid-walk where the cat currently is
    x = parseFloat(getComputedStyle(cat).left) || 0;
    cat.style.transitionDuration = '0s';
    cat.style.left = x + 'px';
  }

  async function walkTo(px) {
    px = Math.max(0, Math.min(maxX(), px));
    const dur = Math.abs(px - x) / SPEED;
    if (dur < 0.1) return;
    face(px < x);
    setAnim('walk');
    cat.style.transitionDuration = dur + 's';
    cat.style.left = px + 'px';
    x = px;
    await sleep(dur * 1000);
  }

  async function life() {
    for (;;) {
      if (task) { const t = task; task = null; await t(); continue; }
      if (isSad()) { setAnim('sad'); await sleep(1500); continue; }
      await walkTo(Math.random() * maxX());
      if (task) continue;
      setAnim('idle');
      await sleep(1500 + Math.random() * 3000);
    }
  }

  /* ---------- actions ---------- */
  function pop(ch, cls = '') {
    const e = document.createElement('span');
    e.className = 'pop ' + cls;
    e.textContent = ch;
    e.style.left = x + catW() / 2 + (Math.random() * 30 - 15) + 'px';
    room.appendChild(e);
    setTimeout(() => e.remove(), 1000);
  }

  const actions = {
    feed() {
      s.food = clamp(s.food + 25);
      s.mood = clamp(s.mood + 3);
      sfx.eat();
      return async () => { setAnim('eat'); await sleep(2000); };
    },
    pet() {
      s.mood = clamp(s.mood + 10);
      sfx.pet();
      return async () => { setAnim('idle'); pop('♥'); await sleep(300); pop('♥'); await sleep(1200); };
    },
    wash() {
      s.dirt = clamp(s.dirt - 40);
      s.mood = clamp(s.mood + 3);
      sfx.wash();
      return async () => { setAnim('idle'); for (let i = 0; i < 4; i++) { pop('o', 'bubble'); await sleep(350); } };
    },
  };

  function run(name) {
    arm();
    freeze();
    task = actions[name]();
    render();
    if (wake) wake();
  }

  document.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => run(b.dataset.act)));
  cat.addEventListener('click', () => run('pet'));

  const muteBtn = $('mute');
  const showMute = () => { muteBtn.textContent = s.muted ? 'Sound off' : 'Sound on'; muteBtn.setAttribute('aria-pressed', s.muted); };
  muteBtn.addEventListener('click', () => { arm(); s.muted = !s.muted; showMute(); render(); });

  /* ---------- start ---------- */
  showMute();
  x = (room.clientWidth - catW()) / 2;
  cat.style.left = x + 'px';
  catchUp();
  life();

  setInterval(catchUp, 5000);
  setInterval(() => { if (isSad() && !document.hidden) sfx.sad(); }, 10000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) catchUp(); });
  window.addEventListener('pagehide', render);
})();
