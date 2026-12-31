(() => {
  'use strict';

  /* ---------- Настройки ---------- */
  // 1 января 2027, 00:00 по Москве (UTC+3) = 31 декабря 2026, 21:00 UTC.
  // Время считается по абсолютному моменту, поэтому работает в любом часовом поясе.
  let OPEN_AT = Date.UTC(2026, 11, 31, 21, 0, 0);

  const params = new URLSearchParams(location.search);
  // ?preview — открыть сразу, без отсчёта (посмотреть сайт заранее)
  const PREVIEW = params.has('preview');
  // ?test=15 — проверить переход: отсчёт закончится через 15 секунд
  if (params.has('test')) OPEN_AT = Date.now() + (parseInt(params.get('test'), 10) || 10) * 1000;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const COLORS = ['#D2AE68', '#EAD5A2', '#8A1220', '#F5EDDC', '#1D4A30', '#A47C36'];

  const gate = $('#gate');
  const intro = $('#intro');
  const main = $('#main');
  const envelope = $('#envelope');
  const audio = $('#music');
  const musicBtn = $('#music-btn');

  /* ---------- Огоньки-боке ---------- */
  document.querySelectorAll('.lights').forEach((box) => {
    const n = window.innerWidth < 640 ? 14 : 26;
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i');
      const big = Math.random() < 0.25;
      const size = big ? 40 + Math.random() * 90 : 3 + Math.random() * 7;
      el.style.width = el.style.height = size + 'px';
      el.style.left = Math.random() * 100 + '%';
      el.style.top = Math.random() * 100 + '%';
      el.style.setProperty('--b', big ? 18 + Math.random() * 20 + 'px' : '0px');
      el.style.setProperty('--o', big ? (0.12 + Math.random() * 0.18).toFixed(2) : (0.5 + Math.random() * 0.5).toFixed(2));
      el.style.setProperty('--t', 4 + Math.random() * 6 + 's');
      el.style.setProperty('--delay', -Math.random() * 8 + 's');
      box.appendChild(el);
    }
  });

  /* ---------- Утилиты ---------- */
  const plural = (n, forms) => {
    const a = n % 100, b = n % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b === 1) return forms[0];
    if (b > 1 && b < 5) return forms[1];
    return forms[2];
  };
  const pad = (n) => String(n).padStart(2, '0');

  const leave = (el) => new Promise((res) => {
    el.classList.add('is-leaving');
    setTimeout(() => { el.hidden = true; res(); }, reduceMotion ? 10 : 800);
  });

  function burst(n = 80) {
    if (reduceMotion) return;
    const box = $('#confetti');
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = COLORS[i % COLORS.length];
      p.style.setProperty('--x', (Math.random() * 200 - 100) + 'px');
      p.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
      p.style.setProperty('--d', (2.4 + Math.random() * 2) + 's');
      p.style.animationDelay = Math.random() * 0.5 + 's';
      if (Math.random() > 0.65) { p.style.borderRadius = '50%'; p.style.height = '8px'; }
      box.appendChild(p);
      setTimeout(() => p.remove(), 5200);
    }
  }

  /* ---------- Экраны ---------- */
  function showMain() {
    document.body.classList.remove('is-locked');
    main.setAttribute('aria-hidden', 'false');
    musicBtn.hidden = false;
    window.scrollTo(0, 0);
  }

  /* ---------- Обратный отсчёт ---------- */
  const cdH = $('#cd-h'), cdM = $('#cd-m'), cdS = $('#cd-s');
  const labels = gate.querySelectorAll('.countdown__cell small');
  let timer = null;

  function tick() {
    const left = Math.max(0, OPEN_AT - Date.now());
    const total = Math.ceil(left / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    cdH.textContent = pad(h);
    cdM.textContent = pad(m);
    cdS.textContent = pad(s);
    labels[0].textContent = plural(h, ['час', 'часа', 'часов']);
    labels[1].textContent = plural(m, ['минута', 'минуты', 'минут']);
    labels[2].textContent = plural(s, ['секунда', 'секунды', 'секунд']);

    if (left <= 0) {
      clearInterval(timer);
      burst(140);
      intro.hidden = false; // конверт уже под отсчётом — плавная смена
      leave(gate);
    }
  }

  if (PREVIEW || Date.now() >= OPEN_AT) {
    gate.hidden = true;
    intro.hidden = false;
  } else {
    tick();
    timer = setInterval(tick, 250);
  }

  /* ---------- Конверт ---------- */
  let opened = false;
  envelope.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    envelope.classList.add('is-open');
    intro.classList.add('is-opening');
    playMusic(); // клик — жест пользователя, браузер разрешит звук
    setTimeout(() => { showMain(); leave(intro); }, reduceMotion ? 50 : 1800);
  });

  /* ---------- Музыка ---------- */
  function setPlaying(on) {
    musicBtn.classList.toggle('is-playing', on);
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.setAttribute('aria-label', on ? 'Выключить музыку' : 'Включить музыку');
  }
  function playMusic() {
    audio.volume = 0.55;
    const p = audio.play();
    if (p && p.then) p.then(() => setPlaying(true)).catch(() => setPlaying(false));
  }
  musicBtn.addEventListener('click', () => {
    if (audio.paused) playMusic();
    else { audio.pause(); setPlaying(false); }
  });

  /* ---------- Снег ---------- */
  const canvas = $('#snow');
  const ctx = canvas.getContext('2d');
  let flakes = [], W = 0, H = 0;

  function newFlake(anywhere) {
    const depth = Math.random(); // 0 — далеко, 1 — близко
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -10,
      r: 0.6 + depth * 2.2,
      vy: 0.25 + depth * 0.9,
      vx: -0.2 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      a: 0.25 + depth * 0.6,
    };
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(120, (W * H) / 12000));
    flakes = Array.from({ length: count }, () => newFlake(true));
  }
  function drawSnow() {
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.phase += 0.01;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * 0.3;
      if (f.y > H + 10 || f.x < -10 || f.x > W + 10) Object.assign(f, newFlake(false));
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 250, 240, ${f.a})`;
      ctx.fill();
    }
    requestAnimationFrame(drawSnow);
  }
  if (!reduceMotion) {
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(drawSnow);
  }

  /* ---------- Появление и счётчики ---------- */
  const fmt = (n) => n.toLocaleString('ru-RU');
  if (!reduceMotion) document.querySelectorAll('.count').forEach((el) => { el.textContent = '0'; });

  function countUp(el) {
    const to = Number(el.dataset.to);
    if (reduceMotion) { el.textContent = fmt(to); return; }
    const dur = 1800, start = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - start) / dur);
      el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      e.target.querySelectorAll('.count').forEach(countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  /* ---------- Билет ---------- */
  const celebrateBtn = $('#celebrate');
  celebrateBtn.addEventListener('click', () => {
    $('#boarding').classList.add('is-taken');
    celebrateBtn.querySelector('span').textContent = 'Билет твой!';
    burst(110);
  });
})();
