#!/usr/bin/env node
/* わたしのラブライブ!2026 — 写真入りカードと集計のためのサーバー
 *
 * サイト本体 (GitHub Pages) は静的なので、次の2つだけをこのサーバーが受け持つ。
 *   1. 写真入りのリンクプレビュー: 画像を預かり、OGP 付きの小さなページを返してサイトへ転送する
 *   2. 集計: 選ばれたイベントの ID を受け取り、合計だけを返す
 *
 * 追加のパッケージは不要 (Node.js 18 以降)。使い方は server/README.md。
 */
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.dirname(HERE);

/* ---------- 設定 (環境変数) ---------- */

async function readJson(file, fallback) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return fallback; }
}
const siteConfig = await readJson(path.join(REPO, 'tools/site.config.json'), {});
const env = process.env;
const int = (name, def) => {
  const v = Number.parseInt(env[name] ?? '', 10);
  return Number.isFinite(v) && v >= 0 ? v : def;
};
const withSlash = (u) => (u.endsWith('/') ? u : `${u}/`);

if (!env.PUBLIC_URL) {
  console.error('PUBLIC_URL を指定してください (このサーバーに外からアクセスするときの https の URL)。例: PUBLIC_URL=https://example.com/llcard/');
  process.exit(1);
}
const PUBLIC_URL = withSlash(env.PUBLIC_URL);
const BASE_PATH = new URL(PUBLIC_URL).pathname; // 例: /llcard/
const SITE_URL = withSlash(env.SITE_URL || siteConfig.siteUrl || 'https://yukachiii.github.io/lovelive-event-year/');
const YEAR = int('YEAR', siteConfig.year || 2026);
const MAX_SHARE = int('MAX_SHARE', siteConfig.maxCount || 300); // サイトが事前生成している s/1 … s/<MAX_SHARE> と s/max
const ALLOW_ORIGINS = new Set((env.ALLOW_ORIGIN || new URL(SITE_URL).origin).split(',').map((s) => s.trim()).filter(Boolean));
const HOST = env.HOST || '127.0.0.1';
const PORT = int('PORT', 8787);
const DATA_DIR = path.resolve(env.DATA_DIR || path.join(HERE, 'data'));
const CARD_DIR = path.join(DATA_DIR, 'cards');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');
const IP_HEADER = (env.IP_HEADER || '').toLowerCase(); // 例: x-client-ip, x-real-ip
const PROXY_SECRET = env.PROXY_SECRET || '';            // 設定すると、合言葉が合う中継役 (server/worker.js) からの IP_HEADER だけを信用する

const CARD_W = 1200;
const CARD_H = 630;
const MAX_IMAGE_BYTES = int('MAX_IMAGE_BYTES', 500_000);
const MAX_CARDS = int('MAX_CARDS', 2000);            // これを超えたら古い画像から消す
const UPLOADS_PER_HOUR = int('UPLOADS_PER_HOUR', 30);  // 1つの IP から
const UPLOADS_PER_DAY = int('UPLOADS_PER_DAY', 1000);  // 全体で
const STATS_PER_HOUR = int('STATS_PER_HOUR', 60);      // 1つの IP から
const MAX_DEVICES = int('MAX_DEVICES', 100_000);
const MIN_COUNT = int('MIN_COUNT', 3);                 // これ未満の件数は集計結果に出さない

const SITE_NAME = `わたしのラブライブ!${YEAR}`;
const DESCRIPTION = 'ラブライブ!シリーズ関連のライブ・イベント参加まとめ。開くと、参加したイベントの一覧が見られます。';

