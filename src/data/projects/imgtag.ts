import { shot } from "../shots";
import type { Project } from "../types";

export const imgtag: Project = {
  id: "imgtag",
  no: "03",
  name: "ImgTag",
  title: "ImgTag",
  blurb:
    "视觉模型生成标签，pgvector 做语义检索，人工纠正再反哺标签体系。",
  tags: [
    { text: "开源 · MIT", cls: "tag-open" },
    { text: "线上可用", cls: "tag-live" },
    { text: "FastAPI" },
    { text: "pgvector" },
  ],
  points: [
    "三级标签 + 来源追踪，AI 与人工分开",
    "主体纠正触发向量重建，不被自动覆盖",
    "本地 / S3 多端点存储与自动备份",
  ],
  meta: [
    ["角色", "全栈 / 独立开发"],
    ["形态", "Web 应用 + 外部 API"],
    ["技术", "FastAPI · pgvector · Vue 3"],
    ["状态", "开源 · MIT"],
  ],
  highlights: [
    {
      k: "TAXONOMY",
      title: "标签体系与来源",
      desc:
        "三级标签带来源标记（AI / 用户）与使用统计，模型迭代时可以只重算 AI 部分，不覆盖人工结论。",
    },
    {
      k: "MEMORY",
      title: "主体记忆与纠正",
      desc:
        "人物、地标、动物等主体词典；人工确认后挂接主名称标签并触发向量重建，且不会被后续自动匹配覆盖。",
    },
    {
      k: "GOVERNANCE",
      title: "建议—审批与存储",
      desc:
        "非上传者只能提建议，管理员审批后落地并同步重建向量；本地与 S3 兼容端点并存，可自动备份。",
    },
  ],
  stats: [
    { v: "3", l: "级标签体系" },
    { v: "3", l: "种部署镜像" },
    { v: "3", l: "种接入方式" },
  ],
  visual: {
    src: shot("imgtag", "explore"),
    alt: "ImgTag 图片探索页面",
    h: 885,
  },
  gallery: [
    {
      src: shot("imgtag", "dashboard"),
      label: "仪表盘",
      caption:
        "图片总数、待处理队列、今日上传与队列状态一屏看完；下面是分析进度、分辨率分布与热门标签，积压一眼可见。",
    },
    {
      src: shot("imgtag", "library"),
      label: "我的图库",
      caption:
        "图库是第一入口：分类筛选 + 每张图就地摊开标签，批量选择、排序、上传都在这一页，不用先进详情。",
    },
    {
      src: shot("imgtag", "detail"),
      label: "图片详情",
      caption:
        "右侧抽屉给出 AI 长描述、分类、标签组与元数据（尺寸、大小、创建时间）；描述和标签都能就地改，主体确认在这里挂接。",
    },
    {
      src: shot("imgtag", "upload"),
      label: "上传",
      caption:
        "图片 / ZIP / URL 三种入口，选分类、存储端点、是否公开，AI 分析开关就在同一行；传完即排队。",
    },
    {
      src: shot("imgtag", "tags"),
      label: "标签管理",
      caption:
        "主分类、分辨率、普通标签三档分开管，2106 个标签带使用计数；删除被主体引用的标签会被拦下。",
    },
    {
      src: shot("imgtag", "subjects"),
      label: "主体管理",
      caption:
        "人物、地标、动物、物品等主体词典：主名称、别名、外观描述与提炼规则都在这里维护。",
    },
    {
      src: shot("imgtag", "mcp"),
      label: "连接 MCP",
      caption:
        "把图库接进 Cursor / VS Code 等 MCP 客户端：选图片范围（公开库或公开 + 私有），复制配置即可读。",
    },
    {
      src: shot("imgtag", "storage"),
      label: "存储端点",
      caption:
        "local 与 rustfs（S3 兼容）两个端点并存，各自报健康状态与图片数；优先级加权重决定写入顺序，同步按钮做对齐。",
    },
    {
      src: shot("imgtag", "settings"),
      label: "系统设置",
      caption:
        "设置分成视觉模型、向量嵌入、用户管理、系统维护四块；改向量维度或权限开关后触发重建，进度在同一页跟进。",
    },
  ],
  links: [
    { label: "GitHub 仓库", href: "https://github.com/127Wzc/ImgTag", kind: "repo" },
    { label: "线上演示", href: "https://imag-tag.559558.xyz/", kind: "live" },
  ],
  diagram: "imgtag",
  demo: "imgtag",
  note:
    "线上演示是自建实例，数据随时可能被清理；默认管理员账号见仓库 README，建议只浏览、不要上传私人照片。",
};
