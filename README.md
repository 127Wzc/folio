# Warden·Cusp · Folio

个人作品集：单页 + hash 路由的案例详情（`#/case/<id>`），Three.js 首屏，纯静态产物。

线上：<https://127wzc.github.io/folio/>

## 本地开发

```bash
npm install
npm run dev          # http://localhost:5180
npm run shots:check  # 截图引用 / 孤儿 / 尺寸 / 体积校验（build 会自动跑）
npm run arch:check   # 架构场景校验：越界 / 重叠 / 连线引用 / 约束数量（build 会自动跑）
npm run build        # 类型检查 + 截图校验 + 架构校验 + 产物到 dist/
```

## 部署

产物是纯静态的 `dist/`：`base: "./"`，根域和子路径都能放；路由是 hash 模式，不需要 SPA 回退规则。

- **GitHub Pages**：推到 `main` 自动发布（`.github/workflows/deploy.yml`，仓库 Pages 的 Source 选 GitHub Actions）；
- **视频 CDN**：在仓库 Settings → Secrets and variables → Actions → Variables 里加 `VITE_VIDEO_CDN`（如 `https://cdn.example.com/videos`，目录结构与 `public/videos/` 一致），构建时视频地址自动走 CDN；本地回退文件保留，CDN 不可达时 `<video>` 自动切回站内 mp4；
- **Vercel / Netlify**：直接导入仓库，`vercel.json`、`netlify.toml` 已写好构建命令与输出目录，不用手填。

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/127Wzc/folio&project-name=warden-cusp-folio&repository-name=folio)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/127Wzc/folio)

缓存头三处一致：`/assets/*` 一年 `immutable`（文件名带 hash）、`/shots/*` 与 `/videos/*` 一周、`/index.html` 不缓存。

## 文件结构

```
folio/
├─ index.html              # 页面骨架：首屏 / 项目列表 / 联系
├─ src/
│  ├─ main.ts              # 入口：列表渲染、滚动进度、进场动画、短语轮播
│  ├─ style.css            # 样式入口，只有 @import
│  ├─ styles/              # tokens / shell / page / projects / case / demos / responsive
│  ├─ data/
│  │  ├─ projects.ts       # 作品索引：顺序与 projectById
│  │  ├─ projects/         # ★ 一个项目一个文件，互不混杂
│  │  │  ├─ yui.ts
│  │  │  ├─ wan.ts
│  │  │  └─ imgtag.ts
│  │  ├─ architectures/    # ★ 架构图数据：一个项目一个 Three.js 场景
│  │  │  ├─ index.ts       # ARCH_SCENES 注册表
│  │  │  ├─ yui.ts
│  │  │  ├─ wan.ts
│  │  │  └─ imgtag.ts
│  │  ├─ types.ts          # Project / Link / DemoKey / ArchKey 类型
│  │  ├─ shots.ts          # 预览素材约定：shot() / video() / videoPoster()
│  │  └─ quotes.ts         # 页尾轮播短语
│  ├─ three/
│  │  ├─ hero.ts           # 首屏粒子与星环
│  │  └─ architecture.ts   # 架构图 Three.js 渲染器（节点/连线/粒子/悬停）
│  └─ ui/
│     ├─ render.ts         # 列表与详情模板
│     ├─ case-overlay.ts   # 案例路由、滚动锁、演示与预览图挂载
│     ├─ gallery.ts        # 预览图浏览器：主图 + 缩略图条 + 说明
│     └─ *-demo.ts         # 案例内的交互演示
├─ public/shots/           # 成品截图：一个项目一个目录
│  ├─ yui/                 # 8 张（overview / models / tools / …）
│  ├─ wan/                 # 1 张（overview）
│  └─ imgtag/              # 10 张（explore / dashboard / library / …）
├─ public/videos/          # 成品视频 + 封面：一个项目一个目录
│  └─ yui/                 # demo.mp4 + demo.jpg
├─ docs/
│  └─ adding-a-project.md  # ★ 新作品接入规范：字段清单 / 架构图规范 / 自查清单
├─ raw/                    # 原始截图（中间文件，内容 gitignore，只留 README）
├─ scripts/
│  ├─ build-shots.mjs      # raw/ → public/shots/：宽 1600、JPEG q82
│  ├─ build-videos.mjs     # raw/videos/ → public/videos/：H.264 + faststart + 封面
│  ├─ check-shots.mjs      # 图片/视频引用存在性 / 孤儿文件 / 宽度 / 体积
│  └─ check-arch.mjs       # 架构场景校验：字段 / 越界 / 重叠 / 连线 / 约束
├─ vercel.json / netlify.toml
└─ .github/workflows/deploy.yml
```

## 截图与视频规范

**成品与素材分开，一个项目一个目录。** 成品进 `public/shots/`、`public/videos/`，原始素材留在 `raw/`（不入库、不部署）。

```
raw/<project-id>/<shot-id>.png            # 原始截图（中间文件）
        ↓  npm run shots:build
public/shots/<project-id>/<shot-id>.jpg   # 成品（宽 1600 / q82）

raw/videos/<project-id>/<video-id>.mp4    # 原始视频（中间文件）
        ↓  npm run videos:build
public/videos/<project-id>/<video-id>.mp4 # 网页视频（H.264 / ≤1920 / ≤30fps / CRF 25 / faststart）
public/videos/<project-id>/<video-id>.jpg # 封面（宽 1600 / JPEG）
```