/* ---------- 小道具 ---------- */

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ID_RE = /^[A-Za-z0-9_-]{16}$/;
const DEVICE_RE = /^[A-Za-z0-9_-]{16,40}$/;
const EVENT_RE = /^[a-z][0-9]{1,5}$/;
const FORMS = ['g', 'l', 's']; // 現地 / LV / 配信

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** 一定時間あたりの回数を数える (メモリ上だけ。IP アドレスは保存しない) */
class RateLimit {
  constructor(max, windowMs) { this.max = max; this.windowMs = windowMs; this.hits = new Map(); }
  take(key) {
    const now = Date.now();
    const list = (this.hits.get(key) || []).filter((t) => now - t < this.windowMs);
    if (list.length >= this.max) { this.hits.set(key, list); return false; }
    list.push(now);
    this.hits.set(key, list);
    return true;
  }
  sweep() {
    const now = Date.now();
    for (const [key, list] of this.hits) if (!list.some((t) => now - t < this.windowMs)) this.hits.delete(key);
  }
}
const uploadLimit = new RateLimit(UPLOADS_PER_HOUR, 3600_000);
const uploadDayLimit = new RateLimit(UPLOADS_PER_DAY, 86_400_000);
const statsLimit = new RateLimit(STATS_PER_HOUR, 3600_000);
setInterval(() => { uploadLimit.sweep(); uploadDayLimit.sweep(); statsLimit.sweep(); }, 600_000).unref();

/** 合言葉の比較 (長さや内容で時間が変わらないよう、ハッシュにしてから比べる) */
function sameSecret(given, expected) {
  if (typeof given !== 'string' || !given) return false;
  const h = (v) => createHash('sha256').update(v).digest();
  return timingSafeEqual(h(given), h(expected));
}
const isPrivateAddr = (a) => /^(::1$|127\.|::ffff:127\.|10\.|::ffff:10\.|192\.168\.|::ffff:192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::ffff:172\.(1[6-9]|2\d|3[01])\.|f[cd])/i.test(a);
/** 接続元の IP。手前にリバースプロキシがいるとき (接続元が自分のネットワーク内) だけ、転送ヘッダーを信用する */
function clientIp(req) {
  const sock = req.socket.remoteAddress || '';
  if (!isPrivateAddr(sock)) return sock;
  const trusted = !PROXY_SECRET || sameSecret(req.headers['x-proxy-secret'], PROXY_SECRET);
  if (IP_HEADER && trusted && req.headers[IP_HEADER]) return String(req.headers[IP_HEADER]).split(',')[0].trim();
  const xff = req.headers['x-forwarded-for'];
  return xff ? String(xff).split(',').pop().trim() : sock;
}

/** 上限つきで本文を読む */
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    if (Number(req.headers['content-length']) > limit) { reject(new HttpError(413, 'too large')); return; }
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        req.removeAllListeners('data');
        req.pause();
        reject(new HttpError(413, 'too large'));
      } else chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** JPEG の縦横を読む。JPEG でなければ null */
function jpegSize(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  if (buf[buf.length - 2] !== 0xff || buf[buf.length - 1] !== 0xd9) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return null;
    const m = buf[i + 1];
    if (m === 0xff) { i++; continue; }                                     // 詰め物
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }       // 長さを持たない目印
    if (m === 0xd9 || m === 0xda) return null;                              // 大きさの情報より先に本体が来た
    const len = buf.readUInt16BE(i + 2);
    if (len < 2) return null;
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

/* ---------- 写真入りカード ---------- */

await mkdir(CARD_DIR, { recursive: true });
const cards = new Map(); // id → 保存した時刻 (ms)
for (const name of await readdir(CARD_DIR)) {
  const id = name.endsWith('.jpg') ? name.slice(0, -4) : '';
  if (ID_RE.test(id)) cards.set(id, (await stat(path.join(CARD_DIR, name))).mtimeMs);
}
const cardFile = (id) => path.join(CARD_DIR, `${id}.jpg`);

// 画像を預けた端末が、使わなかった画像を消すための合言葉 (メモリ上だけ。再起動で消える)
const cardKeys = new Map();
const ownsCard = (id, key) => ID_RE.test(id || '') && cardKeys.has(id) && sameSecret(key, cardKeys.get(id));
async function removeCard(id) {
  cards.delete(id);
  cardKeys.delete(id);
  await unlink(cardFile(id)).catch(() => {});
}

async function evictOldCards() {
  if (cards.size <= MAX_CARDS) return;
  const oldest = [...cards].sort((a, b) => a[1] - b[1]).slice(0, cards.size - MAX_CARDS);
  for (const [id] of oldest) await removeCard(id);
}

