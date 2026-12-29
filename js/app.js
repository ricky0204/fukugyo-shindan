import { $, $$, ic, el, icons, calm, wait, play, buzz, burst, burstAt, wipe, sound } from './fx.js';
import { QS, TYPES, LINE, KEYWORD, TALK, score } from './data.js';
import { UI, label } from './widgets.js';
import { view, act } from './stat.js';

const BG = ['#FFD500', '#FF71CF', '#151515', '#FFD500', '#FF71CF', '#FFF6C9', '#FFD500', '#151515'];
const from = new URLSearchParams(location.search).get('from');
const lineUrl = LINE[from] || LINE.other;
const only = from === 'xad';   // X広告から来た方には「診断だけ」。広告で伝えた内容どおり、公式LINEの案内は出さない
const store = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できない環境でも動く */ } } };
let ans = store.get('ans') || [], busy = false, cur = null, seq = 0;
const say = t => { $('#live').textContent = t; };

/* 画面の移動（ブラウザの「戻る」でも前の質問に戻れる） */
function show(st) {
  cur = st; seq++; document.body.dataset.v = st.v;
  $('#home').hidden = st.v !== 'home'; $('#result').hidden = st.v !== 'result'; $('#quiz').hidden = st.v === 'home' || st.v === 'result';
  $('#react').hidden = true; busy = false; $('#stage').classList.remove('locked'); $$('#q1 .picked').forEach(b => b.classList.remove('picked')); scrollTo(0, 0);
  view(st.v === 'q' ? 'q' + (st.i + 1) : st.v);
  ({ home: () => {}, q: () => question(st.i), half, scratch, result })[st.v]();
}
async function go(st, { replace = false, color = '#FF71CF' } = {}) {
  history[replace ? 'replaceState' : 'pushState'](st, '');
  await wipe(color, () => show(st));
}
addEventListener('popstate', e => show(valid(e.state)));
const valid = st => {
  if (!st || st.v === 'home') return { v: 'home' };
  const need = { q: st.i, half: 4, scratch: 8, result: 8 }[st.v];
  for (let k = 0; k < need; k++) if (!(ans[k] >= 0)) return { v: 'home' };
  return st;
};

/* 質問 */
const RX = ['f_nice', 'f_wow', 'f_hello', 'f_think'];
function bar(i) {
  $('#prog').innerHTML = QS.map((_, k) => `<u class="${k < i ? 'd' : k === i ? 'c' : ''}"></u>`).join('');
  $('#prog').setAttribute('aria-valuenow', Math.min(8, i + 1));
}
function question(i) {
  const q = QS[i], s = $('#stage'), quiz = $('#quiz');
  quiz.style.setProperty('--bg', BG[i]); quiz.dataset.t = BG[i] === '#151515' ? 'dark' : 'light'; bar(i);
  s.className = 'st-' + q.ui;
  s.innerHTML = `<div class="qh"><span class="qn" aria-hidden="true">Q${i + 1}</span><h2 tabindex="-1">${q.q.map((t, k) => `<span style="--n:${k}">${t}</span>`).join('')}</h2><p class="how">${q.how}</p></div><div class="ui"></div>`;
  UI[q.ui]($('.ui', s), q, (n, node) => answer(i, n, node));
  $('h2', s).focus({ preventScroll: true });
  if (i < 7) new Image().src = `img/${RX[(i + 1) % 4]}.webp`;
}
async function answer(i, n, node) {
  if (busy) return; busy = true; const id = seq;
  ans[i] = n; ans.length = Math.max(ans.length, i + 1); store.set('ans', ans);
  node?.classList.add('picked'); $('#stage').classList.add('locked'); play('pop'); buzz(20); if (node) burstAt(node, 22);
  await wait(calm ? 60 : 320); if (id !== seq) return;
  const r = $('#react'), t = QS[i].o[n][3];
  $('p', r).textContent = t; $('img', r).src = `img/${RX[i % 4]}.webp`; r.hidden = false; say(t);
  await new Promise(done => { const k = setTimeout(done, 1150); r.onclick = () => { clearTimeout(k); done(); }; });
  if (id !== seq) return;
  if (i === 3) go({ v: 'half' }, { color: '#111' });
  else if (i === 7) go({ v: 'scratch' }, { color: '#FFD500' });
  else go({ v: 'q', i: i + 1 }, { color: BG[i + 1] === '#FFD500' ? '#FF71CF' : '#FFD500' });
}

