# あなたに合う副業診断

8問に遊ぶように答えると、8タイプの中から合う副業がわかる診断ページです。
https://chokudori-shindan.onrender.com/

- 質問・採点・結果の文章、LINEのリンク：`js/data.js`
- 8つの答え方（写真・声・ダイヤル・勝ち抜き戦・モザイク・長押し・スワイプ・通知）：`js/widgets.js`
- 画面の流れ：`js/app.js`　演出：`js/fx.js`　見た目：`css/style.css`

## LINEのリンク
URLの最後に付けた文字で、友だち追加の入口が変わります。`?from=x` / `?from=note` / `?from=threads`（なし＝共通）

## 個人情報
答えと結果はブラウザの中だけで計算し、どこにも送信しません。
開いた画面・見た区画・滞在秒数・タップ位置・入口だけを、名前なしで記録します（`js/stat.js` → `stats/server.js`）。自分のアクセスを除くには、一度 `?nostat` を付けて開きます。

アイコン：Lucide（ISC License）／フォント：Noto Sans JP（SIL Open Font License 1.1）
