# サーバー(写真入りのリンクプレビューと集計)

サイト本体は GitHub Pages の静的サイトなので、次の2つだけをこのサーバーが受け持ちます。
サーバーを用意しなくても、サイトは今まで通り使えます(`assets/app.js` の `SERVER.url` が空のあいだ、どちらの機能も画面に出ません)。

1. **写真入りのリンクプレビュー** — シェアの画面で写真を選ぶと、それを背景にした画像(1200×630 の JPEG)が自動で送られてきます。預かった画像を OGP に入れた小さなページを返し、人が開くと Pages のまとめページへ転送します。位置や暗さを直して送り直されたときは、まだシェアに使われていない前の画像を消します
2. **みんなの集計** — 「みんなの集計に参加する」にチェックを入れた人の、選んだイベントの ID と参加のしかたを受け取り、合計だけを返します(ランキング表示用)

## 必要なもの

- Node.js 18 以降(追加のパッケージは不要)
- 外から **https** で届く URL。X などのサーバーが OGP と画像を読みに来ます。Pages(https)から呼ぶので http では動きません

## 起動

リポジトリを取ってきて、外から見える URL を `PUBLIC_URL` に入れて起動します。

```sh
git clone https://github.com/Yukachiii/lovelive-event-year.git
cd lovelive-event-year
PUBLIC_URL=https://example.com/llcard/ node server/server.mjs
```

既定では `127.0.0.1:8787` で待ち受けます。https を受けているリバースプロキシ(nginx / Caddy など)から、ここへ転送してください。

```nginx
# nginx の例: https://example.com/llcard/ をこのサーバーへ
location /llcard/ {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    client_max_body_size 1m;
}
```

```
# Caddy の例
example.com {
    handle /llcard/* {
        reverse_proxy 127.0.0.1:8787
    }
}
```

動いているかは `curl https://example.com/llcard/healthz`(`ok` が返る)で確かめられます。

常時動かすなら systemd などに登録します。

```ini
# /etc/systemd/system/llcard.service
[Unit]
Description=lovelive-event-year card server
After=network.target

[Service]
WorkingDirectory=/path/to/lovelive-event-year
Environment=PUBLIC_URL=https://example.com/llcard/
ExecStart=/usr/bin/node server/server.mjs
Restart=on-failure
User=llcard

[Install]
WantedBy=multi-user.target
```

## サイト側の設定

`assets/app.js` の先頭近くにある `SERVER` の `url` に、`PUBLIC_URL` と同じ URL(末尾は `/`)を書いてプッシュします。

```js
const SERVER = {
  url: 'https://example.com/llcard/',
  cards: true,          // 写真入りのリンクプレビュー
  stats: true,          // みんなの集計とランキング
  statsDefault: false,  // 「集計に参加する」を最初からチェック済みにするか
};
```

片方だけ使うなら、`cards` か `stats` を `false` にします。

## 見やすい URL にする(Cloudflare Workers を前に置く)

サーバーの URL が長かったり見慣れない形だったりする場合は、無料の `workers.dev` のアドレスで受けて、このサーバーへ中継できます。中継役のコードは [`worker.js`](worker.js) です。
中継先(このサーバー)が止まっているあいだも、写真入りのリンクを開いた人はまとめページへ移れるようになります(そのあいだ、プレビュー画像は写真なしのものになります)。

1. Cloudflare のダッシュボードで **Workers & Pages → Create application → Start with Hello World** を選び、名前を付けて Deploy します(名前が URL の先頭になります。例: `lovelive2026`)
2. **Edit code** を開き、中身をすべて `worker.js` の内容に置き換えます。先頭の `ORIGIN` が、このサーバーに外から届く URL になっていることを確かめて **Deploy** します
3. Worker の **Settings → Variables and Secrets** で、種類を Secret にして `PROXY_SECRET` を追加します。値は長いでたらめな文字列にします(`node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"` で作れます)
4. アドレスは `https://<Worker の名前>.<アカウントのサブドメイン>.workers.dev/` になります。サブドメインは **Workers & Pages** の「Your subdomain」の Change から変えられます
5. このサーバーを、次の3つを指定して起動し直します

   ```sh
   PUBLIC_URL=https://lovelive2026.example.workers.dev/ IP_HEADER=x-client-ip PROXY_SECRET=(3 と同じ値) node server/server.mjs
   ```

   PowerShell の場合:

   ```powershell
   $env:PUBLIC_URL="https://lovelive2026.example.workers.dev/"; $env:IP_HEADER="x-client-ip"; $env:PROXY_SECRET="(3 と同じ値)"; node server/server.mjs
   ```