/* 折り返し：ここまでの答えから、いま有力な3タイプを光らせる */
function half() {
  const quiz = $('#quiz'), s = $('#stage'); quiz.style.setProperty('--bg', '#FFD500'); quiz.dataset.t = 'light'; bar(4);
  const top = score(ans.slice(0, 4)).slice(0, 3).map(x => x[0]);
  s.className = 'st-half';
  s.innerHTML = `<div class="qh"><h2 tabindex="-1"><span style="--n:0">もう半分！</span></h2></div><p class="htx">いまのところ、<br>有力なのはこの3タイプ</p>
    <ul class="tok">${Object.keys(TYPES).map((k, i) => `<li class="${top.includes(k) ? 'lit' : ''}" style="--n:${i}">${ic(TYPES[k].i)}<span>${TYPES[k].s}</span></li>`).join('')}</ul>
    <p class="hsub">後半の答えで、まだひっくり返ります。</p><button class="btn ok" type="button">後半へすすむ${ic('arrow-right')}</button><img class="hw" src="img/f_think.webp" alt="">`;
  $('.ok', s).onclick = () => go({ v: 'q', i: 4 }, { replace: true, color: '#FFD500' });
  $('h2', s).focus({ preventScroll: true });
}

/* 分析 → こすって結果を見る */
async function scratch() {
  const id = seq, quiz = $('#quiz'), s = $('#stage'); quiz.style.setProperty('--bg', '#FF71CF'); quiz.dataset.t = 'light'; bar(8);
  const key = score(ans)[0][0], T = TYPES[key]; new Image().src = `img/t_${key}.webp`;
  if (!calm) {
    s.className = 'st-an'; s.innerHTML = '<p class="an"></p><p class="ans">あなたの答えを、組み合わせています</p>';
    for (let i = 0; i < 8; i++) { const p = $('.an', s); if (!p || id !== seq) return; p.innerHTML = `<span>${label(QS[i].o[ans[i]][0])}</span>`; p.dataset.k = i % 3; play('tick'); await wait(230); }
    if (id !== seq) return;
  }
  s.className = 'st-scr';
  s.innerHTML = `<div class="qh"><h2 tabindex="-1"><span style="--n:0">結果が出ました。</span></h2><p class="how">カードを指でこすってください</p></div>
    <div class="scr"><div class="un" aria-hidden="true"><img src="img/t_${key}.webp" alt=""><p><small>あなたは</small><b>${T.n}</b></p></div><canvas aria-hidden="true"></canvas></div>
    <button class="txt" type="button">こすらずに結果を見る</button>`;
  $('h2', s).focus({ preventScroll: true });
  const c = $('canvas', s), x = c.getContext('2d'), b = c.getBoundingClientRect(), W = c.width = Math.round(b.width), H = c.height = Math.round(b.height);
  x.fillStyle = '#151515'; x.fillRect(0, 0, W, H);
  x.save(); x.rotate(-.16); x.fillStyle = '#FFD500'; x.font = `900 ${W * .15}px Noto, sans-serif`;
  for (let r = 0; r < 9; r++) { x.globalAlpha = r % 2 ? 1 : .22; x.fillText('ここをこする　ここをこする', -W * (.2 + r % 3 * .22), r * W * .2 + 20); }
  x.restore(); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = W * .2;
  const G = 14, seen = new Set(); let last = null, done = false;
  const finish = async () => {
    if (done) return; done = true; c.classList.add('gone'); play('win'); buzz([30, 40, 60]);
    burst(innerWidth * .5, innerHeight * .45, 90, 15); await wait(calm ? 100 : 1100); if (id === seq) go({ v: 'result' }, { replace: true, color: '#111' });
  };
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const rub = e => {
    if (!last || done) return; const p = at(e); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke();
    const st = Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 10) || 1;
    for (let k = 0; k <= st; k++) { const px = last[0] + (p[0] - last[0]) * k / st, py = last[1] + (p[1] - last[1]) * k / st; for (let a = -1; a <= 1; a++) for (let d = -1; d <= 1; d++) { const gx = Math.floor(px / W * G + a), gy = Math.floor(py / H * G + d); if (gx >= 0 && gy >= 0 && gx < G && gy < G) seen.add(gy * G + gx); } }
    last = p; if (Math.random() < .3) play('tick'); if (seen.size > G * G * .5) finish();
  };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); last = at(e); rub(e); }; c.onpointermove = rub; c.onpointerup = c.onpointercancel = () => { last = null; };
  $('.txt', s).onclick = finish;
}

