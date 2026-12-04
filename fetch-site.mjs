#!/usr/bin/env node
// Downloads everything build.mjs needs from the live site: course data, audio maps,
// routes, icons and every recorded mp3 the maps point to.
//
//   node fetch-site.mjs [--from https://deepmem.net] [--out ./site]
//
// Requires Node 18+. Safe to run again: files already downloaded are skipped.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const FROM = opt('from', 'https://deepmem.net').replace(/\/$/, '');
const OUT = path.resolve(opt('out', './site'));
const SCRIPTS = ['data.js', 'video-data.js', 'b2-data.js', 'audio-map.js', 'video-audio-map.js', 'b2-audio-map.js', 'word-audio-map-100.js', 'word-audio-map-short-video.js', 'word-audio-map-b2.js', 'routes.js'];
const OPTIONAL = ['logo.svg', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'robots.txt'];

async function get(rel, required) {
  const f = path.join(OUT, rel);
  if (fs.existsSync(f) && fs.statSync(f).size > 0) return 'skip';
  for (let t = 1; t <= 3; t++) {
    try {
      const r = await fetch(FROM + '/' + rel.split('/').map(encodeURIComponent).join('/'));
      if (r.status === 404) { if (required) throw Error('404'); return 'missing'; }
      if (!r.ok) throw Error('HTTP ' + r.status);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
      return 'ok';
    } catch (e) { if (t === 3) { if (required) { console.error('下载失败：' + rel + '（' + e.message + '）'); process.exit(1); } return 'fail'; } await new Promise(r => setTimeout(r, 800 * t)); }
  }
}
fs.mkdirSync(OUT, { recursive: true });
console.log('从 ' + FROM + ' 下载到 ' + OUT);
for (const f of SCRIPTS) { await get(f, true); console.log('  ' + f); }
for (const f of OPTIONAL) await get(f, false);

// every audio file referenced by the maps (inline data: audio is handled by build.mjs)
const files = new Set();
for (const f of SCRIPTS.filter(n => /audio-map/.test(n))) {
  const ctx = { window: {} }; vm.createContext(ctx);
  const m = vm.runInContext(fs.readFileSync(path.join(OUT, f), 'utf8') + '\n;(typeof audioFiles!=="undefined"?audioFiles:typeof jennyWordFiles!=="undefined"?jennyWordFiles:{})', ctx);
  for (const v of Object.values(m)) if (typeof v === 'string' && !/^data:/.test(v) && !/^https?:/.test(v)) files.add(v.replace(/^\.?\//, ''));
}
const list = [...files];
let done = 0, failed = [];
const q = list.slice();
const work = async () => { while (q.length) { const f = q.shift(); const r = await get(f, false); if (r === 'fail' || r === 'missing') failed.push(f); done++; if (done % 25 === 0 || done === list.length) process.stdout.write('\r  录音 ' + done + ' / ' + list.length); } };
await Promise.all([1, 2, 3, 4, 5, 6].map(work));
console.log('\n完成。' + (failed.length ? failed.length + ' 个录音没下载到（构建后这些句子会用浏览器语音）：\n  ' + failed.slice(0, 10).join('\n  ') + (failed.length > 10 ? '\n  …' : '') : '全部录音已下载。'));
console.log('下一步：node build.mjs --src ' + path.relative(process.cwd(), OUT) + ' --out dist');
