// 紙吹雪・効果音・振動・画面の切り替え
import { ICONS } from './icons.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const icons = root => $$('i[data-i]', root).forEach(i => { i.outerHTML = ic(i.dataset.i); });

let ac, on = false;
export const sound = {
  get on() { return on; },
  toggle() { on = !on; if (on) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); play('pop'); } return on; },
};
function tone(f, t = 0, d = .12, type = 'triangle', v = .12, to = f) {
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + d);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
}
export function play(n) {
  if (!on || !ac) return;
  ({
    tick: () => tone(1500, 0, .03, 'square', .04),
    pop: () => tone(420, 0, .12, 'triangle', .16, 900),
    whoosh: () => tone(180, 0, .22, 'sawtooth', .04, 700),
    nope: () => tone(300, 0, .14, 'triangle', .1, 170),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .32, 'triangle', .13)),
  })[n]?.();
}
export const buzz = p => { try { navigator.vibrate?.(p); } catch { /* 振動なしの端末 */ } };

const cv = $('#fx'), cx = cv.getContext('2d'); let ps = [], raf = 0;
const COL = ['#FF71CF', '#FFD500', '#111', '#fff', '#FF3DB8'];
export function burst(x, y, n = 26, power = 9) {
  if (calm) return;
  const r = Math.min(devicePixelRatio || 1, 2);
  if (!raf) { cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0); }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, v = power * (.35 + Math.random());
    ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .55, s: 6 + Math.random() * 10, r: a, w: (Math.random() - .5) * .35, c: COL[i % COL.length], l: 1 });
  }
  raf = raf || requestAnimationFrame(tick);
}
export const burstAt = (e, n, p) => { const b = e.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, n, p); };
function tick() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  ps = ps.filter(p => p.l > 0 && p.y < innerHeight + 30);
  for (const p of ps) {
    p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.w; p.l -= .011;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.transform(1, 0, -.35, Math.cos(p.r * 2), 0, 0);
    cx.globalAlpha = Math.min(1, p.l * 3); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 1.8); cx.restore();
  }
  raf = ps.length ? requestAnimationFrame(tick) : 0;
  if (!raf) cx.clearRect(0, 0, innerWidth, innerHeight);
}

// 斜めの色面が横切るあいだに、画面を入れ替える
export async function wipe(color, swap) {
  const w = $('#wipe');
  if (calm) return swap();
  w.style.background = color; w.className = 'in'; play('whoosh');
  await wait(260); swap(); await wait(40);
  w.className = 'in out'; await wait(300); w.className = '';
}
