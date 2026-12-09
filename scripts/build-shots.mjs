// 截图流水线：npm run shots:build
//
// raw/<project-id>/<name>.png|jpg  →  public/shots/<project-id>/<name>.jpg
//   - 宽统一 1600（原图更窄就保持原宽，不放大）
//   - JPEG 质量 82
//   - 目标比源文件新就跳过，--force 强制重做
//   - --only <project-id> 只处理一个项目
//
// 原始素材留在 raw/（已 gitignore），public 只放压缩后的成品，
// 这样仓库里不会同时存在两套截图，也不用担心中间文件被部署出去。
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = path.join(root, "raw");
const outDir = path.join(root, "public/shots");

const WIDTH = 1600;
const QUALITY = 82;
const args = process.argv.slice(2);
const force = args.includes("--force");
const onlyIdx = args.indexOf("--only");
const only = onlyIdx >= 0 ? args[onlyIdx + 1] : "";

function has(bin) {
  try {
    execFileSync("which", [bin], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

const engine = has("sips") ? "sips" : has("magick") ? "magick" : has("convert") ? "convert" : "";
if (!engine) {
  console.error("需要 sips（macOS）或 ImageMagick（magick / convert）来缩放截图");
  process.exit(1);
}

function widthOf(file) {
  try {
    if (engine === "sips") {
      const out = execFileSync("sips", ["-g", "pixelWidth", file], { encoding: "utf8" });
      return Number(out.match(/pixelWidth:\s*(\d+)/)?.[1] || 0);
    }
    const out = execFileSync(engine, ["identify", "-format", "%w", file], { encoding: "utf8" });
    return Number(out.trim() || 0);
  } catch {
    return 0;
  }
}

function convert(src, dest) {
  const w = widthOf(src);
  const target = w && w > WIDTH ? String(WIDTH) : String(w || WIDTH);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (engine === "sips") {
    execFileSync("sips", [
      "--resampleWidth", target,
      "-s", "format", "jpeg",
      "-s", "formatOptions", String(QUALITY),
      src,
      "--out", dest,
    ], { stdio: "ignore" });
  } else {
    execFileSync(engine, [src, "-resize", `${target}x`, "-quality", String(QUALITY), dest], { stdio: "ignore" });
  }
}

if (!fs.existsSync(rawDir)) {
  console.log("raw/ 不存在，没有要处理的素材。");
  console.log("用法：把原始截图按项目放进 raw/<project-id>/，再跑 npm run shots:build");
  process.exit(0);
}

const projects = fs.readdirSync(rawDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("."))
  .map((d) => d.name)
  .filter((name) => !only || name === only);

if (!projects.length) {
  console.log(only ? `raw/${only} 不存在` : "raw/ 下没有项目目录");
  process.exit(0);
}

let done = 0, skipped = 0, bytesIn = 0, bytesOut = 0;
for (const project of projects) {
  const from = path.join(rawDir, project);
  const files = fs.readdirSync(from).filter((f) => /\.(png|jpe?g)$/i.test(f) && !f.startsWith("."));
  if (!files.length) continue;
  console.log(`\n${project}`);
  for (const file of files.sort()) {
    const src = path.join(from, file);
    const name = file.replace(/\.(png|jpe?g)$/i, "").toLowerCase();
    const dest = path.join(outDir, project, `${name}.jpg`);
    const fresh = fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs;
    if (fresh && !force) {
      console.log(`  = ${project}/${name}.jpg（已是最新）`);
      skipped += 1;
      continue;
    }
    convert(src, dest);
    const inKb = fs.statSync(src).size / 1024;
    const outKb = fs.statSync(dest).size / 1024;
    bytesIn += fs.statSync(src).size;
    bytesOut += fs.statSync(dest).size;
    done += 1;
    console.log(`  + ${project}/${name}.jpg  ${inKb.toFixed(0)}KB → ${outKb.toFixed(0)}KB`);
  }
}

console.log(`\n完成：${done} 张新生成，${skipped} 张跳过`);
if (done) {
  console.log(`体积：${(bytesIn / 1024 / 1024).toFixed(1)}MB → ${(bytesOut / 1024 / 1024).toFixed(1)}MB`);
  console.log("下一步：npm run shots:check 校验引用，然后 npm run build");
}
