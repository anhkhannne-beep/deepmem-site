#!/usr/bin/env node
// DeepMem English v2 build script.
// Reads the current site's files (data.js, *-audio-map.js, word-audio-map-*.js, routes.js)
// and writes a new static site that keeps every original URL.
//
//   node build.mjs --src ./site --out ./dist [--origin https://deepmem.net] [--no-copy]
//
// Requires Node 18+. No npm packages.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const core = require(path.join(here, 'src/dm.js'));
const { COURSES, CMAP, esc, makeLink, headerHTML, footerHTML, label, shortNo } = core;

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const SRC = path.resolve(opt('src', './site'));
const OUT = path.resolve(opt('out', './dist'));
const ORIGIN = (opt('origin', 'https://deepmem.net')).replace(/\/$/, '');
const COPY = !args.includes('--no-copy');
if (!fs.existsSync(SRC)) { console.error('找不到原站目录：' + SRC); process.exit(1); }

const FILES = {
  '100': { data: 'data.js', audio: 'audio-map.js', words: 'word-audio-map-100.js' },
  'short-video': { data: 'video-data.js', audio: 'video-audio-map.js', words: 'word-audio-map-short-video.js' },
  'b2': { data: 'b2-data.js', audio: 'b2-audio-map.js', words: 'word-audio-map-b2.js' }
};
const GROUPS_100 = ['基础介绍与所属', '日常请求与生活', '日常习惯与爱好', '数量、比较与进行时', '将来计划与过去事件', '过去经历与未来安排', '现在完成时', '代词、比较与自主行动', '建议、情态动词与转述', '过去进行、从句与被动'];

const log = (...a) => console.log(...a);
const kb = n => (n / 1024).toFixed(0) + ' KB';
const sha = (buf, n = 12) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, n);
const write = (rel, content) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); return f; };
function readSrc(name) { const f = path.join(SRC, name); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; }
function evalScript(code, expr) { const ctx = { window: {}, console }; vm.createContext(ctx); return vm.runInContext(code + '\n;(' + expr + ')', ctx, { timeout: 20000 }); }
function copyDir(a, b) {
  for (const e of fs.readdirSync(a, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules' || path.resolve(a, e.name) === OUT) continue;
    const s = path.join(a, e.name), d = path.join(b, e.name);
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copyDir(s, d); } else fs.copyFileSync(s, d);
  }
}

// 1. start from a copy of the current site, so audio, logo and anything else keeps working
fs.mkdirSync(OUT, { recursive: true });
if (COPY) { copyDir(SRC, OUT); log('已复制原站文件到', OUT); }

// 2. routes
let ROUTES = {};
const routesJs = readSrc('routes.js');
if (routesJs) ROUTES = evalScript(routesJs, 'window.deepmemRoutes') || {};
else log('提示：没有找到 routes.js，将按编号生成网址');

