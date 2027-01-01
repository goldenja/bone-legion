// The Bone Legion website. Whoever the visitor raises in the graveyard walks with them down the whole page.
(() => {
'use strict';
const root = document.body.dataset.root, $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => 1 - (1 - clamp(t)) ** 3, rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

// opened straight from the disk there is no server to find a folder's index.html
if (location.protocol === 'file:') all('.corner a[lang], footer a').forEach(a => { const h = a.getAttribute('href'); if (!h.includes(':')) a.href = h.replace(/(\/|^)(#.*)?$/, '$1index.html$2'); });

// ---- pictures for the canvases ----
const pics = {};
const pic = name => pics[name] || (pics[name] = (() => {
  const im = new Image(), src = `${root}img/${name}.webp`; let tries = 0;
  im.onerror = () => { if (++tries < 4) setTimeout(() => { im.src = `${src}?${tries}`; }, 700 * tries); }; im.src = src; return im;
})());
const ready = im => im.complete && im.naturalWidth > 0;
const strip = (c, name, i, n, x, y, w, flip) => {
  const im = pic(name); if (!ready(im)) return;
  const sw = im.naturalWidth / n, h = w * im.naturalHeight / sw;
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  c.drawImage(im, (i % n) * sw, 0, sw, im.naturalHeight, -w / 2, -h, w, h); c.restore();
};

// ---- a skeleton on the same joints as in the game: 2 units tall, feet at 0 ----
const LOOKS = {
  skeleton: { head: .35, chin: .33, torso: .86, top: 1.47, weapon: .95, grip: .1, tilt: -.42 },
  archer: { head: .52, chin: .2, torso: .96, top: 1.56, weapon: 1.05, grip: .5, tilt: -.1 },
  shield_bearer: { head: .46, chin: .3, torso: .95, top: 1.5, weapon: .8, grip: .18, tilt: -.45, shield: .62 },
};
const part = (look, p) => pic(`dead/${p === 'arm' || p === 'leg' ? 'skeleton' : look}_${p}`);
function limb(c, im, x, y, len, a, bend, held) {
  const w = len * im.naturalWidth / im.naturalHeight, H = im.naturalHeight, W = im.naturalWidth;
  c.save(); c.translate(x, y); c.rotate(a);
  c.drawImage(im, 0, 0, W, H * .54, -w / 2, 0, w, len * .54);
  c.translate(0, len * .5); c.rotate(bend);
  if (held) { c.save(); c.translate(0, len * .43); c.rotate(-a - bend); held(); c.restore(); }
  c.drawImage(im, 0, H * .5, W, H * .5, -w / 2, 0, w, len * .5); c.restore();
}
function skeleton(c, look, t, phase, walk) {
  const L = LOOKS[look], im = {}; for (const p of ['head', 'torso', 'arm', 'leg', 'weapon']) { im[p] = part(look, p); if (!ready(im[p])) return; }
  const s = Math.sin(phase), k = Math.cos(phase), breath = Math.sin(t * 1.9 + phase) * .012 * (1 - walk), bob = Math.abs(k) * .035 * walk, lean = .05 * walk;
  c.translate(0, bob);
  limb(c, im.leg, .1, -.8, .8, .42 * s * walk - .03, .8 * Math.max(0, -k) * walk);
  limb(c, im.leg, -.1, -.8, .8, -.42 * s * walk + .03, .8 * Math.max(0, k) * walk);
  c.translate(0, -.75); c.rotate(lean); c.translate(0, .75 + breath);
  const tw = L.torso * im.torso.naturalWidth / im.torso.naturalHeight; c.drawImage(im.torso, -tw / 2, -L.top, tw, L.torso);
  const keep = 1 - L.chin * .8, hh = L.head * im.head.naturalHeight / im.head.naturalWidth * keep;
  c.save(); c.translate(0, -1.4); c.rotate(Math.sin(t * .8 + phase) * .04); c.drawImage(im.head, 0, 0, im.head.naturalWidth, im.head.naturalHeight * keep, -L.head / 2, -hh, L.head, hh); c.restore();
  const off = L.shield && part(look, 'offhand'), sway = Math.sin(t * 1.3 + phase) * .03;
  limb(c, im.arm, .27, -1.34, .74, -.3 * s * walk - .1 - sway, -.3 - .2 * walk, off && ready(off) ? null : undefined);
  if (off && ready(off)) c.drawImage(off, .1, -1.15, L.shield, L.shield * off.naturalHeight / off.naturalWidth);
  limb(c, im.arm, -.27, -1.34, .74, .3 * s * walk + .12 + sway, -.25 - .15 * walk, () => {
    const ww = L.weapon * im.weapon.naturalWidth / im.weapon.naturalHeight; c.rotate(L.tilt + sway);
    c.drawImage(im.weapon, -ww / 2, -L.weapon * (1 - L.grip), ww, L.weapon);
  });
}
/** One of the dead at (x, y) on the ground, h tall. */
function dead(c, d, x, y, h, t, phase, walk, flip, risen = 1) {
  c.save();
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000');
  c.save(); c.translate(x, y); c.scale(h * .36, h * .09); c.fillStyle = g; c.globalAlpha = risen; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  if (risen < 1) { c.beginPath(); c.rect(x - h, y - h * 2, h * 2, h * 2.03); c.clip(); }
  y += (1 - ease(risen)) * h * 1.02;
  if (d.kind === 'hound') strip(c, 'dead/hound', walk ? phase / 1.57 & 3 : 1, 4, x, y + h * .03, h * 1.05, flip);
  else if (d.kind === 'wraith') { c.globalAlpha = .9; strip(c, 'dead/wraith', t * 4 + d.seed * 4 & 3, 4, x, y - h * (.12 + .03 * Math.sin(t * 2 + d.seed * 9)), h * 1.1, flip); }
  else { c.translate(x, y); c.scale(flip ? -h / 2 : h / 2, h / 2); skeleton(c, d.kind, t, phase, walk); }
  c.restore();
}

// ---- canvases that run only while they are on the screen ----
const stages = [];
function canvas(el, draw) {
  const s = { el, draw, on: false, w: 0, h: 0, c: el.getContext('2d') }; stages.push(s);
  const fit = () => { const r = el.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); s.w = r.width; s.h = r.height; el.width = r.width * k; el.height = r.height * k; s.k = k; };
  new ResizeObserver(fit).observe(el); fit();
  new IntersectionObserver(e => { s.on = e[e.length - 1].isIntersecting; }).observe(el); return s;
}
let before = 0;
function loop(now) {
  const dt = Math.min(.05, (now - before) / 1000); before = now;
  for (const s of stages) if (s.on && s.w) { s.c.setTransform(s.k, 0, 0, s.k, 0, 0); s.c.clearRect(0, 0, s.w, s.h); s.c.imageSmoothingQuality = 'high'; s.draw(s, now / 1000, dt); }
  requestAnimationFrame(loop);
}

/** The necromancer from behind, feet at (x, y): the hands burn brighter for a moment after every call. */
let called = -9;
function necromancer(c, x, y, h, t) {
  const im = pic('dead/necromancer'); if (!ready(im)) return; const w = h * im.naturalWidth / im.naturalHeight, b = Math.sin(t * 1.5), fire = Math.max(0, 1 - (t - called) / .9);
  const glow = (gx, gy, r, a) => { const g = c.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(190,130,255,${a})`); g.addColorStop(1, 'rgba(120,60,230,0)'); c.fillStyle = g; c.fillRect(gx - r, gy - r, r * 2, r * 2); };
  c.save(); c.translate(x, y); c.save(); c.scale(1, .26); glow(0, 0, w * .85, .34 + .1 * b + .3 * fire); c.restore(); glow(0, -h * .5, h * .62, .2 + .05 * b + .2 * fire);
  c.save(); c.scale(1, 1 + b * .004 + fire * .012); c.drawImage(im, -w / 2, -h, w, h); c.restore();
  c.globalCompositeOperation = 'lighter'; for (const s of [-1, 1]) { glow(s * w * .43, -h * .81, h * (.09 + .1 * fire), .45 + .15 * Math.sin(t * 3 + s) + .4 * fire); } glow(w * .14, -h * .45, h * .07, .35 + .15 * Math.sin(t * 7)); c.restore();
}

// ---- sound: nothing plays and nothing is loaded before the visitor asks ----
const ear = $('.ear'); let night = null;
ear.addEventListener('click', () => {
  const on = ear.getAttribute('aria-pressed') !== 'true'; ear.setAttribute('aria-pressed', on);
  if (!night) { night = new Audio(root + 'sound/night.m4a'); night.loop = true; night.volume = .45; }
  on ? night.play().catch(() => ear.setAttribute('aria-pressed', false)) : night.pause();
});
const ring = name => { if (ear.getAttribute('aria-pressed') === 'true') { const a = new Audio(`${root}sound/${name}.m4a`); a.volume = .6; a.play().catch(() => {}); } };

// ---- the legion ----
const legion = []; const KINDS = ['skeleton', 'skeleton', 'archer', 'skeleton', 'shield_bearer', 'hound', 'skeleton', 'wraith'];
const gate = $('.gate'), tally = $('.tally'), ask = $('.ask'); let raised = 0;
function raise(x, y, own) {
  const t = performance.now() / 1000, d = { kind: KINDS[raised % KINDS.length], x, y, seed: Math.random(), born: t, flip: x > .5 };
  raised++; called = t; legion.push(d);
  const shown = legion.filter(o => !o.left); if (shown.length > 22) shown[0].left = t;
  tally.hidden = false; tally.querySelector('b').textContent = raised; $('.came b').textContent = raised;
  if (own) { ask.hidden = true; ring('raise_' + (raised % 2 + 1)); }
}
const free = () => { for (let i = 0; i < 20; i++) { const x = Math.random() < .5 ? rnd(.05, innerWidth < 740 ? .24 : .34) : rnd(innerWidth < 740 ? .76 : .66, .95), y = rnd(0, 1); if (i === 19 || legion.every(d => Math.hypot((d.x - x) * 2, (d.y - y) * .5) > .17)) return [x, y]; } };
const band = s => [s.h * .78, s.h * .965];
gate.addEventListener('click', e => {
  if (e.target.closest('a')) return;
  const r = gate.getBoundingClientRect(), [a, b] = band({ h: r.height }), y = e.clientY - r.top;
  if (e.target.closest('button') || y < r.height * .6) { if (e.target.closest('button')) raise(...free(), true); return; }
  raise((e.clientX - r.left) / r.width, clamp((y - a) / (b - a)), true);
});
const bats = Array.from({ length: 5 }, (_, i) => ({ x: rnd(-1, 0), y: rnd(.1, .45), v: rnd(.05, .09), s: rnd(.6, 1.1), f: i }));
const souls = Array.from({ length: 12 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(.5, 1.2), v: rnd(.02, .045) }));
canvas($('.gate .field'), (s, t, dt) => {
  const { c, w, h } = s, size = clamp(h * .22, 104, 215), [a, b] = band(s);
  for (const o of bats) { o.x += o.v * dt * (still ? 0 : 1); if (o.x > 1.1) { o.x = rnd(-.9, -.1); o.y = rnd(.08, .45); } strip(c, 'bat', (t * 9 + o.f) | 0, 4, o.x * w, (o.y + Math.sin(t * 1.3 + o.f) * .03) * h, 46 * o.s, false); }
  for (const o of souls) { o.y -= o.v * dt; if (o.y < .35) { o.y = .92; o.x = Math.random(); } c.globalAlpha = .55 * clamp((o.y - .35) * 5) * clamp((.92 - o.y) * 9); strip(c, 'fx/soul', 0, 1, (o.x + Math.sin(t * .7 + o.s * 9) * .012) * w, o.y * h, 15 * o.s, false); c.globalAlpha = 1; }
  const tall = Math.min(h * (w < 740 ? .31 : .485), w * .62), hero = { hero: true, y: .42 };
  for (const d of [hero, ...legion.filter(o => !o.left || t - o.left < 1)].sort((p, q) => p.y - q.y)) {
    if (d.hero) { necromancer(c, w / 2, h * (w < 740 ? .865 : .885), tall, t); continue; }
    const age = t - d.born, hh = size * (.72 + .42 * d.y), x = d.x * w, y = a + (b - a) * d.y, up = d.left ? 1 - (t - d.left) : clamp((age - .4) / .75);
    if (age < 1.05) { c.save(); c.globalAlpha = clamp((1.05 - age) * 4); strip(c, 'dead/raise', age / .13 | 0, 8, x, y + hh * .17, hh * 1.05, false); c.restore(); }
    if (up > 0) dead(c, d, x, y, hh, t, d.seed * 6.3, 0, d.flip, up);
  }
});
for (let i = 0; i < 3; i++) setTimeout(() => { if (scrollY < innerHeight * .7) raise((innerWidth < 740 ? [.13, .86, .3] : [.2, .79, .31])[i], (innerWidth < 740 ? [.5, .3, .02] : [.35, .2, .8])[i]); }, 1400 + i * 800);

// ---- scrolling ----
const pins = all('.pin').map(el => ({ el, stage: el.firstElementChild }));
const scenes = all('.scene'), lines = all('.lines p'), voice = $('.voice');
voice.innerHTML = voice.textContent.split(' ').map((w, i) => `<span style="transition-delay:${i * 90}ms">${w}</span>`).join(' ');
const plots = all('.plots li').map(li => [...li.querySelectorAll('img')]), realms = all('.realm'), places = all('.places li');
const turn = (list, i) => list.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('gone', k < i); });
const BASE = { village: .28, monastery: .28, fortress: .28, ashfields: .35, swamp: .28, stilts: .35 };
function lay() {
  for (const r of realms) { const n = r.querySelector('.near'), k = Object.keys(BASE).find(b => r.classList.contains(b)); if (n.naturalWidth) n.style.bottom = Math.min(0, innerHeight * .3 - BASE[k] * n.offsetWidth * n.naturalHeight / n.naturalWidth) + 'px'; }
}
realms.forEach(r => r.querySelector('.near').addEventListener('load', lay)); addEventListener('resize', lay);
let pace = 0, last = scrollY, going = 1, at = 0;
const ahead = $('.ahead'), march = $('.march'), SHOW = {
  tomb(p) { const i = Math.min(2, p * 3 | 0); turn(scenes, i); turn(lines, i); voice.querySelectorAll('span').forEach(s => s.classList.toggle('on', i === 2)); },
  city(p) { plots.forEach((ims, b) => { const k = clamp(Math.floor((p * 1.25 - .1 - b * .055) * 4), 0, 3); if (ims.now === k) return; const up = ims.now !== undefined && k > ims.now; ims.now = k; turn(ims, k); if (up) { ims[k].classList.remove('grow'); void ims[k].offsetWidth; ims[k].classList.add('grow'); } }); },
  march(p) {
    at = p * 7; const i = Math.min(6, at | 0), f = at - i, mix = clamp((f - .84) / .16);
    realms.forEach((r, k) => { const o = k === i || k === 5 && i === 6 ? 1 : k === i + 1 ? mix : 0; r.style.opacity = o; r.style.visibility = o ? 'visible' : 'hidden'; r.style.zIndex = k; r.style.setProperty('--go', clamp(at - k - .5, -1, 1)); });
    turn(places, f > .9 && i < 6 ? i + 1 : i); march.firstElementChild.style.setProperty('--fog', clamp(at - 5.85) * .93);
  },
};
function scroll() {
  const y = scrollY; pace += y - last; if (y !== last) going = y > last ? 1 : -1; last = y;
  if (y < innerHeight * 1.2) gate.style.setProperty('--down', still ? 0 : y);
  const ar = ahead.getBoundingClientRect(); if (ar.bottom > 0 && ar.top < innerHeight) ahead.style.setProperty('--go', clamp((innerHeight - ar.top) / (innerHeight + ar.height)).toFixed(3));
  for (const { el, stage } of pins) { const r = el.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) continue; const p = clamp(-r.top / (r.height - innerHeight)); stage.style.setProperty('--p', p.toFixed(4)); for (const k in SHOW) if (el.classList.contains(k)) SHOW[k](p); }
}
addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll);
addEventListener('pointermove', e => { if (still || e.pointerType === 'touch') return; gate.style.setProperty('--x', (e.clientX / innerWidth * 2 - 1).toFixed(3)); gate.style.setProperty('--y', (e.clientY / innerHeight * 2 - 1).toFixed(3)); look = e.clientX / innerWidth; }, { passive: true });

// ---- the march: they walk when the visitor scrolls, and wait when the visitor waits ----
const ORDER = ['skeleton', 'shield_bearer', 'skeleton', 'archer', 'skeleton', 'hound', 'skeleton', 'wraith', 'archer', 'skeleton', 'shield_bearer', 'skeleton', 'hound'];
const crowds = {}; // three loose rows, the same people in the same places for every number
const ranks = n => crowds[n] || (crowds[n] = Array.from({ length: n }, (_, i) => ({ x: (i + .5 + (i * .618 % 1 - .5) * .5) / n, y: clamp((i * 2 % 3) / 2 + (i * .7548 % 1 - .5) * .22), seed: i * .618 % 1, kind: ORDER[i % ORDER.length] })).sort((p, q) => p.y - q.y));
let step = 0, walk = 0;
canvas($('.march .field'), (s, t, dt) => {
  const { c, w, h } = s, moved = Math.abs(pace); pace = 0; step += Math.min(moved, 90) * .03; walk += ((moved > .5 ? 1 : 0) - walk) * Math.min(1, dt * (moved > .5 ? 14 : 5));
  const n = Math.round(clamp(6 + raised, 8, w < 740 ? 13 : 30)), size = clamp(h * .22, 104, 205), wide = Math.min(.4, .13 + n * .018), mid = .46;
  for (const d of ranks(n)) {
    const hh = size * (.74 + .34 * d.y), y = h * (.835 + .115 * d.y);
    dead(c, d, w * (mid + (d.x - .5) * 2 * wide), y, hh, t, step + d.seed * 6.3, walk, going < 0);
  }
  // the necromancer walks at the head, and waits with both feet on the ground
  strip(c, 'dead/leader', walk > .3 ? (step * .8 | 0) & 7 : 2, 8, w * Math.min(.9, mid + wide + (w < 740 ? .04 : .07)), h * .945 + size * .03, size * 1.22, going < 0);
});
const drops = Array.from({ length: 130 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(.4, 1) }));
canvas($('.march .weather'), (s, t, dt) => {
  const { c, w, h } = s, i = Math.min(5, at | 0), go = still ? 0 : dt;
  if (i === 0 || i === 1) for (let k = 0; k < 4; k++) strip(c, 'raven', (t * 8 + k) | 0, 4, ((t * (.03 + k * .007) + k * .29) % 1.2 - .1) * w, h * (.3 + k * .05 + Math.sin(t + k) * .02), 34 + k * 7, false);
  else if (i === 5) { c.strokeStyle = '#b9cbe655'; c.lineWidth = 1.2; c.beginPath(); for (const o of drops) { o.y += go * 1.5 * o.s; if (o.y > 1) { o.y = -.05; o.x = Math.random(); } c.moveTo(o.x * w, o.y * h); c.lineTo(o.x * w - 4 * o.s, o.y * h + 24 * o.s); } c.stroke(); }
  else if (i === 4) for (const o of drops.slice(0, 16)) { const a = .5 + .5 * Math.sin(t * 1.4 + o.s * 40); c.globalAlpha = a * .8; strip(c, 'fx/wisp', 0, 1, (o.x + Math.sin(t * .3 + o.s * 20) * .03) * w, (.45 + o.y * .45) * h, 34 * o.s, o.x > .5); c.globalAlpha = 1; }
  else for (const o of drops.slice(0, i === 3 ? 130 : 50)) { const ember = i === 2 || o.s > .8; o.y += go * (ember ? -.09 : .06) * o.s; o.x += go * .02; if (o.y < 0 || o.y > 1) { o.y = ember ? 1 : 0; o.x = Math.random(); } c.globalAlpha = ember ? .5 + .5 * Math.sin(t * 5 + o.x * 60) : .55; c.fillStyle = ember ? '#ff9a3c' : '#a9a3a6'; c.fillRect((o.x % 1) * w, o.y * h, 3.4 * o.s, ember ? 3.4 * o.s : 2 * o.s); c.globalAlpha = 1; }
});

// ---- the films play only while they are seen ----
const films = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .25 });
all('.films video').forEach(v => { if (still) v.controls = true; else films.observe(v); });

const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('come'); near.unobserve(e.target); } }), { rootMargin: '150% 0px' });
near.observe($('.keepers')); near.observe($('.below'));

// ---- the keepers ----
const board = $('.board');
const keepers = all('.keepers li').map((li, i) => { const k = { li, button: li.firstElementChild, fig: li.querySelector('.figure'), cast: 0, seed: i * .37 }; k.button.addEventListener('click', () => cast(k)); return k; });
function cast(k) { k.cast = performance.now(); k.li.classList.add('lit'); k.button.classList.remove('cast'); void k.button.offsetWidth; k.button.classList.add('cast'); board.style.setProperty('--lit', all('.keepers .lit').length); ring('raise_2'); }
let seen = false; new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe($('.keepers'));
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); setTimeout(() => cast(keepers[0]), 700); } }, { threshold: .9 }).observe(keepers[0].fig);
setInterval(() => { if (!seen) return; const now = performance.now(); for (const k of keepers) { const age = (now - k.cast) / 260; const f = k.cast && age < 5 ? 4 + Math.min(3, [0, 1, 2, 2, 3][age | 0]) : still ? 0 : (now / 420 + k.seed * 4 | 0) % 4; k.fig.style.backgroundPositionX = f / 7 * 100 + '%'; } }, 80);

// ---- something under the city ----
const eyes = $('.eyes'), dark = $('.dark'); let look = .5, woke = 0, blink = 0;
const eye = (i, flip) => { eyes.style.backgroundPositionX = i / 7 * 100 + '%'; eyes.style.scale = flip ? '-1 1' : '1 1'; };
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); setTimeout(() => { woke = performance.now(); eyes.classList.add('awake'); }, 900); } }, { threshold: .8 }).observe(eyes);
setInterval(() => {
  if (!woke) return; const now = performance.now(), age = (now - woke) / 1000;
  if (age < 1.5) return eye(age < .7 ? 0 : age < 1.1 ? 1 : 2);
  if (now > blink) { if (now > blink + 260) blink = now + rnd(2600, 6000); return eye(now < blink + 90 || now > blink + 180 ? 6 : 0); }
  look < .36 ? eye(5) : look > .64 ? eye(5, true) : eye(2); eyes.style.translate = `${(look - .5) * 26}px ${Math.sin(now / 1900) * 5}px`;
}, 70);
let came = 0;
canvas($('.dark .field'), (s, t) => {
  const { c, w, h } = s, end = $('.end').offsetHeight, foot = h - end - innerHeight * .07 - 34, r = s.el.getBoundingClientRect(); if (!came && r.top + foot < innerHeight * 1.02) came = t;
  if (!came) return; const n = clamp(raised, 0, w < 740 ? 12 : 26), size = clamp(innerHeight * .16, 84, 150), wide = Math.min(.45, .12 + n * .02);
  necromancer(c, w / 2, foot + 6, size * 1.55, t);
  for (const d of ranks(n)) {
    const go = clamp((t - came - d.seed * 1.2) / 2.6), to = .5 + (d.x - .5) * 2 * wide, from = to < .5 ? -.12 : 1.12, x = from + (to - from) * (1 - (1 - go) ** 1.6);
    dead(c, d, (x + (to < .5 ? -1 : 1) * go * Math.max(0, .1 - Math.abs(to - .5)) * 1.2) * w, foot - 46 * (1 - d.y), size * (.8 + .3 * d.y), t, go < 1 ? t * 9 + d.seed * 6 : d.seed * 6.3, go < 1 ? 1 : 0, to >= .5);
  }
});

['necromancer', 'leader', 'skeleton_head', 'skeleton_torso', 'skeleton_arm', 'skeleton_leg', 'skeleton_weapon', 'raise', 'archer_head', 'archer_torso', 'archer_weapon', 'shield_bearer_head', 'shield_bearer_torso', 'shield_bearer_weapon', 'shield_bearer_offhand'].forEach(n => pic('dead/' + n));
turn(scenes, 0); turn(lines, 0); plots.forEach(p => turn(p, 0)); turn(places, 0); SHOW.march(0); lay(); scroll(); requestAnimationFrame(loop);
})();
