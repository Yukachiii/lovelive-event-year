/* わたしのラブライブ!2026 — Cloudflare Workers の中継役
 *
 * workers.dev の見やすい URL で受けて、自宅などで動かしている server/server.mjs へ中継する。
 * 中継先が止まっているときも、写真入りのリンクを開いた人はサイトのまとめページへ移れるようにする
 * (そのあいだ、プレビュー画像は写真なしのものになる)。使い方は server/README.md。
 */

// 中継先: server/server.mjs に外から届く URL (末尾は「/」)
const ORIGIN = 'https://desktop-1p44dsk.tail611186.ts.net/llcard/';
// サイト本体。中継先が止まっているときの転送先とプレビュー画像に使う (tools/site.config.json と同じ値)
const SITE_URL = 'https://yukachiii.github.io/lovelive-event-year/';
const YEAR = 2026;
const MAX_SHARE = 300;
const ORIGIN_TIMEOUT_MS = 8000;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** 中継先が答えないときの、写真入りリンクの代わりのページ (server.mjs の cardPage と同じ形) */
function fallbackCard(n) {
  const slot = n > MAX_SHARE ? 'max' : String(n);
  const target = `${SITE_URL}s/${slot}/`;
  const title = `${YEAR}年は${n}イベントに参加しました|わたしのラブライブ!${YEAR}`;
  const description = 'ラブライブ!シリーズ関連のライブ・イベント参加まとめ。開くと、参加したイベントの一覧が見られます。';
  const image = `${SITE_URL}assets/ogp/n/${slot}.png`;
  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(image)}">
<script>location.replace(${JSON.stringify(target)} + location.hash);</script>
</head>
<body>
<p><a href="${esc(target)}">まとめページを開く</a></p>
</body>
</html>
`;
  // 中継先が戻ったら写真入りに戻れるよう、覚えさせない
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const target = new URL(url.pathname.replace(/^\/+/, '') + url.search, ORIGIN);

    const headers = new Headers(request.headers);
    // 回数制限のために、アクセスしてきた人の IP を中継先へ伝える。
    // 合言葉 (PROXY_SECRET) が合っているときだけ、中継先はこの値を信用する
    headers.set('X-Client-IP', request.headers.get('CF-Connecting-IP') || '');
    if (env.PROXY_SECRET) headers.set('X-Proxy-Secret', env.PROXY_SECRET);
    else headers.delete('X-Proxy-Secret');

    const card = request.method === 'GET' || request.method === 'HEAD' ? /^\/c\/[A-Za-z0-9_-]{16}\/([1-9][0-9]{0,3})\/?$/.exec(url.pathname) : null;
    try {
      const res = await fetch(target, {
        method: request.method,
        headers,
        body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(ORIGIN_TIMEOUT_MS),
      });
      if (card && res.status >= 500) return fallbackCard(Number(card[1]));
      return res;
    } catch {
      if (card) return fallbackCard(Number(card[1]));
      return new Response(JSON.stringify({ error: 'server unreachable' }), { status: 502, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    }
  },
};