// 3. course data, audio maps (inline data: audio is split into small files)
const report = [];
const DATA = {};
function splitAudio(cid, map, kind) {
  const out = {}; let inline = 0, bytes = 0;
  for (const [k, v] of Object.entries(map || {})) {
    if (typeof v !== 'string') continue;
    const m = /^data:audio\/([a-z0-9.+-]+);base64,(.*)$/i.exec(v);
    if (m) {
      const buf = Buffer.from(m[2], 'base64'), ext = /mpeg|mp3/i.test(m[1]) ? 'mp3' : m[1].replace(/[^a-z0-9]/gi, '');
      const rel = 'dm-audio/' + cid + '/' + sha(buf) + '.' + ext;
      if (!fs.existsSync(path.join(OUT, rel))) write(rel, buf);
      out[k] = rel; inline++; bytes += buf.length;
    } else out[k] = v.replace(/^\.\//, '');
  }
  return { out, inline, bytes };
}
for (const c of COURSES) {
  const f = FILES[c.id], code = readSrc(f.data);
  if (!code) { console.error('缺少课程数据：' + f.data); process.exit(1); }
  const { lessons, course } = evalScript(code, '{lessons: typeof lessons !== "undefined" ? lessons : [], course: window.deepmemCourse || null}');
  const groups = (course && course.groups) || GROUPS_100;
  const items = lessons.map((l, i) => ({ i, en: l.en, zh: l.zh, ipa: l.ipa || '', t: l.title || '', tag: l.tag || '', g: Number.isInteger(l.group) ? l.group : Math.floor(i / 10), gr: l.grammar || [], ch: l.chunks || [], wd: (l.words || []).map(w => w.length === 2 ? [w[0], '', w[1]] : w), note: l.note || '', sec: l.sectionTitle || '' }));
  if (items.length !== c.count) log('注意：' + c.name + ' 有 ' + items.length + ' 条，代码里写的是 ' + c.count + ' 条。请同步 src/dm.js 里的 count。');
  if (!ROUTES[c.id]) ROUTES[c.id] = items.map(it => c.id === '100' ? '/100/' + String(it.i + 1).padStart(3, '0') : c.dir + shortNo({}, it));
  const d = { id: c.id, unit: (course && course.unitLabel) || c.unit, groups, items };
  DATA[c.id] = d;
  write('dm-data/' + c.id + '.json', JSON.stringify(d));
  const amapCode = readSrc(f.audio), wmapCode = readSrc(f.words);
  const amap = amapCode ? evalScript(amapCode, 'typeof audioFiles !== "undefined" ? audioFiles : {}') : {};
  const wmap = wmapCode ? evalScript(wmapCode, 'typeof jennyWordFiles !== "undefined" ? jennyWordFiles : {}') : {};
  const A = splitAudio(c.id, amap, 'audio'), Wd = splitAudio(c.id, wmap, 'words');
  write('dm-data/' + c.id + '-audio.json', JSON.stringify(A.out));
  write('dm-data/' + c.id + '-words.json', JSON.stringify(Wd.out));
  const missing = items.filter(it => !A.out[it.en]).length;
  report.push(c.name + '：' + items.length + ' 条；整句录音 ' + (items.length - missing) + ' 条' + (missing ? '（缺 ' + missing + ' 条，将用浏览器语音）' : '') + '；单词录音 ' + Object.keys(Wd.out).length + ' 个。原来每页加载 ' + kb((amapCode || '').length + (wmapCode || '').length) + ' 音频脚本，现在首屏 0 KB，按需加载 ' + kb(JSON.stringify(A.out).length + JSON.stringify(Wd.out).length) + ' 索引，单个音频平均 ' + kb((A.bytes + Wd.bytes) / Math.max(1, A.inline + Wd.inline)) + '。');
}

// 4. app assets, versioned by content
const css = fs.readFileSync(path.join(here, 'src/dm.css'), 'utf8');
const js = fs.readFileSync(path.join(here, 'src/dm.js'), 'utf8');
const routesOut = 'window.DM_ROUTES=' + JSON.stringify(ROUTES) + ';';
const VER = sha(css + js + routesOut + JSON.stringify(DATA), 8);
write('assets/dm.css', css); write('assets/dm.js', js); write('assets/dm-routes.js', routesOut);
{ const { makeIcons } = await import('./src/icons.mjs'); for (const [f, buf] of Object.entries(makeIcons())) write('assets/' + f, buf); }

// 5. pages
const link = makeLink('site', ROUTES);
const has = f => fs.existsSync(path.join(SRC, f));
const TODAY = new Date().toISOString().slice(0, 10);
const cut = (s, n) => { s = String(s).replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const t = s.slice(0, n); const k = Math.max(t.lastIndexOf(' '), t.lastIndexOf('，'), t.lastIndexOf('。')); return (k > n * 0.6 ? t.slice(0, k) : t).replace(/[\s,，;；:：]+$/, '') + '…'; };
const firstSentence = en => { const m = /^(.+?[.!?])(\s|$)/.exec(en); return m ? m[1] : en; };
const ORG = { '@type': 'Organization', name: 'DeepMem English', url: ORIGIN + '/', logo: ORIGIN + '/assets/icon-512.png' };
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const crumbs = list => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], k) => ({ '@type': 'ListItem', position: k + 1, name, item: ORIGIN + url })) });
const crumbHTML = list => '<nav aria-label="位置" class="small mut">' + list.map(([n, u], k) => k < list.length - 1 ? '<a href="' + u + '">' + esc(n) + '</a> / ' : '<span>' + esc(n) + '</span>').join('') + '</nav>';
function page({ file, url, title, desc, view, cid, i, body, cur, noindex, jsonld, keywords, seed, type }) {
  const cfg = { mode: 'site', page: { view, cid, i }, ver: VER, sw: '/sw.js' };
  if (seed) cfg.seed = seed;
  const html = '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<script>(function(){var v="medium";try{var s=localStorage.getItem("deepmem-reading-size-v2");if(["small","medium","large","extra"].indexOf(s)!==-1)v=s;}catch(e){}document.documentElement.dataset.readingSize=v;})();</script>'
    + '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '">' + (keywords ? '<meta name="keywords" content="' + esc(keywords) + '">' : '')
    + (noindex ? '<meta name="robots" content="noindex,follow">' : '<link rel="canonical" href="' + ORIGIN + url + '">')
    + '<meta name="applicable-device" content="pc,mobile"><meta http-equiv="Cache-Control" content="no-transform"><meta http-equiv="Cache-Control" content="no-siteapp">'
    + '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:url" content="' + ORIGIN + url + '"><meta property="og:type" content="' + (type || 'website') + '"><meta property="og:site_name" content="DeepMem English"><meta property="og:locale" content="zh_CN"><meta property="og:image" content="' + ORIGIN + '/assets/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">'
    + '<meta name="theme-color" content="#064e3b"><meta name="application-name" content="DeepMem English"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="DeepMem"><meta name="format-detection" content="telephone=no">'
    + (has('favicon.svg') ? '<link rel="icon" type="image/svg+xml" href="/favicon.svg">' : '<link rel="icon" type="image/png" href="/assets/icon-192.png">') + (has('favicon.ico') ? '<link rel="shortcut icon" href="/favicon.ico">' : '')
    + '<link rel="apple-touch-icon" href="' + (has('apple-touch-icon.png') ? '/apple-touch-icon.png' : '/assets/icon-180.png') + '"><link rel="manifest" href="/manifest.webmanifest">'
    + '<link rel="stylesheet" href="/assets/dm.css?v=' + VER + '">' + (jsonld || []).map(ld).join('') + '</head><body>'
    + headerHTML(link, cur) + '<main id="app" tabindex="-1">' + body + '</main>' + footerHTML(link)
    + '<script>window.DM_CONFIG=' + JSON.stringify(cfg).replace(/</g, '\\u003c') + ';</script><script src="/assets/dm-routes.js?v=' + VER + '"></script><script src="/assets/dm.js?v=' + VER + '" defer></script></body></html>';
  write(file, html);
  return noindex ? null : url;
}
const urls = [];
const add = u => { if (u) urls.push(u); };
const simple = (h, p) => '<section class="band"><div class="wrap static"><h1>' + h + '</h1><p class="mut">' + p + '</p><p class="loading">正在读取学习记录…</p></div></section>';
const methodText = [['多听多读', '听 3 到 10 遍并跟读，注意发音、语气和节奏。'], ['隐藏默写', '感觉能背出来时切到默写，不看提示，能写多少写多少。'], ['对照找错', '逐词对照：拼写、词序、漏词、多词、大小写和标点都算错。'], ['反复写对', '重新听读、再默写，直到和原文完全一致。'], ['定时复习', '从第一次独立写对那天算起，第 1、3、5、9、15 天各默写一次。']];
const SITE_DESC = '面向英语初学者、B1 与 B2 入门学习者：初学英语100句、B1 短视频运营文章、B2 入门精读。每句配 Jenny 美式朗读、中文翻译、语法讲解、单词点读，闭卷默写并按 1、3、5、9、15 天间隔复习。';
add(page({ file: 'index.html', url: '/', view: 'home', cur: 'home', title: 'DeepMem English：英语句子默写与间隔复习，初学英语100句、B1、B2 精读', desc: SITE_DESC, keywords: '英语学习,英语默写,英语听写,间隔复习,英语句子,初学英语100句,英语精读,B1英语,B2英语',
  jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'DeepMem English', alternateName: 'DeepMem', url: ORIGIN + '/', inLanguage: 'zh-CN', description: SITE_DESC, publisher: ORG }],
  body: '<section class="band hero"><div class="wrap"><h1>听懂一句，写对一句，让英语真正留下来。</h1><p style="margin-top:12px;opacity:.9">面向英语初学者、B1 与 B2 入门学习者，把听读、语法理解、闭卷默写和定时复习放在一起。</p></div></section><section class="band"><div class="wrap static"><h2>三门课程</h2><ul>' + COURSES.map(c => '<li><a href="' + c.dir + '">' + esc(c.name) + '（' + c.lv + '）</a>：' + esc(c.desc) + ' 共 ' + DATA[c.id].items.length + ' ' + DATA[c.id].unit + '。</li>').join('') + '</ul><h2 style="margin-top:20px">学习方法</h2><ol>' + methodText.map(([t, x]) => '<li><b>' + t + '</b>：' + x + '</li>').join('') + '</ol></div></section>' }));
