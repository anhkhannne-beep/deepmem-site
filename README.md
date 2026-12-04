# DeepMem English 新版网站：部署包

这个包会把 deepmem.net 现有的网站文件转换成新版网站。原站的课程内容、Jenny 录音、logo 和网址都保持不变。

## 包里有什么

| 文件 | 作用 |
|---|---|
| `build.mjs` | 构建脚本：读取原站文件，生成新版网站 |
| `fetch-site.mjs` | 从线上网站下载构建需要的课程数据和录音（没有原网站文件时用） |
| `wrangler.worker.jsonc` | 网站由 Worker 托管时的上传配置 |
| `serve.mjs` | 本地预览服务器，网址规则和 Cloudflare Pages 一样（`/100/001` 对应 `100/001.html`） |
| `src/dm.js`、`src/dm.css` | 新版网站的全部代码和样式 |
| `src/icons.mjs` | 构建时画出 logo 图标和分享图（PNG） |

运行需要 Node.js 18 或更高版本，不用安装任何 npm 包。

## 最快的上线方法（三条命令）

在解压出来的 `deepmem-v2` 文件夹里打开终端，依次运行：

```
node fetch-site.mjs                                   # 从 deepmem.net 下载课程数据和全部录音到 site/
node build.mjs --src site --out dist                  # 生成新网站到 dist/
npx wrangler pages deploy dist --project-name=你的项目名   # 上传到 Cloudflare Pages
```

注意：上传的是 `dist` 文件夹，不是这个工具包本身。直接把工具包拖进 Cloudflare 后台，会提示「此上传程序暂不支持需要构建过程的项目」。`dist` 里的文件通常超过 1,000 个，后台拖拽上传最多只能 1,000 个，所以要用 Wrangler 上传。

如果 deepmem.net 在 Cloudflare 后台显示为 **Worker** 而不是 Pages 项目：把 `wrangler.worker.jsonc` 里的 `name` 改成那个 Worker 的名字，然后在同一个文件夹运行 `npx wrangler deploy -c wrangler.worker.jsonc`。

## 用 GitHub + Cloudflare 自动构建（不用在电脑上跑命令）

这个仓库可以直接连接 Cloudflare Pages。在 Pages 项目的构建设置中填写：

- 构建命令：`node fetch-site.mjs && node build.mjs --src site --out dist`
- 构建输出目录：`dist`
- 环境变量：`NODE_VERSION` = `20`

每次部署时，Cloudflare 都会从 deepmem.net 下载最新的课程数据和录音，然后生成新网站。以后只要修改仓库里的文件，网站就会自动重新上线。

## 部署步骤

1. **准备原站文件。** 把线上网站当前的完整文件放进一个文件夹，比如 `site/`。可以从 Cloudflare Pages 项目对应的代码仓库取，也可以从本地的上传目录取。文件夹里至少要有：
   - `data.js`、`video-data.js`、`b2-data.js`
   - `audio-map.js`、`video-audio-map.js`、`b2-audio-map.js`
   - `word-audio-map-100.js`、`word-audio-map-short-video.js`、`word-audio-map-b2.js`
   - `routes.js`
   - `audio-jenny/`、`audio-b2/` 两个录音文件夹，以及 `logo.svg`、`favicon.svg` 等图片
2. **构建。**
   ```
   node build.mjs --src site --out dist --origin https://deepmem.net
   ```
   跑完会显示每门课的条数、整句录音和单词录音的数量，并列出缺录音的条目。
3. **本地检查。**
   ```
   node serve.mjs dist
   ```
   打开 http://localhost:8080，试着学一句、默写、做一次复习。
4. **上线。** 把 `dist/` 整个部署到原来的 Cloudflare Pages 项目。如果需要回退，在 Cloudflare 后台把上一次部署重新设为正式版本即可。

以后修改了 `data.js` 等课程文件，重新运行第 2 步就行。

## 15 项优化分别在哪里

