import { projectById } from "../data/projects";
import { ARCH_SCENES } from "../data/architectures";
import type { DemoKey } from "../data/types";
import { renderCaseShell } from "./render";
import { mountGallery } from "./gallery";
import { mountFilm } from "./video";
import { mountWanDemo } from "./wan-demo";
import { mountImgtagDemo } from "./imgtag-demo";
import { mountYuiDemo } from "./yui-demo";

const root = document.getElementById("case-root") as HTMLElement;
type DemoMount = (root: HTMLElement) => void | (() => void);

const DEMOS = {
  yui: mountYuiDemo,
  wan: mountWanDemo,
  imgtag: mountImgtagDemo,
} satisfies Record<DemoKey, DemoMount>;

let activeId: string | null = null;
let savedScroll = 0;
let cleanups: (() => void)[] = [];

function runCleanups(): void {
  for (const fn of cleanups) fn();
  cleanups = [];
}

function open(id: string, push = true): void {
  const p = projectById(id);
  if (!p || activeId === id) return;

  if (!activeId) {
    savedScroll = window.scrollY;
    document.body.style.top = `-${savedScroll}px`;
    document.body.classList.add("locked");
  }

  runCleanups();
  activeId = id;
  root.innerHTML = renderCaseShell(p);
  root.classList.add("open");
  root.setAttribute("aria-hidden", "false");
  root.scrollTop = 0;

  if (push) {
    const hash = `#/case/${id}`;
    if (location.hash !== hash) history.pushState({ case: id }, "", hash);
  }

  root.querySelectorAll<HTMLElement>("[data-close]").forEach((b) =>
    b.addEventListener("click", () => close())
  );
  root.querySelectorAll<HTMLElement>("[data-go]").forEach((b) =>
    b.addEventListener("click", () => {
      const target = b.dataset.go;
      if (target) open(target, true);
    })
  );

  requestAnimationFrame(() => {
    if (activeId !== id) return;
    const slot = root.querySelector<HTMLElement>("#demo-slot");
    if (slot && p.demo) {
      const dispose = DEMOS[p.demo](slot);
      if (typeof dispose === "function") cleanups.push(dispose);
    }
    const film = root.querySelector<HTMLElement>("#film-slot");
    if (film && p.film) cleanups.push(mountFilm(film, p.film));

    const gallery = root.querySelector<HTMLElement>("#gallery-slot");
    if (gallery && p.gallery?.length) {
      const disposeGallery = mountGallery(gallery, p.gallery);
      if (typeof disposeGallery === "function") cleanups.push(disposeGallery);
    }

    // three.js 单独成块，并且等架构小节接近视口才加载/挂载：
    // 打开案例先看到标题、截图与亮点，不先为画布付出下载、解析和 WebGL 初始化成本
    const stage = root.querySelector<HTMLElement>("#arch-slot");
    const diagram = p.diagram;
    if (stage && diagram) {
      const scene = ARCH_SCENES[diagram];
      const hud = root.querySelector<HTMLElement>("#arch-hud-text");
      let mounted = false;
      let io: IntersectionObserver | null = null;

      const mount = () => {
        if (mounted) return;
        mounted = true;
        io?.disconnect();
        import("../three/architecture")
          .then(({ mountArchitecture }) => {
            if (activeId !== id || !stage.isConnected) return;
            const handle = mountArchitecture(stage, hud, scene);
            cleanups.push(() => handle.dispose());
          })
          .catch((err) => {
            console.warn("architecture scene failed to load", err);
            if (activeId !== id || !stage.isConnected) return;
            stage.innerHTML = `<div class="arch-fallback">${scene.nodes
              .map(
                (n) => `<div class="arch-fallback-node"><strong>${n.title}</strong>${(
                  n.rows ?? []
                )
                  .map((r) => `<span>${r.t}</span>`)
                  .join("")}</div>`
              )
              .join("")}</div>`;
          });
      };

      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((en) => en.isIntersecting)) mount();
        },
        { root, rootMargin: "320px 0px" }
      );
      io.observe(stage);
      cleanups.push(() => io?.disconnect());
    }

    root.setAttribute("tabindex", "-1");
    root.focus({ preventScroll: true });
  });
}

function close(push = true): void {
  if (!activeId) return;
  runCleanups();
  activeId = null;
  root.classList.remove("open");
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = "";
  document.body.classList.remove("locked");
  document.body.style.top = "";
  window.scrollTo({ top: savedScroll, behavior: "instant" as ScrollBehavior });

  if (push) history.pushState(null, "", location.pathname + location.search);
}

function syncFromHash(): void {
  const m = location.hash.match(/^#\/case\/([a-z0-9-]+)$/i);
  if (m) open(m[1].toLowerCase(), false);
  else if (activeId) close(false);
}

let archPrefetched = false;
function prefetchArch(): void {
  if (archPrefetched) return;
  archPrefetched = true;
  import("../three/architecture").catch(() => {});
}

export function initCaseOverlay(): void {
  document.querySelectorAll<HTMLElement>("[data-case]").forEach((card) => {
    const id = card.dataset.case!;
    card.addEventListener("pointerenter", prefetchArch);
    card.addEventListener("focus", prefetchArch);
    card.addEventListener("click", () => open(id));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(id);
      }
    });
  });

  root.addEventListener("click", (e) => {
    if (e.target === root) close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeId) close();
  });

  window.addEventListener("popstate", syncFromHash);
  window.addEventListener("hashchange", syncFromHash);

  if (location.hash.startsWith("#/case/")) syncFromHash();
}
