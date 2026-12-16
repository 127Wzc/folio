// 架构场景校验：npm run arch:check（build 会自动跑）
//
// 数据在 src/data/architectures/*.ts，是 TypeScript 模块；这里用 Vite 的
// SSR 加载器直接读，不额外引入 ts-node / tsx。
// 校验项：
//   1. 场景字段完整：eyebrow / tags / caption / constraints（3 条）
//   2. 节点：id 唯一、不越界（960×540）、不重叠、有 tip；恰好 1 个 accent、至少 1 个 data
//   3. 连线：引用的节点存在、不重复；标签不超过 5 个字
//   4. 作品数据里的 diagram key 都能在 ARCH_SCENES 里找到，且没有闲置场景
//   5. 文字宽度估算：节点行 / 标题超宽给出警告
import { createServer } from "vite";

const W = 960;
const H = 540;
const SANS = 11.5;
const MONO = 6.3;
const ASCII = 6.4;

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
});

const errors = [];
const warnings = [];
let sceneCount = 0;

function estWidth(text, mono = false) {
  let w = 0;
  for (const ch of text) {
    if (ch.charCodeAt(0) > 0x2e80) w += mono ? 10.5 : SANS;
    else w += mono ? MONO : ASCII;
  }
  return w;
}

try {
  const { ARCH_SCENES } = await server.ssrLoadModule("/src/data/architectures/index.ts");
  const { PROJECTS } = await server.ssrLoadModule("/src/data/projects.ts");

  const sceneKeys = Object.keys(ARCH_SCENES);
  sceneCount = sceneKeys.length;
  const usedKeys = new Set(PROJECTS.map((p) => p.diagram).filter(Boolean));

  for (const key of usedKeys) {
    if (!ARCH_SCENES[key]) errors.push(`作品引用了不存在的架构场景：${key}`);
  }
  for (const key of sceneKeys) {
    if (!usedKeys.has(key)) warnings.push(`架构场景未被任何作品引用：${key}`);
  }

  console.log("架构校验：");
  for (const key of sceneKeys) {
    const s = ARCH_SCENES[key];
    const tag = `[${key}]`;

    if (!s.eyebrow) errors.push(`${tag} 缺少 eyebrow`);
    if (!s.caption) errors.push(`${tag} 缺少 caption`);
    if (!Array.isArray(s.tags) || s.tags.length === 0) errors.push(`${tag} 缺少 tags`);
    if (!Array.isArray(s.constraints) || s.constraints.length !== 3) {
      errors.push(`${tag} constraints 必须正好 3 条（当前 ${s.constraints?.length ?? 0}）`);
    }
    if (!Array.isArray(s.nodes) || !Array.isArray(s.links)) {
      errors.push(`${tag} 缺少 nodes 或 links`);
      continue;
    }
    if (s.nodes.length < 6 || s.nodes.length > 9) {
      warnings.push(`${tag} 节点数 ${s.nodes.length}，建议 6–9 个`);
    }
    if (s.links.length < 6 || s.links.length > 10) {
      warnings.push(`${tag} 连线数 ${s.links.length}，建议 6–10 条`);
    }

    const ids = new Map();
    let accentCount = 0;
    let dataCount = 0;

    for (const n of s.nodes) {
      if (!n.id) {
        errors.push(`${tag} 节点缺少 id`);
        continue;
      }
      if (ids.has(n.id)) errors.push(`${tag} 节点 id 重复：${n.id}`);
      ids.set(n.id, n);

      if (!n.title) errors.push(`${tag} 节点 ${n.id} 缺少 title`);
      if (!n.tip) errors.push(`${tag} 节点 ${n.id} 缺少 tip`);
      if (!(n.w > 0) || !(n.h > 0)) errors.push(`${tag} 节点 ${n.id} 宽高非法`);
      if (n.x < 0 || n.y < 0 || n.x + n.w > W || n.y + n.h > H) {
        errors.push(`${tag} 节点 ${n.id} 超出 960×540 画布`);
      }
      if (n.tone === "accent") accentCount++;
      if (n.tone === "data") dataCount++;

      if (n.title && estWidth(n.title) > n.w - 32) {
        warnings.push(`${tag} 节点 ${n.id} 标题可能超宽：${n.title}`);
      }
      for (const row of n.rows ?? []) {
        if (!row.t) errors.push(`${tag} 节点 ${n.id} 有空行`);
        else if (estWidth(row.t, row.mono) > n.w - 32) {
          warnings.push(`${tag} 节点 ${n.id} 行可能超宽：${row.t}`);
        }
      }
    }

    if (accentCount !== 1) {
      errors.push(`${tag} accent 核心节点必须正好 1 个（当前 ${accentCount}）`);
    }
    if (dataCount < 1) warnings.push(`${tag} 没有 data 节点（持久化 / 存储层）`);

    // 节点两两重叠检查
    for (let i = 0; i < s.nodes.length; i++) {
      for (let j = i + 1; j < s.nodes.length; j++) {
        const a = s.nodes[i];
        const b = s.nodes[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox > 1 && oy > 1) {
          errors.push(`${tag} 节点重叠：${a.id} 与 ${b.id}（${Math.round(ox)}×${Math.round(oy)}）`);
        }
      }
    }

    const seenLinks = new Set();
    for (const l of s.links) {
      if (!ids.has(l.from)) errors.push(`${tag} 连线起点不存在：${l.from}`);
      if (!ids.has(l.to)) errors.push(`${tag} 连线终点不存在：${l.to}`);
      if (l.from === l.to) errors.push(`${tag} 连线自环：${l.from}`);
      const lk = `${l.from}->${l.to}`;
      if (seenLinks.has(lk)) warnings.push(`${tag} 重复连线：${lk}`);
      seenLinks.add(lk);
      if (l.label && [...l.label].length > 5) {
        warnings.push(`${tag} 连线标签超过 5 个字：${l.label}`);
      }
    }

    console.log(
      `  ${key.padEnd(8)} ${String(s.nodes.length).padStart(2)} 节点 / ${String(
        s.links.length
      ).padStart(2)} 连线 / ${s.constraints.length} 约束`
    );
  }
} finally {
  await server.close();
}

if (warnings.length) {
  console.log("\n警告：");
  for (const w of warnings) console.log(`  ! ${w}`);
}
if (errors.length) {
  console.error("\n错误：");
  for (const e of errors) console.error(`  x ${e}`);
  console.error(`\narch:check 失败：${errors.length} 个错误，${warnings.length} 个警告`);
  process.exit(1);
}
console.log(`\narch:check 通过：${sceneCount} 个场景，0 个错误，${warnings.length} 个警告`);