const countOf = (text) => (/^[1-9][0-9]{0,3}$/.test(text || '') ? Number(text) : 0);
const slotOf = (n) => (n > MAX_SHARE ? 'max' : String(n));

async function uploadCard(req, url) {
  const n = countOf(url.searchParams.get('n'));
  if (!n) throw new HttpError(400, 'bad count');
  if (!String(req.headers['content-type'] || '').startsWith('image/jpeg')) throw new HttpError(415, 'jpeg only');
  if (!uploadLimit.take(clientIp(req)) || !uploadDayLimit.take('all')) throw new HttpError(429, 'too many uploads');
  const body = await readBody(req, MAX_IMAGE_BYTES);
  const size = jpegSize(body);
  if (!size || size.w !== CARD_W || size.h !== CARD_H) throw new HttpError(422, 'not a card image');
  const id = randomBytes(12).toString('base64url');
  const key = randomBytes(18).toString('base64url');
  await writeFile(cardFile(id), body, { flag: 'wx' });
  cards.set(id, Date.now());
  cardKeys.set(id, key);
  // 写真の位置などを直して送り直したときは、まだ誰にも見せていない前の画像を消す
  const old = url.searchParams.get('replace');
  if (ownsCard(old, url.searchParams.get('key'))) await removeCard(old);
  await evictOldCards();
  console.log(`card ${id} saved (${body.length} bytes, ${cards.size} cards)`);
  return { id, key, url: `${PUBLIC_URL}c/${id}/${n}` };
}

async function deleteCard(id, url) {
  if (!ownsCard(id, url.searchParams.get('key'))) throw new HttpError(404, 'not found');
  await removeCard(id);
  return { ok: true };
}

/** 共有リンクの行き先。OGP を読むのはリンクプレビューを作る側で、人が開いたらサイトのまとめページへ移す */
async function cardPage(id, n) {
  const slot = slotOf(n);
  const target = `${SITE_URL}s/${slot}/`;
  // 画像を消したあと (手で消した場合も含む) は、写真なしの画像に戻す
  if (cards.has(id) && !(await stat(cardFile(id)).catch(() => null))) cards.delete(id);
  const image = cards.has(id) ? `${PUBLIC_URL}i/${id}.jpg` : `${SITE_URL}assets/ogp/n/${slot}.png`;
  const title = `${YEAR}年は${n}イベントに参加しました|${SITE_NAME}`;
  const script = `location.replace(${JSON.stringify(target)} + location.hash);`;
  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(DESCRIPTION)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:locale" content="ja_JP">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(DESCRIPTION)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="${CARD_W}">
<meta property="og:image:height" content="${CARD_H}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(DESCRIPTION)}">
<meta name="twitter:image" content="${esc(image)}">
<script>${script}</script>
</head>
<body>
<p><a href="${esc(target)}">${esc(SITE_NAME)} のまとめページを開く</a></p>
</body>
</html>
`;
  const hash = createHash('sha256').update(script).digest('base64');
  return { html, csp: `default-src 'none'; script-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'` };
}

/* ---------- 集計 ---------- */

/** サイトのイベント一覧 (リポジトリの data/)。あれば、知らない ID を捨て、公演 (ツアー) ごとの人数も出す */
const catalog = { file: path.join(REPO, `data/events-${YEAR}.json`), mtime: 0, checked: 0, byId: null };
async function loadCatalog() {
  if (Date.now() - catalog.checked < 60_000) return;
  catalog.checked = Date.now();
  try {
    const { mtimeMs } = await stat(catalog.file);
    if (mtimeMs === catalog.mtime) return;
    const { events } = JSON.parse(await readFile(catalog.file, 'utf8'));
    catalog.byId = new Map(events.map((ev) => [ev.id, { tour: ev.tour || ev.title, series: ev.series }]));
    catalog.mtime = mtimeMs;
    stats.cache = null;
  } catch { /* 一覧がなければ ID の形だけ確かめる */ }
}

