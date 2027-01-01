// The Bone Legion website. One small animation in the graveyard, nothing is tied to scrolling.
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

// ---- the one canvas: 30 pictures a second, and none while it is off the screen ----
const field = $('.gate canvas'), s = { w: 0, h: 0, k: 1, c: field.getContext('2d') }; let draw = null, seen = true, before = 0;
const fit = () => { const r = field.getBoundingClientRect(); s.k = Math.min(devicePixelRatio || 1, 1.5); s.w = r.width; s.h = r.height; field.width = r.width * s.k; field.height = r.height * s.k; };
new ResizeObserver(fit).observe(field); fit();
function loop(now) {
  if (!seen) return; requestAnimationFrame(loop); if (now - before < 31) return;
  const dt = Math.min(.05, (now - before) / 1000); before = now; s.c.setTransform(s.k, 0, 0, s.k, 0, 0); s.c.clearRect(0, 0, s.w, s.h); draw(now / 1000, dt);
}
new IntersectionObserver(e => { const on = e[e.length - 1].isIntersecting; if (on && !seen) requestAnimationFrame(loop); seen = on; }).observe(field);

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
const gate = $('.gate'), tally = $('.tally'), ask = $('.ask'); let raised = 0; const LIMIT = 14; // as many as a new necromancer leads in the game
function raise(x, y, own) {
  const t = performance.now() / 1000; if (raised >= LIMIT) { called = t; return; }
  const d = { kind: KINDS[raised % KINDS.length], x, y, seed: Math.random(), born: t, flip: x > .5 };
  raised++; called = t; legion.push(d);
  tally.hidden = false; tally.querySelector('b').textContent = `${raised}/${LIMIT}`;
  if (raised === LIMIT) { ask.textContent = ask.dataset.full; ask.hidden = false; }
  else if (own) ask.hidden = true;
  if (own) { ring('raise_' + (raised % 2 + 1)); }
}
const free = () => { for (let i = 0; i < 20; i++) { const x = Math.random() < .5 ? rnd(.05, innerWidth < 740 ? .24 : .34) : rnd(innerWidth < 740 ? .76 : .66, .95), y = rnd(0, 1); if (i === 19 || legion.every(d => Math.hypot((d.x - x) * 2, (d.y - y) * .5) > .17)) return [x, y]; } };
const band = s => innerWidth < 740 ? [s.h * .735, s.h * .872] : [s.h * .78, s.h * .965]; // on a phone they stand above the words
gate.addEventListener('click', e => {
  if (e.target.closest('a')) return;
  const r = gate.getBoundingClientRect(), [a, b] = band({ h: r.height }), y = e.clientY - r.top;
  if (e.target.closest('button') || y < r.height * .6) { if (e.target.closest('button')) raise(...free(), true); return; }
  raise((e.clientX - r.left) / r.width, clamp((y - a) / (b - a)), true);
});
const bats = Array.from({ length: 5 }, (_, i) => ({ x: rnd(-1, 0), y: rnd(.1, .45), v: rnd(.05, .09), s: rnd(.6, 1.1), f: i }));
const souls = Array.from({ length: 12 }, () => ({ x: Math.random(), y: Math.random(), s: rnd(.5, 1.2), v: rnd(.02, .045) }));
draw = (t, dt) => {
  const { c, w, h } = s, size = clamp(h * (w < 740 ? .17 : .22), 84, 215), [a, b] = band(s);
  for (const o of bats) { o.x += o.v * dt * (still ? 0 : 1); if (o.x > 1.1) { o.x = rnd(-.9, -.1); o.y = rnd(.08, .45); } strip(c, 'bat', (t * 9 + o.f) | 0, 4, o.x * w, (o.y + Math.sin(t * 1.3 + o.f) * .03) * h, 46 * o.s, false); }
  for (const o of souls) { o.y -= o.v * dt; if (o.y < .35) { o.y = .92; o.x = Math.random(); } c.globalAlpha = .55 * clamp((o.y - .35) * 5) * clamp((.92 - o.y) * 9); strip(c, 'fx/soul', 0, 1, (o.x + Math.sin(t * .7 + o.s * 9) * .012) * w, o.y * h, 15 * o.s, false); c.globalAlpha = 1; }
  const tall = Math.min(h * (w < 740 ? .31 : .485), w * .62), hero = { hero: true, y: .42 };
  for (const d of [hero, ...legion].sort((p, q) => p.y - q.y)) {
    if (d.hero) { necromancer(c, w / 2, h * (w < 740 ? .865 : .885), tall, t); continue; }
    const age = t - d.born, hh = size * (.72 + .42 * d.y), x = d.x * w, y = a + (b - a) * d.y, up = clamp((age - .4) / .75);
    if (age < 1.05) { c.save(); c.globalAlpha = clamp((1.05 - age) * 4); strip(c, 'dead/raise', age / .13 | 0, 8, x, y + hh * .17, hh * 1.05, false); c.restore(); }
    if (up > 0) dead(c, d, x, y, hh, t, d.seed * 6.3, 0, d.flip, up);
  }
};
for (let i = 0; i < 3; i++) setTimeout(() => { if (scrollY < innerHeight * .7) raise((innerWidth < 740 ? [.13, .86, .3] : [.2, .79, .31])[i], (innerWidth < 740 ? [.5, .3, .02] : [.35, .2, .8])[i]); }, 1400 + i * 800);

