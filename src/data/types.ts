// 作品数据结构：所有项目文件共享这一份类型，聚合逻辑在 projects.ts。
import type { Clip, GalleryItem, Visual } from "./shots";

export type { Clip, GalleryItem, Shot, Visual } from "./shots";

/** 交互演示的 key：新增演示时在这里登记，case-overlay 的 DEMOS 会强制对齐 */
export type DemoKey = "yui" | "wan" | "imgtag";

/** 架构图 key：在 src/data/architectures/index.ts 的 ARCH_SCENES 里登记 */
export type ArchKey = "yui" | "wan" | "imgtag";

/** 对外链接：仓库 / 线上实例 */
export type Link = { label: string; href: string; kind?: "repo" | "live" };

export type Project = {
  /** 路由 id：同时决定 #/case/<id>、截图目录 public/shots/<id>/ */
  id: string;
  no: string;
  name: string;
  title: string;
  blurb: string;
  tags: { text: string; cls?: string }[];
  points: string[];
  meta: [string, string][];
  highlights: { k: string; title: string; desc: string }[];
  stats: { v: string; l: string }[];
  notesTitle?: string;
  notes?: { title: string; desc: string }[];
  visual: Visual;
  /** 可选：项目导览影片，渲染在首图之后、亮点之前 */
  film?: Clip;
  gallery?: GalleryItem[];
  links?: Link[];
  linksNote?: string;
  /** 可选：架构图 key，详情页会挂载对应的 Three.js 架构场景 */
  diagram?: ArchKey;
  /** 可选：没有交互演示的项目不填，详情页不会渲染「演示」小节 */
  demo?: DemoKey;
  note?: string;
};
