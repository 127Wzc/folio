import type { ArchKey } from "../types";
import type { ArchScene } from "../../three/architecture";
import { yuiArch } from "./yui";
import { wanArch } from "./wan";
import { imgtagArch } from "./imgtag";

/** 架构图注册表：Project.diagram 填 key，详情页自动挂载对应 Three.js 场景 */
export const ARCH_SCENES = {
  yui: yuiArch,
  wan: wanArch,
  imgtag: imgtagArch,
} satisfies Record<ArchKey, ArchScene>;
