import type { GalleryItem } from "../data/projects";

const pad = (i: number) => String(i + 1).padStart(2, "0");
const isClip = (item: GalleryItem): item is Extract<GalleryItem, { kind: "video" }> =>
  item.kind === "video";

/** 预览画廊：主图 / 视频 + 缩略图条 + 说明。支持 ← → 切换；切换或卸载时自动暂停视频。 */
export function mountGallery(root: HTMLElement, items: GalleryItem[]): void | (() => void) {
  if (!items.length) return;

  root.innerHTML = `
    <div class="gallery">
      <div class="gallery-stage">
        <img class="gallery-bg" id="g-bg" src="${isClip(items[0]) ? items[0].poster : items[0].src}" alt="" aria-hidden="true" loading="lazy" />
        <div class="gallery-media" id="g-media"></div>
        <span class="gallery-idx mono">${pad(0)} / ${String(items.length).padStart(2, "0")}</span>
      </div>
      <div class="gallery-strip" role="tablist" aria-label="预览">
        ${items
          .map((s, i) => {
            const clip = isClip(s);
            const thumb = clip ? s.poster : s.src;
            return `<button class="g-thumb ${i === 0 ? "active" : ""} ${clip ? "is-video" : ""}" role="tab"
              aria-selected="${i === 0}" data-shot="${i}" title="${s.label}">
              <span class="g-thumb-media">
                <img src="${thumb}" alt="" loading="lazy" />
                ${clip ? `<i class="g-play" aria-hidden="true"></i>` : ""}
              </span>
              <span>${s.label}</span>
            </button>`;
          })
          .join("")}
      </div>
      <p class="gallery-cap" id="gallery-cap"><b>${items[0].label}</b>${items[0].caption}</p>
    </div>`;

  const stage = root.querySelector<HTMLElement>(".gallery-stage")!;
  const media = root.querySelector<HTMLElement>("#g-media")!;
  const bg = root.querySelector<HTMLImageElement>("#g-bg")!;
  const cap = root.querySelector<HTMLElement>("#gallery-cap")!;
  const idx = root.querySelector<HTMLElement>(".gallery-idx")!;
  const thumbs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-shot]"));
  const strip = root.querySelector<HTMLElement>(".gallery-strip")!;
  const gallery = root.querySelector<HTMLElement>(".gallery")!;

  let cur = 0;
  let currentVideo: HTMLVideoElement | null = null;
  const positions = new Map<number, number>();

  const preload = (i: number) => {
    const s = items[(i + items.length) % items.length];
    if (!s || isClip(s)) return;
    const img = new Image();
    img.src = s.src;
  };

  const renderMedia = (i: number) => {
    const s = items[i];
    stage.classList.toggle("is-video", isClip(s));
    if (isClip(s)) {
      const v = document.createElement("video");
      v.id = "g-video";
      v.controls = true;
      v.playsInline = true;
      v.preload = "metadata";
      v.poster = s.poster;
      v.setAttribute("aria-label", s.label);
      const source = document.createElement("source");
      source.src = s.src;
      source.type = "video/mp4";
      v.appendChild(source);
      const saved = positions.get(i);
      if (saved) {
        v.addEventListener(
          "loadedmetadata",
          () => {
            if (saved < v.duration) v.currentTime = saved;
          },
          { once: true }
        );
      }
      media.replaceChildren(v);
      currentVideo = v;
    } else {
      const img = document.createElement("img");
      img.id = "g-main";
      img.classList.add("swapping");
      img.addEventListener("load", () => img.classList.remove("swapping"), { once: true });
      img.src = s.src;
      img.alt = s.label;
      img.loading = "lazy";
      media.replaceChildren(img);
      currentVideo = null;
    }
  };

  const stopVideo = () => {
    if (!currentVideo) return;
    positions.set(cur, currentVideo.currentTime);
    currentVideo.pause();
    currentVideo = null;
  };

  const show = (i: number) => {
    const n = (i + items.length) % items.length;
    if (n === cur) return;
    stopVideo();
    const s = items[n];
    cur = n;
    renderMedia(n);
    bg.src = isClip(s) ? s.poster : s.src;
    idx.textContent = `${pad(n)} / ${String(items.length).padStart(2, "0")}`;
    cap.innerHTML = `<b>${s.label}</b>${s.caption}`;
    thumbs.forEach((t, k) => {
      t.classList.toggle("active", k === n);
      t.setAttribute("aria-selected", String(k === n));
    });
    // 只横向滚动缩略图条，避免 scrollIntoView 顺带滚动外层案例层
    const thumb = thumbs[n];
    if (thumb) {
      const sr = strip.getBoundingClientRect();
      const tr = thumb.getBoundingClientRect();
      const left =
        strip.scrollLeft + (tr.left - sr.left) - (strip.clientWidth - thumb.offsetWidth) / 2;
      strip.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
    }
    preload(n + 1);
    preload(n - 1);
  };

  renderMedia(0);
  preload(1);
  preload(-1);

  thumbs.forEach((t) => t.addEventListener("click", () => show(Number(t.dataset.shot))));

  gallery.addEventListener("keydown", (e) => {
    // 视频获得焦点时方向键留给原生播放器（快进 / 快退）
    if ((e.target as HTMLElement).closest("video")) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      show(cur + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      show(cur - 1);
    }
  });

  gallery.tabIndex = 0;

  return () => {
    if (currentVideo) {
      currentVideo.pause();
      currentVideo = null;
    }
  };
}
