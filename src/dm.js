/* DeepMem English v2. One codebase, two modes:
   site    - deployed on deepmem.net: real URLs, course data from /dm-data/*.json, recorded audio
   preview - single page with #hash routes and embedded data (claude.ai artifact)
   Progress is stored in the original site's localStorage keys and format, so old and new pages share it. */
(function (root) {
'use strict';
const OFF = [1, 3, 5, 9, 15];
const COURSES = [
  { id: '100', key: 'tenlines-beginners-100-v1', count: 100, name: '初学英语100句', lv: '零基础', short: 'A1', unit: '句', dir: '/100/', desc: '从日常句子开始，理解词汇和语法，练习独立默写。', meta: '100 句，分 10 组' },
  { id: 'short-video', key: 'deepmem-short-video-v1', count: 72, name: '如何运营短视频', lv: 'B1', short: 'B1', unit: '段', dir: '/short-video/', desc: '用短视频运营主题练习阅读，在完整语境中理解英语。', meta: '10 章 72 段' },
  { id: 'b2', key: 'deepmem-b2-entry-v1', count: 119, name: '一天开启人生改变', lv: 'B2 入门', short: 'B2', unit: '段', dir: '/b2/', desc: '通过习惯、身份认同与行动的主题，逐段精读和默写。', meta: '8 章 119 段' }
];
const CMAP = Object.fromEntries(COURSES.map(c => [c.id, c]));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pad3 = n => String(n).padStart(3, '0');
const LOGO = '<svg width="40" height="40" viewBox="0 0 1024 1024" aria-hidden="true"><path transform="translate(69.25 -144.25) scale(17.5)" fill="currentColor" fill-rule="evenodd" d="M12 16 H33 C41.8 16 45.9 20.1 44.4 29.8 L42.3 43 C40.7 53.3 36.1 59 28.7 59 H6 Z M31.2 24.8 L19.5 36.2 H26 L19.8 49.1 L32.7 36.8 H26.1 Z"/></svg>';
const ICO = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  courses: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  review: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/><path d="M12 8v4l3 2"/>',
  words: '<path d="M4 5h9l-4 14"/><path d="M14 13l6 6M20 13l-6 6"/>',
  method: '<path d="M4 19h16M7 15l4-9 3 6 2-3 3 6"/>',
  spk: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'
};
const svg = (k, s = 20) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[k] + '</svg>';
const NAV = [['home', '学习台'], ['courses', '课程'], ['review', '今日复习'], ['words', '错词本'], ['method', '学习法']];

function makeLink(mode, routes) {
  return function link(view, cid, i) {
    if (mode === 'preview') {
      if (view === 'lesson') return '#l-' + cid + '-' + i;
      if (view === 'dir') return '#d-' + cid;
      return '#' + view;
    }
    if (view === 'lesson') return (routes && routes[cid] && routes[cid][i]) || (cid === '100' ? '/100/' + pad3(i + 1) : CMAP[cid].dir);
    if (view === 'dir') return CMAP[cid].dir;
    return view === 'home' ? '/' : '/' + view;
  };
}
function navHTML(link, cur, due) {
  return NAV.map(([k, t]) => '<a href="' + link(k) + '"' + (cur === k ? ' class="on" aria-current="page"' : '') + '><span class="ni">' + svg(k) + (k === 'review' && due ? '<span class="badge" aria-label="' + due + ' 条到期">' + due + '</span>' : '') + '</span><span class="nt">' + t + '</span>' + (k === 'review' && due ? '<span class="badge bd2" aria-hidden="true">' + due + '</span>' : '') + '</a>').join('');
}
function headerHTML(link, cur) {
  return '<a class="skip" href="#app">跳到正文</a><header class="top"><div class="bar"><a class="logo" href="' + link('home') + '" aria-label="DeepMem English 学习台">' + LOGO + '<span><b>DeepMem English</b><small>听懂、写对、记牢</small></span></a><nav class="main" id="nav" aria-label="主导航">' + navHTML(link, cur, 0) + '</nav><button class="icon" id="openSet" aria-label="学习设置" aria-haspopup="dialog">' + svg('gear', 22) + '</button></div></header>';
}
function footerHTML(link) {
  return '<footer class="band foot"><div class="wrap cols"><div><p style="font-weight:700;font-size:1.2rem">DeepMem English</p><p style="opacity:.88;margin-top:6px;max-width:34em">听懂、写对、记牢。学习记录保存在这个浏览器里。</p></div><div><p style="font-weight:650;margin-bottom:6px">课程</p>' + COURSES.map(c => '<a href="' + link('dir', c.id) + '">' + esc(c.name) + '（' + c.lv + '）</a>').join('') + '</div><div><p style="font-weight:650;margin-bottom:6px">学习</p><a href="' + link('review') + '">今日复习</a><a href="' + link('words') + '">错词本</a><a href="' + link('method') + '">学习法</a><a href="' + link('courses') + '">全部课程</a></div></div></footer><nav class="tabs" id="tabs" aria-label="底部导航">' + navHTML(link, '', 0) + '</nav>';
}
function label(d, it) {
  const m = /第\s*(\d+)\s*章\s*·?\s*第\s*(\d+)\s*段/.exec(it.tag || '');
  if (m) return '第 ' + m[1] + ' 章第 ' + m[2] + ' 段';
  return '第 ' + (it.i + 1) + ' ' + (d.unit || '句');
}
function shortNo(d, it) { const m = /第\s*(\d+)\s*章\s*·?\s*第\s*(\d+)\s*段/.exec(it.tag || ''); return m ? m[1] + '-' + m[2] : String(it.i + 1); }

const core = { COURSES, CMAP, esc, LOGO, svg, makeLink, headerHTML, footerHTML, navHTML, label, shortNo, pad3 };
if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

/* ---------------- browser runtime ---------------- */
const CFG = root.DM_CONFIG || {};
const MODE = CFG.mode || 'site';
const ROUTES = CFG.routes || root.DM_ROUTES || {};
const link = makeLink(MODE, ROUTES);
const $ = s => document.querySelector(s);
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { toast('浏览器不允许保存记录，进度只在本页有效'); return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const day = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
const dDate = n => { const u = new Date(n * 86400000); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };
const md = n => { const d = dDate(n); return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'; };
const WD = '日一二三四五六';
function clean(raw, count, strict) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('进度格式不正确');
  const valid = i => Number.isInteger(i) && i >= 0 && i < count;
  if (strict && (!valid(raw.index) || !Array.isArray(raw.mastered) || raw.mastered.some(i => !valid(i)))) throw Error('课程编号或掌握记录无效');
  const s = { index: valid(raw.index) ? raw.index : 0, mastered: [...new Set((Array.isArray(raw.mastered) ? raw.mastered : []).filter(valid))], drafts: {}, reviews: {} };
  for (const [k, v] of Object.entries(raw.drafts || {})) if (valid(Number(k)) && typeof v === 'string' && v.length <= 20000) s.drafts[k] = v;
  for (const [k, v] of Object.entries(raw.reviews || {})) {
    if (!valid(Number(k)) || !v || typeof v !== 'object') { if (strict) throw Error('复习记录无效'); continue; }
    if (v.legacy === true) { s.reviews[k] = { legacy: true }; continue; }
    if (Number.isInteger(v.start) && v.start >= 0 && v.start <= day() && Number.isInteger(v.stage) && v.stage >= 0 && v.stage <= 5 && Number.isInteger(v.last) && v.last >= v.start && v.last <= day()) s.reviews[k] = { start: v.start, stage: v.stage, last: v.last };
    else if (strict) throw Error('复习日期无效');
  }
  for (const i of s.mastered) if (!s.reviews[i]) s.reviews[i] = { legacy: true };
  return s;
}
const P = {};
const loadAll = () => COURSES.forEach(c => { try { P[c.id] = clean(JSON.parse(LS.get(c.key)) || {}, c.count); } catch (e) { P[c.id] = clean({}, c.count); } });
const saveP = cid => LS.set(CMAP[cid].key, JSON.stringify(P[cid]));
const XKEY = 'deepmem-v2';
let X;
function loadX() {
  let x = {}; try { x = JSON.parse(LS.get(XKEY)) || {}; } catch (e) {}
  X = { goal: [1, 3, 5, 10].includes(x.goal) ? x.goal : 3, rate: [0.65, 0.85, 1, 1.2].includes(x.rate) ? x.rate : 1, days: Array.isArray(x.days) ? x.days.filter(Number.isInteger).slice(-400) : [], words: x.words && typeof x.words === 'object' ? x.words : {}, started: !!x.started, remind: /^\d\d:\d\d$/.test(x.remind || '') ? x.remind : '20:00', learned: Array.isArray(x.learned) ? x.learned.filter(v => Array.isArray(v) && v[0] >= day() - 30) : [], offline: x.offline && typeof x.offline === 'object' ? x.offline : {} };
}
const saveX = () => LS.set(XKEY, JSON.stringify(X));
loadAll(); loadX();
window.addEventListener('storage', () => { loadAll(); loadX(); });

const due = (r, t = day()) => !!r && (r.legacy === true || (r.stage < 5 && t >= Math.max(r.start + OFF[r.stage], r.last + 1)));
const nextDue = r => !r ? null : r.legacy ? day() : r.stage >= 5 ? null : Math.max(r.start + OFF[r.stage], r.last + 1);
const avail = cid => MODE === 'preview' ? CFG.data[cid].items.map(x => x.i) : [...Array(CMAP[cid].count).keys()];
const queue = () => COURSES.flatMap(c => Object.entries(P[c.id].reviews).filter(([i, r]) => due(r) && avail(c.id).includes(Number(i))).map(([i]) => ({ cid: c.id, i: Number(i) })));
const isM = (cid, i) => P[cid].mastered.includes(i);
const status = (cid, i) => { const r = P[cid].reviews[i]; if (isM(cid, i)) return due(r) ? 'd' : 'm'; return P[cid].drafts[i] ? 'l' : 'n'; };
const SL = { n: '未学', l: '练习中', m: '已掌握', d: '待复习' };
const masteredN = cid => P[cid].mastered.filter(i => avail(cid).includes(i)).length;
const learnedToday = () => (X.learned || []).filter(x => x[0] === day()).length;
function logDay() { const t = day(); if (!X.days.includes(t)) { X.days.push(t); saveX(); } }
function streak() {
  const set = new Set(X.days);
  COURSES.forEach(c => Object.values(P[c.id].reviews).forEach(r => { if (!r.legacy) { set.add(r.start); set.add(r.last); } }));
  let n = 0, d = day(); if (!set.has(d)) d--;
  while (set.has(d)) { n++; d--; }
  return n;
}
function lastCourse() { try { const v = JSON.parse(LS.get('deepmem-last-course') || 'null'); if (v && CMAP[v.course]) return v.course; } catch (e) {} return '100'; }
function setLast(cid, i) { LS.set('deepmem-last-course', JSON.stringify({ course: cid, index: i, url: link('lesson', cid, i) })); if (!X.started) { X.started = true; saveX(); } }
function nextIndex(cid) { const s = P[cid], a = avail(cid); return a.find(i => i >= s.index && !isM(cid, i)) ?? a.find(i => !isM(cid, i)) ?? null; }

/* ---------- data and audio ---------- */
const DATA = {};
const asset = p => (CFG.base || '/') + p + (CFG.ver ? '?v=' + CFG.ver : '');
async function data(cid, full) {
  if (DATA[cid] && !(full && DATA[cid].partial)) return DATA[cid];
  let d;
  if (!full && !DATA[cid] && CFG.seed && CFG.seed.cid === cid) d = { id: cid, unit: CFG.seed.unit, groups: CFG.seed.groups, items: [CFG.seed.item], partial: true };
  else if (MODE === 'preview') d = CFG.data[cid];
  else { const r = await fetch(asset('dm-data/' + cid + '.json')); if (!r.ok) throw Error('课程数据读取失败（' + r.status + '）'); d = await r.json(); }
  d.by = {}; d.items.forEach(it => { d.by[it.i] = it; });
  return (DATA[cid] = d);
}
const AU = { el: null, maps: {}, words: {}, btn: null };
function warmAudio(cid) {
  if (MODE !== 'site' || AU.maps[cid]) return;
  AU.maps[cid] = {}; AU.words[cid] = {};
  const get = (n, into) => fetch(asset('dm-data/' + cid + '-' + n + '.json')).then(r => r.ok ? r.json() : {}).then(m => { into[cid] = m; }).catch(() => {});
  const go = () => { get('audio', AU.maps); get('words', AU.words); };
  if (root.requestIdleCallback) root.requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
}
let voices = [];
const lv = () => { try { voices = speechSynthesis.getVoices(); } catch (e) {} };
lv(); try { speechSynthesis.onvoiceschanged = lv; } catch (e) {}
function stopAudio() { try { if (AU.el) AU.el.pause(); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} if (AU.btn) AU.btn.classList.remove('playing'); AU.btn = null; }
function tts(text) {
  if (!('speechSynthesis' in root)) { toast('这个浏览器不能朗读，请换用 Safari、Chrome 或 Edge'); return; }
  try {
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US';
    const en = voices.filter(v => /^en[-_]US/i.test(v.lang));
    const v = en.find(v => /jenny|aria|samantha|female|zira/i.test(v.name)) || en[0];
    if (v) u.voice = v; else if (!voices.length) toast('没有找到英语语音，朗读可能不准确');
    u.rate = X.rate; speechSynthesis.speak(u);
  } catch (e) { toast('朗读没有启动，请再点一次'); }
}
function play(text, cid, opt) {
  opt = opt || {};
  stopAudio();
  let url = null;
  if (opt.word) {
    const m = AU.words[cid] || {};
    let k = text.replace(/’/g, "'").toLowerCase();
    if (k === 'lives') k = (/daily lives/i.test(opt.ctx || '') || cid === 'short-video') ? 'lives@noun' : 'lives@verb';
    url = m[k] || m[k + '@noun'] || m[k + '@verb'] || (AU.maps[cid] || {})[text] || null;
  } else url = (AU.maps[cid] || {})[text] || null;
  if (opt.btn) { AU.btn = opt.btn; opt.btn.classList.add('playing'); }
  if (url) {
    const a = new Audio(/^(data:|https?:|\/)/.test(url) ? url : (CFG.base || '/') + url);
    a.playbackRate = X.rate; AU.el = a;
    a.onended = () => { if (AU.btn) AU.btn.classList.remove('playing'); };
    a.play().catch(() => tts(text));
    return;
  }
  tts(text);
  if (opt.btn) setTimeout(() => opt.btn.classList.remove('playing'), 1200);
}

/* ---------- text helpers ---------- */
const toks = s => (String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').match(/[A-Za-z]+(?:'[A-Za-z]+)*|[^\s]/g) || []);
const noSpBefore = t => /^[.,!?;:'")\]\-]/.test(t);
const noSpAfter = t => /^[("\[\-]$/.test(t);
function diff(a, b) {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { out.push(['e', a[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) { out.push(['x', a[i++]]); } else { out.push(['i', b[j++]]); } }
  while (i < n) out.push(['x', a[i++]]); while (j < m) out.push(['i', b[j++]]);
  return out;
}
const runs = d => d.filter((x, k) => x[0] !== 'e' && (k === 0 || d[k - 1][0] === 'e')).length;
const diffHTML = d => d.map(([k, t], i) => (i && !noSpBefore(t) && !noSpAfter(d[i - 1][1]) ? ' ' : '') + (k === 'e' ? esc(t) : k === 'x' ? '<s>' + esc(t) + '</s>' : '<u>' + esc(t) + '</u>')).join('');
const hintOf = en => toks(en).map((t, i, a) => (i && !noSpBefore(t) && !noSpAfter(a[i - 1]) ? ' ' : '') + (/^[A-Za-z]/.test(t) ? t[0] + '_'.repeat(t.length - 1) : t)).join('');
function wordsHTML(en, marks) {
  en = String(en);
  const lo = en.toLowerCase(), on = new Array(en.length).fill(false);
  (marks || []).forEach(p => { const k = lo.indexOf(String(p).toLowerCase()); if (k >= 0 && p) for (let j = k; j < k + p.length; j++) on[j] = true; });
  let pos = 0, open = false, out = '';
  for (const ch of en.split(/(\s+)/)) {
    const st = pos; pos += ch.length;
    if (!ch) continue;
    const m = ch.match(/^([^A-Za-z]*)([A-Za-z][A-Za-z'’-]*)(.*)$/);
    const ls = m ? st + m[1].length : st, le = m ? ls + m[2].length - 1 : pos - 1;
    const inside = on[ls] && on[le];
    if (inside && !open) { out += '<mark class="hl">'; open = true; }
    if (!inside && open) { out += '</mark>'; open = false; }
    out += m ? esc(m[1]) + '<button class="w" data-w="' + esc(m[2]) + '">' + esc(m[2]) + '</button>' + esc(m[3]) : esc(ch);
  }
  return out + (open ? '</mark>' : '');
}
const STOP = new Set(['a', 'an', 'the', 'to', 'of', 'and', 'or', 'in', 'on', 'at', 'is', 'are', 'am', 'i', 'it', 'be', 'do', 'he', 'she', 'we', 'you', 'my', 'so']);
function collectWords(d, cid, i) {
  let n = 0;
  d.filter(x => x[0] === 'i' && /^[A-Za-z]/.test(x[1])).forEach(([, t]) => {
    const k = t.toLowerCase(); if (t.length < 2 || STOP.has(k)) return;
    const w = X.words[k] || { w: t, n: 0, ok: 0, done: false };
    w.n++; w.ok = 0; w.done = false; w.last = day(); w.src = [cid, i]; X.words[k] = w; n++;
  });
  if (n) saveX();
  return n;
}

/* ---------- small UI helpers ---------- */
let tt;
function toast(m) { const e = $('#toast'); if (!e) return; e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); }
const meter = (m, n) => '<div class="meter" role="img" aria-label="已掌握 ' + m + ' / ' + n + '"><i style="width:' + (n ? m / n * 100 : 0) + '%"></i></div>';
const isPrev = MODE === 'preview';
const cnt = c => isPrev ? CFG.data[c.id].items.length : c.count;
const prevNote = c => isPrev ? '（预览收录 ' + CFG.data[c.id].items.length + ' ' + c.unit + '）' : '';

/* ---------- views ---------- */
function ribbon() {
  const t = day(), cntD = {}, by = {};
  COURSES.forEach(c => Object.entries(P[c.id].reviews).forEach(([i, r]) => {
    if (!avail(c.id).includes(Number(i))) return;
    if (r.legacy) { cntD[t] = (cntD[t] || 0) + 1; (by[t] = by[t] || []).push(c.id); return; }
    let s = r.stage, l = r.last;
    while (s < 5) { let d = Math.max(r.start + OFF[s], l + 1); if (d < t) d = t; if (d > t + 14) break; cntD[d] = (cntD[d] || 0) + 1; (by[d] = by[d] || []).push(c.id); l = d; s++; }
  }));
  return '<ol class="ribbon" aria-label="未来 15 天每天到期的复习数量">' + [...Array(15)].map((_, k) => { const d = t + k, n = cntD[d] || 0, dt = dDate(d), wd = k ? '周' + WD[dt.getDay()] : '今天'; return '<li class="day' + (k ? '' : ' today') + '" aria-label="' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日' + wd + '，' + (n ? n + ' 条到期' : '没有到期') + '"><span class="wd" aria-hidden="true">' + wd + '</span><span class="dn" aria-hidden="true">' + (dt.getMonth() + 1) + '/' + dt.getDate() + '</span><span class="blocks" aria-hidden="true">' + (by[d] || []).sort((a, b) => COURSES.findIndex(x => x.id === a) - COURSES.findIndex(x => x.id === b)).slice(0, 8).map(x => '<i class="cc-' + x + '"></i>').join('') + '</span><span class="ct" aria-hidden="true">' + (n ? n + ' 条' : '—') + '</span></li>'; }).join('') + '</ol>';
}
function goalPicker() { return '<div class="goal" role="group" aria-label="每天新学几句">' + [1, 3, 5, 10].map(g => '<button data-goal="' + g + '" aria-pressed="' + (X.goal === g) + '">' + g + ' ' + '句</button>').join('') + '</div>'; }
async function vStart() {
  const d0 = await data('100', true), f0 = d0.items[0]; warmAudio('100');
  return '<section class="band hero"><div class="wrap hgrid"><div><h1>一次学一句：听懂它，闭卷写对它，再按时复习</h1><p style="opacity:.9;margin-top:14px;max-width:34em">写对一句后，会在第 1、3、5、9、15 天安排复习。</p><div style="margin-top:22px"><p style="margin-bottom:8px;opacity:.9">每天新学几句？</p>' + goalPicker() + '</div></div>'
    + '<article class="paper' + (firstPaint ? ' inkin' : '') + '"><div class="plabel"><span>第 1 句</span><span>' + esc(f0.t) + '</span></div><p class="ruled" lang="en" data-cid="100">' + wordsHTML(f0.en) + '</p><p class="tr mut">' + esc(f0.zh) + '</p><p class="small mut" style="margin-top:16px">写对之后的复习日</p>' + trackHTML() + '<div class="acts" style="margin-top:0"><a class="btn" href="' + link('lesson', '100', f0.i) + '">从这一句开始</a><button class="btn ghost" data-play="' + esc(f0.en) + '" data-cid="100">' + svg('spk', 18) + '听一遍</button></div></article></div></section>'
    + '<section class="band"><div class="wrap"><h2>选一门课开始</h2><div class="starts" style="margin-top:18px">' + COURSES.map(c => { const f = avail(c.id)[0]; return '<div class="card cc-' + c.id + '"><p><span class="lv">' + c.lv + '</span></p><h3 style="font-size:1.25rem">' + esc(c.name) + '</h3><p>' + esc(c.desc) + '</p><p class="small mut">' + c.meta + prevNote(c) + '</p><div class="acts"><a class="btn" href="' + link('lesson', c.id, f) + '">从第 1 ' + c.unit + '开始</a><a class="btn ghost" href="' + link('dir', c.id) + '">目录</a></div></div>'; }).join('') + '</div>'
    + (!isPrev && standalone() ? '<div class="card" style="margin-top:22px"><h3>在 Safari 里学过？</h3><p class="small">添加到桌面后，这里的学习记录和 Safari 里的是分开保存的。先在 Safari 打开 deepmem.net，点右上角「设置」→「复制备份文字」，再回到这里点下面的按钮粘贴恢复。</p><div class="acts"><button class="btn ghost" id="goRestore">粘贴备份恢复进度</button></div></div>' : '')
    + '<div class="acts" style="margin-top:26px"><a class="btn ghost" href="' + link('method') + '">先了解学习法</a>' + (isPrev ? '<button class="btn ghost" id="seed">预览：载入示例进度</button>' : '') + '</div>'
    + (isPrev ? '<p class="small mut" style="margin-top:10px">这是预览版：课程内容来自原站，只收录了每门课的前几句；朗读使用浏览器语音，部署到 deepmem.net 后会播放原站的 Jenny 录音。</p>' : '') + '</div></section>';
}
async function vHome() {
  const q = queue(), dueN = q.length, started = X.started || COURSES.some(c => P[c.id].mastered.length);
  if (!started) return await vStart();
  let cid = lastCourse(), nx = nextIndex(cid);
  if (nx == null) { const o = COURSES.find(c => nextIndex(c.id) != null); if (o) { cid = o.id; nx = nextIndex(cid); } }
  const c = CMAP[cid], d = await data(cid, true), it = nx != null ? d.by[nx] : null;
  warmAudio(cid);
  const lt = learnedToday(), left = it ? Math.max(X.goal - lt, 0) : 0, h = new Date().getHours();
  const greet = h < 11 ? '早上好' : h < 18 ? '下午好' : '晚上好';
  const title = dueN && left ? '今天复习 ' + dueN + ' 条，再学 ' + left + ' ' + c.unit + '新内容' : dueN ? '今天还有 ' + dueN + ' 条复习' : left ? '今天没有到期复习，再学 ' + left + ' ' + c.unit + '新内容' : '今天的目标完成了';
  const tot = COURSES.reduce((a, x) => a + masteredN(x.id), 0);
  const wn = Object.values(X.words).filter(w => !w.done).length;
  const paper = it ? '<article class="paper' + (firstPaint ? ' inkin' : '') + '"><div class="plabel cc-' + cid + '"><span>接着学</span><span class="lv">' + c.lv + '</span><a href="' + link('dir', cid) + '">' + esc(c.name) + '</a><span>' + label(d, it) + '</span></div><p class="ruled' + (it.en.length > 140 ? ' long' : '') + '" lang="en" data-cid="' + cid + '">' + wordsHTML(it.en, (it.ch || []).map(x => x[0])) + '</p><p class="tr mut">' + esc(it.zh) + '</p><div class="acts"><a class="btn" href="' + link('lesson', cid, it.i) + '">开始学这一' + c.unit + '</a><button class="btn ghost" data-play="' + esc(it.en) + '" data-cid="' + cid + '">' + svg('spk', 18) + '听一遍</button>' + (dueN ? '<a class="btn warn" href="' + link('review') + '">先复习 ' + dueN + ' 条</a>' : '') + '</div></article>'
    : '<article class="paper"><h2>三门课的内容都学完了</h2><p class="mut" style="margin-top:8px">接下来只要按时复习。</p><div class="acts"><a class="btn" href="' + link('review') + '">今日复习</a></div></article>';
  return '<section class="band hero"><div class="wrap"><div class="hrow"><div><p class="hi">' + greet + (left || dueN ? '' : '，明天见') + '</p><h1>' + title + '</h1></div><dl class="kpis"><div><dt>今日新学</dt><dd' + (lt >= X.goal ? ' class="good"' : '') + '>' + lt + ' / ' + X.goal + '</dd></div><div><dt>已掌握</dt><dd>' + tot + '</dd></div><div><dt>连续学习</dt><dd class="good">' + streak() + ' 天</dd></div></dl></div>' + paper + '</div></section>'
    + '<section class="band"><div class="wrap"><h2>未来 15 天的复习</h2>' + ribbon() + '<div class="legend"><span>橙红框是今天（含漏掉的）</span>' + COURSES.map(c => '<span class="cc-' + c.id + '"><i class="sw"></i>' + esc(c.name) + '</span>').join('') + '</div></div></section>'
    + '<section class="band alt"><div class="wrap"><div class="sec-h"><h2>我的课程</h2>' + (wn ? '<a class="btn ghost" href="' + link('words') + '">错词本：' + wn + ' 个词待练</a>' : '<a href="' + link('courses') + '">查看学习路线</a>') + '</div><div class="crs">' + COURSES.map(x => { const m = masteredN(x.id), n = cnt(x); return '<div class="crow cc-' + x.id + '"><div><p><span class="lv">' + x.lv + '</span></p><h3 style="margin-top:4px">' + esc(x.name) + '</h3></div><div class="ms2">' + meter(m, n) + '<p class="small mut" style="margin-top:4px">已掌握 ' + m + ' / ' + n + (isPrev ? '（预览）' : '') + '</p></div><a class="btn ghost" href="' + link('dir', x.id) + '">目录</a></div>'; }).join('') + '</div></div></section>';
}
function vCourses() {
  return '<section class="band"><div class="wrap"><h1>学习路线</h1><p class="mut" style="margin-top:10px;max-width:40em">由浅入深，可以从任何一门开始。</p><div class="path">' + COURSES.map(c => { const m = masteredN(c.id), n = cnt(c), nx = nextIndex(c.id); return '<div class="stop cc-' + c.id + '"><span class="pin">' + c.short + '</span><div class="card"><h2>' + esc(c.name) + '</h2><p>' + esc(c.desc) + '</p>' + meter(m, n) + '<p class="small mut">' + c.meta + '，已掌握 ' + m + ' / ' + n + prevNote(c) + '</p><div class="acts">' + (nx != null ? '<a class="btn" href="' + link('lesson', c.id, nx) + '">' + (m ? '继续学习' : '从第 1 ' + c.unit + '开始') + '</a>' : '<span class="chip m">全部掌握</span>') + '<a class="btn ghost" href="' + link('dir', c.id) + '">目录</a></div></div></div>'; }).join('') + '</div></div></section>';
}
const UI = { f: 'all', q: '' };
function listHTML(cid, d) {
  const q = UI.q.trim().toLowerCase(), f = UI.f, filt = q || f !== 'all', first = nextIndex(cid);
  let hit = 0;
  const html = d.groups.map((g, gi) => {
    const all = d.items.filter(it => it.g === gi); if (!all.length) return '';
    const its = all.filter(it => (!q || (it.en + ' ' + it.zh).toLowerCase().includes(q)) && (f === 'all' || status(cid, it.i) === f || (f === 'm' && status(cid, it.i) === 'd')));
    hit += its.length; if (!its.length) return '';
    const m = all.filter(it => isM(cid, it.i)).length;
    const open = filt || all.some(it => it.i === first);
    return '<details class="grp"' + (open ? ' open' : '') + '><summary><span><h2 class="h3">' + esc(g) + '</h2><span class="small mut">已掌握 ' + m + ' / ' + all.length + '</span></span>' + meter(m, all.length) + '</summary><ul class="list">' + its.map(it => { const s = status(cid, it.i); return '<li><a href="' + link('lesson', cid, it.i) + '"><span class="dot ' + s + '" aria-label="' + SL[s] + '"></span><span class="n">' + shortNo(d, it) + '</span><span><span class="en" lang="en">' + esc(it.en) + '</span><span class="zh">' + esc(it.zh) + '</span></span>' + (s === 'd' || s === 'l' ? '<span class="chip ' + s + '">' + SL[s] + '</span>' : '') + '</a></li>'; }).join('') + '</ul></details>';
  }).join('');
  return hit ? html : '<div class="empty"><p>没有符合条件的内容。</p><p class="mut small">换一个关键词，或切换到「全部」。</p></div>';
}
async function vDir(cid) {
  const c = CMAP[cid]; if (!c) return vNotFound();
  const d = await data(cid, true), m = masteredN(cid), n = cnt(c), first = nextIndex(cid);
  return '<section class="band ctint cc-' + cid + '"><div class="wrap"><div class="chead"><div><p><span class="lv solid">' + c.lv + '</span></p><h1 style="margin-top:6px">' + esc(c.name) + '</h1><p class="mut" style="margin-top:10px">' + esc(c.desc) + prevNote(c) + '</p></div><div><input class="search" id="q" type="search" aria-label="查找课程内容" placeholder="查找英文或中文" autocomplete="off" value="' + esc(UI.q) + '" style="margin-top:6px"><div style="margin-top:14px">' + meter(m, n) + '</div><p class="small mut" style="margin-top:4px">已掌握 ' + m + ' / ' + n + ' ' + c.unit + '</p></div></div>'
    + '</div></section><section class="band cc-' + cid + '" style="padding-top:20px"><div class="wrap"><div class="chips" role="group" aria-label="按状态筛选" style="margin-top:0">' + [['all', '全部'], ['n', '未学'], ['l', '练习中'], ['d', '待复习'], ['m', '已掌握']].map(([k, t]) => '<button data-f="' + k + '" aria-pressed="' + (UI.f === k) + '">' + t + '</button>').join('') + (first != null ? '<a class="btn" style="margin-left:auto" href="' + link('lesson', cid, first) + '">跳到第一' + c.unit + '未学</a>' : '') + '</div><div id="lst" data-cid="' + cid + '">' + listHTML(cid, d) + '</div></div></section>';
}
let L = {};
async function vLesson(cid, i) {
  const c = CMAP[cid]; if (!c) return vNotFound();
  let d = await data(cid); if (!d.by[i]) d = await data(cid, true); const it = d.by[i]; if (!it) return vNotFound();
  warmAudio(cid);
  if (L.cid !== cid || L.i !== i) L = { cid, i, step: !isPrev && location.hash === '#write' ? 2 : 1, as: false, hint: false, peek: false, res: null, val: P[cid].drafts[i] || '', bad: false, hideZh: false };
  if (P[cid].index !== i) { P[cid].index = i; saveP(cid); }
  setLast(cid, i);
  const a = avail(cid), k = a.indexOf(i), pv = a[k - 1], nx = a[k + 1], s = status(cid, i), long = it.en.length > 140;
  const st = [['听读理解', 1], ['闭卷默写', 2], ['复习计划', 3]].map(([t, n]) => '<button data-step="' + n + '" class="' + (L.step === n ? 'on' : '') + '" aria-pressed="' + (L.step === n) + '"><span>' + n + '</span>' + t + '</button>').join('');
  let body = '';
  if (L.step === 1) {
    const cards = [];
    if (it.ch && it.ch.length) cards.push('<div class="card"><h3>抓住关键短语</h3><ul class="kv">' + it.ch.map(([e, z]) => '<li><button class="mini" data-play="' + esc(e) + '" data-cid="' + cid + '" aria-label="听 ' + esc(e) + '">' + svg('spk', 18) + '</button><span><span lang="en" style="font-weight:600"><mark class="hl">' + esc(e) + '</mark></span><br><span class="small mut">' + esc(z) + '</span></span></li>').join('') + '</ul></div>');
    if (it.gr && it.gr.length) cards.push('<div class="card"><h3>语法放大镜</h3><ul class="kv">' + it.gr.map(([t, x]) => '<li><span><b>' + esc(t) + '</b><br><span class="small" style="line-height:1.75">' + esc(x) + '</span></span></li>').join('') + '</ul></div>');
    if (it.wd && it.wd.length) cards.push('<div class="card"><h3>重点词汇</h3><ul class="kv">' + it.wd.map(([w, p, z]) => '<li><button class="mini" data-play="' + esc(w) + '" data-word="1" data-cid="' + cid + '" aria-label="听 ' + esc(w) + '">' + svg('spk', 18) + '</button><span><b lang="en">' + esc(w) + '</b>' + (p ? ' <span class="ipa">/' + esc(p.replace(/^\/|\/$/g, '')) + '/</span>' : '') + '<br><span class="small mut">' + esc(z) + '</span></span></li>').join('') + '</ul></div>');
    if (it.note) cards.push('<div class="card"><h3>补充说明</h3><p class="small">' + esc(it.note) + '</p></div>');
    if (it.sec && cid !== '100') cards.push('<div class="card"><h3>所在章节</h3><p lang="en">' + esc(it.sec) + '</p><p class="small mut">' + esc(d.groups[it.g] || '') + '</p></div>');
    body = '<article class="paper"><div class="plabel"><span>点单词听发音</span>' + (it.tag && cid === '100' ? '<span class="chip">' + esc(it.tag) + '</span>' : '') + '</div><p class="ruled' + (long ? ' long' : '') + '" lang="en" data-cid="' + cid + '">' + wordsHTML(it.en, (it.ch || []).map(x => x[0])) + '</p>' + (it.ipa ? '<details class="ipa-d"><summary>整句音标（美式宽式标音）</summary><p class="ipa" lang="en">' + esc(it.ipa) + '</p></details>' : '') + '<p class="tr mut"' + (L.hideZh ? ' hidden' : '') + '>' + esc(it.zh) + '</p><div class="acts"><button class="btn" data-play="' + esc(it.en) + '" data-cid="' + cid + '">' + svg('spk', 18) + '播放全' + c.unit + '</button><div class="speed" role="group" aria-label="语速">' + [0.65, 0.85, 1, 1.2].map(r => '<button data-rate="' + r + '" aria-pressed="' + (X.rate === r) + '" class="' + (X.rate === r ? 'on' : '') + '">' + r + '×</button>').join('') + '</div><button class="btn ghost" id="tz">' + (L.hideZh ? '显示译文' : '隐藏译文') + '</button></div></article><div class="three">' + cards.join('') + '</div><div class="acts"><button class="btn" data-step="2">听熟了，开始默写</button></div>';
  }
  if (L.step === 2) {
    const r = L.res;
    body = '<article class="paper"><div class="plabel"><span>听音频，凭记忆写出整' + c.unit + '</span></div>' + (L.hint ? '<p class="hint" lang="en">' + esc(hintOf(it.en)) + '</p>' : '') + (L.peek ? '<p class="hint peek" lang="en" id="peekBox">' + esc(it.en) + '<br><span class="small mut">开始输入后，原文会自动隐藏。</span></p>' : '') + '<textarea id="dict" aria-label="默写区" class="dict' + (long ? ' long' : '') + '" lang="en" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(L.val) + '</textarea><div class="acts"><button class="btn" id="chk">检查答案</button><button class="btn ghost" data-play="' + esc(it.en) + '" data-cid="' + cid + '">' + svg('spk', 18) + '听原文</button><button class="btn ghost" id="hnt"' + (L.hint ? ' disabled' : '') + '>首字母提示</button><button class="btn ghost" id="pk">查看原文</button>' + (L.as || L.res ? '<button class="btn ghost" id="rst">重新练习</button>' : '') + '<button class="btn ghost" id="rnd">随机一' + c.unit + '</button></div><p class="kbd" style="margin-top:10px">Enter 检查，Shift + Enter 换行。大小写和标点也算。</p>'
      + (r ? '<div class="res' + (r.ok ? '' : ' bad') + '" role="status"><p style="font-weight:650">' + esc(r.msg) + '</p>' + (r.ok ? '' : '<p class="diff" lang="en">' + r.html + '</p><p class="small mut">删除线是写错或多写的，波浪线是漏掉的。' + (r.nw ? r.nw + ' 个词已收进错词本。' : '') + '</p>') + (r.ok && r.go ? '<div class="acts"><button class="btn" data-step="3">看复习计划</button>' + (nx != null ? '<a class="btn ghost" href="' + link('lesson', cid, nx) + '">下一' + c.unit + '</a>' : '') + '</div>' : '') + '</div>' : '') + '</article>' + (L.as && !(r && r.ok) ? '<p class="small mut" style="margin-top:12px">用过提示后写对不算掌握，点「重新练习」再独立写一遍。</p>' : '');
  }
  if (L.step === 3) {
    const R = P[cid].reviews[i];
    if (!isM(cid, i) || !R) body = '<div class="card empty"><h2>还没有复习计划</h2><p class="mut">不看提示、独立写对这一' + c.unit + '后，会自动安排第 1、3、5、9、15 天的复习。</p><button class="btn" data-step="2">去默写</button></div>';
    else if (R.legacy) body = '<div class="card"><h2>这是旧版记录，已列入今日复习</h2><p class="mut">在今日复习里写对一次，就会重新安排 5 次复习。</p><div class="acts"><a class="btn" href="' + link('review') + '">去今日复习</a></div></div>';
    else {
      const nd = nextDue(R), t = day();
      body = '<div class="card"><h2>' + (R.stage >= 5 ? '5 次复习全部完成，这一' + c.unit + '已长期记住' : '下一次复习：' + md(nd)) + '</h2><p class="mut">' + md(R.start) + ' 第一次独立写对。</p><ol class="sched">' + OFF.map((o, k) => { const cl = k < R.stage ? 'done' : k === R.stage && nd <= t ? 'due' : ''; return '<li class="' + cl + '"><span class="small mut">第 ' + o + ' 天</span><b>' + md(k === R.stage ? nd : R.start + o) + '</b><span class="small">' + (k < R.stage ? '已完成' : k === R.stage ? (nd <= t ? '今天到期' : '下一次') : '计划中') + '</span></li>'; }).join('') + '</ol><div class="acts">' + (nd != null && nd <= t ? '<a class="btn" href="' + link('review') + '">去今日复习</a>' : '') + (nx != null ? '<a class="btn ghost" href="' + link('lesson', cid, nx) + '">学下一' + c.unit + '</a>' : '') + '</div></div>';
    }
  }
  return '<section class="band cc-' + cid + '"><div class="wrap"><div class="crumb"><p><span class="lv">' + c.lv + '</span> <a href="' + link('dir', cid) + '">' + esc(c.name) + '</a> <span class="mut">/ ' + esc(d.groups[it.g] || '') + '</span></p><div class="pager"><span class="chip ' + s + '">' + SL[s] + '</span><span class="small mut" style="white-space:nowrap">' + (k + 1) + ' / ' + a.length + '</span><a class="icon" href="' + (pv != null ? link('lesson', cid, pv) : link('dir', cid)) + '" aria-label="上一' + c.unit + '">‹</a><a class="icon" href="' + (nx != null ? link('lesson', cid, nx) : link('dir', cid)) + '" aria-label="下一' + c.unit + '">›</a></div></div><h1 style="margin-top:14px">' + label(d, it) + (cid === '100' && it.t ? '：' + esc(it.t) : '') + '</h1><div class="steps" role="group" aria-label="学习步骤">' + st + '</div>' + body + '</div></section>';
}
let R = {};
async function vReview() {
  const t = day();
  if (R.day !== t || !R.q) R = { day: t, q: queue(), k: 0, bad: false, peek: false, res: null, val: '', done: 0 };
  const q = R.q;
  if (!q.length) {
    const fut = COURSES.flatMap(c => Object.values(P[c.id].reviews).map(nextDue)).filter(x => x != null).sort((a, b) => a - b)[0];
    return '<section class="band"><div class="wrap"><div class="empty"><h1>今天没有到期的复习</h1><p class="mut">' + (fut ? '下一批复习在 ' + md(fut) + '。' : '独立写对一句后，就会生成复习计划。') + '</p><a class="btn" href="' + link('home') + '">回到学习台</a></div></div></section>';
  }
  if (R.k >= q.length) return '<section class="band"><div class="wrap"><div class="empty"><h1>今日复习完成</h1><p class="mut">' + q.length + ' 条全部写对。第一次就写对的已推进到下一档，写错过的明天再来一次。</p><div class="acts" style="justify-content:center"><a class="btn" href="' + link('home') + '">回到学习台</a><a class="btn ghost" href="' + link('words') + '">练错词</a></div></div></div></section>';
  const { cid, i } = q[R.k], c = CMAP[cid], d = await data(cid, true), it = d.by[i], rc = P[cid].reviews[i], r = R.res, long = it.en.length > 140;
  warmAudio(cid);
  return '<section class="band"><div class="wrap"><div class="crumb"><h1>今日复习</h1><span class="small mut">第 ' + (R.k + 1) + ' / ' + q.length + ' 条</span></div><div class="qbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + q.length + '" aria-valuenow="' + R.k + '"><i style="width:' + (R.k / q.length * 100) + '%"></i></div><article class="paper cc-' + cid + '"><div class="plabel"><span class="lv">' + c.lv + '</span><span>' + esc(c.name) + ' ' + label(d, it) + '</span><span>' + (rc.legacy ? '旧记录复习' : '第 ' + OFF[rc.stage] + ' 天复习') + '</span></div><p class="tr" style="font-size:1.1rem;margin:4px 0 10px">' + esc(it.zh) + '</p>' + (R.peek ? '<p class="hint peek" lang="en" id="peekBox">' + esc(it.en) + '<br><span class="small mut">开始输入后，原文会自动隐藏。</span></p>' : '') + '<textarea id="rv" aria-label="按中文默写原文" placeholder="按中文默写原文" class="dict' + (long ? ' long' : '') + '" lang="en" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">' + esc(R.val) + '</textarea><div class="acts">' + (r && r.ok ? '<button class="btn" id="rvn">' + (R.k + 1 < q.length ? '下一条' : '完成') + '</button>' : '<button class="btn" id="rvc">检查答案</button>') + '<button class="btn ghost" data-play="' + esc(it.en) + '" data-cid="' + cid + '">' + svg('spk', 18) + '听原文</button>' + (r && r.ok ? '' : '<button class="btn ghost" id="rvp">查看原文</button><button class="btn ghost" id="rvs">稍后再做</button>') + '</div>'
    + (r ? '<div class="res' + (r.ok ? '' : ' bad') + '" role="status"><p style="font-weight:650">' + esc(r.msg) + '</p>' + (r.ok ? '' : '<p class="diff" lang="en">' + r.html + '</p>' + (r.nw ? '<p class="small mut">' + r.nw + ' 个词已收进错词本。</p>' : '')) + '</div>' : '') + '</article><p class="small mut" style="margin-top:12px">第一次就写对才推进；写错过的，明天再来一次。</p></div></section>';
}
let W = null;
async function vWords() {
  const all = Object.entries(X.words), todo = all.filter(([, w]) => !w.done).sort((a, b) => b[1].n - a[1].n), done = all.filter(([, w]) => w.done);
  const cids = [...new Set(all.map(([, w]) => w.src && w.src[0]).filter(x => CMAP[x]))];
  await Promise.all(cids.map(x => data(x, true).catch(() => null)));
  cids.forEach(warmAudio);
  const mean = w => { const [cid, i] = w.src || []; const it = DATA[cid] && DATA[cid].by[i]; const f = it && (it.wd || []).find(x => x[0].toLowerCase() === w.w.toLowerCase()); return f ? f[2] : ''; };
  const src = w => { const [cid, i] = w.src || []; const d = DATA[cid], it = d && d.by[i]; return it ? '<a class="small" href="' + link('lesson', cid, i) + '">' + esc(CMAP[cid].name) + ' ' + label(d, it) + '</a>' : ''; };
  if (W && W.list.length) {
    if (W.k >= W.list.length) { const n = W.list.length; W = null; return '<section class="band"><div class="wrap"><div class="empty"><h1>这一轮练完了</h1><p class="mut">' + n + ' 个词。连续两次写对的词会移到「已记住」。</p><div class="acts" style="justify-content:center"><button class="btn" id="wstart">再练一轮</button><button class="btn ghost" id="wback">回到错词本</button></div></div></div></section>'; }
    const key = W.list[W.k], w = X.words[key], [cid, i] = w.src || [], it = DATA[cid] && DATA[cid].by[i], r = W.res;
    let cue = ''; if (it) { const lo = it.en.toLowerCase(), k = lo.search(new RegExp('(^|[^a-z\'])' + w.w.toLowerCase().replace(/[^a-z\'-]/g, '') + '(?![a-z])')); const at = k < 0 ? -1 : lo.indexOf(w.w.toLowerCase(), k); cue = at < 0 ? esc(it.en) : esc(it.en.slice(0, at)) + '<b class="hint">' + '_'.repeat(Math.max(4, w.w.length)) + '</b>' + esc(it.en.slice(at + w.w.length)); }
    return '<section class="band"><div class="wrap"><div class="crumb"><h1>练错词</h1><span class="small mut">第 ' + (W.k + 1) + ' / ' + W.list.length + ' 个</span></div><div class="qbar"><i style="width:' + (W.k / W.list.length * 100) + '%"></i></div><article class="paper" style="text-align:center"><button class="btn" data-play="' + esc(w.w) + '" data-word="1" data-cid="' + esc(cid || '100') + '" style="margin:0 auto">' + svg('spk', 18) + '听这个词</button>' + (mean(w) ? '<p style="margin-top:14px;font-size:1.1rem">' + esc(mean(w)) + '</p>' : '') + (cue ? '<p class="mut" lang="en" style="margin-top:10px;max-width:40em;margin-inline:auto">' + cue + '</p>' : '') + '<p style="margin-top:18px"><label for="wi" class="small mut">写出你听到的单词</label></p><input class="wordin" id="wi" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(W.val || '') + '"><div class="acts" style="justify-content:center">' + (r ? '<button class="btn" id="wnext">' + (W.k + 1 < W.list.length ? '下一个' : '完成') + '</button>' : '<button class="btn" id="wchk">检查</button><button class="btn ghost" id="wskip">不会，看答案</button>') + '</div>' + (r ? '<div class="res' + (r.ok ? '' : ' bad') + '" role="status"><p style="font-weight:650">' + esc(r.msg) + '</p></div>' : '') + '</article></div></section>';
  }
  return '<section class="band"><div class="wrap"><div class="sec-h"><div><h1>错词本</h1><p class="mut" style="margin-top:10px;max-width:40em">默写时漏掉的单词会收进这里，连续两次写对就算记住。</p></div>' + (todo.length ? '<button class="btn" id="wstart">开始练习（' + Math.min(todo.length, 20) + ' 个）</button>' : '') + '</div>'
    + (todo.length ? '<ul class="wl" style="margin-top:22px">' + todo.map(([k, w]) => '<li><button class="mini" data-play="' + esc(w.w) + '" data-word="1" data-cid="' + esc((w.src || ['100'])[0]) + '" aria-label="听 ' + esc(w.w) + '">' + svg('spk', 18) + '</button><div><b lang="en">' + esc(w.w) + '</b>' + (mean(w) ? ' <span class="small mut">' + esc(mean(w)) + '</span>' : '') + '<br><span class="small mut">写错 ' + w.n + ' 次' + (w.ok ? '，已连对 ' + w.ok + ' 次' : '') + '</span><br>' + src(w) + '</div><button class="xbtn" data-del="' + esc(k) + '" aria-label="从错词本移除 ' + esc(w.w) + '">✕</button></li>').join('') + '</ul>'
      : '<div class="empty card" style="margin-top:22px"><h2>' + (done.length ? '错词都练完了' : '还没有错词') + '</h2><p class="mut">默写时漏掉或写错的单词会自动收进这里。</p><a class="btn" href="' + link('home') + '">去学习</a></div>')
    + (done.length ? '<details class="grp" style="margin-top:22px"><summary><span><h2 class="h3">已记住</h2><span class="small mut">' + done.length + ' 个</span></span></summary><ul class="wl" style="padding:14px">' + done.map(([k, w]) => '<li><button class="mini" data-play="' + esc(w.w) + '" data-word="1" data-cid="' + esc((w.src || ['100'])[0]) + '" aria-label="听 ' + esc(w.w) + '">' + svg('spk', 18) + '</button><div><b lang="en">' + esc(w.w) + '</b><br>' + src(w) + '</div><button class="xbtn" data-del="' + esc(k) + '" aria-label="移除 ' + esc(w.w) + '">✕</button></li>').join('') + '</ul></details>' : '') + '</div></section>';
}
const trackHTML = () => '<div class="track">' + [0, 1, 3, 5, 9, 15].map((x, k) => '<div class="tk' + (k ? '' : ' s') + '" style="left:' + (x / 15 * 100) + '%"><i></i><span class="small" style="font-weight:650">' + (k ? (x === 15 ? x + ' 天' : x) : '学会') + '</span></div>').join('') + '</div>';
function vMethod() {
  return '<section class="band"><div class="wrap split"><div><h1>一次只学一句，写对了才算会</h1><p class="mut" style="margin-top:12px">听懂不等于会用。闭卷默写能暴露真实的薄弱处，间隔复习让句子从短期记忆进入长期记忆。</p><ol class="ms" style="margin-top:28px">' + [['多听多读', '听 3 到 10 遍并跟读，注意发音、语气和节奏。'], ['隐藏默写', '感觉能背出来时切到默写，不看提示，能写多少写多少。'], ['对照找错', '逐词对照：拼写、词序、漏词、多词、大小写和标点都算错。'], ['反复写对', '重新听读、再默写，直到和原文完全一致，再进入下一句。'], ['定时复习', '从第一次独立写对那天算起，第 1、3、5、9、15 天各默写一次。第一次就写对才推进；写错过的，明天再复习一次。']].map(([t, x], k) => '<li><span class="pin">' + (k + 1) + '</span><div><h3>' + t + '</h3><p class="mut" style="margin-top:4px">' + x + '</p></div></li>').join('') + '</ol></div><div class="card sticky"><h2>复习按真实间隔排开</h2><p class="mut">间隔越拉越长：每次在快要忘记时再写一遍，记得最牢。</p>' + trackHTML() + '<p class="small mut">每天新学几句：</p>' + goalPicker() + '<div class="acts"><a class="btn" href="' + link('home') + '">开始今天的学习</a><a class="btn ghost" href="' + link('review') + '">今日复习</a></div></div></div></section>';
}
function vNotFound() { return '<section class="band"><div class="wrap"><div class="empty"><h1>没有找到这一页</h1><p class="mut">链接可能写错了，或预览版没有收录这部分内容。</p><a class="btn" href="' + link('home') + '">回到学习台</a></div></div></section>'; }

/* ---------- home-screen app: reopen where you left off ---------- */
const standalone = () => { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } };
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function saveResume(r) {
  if (isPrev || !r || r.view === 'notfound') return;
  const step = r.view === 'lesson' && L.cid === r.cid && L.i === r.i ? L.step : 1;
  LS.set('deepmem-v2-resume', JSON.stringify({ url: location.pathname, step, day: day() }));
}
function resumeOnLaunch() {
  let first = true; try { first = !sessionStorage.getItem('dm-open'); sessionStorage.setItem('dm-open', '1'); } catch (e) {}
  if (!first || !standalone() || current().view !== 'home') return false;
  let r = null; try { r = JSON.parse(LS.get('deepmem-v2-resume') || 'null'); } catch (e) {}
  if (!r || r.day !== day() || !r.url || r.url === '/' || r.url === location.pathname) return false;
  location.replace(r.url + (r.step === 2 ? '#write' : ''));
  return true;
}

/* ---------- routing and rendering ---------- */
function current() {
  if (!isPrev) {
    const pth = decodeURI(location.pathname).replace(/\.html$/, '').replace(/\/index$/, '/');
    for (const c of COURSES) {
      const k = (ROUTES[c.id] || []).indexOf(pth);
      if (k >= 0) return { view: 'lesson', cid: c.id, i: k };
      if (pth === c.dir || pth + '/' === c.dir) return { view: 'dir', cid: c.id };
    }
    const v = pth.replace(/^\/|\/$/g, '');
    if (!v) return { view: 'home' };
    if (['courses', 'review', 'words', 'method'].includes(v)) return { view: v };
    return (CFG.page && CFG.page.view && CFG.page.view !== 'home') ? CFG.page : { view: 'notfound' };
  }
  const h = (location.hash || '#home').slice(1);
  let m;
  if ((m = /^l-(.+)-(\d+)$/.exec(h))) return { view: 'lesson', cid: m[1], i: +m[2] };
  if ((m = /^d-(.+)$/.exec(h))) return { view: 'dir', cid: m[1] };
  return { view: ['home', 'courses', 'review', 'words', 'method'].includes(h) ? h : 'home' };
}
const TITLES = { home: '学习台', courses: '课程', review: '今日复习', words: '错词本', method: '学习法' };
let renderSeq = 0, firstPaint = true, lastHash = location.hash;
async function render(keep) {
  const r = current(), y = scrollY, seq = ++renderSeq, main = $('#app');
  let html;
  try {
    html = r.view === 'lesson' ? await vLesson(r.cid, r.i) : r.view === 'dir' ? await vDir(r.cid) : r.view === 'courses' ? vCourses() : r.view === 'review' ? await vReview() : r.view === 'words' ? await vWords() : r.view === 'method' ? vMethod() : r.view === 'notfound' ? vNotFound() : await vHome();
  } catch (e) {
    html = '<section class="band"><div class="wrap"><div class="empty"><h1>内容没有加载出来</h1><p class="mut">' + esc(e.message) + '。请检查网络后刷新。</p><button class="btn" onclick="location.reload()">刷新</button></div></div></section>';
  }
  if (seq !== renderSeq) return;
  main.innerHTML = html; firstPaint = false; saveResume(r);
  const sec = r.view === 'lesson' || r.view === 'dir' ? 'courses' : r.view, dn = queue().length;
  $('#nav').innerHTML = navHTML(link, sec, dn); $('#tabs').innerHTML = navHTML(link, sec, dn);
  if (isPrev) document.title = (r.view === 'lesson' || r.view === 'dir' ? CMAP[r.cid] ? CMAP[r.cid].name : '' : TITLES[r.view]) + ' · DeepMem English';
  if (keep) scrollTo(0, y);
}
const rr = () => render(true);

/* ---------- actions ---------- */
function equal(a, b) { const x = toks(a), y = toks(b); return x.length === y.length && x.every((t, k) => t === y[k]); }
function master(cid, i) { const s = P[cid]; s.reviews[i] = { start: day(), stage: 0, last: day() }; if (!X.learned.some(v => v[0] === day() && v[1] === cid && v[2] === i)) { X.learned.push([day(), cid, i]); saveX(); } if (!s.mastered.includes(i)) s.mastered.push(i); delete s.drafts[i]; }
async function checkLesson() {
  const cid = L.cid, i = L.i, d = await data(cid), it = d.by[i], v = $('#dict').value, t = day();
  L.val = v;
  if (!toks(v).length) { toast('先写下你记得的内容'); return; }
  const s = P[cid], r = s.reviews[i];
  if (equal(v, it.en)) {
    logDay();
    if (L.as) L.res = { ok: true, msg: '写对了。这次用了提示或看过原文，记为辅助练习；点「重新练习」后独立写对，才算掌握。' };
    else if (!isM(cid, i)) { master(cid, i); L.res = { ok: true, go: true, msg: '独立写对，已掌握。第 1 次复习在 ' + md(t + 1) + '。' }; }
    else if (due(r)) {
      if (r.legacy) { s.reviews[i] = { start: t, stage: 0, last: t }; L.res = { ok: true, go: true, msg: '写对了。旧记录已转成新计划，第 1 次复习在 ' + md(t + 1) + '。' }; }
      else if (L.bad) { r.last = t; L.res = { ok: true, go: true, msg: '写对了。这次之前写错过，明天再复习一次。' }; }
      else { r.stage++; r.last = t; L.res = { ok: true, go: true, msg: r.stage >= 5 ? '第一次就写对，5 次复习全部完成。' : '第一次就写对，复习推进一档。下一次在 ' + md(nextDue(r)) + '。' }; }
    } else L.res = { ok: true, go: true, msg: '又独立写对一次。还没到复习日，计划不变。' };
    delete s.drafts[i];
  } else {
    L.bad = true; s.drafts[i] = v;
    const df = diff(toks(v), toks(it.en)), n = runs(df);
    L.res = { ok: false, msg: '有 ' + n + ' 处需要改正，看清后再写一遍。', html: diffHTML(df), nw: collectWords(df, cid, i) };
  }
  saveP(cid); await rr();
  const ta = $('#dict'); if (ta && !L.res.ok) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}
async function checkReview() {
  const { cid, i } = R.q[R.k], d = await data(cid, true), it = d.by[i], v = $('#rv').value, t = day(), s = P[cid];
  R.val = v;
  if (!toks(v).length) { toast('先写下你记得的内容'); return; }
  if (equal(v, it.en)) {
    let r = s.reviews[i];
    if (!r || r.legacy) { s.reviews[i] = r = { start: t, stage: 0, last: t }; R.res = { ok: true, msg: '写对了。从明天开始重新安排 5 次复习。' }; }
    else if (R.bad || R.peek) { r.last = t; R.res = { ok: true, msg: '写对了。因为之前写错或看过原文，明天再复习一次。' }; }
    else { r.stage++; r.last = t; R.res = { ok: true, msg: r.stage >= 5 ? '第一次就写对，5 次复习全部完成。' : '第一次就写对。下一次在 ' + md(nextDue(r)) + '。' }; }
    if (!s.mastered.includes(i)) s.mastered.push(i);
    delete s.drafts[i]; logDay(); saveP(cid);
  } else {
    R.bad = true;
    const df = diff(toks(v), toks(it.en));
    R.res = { ok: false, msg: '有 ' + runs(df) + ' 处需要改正。', html: diffHTML(df), nw: collectWords(df, cid, i) };
  }
  await rr();
  const ta = $('#rv'); if (ta && !R.res.ok) ta.focus(); else { const b = $('#rvn'); if (b) b.focus(); }
}
function startWords() { const list = Object.entries(X.words).filter(([, w]) => !w.done).sort((a, b) => b[1].n - a[1].n).slice(0, 20).map(([k]) => k); W = { list, k: 0, res: null, val: '' }; }
function checkWord(giveUp) {
  const key = W.list[W.k], w = X.words[key], v = ($('#wi').value || '').trim();
  W.val = v;
  if (!giveUp && !v) { toast('先写下你听到的单词'); return; }
  if (!giveUp && v.replace(/’/g, "'").toLowerCase() === w.w.toLowerCase()) { w.ok = (w.ok || 0) + 1; if (w.ok >= 2) w.done = true; W.res = { ok: true, msg: w.done ? '写对了，连续两次正确，移到「已记住」。' : '写对了。再对一次就算记住。' }; }
  else { w.ok = 0; w.n++; W.res = { ok: false, msg: '正确写法：' + w.w }; }
  logDay(); saveX(); rr().then(() => { const b = $('#wnext'); if (b) b.focus(); });
}
let draftT;
function seedSample() {
  const t = day();
  P['100'] = clean({ index: 4, mastered: [0, 1, 2, 3], drafts: { 4: 'Mary parents are doctor' }, reviews: { 0: { start: t - 3, stage: 1, last: t - 2 }, 1: { start: t - 1, stage: 0, last: t - 1 }, 2: { start: t - 5, stage: 2, last: t - 2 }, 3: { start: t, stage: 0, last: t } } }, 100);
  P['short-video'] = clean({ index: 1, mastered: [0], reviews: { 0: { start: t - 8, stage: 3, last: t - 3 } } }, 72);
  COURSES.forEach(c => saveP(c.id));
  X.days = [t - 5, t - 4, t - 3, t - 2, t - 1]; X.started = true; X.learned = [[t, '100', 3]];
  X.words = { refrigerator: { w: 'refrigerator', n: 2, ok: 0, done: false, last: t - 1, src: ['100', 5] }, umbrella: { w: 'umbrella', n: 1, ok: 1, done: false, last: t - 2, src: ['100', 3] }, wooden: { w: 'wooden', n: 1, ok: 0, done: false, last: t - 3, src: ['100', 2] } };
  saveX(); LS.set('deepmem-last-course', JSON.stringify({ course: '100', index: 4 }));
  R = {}; L = {}; render(false).then(() => scrollTo(0, 0)); toast('已载入示例进度，可在设置里清空');
}

/* ---------- settings sheet ---------- */
const SIZES = [['small', '小字'], ['medium', '中字'], ['large', '大字'], ['extra', '超大字']];
const curSize = () => { const v = LS.get('deepmem-reading-size-v2'); return SIZES.some(s => s[0] === v) ? v : 'medium'; };
const applySize = () => { document.documentElement.dataset.readingSize = curSize(); };
let SET = { panel: null, conf: null, msg: '' }, lastFocus = null, installEvt = null;
root.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function sheetHTML() {
  const seg = (name, items, cur) => '<div class="seg" role="group" aria-label="' + name + '">' + items.map(([v, t]) => '<button data-set="' + name + '" data-v="' + v + '" aria-pressed="' + (String(cur) === String(v)) + '">' + t + '</button>').join('') + '</div>';
  const cf = SET.conf;
  return '<div class="panel" role="document"><div class="sec-h"><h2 id="setH">学习设置</h2><button class="icon" id="closeSet" aria-label="关闭设置">✕</button></div>'
    + (SET.msg ? '<p class="okmsg" role="status">' + esc(SET.msg) + '</p>' : '')
    + '<div><h3 style="margin-bottom:10px">字号</h3>' + seg('字号', SIZES, curSize()) + '</div>'
    + '<div><h3 style="margin-bottom:10px">默认语速</h3>' + seg('语速', [[0.65, '0.65×'], [0.85, '0.85×'], [1, '1×'], [1.2, '1.2×']], X.rate) + '</div>'
    + '<div><h3 style="margin-bottom:10px">每天新学</h3>' + seg('每天新学', [[1, '1 句'], [3, '3 句'], [5, '5 句'], [10, '10 句']], X.goal) + '</div>'
    + '<div><h3 style="margin-bottom:6px">复习提醒</h3>' + (isPrev ? '<p class="small mut">部署到 deepmem.net 后可用：添加到手机桌面、离线使用，以及下载每日复习的日历提醒。</p>' : '<p class="small mut" style="margin-bottom:10px">每天定时提醒复习。</p><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><label for="remT" class="small">时间</label><input type="time" id="remT" class="field" value="' + X.remind + '" style="max-width:9rem"><button class="btn ghost" id="ics">下载日历提醒</button></div>') + '</div>'
    + (isPrev ? '' : '<div><h3 style="margin-bottom:6px">手机桌面与离线</h3>' + (standalone() ? '<p class="small mut">当天再次打开会回到上次的页面。</p>' : installEvt ? '<button class="btn ghost" id="inst">添加到桌面</button>' : '<p class="small mut">iPhone：Safari「分享」→「添加到主屏幕」；安卓：浏览器菜单 →「添加到主屏幕」。当天再次打开会回到上次的页面。</p>') + '<p class="small mut" style="margin:10px 0">下载整门课的录音，没有网络也能听。</p>' + COURSES.map(c => '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><button class="btn ghost" data-off="' + c.id + '">下载《' + esc(c.name) + '》录音</button><span class="small mut" id="off-' + c.id + '" role="status">' + (X.offline && X.offline[c.id] ? '已下载过，可再点一次更新' : '') + '</span></div>').join('') + '</div>')
    + '<div><h3 style="margin-bottom:6px">备份与恢复</h3><p class="small mut" style="margin-bottom:10px">记录只存在这个浏览器里，换设备时用备份文字恢复。' + (!isPrev && isIOS() ? 'iPhone 上 Safari 和桌面版的记录也分开存，同样用它导入。' : '') + '</p><button class="btn ghost" id="bk" style="width:100%">复制备份文字</button><textarea class="field" id="bkTxt" readonly aria-label="备份文字" style="margin-top:10px"' + (SET.bk ? '' : ' hidden') + '>' + esc(SET.bk || '') + '</textarea><label for="rsTxt" class="small" style="display:block;margin-top:14px">粘贴备份文字</label><textarea class="field" id="rsTxt" style="margin-top:6px" placeholder="{&quot;app&quot;:&quot;deepmem&quot;, …}"></textarea><button class="btn ghost" id="rs" style="width:100%;margin-top:10px">从备份恢复</button>'
    + (cf && cf.kind === 'restore' ? '<div class="confirm" role="alertdialog" aria-label="确认恢复"><p>' + esc(cf.text) + '</p><div class="acts" style="margin:0"><button class="btn danger" id="cfYes">确认恢复</button><button class="btn ghost" id="cfNo">取消</button></div></div>' : '') + '</div>'
    + '<div><h3 style="margin-bottom:6px">重置进度</h3><label for="resetSel" class="small">选择要重置的课程</label><select id="resetSel" style="margin:6px 0 10px">' + COURSES.map(c => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '<option value="all">全部课程和错词本</option></select><button class="btn warn" id="resetBtn" style="width:100%">重置进度</button>'
    + (cf && cf.kind === 'reset' ? '<div class="confirm" role="alertdialog" aria-label="确认重置" style="margin-top:10px"><p>' + esc(cf.text) + '</p><div class="acts" style="margin:0"><button class="btn danger" id="cfYes">确认重置</button><button class="btn ghost" id="cfNo">取消</button></div></div>' : '') + '</div></div>';
}
function openSheet(focusId, sel) {
  const sh = $('#sheet');
  if (!sh.classList.contains('open')) lastFocus = document.activeElement;
  sh.innerHTML = sheetHTML(); sh.classList.add('open');
  ['header.top', '#app', 'footer.foot', '#tabs'].forEach(s => { const e = $(s); if (e) e.inert = true; });
  const f = (sel && sh.querySelector(sel)) || (focusId && $('#' + focusId)) || $('#closeSet'); if (f) f.focus();
}
function closeSheet() {
  const sh = $('#sheet'); sh.classList.remove('open'); SET = { conf: null, msg: '' };
  ['header.top', '#app', 'footer.foot', '#tabs'].forEach(s => { const e = $(s); if (e) e.inert = false; });
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
function backupText() { const o = { app: 'deepmem', v: 2, at: new Date().toLocaleString('zh-CN'), courses: {}, extra: X }; COURSES.forEach(c => { o.courses[c.id] = P[c.id]; }); return JSON.stringify(o); }
function parseBackup(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { throw Error('不是有效的备份文字，请完整复制后再粘贴'); }
  if (!o || o.app !== 'deepmem' || !o.courses) throw Error('这段文字不是 DeepMem 的备份');
  const out = {};
  COURSES.forEach(c => { if (o.courses[c.id]) out[c.id] = clean(o.courses[c.id], c.count, true); });
  if (!Object.keys(out).length) throw Error('备份里没有课程记录');
  return { courses: out, extra: o.extra && typeof o.extra === 'object' ? o.extra : null, at: o.at || '' };
}
async function downloadOffline(cid, btn) {
  const st = $('#off-' + cid);
  if (!('caches' in root)) { st.textContent = '这个浏览器不支持离线缓存'; return; }
  btn.disabled = true; st.textContent = '正在读取录音列表…';
  let maps;
  try { maps = await Promise.all(['audio', 'words'].map(n => fetch(asset('dm-data/' + cid + '-' + n + '.json')).then(r => { if (!r.ok) throw Error(); return r.json(); }))); }
  catch (e) { st.textContent = '没能读取录音列表，请联网后再试'; btn.disabled = false; return; }
  const urls = [...new Set(maps.flatMap(m => Object.values(m)))].filter(u => !/^data:/.test(u)).map(u => /^(https?:|\/)/.test(u) ? u : (CFG.base || '/') + u);
  const cache = await caches.open('dm-audio'); let done = 0, fail = 0;
  const q = urls.slice();
  const work = async () => { while (q.length) { const u = q.shift(); try { if (!(await cache.match(u))) { const r = await fetch(u); if (r.ok) await cache.put(u, r); else fail++; } } catch (e) { fail++; } done++; st.textContent = '已下载 ' + done + ' / ' + urls.length; } };
  await Promise.all([1, 2, 3, 4].map(work));
  X.offline = X.offline || {}; X.offline[cid] = day(); saveX();
  st.textContent = fail ? '完成，有 ' + fail + ' 个没下载成功，再点一次可补齐' : '已全部下载（' + urls.length + ' 个），没有网络也能听';
  btn.disabled = false;
}
function icsText() {
  const [h, m] = X.remind.split(':'), d = new Date(), ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const url = location.origin + link('review');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DeepMem English//CN', 'BEGIN:VEVENT', 'UID:deepmem-review-' + ymd + '@deepmem.net', 'DTSTAMP:' + ymd + 'T000000Z', 'DTSTART:' + ymd + 'T' + h + m + '00', 'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:DeepMem 今日复习', 'DESCRIPTION:打开 ' + url + ' 完成今天到期的默写复习。', 'URL:' + url, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:DeepMem 今日复习', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
async function sheetClick(t) {
  if (t.dataset.off) { downloadOffline(t.dataset.off, t); return; }
  if (t.dataset.set) {
    const v = t.dataset.v;
    if (t.dataset.set === '字号') { LS.set('deepmem-reading-size-v2', v); applySize(); }
    if (t.dataset.set === '语速') { X.rate = +v; saveX(); }
    if (t.dataset.set === '每天新学') { X.goal = +v; saveX(); }
    SET.msg = ''; openSheet(null, '[data-set="' + t.dataset.set + '"][data-v="' + v + '"]'); rr(); return;
  }
  switch (t.id) {
    case 'closeSet': closeSheet(); break;
    case 'bk': SET.bk = backupText(); SET.msg = ''; try { await navigator.clipboard.writeText(SET.bk); SET.msg = '备份文字已复制，请粘贴到备忘录或发给自己保存。'; } catch (e) { SET.msg = '没能自动复制，请长按下面的文字全选后复制。'; } openSheet('bkTxt'); { const b = $('#bkTxt'); if (b) b.select(); } break;
    case 'rs': try { const p = parseBackup($('#rsTxt').value); SET.pending = p; SET.conf = { kind: 'restore', text: '用' + (p.at ? p.at + ' 的' : '这份') + '备份覆盖当前所有学习记录？当前记录会被替换，无法撤销。' }; SET.msg = ''; } catch (e) { SET.msg = e.message; SET.conf = null; } { const keep = $('#rsTxt').value; openSheet(SET.conf ? 'cfNo' : 'rsTxt'); $('#rsTxt').value = keep; } break;
    case 'resetBtn': { const v = $('#resetSel').value; SET.conf = { kind: 'reset', v, text: '清空' + (v === 'all' ? '全部课程和错词本' : '《' + CMAP[v].name + '》') + '的掌握记录、复习计划和默写草稿？这一步无法撤销。' }; openSheet('cfNo'); $('#resetSel').value = v; break; }
    case 'cfNo': SET.conf = null; openSheet(); break;
    case 'cfYes':
      if (SET.conf.kind === 'reset') { const v = SET.conf.v; COURSES.forEach(c => { if (v === 'all' || v === c.id) { LS.del(c.key); P[c.id] = clean({}, c.count); } }); if (v === 'all') { X.words = {}; X.days = []; X.started = false; saveX(); LS.del('deepmem-last-course'); } SET.msg = '进度已重置。'; }
      else { const p = SET.pending; Object.entries(p.courses).forEach(([cid, s]) => { P[cid] = s; saveP(cid); }); if (p.extra) { LS.set(XKEY, JSON.stringify(p.extra)); loadX(); } X.started = true; saveX(); SET.msg = '已从备份恢复。'; }
      SET.conf = null; R = {}; L = {}; W = null; openSheet(); rr(); break;
    case 'ics': { X.remind = $('#remT').value || '20:00'; saveX(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsText()], { type: 'text/calendar' })); a.download = 'deepmem-review.ics'; document.body.appendChild(a); a.click(); a.remove(); SET.msg = '已下载日历文件，打开它即可添加每天 ' + X.remind + ' 的提醒。'; openSheet(); break; }
    case 'inst': if (installEvt) { installEvt.prompt(); installEvt = null; openSheet(); } break;
  }
}

/* ---------- events ---------- */
function bind() {
  document.addEventListener('click', async e => {
    const t = e.target.closest('button,a'); if (!t) return;
    if (t.closest('#sheet')) { if (t.tagName === 'BUTTON') sheetClick(t); return; }
    if (t.id === 'openSet') { openSheet(); return; }
    if (t.classList.contains('w')) { const p = t.closest('[data-cid]'); play(t.dataset.w, p ? p.dataset.cid : '100', { word: true, btn: t, ctx: p ? p.textContent : '' }); return; }
    if (t.dataset.play != null) { play(t.dataset.play, t.dataset.cid || '100', { word: !!t.dataset.word, btn: t }); return; }
    if (t.dataset.rate) { X.rate = +t.dataset.rate; saveX(); await rr(); return; }
    if (t.dataset.step) { stopAudio(); L.step = +t.dataset.step; await rr(); saveResume(current()); if (L.step === 2) { const ta = $('#dict'); if (ta) ta.focus(); } return; }
    if (t.dataset.goal) { X.goal = +t.dataset.goal; saveX(); await rr(); return; }
    if (t.dataset.f) { UI.f = t.dataset.f; document.querySelectorAll('.chips button[data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === UI.f))); const l = $('#lst'); l.innerHTML = listHTML(l.dataset.cid, await data(l.dataset.cid, true)); return; }
    if (t.dataset.del) { delete X.words[t.dataset.del]; saveX(); await rr(); toast('已移除'); return; }
    switch (t.id) {
      case 'seed': seedSample(); break;
      case 'goRestore': openSheet('rsTxt'); break;
      case 'tz': L.hideZh = !L.hideZh; await rr(); break;
      case 'chk': checkLesson(); break;
      case 'hnt': L.hint = true; L.as = true; L.val = $('#dict').value; await rr(); $('#dict').focus(); break;
      case 'pk': L.peek = true; L.as = true; L.val = ''; await rr(); break;
      case 'rst': L.as = false; L.hint = false; L.peek = false; L.res = null; L.val = ''; L.bad = false; delete P[L.cid].drafts[L.i]; saveP(L.cid); await rr(); $('#dict').focus(); break;
      case 'rnd': { const a = avail(L.cid).filter(i => i !== L.i), pool = a.filter(i => !isM(L.cid, i)), arr = pool.length ? pool : a; if (arr.length) { const n = arr[Math.floor(Math.random() * arr.length)]; const h = link('lesson', L.cid, n); L = { cid: L.cid, i: n, step: 2, as: false, hint: false, peek: false, res: null, val: '', bad: false }; if (isPrev) location.hash = h.slice(1); else location.href = h + '#write'; } break; }
      case 'rvc': checkReview(); break;
      case 'rvp': R.peek = true; R.val = ''; R.res = null; await rr(); break;
      case 'rvs': R.q.push(R.q.splice(R.k, 1)[0]); R.val = ''; R.res = null; R.peek = false; R.bad = false; await rr(); toast('已移到最后'); break;
      case 'rvn': R.k++; R.val = ''; R.res = null; R.peek = false; R.bad = false; await rr(); { const ta = $('#rv'); if (ta) ta.focus(); } break;
      case 'wstart': startWords(); await rr(); { const i = $('#wi'); if (i) i.focus(); } break;
      case 'wchk': checkWord(false); break;
      case 'wskip': checkWord(true); break;
      case 'wnext': W.k++; W.res = null; W.val = ''; await rr(); { const i = $('#wi'); if (i) i.focus(); } break;
      case 'wback': W = null; await rr(); break;
    }
  });
  document.addEventListener('input', async e => {
    const id = e.target.id;
    if (id === 'q') { UI.q = e.target.value; const l = $('#lst'); l.innerHTML = listHTML(l.dataset.cid, await data(l.dataset.cid, true)); }
    if (id === 'dict') { L.val = e.target.value; if (L.peek && L.val) { L.peek = false; const p = $('#peekBox'); if (p) p.remove(); } clearTimeout(draftT); draftT = setTimeout(() => { if (L.val) P[L.cid].drafts[L.i] = L.val; else delete P[L.cid].drafts[L.i]; saveP(L.cid); }, 400); }
    if (id === 'rv') { R.val = e.target.value; if (R.peek && R.val) { const p = $('#peekBox'); if (p) p.remove(); } }
    if (id === 'wi' && W) W.val = e.target.value;
  });
  document.addEventListener('keydown', e => {
    const sh = $('#sheet');
    if (sh && sh.classList.contains('open')) {
      if (e.key === 'Escape') { closeSheet(); return; }
      if (e.key === 'Tab') { const f = [...sh.querySelectorAll('button,select,textarea,input,a[href]')].filter(x => !x.disabled && !x.hidden && x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      return;
    }
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    const id = e.target.id;
    if (id === 'dict') { e.preventDefault(); checkLesson(); }
    else if (id === 'rv') { e.preventDefault(); if (R.res && R.res.ok) $('#rvn').click(); else checkReview(); }
    else if (id === 'wi') { e.preventDefault(); if (W && W.res) $('#wnext').click(); else checkWord(false); }
  });
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  if (isPrev) window.addEventListener('hashchange', () => { if (location.hash === '#app') { history.replaceState(null, '', lastHash || '#home'); $('#app').focus(); return; } lastHash = location.hash; stopAudio(); W = null; UI.q = ''; UI.f = 'all'; render(false).then(() => scrollTo(0, 0)); });
  window.addEventListener('pagehide', stopAudio);
}
function boot() {
  applySize();
  if (isPrev) { document.body.insertAdjacentHTML('afterbegin', headerHTML(link, '')); document.body.insertAdjacentHTML('beforeend', footerHTML(link)); }
  if (!$('#sheet')) document.body.insertAdjacentHTML('beforeend', '<div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="setH"></div><div id="toast" role="status" aria-live="polite"></div>');
  if (!isPrev && resumeOnLaunch()) return;
  bind(); render(false);
  if (!isPrev && 'serviceWorker' in navigator && CFG.sw) navigator.serviceWorker.register(CFG.sw).catch(() => {});
  if (!isPrev && X.started && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : globalThis);