add(page({ file: 'courses.html', url: '/courses', view: 'courses', cur: 'courses', title: '英语课程与学习路线：初学英语100句、B1、B2 入门 · DeepMem English', desc: 'DeepMem English 三门课程由浅入深：初学英语100句（A1）、如何运营短视频（B1）、一天开启人生改变（B2 入门）。每一句都按听读理解、闭卷默写、定时复习来学。',
  jsonld: [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: COURSES.map((c, k) => ({ '@type': 'ListItem', position: k + 1, url: ORIGIN + c.dir, name: c.name })) }],
  body: '<section class="band"><div class="wrap static"><h1>学习路线</h1><ul>' + COURSES.map(c => '<li><a href="' + c.dir + '">' + esc(c.name) + '（' + c.lv + '）</a>：' + esc(c.desc) + '</li>').join('') + '</ul></div></section>' }));
add(page({ file: 'review.html', url: '/review', view: 'review', cur: 'review', noindex: true, title: '今日复习 · DeepMem English', desc: '查看三门课程今天到期的复习，通过独立默写巩固记忆。', body: simple('今日复习', '第一次独立写对后，在第 1、3、5、9、15 天复习。') }));
add(page({ file: 'words.html', url: '/words', view: 'words', cur: 'words', noindex: true, title: '错词本 · DeepMem English', desc: '默写时漏掉或写错的单词，听音频写出，连续两次写对就算记住。', body: simple('错词本', '默写和复习时写错的单词会收进这里。') }));
add(page({ file: 'method.html', url: '/method', view: 'method', cur: 'method', title: '英语默写学习法：听读、闭卷默写、间隔复习五步法 · DeepMem English', desc: 'DeepMem 的五步学习法：多听多读、隐藏默写、对照找错、反复写对，并在第 1、3、5、9、15 天定时复习，把英语句子从短期记忆变成长期记忆。',
  jsonld: [{ '@context': 'https://schema.org', '@type': 'HowTo', name: '用默写和间隔复习记牢英语句子', inLanguage: 'zh-CN', step: methodText.map(([t, x], k) => ({ '@type': 'HowToStep', position: k + 1, name: t, text: x })) }],
  body: '<section class="band"><div class="wrap static"><h1>一次只学一句，写对了才算会</h1><ol>' + methodText.map(([t, x]) => '<li><b>' + t + '</b>：' + x + '</li>').join('') + '</ol></div></section>' }));
