// 作品索引：一个项目一个文件，这里只做顺序与查找。
//
// 新增作品：
//   1. 新建 src/data/projects/<id>.ts，导出 Project；
//   2. 在下面的数组里按展示顺序加一项；
//   3. 截图放 raw/<id>/ → npm run shots:build，数据里用 shot("<id>", "<shot-id>") 引用。
import { yui } from "./projects/yui";
import { wan } from "./projects/wan";
import { imgtag } from "./projects/imgtag";
import type { Project } from "./types";

export type { Project, Link, Shot, Clip, GalleryItem, Visual } from "./types";

/** 顺序即展示顺序：列表、详情页上下篇、编号都按这里来 */
export const PROJECTS: Project[] = [yui, wan, imgtag];

export const projectById = (id: string) => PROJECTS.find((p) => p.id === id);