6. `https://lovelive2026.example.workers.dev/healthz` を開いて `ok` と出れば、中継できています
7. `assets/app.js` の `SERVER.url` を workers.dev の URL(末尾は `/`)に書き換えてプッシュします

`IP_HEADER` と `PROXY_SECRET` は、回数制限を1人ずつ数えるためのものです。指定しないと、全員が Cloudflare の同じ IP から来たものとして数えられ、少しの人数で上限に達します。
中継役を置く前に作った写真入りのリンク(元の URL のもの)は、元の URL が動いているあいだ、そのまま開けます。

## 設定(環境変数)

| 名前 | 既定値 | 内容 |
| --- | --- | --- |
| `PUBLIC_URL` | (必須) | このサーバーに外からアクセスするときの URL。パス付きでもよい |
| `SITE_URL` | `tools/site.config.json` の `siteUrl` | サイト本体の URL。転送先と、書き込みを受け付ける送信元になる |
| `ALLOW_ORIGIN` | `SITE_URL` のオリジン | 書き込みを受け付ける送信元。複数はカンマ区切り |
| `HOST` / `PORT` | `127.0.0.1` / `8787` | 待ち受けるアドレスとポート。プロキシが別の機械にあるなら `HOST=0.0.0.0` |
| `DATA_DIR` | `server/data` | 画像と集計の保存先 |
| `IP_HEADER` | (なし) | 接続元の IP が入っているヘッダー名(例: `x-client-ip`)。指定しなければ `X-Forwarded-For` の最後の値 |
| `PROXY_SECRET` | (なし) | 設定すると、同じ合言葉を付けてきた中継役(`worker.js`)からの `IP_HEADER` だけを信用する |
| `MAX_IMAGE_BYTES` | `500000` | 画像1枚の上限 |
| `MAX_CARDS` | `2000` | 画像の保存枚数の上限。超えたら古いものから消す |
| `UPLOADS_PER_HOUR` | `30` | 1つの IP が1時間に送れる画像の数(位置や暗さを直すたびに1枚送られます) |
| `UPLOADS_PER_DAY` | `1000` | 全体で1日に受け付ける画像の数 |
| `STATS_PER_HOUR` | `60` | 1つの IP が1時間に集計へ送れる回数 |
| `MIN_COUNT` | `3` | これ未満の人数・件数は集計結果に出さない |

## 保存されるもの

- `data/cards/<ID>.jpg` — 預かった画像。**リンクを知っている人は誰でも見られます**
- `data/stats.json` — 端末ごとのでたらめな番号と、選ばれたイベントの ID・参加のしかた。なまえ・ひとこと・IP アドレスは保存しません(IP アドレスは回数制限のためにメモリ上で数えるだけです)

画像を消すには、`data/cards/` の該当ファイルを消します(再起動は不要)。消した画像のリンクは、写真なしのプレビュー画像に戻り、開けばこれまで通りまとめページへ転送されます。ID は共有リンクの `…/c/<ID>/<件数>` の部分です。

集計は、リポジトリの `data/events-2026.json` を読んで、知らない ID を捨て、公演(ツアー)ごとの人数を出します。イベントを追加したら、サーバー側でも `git pull` してください(1分以内に読み直します)。

## 知っておくこと

- **誰でも画像を送れます。** 受け付けるのは 1200×630 の JPEG だけで、大きさ・回数・枚数に上限がありますが、画像の中身までは確かめません。不適切な画像を見つけたら、上の方法で消してください
- **写真入りのリンクは、このサーバーを経由します。** サーバーが止まっているあいだ、写真入りのリンクは開けません(写真なしのリンクと、サイト本体は影響を受けません)
- X などは一度読んだプレビューをしばらく覚えています。画像を消しても、すぐには表示が変わらないことがあります
- 集計は、このサイトでチェックを入れた人だけの合計です。アカウントはないので、わざと何度も送る人を完全には防げません