// ---- the buildings rise from rubble once, when they are first seen ----
const once = (el, threshold, act, rootMargin = '0px') => new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); act(); } }, { threshold, rootMargin }).observe(el);
const plots = all('.plots li').map(li => [...li.querySelectorAll('img')]), show = (ims, k) => ims.forEach((e, i) => e.classList.toggle('on', i === k));
plots.forEach((ims, b) => { show(ims, still ? 3 : 0); if (!still) once(ims[0].parentElement, .6, () => { for (let k = 1; k < 4; k++) setTimeout(() => show(ims, k), 250 + b * 220 + k * 650); }); });

// ---- the films play only while they are seen ----
const films = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .25 });
all('.films video').forEach(v => { if (still) v.controls = true; else films.observe(v); });

// ---- the keepers stand still until they are touched ----
for (const n of ['.keepers', '.below']) once($(n), 0, () => $(n).classList.add('come'), '60% 0px');
function cast(li) {
  const fig = li.querySelector('.figure'); li.classList.add('lit'); clearInterval(li.timer); let i = 0; const steps = [4, 5, 6, 6, 7, 0];
  li.timer = setInterval(() => { fig.style.backgroundPositionX = steps[i] / 7 * 100 + '%'; if (++i === steps.length) clearInterval(li.timer); }, 230);
}
all('.keepers li').forEach((li, i) => { li.firstElementChild.addEventListener('click', () => { cast(li); ring('raise_2'); }); if (i === 0) once(li, .9, () => setTimeout(cast, 600, li)); });

// ---- something under the city opens its eyes, and blinks ----
const eyes = $('.eyes'), eye = i => { eyes.style.backgroundPositionX = i / 7 * 100 + '%'; }; let near = false;
once(eyes, .8, () => { [0, 1, 2].forEach((f, i) => setTimeout(eye, 700 + i * 350, f)); setInterval(() => { if (!near) return; eye(6); setTimeout(eye, 120, 2); }, 4200); });
new IntersectionObserver(e => { near = e[e.length - 1].isIntersecting; }).observe(eyes);

['necromancer', 'skeleton_head', 'skeleton_torso', 'skeleton_arm', 'skeleton_leg', 'skeleton_weapon', 'raise', 'archer_head', 'archer_torso', 'archer_weapon', 'shield_bearer_head', 'shield_bearer_torso', 'shield_bearer_weapon', 'shield_bearer_offhand'].forEach(n => pic('dead/' + n));
requestAnimationFrame(loop);
})();
