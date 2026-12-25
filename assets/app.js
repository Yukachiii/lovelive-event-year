/* わたしのラブライブ!2026 — 参加イベントまとめ (非公式ファンサイト) */
(() => {
  'use strict';

  const YEAR = 2026;
  const ROOT = new URL('..', document.currentScript.src); // assets/app.js → サイトのルート
  const STORE_KEY = 'llyear2026:v1';
  const MAX_SHARE = 300;            // s/1 … s/300 と s/max を事前生成している
  const MAX_CUSTOM = 200;
  const HASHTAG = 'わたしのラブライブ2026';
  const SITE_NAME = 'わたしのラブライブ!2026';

  const SERIES = [
    { key: 'series',     label: 'シリーズ合同',     short: '合同',         color: '#4b4fd9' },
    { key: 'muse',       label: "μ's",              short: "μ's",          color: '#e4007f' },
    { key: 'aqours',     label: 'Aqours',           short: 'Aqours',       color: '#009fe8' },
    { key: 'nijigasaki', label: '虹ヶ咲',           short: '虹ヶ咲',       color: '#f39800' },
    { key: 'liella',     label: 'Liella!',          short: 'Liella!',      color: '#a5469b' },
    { key: 'hasunosora', label: '蓮ノ空',           short: '蓮ノ空',       color: '#fb8a9b' },
    { key: 'ikizurai',   label: 'イキヅライブ!',   short: 'イキヅライブ!', color: '#1fa7a0' },
    { key: 'musical',    label: 'ミュージカル',     short: 'ミュージカル', color: '#b8860b' },
    { key: 'cast',       label: 'キャスト・ユニット', short: 'キャスト',     color: '#5b6b7f' },
    { key: 'other',      label: 'そのほか',         short: 'そのほか',     color: '#8a8f98' },
  ];
  const SERIES_BY_KEY = Object.fromEntries(SERIES.map((s) => [s.key, s]));

  // キャスト個人のイベントを「グループ → 名前」で絞り込むための対応表
  const CAST_GROUPS = [
    { key: 'muse',       names: ['新田恵海', '南條愛乃', '内田彩', '三森すずこ', '徳井青空', '飯田里穂', 'Pile', '楠田亜衣奈', '久保ユリカ', '櫻川めぐ', '松永真穂', '大橋歩夕'] },
    { key: 'aqours',     names: ['伊波杏樹', '逢田梨香子', '諏訪ななか', '小宮有紗', '斉藤朱夏', '小林愛香', '高槻かなこ', '鈴木愛奈', '降幡愛', '田野アサミ', '佐藤日向'] },
    { key: 'nijigasaki', names: ['大西亜玖璃', '相良茉優', '前田佳織里', '久保田未夢', '村上奈津実', '鬼頭明里', '楠木ともり', '指出毬亜', '田中ちえ美', '小泉萌香', '内田秀', '法元明菜', '矢野妃菜喜', '林鼓子'] },
    { key: 'liella',     names: ['伊達さゆり', 'Liyuu', '岬なこ', 'ペイトン尚未', '青山なぎさ', '鈴原希実', '薮島朱音', '大熊和奏', '絵森彩', '結那', '坂倉花', '結木ゆな', '吉武千颯'] },
    { key: 'hasunosora', names: ['楡井希実', '野中ここな', '佐々木琴子', '花宮初奈', '月音こな', '菅叶和', '進藤あまね', '来栖りん', '櫻井陽菜', '葉山風花', '三宅美羽', '星宮じゅりあ', '朝陽花菜', '湯浅かなえ'] },
    { key: 'ikizurai',   names: ['綾咲穂音', '遠藤璃菜', '宮野芹', '藤野こころ', '坂野愛羽', '瀬古梨愛', '奥村優季', '天沢朱音', '小戸森穂花', '涼ノ瀬葵音'] },
  ];
  const CAST_GROUP_OF = Object.fromEntries(CAST_GROUPS.flatMap((g) => g.names.map((n) => [n, g.key])));

  // 開催地の「国内 / 海外」判定用 (data の pref がこの中になければ海外)
  const JP_PREFS = new Set(('北海道 青森 岩手 宮城 秋田 山形 福島 茨城 栃木 群馬 埼玉 千葉 東京 神奈川 新潟 富山 石川 福井 山梨 長野 岐阜 静岡 愛知 三重 '
    + '滋賀 京都 大阪 兵庫 奈良 和歌山 鳥取 島根 岡山 広島 山口 徳島 香川 愛媛 高知 福岡 佐賀 長崎 熊本 大分 宮崎 鹿児島 沖縄').split(' '));
  const REGIONS = [
    { key: 'all', label: 'すべて' },
    { key: 'jp', label: '国内' },
    { key: 'abroad', label: '海外' },
  ];

  const KINDS = [
    { key: 'live', label: 'ライブ' },
    { key: 'fanmeeting', label: 'ファンミーティング' },
    { key: 'event', label: 'イベント・トーク' },
    { key: 'fes', label: 'フェス出演' },
    { key: 'stage', label: '舞台・ミュージカル' },
    { key: 'greeting', label: '舞台挨拶' },
    { key: 'release', label: 'リリイベ・お渡し会' },
    { key: 'virtual', label: 'バーチャル・配信' },
    { key: 'other', label: '他作品のイベント' },
  ];

  const FORMS = [
    { key: 'g', label: '現地' },
    { key: 'l', label: 'LV' },
    { key: 's', label: '配信' },
  ];
  const FORM_BY_KEY = Object.fromEntries(FORMS.map((f) => [f.key, f]));
  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const clip = (s, n) => Array.from(String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()).slice(0, n).join('');

  /* ---------- 状態 ---------- */

  // 長い一覧は途中までで畳み、「すべて表示する」で開く (スマホは10件、広い画面は20件)
  const LIST_LIMIT = matchMedia('(min-width: 720px)').matches ? 20 : 10;
  const isCollapsible = (n) => n > LIST_LIMIT + 2; // 1〜2件のためだけにボタンは出さない
  let listExpanded = false;
  let summaryExpanded = false;
  let viewData = null;            // 閲覧モードで表示中のデータ
  const foldButton = (kind, expanded, rest) => (expanded
    ? `<button type="button" class="btn btn-ghost show-all" data-show-less="${kind}">折りたたむ</button>`
    : `<button type="button" class="btn btn-ghost show-all" data-show-all="${kind}">すべて表示する<small>残り${rest}件</small></button>`);

  let catalog = [];               // [{id,date,title,series,kind,venue,pref,cast}]
  let catalogById = new Map();
  let tourEvents = new Map();     // 行キー → その公演 (ツアー) の全公演回
  let openRow = null;             // 一覧で開いている行のキー
  let draft = { ids: new Set(), form: '' }; // 開いている行で選びかけの「どの回」「参加のしかた」
  const state = { name: '', comment: '', picks: {}, customs: [] };
  const ui = {
    seg: 'series', series: 'all', castGroup: 'all', castName: '', region: 'all', query: '', only: false,
    f: {}, // くわしい絞り込み (FACETS の key → 選択中の値。チップは Set、プルダウンは文字列)
  };

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (raw) applyData(raw);
    } catch { /* 壊れた保存データは無視 */ }
  }
  let saveTimer = 0;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* 保存できなくても続行 */ }
    }, 150);
  }

  /** 外から来たデータ(保存データ・共有URL)を検証して state 形式にする */
  function sanitize(raw) {
    const out = { name: '', comment: '', picks: {}, customs: [] };
    if (!raw || typeof raw !== 'object') return out;
    out.name = clip(raw.name, 20);
    out.comment = clip(raw.comment, 80);
    if (raw.picks && typeof raw.picks === 'object') {
      for (const [id, form] of Object.entries(raw.picks)) {
        if (/^[a-z0-9]{1,8}$/.test(id)) out.picks[id] = FORM_BY_KEY[form] ? form : 'g';
      }
    }
    if (Array.isArray(raw.customs)) {
      for (const c of raw.customs.slice(0, MAX_CUSTOM)) {
        if (!c || typeof c !== 'object') continue;
        const date = String(c.date || '');
        const title = clip(c.title, 80);
        if (!isValidDate(date) || !title) continue;
        out.customs.push({
          uid: 'c' + out.customs.length + '-' + Math.random().toString(36).slice(2, 8),
          date,
          title,
          series: SERIES_BY_KEY[c.series] ? c.series : 'other',
          venue: clip(c.venue, 40),
          form: FORM_BY_KEY[c.form] ? c.form : 'g',
          abroad: c.abroad === true,
        });
      }
    }
    return out;
  }
  function applyData(raw) {
    Object.assign(state, sanitize(raw));
  }
  function isValidDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m || +m[1] !== YEAR) return false;
    const d = new Date(YEAR, +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
  }

  /** state → 表示用のイベント配列(日付順) */
  function resolveItems(data) {
    const items = [];
    let missing = 0;
    for (const [id, form] of Object.entries(data.picks)) {
      const ev = catalogById.get(id);
      if (!ev) { missing++; continue; }
      items.push({ ...ev, form, custom: false });
    }
    for (const c of data.customs) items.push(customEvent(c));
    items.sort(byDate);
    return { items, missing };
  }
  /** 自分で追加したイベントを、カタログのイベントと同じ形にする */
  const customEvent = (c) => ({ ...c, id: c.uid, custom: true, pref: c.abroad ? '海外' : '', tour: c.title, label: '' });
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title, 'ja'));
  /** 一覧の行のキー。カタログのイベントは公演 (ツアー) ごと、自分で追加したものは1件ごと */
  const rowOf = (ev) => (ev.custom ? ev.id : ev.row);
  const countRows = (events) => new Set(events.map(rowOf)).size;
  const countOf = (data) => Object.keys(data.picks).length + data.customs.length;

  /* ---------- 共有URLのエンコード ---------- */

  const b64u = {
    enc(bytes) {
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    dec(str) {
      const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
      const out = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
      return out;
    },
  };
  async function throughStream(bytes, transform, limit = 1 << 20) {
    const reader = new Blob([bytes]).stream().pipeThrough(transform).getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) { reader.cancel(); throw new Error('too large'); }
      chunks.push(value);
    }
    const out = new Uint8Array(size);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return out;
  }

  /** state → コンパクトなJSON → deflate → base64url */
  async function encodeShare(data) {
    const obj = { v: 1 };
    if (data.name) obj.n = data.name;
    if (data.comment) obj.c = data.comment;
    const p = Object.entries(data.picks)
      .filter(([id]) => catalogById.has(id))
      .map(([id, form]) => (form === 'g' ? id : id + '.' + form));
    if (p.length) obj.p = p.join(',');
    if (data.customs.length) {
      obj.x = data.customs.map((c) => [c.date.slice(5, 7) + c.date.slice(8, 10), c.title, c.series, c.venue || '', c.form, ...(c.abroad ? [1] : [])]);
    }
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    if (typeof CompressionStream === 'function') {
      try {
        const z = await throughStream(raw, new CompressionStream('deflate-raw'));
        if (z.length < raw.length) return '1.' + b64u.enc(z);
      } catch { /* 非圧縮にフォールバック */ }
    }
    return '0.' + b64u.enc(raw);
  }

  async function decodeShare(token) {
    const m = /^([01])\.([A-Za-z0-9_-]{1,60000})$/.exec(token);
    if (!m) throw new Error('bad token');
    let bytes = b64u.dec(m[2]);
    if (m[1] === '1') {
      if (typeof DecompressionStream !== 'function') throw new Error('unsupported');
      bytes = await throughStream(bytes, new DecompressionStream('deflate-raw'));
    }
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || obj.v !== 1) throw new Error('bad version');
    const picks = {};
    if (typeof obj.p === 'string') {
      for (const part of obj.p.split(',')) {
        const [id, form] = part.split('.');
        if (id) picks[id] = form || 'g';
      }
    }
    const customs = Array.isArray(obj.x)
      ? obj.x.filter(Array.isArray).map(([md, title, series, venue, form, abroad]) => ({
          date: `${YEAR}-${String(md).slice(0, 2)}-${String(md).slice(2, 4)}`, title, series, venue, form, abroad: abroad === 1,
        }))
      : [];
    return sanitize({ name: obj.n, comment: obj.c, picks, customs });
  }

  function shareToken() {
    const m = /^#d=(.+)$/.exec(location.hash);
    return m ? m[1] : null;
  }
  function sharePath(n) {
    return 's/' + (n > MAX_SHARE ? 'max' : n) + '/';
  }
  function ogImagePath(n) {
    return 'assets/ogp/n/' + (n > MAX_SHARE ? 'max' : n) + '.png';
  }

  /* ---------- 表示部品 ---------- */

  function fmtDate(date) {
    const m = +date.slice(5, 7);
    const d = +date.slice(8, 10);
    const w = new Date(YEAR, m - 1, d).getDay();
    return { m, d, w, text: `${m}/${d}`, week: WEEK[w] };
  }
  function seriesTag(key) {
    const s = SERIES_BY_KEY[key] || SERIES_BY_KEY.other;
    return `<span class="tag" style="--c:${s.color}">${esc(s.short)}</span>`;
  }
  function venueText(ev) {
    if (!ev.venue) return ev.pref ? esc(ev.pref) : '';
    return esc(ev.venue) + (ev.pref && !ev.venue.includes(ev.pref) ? `<span class="pref">(${esc(ev.pref)})</span>` : '');
  }

  /** まとめ(プレビュー/共有ページ共通) */
  function summaryHTML(data, { shared }) {
    const { items, missing } = resolveItems(data);
    const total = items.length;
    const who = data.name ? `${esc(data.name)}さんの` : (shared ? '' : 'わたしの');

    if (!total) {
      return `<div class="card empty">
        <p class="empty-title">まだイベントが選ばれていません</p>
        <p>${shared ? 'このまとめにはイベントが入っていないようです。' : '「イベントを選ぶ」で参加したイベントにチェックを入れると、ここにまとめが表示されます。'}</p>
      </div>`;
    }

    const formCount = Object.fromEntries(FORMS.map((f) => [f.key, 0]));
    const seriesCount = new Map();
    const monthCount = new Array(13).fill(0);
    for (const it of items) {
      formCount[it.form]++;
      seriesCount.set(it.series, (seriesCount.get(it.series) || 0) + 1);
      monthCount[+it.date.slice(5, 7)]++;
    }
    const tourCount = countRows(items);
    const abroadTrips = items.filter((it) => it.abroad && it.form === 'g').length;
    const activeMonths = monthCount.filter((n) => n > 0).length;
    const peak = Math.max(...monthCount);
    const peakMonths = monthCount.map((n, m) => (n === peak ? m : 0)).filter(Boolean);
    const seriesRows = SERIES.filter((s) => seriesCount.has(s.key)).map((s) => ({ ...s, n: seriesCount.get(s.key) }));

    const stats = [
      ...FORMS.filter((f) => formCount[f.key]).map((f) => [f.label, formCount[f.key], '回']),
      ...(tourCount < total ? [['公演・ツアー', tourCount, '本']] : []),
      ...(abroadTrips ? [['海外遠征', abroadTrips, '回']] : []),
      ['参加した月', activeMonths, '/12'],
      ['いちばん通った月', peakMonths.slice(0, 2).map((m) => m + '月').join('・') + (peakMonths.length > 2 ? ' ほか' : ''), `${peakMonths.length > 1 ? '各' : ''}${peak}回`, true],
    ];

    const foldable = isCollapsible(total);
    const shown = foldable && !summaryExpanded ? items.slice(0, LIST_LIMIT) : items;
    const months = [];
    for (const it of shown) {
      const m = +it.date.slice(5, 7);
      if (!months.length || months[months.length - 1].m !== m) months.push({ m, list: [] });
      months[months.length - 1].list.push(it);
    }

    return `
    <article class="summary">
      <header class="sum-hero">
        <p class="sum-eyebrow">ラブライブ!関連イベント 参加まとめ</p>
        <h1 class="sum-title">${who}<span class="sum-year">${YEAR}</span>年</h1>
        <p class="sum-big"><span class="sum-num">${total}</span><span class="sum-unit">イベント<small>に参加しました</small></span></p>
        ${data.comment ? `<p class="sum-comment">${esc(data.comment)}</p>` : ''}
      </header>

      <dl class="stats">
        ${stats.map(([k, v, u, wide]) => `<div class="stat${wide ? ' stat-wide' : ''}"><dt>${esc(k)}</dt><dd><b>${esc(v)}</b><small>${esc(u)}</small></dd></div>`).join('')}
      </dl>

      <section class="card breakdown" aria-label="シリーズ別の内訳">
        <h2 class="h-sub">シリーズ別</h2>
        <div class="sbar" role="img" aria-label="${esc(seriesRows.map((s) => `${s.label} ${s.n}件`).join('、'))}">
          ${seriesRows.map((s) => `<span style="flex:${s.n};--c:${s.color}"></span>`).join('')}
        </div>
        <ul class="legend">
          ${seriesRows.map((s) => `<li><i style="--c:${s.color}"></i>${esc(s.label)}<b>${s.n}</b></li>`).join('')}
        </ul>
      </section>

      <section class="sum-list" aria-label="参加イベント一覧">
        ${months.map((g) => `
          <h2 class="month"><span>${g.m}月</span><small>${monthCount[g.m]}件</small></h2>
          <ol class="timeline">
            ${g.list.map((it) => {
              const d = fmtDate(it.date);
              return `<li class="tl">
                <span class="tl-date${d.w === 0 ? ' is-sun' : d.w === 6 ? ' is-sat' : ''}"><b>${d.text}</b><small>${d.week}</small></span>
                <span class="tl-body">
                  <span class="tl-title">${esc(it.title)}</span>
                  <span class="tl-meta">${seriesTag(it.series)}${venueText(it) ? `<span class="venue">${venueText(it)}</span>` : ''}</span>
                </span>
                <span class="form form-${it.form}">${FORM_BY_KEY[it.form].label}</span>
              </li>`;
            }).join('')}
          </ol>`).join('')}
        ${foldable ? foldButton('summary', summaryExpanded, total - shown.length) : ''}
      </section>
      ${missing ? `<p class="list-note">※ ${missing}件はイベントデータが更新されたため表示できません。</p>` : ''}
    </article>`;
  }

  /* ---------- 編集モード ---------- */

  const isCastEvent = (ev) => ev.series === 'cast';
  /** そのイベントに出るキャスト名 (自分で追加したものはイベント名から拾う) */
  function castNamesOf(ev) {
    if (ev.cast) return ev.cast.split('・');
    return ev.custom ? Object.keys(CAST_GROUP_OF).filter((n) => ev.title.includes(n)) : [];
  }
  function allEvents() {
    return [
      ...catalog.map((ev) => ({ ...ev, custom: false })),
      ...state.customs.map(customEvent),
    ];
  }
  const chipHTML = (attr, key, label, pressed, { color, count } = {}) => `
    <button type="button" class="chip" ${attr}="${esc(key)}" aria-pressed="${pressed}"${color ? ` style="--c:${color}"` : ''}>${
      color ? '<i></i>' : ''}${esc(label)}${count ? `<small>${count}</small>` : ''}</button>`;

  /** 絞り込みUI: 「シリーズ / キャスト個人」の切り替えと、その中のチップ */
  function renderFilters() {
    const all = allEvents();
    const castEvents = all.filter(isCastEvent);
    const seriesCount = new Map();
    for (const ev of all) seriesCount.set(ev.series, (seriesCount.get(ev.series) || 0) + 1);
    const groupCount = new Map();
    const nameRows = new Map(); // 件数は行 (公演) の数で数える
    for (const ev of castEvents) {
      const names = castNamesOf(ev);
      for (const n of names) nameRows.set(n, (nameRows.get(n) || new Set()).add(rowOf(ev)));
      for (const g of new Set(names.map((n) => CAST_GROUP_OF[n]))) groupCount.set(g, (groupCount.get(g) || 0) + 1);
    }
    const nameCount = new Map([...nameRows].map(([n, rows]) => [n, rows.size]));

    // 件数がなくなった選択は「すべて」に戻す
    if (ui.series !== 'all' && (ui.series === 'cast' || !seriesCount.has(ui.series))) ui.series = 'all';
    if (ui.castGroup !== 'all' && !groupCount.has(ui.castGroup)) { ui.castGroup = 'all'; ui.castName = ''; }
    if (ui.castName && !nameCount.has(ui.castName)) ui.castName = '';

    const segs = [
      { key: 'series', label: 'シリーズのイベント', n: countRows(all.filter((ev) => !isCastEvent(ev))) },
      { key: 'cast', label: 'キャスト・ユニットのイベント', n: countRows(castEvents) },
    ];
    $('#seg-tabs').innerHTML = segs.map((g) => `
      <button type="button" class="seg-tab" data-seg="${g.key}" aria-pressed="${ui.seg === g.key}">${g.label}<small>${g.n}</small></button>`).join('');

    const chips = $('#series-chips');
    const nameBox = $('#cast-chips');
    if (ui.seg === 'series') {
      chips.setAttribute('aria-label', 'シリーズで絞り込み');
      chips.innerHTML = chipHTML('data-series', 'all', 'すべて', ui.series === 'all')
        + SERIES.filter((x) => x.key !== 'cast' && seriesCount.has(x.key))
          .map((x) => chipHTML('data-series', x.key, x.short, ui.series === x.key, { color: x.color })).join('');
      nameBox.hidden = true;
    } else {
      chips.setAttribute('aria-label', 'キャストの所属グループで絞り込み');
      chips.innerHTML = chipHTML('data-cgroup', 'all', 'すべて', ui.castGroup === 'all')
        + CAST_GROUPS.filter((g) => groupCount.has(g.key))
          .map((g) => chipHTML('data-cgroup', g.key, SERIES_BY_KEY[g.key].short, ui.castGroup === g.key, { color: SERIES_BY_KEY[g.key].color })).join('');
      const group = CAST_GROUPS.find((g) => g.key === ui.castGroup);
      nameBox.hidden = !group;
      if (group) {
        nameBox.innerHTML = chipHTML('data-cname', '', '全員', !ui.castName)
          + group.names.filter((n) => nameCount.has(n))
            .map((n) => chipHTML('data-cname', n, n, ui.castName === n, { count: nameCount.get(n) })).join('');
      }
    }
    $('#region-seg').innerHTML = REGIONS.map((r) => `
      <button type="button" data-region="${r.key}" aria-pressed="${ui.region === r.key}">${r.label}</button>`).join('');

    // 検索中・「選択済みだけ」のときは全イベントが対象になるので、チップは効いていないことを見た目で示す
    $('#filters').classList.toggle('is-bypassed', isBypassed());
    renderMore();
  }
  const isBypassed = () => ui.query.trim() !== '' || ui.only;

  /* ----- 一覧の行 -----
     一覧は「公演 (ツアー)」ごとに1行。行を押すと下に開き、どの回に・どう参加したかを選ぶ。
     両方が決まったら自動で閉じて、選んだ内容を会場名の右にチップで表示する。 */
  const pickedForm = (ev) => (ev.custom ? ev.form : state.picks[ev.id]);
  const byPerf = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.slot || 0) - (b.slot || 0) || a.title.localeCompare(b.title, 'ja'));

  /** イベントの配列 → 行の配列 (初日の早い順) */
  function groupRows(events) {
    const map = new Map();
    for (const ev of events) {
      const key = rowOf(ev);
      if (!map.has(key)) map.set(key, { key, title: ev.tour, series: ev.series, custom: ev.custom, events: [] });
      map.get(key).events.push(ev);
    }
    const rows = [...map.values()];
    for (const g of rows) g.events.sort(byPerf);
    return rows.sort((a, b) => byDate(a.events[0], b.events[0]));
  }
  const visibleRows = () => groupRows(allEvents().filter((ev) => matches(ev)));

  /** その公演の中で、この回を区別できる短い名前 (「大阪公演 Day1」「昼公演」など) */
  function perfName(ev) {
    const all = ev.custom ? [ev] : tourEvents.get(ev.row);
    if (all.length === 1) return '';
    const unique = ev.label && all.filter((e) => e.label === ev.label).length === 1;
    return unique ? ev.label : `${fmtDate(ev.date).text}${ev.label ? ` ${ev.label}` : ''}`;
  }

  function rowHTML(g) {
    const first = g.events[0];
    const last = g.events[g.events.length - 1];
    const d = fmtDate(first.date);
    const multiDay = first.date !== last.date;
    const attended = (g.custom ? g.events : tourEvents.get(g.key)).filter(pickedForm).sort(byPerf);
    const venues = [...new Set(g.events.map((ev) => ev.venue).filter(Boolean))];
    const venueHTML = venues.length > 1 ? `${esc(venues[0])} ほか全${venues.length}会場` : venueText(first);
    const open = openRow === g.key;
    return `<li class="ev${attended.length ? ' is-picked' : ''}${open ? ' is-open' : ''}" data-row="${esc(g.key)}">
      <div class="ev-head">
      <button type="button" class="ev-check-btn" data-check aria-label="${
        attended.length ? (g.custom ? 'このイベントを削除する' : '参加を取り消す') : 'この公演を選ぶ'}"><span class="ev-check${attended.length ? ' is-on' : ''}"></span></button>
      <button type="button" class="ev-main" data-open="${esc(g.key)}" aria-expanded="${open}">
        <span class="ev-date${multiDay ? '' : d.w === 0 ? ' is-sun' : d.w === 6 ? ' is-sat' : ''}"><b>${d.text}</b><small>${multiDay ? `〜${fmtDate(last.date).text}` : d.week}</small></span>
        <span class="ev-body">
          <span class="ev-title">${esc(g.title)}</span>
          <span class="ev-meta">${seriesTag(g.series)}${g.custom ? '<span class="tag tag-own">自分で追加</span>' : ''}${
            venueHTML ? `<span class="venue">${venueHTML}</span>` : ''}${
            g.events.length > 1 ? `<span class="perf-count">全${g.events.length}公演</span>` : ''}${
            attended.map((ev) => `<span class="att form form-${pickedForm(ev)}">${perfName(ev) ? `${esc(perfName(ev))}・` : ''}${FORM_BY_KEY[pickedForm(ev)].label}</span>`).join('')}</span>
        </span>
      </button>
      </div>
      ${open ? panelHTML(g) : ''}
    </li>`;
  }

  /** 行を開いたときの選択パネル */
  function panelHTML(g) {
    const single = g.events.length === 1;
    const current = single ? pickedForm(g.events[0]) : '';
    const canCancel = single ? !!current : g.events.some(pickedForm);
    const perfStep = single ? '' : `
      <div class="pick-step" role="group" aria-label="どの回に参加したか">
        <span class="field-label">どの回に参加しましたか? <small>(複数選べます)</small></span>
        <div class="chips chips-facet">
          ${g.events.map((ev) => {
            const d = fmtDate(ev.date);
            const f = pickedForm(ev);
            return `<button type="button" class="chip" data-perf="${esc(ev.id)}" aria-pressed="${draft.ids.has(ev.id)}">${d.text}(${d.week})${
              ev.label ? ` ${esc(ev.label)}` : ''}${f ? `<small class="form form-${f}">${FORM_BY_KEY[f].label}</small>` : ''}</button>`;
          }).join('')}
        </div>
      </div>`;
    return `<div class="ev-panel">${perfStep}
      <div class="pick-step" role="group" aria-label="参加のしかた">
        <span class="field-label">参加のしかた${single ? '' : ' <small>(選ぶと閉じます)</small>'}</span>
        <div class="chips chips-facet">
          ${FORMS.map((f) => `<button type="button" class="chip" data-pickform="${f.key}" aria-pressed="${(draft.form || current) === f.key}">${f.label}</button>`).join('')}
          ${canCancel ? `<button type="button" class="chip chip-cancel" data-pickform="x" aria-pressed="${draft.form === 'x'}">${g.custom ? '削除する' : '参加を取り消す'}</button>` : ''}
        </div>
      </div>
    </div>`;
  }

  /* ----- くわしい絞り込み -----
     条件どうしは AND、同じ条件の中のチップは OR。各条件の選択肢と件数は
     「ほかの条件を満たすイベント」から数えるので、選ぶほど候補が絞られていく。 */
  const monthOf = (ev) => String(+ev.date.slice(5, 7));
  const wdayOf = (ev) => String(new Date(YEAR, +ev.date.slice(5, 7) - 1, +ev.date.slice(8, 10)).getDay());
  const FACETS = [
    { key: 'kind', label: '種類', valueOf: (ev) => ev.kind, options: KINDS.map((k) => [k.key, k.label]) },
    { key: 'month', label: '月', valueOf: monthOf, options: Array.from({ length: 12 }, (_, i) => [String(i + 1), `${i + 1}月`]) },
    { key: 'wday', label: '曜日', valueOf: wdayOf, options: [1, 2, 3, 4, 5, 6, 0].map((w) => [String(w), WEEK[w]]) },
    { key: 'slot', label: '公演回 (1日に複数回あるもの)', valueOf: (ev) => (ev.slot ? String(Math.min(ev.slot, 3)) : undefined),
      options: [['1', '昼・1回目'], ['2', '夜・2回目'], ['3', '3回目〜']] },
    { key: 'pref', label: '都道府県・国', valueOf: (ev) => ev.pref || undefined,
      sort: (a, b) => JP_PREFS.has(b.value) - JP_PREFS.has(a.value) || b.n - a.n || a.value.localeCompare(b.value, 'ja') },
    { key: 'tour', label: '公演・ツアー名', select: true, valueOf: (ev) => ev.tour, text: tourLabel, sort: (a, b) => (a.first < b.first ? -1 : 1) },
    { key: 'venue', label: '会場', select: true, valueOf: (ev) => ev.venue || undefined, sort: (a, b) => a.value.localeCompare(b.value, 'ja') },
    { key: 'date', label: '日付', select: true, valueOf: (ev) => ev.date,
      text: (v) => { const d = fmtDate(v); return `${d.text}(${d.week})`; }, sort: (a, b) => (a.value < b.value ? -1 : 1) },
  ];
  function resetFacets() {
    for (const f of FACETS) ui.f[f.key] = f.select ? '' : new Set();
  }
  resetFacets();
  const facetActive = (f) => (f.select ? ui.f[f.key] !== '' : ui.f[f.key].size > 0);

  /** プルダウン用に、長い正式名称の頭を「蓮ノ空:」のような短い表記にする */
  function tourLabel(tour, ev) {
    const short = tour.replace(/^(ラブライブ!(虹ヶ咲学園スクールアイドル同好会|蓮ノ空女学院スクールアイドルクラブ|スーパースター!!|シリーズ15周年記念公演|シリーズ)|LoveLive! Series 15th Anniversary) ?/, '');
    return short === tour ? tour : `${(SERIES_BY_KEY[ev.series] || SERIES_BY_KEY.other).short}:${short}`;
  }

  /** 検索・「選択済みだけ」 */
  function passSearch(ev) {
    if (ui.only && !ev.custom && !(ev.id in state.picks)) return false;
    const q = ui.query.trim().toLowerCase();
    if (!q) return true;
    const hay = [ev.title, ev.venue, ev.pref, ev.cast, (SERIES_BY_KEY[ev.series] || {}).label].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  }
  /** タブとその下のチップ (検索中・「選択済みだけ」のときは効かない) */
  function passPrimary(ev) {
    if (isBypassed()) return true;
    if (ui.seg === 'cast') {
      if (!isCastEvent(ev)) return false;
      if (ui.castGroup === 'all') return true;
      const names = castNamesOf(ev);
      return ui.castName ? names.includes(ui.castName) : names.some((n) => CAST_GROUP_OF[n] === ui.castGroup);
    }
    if (isCastEvent(ev)) return false;
    return ui.series === 'all' || ev.series === ui.series;
  }
  /** except に指定した条件だけを無視して判定する (その条件の選択肢を数えるため)。
      except が 'primary' のときはタブとチップを無視する */
  function matches(ev, except) {
    if (!passSearch(ev)) return false;
    if (except !== 'primary' && !passPrimary(ev)) return false;
    if (ui.region !== 'all' && (ui.region === 'abroad') !== !!ev.abroad) return false;
    for (const f of FACETS) {
      if (f.key === except || !facetActive(f)) continue;
      const v = f.valueOf(ev);
      if (f.select ? v !== ui.f[f.key] : !ui.f[f.key].has(v)) return false;
    }
    return true;
  }
  function visibleEvents() {
    return allEvents().filter((ev) => matches(ev)).sort(byDate);
  }

  /** パネルの「声優」: 上のタブ・チップと同じ状態 (ui.castName) を名前から直接選べるようにしたもの */
  function castFacetHTML(all) {
    const rows = new Map(); // 名前 → 行キーの集合 (ほかの条件を満たすキャスト個人のイベント)
    for (const ev of all) {
      if (!isCastEvent(ev) || !matches(ev, 'primary')) continue;
      for (const n of castNamesOf(ev)) rows.set(n, (rows.get(n) || new Set()).add(rowOf(ev)));
    }
    const current = castPick();
    const groups = CAST_GROUPS.map((g) => ({
      label: SERIES_BY_KEY[g.key].label,
      names: g.names.filter((n) => rows.has(n) || n === current),
    })).filter((g) => g.names.length);
    return `<label class="field facet">
      <span class="field-label">声優 <small>(キャスト個人・ユニットのイベント)</small></span>
      <select data-castpick>
        <option value="">指定なし(候補 ${rows.size}人)</option>
        ${groups.map((g) => `<optgroup label="${esc(g.label)}">${g.names.map((n) => `
          <option value="${esc(n)}"${n === current ? ' selected' : ''}>${esc(n)}(${rows.has(n) ? rows.get(n).size : 0})</option>`).join('')}</optgroup>`).join('')}
      </select>
    </label>`;
  }
  /** いま名前で絞り込んでいる声優 (検索中などタブが効いていないときは空) */
  const castPick = () => (ui.seg === 'cast' && !isBypassed() ? ui.castName : '');

  function renderMore() {
    const all = allEvents();
    const html = castFacetHTML(all) + FACETS.map((f) => {
      const found = new Map(); // value → { value, n, first, ev }
      for (const ev of all) {
        const v = f.valueOf(ev);
        if (v === undefined || !matches(ev, f.key)) continue;
        const o = found.get(v) || { value: v, rows: new Set(), perfs: 0, first: ev.date, ev };
        o.rows.add(rowOf(ev));
        o.perfs++;
        if (ev.date < o.first) o.first = ev.date;
        found.set(v, o);
      }
      for (const o of found.values()) o.n = o.rows.size; // 件数は一覧の行 (公演) の数
      const selected = (v) => (f.select ? ui.f[f.key] === v : ui.f[f.key].has(v));
      let opts;
      if (f.options) {
        opts = f.options.map(([value, text]) => ({ value, text, n: (found.get(value) || {}).n || 0 }));
      } else {
        const chosen = f.select ? [ui.f[f.key]].filter(Boolean) : [...ui.f[f.key]];
        for (const v of chosen) if (!found.has(v)) found.set(v, { value: v, n: 0, perfs: 0, first: '', ev: all.find((ev) => f.valueOf(ev) === v) || {} });
        opts = [...found.values()].sort(f.sort).map((o) => ({ ...o, text: f.text ? f.text(o.value, o.ev) : o.value }));
      }
      if (f.select) {
        return `<label class="field facet">
          <span class="field-label">${esc(f.label)}</span>
          <select data-facet="${f.key}">
            <option value="">指定なし(候補 ${opts.length}件)</option>
            ${opts.map((o) => `<option value="${esc(o.value)}"${selected(o.value) ? ' selected' : ''}>${esc(o.text)}(${f.key === 'tour' ? `${o.perfs}回` : o.n})</option>`).join('')}
          </select>
        </label>`;
      }
      return `<div class="facet" role="group" aria-label="${esc(f.label)}">
        <span class="field-label">${esc(f.label)}</span>
        <div class="chips chips-facet">
          ${opts.map((o) => `<button type="button" class="chip" data-facet="${f.key}" data-value="${esc(o.value)}" aria-pressed="${selected(o.value)}"${
            !o.n && !selected(o.value) ? ' disabled' : ''}>${esc(o.text)}<small>${o.n}</small></button>`).join('')}
        </div>
      </div>`;
    }).join('');
    const active = FACETS.filter(facetActive).length + (castPick() ? 1 : 0);
    const hits = countRows(all.filter((ev) => matches(ev)));
    // パネルが長いので、いま何件まで絞れているかをパネルの中にも出す
    $('#more-body').innerHTML = html + `<p class="more-result"><span><b>${hits}</b>件の公演が該当</span>${
      active ? '<button type="button" class="linklike" data-clear>くわしい条件をクリア</button>' : ''}</p>`;

    const badge = $('#more-count');
    badge.textContent = active;
    badge.hidden = !active;
    $('#btn-clear').hidden = !active && ui.region === 'all';
  }

  /** keep: 絞り込みが変わっていない再描画 (開いた一覧や行を畳み直さない) */
  function renderCatalog({ keep = false } = {}) {
    if (!keep) { listExpanded = false; openRow = null; }
    const rows = visibleRows();
    const foldable = isCollapsible(rows.length);
    const shown = foldable && !listExpanded ? rows.slice(0, LIST_LIMIT) : rows;
    const box = $('#catalog');
    $('#list-note').textContent = !catalog.length ? ''
      : `${isBypassed() ? 'すべてのイベントから ' : ''}${
        shown.length < rows.length ? `${rows.length}件中 ${shown.length}件を表示中。` : `${rows.length}件を表示中。`}${
        isBypassed() ? '' : '押すと、参加した回と参加のしかたを選べます。'}`;
    if (!rows.length) {
      box.innerHTML = `<div class="card empty"><p class="empty-title">該当するイベントがありません</p>
        <p>条件を変えるか、「リストにないイベントを追加する」から自分で追加できます。</p></div>`;
      return;
    }
    let html = '';
    let cur = 0;
    for (const g of shown) {
      const m = +g.events[0].date.slice(5, 7);
      if (m !== cur) {
        if (cur) html += '</ul>';
        html += `<h2 class="month"><span>${m}月</span></h2><ul class="ev-list">`;
        cur = m;
      }
      html += rowHTML(g);
    }
    box.innerHTML = html + '</ul>' + (foldable ? foldButton('list', listExpanded, rows.length - shown.length) : '');
  }

  /** 「すべて表示する / 折りたたむ」(イベント一覧・まとめ共通) */
  function onFoldClick(e) {
    const btn = e.target.closest('[data-show-all], [data-show-less]');
    if (!btn) return;
    const expand = 'showAll' in btn.dataset;
    if ((btn.dataset.showAll || btn.dataset.showLess) === 'list') {
      listExpanded = expand;
      renderCatalog({ keep: true });
      if (expand) document.querySelectorAll('#catalog .ev')[LIST_LIMIT]?.querySelector('button')?.focus({ preventScroll: true });
      else $('#catalog').scrollIntoView({ block: 'start' });
    } else {
      summaryExpanded = expand;
      if (viewData) $('#shared').innerHTML = summaryHTML(viewData, { shared: true }); else renderPreview();
      if (!expand) $('.sum-list')?.scrollIntoView({ block: 'start' });
    }
  }

  /** 1行だけ描き直す。focusSel はその行の中でフォーカスを戻す先 */
  function refreshRow(key, focusSel) {
    const li = $(`#catalog .ev[data-row="${CSS.escape(key)}"]`);
    if (!li) return;
    const g = visibleRows().find((r) => r.key === key);
    if (!g) { renderCatalog({ keep: true }); return; } // 絞り込みから外れた (「選択済みだけ」で取り消した等)
    const tmp = document.createElement('ul');
    tmp.innerHTML = rowHTML(g);
    li.replaceWith(tmp.firstElementChild);
    if (focusSel) $(`#catalog .ev[data-row="${CSS.escape(key)}"] ${focusSel}`)?.focus();
  }

  /** 行を開く / 閉じる */
  function toggleRow(key) {
    const prev = openRow;
    openRow = prev === key ? null : key;
    draft = { ids: new Set(), form: '' };
    if (openRow) {
      const g = visibleRows().find((r) => r.key === key);
      if (g && g.events.length === 1) draft.ids.add(g.events[0].id); // 1公演だけなら「どの回」は決まっている
    }
    if (prev && prev !== key) refreshRow(prev);
    refreshRow(key, '.ev-main');
    // 開いたパネルが画面下のバーに隠れないようにする
    if (openRow) $(`#catalog .ev[data-row="${CSS.escape(key)}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  /** チェックを押したとき: 選択済みならその公演の参加をまとめて取り消す。未選択なら行を開く */
  function onCheck(key) {
    const custom = state.customs.find((c) => c.uid === key);
    const attended = custom ? [] : (tourEvents.get(key) || []).filter((ev) => ev.id in state.picks);
    if (!custom && !attended.length) { toggleRow(key); return; }
    if (custom) {
      // 自分で入力した内容が消えるので、これだけは確認する
      if (!confirm(`「${custom.title}」を削除します。よろしいですか?`)) return;
      state.customs = state.customs.filter((c) => c !== custom);
    } else {
      for (const ev of attended) delete state.picks[ev.id];
    }
    if (openRow === key) { openRow = null; draft = { ids: new Set(), form: '' }; }
    if (custom) { renderFilters(); renderCatalog({ keep: true }); }
    else refreshRow(key, '[data-check]');
    onChanged();
    toast(custom ? '削除しました' : '参加を取り消しました');
  }

  /** 「どの回」と「参加のしかた」が両方そろったら反映して行を閉じる */
  function commitDraft(key, focusSel) {
    if (!draft.ids.size || !draft.form) { refreshRow(key, focusSel); return; }
    let removedCustom = false;
    for (const id of draft.ids) {
      const custom = state.customs.find((c) => c.uid === id);
      if (custom) {
        if (draft.form === 'x') { state.customs = state.customs.filter((c) => c !== custom); removedCustom = true; }
        else custom.form = draft.form;
      } else if (draft.form === 'x') delete state.picks[id];
      else state.picks[id] = draft.form;
    }
    openRow = null;
    draft = { ids: new Set(), form: '' };
    if (removedCustom) { renderFilters(); renderCatalog({ keep: true }); }
    else refreshRow(key, '.ev-main');
    onChanged();
  }

  function refreshCounts() {
    const n = countOf(state);
    $('#bar-num').textContent = n;
    $('#tab-count').textContent = n;
    $('#btn-share').disabled = n === 0;
  }

  function onChanged() {
    saveState();
    refreshCounts();
    if (!$('#panel-summary').hidden) renderPreview();
  }

  function renderPreview() {
    $('#preview').innerHTML = summaryHTML(state, { shared: false });
  }

  function setTab(name) {
    const isPick = name === 'pick';
    $('#tab-pick').setAttribute('aria-selected', isPick);
    $('#tab-summary').setAttribute('aria-selected', !isPick);
    $('#panel-pick').hidden = !isPick;
    $('#panel-summary').hidden = isPick;
    if (!isPick) renderPreview();
  }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.hidden = true; }, 2200);
  }

  async function openShare() {
    const n = countOf(state);
    if (!n) return;
    const token = await encodeShare(state);
    const url = new URL(sharePath(n), ROOT).href + '#d=' + token;
    const title = `${state.name ? state.name + 'さんは' : ''}${YEAR}年、${n}イベントに参加しました`;
    const text = `${YEAR}年はラブライブ!関連のイベントに ${n} 回参加しました!`;

    $('#share-url').value = url;
    $('#share-og').src = new URL(ogImagePath(n), ROOT).href;
    $('#share-og-title').textContent = `${YEAR}年は${n}イベントに参加しました|${SITE_NAME}`;
    $('#share-og-host').textContent = ROOT.host || 'localhost';
    $('#share-warn').hidden = url.length < 4000;
    $('#link-open').href = url;
    $('#link-x').href = 'https://x.com/intent/post?' + new URLSearchParams({ text, url, hashtags: HASHTAG });

    $('#btn-native').hidden = typeof navigator.share !== 'function';
    card.url = url;
    card.title = title;
    card.text = `${text} #${HASHTAG}`;

    $('#share-dialog').showModal();
    await openCard();
  }

  /* ---------- シェア画像の背景を自分の写真にする ----------
     リンクプレビュー (OGP) の画像は先に作ってあり、人ごとには変えられない。
     写真を選んだときは、同じデザインで背景だけ写真にした画像をブラウザの中で描き、
     保存して投稿に添付できるようにする。選ばなければ今まで通りの画像を見せるだけ。
     写真はこの端末の外には出さない (縮小したものを localStorage に置くだけ)。 */
  const PHOTO_KEY = 'llyear2026:photo';
  const SHAPES = [
    { key: 'wide', label: '横長', w: 1200, h: 630, u: 1 },
    { key: 'square', label: '正方形', w: 1080, h: 1080, u: 1.05 },
    { key: 'tall', label: '縦長', w: 1080, h: 1920, u: 1.2 },
  ];
  const card = { shape: 'wide', dim: 45, ox: 0.5, oy: 0.5, photo: null, url: '', title: '', text: '' };
  const CARD_FONT = '"M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif';

  const loadImage = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

  async function setPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      // 保存できる大きさにするため、長辺 1920px まで縮小する
      const scale = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/jpeg', 0.86);
      card.photo = await loadImage(dataUrl);
      card.ox = 0.5;
      card.oy = 0.5;
      try { localStorage.setItem(PHOTO_KEY, dataUrl); } catch { /* 容量オーバーでも今回の表示には使える */ }
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** 幅に収まるように末尾を「…」で切る */
  function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    const chars = Array.from(text);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
    return chars.join('') + '…';
  }
  function wrapText(ctx, text, maxWidth, maxLines) {
    const lines = [];
    let line = '';
    for (const ch of Array.from(text)) {
      if (ctx.measureText(line + ch).width > maxWidth && line) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      lines[maxLines - 1] = fitText(ctx, lines[maxLines - 1] + '…', maxWidth);
    }
    return lines;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** 画像の一覧用の短い題。「ラブライブ!○○学園スクールアイドル同好会 …」の長い冠を、シリーズの略称に置き換える */
  function cardTitle(it) {
    const m = /^ラブライブ![^\s]*\s+(.{6,})$/.exec(it.title);
    if (!m) return it.title;
    const short = SERIES_BY_KEY[it.series]?.short || '';
    return !short || it.series === 'series' || m[1].includes(short) ? m[1] : `${short} ${m[1]}`;
  }

  /** 写真を背景にして、リンクプレビューの画像と同じ並びで描く。正方形・縦長は、空いた下側に内訳を足す */
  function drawCard() {
    const canvas = $('#shareimg-canvas');
    const shape = SHAPES.find((x) => x.key === card.shape);
    const W = shape.w;
    const H = shape.h;
    const u = shape.u;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const pad = 72 * u;
    const font = (px, weight = 800) => `${weight} ${Math.round(px * u)}px ${CARD_FONT}`;
    const shadow = (on) => { ctx.shadowColor = on ? 'rgba(0, 0, 0, .5)' : 'transparent'; ctx.shadowBlur = on ? 14 * u : 0; };

    // 背景の写真 (全体を覆うように拡大し、選んだ位置で切り抜く) と、文字を読みやすくする暗幕
    const iw = card.photo.naturalWidth;
    const ih = card.photo.naturalHeight;
    const cover = Math.max(W / iw, H / ih);
    ctx.drawImage(card.photo, (W - iw * cover) * card.ox, (H - ih * cover) * card.oy, iw * cover, ih * cover);
    ctx.fillStyle = `rgba(20, 16, 50, ${card.dim / 100})`;
    ctx.fillRect(0, 0, W, H);

    const { items } = resolveItems(state);
    const total = String(items.length);
    ctx.textBaseline = 'alphabetic';

    // 左上のラベル
    ctx.font = font(30);
    const brand = SITE_NAME.replace(String(YEAR), '');
    const bw = ctx.measureText(brand).width;
    const yw = ctx.measureText(String(YEAR)).width;
    ctx.fillStyle = 'rgba(27, 22, 66, .72)';
    roundRect(ctx, pad, 60 * u, bw + yw + 56 * u, 65 * u, 32.5 * u);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(brand, pad + 28 * u, 103 * u);
    ctx.fillStyle = '#ffd93b';
    ctx.fillText(String(YEAR), pad + 28 * u + bw, 103 * u);

    // 右上のハッシュタグ (ラベルと重なる幅なら出さない)
    shadow(true);
    ctx.font = font(26);
    ctx.fillStyle = '#ebe8ff';
    const tag = `#${HASHTAG}`;
    const tagW = ctx.measureText(tag).width;
    if (pad + bw + yw + 56 * u + 30 * u + tagW <= W - pad) ctx.fillText(tag, W - pad - tagW, 102 * u);

    // 見出し
    ctx.fillStyle = '#fff';
    ctx.font = font(44);
    const plain = `${YEAR}年、ラブライブ!関連の`;
    const named = state.name ? `${state.name}さんは${plain}` : plain;
    ctx.fillText(ctx.measureText(named).width <= W - pad * 2 ? named : plain, pad, 192 * u);

    // 件数
    const numPx = total.length >= 4 ? 214 : total.length === 3 ? 236 : 250;
    ctx.font = font(numPx);
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${(-0.03 * numPx * u).toFixed(1)}px`;
    ctx.fillStyle = '#ffd93b';
    ctx.fillText(total, pad - 6 * u, 418 * u);
    const nw = ctx.measureText(total).width;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = '#fff';
    ctx.font = font(78);
    ctx.fillText('イベント', pad + nw + 24 * u, 356 * u);
    ctx.font = font(40);
    ctx.fillStyle = '#ebe8ff';
    ctx.fillText('に参加しました!', pad + nw + 24 * u, 416 * u);
    ctx.fillStyle = '#fff';

    // ここから下は正方形・縦長だけ (横長はリンクプレビューと同じ内容にとどめる)
    let y = 418 * u;
    if (shape.key !== 'wide') {
      const forms = FORMS.map((f) => [f.label, items.filter((it) => it.form === f.key).length]).filter(([, n]) => n);
      const seriesRows = SERIES.map((x) => ({ ...x, n: items.filter((it) => it.series === x.key).length })).filter((x) => x.n);

      y += 92 * u;
      ctx.font = font(32, 700);
      ctx.fillText(fitText(ctx, forms.map(([label, n]) => `${label} ${n}`).join(' ・ '), W - pad * 2), pad, y);

      y += 60 * u;
      ctx.font = font(28, 700);
      let x = pad;
      let rows = 1;
      for (const row of seriesRows) {
        const label = `${row.short} ${row.n}`;
        const w = 36 * u + ctx.measureText(label).width + 30 * u;
        if (x + w > W - pad && x > pad) {
          if (rows === 3) break;
          rows++;
          x = pad;
          y += 48 * u;
        }
        shadow(false);
        ctx.fillStyle = row.color;
        ctx.beginPath();
        ctx.arc(x + 12 * u, y - 10 * u, 12 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2 * u;
        ctx.strokeStyle = 'rgba(255, 255, 255, .9)';
        ctx.stroke();
        shadow(true);
        ctx.fillStyle = '#fff';
        ctx.fillText(label, x + 34 * u, y);
        x += w;
      }

      if (state.comment) {
        y += 84 * u;
        ctx.font = font(32, 700);
        for (const line of wrapText(ctx, state.comment, W - pad * 2, 2)) {
          ctx.fillText(line, pad, y);
          y += 48 * u;
        }
        y -= 48 * u;
      }
    }

    // 参加したイベントの一覧 (縦長だけ)
    if (shape.key === 'tall') {
      y += 100 * u;
      ctx.font = font(26, 700);
      const lineH = 48 * u;
      const maxLines = Math.max(0, Math.floor((H - 110 * u - y) / lineH) + 1);
      const shown = items.length > maxLines ? items.slice(0, Math.max(0, maxLines - 1)) : items;
      for (const it of shown) {
        ctx.fillText(fitText(ctx, `${fmtDate(it.date).text}  ${cardTitle(it)}`, W - pad * 2), pad, y);
        y += lineH;
      }
      if (shown.length < items.length) ctx.fillText(`ほか ${items.length - shown.length}件`, pad, y);
    }

    // 右下にサイトの場所
    const site = (ROOT.host + ROOT.pathname).replace(/\/$/, '');
    if (site) {
      ctx.font = font(22, 700);
      ctx.fillStyle = 'rgba(255, 255, 255, .88)';
      ctx.fillText(site, W - pad - ctx.measureText(site).width, H - 40 * u);
    }
    shadow(false);
  }

  /** 写真があるかどうかで、プレビューと操作の見せ方を切り替える */
  function renderCard() {
    const has = !!card.photo;
    $('#share-og').hidden = has;
    $('#share-og-text').hidden = has;
    $('#shareimg-canvas').hidden = !has;
    $('#share-lead').textContent = has
      ? 'この画像を付けてポストできます。URL を貼ると自動で出るカードには写真を入れられないので、画像として投稿に添付します。'
      : 'SNS に貼ると、こんなプレビューが表示されます。';
    $('#shareimg-pick-label').textContent = has ? '写真を変える' : '背景を自分の写真にする';
    $('#shareimg-clear').hidden = !has;
    $('#shareimg-opts').hidden = !has;
    // 写真があるときは、ポスト・共有のボタンが画像も一緒に渡す
    $('#link-x').textContent = has && CAN_COPY_IMAGE ? '画像をコピーして X にポストする' : 'X にポストする';
    const hint = $('#share-x-hint');
    hint.hidden = !has;
    hint.textContent = CAN_COPY_IMAGE ? X_HINT : X_HINT_SAVE;
    $('#btn-native').textContent = has && canShareImage() ? '画像つきでほかのアプリに共有' : 'ほかのアプリで共有';
    if (!has) return;
    $('#shareimg-shape').innerHTML = SHAPES.map((x) => `
      <button type="button" data-shape="${x.key}" aria-pressed="${card.shape === x.key}">${x.label}</button>`).join('');
    $('#shareimg-dim').value = card.dim;
    drawCard();
  }

  async function openCard() {
    if (!card.photo) {
      try {
        const saved = localStorage.getItem(PHOTO_KEY);
        if (saved) card.photo = await loadImage(saved);
      } catch { /* 保存した写真が読めなくても続行 */ }
    }
    // 文字のフォントを先に読み込んでから描く (読めなければ端末のフォントで描く)
    if (card.photo) {
      try { await document.fonts.load(`800 40px ${CARD_FONT}`, `${SITE_NAME}年、関連のイベントに参加しました0123456789`); } catch { /* 続行 */ }
    }
    renderCard();
  }

  const cardBlob = (type = 'image/jpeg') => new Promise((resolve) => {
    $('#shareimg-canvas').toBlob((blob) => resolve(blob), type, 0.92);
  });
  const X_HINT = 'X の投稿画面が開いたら、入力欄で貼り付け(Ctrl+V / ⌘V、スマホは長押し→ペースト)をすると画像が付きます。';
  const X_HINT_SAVE = '画像を自動で渡せませんでした。「画像を保存する」で保存して、投稿に添付してください。';
  /** 画像をクリップボードに入れられるブラウザか (入れられれば、X の投稿画面で貼り付けて添付できる) */
  const CAN_COPY_IMAGE = typeof ClipboardItem === 'function' && typeof navigator.clipboard?.write === 'function';
  /** 共有シートに画像ファイルを渡せる端末か (主にスマホ) */
  const canShareImage = () => typeof navigator.canShare === 'function' && typeof File === 'function'
    && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] });

  function initCard() {
    $('#shareimg-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        await setPhoto(file);
        await document.fonts.load(`800 40px ${CARD_FONT}`, `${SITE_NAME}年、関連のイベントに参加しました0123456789`).catch(() => {});
      } catch {
        toast('この写真は読み込めませんでした');
        return;
      }
      renderCard();
    });
    $('#shareimg-clear').addEventListener('click', () => {
      card.photo = null;
      card.shape = 'wide';
      try { localStorage.removeItem(PHOTO_KEY); } catch { /* 続行 */ }
      renderCard();
      $('#shareimg-file').focus();
    });
    $('#shareimg-shape').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-shape]');
      if (!btn) return;
      card.shape = btn.dataset.shape;
      renderCard();
      $(`#shareimg-shape [data-shape="${card.shape}"]`)?.focus();
    });
    $('#shareimg-dim').addEventListener('input', (e) => { card.dim = +e.target.value; drawCard(); });

    // ドラッグで写真の見える位置を動かす
    const canvas = $('#shareimg-canvas');
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (!card.photo) return;
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || !card.photo) return;
      const k = canvas.width / canvas.getBoundingClientRect().width;
      const cover = Math.max(canvas.width / card.photo.naturalWidth, canvas.height / card.photo.naturalHeight);
      const slackX = canvas.width - card.photo.naturalWidth * cover;   // 0 以下
      const slackY = canvas.height - card.photo.naturalHeight * cover;
      if (slackX < -1) card.ox = Math.min(1, Math.max(0, card.ox + ((e.clientX - drag.x) * k) / slackX));
      if (slackY < -1) card.oy = Math.min(1, Math.max(0, card.oy + ((e.clientY - drag.y) * k) / slackY));
      drag = { x: e.clientX, y: e.clientY };
      drawCard();
    });
    const endDrag = () => { drag = null; canvas.classList.remove('is-dragging'); };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    $('#shareimg-save').addEventListener('click', async () => {
      const blob = await cardBlob();
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `lovelive${YEAR}.jpg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast('画像を保存しました');
    });

    // ほかのアプリで共有: 写真があり、端末が対応していれば画像も一緒に渡す
    $('#btn-native').addEventListener('click', async () => {
      const data = { title: card.title, text: card.text, url: card.url };
      if (card.photo && canShareImage()) {
        const blob = await cardBlob();
        if (blob) data.files = [new File([blob], `lovelive${YEAR}.jpg`, { type: blob.type })];
      }
      navigator.share(data).catch(() => {});
    });

    // X にポスト: 投稿画面には画像を直接渡せないので、写真があるときは先に画像をコピーしておき、
    // 開いた投稿画面で貼り付けてもらう。コピーできなければ、そのまま投稿画面を開く
    $('#link-x').addEventListener('click', async (e) => {
      if (!card.photo || !CAN_COPY_IMAGE) return;
      e.preventDefault();
      const href = e.currentTarget.href;
      let copied = false;
      try {
        const blob = await cardBlob('image/png');
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        copied = true;
      } catch { /* 権限がない・非対応の形式など。投稿画面は開く */ }
      // 投稿画面から戻ってきたときにも読めるよう、ボタンの下の説明に結果を残す
      $('#share-x-hint').textContent = copied ? `画像をコピーしました。${X_HINT}` : X_HINT_SAVE;
      const win = window.open(href, '_blank');
      if (win) win.opener = null;
      else location.href = href; // ポップアップが止められたら、このタブで開く
    });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const input = $('#share-url');
      input.focus();
      input.select();
      document.execCommand('copy');
    }
    toast('URL をコピーしました');
  }

  function initEdit() {
    loadState();
    // カタログから消えたIDは掃除しておく(カタログが読めなかったときは触らない)
    if (catalog.length) {
      for (const id of Object.keys(state.picks)) if (!catalogById.has(id)) delete state.picks[id];
    }

    $('#f-name').value = state.name;
    $('#f-comment').value = state.comment;
    $('#f-name').addEventListener('input', (e) => { state.name = clip(e.target.value, 20); onChanged(); });
    $('#f-comment').addEventListener('input', (e) => { state.comment = clip(e.target.value, 80); onChanged(); });

    const form = $('#add-form');
    form.elements.series.innerHTML = SERIES.map((s) => `<option value="${s.key}">${esc(s.label)}</option>`).join('');
    form.elements.series.value = 'cast';
    form.elements.form.innerHTML = FORMS.map((f) => `<option value="${f.key}">${f.label}</option>`).join('');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (state.customs.length >= MAX_CUSTOM) { toast(`自分で追加できるのは${MAX_CUSTOM}件までです`); return; }
      const fd = new FormData(form);
      const date = String(fd.get('date'));
      const title = clip(fd.get('title'), 80);
      if (!isValidDate(date)) { toast(`${YEAR}年の日付を入力してください`); return; }
      if (!title) return;
      state.customs.push({
        uid: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        date, title,
        series: SERIES_BY_KEY[fd.get('series')] ? fd.get('series') : 'other',
        venue: clip(fd.get('venue'), 40),
        form: FORM_BY_KEY[fd.get('form')] ? fd.get('form') : 'g',
        abroad: fd.get('region') === 'abroad',
      });
      form.elements.title.value = '';
      form.elements.venue.value = '';
      // 追加したイベントが見える側に切り替える
      ui.seg = fd.get('series') === 'cast' ? 'cast' : 'series';
      ui.series = 'all';
      ui.castGroup = 'all';
      ui.castName = '';
      ui.region = 'all';
      resetFacets();
      renderFilters();
      listExpanded = true; // 追加したイベントが畳まれて見えなくならないように
      renderCatalog({ keep: true });
      $(`#catalog .ev[data-row="${CSS.escape(state.customs[state.customs.length - 1].uid)}"]`)?.scrollIntoView({ block: 'center' });
      onChanged();
      toast('追加しました');
    });

    $('#filters').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-seg], [data-series], [data-cgroup], [data-cname], [data-region]');
      if (!btn) return;
      const d = btn.dataset;
      if ('region' in d) { // 開催地は検索や「選択済みだけ」と併用できる
        ui.region = d.region;
        renderFilters();
        renderCatalog();
        $(`#region-seg [data-region="${ui.region}"]`)?.focus();
        return;
      }
      if ('seg' in d) ui.seg = d.seg;
      // 選択中のチップをもう一度押すと「すべて」(キャスト名は「全員」) に戻る
      else if ('series' in d) ui.series = d.series === ui.series ? 'all' : d.series;
      else if ('cgroup' in d) { ui.castGroup = d.cgroup === ui.castGroup ? 'all' : d.cgroup; ui.castName = ''; }
      else ui.castName = d.cname === ui.castName ? '' : d.cname;
      // チップを押したら、検索や「選択済みだけ」は解除してその絞り込みを見せる
      if (isBypassed()) {
        ui.query = '';
        ui.only = false;
        $('#f-search').value = '';
        $('#f-only').checked = false;
      }
      renderFilters();
      renderCatalog();
    });
    $('#f-search').addEventListener('input', (e) => { ui.query = e.target.value; renderFilters(); renderCatalog(); });
    $('#f-only').addEventListener('change', (e) => { ui.only = e.target.checked; renderFilters(); renderCatalog(); });

    const applyFacets = (focusSel) => {
      renderFilters();
      renderCatalog();
      if (focusSel) $(focusSel)?.focus();
    };
    $('#more-body').addEventListener('click', (e) => {
      if (e.target.closest('[data-clear]')) {
        resetFacets();
        ui.castName = '';
        applyFacets('#more-box summary');
        return;
      }
      const btn = e.target.closest('button[data-facet]');
      if (!btn) return;
      const { facet, value } = btn.dataset;
      const set = ui.f[facet];
      if (set.has(value)) set.delete(value); else set.add(value);
      applyFacets(`#more-body button[data-facet="${facet}"][data-value="${CSS.escape(value)}"]`);
    });
    $('#more-body').addEventListener('change', (e) => {
      const cast = e.target.closest('select[data-castpick]');
      if (cast) {
        // 名前を選んだら「キャスト個人のイベント」側に切り替えて、その人だけにする
        if (cast.value) {
          ui.seg = 'cast';
          ui.castGroup = CAST_GROUP_OF[cast.value];
          ui.castName = cast.value;
          if (isBypassed()) {
            ui.query = '';
            ui.only = false;
            $('#f-search').value = '';
            $('#f-only').checked = false;
          }
        } else {
          ui.castName = '';
        }
        applyFacets('#more-body select[data-castpick]');
        return;
      }
      const sel = e.target.closest('select[data-facet]');
      if (!sel) return;
      ui.f[sel.dataset.facet] = sel.value;
      applyFacets(`#more-body select[data-facet="${sel.dataset.facet}"]`);
    });
    $('#btn-clear').addEventListener('click', () => {
      resetFacets();
      ui.castName = '';
      ui.region = 'all';
      applyFacets();
    });

    const box = $('#catalog');
    box.addEventListener('click', (e) => {
      const li = e.target.closest('.ev');
      if (!li) return;
      const key = li.dataset.row;
      const perf = e.target.closest('[data-perf]');
      const form = e.target.closest('[data-pickform]');
      if (perf) {
        const id = perf.dataset.perf;
        if (draft.ids.has(id)) draft.ids.delete(id); else draft.ids.add(id);
        commitDraft(key, `[data-perf="${CSS.escape(id)}"]`);
      } else if (form) {
        draft.form = form.dataset.pickform;
        commitDraft(key, `[data-pickform="${form.dataset.pickform}"]`);
      } else if (e.target.closest('[data-check]')) {
        onCheck(key);
      } else if (e.target.closest('[data-open]')) {
        toggleRow(key);
      }
    });

    $('#tab-pick').addEventListener('click', () => setTab('pick'));
    $('#tab-summary').addEventListener('click', () => setTab('summary'));
    $('#btn-share').addEventListener('click', openShare);
    initCard();
    $('#btn-copy').addEventListener('click', () => copyText($('#share-url').value));
    $('#share-url').addEventListener('focus', (e) => e.target.select());
    $('#share-dialog').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
    $('#btn-reset').addEventListener('click', () => {
      if (!confirm('入力した内容をすべて消去します。よろしいですか?')) return;
      applyData({});
      $('#f-name').value = '';
      $('#f-comment').value = '';
      renderFilters();
      renderCatalog();
      onChanged();
    });

    renderFilters();
    renderCatalog();
    refreshCounts();
    $('#edit').hidden = false;
  }

  /* ---------- 閲覧モード ---------- */

  async function initView(token) {
    $('#link-make').href = ROOT.href;
    let data;
    try {
      data = await decodeShare(token);
    } catch {
      $('#shared').innerHTML = `<div class="card empty"><p class="empty-title">まとめを読み込めませんでした</p>
        <p>URL が途中で切れているか、お使いのブラウザが対応していない可能性があります。</p></div>`;
      $('#btn-import').hidden = true;
      $('#view').hidden = false;
      return;
    }
    const n = countOf(data);
    document.title = `${data.name ? data.name + 'さんの' : ''}${YEAR}年 参加イベントまとめ(${n}件)|${SITE_NAME}`;
    viewData = data;
    $('#shared').innerHTML = summaryHTML(data, { shared: true });
    $('#btn-import').addEventListener('click', () => {
      let has = false;
      try { has = countOf(sanitize(JSON.parse(localStorage.getItem(STORE_KEY) || 'null'))) > 0; } catch { /* なし */ }
      if (has && !confirm('この端末で作成中のリストを、このまとめの内容で置き換えます。よろしいですか?')) return;
      try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch { /* 保存できない場合もトップへ */ }
      location.href = ROOT.href;
    });
    $('#view').hidden = false;
  }

  /* ---------- 起動 ---------- */

  async function boot() {
    try {
      const res = await fetch(new URL(`data/events-${YEAR}.json`, ROOT));
      if (res.ok) catalog = (await res.json()).events || [];
    } catch { /* カタログなしでも手入力で使える */ }
    const rowKeys = new Map(); // 公演 (ツアー) 名 → 行キー
    for (const ev of catalog) {
      ev.abroad = !!ev.pref && !JP_PREFS.has(ev.pref);
      if (!ev.tour) ev.tour = ev.title;
      if (!rowKeys.has(ev.tour)) rowKeys.set(ev.tour, `t${rowKeys.size}`);
      ev.row = rowKeys.get(ev.tour);
      ev.label = ev.title.startsWith(ev.tour) ? ev.title.slice(ev.tour.length).trim() : ev.title;
      tourEvents.set(ev.row, [...(tourEvents.get(ev.row) || []), ev]);
    }
    catalogById = new Map(catalog.map((ev) => [ev.id, ev]));

    const token = shareToken();
    if (token) {
      await initView(token);
    } else if (location.pathname.replace(/index\.html$/, '') !== ROOT.pathname) {
      location.replace(ROOT.href); // 共有用ページにデータなしで来たらトップへ
    } else {
      initEdit();
    }
  }

  document.addEventListener('click', onFoldClick);
  window.addEventListener('hashchange', () => location.reload());
  boot();
})();
