// 計測の受け口：診断ページから届いた名前なしの記録を、1行ずつログに出すだけ（保存・閲覧の機能は持たない）
import http from 'node:http';
const OK = new Set((process.env.ORIGIN || 'https://chokudori-shindan.onrender.com').split(','));
const hit = new Map(); setInterval(() => hit.clear(), 60000).unref();
http.createServer((q, r) => {
  const end = c => { r.writeHead(c, { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }); r.end(); };
  if (q.method !== 'POST' || q.url !== '/e') { q.resume(); return end(q.url === '/' ? 200 : 404); }
  if (!OK.has(q.headers.origin)) { q.resume(); return end(403); }
  let b = '', big = false;
  q.setEncoding('utf8'); q.on('data', d => { if (b.length + d.length > 12000) big = true; else b += d; });
  q.on('end', () => {
    let d; try { d = JSON.parse(b); } catch { return end(400); }
    if (big || !/^[a-z0-9]{8,20}$/.test(d?.s) || !Array.isArray(d.e)) return end(400);
    const n = (hit.get(d.s) || 0) + 1; hit.set(d.s, n); if (n > 120) return end(429);
    const t = v => typeof v === 'string' ? v.replace(/[^\w\-ぁ-んァ-ヶー一-龠 ]/g, '').slice(0, 40) : typeof v === 'number' && isFinite(v) ? Math.round(v * 10) / 10 : null;
    const o = x => Object.fromEntries(Object.entries(x || {}).slice(0, 10).map(([k, v]) => [String(k).slice(0, 4), Array.isArray(v) ? v.slice(0, 12).map(t) : t(v)]));
    // ログ1行の長さをおさえるため、8件ずつに分けて出す
    const E = d.e.slice(0, 64).map(o); for (let i = 0; i < E.length; i += 8) console.log('EV ' + JSON.stringify({ t: Date.now(), s: d.s, n: t(d.n), i, m: o(d.m), e: E.slice(i, i + 8) }));
    end(204);
  });
}).listen(process.env.PORT || 10000, () => console.log('ready'));
