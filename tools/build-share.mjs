// 共有用ページ (s/<件数>/index.html) と OGP 画像 (assets/ogp/**) を生成します。
//
//   cd tools && npm install && npx playwright install chromium && npm run build
//
// GitHub Pages は静的配信なので、リンクプレビュー (OGP) を共有内容に合わせて
// 出し分けることができません。そこで「参加件数ごとのページと画像」を先に全部
// 作っておき、共有URLを /s/<件数>/#d=<データ> の形にしています。
//
// index.html・デザイン・サイトURL を変えたら、このスクリプトを実行し直してください。
// サイトURLは site.config.json か、環境変数 SITE_URL で指定します。

import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(TOOLS, '..');
const config = JSON.parse(await readFile(path.join(TOOLS, 'site.config.json'), 'utf8'));

const SITE_URL = (process.env.SITE_URL || config.siteUrl).replace(/\/*$/, '/');
const YEAR = config.year;
const MAX = config.maxCount;            // assets/app.js の MAX_SHARE と同じ値にする
const SITE_NAME = `わたしのラブライブ!${YEAR}`;
const HASHTAG = `#わたしのラブライブ${YEAR}`;
const htmlOnly = process.argv.includes('--html-only');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ---------- OGP メタタグ ---------- */

function ogpBlock({ title, description, url, image, noindex }) {
  const t = esc(title);
  const d = esc(description);
  return `<!--OGP:START (tools/build-share.mjs が書き換えます)-->
<title>${t}</title>
<meta name="description" content="${d}">${noindex ? '\n<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="ja_JP">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${image}">
<!--OGP:END-->`;
}
const OGP_RE = /<!--OGP:START[\s\S]*?<!--OGP:END-->/;

const variants = [
  ...Array.from({ length: MAX }, (_, i) => ({ slug: String(i + 1), label: String(i + 1) })),
  { slug: 'max', label: `${MAX}+` },
];

async function buildPages() {
  const indexPath = path.join(ROOT, 'index.html');
  const source = await readFile(indexPath, 'utf8');
  if (!OGP_RE.test(source)) throw new Error('index.html に OGP:START / OGP:END のマーカーがありません');

  // トップページ
  const top = source.replace(OGP_RE, ogpBlock({
    title: `${SITE_NAME}|今年参加したライブ・イベントまとめ`,
    description: `${YEAR}年に参加したラブライブ!シリーズ関連のライブ・イベント(キャスト個人の活動も)をチェックして、URLひとつでシェアできるファンメイドのまとめサイト。`,
    url: SITE_URL,
    image: `${SITE_URL}assets/ogp/default.png`,
  }));
  await writeFile(indexPath, top);

  // 共有用ページ: 中身はトップと同じで、OGP とパスだけが違う
  const shell = top
    .replace(/(href|src)="assets\//g, '$1="../../assets/')
    .replace(/href="\.\/"/g, 'href="../../"');
  await rm(path.join(ROOT, 's'), { recursive: true, force: true });
  for (const v of variants) {
    const html = shell.replace(OGP_RE, ogpBlock({
      title: `${YEAR}年は${v.label}イベントに参加しました|${SITE_NAME}`,
      description: 'ラブライブ!シリーズ関連のライブ・イベント参加まとめ。開くと、参加したイベントの一覧が見られます。',
      url: `${SITE_URL}s/${v.slug}/`,
      image: `${SITE_URL}assets/ogp/n/${v.slug}.png`,
      noindex: true,
    }));
    const dir = path.join(ROOT, 's', v.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'index.html'), html);
  }
  console.log(`pages: index.html + s/ ×${variants.length}  (${SITE_URL})`);
}

/* ---------- OGP 画像 ---------- */

// 決まった並びの「ペンライトの海」を作る (毎回同じ絵になるよう擬似乱数を固定)
function penlights() {
  const colors = ['#e4007f', '#009fe8', '#f39800', '#a5469b', '#fb8a9b', '#1fa7a0', '#ffd93b', '#ffffff'];
  let seed = 20260101;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const dots = [];
  for (let row = 0; row < 4; row++) {
    const y0 = 532 + row * 28;
    const count = 28 + row * 4;
    for (let i = 0; i < count; i++) {
      const x = ((i + rnd() * 0.8) / count) * 1240 - 20;
      const y = y0 + rnd() * 24;
      const r = 5 + row * 1.6 + rnd() * 3;
      dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${colors[Math.floor(rnd() * colors.length)]}"/>`);
    }
  }
  return dots.join('');
}

function ogTemplate() {
  const fontCss = pathToFileURL(path.join(TOOLS, 'node_modules/@fontsource/m-plus-rounded-1c/800.css')).href;
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fontCss}">
<style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; overflow: hidden; background: #1b1642; color: #fff;
         font-family: "M PLUS Rounded 1c", sans-serif; font-weight: 800; position: relative; }
  svg { position: absolute; inset: 0; }
  .pill { position: absolute; left: 72px; top: 60px; padding: 10px 28px; border-radius: 999px; background: #33297a; font-size: 30px; letter-spacing: .02em; }
  .pill b { color: #ffd93b; font-weight: 800; }
  .tag { position: absolute; right: 72px; top: 70px; font-size: 26px; color: #b9b3e6; }
  /* 件数入り */
  .count { position: absolute; left: 72px; top: 146px; }
  .lead { font-size: 44px; line-height: 1.3; }
  .row { display: flex; align-items: flex-end; gap: 28px; margin-top: 2px; }
  .num { font-size: 250px; line-height: .98; letter-spacing: -.03em; color: #ffd93b; }
  .num.len3 { font-size: 236px; }
  .num.len4 { font-size: 214px; }
  .unit { padding-bottom: 22px; font-size: 78px; line-height: 1.2; }
  .unit small { display: block; font-size: 40px; line-height: 1.3; color: #d9d5f5; }
  /* トップ用 */
  .top { position: absolute; left: 72px; top: 150px; }
  .top h1 { font-size: 100px; line-height: 1.2; letter-spacing: .01em; }
  .top h1 b { color: #ffd93b; font-weight: 800; }
  .top p { margin-top: 18px; font-size: 40px; color: #d9d5f5; }
</style></head><body>
<svg width="1200" height="630" viewBox="0 0 1200 630">${penlights()}</svg>
<div class="pill" id="pill">わたしのラブライブ!<b>${YEAR}</b></div>
<div class="tag">${HASHTAG}</div>
<div class="count" id="count">
  <p class="lead">${YEAR}年、ラブライブ!関連の</p>
  <div class="row"><span class="num" id="num">0</span><span class="unit">イベント<small>に参加しました!</small></span></div>
</div>
<div class="top" id="top" hidden>
  <h1>わたしの<br>ラブライブ!<b>${YEAR}</b></h1>
  <p>今年参加したライブ・イベントを、まとめてシェア。</p>
</div>
</body></html>`;
}

// 平坦な色づかいの絵なので、減色 (パレット PNG) してファイルを小さくする
async function shoot(page, file) {
  const png = await page.screenshot({ type: 'png' });
  await sharp(png).png({ palette: true, colours: 64, effort: 10, dither: 0 }).toFile(file);
}

async function buildImages() {
  const tmp = path.join(TOOLS, '.tmp');
  await mkdir(tmp, { recursive: true });
  const tplPath = path.join(tmp, 'og.html');
  await writeFile(tplPath, ogTemplate());

  const outDir = path.join(ROOT, 'assets/ogp');
  await rm(outDir, { recursive: true, force: true });
  await mkdir(path.join(outDir, 'n'), { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(tplPath).href);
  const settle = () => page.evaluate(async () => {
    await document.fonts.load('800 100px "M PLUS Rounded 1c"', document.body.innerText);
    await document.fonts.ready;
  });

  // トップ用
  await page.evaluate(() => {
    document.getElementById('count').hidden = true;
    document.getElementById('pill').hidden = true;
    document.getElementById('top').hidden = false;
  });
  await settle();
  await shoot(page, path.join(outDir, 'default.png'));

  // 件数入り
  await page.evaluate(() => {
    document.getElementById('count').hidden = false;
    document.getElementById('pill').hidden = false;
    document.getElementById('top').hidden = true;
  });
  for (const v of variants) {
    await page.evaluate((label) => {
      const num = document.getElementById('num');
      num.textContent = label;
      num.className = 'num len' + label.length;
    }, v.label);
    await settle();
    await shoot(page, path.join(outDir, 'n', `${v.slug}.png`));
  }
  await browser.close();
  console.log(`images: assets/ogp/default.png + n/ ×${variants.length}`);
}

await buildPages();
if (!htmlOnly) await buildImages();
