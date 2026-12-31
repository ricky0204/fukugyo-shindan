// 8つの質問の「答え方」。どれも pick(番号, 押した要素) を呼ぶと次へ進む
import { $, $$, ic, el, calm, wait, play, buzz, burstAt } from './fx.js';

const label = s => s.replace(/\n/g, '');
const okBtn = t => `<button class="btn ok" type="button">${t}${ic('arrow-right')}</button>`;

export const UI = {
  // 1. 写真をタップ
  cards(root, q, pick) {
    root.append(el(`<div class="cards${q.o.length < 3 ? ' duo' : ''}">${q.o.map((o, i) => `<button type="button" style="--n:${i};--im:url(${new URL(`img/${q.im || 'q1_'}${i}.webp`, document.baseURI).href})"><span>${o[0]}</span></button>`).join('')}</div>`));
    $$('button', root).forEach((b, i) => b.onclick = () => pick(i, b));
  },
  // 2. 友だちの声
  voices(root, q, pick) {
    root.append(el(`<div class="voices">${q.o.map((o, i) => `<button type="button" style="--n:${i}"><em>${ic(o[2])}</em><span>${o[0]}</span></button>`).join('')}</div>`));
    $$('button', root).forEach((b, i) => b.onclick = () => pick(i, b));
  },
  // 3. ダイヤル
  dial(root, q, pick) {
    const amt = [.06, .3, .62, .9];
    const w = el(`<div class="dialw"><div class="dial" role="slider" tabindex="0" aria-label="使える時間" aria-valuemin="1" aria-valuemax="4">
      <div class="ring"></div><div class="knob"><u></u></div>
      ${q.o.map((o, i) => `<button type="button" class="dt" style="--a:${i * 90 - 45}deg" tabindex="-1" aria-label="${o[0]}">${ic(o[2])}</button>`).join('')}</div>
      <p class="val"></p>${okBtn(q.ok)}</div>`);
    root.append(w);
    const d = $('.dial', w); let rot = -45, idx = -1, drag = null;
    const show = (snap) => {
      const i = ((Math.round((rot + 45) / 90) % 4) + 4) % 4;
      if (snap) rot = Math.round((rot + 45) / 90) * 90 - 45;
      d.style.setProperty('--r', rot + 'deg'); d.style.setProperty('--amt', amt[i]);
      if (i !== idx) { if (idx >= 0) { play('tick'); buzz(8); } idx = i; const v = $('.val', w); v.textContent = q.o[i][0]; v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); d.setAttribute('aria-valuenow', i + 1); d.setAttribute('aria-valuetext', q.o[i][0]); $$('.dt', w).forEach((b, j) => b.classList.toggle('on', j === i)); }
    };
    const ang = e => { const b = d.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 57.2958; };
    d.onpointerdown = e => { if (e.target.closest('.dt')) return; drag = ang(e); d.setPointerCapture(e.pointerId); d.classList.add('drag'); };
    d.onpointermove = e => { if (drag === null) return; const a = ang(e); let x = a - drag; if (x > 180) x -= 360; if (x < -180) x += 360; rot += x; drag = a; show(); };
    d.onpointerup = d.onpointercancel = () => { if (drag === null) return; drag = null; d.classList.remove('drag'); show(true); };
    d.onkeydown = e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (s) { e.preventDefault(); rot += s * 90; show(true); } };
    $$('.dt', w).forEach((b, j) => b.onclick = () => { let k = j - idx; if (k === 3) k = -1; if (k === -3) k = 1; rot += k * 90; show(true); });
    show(true); $('.ok', w).onclick = e => pick(idx, e.currentTarget);
  },
  // 4. 勝ち抜き戦
  battle(root, q, pick) {
    const w = el('<div class="battle"><p class="rd"></p><div class="ring2"></div></div>'); root.append(w);
    const won = []; let busy = false;
    const round = (a, b, name) => {
      $('.rd', w).textContent = name;
      const r = $('.ring2', w); r.innerHTML = [a, b].map((n, s) => `<button type="button" class="s${s}">${ic(q.o[n][2])}<span>${q.o[n][0]}</span></button>`).join('') + '<b class="vs" aria-hidden="true">VS</b>';
      busy = false;
      $$('button', r).forEach((bt, s) => bt.onclick = async () => {
        if (busy) return; busy = true; const n = s ? b : a;
        bt.classList.add('win'); r.classList.add('done'); play('pop'); buzz(15); burstAt(bt, 14, 7);
        if (won.length === 2) return pick(n, bt);
        won.push(n); await wait(calm ? 60 : 420); r.classList.remove('done');
        won.length === 1 ? round(2, 3, '1回戦 その2') : round(won[0], won[1], '決勝！');
      });
    };
    round(0, 1, '1回戦 その1');
  },
  // 5. どこまで見せる？（モザイク）
  mosaic(root, q, pick) {
    const w = el(`<div class="mos"><div class="mf"><canvas width="600" height="620"></canvas><div class="work">${ic('palette')}<small>わたしの作品</small></div><div class="wave">${'<u></u>'.repeat(9)}</div></div>
      <p class="val"></p><input type="range" min="0" max="3" step="0.01" value="0" aria-label="どこまで見せるか"><div class="tk" aria-hidden="true"><span>隠す</span><span>見せる</span></div>${okBtn(q.ok)}</div>`);
    root.append(w);
    const c = $('canvas', w), x = c.getContext('2d'), r = $('input', w), im = new Image(), t = document.createElement('canvas'), y = t.getContext('2d'); let idx = -1;
    const px = (n, sx, sy, sw, sh) => { t.width = n; t.height = Math.max(1, Math.round(n * sh / sw)); y.imageSmoothingEnabled = true; y.drawImage(im, sx * im.width / 600, sy * im.width / 600, sw * im.width / 600, sh * im.width / 600, 0, 0, t.width, t.height); x.imageSmoothingEnabled = false; x.drawImage(t, sx, sy, sw, sh); };
    const draw = () => {
      const v = +r.value; r.style.setProperty('--f', v / 3 * 100 + '%');
      if (im.naturalWidth) {
        x.clearRect(0, 0, 600, 620);
        if (v < 1.5) px(Math.round(9 + v * v * 14), 0, 0, 600, 620);
        else {
          x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0, 600, 600 * im.height / im.width);
          if (v < 2.96) px(Math.round(7 + Math.max(0, v - 2) ** 2 * 40), 215, 25, 270, 260);
        }
      }
      const i = Math.round(v);
      if (i !== idx) { if (idx >= 0) { play('tick'); buzz(8); } idx = i; const p = $('.val', w); p.textContent = q.o[i][0]; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); w.dataset.l = i; r.setAttribute('aria-valuetext', q.o[i][0]); }
    };
    im.onload = draw; im.src = 'img/f_hello.webp'; r.oninput = draw; r.onchange = () => { r.value = Math.round(r.value); draw(); };
    r.onkeydown = e => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (s) { e.preventDefault(); r.value = Math.round(+r.value) + s; draw(); } };
    draw(); $('.ok', w).onclick = e => pick(idx, e.currentTarget);
  },
  // 6. 長押しで育てる
  grow(root, q, pick) {
    const leaf = (x, y, s, k) => `<g class="lf" data-k="${k}" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y} q${s * 14} ${-34} ${s * 58} ${-30} q${s * -8} 40 ${s * -58} 30z"/></g>`;
    const w = el(`<div class="grow"><div class="gf"><svg viewBox="0 0 240 300" preserveAspectRatio="xMidYMax" aria-hidden="true"><path class="stem" pathLength="1" d="M120 262 C108 214 134 176 120 128 C114 104 120 84 120 66"/>${leaf(118, 226, 1, .2)}${leaf(122, 194, -1, .36)}${leaf(124, 160, 1, .52)}${leaf(120, 124, -1, .68)}
      <g class="lf fl" data-k=".8" style="transform-origin:120px 62px">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="120" cy="34" rx="16" ry="27" transform="rotate(${a} 120 62)"/>`).join('')}<circle cx="120" cy="62" r="15"/></g>
      <path class="pot" d="M72 256h96l-11 40H83z"/><path class="rim" d="M64 244h112v18H64z"/></svg><ol>${q.o.map((o, i) => `<li><button type="button">${o[0]}</button></li>`).join('')}</ol></div>
      <button class="hold" type="button"><span>長押しで育てる</span></button><button class="btn ok" type="button" hidden>${q.ok}${ic('arrow-right')}</button></div>`);
    root.append(w);
    let p = 0, id = 0, last = 0, idx = -1, down = false; const hold = $('.hold', w), lis = $$('li', w), ok = $('.ok', w), lf = $$('.lf', w);
    const show = () => {
      w.style.setProperty('--pr', p); lf.forEach(l => { const k = +l.dataset.k; l.style.transform = `scale(${Math.max(0, Math.min(1, (p - k) / .16))})`; });
      const i = p > .02 ? Math.min(3, Math.floor(p * 4)) : -1;
      if (i !== idx) { if (i >= 0) { play('tick'); buzz(8); } idx = i; lis.forEach((l, j) => { l.classList.toggle('on', j === i); $('button', l).setAttribute('aria-pressed', j === i); }); }
    };
    const loop = t => { if (!down) return; p = Math.min(1, p + (t - last) / 2300); last = t; show(); p < 1 ? id = requestAnimationFrame(loop) : end(); };
    const start = e => { e?.preventDefault(); if (down) return; down = true; p = 0; show(); hold.classList.add('dn'); ok.hidden = true; last = performance.now(); id = requestAnimationFrame(loop); };
    const end = () => {
      if (!down) return; down = false; cancelAnimationFrame(id); hold.classList.remove('dn');
      if (p < .06) { p = 0; show(); $('span', hold).textContent = '押したまま、待ってみて'; return; }
      $('span', hold).textContent = 'もう一度育てる'; ok.hidden = false; play('pop');
    };
    hold.onpointerdown = e => { hold.setPointerCapture(e.pointerId); start(e); }; hold.onpointerup = hold.onpointercancel = end; hold.oncontextmenu = e => e.preventDefault();
    hold.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); else if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }; hold.onkeyup = hold.onblur = end;
    lis.forEach((l, j) => $('button', l).onclick = () => { if (down) return; p = j * .25 + .22; show(); ok.hidden = false; });
    ok.onclick = () => pick(idx, ok); show();
  },
  // 7. スワイプ
  swipe(root, q, pick) {
    const w = el(`<div class="swp"><div class="deck"></div><div class="yn"><button type="button" class="no" aria-label="ちがう">${ic('x')}</button><button type="button" class="yes" aria-label="当てはまる">${ic('heart')}</button></div><p class="hint" aria-live="polite">ちがえば左、当てはまれば右</p></div>`);
    root.append(w); const deck = $('.deck', w); let n = 0, busy = false;
    const deal = () => { deck.innerHTML = q.o.map((o, i) => `<div class="cd" data-i="${i}" style="--dk:${i};z-index:${9 - i}"><i class="st y">これ！</i><i class="st n">ちがう</i>${ic(o[2])}<b>${o[0].replace('\n', '<br>')}</b><small>${i + 1} / 4</small></div>`).join(''); n = 0; arm(); };
    const fly = async dir => {
      if (busy) return; busy = true; const c = deck.children[n], i = +c.dataset.i;
      c.classList.add('fly'); c.style.transform = `translate(${dir * 130}%, -6%) rotate(${dir * 24}deg)`; c.style.setProperty(dir > 0 ? '--ye' : '--ne', 1);
      if (dir > 0) return pick(i, c);
      play('nope'); await wait(calm ? 40 : 240); c.style.visibility = 'hidden'; n++; $$('.cd', deck).forEach((d, j) => d.style.setProperty('--dk', Math.max(0, j - n)));
      if (n > 3) { $('.hint', w).textContent = 'では、いちばん近いものを右へ'; deal(); }
      busy = false; arm();
    };
    const arm = () => {
      const c = deck.children[n]; if (!c || c.dataset.arm) return; c.dataset.arm = 1; let sx = null, dx = 0;
      c.onpointerdown = e => { if (busy) return; sx = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.classList.add('drag'); };
      c.onpointermove = e => { if (sx === null) return; dx = e.clientX - sx; c.style.transform = `translateX(${dx}px) rotate(${dx * .07}deg)`; c.style.setProperty('--ye', Math.max(0, Math.min(1, dx / 90))); c.style.setProperty('--ne', Math.max(0, Math.min(1, -dx / 90))); };
      c.onpointerup = c.onpointercancel = () => { if (sx === null) return; sx = null; c.classList.remove('drag'); if (Math.abs(dx) > 70) fly(Math.sign(dx)); else { c.style.transform = ''; c.style.setProperty('--ye', 0); c.style.setProperty('--ne', 0); } };
    };
    $('.no', w).onclick = () => fly(-1); $('.yes', w).onclick = () => fly(1); deal();
  },
  // 8. 通知
  notify(root, q, pick) {
    const d = new Date(), app = ['SNS', 'メッセージ', 'レビュー', 'やることリスト'];
    root.append(el(`<div class="phone"><p class="clk"><b>${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}</b><span>${d.getMonth() + 1}月${d.getDate()}日 ${'日月火水木金土'[d.getDay()]}曜日</span></p>${q.o.map((o, i) => `<button type="button" style="--n:${i}"><em>${ic(o[2])}</em><span><small>${app[i]}<time>今</time></small>${o[0]}</span></button>`).join('')}</div>`));
    $$('button', root).forEach((b, i) => { setTimeout(() => { if (b.isConnected) { play('tick'); } }, 350 + i * 170); b.onclick = () => pick(i, b); });
  },
};
export { label };