const stats = { devices: new Map(), cache: null, dirty: false, timer: null }; // 端末の番号 → [[イベントID, 参加のしかた], …]
{
  const saved = await readJson(STATS_FILE, null);
  for (const [device, text] of Object.entries(saved?.devices || {})) {
    if (!DEVICE_RE.test(device) || typeof text !== 'string') continue;
    const picks = text.split(',').map((x) => [x.slice(0, -1), x.slice(-1)]).filter(([id, form]) => EVENT_RE.test(id) && FORMS.includes(form));
    if (picks.length) stats.devices.set(device, picks);
  }
}
async function saveStats() {
  if (!stats.dirty) return;
  stats.dirty = false;
  const devices = Object.fromEntries([...stats.devices].map(([device, picks]) => [device, picks.map(([id, form]) => id + form).join(',')]));
  const tmp = `${STATS_FILE}.tmp`;
  await writeFile(tmp, JSON.stringify({ v: 1, devices }));
  await rename(tmp, STATS_FILE);
}
function scheduleSave() {
  stats.dirty = true;
  stats.cache = null;
  if (stats.timer) return;
  stats.timer = setTimeout(() => { stats.timer = null; saveStats().catch((e) => console.error('stats save failed:', e.message)); }, 2000);
}

async function submitStats(req) {
  if (!statsLimit.take(clientIp(req))) throw new HttpError(429, 'too many requests');
  let data;
  try { data = JSON.parse((await readBody(req, 32_000)).toString('utf8')); } catch (e) { throw e instanceof HttpError ? e : new HttpError(400, 'bad json'); }
  const device = data?.device;
  if (typeof device !== 'string' || !DEVICE_RE.test(device)) throw new HttpError(400, 'bad device');
  await loadCatalog();
  const entries = data.picks && typeof data.picks === 'object' ? Object.entries(data.picks).slice(0, 1000) : [];
  const picks = entries.filter(([id, form]) => EVENT_RE.test(id) && FORMS.includes(form) && (!catalog.byId || catalog.byId.has(id)));
  if (!picks.length) {
    if (stats.devices.delete(device)) scheduleSave(); // 空で送られたら、その端末のぶんを消す (参加の取りやめ)
  } else {
    if (!stats.devices.has(device) && stats.devices.size >= MAX_DEVICES) throw new HttpError(429, 'full');
    stats.devices.set(device, picks);
    scheduleSave();
  }
  return { ok: true, people: stats.devices.size };
}

async function readStats() {
  await loadCatalog();
  if (stats.cache) return stats.cache;
  const people = stats.devices.size;
  const events = new Map(); // イベントID → [現地, LV, 配信] ののべ回数
  const tours = new Map();  // 公演名 → { 人数を数える端末の集合, のべ回数 }
  for (const [device, picks] of stats.devices) {
    for (const [id, form] of picks) {
      const row = events.get(id) || [0, 0, 0];
      row[FORMS.indexOf(form)]++;
      events.set(id, row);
      const ev = catalog.byId?.get(id);
      if (!ev) continue;
      const t = tours.get(ev.tour) || { tour: ev.tour, series: ev.series, who: new Set(), g: 0, l: 0, s: 0 };
      t.who.add(device);
      t[form]++;
      tours.set(ev.tour, t);
    }
  }
  // 人数が少ないものは、シェア投稿と突き合わせると誰のことか分かってしまうので出さない
  const enough = people >= MIN_COUNT;
  stats.cache = {
    people,
    min: MIN_COUNT,
    events: Object.fromEntries(enough ? [...events].filter(([, row]) => row[0] + row[1] + row[2] >= MIN_COUNT) : []),
    tours: enough
      ? [...tours.values()].filter((t) => t.who.size >= MIN_COUNT)
        .map(({ who, ...t }) => ({ ...t, people: who.size }))
        .sort((a, b) => b.people - a.people || (b.g + b.l + b.s) - (a.g + a.l + a.s) || a.tour.localeCompare(b.tour, 'ja'))
        .slice(0, 200)
      : [],
  };
  return stats.cache;
}

/* ---------- HTTP ---------- */

const COMMON = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };

function send(res, status, body, headers = {}) {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(data),
    ...COMMON,
    ...headers,
  });
  res.end(res.req.method === 'HEAD' ? undefined : data);
}