/* 結果 */
function radar(sc) {
  const ks = Object.keys(TYPES), v = Object.fromEntries(sc), P = (r, i) => { const a = i / 8 * 6.2832 - 1.5708; return [150 + Math.cos(a) * r, 150 + Math.sin(a) * r]; };
  const poly = f => ks.map((k, i) => P(f(k), i).map(n => n.toFixed(1)).join()).join(' '), m = Math.max(...sc.map(x => x[1]));
  return `<svg class="radar" viewBox="0 0 300 300" role="img" aria-label="タイプごとの相性。高い順に${sc.slice(0, 3).map(x => TYPES[x[0]].n).join('、')}">${[38, 72, 106].map(r => `<polygon class="g" points="${poly(() => r)}"/>`).join('')}<polygon class="a" points="${poly(k => 12 + 94 * v[k] / m)}"/>${ks.map((k, i) => { const [x, y] = P(130, i); return `<text x="${x}" y="${y + 5}" class="${k === sc[0][0] ? 'top' : ''}">${TYPES[k].s}</text>`; }).join('')}</svg>`;
}
function result() {
  const sc = score(ans), key = sc[0][0], T = TYPES[key], R = $('#result'), sec = TYPES[sc[1][0]];
  R.innerHTML = `
  <section class="rh" data-s="結果"><img src="img/t_${key}.webp" alt=""><div class="rt"><p>あなたに合うのは</p><h1 tabindex="-1" style="--n:${[...T.n].reduce((a, c) => a + (c < 'z' ? .68 : 1), 0) + .4}">${T.n}</h1></div></section>
  <div class="wrap">
    <div data-s="説明"><p class="cat">${T.c}</p><p class="body">${T.w}</p></div>
    <section class="rv" data-s="向いている副業"><h2 class="slant">向いている副業</h2><div class="jobs">${T.j.map((j, i) => `<button type="button" aria-expanded="${!i}" class="${i ? '' : 'open'}"><b>${j[0]}</b>${ic('plus')}<span><i>${j[1]}</i></span></button>`).join('')}</div></section>
    <section class="rv" data-s="相性グラフ"><h2 class="slant">8タイプとの相性</h2>${radar(sc)}<p class="body c">2番目に近いのは「<b>${sec.n}</b>」。<br>組み合わせると、自分らしい形になります。</p></section>
    <section class="rv warn" data-s="つまずき"><h2 class="slant">つまずきやすい所</h2><p class="body">${T.k}</p></section>
    <section class="rv" data-s="1週間でやること"><h2 class="slant">最初の1週間でやること</h2><ol class="todo">${T.d.map((d, i) => `<li><label><input type="checkbox"><span>${d}</span></label></li>`).join('')}</ol><p class="body c done" hidden>準備はばっちりです。あとは動くだけ！</p></section>
  </div>
  ${only ? '' : `<section class="line rv" id="line" data-s="LINE案内">
    <img class="pt" src="img/f_point.webp" alt="">
    <div class="wrap"><h2 class="slant">次の一歩は、<br>LINEで受け取る。</h2>
    <p class="body">${T.a}紹介の始め方をまとめた「アフィリエイト攻略本 2027年版」（全23ページ）を、公式LINEで無料でお渡ししています。</p>
    <div class="book" tabindex="0" aria-label="攻略本の中身">${['表紙', 'そのまま使える投稿の型', 'AIへの指示文', '30日の手順'].map((t, i) => `<figure><img loading="lazy" src="img/book${i + 1}.webp" width="500" height="889" alt="攻略本：${t}"><figcaption>${t}</figcaption></figure>`).join('')}</div>
    <a class="btn lineb" href="${lineUrl}" target="_blank" rel="noopener">${ic('message-circle')}LINEで攻略本を受け取る</a>
    <ol class="how3"><li>LINEで友だちに追加</li><li>トークで「<b>${KEYWORD}</b>」と送る</li><li>攻略本が届く</li></ol>
    <p class="fine">もう友だちの方は <a href="${TALK}" target="_blank" rel="noopener">「${KEYWORD}」を送る画面を開く</a><br>「面談希望」と送ると、オンラインの無料相談（20分ほど）も申し込めます。</p></div>
  </section>`}
  <div class="wrap end" data-s="シェア"><h2 class="slant">友だちは、何タイプ？</h2><div class="two"><button class="btn sh" type="button">${ic('share-2')}結果をシェアする</button><button class="btn sv" type="button">${ic('download')}画像を保存する</button></div><button class="txt again" type="button">もう一度診断する</button></div>
  <footer data-s="運営者"><b>運営：CHOKUDORI ASP（株式会社Lepont）</b><p>診断は無料です。運営者は、診断とは別に有料の会員サービスと記事をnoteで販売しています。</p><p>結果は選択内容をもとにした目安で、収入を約束するものではありません。会社にお勤めの方は、始める前に勤務先の規則をご確認ください。写真の人物はAIで作成しています。</p></footer>
  ${only ? '' : `<div class="dock"><a class="btn lineb" href="${lineUrl}" target="_blank" rel="noopener">${ic('message-circle')}LINEで攻略本を受け取る</a></div>`}`;
  $('h1', R).focus({ preventScroll: true }); say(`あなたに合うのは、${T.n}です。`);
  $$('.jobs button', R).forEach(b => b.onclick = () => { b.setAttribute('aria-expanded', b.classList.toggle('open')); play('tick'); });
  const cs = $$('.todo input', R); cs.forEach(c => c.onchange = () => { if (c.checked) { play('pop'); buzz(12); burstAt(c, 12, 6); } const all = cs.every(k => k.checked); $('.done', R).hidden = !all; if (all) { play('win'); burst(innerWidth / 2, innerHeight / 2, 60, 12); } });
  const url = new URL(`r/${key}/`, document.baseURI).href, text = `わたしに合う副業は「${T.n}」でした。`;
  $('.sh', R).onclick = async () => { act('シェア'); if (navigator.share) { try { await navigator.share({ title: 'あなたに合う副業診断', text, url }); } catch { /* 取り消し */ } } else window.open('https://x.com/intent/post?text=' + encodeURIComponent(text + '\n') + '&url=' + encodeURIComponent(url), '_blank', 'noopener'); };
  $('.sv', R).onclick = async () => { act('画像保存');
    const src = `img/card_${key}.jpg`;
    try { const f = new File([await (await fetch(src)).blob()], `副業診断_${T.n}.jpg`, { type: 'image/jpeg' }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
    const a = el(`<a href="${src}" download="副業診断_${T.n}.jpg"></a>`); document.body.append(a); a.click(); a.remove();
  };
  $('.again', R).onclick = () => { act('もう一度'); ans = []; store.set('ans', ans); go({ v: 'q', i: 0 }, { color: '#FF71CF' }); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); $$('.rv', R).forEach(x => io.observe(x));
  $$('.lineb', R).forEach(b => b.addEventListener('click', () => act('LINE')));
  if (only) return;
  const dock = $('.dock', R), seen = { h: true, l: false };
  const io2 = new IntersectionObserver(es => { es.forEach(e => { seen[e.target.id === 'line' ? 'l' : 'h'] = e.isIntersecting; }); dock.classList.toggle('on', !seen.h && !seen.l); }); io2.observe($('.rh', R)); io2.observe($('#line', R));
}

/* 起動 */
const fr = TYPES[new URLSearchParams(location.search).get('f')];
if (fr) $('.kick').firstChild.replaceWith(`友だちは${fr.n}。`), $('.kick').childNodes[2].replaceWith('あなたは？');
icons(document);
$('#strip').innerHTML = Object.keys(TYPES).map(k => `<figure><img loading="lazy" src="img/t_${k}.webp" alt=""><figcaption>${TYPES[k].n}</figcaption></figure>`).join('');
if (only) $('#after').textContent = 'いいえ。結果を見て終わりです。登録や追加のお願いはありません。';
/* 質問1は最初の画面に出す（12/29：質問1の前に73%が離れていたため） */
UI.cards($('#q1 .ui'), QS[0], (n, node) => {
  if (busy) return;
  act('開始'); ans = []; view('q1'); answer(0, n, node);
});
$$('.start').forEach(b => b.onclick = () => { act('開始'); ans = []; store.set('ans', ans); play('pop'); burstAt(b, 20); go({ v: 'q', i: 0 }); });
$('#back').onclick = () => history.back();
$('#snd').onclick = e => { const o = sound.toggle(), b = e.currentTarget; b.setAttribute('aria-pressed', o); b.innerHTML = ic(o ? 'volume-2' : 'volume-x'); };
if (!calm && matchMedia('(pointer:fine)').matches) $('#fv').onpointermove = e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; $$('[data-d]').forEach(n => { n.style.translate = `${x * n.dataset.d}px ${y * n.dataset.d}px`; }); };
show(valid(history.state));
setTimeout(() => ['q1_0', 'q1_1', 'q1_2', 'q1_3', 'f_nice', 'f_wow'].forEach(n => { new Image().src = `img/${n}.webp`; }), 1200);
