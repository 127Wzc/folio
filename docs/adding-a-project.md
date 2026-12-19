# 新作品接入规范

一个作品 = 一个数据文件 + 一个架构场景 + 一组截图（+ 可选交互演示）。
所有展示内容都是数据，列表、详情页、上下篇和章节编号自动生成，不写布局代码。

## 1. 需要提供的信息清单

| 模块 | 字段 | 必填 | 要求 |
| --- | --- | --- | --- |
| 标识 | `id` | 是 | 小写连字符；决定 `#/case/<id>`、截图目录 `public/shots/<id>/`、架构数据文件名 |
| | `no` | 是 | 两位序号，按展示顺序 `01`、`02`… |
| | `name` / `title` | 是 | 列表用短名；详情页大标题可更完整 |
| | `blurb` | 是 | 一句话说清「做什么 + 关键手段」，列表与详情页共用 |
| 标签 | `tags` | 是 | 2–4 个：开源/私有状态、语言或框架、领域；`cls` 可选 `tag-open` / `tag-live` / `tag-private` |
| | `meta` | 是 | 4 组 `[键, 值]`：角色、形态、技术、状态 |
| 主张 | `points` | 是 | 3 条短句，列表页/卡片用 |
| | `highlights` | 是 | 3 个技术亮点：`{ k, title, desc }`；`k` 是全大写英文标签，`desc` 写 2–3 句技术取舍，不写口号 |
| 架构 | `diagram` | 是 | 架构场景 key，对应 `src/data/architectures/<id>.ts`（见第 2 节） |
| 实证 | `visual` | 是 | 列表缩略图，用 `shot(id, "overview")`；`h` 填 1600 宽下的固有高度，用于详情页首图预留比例、避免加载跳动 |
| | `film` | 可选 | 项目导览影片：`{ kind: "video", src: video(id, name), poster: videoPoster(id, name), label, duration?, caption }`；渲染在首图之后、亮点之前，适合放完整功能导览 |
| | `gallery` | 建议 | 3–10 项真实界面截图（也支持影片条目）：截图 `{ src, label, caption }`；影片 `{ kind: "video", src: video(id, name), poster: videoPoster(id, name), label, caption }`；caption 说清这一页解决什么问题 |
| | `demo` | 可选 | 交互演示 key，在 `types.ts` 的 `DemoKey` 和 `case-overlay.ts` 的 `DEMOS` 登记 |
| 取舍 | `notesTitle` / `notes` | 建议 | 2–4 条技术选型或设计取舍：`{ title, desc }`，回答「为什么不是另一种做法」 |
| 结果 | `stats` | 是 | 3 个可验证数字：`{ v, l }` |
| 链接 | `links` / `linksNote` | 可选 | `kind: "repo" \| "live"`；私有项目不填 `links`，用 `linksNote` 写「代码私有 · 未公开仓库」 |
| 边界 | `note` | 可选 | 脱敏、数据清理、演示环境等一句说明 |

## 2. 架构图规范（Three.js 场景）

架构图不是截图，也不是独立文档：它在详情页「亮点」之后作为可交互小节挂载。
渲染器统一在 `src/three/architecture.ts`，新作品只提供声明式数据。

### 2.1 文件与注册

1. 新建 `src/data/architectures/<id>.ts`，导出 `ArchScene`；
2. 在 `src/data/architectures/index.ts` 的 `ARCH_SCENES` 里登记一行；
3. 在 `src/data/types.ts` 的 `ArchKey` 联合类型里加入 `<id>`；
4. 在 `src/data/projects/<id>.ts` 里写 `diagram: "<id>"`。

### 2.2 必须回答的 4 个问题

一张图控制在 6–9 个节点、6–10 条连线，按「入口 → 核心运行时 → 数据 / 外部依赖」组织：

1. **谁调用它**：入口节点（CLI / Web / 宿主消息 / 外部 API / MCP…）；
2. **核心运行时是什么**：状态机、调度器、服务层或编排器，用 `tone: "accent"` 标出，全图只标 1 个；
3. **数据落在哪、外部依赖是谁**：数据库、向量库、存储端点、模型供应商等，用 `tone: "data"` 标出；
4. **关键约束是什么**：`constraints` 写 3 条，必须是能落到实现上的边界（如「启动冻结参数」「人工纠正不被自动覆盖」「超预算强制 finalizing」），不写泛泛的优点。

### 2.3 数据字段

```ts
import type { ArchScene } from "../../three/architecture";

export const demoArch: ArchScene = {
  eyebrow: "DEMO / ARCHITECTURE",
  tags: ["关键词一", "关键词二", "关键词三"],
  caption: "一句话读图说明：数据从哪里进、经过什么、落到哪里。",
  constraints: ["关键约束 1", "关键约束 2", "关键约束 3"],
  nodes: [
    {
      id: "entry",                 // 连线引用用，唯一
      x: 28, y: 24, w: 248, h: 90, // 960×540 布局坐标（左上角 + 宽高）
      title: "接入层",
      rows: [
        { t: "宿主消息 · Web 管理台" },
        { t: "model_decision → tool_execution", mono: true, accent: true }, // 可选
      ],
      tone: "default",             // default | accent | data
      tip: "悬停时显示在 HUD 里的一句话说明",
    },
  ],
  links: [
    { from: "entry", to: "runtime", label: "请求" },
    { from: "runtime", to: "store", label: "写入", bi: true },
    // 可选：fromSide/toSide、fromAt/toAt、labelOffset
  ],
};
```

