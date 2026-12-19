// 截图索引校验：npm run shots:check
//
// 数据文件里只写 shot("<project-id>", "<shot-id>")，真实文件在
// public/shots/<project-id>/<shot-id>.jpg。这个脚本把两边对一遍：
//   1. 引用但缺文件 → 报错（挡住构建）
//   2. 文件存在但没被引用 → 警告（孤儿图，多半是改稿后忘了删）
//   3. 宽度不是 1600 / 体积超 420KB → 警告（页面会跳、首屏会慢）
//   4. 目录里出现非 .jpg 文件 → 报错（原始 PNG 应该放 raw/，不进 public）
//   5. 视频引用 video("<id>", "<name>") → 检查 mp4 / 封面 jpg / 体积 / 孤儿文件
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "src/data");
const indexFile = path.join(dataDir, "projects.ts");
const shotsDir = path.join(root, "public/shots");
const videosDir = path.join(root, "public/videos");

const WIDTH = 1600;
const MAX_KB = 420;
const MAX_VIDEO_MB = 30;

/** 读 JPEG 的 SOF 段拿宽高，避免依赖 sips / sharp */
function jpegSize(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

// 引用散在各项目文件里（src/data/projects/*.ts），全部扫一遍
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(abs);
    return entry.name.endsWith(".ts") ? [abs] : [];
  });
}

// shots.ts 只是路径约定与示例，不参与引用统计
const files = walk(dataDir).filter((f) => path.basename(f) !== "shots.ts");
const refs = files.flatMap((file) =>
  [...fs.readFileSync(file, "utf8").matchAll(/shot\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)/g)].map((m) => ({
    project: m[1],
    id: m[2],
    file: `${m[1]}/${m[2]}.jpg`,
    from: path.relative(root, file),
  })).filter((ref) => !ref.project.includes("<") && !ref.id.includes("<"))
);
const videoRefs = files.flatMap((file) =>
  [...fs.readFileSync(file, "utf8").matchAll(/(?<!Poster)\bvideo\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\)/g)].map((m) => ({
    project: m[1],
    id: m[2],
    file: `${m[1]}/${m[2]}`,
    from: path.relative(root, file),
  })).filter((ref) => !ref.project.includes("<") && !ref.id.includes("<"))
);

// 展示顺序跟 PROJECTS 数组走，不跟文件扫描顺序走
const order = (() => {
  const src = fs.readFileSync(indexFile, "utf8");
  const list = src.match(/PROJECTS:\s*Project\[\]\s*=\s*\[([^\]]+)\]/)?.[1] ?? "";
  return list.split(",").map((s) => s.trim()).filter(Boolean);
})();
const rank = (pid) => {
  const i = order.indexOf(pid);
  return i < 0 ? order.length : i;
};

const errors = [];
const warnings = [];

if (!refs.length) errors.push("src/data/projects.ts 里没有找到任何 shot(...) 引用");

const seen = new Map();
for (const ref of refs) {
  if (seen.has(ref.file)) {
    warnings.push(`重复引用：${ref.file}（${seen.get(ref.file)} 与 ${ref.from}）`);
  } else {
    seen.set(ref.file, ref.from);
  }
  const abs = path.join(shotsDir, ref.file);
  if (!fs.existsSync(abs)) {
    errors.push(`缺文件：public/shots/${ref.file}（${ref.project} 项目引用）`);
    continue;
  }
  const stat = fs.statSync(abs);
  const kb = stat.size / 1024;
  if (kb > MAX_KB) warnings.push(`偏大：${ref.file} ${kb.toFixed(0)}KB > ${MAX_KB}KB`);
  const size = jpegSize(fs.readFileSync(abs));
  if (!size) warnings.push(`读不出尺寸：${ref.file}（确认是 JPEG）`);
  else if (size.width !== WIDTH) warnings.push(`宽度 ${size.width} ≠ ${WIDTH}：${ref.file}`);
}

