import { shot } from "../shots";
import type { Project } from "../types";

export const wan: Project = {
  id: "wan",
  no: "02",
  name: "采集与任务编排系统",
  title: "采集与任务编排系统",
  blurb:
    "把采集、多账号调度、代理治理和日志收进一个运行时。展示版为合成数据。",
  tags: [
    { text: "私有 · 脱敏演示", cls: "tag-private" },
    { text: "Python" },
    { text: "FastAPI" },
  ],
  points: [
    "代理按账号独占，服务重启后归属仍保留",
    "快抢 / 前期 / 回流 / 补货四段节奏",
    "启动冻结参数，进度落库，重启不重跑",
  ],
  meta: [
    ["角色", "架构 / 后端 / 前端"],
    ["形态", "CLI + Web 管理端"],
    ["技术", "FastAPI · Vue 3 · SQLite"],
    ["状态", "私有 · 脱敏"],
  ],
  highlights: [
    {
      k: "PROXY",
      title: "账号级代理独占",
      desc:
        "一条代理在有效期内只归一个账号，归属写入数据库，重启后仍保留；代理不足时等待补充，不退回直连。",
    },
    {
      k: "RETRY",
      title: "四段重试节奏",
      desc:
        "快抢固定间隔，前期递增、强限流退避，15 分钟后进回流；确认提前下架的目标单独走补货监控，每分钟最后 10 秒静默预留。",
    },
    {
      k: "STATE",
      title: "冻结参数与断点",
      desc:
        "启动冻结账号参数，运行中改配置只影响下次；成功进度落库，服务重启不自动重跑，结束记录失败也先释放资源。",
    },
  ],
  notesTitle: "为什么保留 CLI",
  notes: [
    {
      title: "无人值守",
      desc: "Web 是可视化入口，CLI 是服务器上的入口：一条命令跑一次，cron 或别的脚本直接调，不用开浏览器。",
    },
    {
      title: "同一份配置",
      desc: "CLI 与 Web 都走 ConfigManager，读同一份 .env 默认值加 SQLite 覆盖值，不存在网页改了、命令行没生效。",
    },
    {
      title: "排障可复现",
      desc: "出问题时把启动命令贴出来就能复现同一组参数；任务、账号执行记录和日志写进同一张表。",
    },
  ],
  stats: [
    { v: "4", l: "段重试节奏" },
    { v: "5", l: "配置命名空间" },
    { v: "1", l: "进程跑多账号" },
  ],
  visual: {
    src: shot("wan", "overview"),
    alt: "采集与任务编排系统 · 任务总览（脱敏）",
    h: 886,
    dim: true,
  },
  diagram: "wan",
  demo: "wan",
  note:
    "私有项目，展示版不连接任何真实目标：站点、域名、接口、令牌、商品与订单全部替换为合成数据，演示只播预置任务的时间轴与日志。",
};
