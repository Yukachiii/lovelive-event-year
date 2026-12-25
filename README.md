# わたしのラブライブ!2026

2026年に参加したラブライブ!シリーズ関連のライブ・イベント(キャスト個人の活動も含む)をチェックして、URLひとつでシェアできる非公式のファンサイトです。

- 一覧から参加したイベントにチェックを入れる(現地 / LV / 配信 を選べます)
- 一覧にないイベントは自分で追加できる
- 「シェアする」で共有URLを発行。X などに貼ると、参加件数入りのリンクプレビューが出る
- サーバーなし。リストの内容は共有URLの中(`#d=...`)に入っていて、どこにも送信・保存されません
- 入力中の内容はブラウザの localStorage に保存されます

## 公開のしかた(GitHub Pages)

ビルド不要の静的サイトです。リポジトリの **Settings → Pages → Build and deployment** で
「Deploy from a branch」を選び、公開したいブランチの `/ (root)` を指定してください。

公開URLは `https://yukachiii.github.io/lovelive-event-year/` を想定しています。
独自ドメインなど別のURLで公開する場合は、下の「再生成」を行ってください(OGP の画像URLは絶対URLで書く必要があるためです)。

## リンクプレビューの仕組み

GitHub Pages は静的配信なので、共有内容に合わせて OGP を動的に出し分けることができません。
そこで **参加件数ごとのページと画像を先に全部作って** あります。

| パス | 内容 |
| --- | --- |
| `s/1/` … `s/300/`, `s/max/` | 件数ごとの共有用ページ。中身はトップと同じで、OGP タグだけが違う |
| `assets/ogp/n/<件数>.png` | 件数入りの OGP 画像 (1200×630) |
| `assets/ogp/default.png` | トップページ用の OGP 画像 |

共有URLは `https://…/s/23/#d=<圧縮したリスト>` の形になります。クローラーは `#` 以降を見ないので
`s/23/` の OGP(「23イベントに参加しました」)が表示され、ブラウザで開くと `#d=` の中身を読んでまとめを表示します。

## イベントデータの編集

`data/events-2026.json` の `events` に1公演=1件で並んでいます。

```json
{"id": "n003", "date": "2026-06-06", "title": "…大阪公演 Day1", "series": "nijigasaki", "kind": "live", "venue": "大阪城ホール", "pref": "大阪"}
```

- `series`: `series`(合同) / `muse` / `aqours` / `nijigasaki` / `liella` / `hasunosora` / `ikizurai` / `musical` / `cast` / `other`
- `id` は共有URLに使われます。**既存の `id` は変更・再利用しないでください**(発行済みのURLが別のイベントを指してしまいます)。追加するときは新しい `id` を付けてください。イベントを削除すると、そのイベントを含む発行済みURLでは「表示できません」と件数だけ案内されます
- データを直すだけなら再生成は不要です

> 現在のデータは Web 検索の結果をもとにまとめたもので、公式サイトと1件ずつ照合したものではありません。
> 誤りや抜けがある前提で、気づいたところを直してください。

## 再生成(index.html・デザイン・公開URLを変えたとき)

`s/` 以下のページは `index.html` のコピーなので、`index.html` を編集したら作り直す必要があります。

```sh
cd tools
npm install
npx playwright install chromium   # 初回のみ
npm run build                     # ページ + 画像
node build-share.mjs --html-only  # ページだけ(画像はそのまま)
```

- 公開URL・年・件数の上限は `tools/site.config.json`(URL は環境変数 `SITE_URL` でも指定可)
- 件数の上限を変えるときは `assets/app.js` の `MAX_SHARE` も同じ値にしてください

## 構成

```
index.html            画面(編集モード / 閲覧モード)
assets/app.js         アプリ本体(依存ライブラリなし)
assets/style.css
data/events-2026.json イベント一覧
s/, assets/ogp/       生成物(tools/build-share.mjs が出力)
tools/                生成ツール
```

---

ラブライブ!シリーズのファンが作った非公式サイトです。公式・関係各社とは関係ありません。