write('404.html', fs.readFileSync(path.join(OUT, 'method.html'), 'utf8').replace(/<title>[^<]*<\/title>/, '<title>没有找到这一页 · DeepMem English</title>').replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">').replace(/<script type="application\/ld\+json">.*?<\/script>/g, '').replace(/<main id="app" tabindex="-1">[\s\S]*?<\/main>/, '<main id="app" tabindex="-1"><section class="band"><div class="wrap"><h1>没有找到这一页</h1><p><a href="/">回到学习台</a></p></div></section></main>').replace('"page":{"view":"method"}', '"page":{"view":"notfound"}'));
for (const c of COURSES) {
  const d = DATA[c.id];
  const course = { '@context': 'https://schema.org', '@type': 'Course', name: c.name, description: c.desc + ' 共 ' + d.items.length + ' ' + d.unit + '，每' + d.unit + '配英文朗读、中文翻译和语法讲解，并通过默写与间隔复习巩固。', url: ORIGIN + c.dir, inLanguage: 'en', educationalLevel: c.lv, provider: ORG, isAccessibleForFree: true, hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT10M' }, offers: { '@type': 'Offer', category: 'Free', price: 0, priceCurrency: 'CNY' } };
  add(page({ file: c.dir.slice(1) + 'index.html', url: c.dir, view: 'dir', cid: c.id, cur: 'courses', title: c.name + '（' + c.lv + '）全部' + d.items.length + d.unit + '目录：中英对照、翻译与语法 · DeepMem English', desc: cut(c.desc + ' 共 ' + d.items.length + ' ' + d.unit + '，按 ' + d.groups.length + ' 个' + (c.id === '100' ? '主题' : '章节') + '编排：' + d.groups.join('、'), 150),
    jsonld: [course, crumbs([['DeepMem English', '/'], ['课程', '/courses'], [c.name, c.dir]])],
    body: '<section class="band"><div class="wrap static">' + crumbHTML([['DeepMem English', '/'], ['课程', '/courses'], [c.name, c.dir]]) + '<p class="lvl" style="margin-top:12px">' + c.lv + '</p><h1>' + esc(c.name) + '</h1><p class="mut">' + esc(c.desc) + '</p>' + d.groups.map((g, gi) => '<h2 style="margin-top:24px">' + esc(g) + '</h2><ul class="list">' + d.items.filter(it => it.g === gi).map(it => '<li><a href="' + link('lesson', c.id, it.i) + '"><span></span><span class="n">' + shortNo(d, it) + '</span><span><span class="en" lang="en">' + esc(it.en) + '</span><span class="zh">' + esc(it.zh) + '</span></span></a></li>').join('') + '</ul>').join('') + '</div></section>' }));
  d.items.forEach((it, k) => {
    const url = link('lesson', c.id, it.i), prev = d.items[k - 1], next = d.items[k + 1], lb = label(d, it);
    const head = c.id === '100' ? it.en : firstSentence(it.en);
    const title = cut(head, 56) + '｜' + c.name + lb.replace(/\s+/g, '') + '翻译与语法';
    const desc = cut(it.zh + ' ' + c.name + lb + '：英文原文、中文翻译' + (it.gr.length ? '、语法（' + it.gr.map(g => g[0]).join('、') + '）' : '') + (it.wd.length ? '、重点词汇 ' + it.wd.map(w => w[0]).join('、') : '') + '，配 Jenny 美式朗读和默写练习。', 155);
    const trail = [['DeepMem English', '/'], [c.name, c.dir], [lb, url]];
    const body = '<section class="band"><div class="wrap static">' + crumbHTML(trail) + '<h1 style="margin-top:12px">' + lb + (it.t && c.id === '100' ? '：' + esc(it.t) : '') + '</h1>' + (it.sec ? '<p class="mut" lang="en">' + esc(it.sec) + '</p>' : '') + '<p class="en" lang="en">' + esc(it.en) + '</p>' + (it.ipa ? '<p class="ipa" lang="en">' + esc(it.ipa) + '</p>' : '') + '<h2 style="margin-top:20px">中文翻译</h2><p>' + esc(it.zh) + '</p>'
      + (it.ch.length ? '<h2 style="margin-top:20px">关键短语</h2><ul>' + it.ch.map(([e, z]) => '<li><span lang="en">' + esc(e) + '</span>：' + esc(z) + '</li>').join('') + '</ul>' : '')
      + (it.gr.length ? '<h2 style="margin-top:20px">语法讲解</h2><ul>' + it.gr.map(([t, x]) => '<li><b>' + esc(t) + '</b>：' + esc(x) + '</li>').join('') + '</ul>' : '')
      + (it.wd.length ? '<h2 style="margin-top:20px">重点词汇</h2><ul>' + it.wd.map(([w, p, z]) => '<li><span lang="en">' + esc(w) + '</span> ' + (p ? '/' + esc(p.replace(/^\/|\/$/g, '')) + '/ ' : '') + esc(z) + '</li>').join('') + '</ul>' : '')
      + '<p class="acts">' + (prev ? '<a href="' + link('lesson', c.id, prev.i) + '">上一' + d.unit + '：' + esc(cut(prev.en, 40)) + '</a> ' : '') + (next ? '<a href="' + link('lesson', c.id, next.i) + '">下一' + d.unit + '：' + esc(cut(next.en, 40)) + '</a>' : '') + '</p></div></section>';
    add(page({ file: url.replace(/^\//, '') + '.html', url, view: 'lesson', cid: c.id, i: it.i, cur: 'courses', type: 'article', title, desc, body,
      keywords: [c.name, '英语句子', '中文翻译', '英语语法', ...it.gr.map(g => g[0]), ...it.wd.map(w => w[0])].join(','),
      seed: { cid: c.id, unit: d.unit, groups: d.groups, item: it },
      jsonld: [{ '@context': 'https://schema.org', '@type': 'LearningResource', name: lb + (it.t ? '：' + it.t : '') + ' - ' + cut(head, 80), headline: cut(head, 100), description: desc, url: ORIGIN + url, inLanguage: ['en', 'zh-CN'], learningResourceType: c.id === '100' ? '例句精讲' : '段落精读', educationalLevel: c.lv, teaches: it.gr.map(g => g[0]).concat(it.wd.map(w => w[0])).slice(0, 8), text: it.en, isAccessibleForFree: true, isPartOf: { '@type': 'Course', name: c.name, url: ORIGIN + c.dir }, provider: ORG }, crumbs(trail)] }));
  });
}

// 6. PWA, sitemap, robots, headers
write('manifest.webmanifest', JSON.stringify({ id: '/', name: 'DeepMem English', short_name: 'DeepMem', description: '用默写和间隔复习记牢英语', lang: 'zh-CN', start_url: '/', scope: '/', display: 'standalone', orientation: 'portrait', background_color: '#f4f5ee', theme_color: '#064e3b', icons: [{ src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/assets/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }], shortcuts: [{ name: '今日复习', url: '/review' }, { name: '错词本', url: '/words' }] }, null, 1));
const shells = ['/', '/review', '/words', '/method', '/courses', ...COURSES.map(c => c.dir), ...COURSES.map(c => ROUTES[c.id][0])];
const precache = [...shells, '/manifest.webmanifest', '/assets/icon-192.png', '/assets/dm.css?v=' + VER, '/assets/dm.js?v=' + VER, '/assets/dm-routes.js?v=' + VER, ...COURSES.flatMap(c => ['/dm-data/' + c.id + '.json?v=' + VER, '/dm-data/' + c.id + '-audio.json?v=' + VER, '/dm-data/' + c.id + '-words.json?v=' + VER])];
write('sw.js', `// DeepMem English service worker ${VER}
const V='dm-${VER}',AUDIO='dm-audio',PRE=${JSON.stringify(precache)},SHELLS=${JSON.stringify(Object.fromEntries(COURSES.map(c => [c.dir, ROUTES[c.id][0]])))};
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(PRE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('dm-')&&k!==V&&k!==AUDIO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Safari's <audio> asks for byte ranges; answer them from the full cached file.
async function ranged(req,res){const h=req.headers.get('range');if(!h||!res||res.status!==200)return res;const buf=await res.arrayBuffer(),n=buf.byteLength,m=/bytes=(\\d*)-(\\d*)/.exec(h)||[];let s=m[1]?+m[1]:0,t=m[2]?Math.min(+m[2],n-1):n-1;if(!m[1]&&m[2]){s=Math.max(0,n-+m[2]);t=n-1}
return new Response(buf.slice(s,t+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mpeg','Content-Range':'bytes '+s+'-'+t+'/'+n,'Content-Length':String(t-s+1),'Accept-Ranges':'bytes'}})}
async function audio(req){const c=await caches.open(AUDIO),url=req.url.split('#')[0];let res=await c.match(url,{ignoreSearch:false});if(!res){try{res=await fetch(url);if(res.ok&&res.status===200)await c.put(url,res.clone());else return fetch(req)}catch(e){return new Response('',{status:504})}}return ranged(req,res)}
async function page(req){const c=await caches.open(V);try{const res=await fetch(req);if(res.ok)c.put(req,res.clone());return res}catch(e){const p=new URL(req.url).pathname;let m=await c.match(req,{ignoreSearch:true});if(m)return m;
for(const d in SHELLS)if(p.startsWith(d)){m=await c.match(SHELLS[d])||await c.match(d);if(m)return m}
return (await c.match('/'))||new Response('<h1>没有网络</h1><p>这一页还没有缓存，联网后再打开。</p>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}})}}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
if(r.mode==='navigate'){e.respondWith(page(r));return}
if(/\\.mp3$/i.test(u.pathname)){e.respondWith(audio(r));return}
if(u.pathname.startsWith('/assets/')||u.pathname.startsWith('/dm-data/')||u.pathname==='/manifest.webmanifest'){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})))}});
`);
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => '<url><loc>' + ORIGIN + encodeURI(u) + '</loc><lastmod>' + TODAY + '</lastmod></url>').join('\n') + '\n</urlset>\n');
{
  const old = has('robots.txt') ? fs.readFileSync(path.join(SRC, 'robots.txt'), 'utf8') : 'User-agent: *\nAllow: /\n';
  const lines = old.split(/\r?\n/).filter(l => l.trim() && !/^sitemap:/i.test(l.trim()));
  write('robots.txt', lines.join('\n') + '\nSitemap: ' + ORIGIN + '/sitemap.xml\n');
}
const headers = '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/dm-data/*\n  Cache-Control: public, max-age=31536000, immutable\n/dm-audio/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n/manifest.webmanifest\n  Content-Type: application/manifest+json\n';
if (!has('_headers')) write('_headers', headers); else log('提示：保留了原有 _headers，可参考 README 加入缓存规则');

log('\n生成完成：' + (urls.length + 3) + ' 个页面（其中 ' + urls.length + ' 个写入 sitemap），版本 ' + VER);
report.forEach(r => log('  ' + r));
log('\n本地预览：node serve.mjs ' + path.relative(process.cwd(), OUT) + '  然后打开 http://localhost:8080');
log('上线后：在 Google Search Console 和百度搜索资源平台提交 ' + ORIGIN + '/sitemap.xml');
