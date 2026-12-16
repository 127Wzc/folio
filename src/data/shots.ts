// 截图索引：路径只有这一处约定，业务数据里不手写文件路径。
//
// 目录规范（见 README「截图规范」）：
//   public/shots/<project-id>/<shot-id>.jpg
//
// - <project-id> 与 PROJECTS 里的 id 一致，一个项目一个目录，互不混杂；
// - <shot-id> 用语义名（overview / models / permissions…），全小写连字符，
//   不再重复项目前缀；展示顺序由数据文件里的数组顺序决定，不靠文件名排序；
// - 中间文件（原始 PNG、未压缩大图）放仓库根的 raw/<project-id>/，不进 public。

export const SHOTS_BASE = "shots";

/** 预览图：一张截图 + 一句说明 */
export type Shot = { src: string; label: string; caption: string };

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
