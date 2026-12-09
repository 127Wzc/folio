import type { Shot } from "../data/projects";

const pad = (i: number) => String(i + 1).padStart(2, "0");

/** 预览图浏览器：主图 + 缩略图条 + 说明。支持 ← → 切换。 */
export function mountGallery(root: HTMLElement, shots: Shot[]): void {
  if (!shots.length) return;

  root.innerHTML = `
    <div class="gallery">
      <div class="gallery-stage">
        <img class="gallery-bg" id="g-bg" src="${shots[0].src}" alt="" aria-hidden="true" />
        <img id="g-main" src="${shots[0].src}" alt="${shots[0].label}" loading="lazy" />
        <span class="gallery-idx mono">${pad(0)} / ${String(shots.length).padStart(2, "0")}</span>
      </div>
      <div class="gallery-strip" role="tablist" aria-label="预览图">
        ${shots
          .map(
            (s, i) => `<button class="g-thumb ${i === 0 ? "active" : ""}" role="tab"
              aria-selected="${i === 0}" data-shot="${i}" title="${s.label}">
              <img src="${s.src}" alt="" loading="lazy" />
              <span>${s.label}</span>
            </button>`
          )
          .join("")}
      </div>
      <p class="gallery-cap" id="gallery-cap"><b>${shots[0].label}</b>${shots[0].caption}</p>
    </div>`;

  const main = root.querySelector<HTMLImageElement>("#g-main")!;
  const bg = root.querySelector<HTMLImageElement>("#g-bg")!;
  const cap = root.querySelector<HTMLElement>("#gallery-cap")!;
  const idx = root.querySelector<HTMLElement>(".gallery-idx")!;
  const thumbs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-shot]"));
  const gallery = root.querySelector<HTMLElement>(".gallery")!;

  let cur = 0;

  const preload = (i: number) => {
    const s = shots[(i + shots.length) % shots.length];
    if (!s) return;
    const img = new Image();
    img.src = s.src;
  };

  const show = (i: number) => {
    const n = (i + shots.length) % shots.length;
    if (n === cur) return;
    const s = shots[n];
    cur = n;
    main.classList.add("swapping");
    main.src = s.src;
    bg.src = s.src;
    main.alt = s.label;
    idx.textContent = `${pad(n)} / ${String(shots.length).padStart(2, "0")}`;
    cap.innerHTML = `<b>${s.label}</b>${s.caption}`;
    thumbs.forEach((t, k) => {
      t.classList.toggle("active", k === n);
      t.setAttribute("aria-selected", String(k === n));
    });
    // 长缩略图条里让选中项始终可见，键盘切换时同样生效
    thumbs[n]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    preload(n + 1);
    preload(n - 1);
  };

  main.addEventListener("load", () => main.classList.remove("swapping"));

  thumbs.forEach((t) => t.addEventListener("click", () => show(Number(t.dataset.shot))));

  gallery.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      show(cur + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      show(cur - 1);
    }
  });

  gallery.tabIndex = 0;
}