### 2.4 视觉与布局约定

- **画布**：布局坐标固定 `960×540`（16:9），四周留 24–48 边距；
- **节点尺寸**：宽度 248–300，单行高度 84–90，多行 146–170；宽节点（如服务层）可到 864；
- **文字密度**：每个节点 1 个标题 + 2–5 行短句；单行不超过约 20 个汉字（宽节点除外）；长流程用 `mono` 行；
- **配色**：`accent` 仅用于核心运行时（金棕），`data` 用于持久化/存储（暗绿），其余走默认灰蓝；
- **连线**：主链路 6–10 条；双向依赖加 `bi: true`；标签 2–5 个字，放在连线中点；短间距（<40px）不加标签；
- **动效与交互**：入场渐显、节点轻微浮动、粒子沿连线流动、指针悬停或点击/触摸节点固定高亮节点与相邻连线、指针移动带来轻微透视倾斜；画布可聚焦，方向键切换节点、Enter 固定、Esc 取消——这些由渲染器统一处理，场景数据里不写动画代码；移动端画布保持 720px 宽并支持横向滑动；
- **无障碍**：`prefers-reduced-motion` 下自动渲染静态帧；WebGL 不可用时自动降级为节点文字卡片。

## 2.5 数据边界

项目数据与架构场景是仓库内的静态文案，会直接插入详情页的 `innerHTML` 与 Canvas 文本。只接受仓库内维护的内容，不要把这些字段接到外部输入、评论或未转义的接口数据上。

## 3. 截图与视频规范

```bash
# 原始 PNG 放 raw/<project-id>/，压缩到 public/shots/<project-id>/<shot-id>.jpg
npm run shots:build -- --only <project-id>
npm run shots:check
```

- 成品宽 1600、JPEG q82、单张 ≤ 420KB；文件名全小写连字符，不带项目前缀；
- 展示顺序由 `gallery` 数组决定，截图与视频可混排；整段导览影片放 `film` 字段，会作为「导览影片」小节排在首图之后、亮点之前；
- 真实界面截图，涉及私有数据打码或用合成数据替代。

视频走同一套约定（`src/ui/gallery.ts` 统一渲染，无需为单个项目写播放器）：

```bash
# 原始视频放 raw/videos/<project-id>/<video-id>.mp4
npm run videos:build -- --only <project-id> --poster 2.5
```

- 产物：`public/videos/<project-id>/<video-id>.mp4`（H.264、≤1920 宽、≤30fps、CRF 25、faststart、保留章节元数据）与同名 `.jpg` 封面（宽 1600）；
- 数据引用：`video("<project-id>", "<video-id>")` 与 `videoPoster("<project-id>", "<video-id>")`；`film` 字段与 `gallery` 里的视频条目共用 `src/ui/video.ts` 播放器组件；
- 大陆访问加速：设置构建环境变量 `VITE_VIDEO_CDN=https://cdn.example.com/videos`（目录结构与 `public/videos/` 一致），`video()` 会自动拼接 CDN 地址；加 `fallback: videoLocal(id, name)` 可在 CDN 失败时回退站内文件；
- 单段 ≤ 30MB；切换条目或关闭案例时自动暂停，重新切回保留播放进度；
- 键盘 ← → 切换条目，焦点在视频内时留给原生播放器做快进 / 快退。

## 4. 接入步骤

1. **截图 / 视频**：`raw/<id>/` → `npm run shots:build -- --only <id>`；`raw/videos/<id>/` → `npm run videos:build -- --only <id>`；
2. **架构数据**：写 `src/data/architectures/<id>.ts`，在 `ARCH_SCENES` 和 `ArchKey` 登记；
3. **作品数据**：新建 `src/data/projects/<id>.ts`，填齐第 1 节字段，图片一律用 `shot()`；
4. **注册顺序**：在 `src/data/projects.ts` 的 `PROJECTS` 数组里按展示顺序加一行；
5. **可选演示**：在 `src/ui/` 新建 `*-demo.ts`，到 `case-overlay.ts` 的 `DEMOS` 注册，`DemoKey` 登记；
6. **校验**：`npm run shots:check` → `npm run arch:check` → `npm run build`。

## 5. 合并前自查清单

- [ ] `id` 在 `PROJECTS`、截图目录、架构文件名、`ArchKey` 四处一致
- [ ] 架构图有 1 个 `accent` 核心节点、至少 1 个 `data` 节点、3 条可执行约束
- [ ] 每个节点有 `tip`，悬停 / 点击 HUD 能说清职责或边界
- [ ] 连线标签不压住节点文字，短间距连线不加标签
- [ ] 亮点写「技术取舍」，不是功能罗列；`notes` 至少回答一个「为什么不选另一种」
- [ ] `stats` 的数字能从实现或截图里对上
- [ ] 私有项目不暴露仓库、域名、令牌、真实商品/订单数据
- [ ] 视频有同名封面且 ≤ 30MB，`gallery` 中通过 `video()` / `videoPoster()` 引用
- [ ] `npm run shots:check`、`npm run arch:check` 无错误，`npm run build` 通过