const seenVideos = new Map();
for (const ref of videoRefs) {
  if (seenVideos.has(ref.file)) {
    warnings.push(`重复引用视频：${ref.file}（${seenVideos.get(ref.file)} 与 ${ref.from}）`);
  } else {
    seenVideos.set(ref.file, ref.from);
  }
  const mp4 = path.join(videosDir, `${ref.file}.mp4`);
  const cover = path.join(videosDir, `${ref.file}.jpg`);
  if (!fs.existsSync(mp4)) {
    errors.push(`缺视频：public/videos/${ref.file}.mp4（${ref.project} 项目引用）`);
  } else {
    const mb = fs.statSync(mp4).size / 1024 / 1024;
    if (mb > MAX_VIDEO_MB) warnings.push(`视频偏大：videos/${ref.file}.mp4 ${mb.toFixed(1)}MB > ${MAX_VIDEO_MB}MB`);
  }
  if (!fs.existsSync(cover)) {
    errors.push(`缺视频封面：public/videos/${ref.file}.jpg（${ref.project} 项目引用）`);
  } else {
    const kb = fs.statSync(cover).size / 1024;
    if (kb > MAX_KB) warnings.push(`视频封面偏大：videos/${ref.file}.jpg ${kb.toFixed(0)}KB > ${MAX_KB}KB`);
    const size = jpegSize(fs.readFileSync(cover));
    if (!size) warnings.push(`读不出视频封面尺寸：videos/${ref.file}.jpg（确认是 JPEG）`);
    else if (size.width !== WIDTH) warnings.push(`视频封面宽 ${size.width} ≠ ${WIDTH}：videos/${ref.file}.jpg`);
  }
}

// 目录侧：孤儿文件与非 jpg
const onDisk = [];
if (fs.existsSync(shotsDir)) {
  for (const dir of fs.readdirSync(shotsDir)) {
    const dirPath = path.join(shotsDir, dir);
    if (!fs.statSync(dirPath).isDirectory()) {
      errors.push(`public/shots 下不该有散落文件：${dir}（应放进 <project-id>/ 目录）`);
      continue;
    }
    for (const file of fs.readdirSync(dirPath)) {
      if (file.startsWith(".")) continue;
      if (!file.endsWith(".jpg")) {
        errors.push(`非 jpg 文件：public/shots/${dir}/${file}（原始素材放 raw/）`);
        continue;
      }
      onDisk.push(`${dir}/${file}`);
    }
  }
} else {
  errors.push("public/shots 目录不存在");
}

for (const file of onDisk) {
  if (!seen.has(file)) warnings.push(`孤儿图：public/shots/${file}（没有数据引用，可删或补进 gallery）`);
}

// 视频目录侧：只允许 mp4 + jpg 封面，且都要被引用
if (fs.existsSync(videosDir)) {
  for (const dir of fs.readdirSync(videosDir)) {
    const dirPath = path.join(videosDir, dir);
    if (!fs.statSync(dirPath).isDirectory()) {
      errors.push(`public/videos 下不该有散落文件：${dir}（应放进 <project-id>/ 目录）`);
      continue;
    }
    for (const file of fs.readdirSync(dirPath)) {
      if (file.startsWith(".")) continue;
      if (!/\.(mp4|jpg)$/.test(file)) {
        errors.push(`非 mp4/jpg 文件：public/videos/${dir}/${file}（原始素材放 raw/videos/）`);
        continue;
      }
      const key = `${dir}/${file.replace(/\.(mp4|jpg)$/, "")}`;
      if (!seenVideos.has(key)) warnings.push(`孤儿视频文件：public/videos/${dir}/${file}（没有数据引用）`);
    }
  }
}

// 按项目打印清单，顺序与数据文件一致
const byProject = new Map();
for (const ref of refs) {
  if (!byProject.has(ref.project)) byProject.set(ref.project, []);
  byProject.get(ref.project).push(ref.id);
}
console.log("截图清单：");
const ordered = [...byProject.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
for (const [project, ids] of ordered) {
  console.log(`  ${project.padEnd(8)} ${String(ids.length).padStart(2)} 张  ${ids.join(" · ")}`);
}
if (videoRefs.length) {
  console.log("\n视频清单：");
  const byProjectV = new Map();
  for (const ref of videoRefs) {
    if (!byProjectV.has(ref.project)) byProjectV.set(ref.project, []);
    byProjectV.get(ref.project).push(ref.id);
  }
  const orderedV = [...byProjectV.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  for (const [project, ids] of orderedV) {
    console.log(`  ${project.padEnd(8)} ${String(ids.length).padStart(2)} 段  ${ids.join(" · ")}`);
  }
}

if (warnings.length) {
  console.log("\n警告：");
  for (const w of warnings) console.log(`  ! ${w}`);
}

if (errors.length) {
  console.error("\n错误：");
  for (const e of errors) console.error(`  x ${e}`);
  console.error(`\nshots:check 失败：${errors.length} 个错误，${warnings.length} 个警告`);
  process.exit(1);
}

console.log(`\nshots:check 通过：${refs.length} 处图片引用 / ${videoRefs.length} 处视频引用 / ${onDisk.length} 张图，${warnings.length} 个警告`);
