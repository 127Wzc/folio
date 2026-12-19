// 预览素材索引：路径只有这一处约定，业务数据里不手写文件路径。
//
// 目录规范（见 README「截图与视频规范」）：
//   public/shots/<project-id>/<shot-id>.jpg      截图
//   public/videos/<project-id>/<video-id>.mp4    网页视频（H.264 / faststart）
//   public/videos/<project-id>/<video-id>.jpg    视频封面（1600 宽）
//
// - <project-id> 与 PROJECTS 里的 id 一致，一个项目一个目录，互不混杂；
// - <shot-id> 用语义名（overview / models / permissions…），全小写连字符，
//   不再重复项目前缀；展示顺序由数据文件里的数组顺序决定，不靠文件名排序；
// - 中间文件（原始 PNG、未压缩大图）放仓库根的 raw/<project-id>/，不进 public。

export const SHOTS_BASE = "shots";

/** 预览图：一张截图 + 一句说明 */
export type Shot = { kind?: "image"; src: string; label: string; caption: string };

/** 预览影片：一段视频 + 封面 + 一句说明；kind 固定为 video，与截图共用预览画廊 */
export type Clip = {
  kind: "video";
  src: string;
  poster: string;
  label: string;
  caption: string;
  /** 可选时长文案，如「3 分 07 秒」，用于小节标题与缩略图角标 */
  duration?: string;
};

/** 预览画廊条目：截图或影片，顺序由 gallery 数组决定 */
export type GalleryItem = Shot | Clip;

/** 首屏/列表缩略图；h 为 1600 宽下的固有高度，用于详情页首图预留比例 */
export type Visual = { src: string; alt: string; dim?: boolean; h?: number };

/** 拼出 public 下的截图路径：shot("imgtag", "dashboard") → shots/imgtag/dashboard.jpg */
export function shot(projectId: string, shotId: string): string {
  return `${SHOTS_BASE}/${projectId}/${shotId}.jpg`;
}

/** 只取文件名，用于校验脚本比对目录内容 */
export function shotFile(projectId: string, shotId: string): string {
  return `${projectId}/${shotId}.jpg`;
}

export const VIDEOS_BASE = "videos";

/** 拼出 public 下的视频路径：video("yui", "demo") → videos/yui/demo.mp4 */
export function video(projectId: string, videoId: string): string {
  return `${VIDEOS_BASE}/${projectId}/${videoId}.mp4`;
}

/** 拼出 public 下的视频封面路径：videoPoster("yui", "demo") → videos/yui/demo.jpg */
export function videoPoster(projectId: string, videoId: string): string {
  return `${VIDEOS_BASE}/${projectId}/${videoId}.jpg`;
}
