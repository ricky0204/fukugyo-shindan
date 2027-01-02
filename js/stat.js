// 名前なしの計測。送るもの：開いた画面・見た区画・タップ位置・滞在秒数・入口（?from= と ?ad=）。
// 送らないもの：診断の答え、結果のタイプ、名前、メール、IPを使った識別。質問画面ではタップ位置も送らない。
const URL_ = 'https://chokudori-stats.onrender.com/e';
const Q = new URLSearchParams(location.search), clean = s => (s || '').replace(/[^\w-]/g, '').slice(0, 20);
let on = !navigator.webdriver || Q.has('stattest');
try { if (Q.has('nostat')) localStorage.setItem('nostat', '1'); if (localStorage.getItem('nostat')) on = false; } catch { /* 使えない環境 */ }
let s; try { s = sessionStorage.getItem('sid'); if (!s) sessionStorage.setItem('sid', s = Math.random().toString(36).slice(2, 12).padEnd(10, '0')); } catch { s = Math.random().toString(36).slice(2, 12).padEnd(10, '0'); }
// ボタンの文言の比較：A・Bを半分ずつ。同じ人には同じ方を出す
export const ab = (() => { let v = Q.get('ab'); try { v = /^[AB]$/.test(v) ? v : localStorage.getItem('ab'); if (!/^[AB]$/.test(v)) v = Math.random() < .5 ? 'A' : 'B'; localStorage.setItem('ab', v); } catch { if (!/^[AB]$/.test(v)) v = 'A'; } return v; })();
const m = { v: '5' + ab, f: clean(Q.get('from')) || 'none', a: clean(Q.get('ad')), w: innerWidth, h: innerHeight, k: Q.has('stattest') ? 'test' : '' };
let buf = [], n = Date.now() % 1e9, scr = null, t0 = 0, shown = 0, secs = new Set(), deep = 0;
const post = body => fetch(URL_, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } });
async function flush(last) {
  if (!on || !buf.length) return; const body = JSON.stringify({ s, n: n++, m, e: buf.splice(0, 60) });
  if (last && navigator.sendBeacon?.(URL_, new Blob([body], { type: 'text/plain' }))) return;
  for (let i = 0; i < 4; i++) { try { const r = await post(body); if (r.ok || r.status < 500) return; } catch { /* つながらない時は待って再送 */ } await new Promise(d => setTimeout(d, 4000 * (i + 1))); }
}
const add = o => { if (on) buf.push(o); };
const spent = () => shown + (document.hidden ? 0 : (performance.now() - t0) / 1000);
function leave() { if (scr) add({ y: 'out', p: scr, d: Math.min(1800, spent()), z: deep, q: [...secs].slice(0, 12) }); }
// 区画＝見出しごとのまとまり。data-s の名前で送る
const zones = () => [...document.querySelectorAll('main:not([hidden]) [data-s]')];
function look() {
  if (scr !== 'home' && scr !== 'result') return; const H = document.documentElement.scrollHeight;
  deep = Math.max(deep, Math.round(Math.min(1, (scrollY + innerHeight) / H) * 100));
  zones().forEach(z => { const r = z.getBoundingClientRect(); if (r.top < innerHeight * .7 && r.bottom > innerHeight * .15) secs.add(z.dataset.s); });
}
export function view(name) { leave(); scr = name; t0 = performance.now(); shown = 0; secs = new Set(); deep = 0; add({ y: 'view', p: name }); setTimeout(look, 600); flush(); }
export const act = name => { add({ y: 'act', p: scr || '', g: name }); flush(); };
let tk; addEventListener('scroll', () => { if (!tk) tk = setTimeout(() => { tk = 0; look(); }, 250); }, { passive: true });
addEventListener('click', e => {
  if (scr !== 'home' && scr !== 'result') return; const z = e.target.closest?.('[data-s]'); if (!z) return;
  if (e.target.closest('#q1')) return;   // 最初の画面の質問1：答えが分かるので、押した場所は送らない
  const r = z.getBoundingClientRect(), b = e.target.closest('a,button,summary,label');
  add({ y: 'tap', p: scr, c: z.dataset.s, x: (e.clientX - r.left) / r.width * 100, v: (e.clientY - r.top) / r.height * 100, b: b ? 1 : 0 });
}, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { shown += (performance.now() - t0) / 1000; const k = scr; if (k) { add({ y: 'out', p: k, d: Math.min(1800, shown), z: deep, q: [...secs].slice(0, 12) }); flush(true); } } else t0 = performance.now(); });