| 规则 | 说明 |
| --- | --- |
| 目录名 | 与 `projects.ts` 的 `id` 一致：`yui` / `wan` / `imgtag` |
| 文件名 | 语义名，全小写连字符：`overview`、`daily-still`、`permissions`；**不再带项目前缀**（目录已经隔离） |
| 顺序 | 由 `projects.ts` 里 `gallery` 数组顺序决定，不靠文件名排序，改名不影响展示顺序 |
| 尺寸 | 宽 1600，高度按比例；单张 ≤ 420KB |
| 引用 | 只写 `shot("imgtag", "dashboard")`，不手写路径 |
| 禁止 | 手工往 `public/shots/` 塞文件、往 `public/shots/` 根上放散图、目录里出现 PNG |
| 视频 | `public/videos/<project-id>/<video-id>.mp4` + 同名 `.jpg` 封面；≤ 30MB；保留章节元数据 |
| 视频引用 | `video("yui", "demo")` + `videoPoster("yui", "demo")`；整段导览放 `film` 字段（首图之后、亮点之前），也可写进 `gallery` 与截图混排；`VITE_VIDEO_CDN` 配置后 `video()` 自动指向 CDN，`fallback: videoLocal(...)` 保留站内回退 |
| 画廊混排 | `gallery` 数组可同时放截图与视频，顺序即展示顺序；视频与截图共用主画框、缩略图条和 ← → 切换；播放器组件统一在 `src/ui/video.ts` |

两条命令：

```bash
npm run shots:build            # raw/ 全量压缩；--only imgtag 只做一个项目，--force 重做
npm run videos:build           # raw/videos/ 全量压制；--only yui、--poster <秒>、--force
npm run shots:check            # 图片/视频引用、孤儿、尺寸、体积；build 前置，有错直接挡住构建
```

`shots:check` 会打印每个项目的截图清单与顺序：

```
截图清单：
  yui       8 张  overview · models · tools · actions · permissions · memory · daily-still · rag
  wan       1 张  overview
  imgtag   10 张  explore · dashboard · library · detail · upload · tags · subjects · mcp · storage · settings

视频清单：
  yui       1 段  demo
```

## 加一个新作品

完整信息清单与架构图规范见 [docs/adding-a-project.md](docs/adding-a-project.md)。

分三步：截图 → 数据 → 校验。

**1. 截图 / 视频**：原始图丢进 `raw/<project-id>/`、原始视频丢进 `raw/videos/<project-id>/`，跑流水线，再补引用

```bash
mkdir -p raw/new-one && cp ~/Desktop/*.png raw/new-one/
npm run shots:build --only new-one

mkdir -p raw/videos/new-one && cp ~/Desktop/demo.mp4 raw/videos/new-one/
npm run videos:build --only new-one --poster 2.5
```

**2. 数据**：新建 `src/data/projects/<id>.ts`（照抄现有项目改），图片一律用 `shot()`；架构图在 `src/data/architectures/<id>.ts` 写声明式场景并到 `ARCH_SCENES` 登记；再到 `src/data/projects.ts` 的 `PROJECTS` 数组里按展示顺序加一行。

```ts
{
  id: "new-one", no: "04", name: "项目名", title: "详情页标题",
  blurb: "一句话说明（列表里一行）",
  tags: [{ text: "开源 · MIT", cls: "tag-open" }],
  points: ["亮点一", "亮点二"],
  meta: [["角色", "独立开发"], ["技术", "…"], ["状态", "…"]],
  highlights: [{ k: "KEY", title: "小标题", desc: "两三句技术取舍" }],
  stats: [{ v: "3", l: "说明" }],
  visual: { src: shot("new-one", "overview"), alt: "…", h: 1000 },  // h：1600 宽下的图片高度，预留首图比例防跳动
  film: { kind: "video", src: video("new-one", "demo"), poster: videoPoster("new-one", "demo"), label: "功能导览", duration: "2 分 10 秒", caption: "这段影片讲什么" },
  gallery: [{ src: shot("new-one", "dashboard"), label: "仪表盘", caption: "这张图在说什么" }],
  links: [{ label: "GitHub 仓库", href: "https://…", kind: "repo" }],  // kind: repo | live
  diagram: "imgtag",                                                    // 架构图 key，见 src/data/architectures/
  demo: "imgtag",                                                       // 可选，见 src/ui/
}
```

```ts
// src/data/projects.ts —— 加一行就接入，顺序即展示顺序
export const PROJECTS: Project[] = [yui, wan, imgtag, newOne];
```

**3. 校验**：`npm run shots:check`（缺图、孤儿图、宽度、体积一次报全）→ `npm run build`。

其余约定：

- 列表、详情页、上下篇都按数组顺序自动生成，不用动布局和 CSS；
- `gallery` 有值时详情页多一节「预览」：主图 + 缩略图条，点缩略图或按 ← → 切换，caption 跟随；缩略图条自动滚动到当前项；主图装在固定画框里（桌面 16:10、移动端 16:9，`object-fit: contain` + 同图模糊底衬），不同高度的截图切换时不会推挤下方内容；
- `links` 渲染成详情页头部的地址按钮（`repo` / `live` 两种配色）；私有项目不填 `links`，用 `linksNote` 写一句「代码私有 · 未公开仓库」；
- 需要交互演示：在 `src/ui/` 加一个 `*-demo.ts`，到 `case-overlay.ts` 的 `DEMOS` 里注册，`demo` 字段填对应 key（`DemoKey` 在 `types.ts` 登记，`DEMOS` 用 `satisfies` 强制对齐）；没有演示就不填 `demo`，详情页不会渲染「演示」小节；
- `notesTitle` / `notes` 可选，详情页会多一节技术选型；
- 截图用真实界面；涉及私有数据时打码，或用合成数据替代；小节编号按实际渲染顺序自动递增，插减小节不用改数字。
