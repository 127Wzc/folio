import type { Clip } from "../data/projects";

/** 创建统一的视频元素：H.264 mp4 + 封面 + 原生控件，元数据懒加载 */
export function createVideoElement(clip: Clip): HTMLVideoElement {
  const v = document.createElement("video");
  v.controls = true;
  v.playsInline = true;
  v.preload = "metadata";
  v.poster = clip.poster;
  v.setAttribute("aria-label", clip.label);
  const addSource = (src: string) => {
    const source = document.createElement("source");
    source.src = src;
    source.type = "video/mp4";
    v.appendChild(source);
  };
  addSource(clip.src);
  // 主源失败（如 CDN 不可达）时浏览器会继续尝试下一个 source
  if (clip.fallback && clip.fallback !== clip.src) addSource(clip.fallback);
  return v;
}

/** 独立导览影片区块：16:9 播放器 + 说明，返回清理函数（关闭案例时暂停） */
export function mountFilm(root: HTMLElement, clip: Clip): () => void {
  root.innerHTML = `
    <figure class="film">
      <div class="film-stage" id="film-stage"></div>
      <figcaption class="film-cap">${clip.caption}</figcaption>
    </figure>`;
  const stage = root.querySelector<HTMLElement>("#film-stage")!;
  const video = createVideoElement(clip);
  stage.appendChild(video);
  return () => {
    video.pause();
    video.querySelectorAll("source").forEach((s) => s.removeAttribute("src"));
    video.load();
  };
}
