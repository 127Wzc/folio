import { shot, video, videoLocal, videoPoster } from "../shots";
import type { Project } from "../types";

export const yui: Project = {
  id: "yui",
  no: "01",
  name: "yui-chat",
  title: "AI 群聊 Agent",
  blurb:
    "TRSS-Yunzai 的 AI 插件：多供应商模型、群记忆与工具循环，配一套 Web 管理台。",
  tags: [
    { text: "开源 · TypeScript", cls: "tag-open" },
    { text: "Agent" },
    { text: "群聊机器人" },
  ],
  points: [
    "五阶段状态机 + 执行运行时，管住重复调用与预算",
    "群记忆按日增量提炼，AI 整理后逐项审核",
    "任务选模 + 失败回退，配置与日志同后台",
  ],
  meta: [
    ["角色", "独立开发"],
    ["形态", "Yunzai 插件 + 管理台"],
    ["技术", "TypeScript · SQLite · MCP"],
    ["状态", "开源 · 运行中"],
  ],
  highlights: [
    {
      k: "AGENT LOOP",
      title: "工具循环的状态机",
      desc:
        "model_decision / tool_execution / finalizing / completed / completed_silent 五个阶段，配执行运行时管额度、重复调用守卫与无进展判断。",
    },
    {
      k: "MEMORY",
      title: "记忆与知识",
      desc:
        "个人记忆与群记忆分开存，独立模型混合召回，按日增量提炼，AI 整理后逐项审核；知识库按需检索。",
    },
    {
      k: "ROUTING",
      title: "模型路由与管理台",
      desc:
        "按任务选模、失败回退、流式输出与上下文压缩；配置、权限、对话测试、调用日志在同一个后台。",
    },
  ],
  notesTitle: "技术选型",
  notes: [
    {
      title: "不写死 Thought / Action 文本",
      desc: "直接消费各家模型的 tool_calls，换供应商不用重写提示词；循环只认结构化的停止原因与调用列表。",
    },
    {
      title: "状态机，不是工作流引擎",
      desc: "只在单次请求内收敛，不做跨进程持久化；completed 只代表模型步骤结束，业务成功看工具状态与投递回执。",
    },
    {
      title: "工具统一走 registry",
      desc: "每个工具声明 category / risk / policy，鉴权、超时与 agent signal 在运行时统一注入，业务代码不碰权限。",
    },
    {
      title: "三重预算",
      desc: "轮次、每轮工具调用数、token 上限同时约束，超限强制进 finalizing，避免模型在工具循环里空转。",
    },
  ],
  stats: [
    { v: "5", l: "阶段状态机" },
    { v: "3", l: "层职责拆分" },
    { v: "1", l: "套管理台" },
  ],
  visual: {
    src: shot("yui", "overview"),
    alt: "yui-chat Web 管理台首页",
    h: 1039,
    dim: true,
  },
  film: {
    kind: "video",
    src: video("yui", "demo"),
    fallback: videoLocal("yui", "demo"),
    poster: videoPoster("yui", "demo"),
    label: "功能导览影片",
    duration: "3 分 07 秒",
    caption:
      "完整导览：从首页运行状态、模型路由与记忆知识库，到权限、AI 能力，再到群聊实战与架构总览；带章节标记，可拖动进度条按段查看。",
  },
  gallery: [
    {
      src: shot("yui", "models"),
      label: "模型与回复",
      caption:
        "渠道与模型分开配：一个渠道挂多个模型，各自标视觉 / 工具 / 图片 / 决策能力，并指定默认回复与默认画图模型；支持测试连接与导入模型。",
    },
    {
      src: shot("yui", "tools"),
      label: "AI 能力",
      caption:
        "工具注册表：风险等级、重复保护、启用开关与可点选的角色圆点都在这一行，右上角实时算词元预算（13,927 词元 / 32 个工具）。",
    },
    {
      src: shot("yui", "actions"),
      label: "动作中心",
      caption:
        "把指令与能力连接成可一键执行的自定义动作：按分类管理状态与权限，内置图片创作、掷骰子、项目帮助等推荐模板，填好默认参数后只需一条指令。",
    },
    {
      src: shot("yui", "permissions"),
      label: "使用权限",
      caption:
        "34 项能力 × 普通用户 / 管理员 / 群主 / 主人四种角色的权限矩阵，逐项标风险等级与默认值；单个用户可加例外，不改角色规则。",
    },
    {
      src: shot("yui", "memory"),
      label: "记忆管理",
      caption:
        "按日提炼覆盖画成热力图：365 天里哪些天已提炼、失败或还没跑一眼看清；原始消息与提炼结果并排对照，可按时段重提炼。",
    },
    {
      src: shot("yui", "daily-still"),
      label: "日常定格",
      caption:
        "回复后 / 群聊旁观 / 冷场三种触发各自设概率，配 37 组情绪字典决定发哪一类图，决策模型单独指定。",
    },
    {
      src: shot("yui", "rag"),
      label: "知识库",
      caption:
        "召回测试把候选、向量相似度、融合分与重排结果摊开：召回候选 48 → 参与重排 20 → 达到最低分 10 → 最终返回 5，调阈值有据可依。",
    },
  ],
  links: [
    { label: "GitHub 仓库", href: "https://github.com/127Wzc/yui-chat", kind: "repo" },
  ],
  diagram: "yui",
  demo: "yui",
  note:
    "仓库公开、管理台不公开：线上实例只给自己用，所以这里没有演示地址；截图取自本地运行实例。",
};
