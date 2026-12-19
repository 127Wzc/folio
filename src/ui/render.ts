import { PROJECTS, type Project } from "../data/projects";
import { ARCH_SCENES } from "../data/architectures";

function projectRow(p: Project): string {
  return `<li class="project" data-case="${p.id}" tabindex="0" role="button" aria-label="打开案例：${p.title}">
    <span class="p-no">${p.no}</span>
    <span class="p-thumb"><img src="${p.visual.src}" alt="" loading="lazy" /></span>
    <span class="p-body">
      <span class="p-name">${p.name}</span>
      <span class="p-desc">${p.blurb}</span>
    </span>
    <span class="p-meta">${p.tags.slice(0, 2).map((t) => t.text).join(" / ")}</span>
    <span class="p-arrow" aria-hidden="true">↗</span>
  </li>`;
}

export function renderProjects(container: HTMLElement): void {
  container.innerHTML = PROJECTS.map(projectRow).join("");
}

function linksMarkup(p: Project): string {
  const links = p.links ?? [];
  if (!links.length && !p.linksNote) return "";

  const items = links
    .map(
      (l) => `<a class="case-link ${l.kind ?? ""}" href="${l.href}" target="_blank" rel="noreferrer">
        <span>${l.label}</span><i aria-hidden="true">↗</i>
      </a>`
    )
    .join("");

  const note = p.linksNote ? `<span class="case-link-note mono">${p.linksNote}</span>` : "";

  // 只有说明没有按钮时（私有项目），收紧间距，不撑出一个空行
  return `<div class="case-links${links.length ? "" : " only-note"}">${items}${note}</div>`;
}

export function renderCaseShell(p: Project): string {
  const idx = PROJECTS.findIndex((x) => x.id === p.id);
  const prev = PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length];
  const next = PROJECTS[(idx + 1) % PROJECTS.length];
  const hasNotes = !!p.notes?.length;
  const hasGallery = !!p.gallery?.length;
  const galleryImages = p.gallery?.filter((g) => g.kind !== "video").length ?? 0;
  const galleryClips = p.gallery?.filter((g) => g.kind === "video").length ?? 0;
  const galleryNote = [
    galleryImages ? `${galleryImages} 张界面实录` : "",
    galleryClips ? `${galleryClips} 段影片` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const arch = p.diagram ? ARCH_SCENES[p.diagram] : null;
  const n = (i: number) => String(i).padStart(2, "0");

  // 小节编号按实际渲染顺序递增，避免插减小节后编号错位
  let step = 0;

  return `<div class="case-shell">
    <div class="case-top">
      <button class="case-back" data-close>← 返回</button>
      <span class="case-crumb">${p.no} / 0${PROJECTS.length} · ${p.name.toUpperCase()}</span>
    </div>

    <header class="case-hero">
      <p class="eyebrow">${p.no} / 0${PROJECTS.length} · CASE</p>
      <h1>${p.title}</h1>
      <p class="case-lede">${p.blurb}</p>
      <div class="case-tags">${p.tags
        .map((t) => `<span class="tag ${t.cls ?? ""}">${t.text}</span>`)
        .join("")}</div>
      ${linksMarkup(p)}
      <dl class="case-meta">${p.meta
        .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
        .join("")}</dl>
    </header>

    <div class="case-visual">
      <img src="${p.visual.src}" alt="${p.visual.alt}" width="1600" height="${p.visual.h ?? 1000}" />
    </div>

    ${
      p.film
        ? `<section class="case-section case-film">
      <h2><span>${n(++step)}</span>${p.film.label} <em class="case-h2-note">${
              p.film.duration ? `${p.film.duration} · ` : ""
            }点播放查看完整演示</em></h2>
      <div id="film-slot"></div>
    </section>`
        : ""
    }

    <section class="case-section">
      <h2><span>${n(++step)}</span>亮点</h2>
      <div class="hl-grid">${p.highlights
        .map(
          (h) => `<div class="panel">
            <span class="k">${h.k}</span>
            <h3>${h.title}</h3>
            <p>${h.desc}</p>
          </div>`
        )
        .join("")}</div>
    </section>

    ${
      arch
        ? `<section class="case-section">
      <h2><span>${n(++step)}</span>架构</h2>
      <figure class="arch">
        <div class="arch-head">
          <span class="arch-eyebrow mono">${arch.eyebrow}</span>
          <span class="arch-tags mono">${arch.tags.join(" · ")}</span>
        </div>
        <div class="arch-scroll">
          <div class="arch-stage" id="arch-slot"></div>
        </div>
        <div class="arch-hud"><span class="arch-hud-text" id="arch-hud-text"></span></div>
        <figcaption>${arch.caption}</figcaption>
        <ul class="arch-constraints">${arch.constraints.map((c) => `<li>${c}</li>`).join("")}</ul>
      </figure>
    </section>`
        : ""
    }

    ${
      hasGallery
        ? `<section class="case-section">
      <h2><span>${n(++step)}</span>预览 <em class="case-h2-note">${galleryNote} · 点缩略图切换</em></h2>
      <div id="gallery-slot"></div>
    </section>`
        : ""
    }

    ${
      p.demo
        ? `<section class="case-section">
      <h2><span>${n(++step)}</span>演示</h2>
      <div id="demo-slot"></div>
    </section>`
        : ""
    }

    ${
      hasNotes
        ? `<section class="case-section">
      <h2><span>${n(++step)}</span>${p.notesTitle ?? "补充"}</h2>
      <div class="note-grid">${p.notes!
        .map(
          (x) => `<div class="note">
            <h3>${x.title}</h3>
            <p>${x.desc}</p>
          </div>`
        )
        .join("")}</div>
    </section>`
        : ""
    }

    <section class="case-section">
      <h2><span>${n(++step)}</span>结果</h2>
      <div class="stats">${p.stats
        .map((s) => `<div class="stat"><b>${s.v}</b><span>${s.l}</span></div>`)
        .join("")}</div>
    </section>

    ${
      p.note
        ? `<section class="case-section">
      <div class="callout"><span class="ico">◆</span><div><strong>说明 · </strong>${p.note}</div></div>
    </section>`
        : ""
    }

    <div class="case-nav">
      <button data-go="${prev.id}">← ${prev.no} ${prev.name}</button>
      <button data-go="${next.id}">${next.no} ${next.name} →</button>
    </div>
  </div>`;
}