| # | 优化 | 做法 |
|---|---|---|
| 1 | 接回原站内容和录音 | 构建时读取原站的 `data.js` 和三个录音映射文件。整句录音和单词录音都用原站的 Jenny 录音，缺录音时才改用浏览器语音 |
| 2 | 保持原网址，利于搜索 | 每一课都生成独立页面，网址和原站一样（`/100/001`、`/b2/1-1` 等）。页面直接写好标题、描述和课文，不运行脚本也能被搜索引擎读到。另外生成了 `sitemap.xml`。原站的 canonical 指向 `chatgpt.site` 子域名，这次已改成 `https://deepmem.net` |
| 3 | 老用户进度不丢 | 直接使用原站的存储位置和格式：`tenlines-beginners-100-v1`、`deepmem-short-video-v1`、`deepmem-b2-entry-v1`、`deepmem-last-course`、`deepmem-reading-size-v2`。不需要迁移，新旧页面可以混着用。新功能的数据单独存在 `deepmem-v2` |
| 4 | 新用户有起步页 | 新用户看到的是起步页：选课程、定每日目标，旁边示范第 1 句 |
| 5 | 不依赖外部字体 | 只用系统字体，不加载 Google Fonts |
| 6 | 复习规则更合理 | 第一次就独立写对，才推进到下一档。写错过或看过原文的，写对后安排明天再复习一次。由原站旧记录（`legacy`）转来的条目，写对后从明天起重新排 5 次复习 |
| 7 | 查看原文后不能照抄 | 看过原文后，一开始输入原文就自动隐藏 |
| 8 | 补回原站的功能 | 整句音标（可折叠）、「随机一句」、四档字号（14 / 16 / 18 / 21 px，和原站一致） |
| 9 | 每日目标 | 每天新学 1、3、5 或 10 句，学习台的标题会按目标计算 |
| 10 | 错词本 | 默写时漏写或写错的单词自动收录。听音频写单词，连续写对两次就移到「已记住」 |
| 11 | 目录更好用 | 按组折叠，每组显示进度，可按状态筛选，有「跳到第一句未学」按钮 |
| 12 | 备份与恢复 | 在设置里复制一段备份文字，换设备时粘贴恢复。恢复前会校验格式，并要求再确认一次 |
| 13 | 深色模式和键盘操作 | 深色模式已检查。设置面板打开后，键盘焦点只在面板内循环，按 Esc 关闭 |
| 14 | 读屏软件友好 | 15 天复习条的每一天都有完整的文字说明 |
| 15 | 复习提醒 | 支持添加到手机桌面并离线使用，也可以下载每天定时提醒的日历文件（.ics） |

### 性能方面的改动

原站每个课程页都会一次性加载全部单词录音脚本，100 句约 11 MB，B2 约 15.8 MB。新版在构建时把内嵌在脚本里的音频拆成一个个小的 mp3 文件，放在 `dm-audio/`。页面打开后只在空闲时加载几 KB 的索引，点到哪个词才下载那个词的录音。

## 苹果手机桌面与离线

原站没有网页应用配置文件（manifest），也没有离线缓存（service worker）。所以 iPhone 添加到桌面时，只能记下添加那一刻的网址，以后每次都从那一页打开，没网也打不开。新版做了这些改动：

- **有完整的网页应用配置。** 添加到桌面后像 App 一样全屏打开，图标是原站 logo。长按图标可以直接进「今日复习」和「错词本」。
- **当天回到上次的位置。** 当天再次从桌面打开，会回到上次学习的页面和步骤，默写草稿也还在。第二天打开则进入学习台，先看当天的任务。
- **没有网络也能用。** 打开过的页面会自动缓存，没打开过的课程页也能离线显示。听过的录音会自动缓存，也可以在「设置 → 手机桌面与离线」里一次下载整门课的录音。iPhone 播放录音时会分段请求音频，缓存对这种请求也做了处理。
- **iPhone 的存储限制。** 桌面上的 DeepMem 和 Safari 里的 DeepMem 学习记录分开保存，这是 iOS 自身的限制。新用户从桌面第一次打开时，页面会提示用「备份文字」把 Safari 里的进度导入进来。

## SEO

- **网址和 canonical。** 所有页面保留原网址，canonical 统一指向 `https://deepmem.net`（原站误指向 chatgpt.site 子域名）。robots.txt 里的站点地图地址也一并修正。
- **标题和描述。** 课程页标题格式为「英文原句（过长会截断）｜课程名 + 第几句 + 翻译与语法」。描述包含中文翻译、语法点和重点词汇，长度控制在 155 字以内。
- **页面直接写好内容。** 每个页面都有唯一的 h1，以及面包屑、中文翻译、语法讲解、词汇，还有带原句的上一句、下一句链接，不运行脚本也能读到。
- **结构化数据。** 首页用 WebSite，课程目录用 Course，每一句或每一段用 LearningResource，学习法用 HowTo，并都带有面包屑 BreadcrumbList。
- **分享图。** 有 1200×630 的分享图 `assets/og.png`，微信、社交平台分享时会显示。
- **百度。** 加了适配移动端、禁止转码的标签。
- **个人页不收录。** 「今日复习」「错词本」是个人页面，设为不收录，也不写进 sitemap。
- **其他。** 生成了 404 页面，sitemap 带更新日期。
- **加载更快、不跳动。** 课程页把当前这一句的数据直接写在页面里，打开时立刻显示，不用等数据下载，页面也不会跳动。

**上线后请做：** 在 Google Search Console 和百度搜索资源平台验证网站，然后提交 `https://deepmem.net/sitemap.xml`。

## 需要注意

- **网址规则：** 如果不是部署在 Cloudflare Pages，服务器要能把 `/100/001` 映射到 `100/001.html`。Nginx 可以用 `try_files $uri $uri.html $uri/ =404;`。
- **课程条数：** 课程条数写在 `src/dm.js` 开头的 `COURSES` 里，目前是 100、72、119。课程增删条目后要同步修改。构建时如果发现条数不一致会给出提示。
- **会被替换的页面：** 首页、`review.html`、`method.html`、三门课的目录页和所有课程页会被新页面替换。录音、数据脚本、图片等其他文件都原样保留。
- **robots.txt 和 _headers：** `robots.txt` 会沿用原站的规则，只把 Sitemap 一行改成正确的地址。原站已有的 `_headers` 不会被改动，构建时会提示应该加入哪些缓存规则。