async function route(req, res) {
  const url = new URL(req.url, 'http://localhost');
  // 外向きの URL にパスが付いている場合 (例: /llcard/)、プロキシがそのまま渡してきても外してきても受ける
  let p = url.pathname;
  if (BASE_PATH !== '/' && p.startsWith(BASE_PATH)) p = p.slice(BASE_PATH.length - 1);
  p = p.replace(/^\/+/, '');
  const method = req.method === 'HEAD' ? 'GET' : req.method;

  const origin = req.headers.origin;
  const cors = origin && ALLOW_ORIGINS.has(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};

  if (p.startsWith('api/')) {
    if (method === 'OPTIONS') {
      send(res, 204, '', { ...cors, 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
      return;
    }
    // ブラウザからの書き込みは、サイトのページからのものだけ受ける
    if (method !== 'GET' && origin && !ALLOW_ORIGINS.has(origin)) throw new HttpError(403, 'origin not allowed');
    if (p === 'api/cards' && method === 'POST') { send(res, 201, await uploadCard(req, url), cors); return; }
    if (p.startsWith('api/cards/') && method === 'DELETE') { send(res, 200, await deleteCard(p.slice('api/cards/'.length), url), cors); return; }
    if (p === 'api/stats' && method === 'POST') { send(res, 200, await submitStats(req), cors); return; }
    if (p === 'api/stats' && method === 'GET') { send(res, 200, await readStats(), { ...cors, 'Cache-Control': 'public, max-age=60' }); return; }
    throw new HttpError(404, 'not found');
  }
  if (method !== 'GET') throw new HttpError(405, 'method not allowed');

  let m;
  if ((m = /^c\/([A-Za-z0-9_-]{16})\/([0-9]{1,4})\/?$/.exec(p)) && countOf(m[2])) {
    const page = await cardPage(m[1], Number(m[2]));
    send(res, 200, Buffer.from(page.html), { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': page.csp, 'Cache-Control': 'public, max-age=300' });
    return;
  }
  if ((m = /^i\/([A-Za-z0-9_-]{16})\.jpg$/.exec(p)) && cards.has(m[1])) {
    const file = cardFile(m[1]);
    const info = await stat(file).catch(() => null);
    if (info) {
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': info.size, 'Cache-Control': 'public, max-age=31536000, immutable', ...COMMON });
      if (req.method === 'HEAD') res.end();
      else createReadStream(file).on('error', () => res.destroy()).pipe(res);
      return;
    }
  }
  if (p === 'healthz') { send(res, 200, 'ok\n'); return; }
  if (p === 'robots.txt') { send(res, 200, 'User-agent: *\nAllow: /\n'); return; } // リンクプレビューを作る側が読みに来られるように
  if (p === '') { res.writeHead(302, { Location: SITE_URL, ...COMMON }); res.end(); return; }
  throw new HttpError(404, 'not found');
}

const server = http.createServer((req, res) => {
  route(req, res).catch((err) => {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error(`${req.method} ${req.url}:`, err.message);
    if (res.headersSent) { res.destroy(); return; }
    const origin = req.headers.origin;
    const cors = origin && ALLOW_ORIGINS.has(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
    // 大きすぎる本文は読み切らずに切る
    if (status === 413) res.once('finish', () => req.destroy());
    send(res, status, { error: status === 500 ? 'server error' : err.message }, { ...cors, ...(status === 413 ? { Connection: 'close' } : {}) });
  });
});
server.requestTimeout = 30_000;
server.headersTimeout = 15_000;

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    clearTimeout(stats.timer);
    saveStats().catch(() => {}).finally(() => process.exit(0));
  });
}

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `ポート ${PORT} はすでに使われています。PORT で別の番号を指定してください。` : `起動できませんでした: ${err.message}`);
  process.exit(1);
});
server.listen(PORT, HOST, () => {
  console.log(`listening on http://${HOST}:${PORT}  (public: ${PUBLIC_URL}, site: ${SITE_URL})`);
  console.log(`cards: ${cards.size}, stats: ${stats.devices.size} devices, data: ${DATA_DIR}`);
});
