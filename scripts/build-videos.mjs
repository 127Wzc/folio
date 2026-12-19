// 视频流水线：npm run videos:build
//
// raw/videos/<project-id>/<name>.<ext>  →  public/videos/<project-id>/<name>.mp4
//                                      →  public/videos/<project-id>/<name>.jpg（封面）
//   - 视频：H.264 / 最高 1920 宽 / 最高 30fps / CRF 25 / AAC 128k / faststart
//   - 封面：从 --poster 秒（默认 1.5）抽帧，宽 1600、JPEG q82
//   - 保留源视频的标题、注释与章节元数据
//   - 目标比源文件新就跳过，--force 强制重做；--only <project-id> 只处理一个项目
//
// 原始素材留在 raw/（已 gitignore），public 只放压缩后的成品。
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = path.join(root, "raw/videos");
const outDir = path.join(root, "public/videos");

const MAX_WIDTH = 1920;
const MAX_FPS = 30;
const CRF = 25;
const POSTER_WIDTH = 1600;
const POSTER_QUALITY = 82;

const args = process.argv.slice(2);
const force = args.includes("--force");
const onlyIdx = args.indexOf("--only");
const only = onlyIdx >= 0 ? args[onlyIdx + 1] : "";
const posterIdx = args.indexOf("--poster");
const posterAt = posterIdx >= 0 ? Number(args[posterIdx + 1]) : 1.5;

function has(bin) {
  try {
    execFileSync("which", [bin], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

if (!has("ffmpeg") || !has("ffprobe")) {
  console.error("需要 ffmpeg 与 ffprobe 来压制视频和抽取封面");
  process.exit(1);
}

function encode(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  execFileSync(
    "ffmpeg",
    [
      "-v", "error", "-y",
      "-i", src,
      "-map", "0:v:0", "-map", "0:a:0?",
      "-map_chapters", "0",
      "-map_metadata", "0",
      "-vf", `fps=${MAX_FPS},scale=min(${MAX_WIDTH}\\,iw):-2`,
      "-c:v", "libx264", "-preset", "medium", "-crf", String(CRF),
      "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      "-c:a", "aac", "-b:a", "128k", "-ac", "2",
      dest,
    ],
    { stdio: "inherit" }
  );
}

function poster(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  execFileSync(
    "ffmpeg",
    [
      "-v", "error", "-y",
      "-ss", String(posterAt),
      "-i", src,
      "-frames:v", "1",
      "-vf", `scale=min(${POSTER_WIDTH}\\,iw):-2`,
      "-q:v", "2",
      dest,
    ],
    { stdio: "inherit" }
  );
}

if (!fs.existsSync(rawDir)) {
  console.log("raw/videos/ 不存在，没有要处理的视频素材。");
  console.log("用法：把原始视频放进 raw/videos/<project-id>/，再跑 npm run videos:build");
  process.exit(0);
}

const projects = fs
  .readdirSync(rawDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("."))
  .map((d) => d.name)
  .filter((name) => !only || name === only);

if (!projects.length) {
  console.log(only ? `raw/videos/${only} 不存在` : "raw/videos/ 下没有项目目录");
  process.exit(0);
}

let done = 0;
let skipped = 0;
for (const project of projects) {
  const from = path.join(rawDir, project);
  const files = fs
    .readdirSync(from)
    .filter((f) => /\.(mp4|mov|m4v|webm|mkv)$/i.test(f) && !f.startsWith("."));
  if (!files.length) continue;
  console.log(`\n${project}`);
  for (const file of files.sort()) {
    const src = path.join(from, file);
    const name = file.replace(/\.(mp4|mov|m4v|webm|mkv)$/i, "").toLowerCase();
    const dest = path.join(outDir, project, `${name}.mp4`);
    const cover = path.join(outDir, project, `${name}.jpg`);
    const fresh =
      fs.existsSync(dest) &&
      fs.existsSync(cover) &&
      fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs &&
      fs.statSync(cover).mtimeMs >= fs.statSync(src).mtimeMs;
    if (fresh && !force) {
      console.log(`  = ${project}/${name}.mp4（已是最新）`);
      skipped += 1;
      continue;
    }
    encode(src, dest);
    poster(src, cover);
    const inMb = fs.statSync(src).size / 1024 / 1024;
    const outMb = fs.statSync(dest).size / 1024 / 1024;
    const coverKb = fs.statSync(cover).size / 1024;
    done += 1;
    console.log(`  + ${project}/${name}.mp4  ${inMb.toFixed(1)}MB → ${outMb.toFixed(1)}MB，封面 ${coverKb.toFixed(0)}KB`);
  }
}

console.log(`\n完成：${done} 段新生成，${skipped} 段跳过`);
if (done) console.log("下一步：npm run shots:check 校验引用，然后 npm run build");
