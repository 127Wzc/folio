import * as THREE from "three";

/* ------------------------------------------------------------------ *
 * 架构图（Three.js 场景）
 *
 * 数据用 960×540 的布局坐标描述（与设计稿一致），渲染时映射到
 * 16×9 的世界坐标：节点是 CanvasTexture 面板，连线是贝塞尔曲线，
 * 粒子沿曲线流动；指针悬停高亮节点，指针移动带来轻微透视倾斜。
 * ------------------------------------------------------------------ */

export type ArchRow = { t: string; mono?: boolean; accent?: boolean };
export type ArchTone = "default" | "accent" | "data";

export type ArchNode = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  rows?: ArchRow[];
  tone?: ArchTone;
  /** 悬停时显示在 HUD 里的说明 */
  tip?: string;
};

export type ArchSide = "left" | "right" | "top" | "bottom";

export type ArchLink = {
  from: string;
  to: string;
  fromSide?: ArchSide;
  toSide?: ArchSide;
  /** 布局坐标下显式指定连线端点（覆盖 side 计算的锚点） */
  fromAt?: [number, number];
  toAt?: [number, number];
  label?: string;
  /** 标签偏移（布局坐标 px） */
  labelOffset?: [number, number];
  /** 双向箭头 / 粒子双向流动 */
  bi?: boolean;
};

export type ArchScene = {
  eyebrow: string;
  tags: string[];
  caption: string;
  constraints: string[];
  nodes: ArchNode[];
  links: ArchLink[];
};

export type ArchHandle = { dispose(): void };

const LAYOUT_W = 960;
const LAYOUT_H = 540;
const WORLD_W = 16;
const S = WORLD_W / LAYOUT_W;

const wx = (x: number) => (x - LAYOUT_W / 2) * S;
const wy = (y: number) => (LAYOUT_H / 2 - y) * S;

const SANS =
  '"SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const MONO = '"SF Mono", "JetBrains Mono", Menlo, monospace';

const TONE = {
  default: {
    bgTop: "#151a23",
    bgBottom: "#0f131a",
    stroke: "#2a323d",
    title: "#f0eee9",
  },
  accent: {
    bgTop: "#1d1711",
    bgBottom: "#12100c",
    stroke: "#6b5230",
    title: "#f2d7ad",
  },
  data: {
    bgTop: "#111914",
    bgBottom: "#0d1210",
    stroke: "#2f4638",
    title: "#d7e8da",
  },
} as const;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function makeCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

function drawNodeCanvas(node: ArchNode): HTMLCanvasElement {
  const scale = 2;
  const c = document.createElement("canvas");
  c.width = Math.round(node.w * scale);
  c.height = Math.round(node.h * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);

  const tone = TONE[node.tone ?? "default"];

  const grad = ctx.createLinearGradient(0, 0, 0, node.h);
  grad.addColorStop(0, tone.bgTop);
  grad.addColorStop(1, tone.bgBottom);
  roundRect(ctx, 1, 1, node.w - 2, node.h - 2, 10);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 1;
  ctx.strokeStyle = tone.stroke;
  ctx.stroke();

  // 顶部细高光
  const hl = ctx.createLinearGradient(0, 0, node.w, 0);
  hl.addColorStop(0, "rgba(255,255,255,0)");
  hl.addColorStop(0.2, "rgba(255,255,255,0.09)");
  hl.addColorStop(0.8, "rgba(255,255,255,0.09)");
  hl.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hl;
  ctx.fillRect(12, 1.5, node.w - 24, 1);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = `600 15px ${SANS}`;
  ctx.fillStyle = tone.title;
  ctx.fillText(node.title, 18, 29);

  let y = 52;
  for (const row of node.rows ?? []) {
    if (row.mono) {
      ctx.font = `500 10.5px ${MONO}`;
      ctx.fillStyle = row.accent ? "#d8a15f" : "#b8b2a6";
      ctx.fillText(row.t, 18, y);
      y += 19.5;
    } else {
      ctx.font = `400 11.5px ${SANS}`;
      ctx.fillStyle = row.accent ? "#d8a15f" : "#9c988f";
      ctx.fillText(row.t, 18, y);
      y += 20.5;
    }
  }

  return c;
}

function makeGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(216,161,95,0.55)");
  g.addColorStop(0.45, "rgba(216,161,95,0.16)");
  g.addColorStop(1, "rgba(216,161,95,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return makeCanvasTexture(c);
}

function makeDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,236,205,0.8)");
  g.addColorStop(1, "rgba(255,200,130,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return makeCanvasTexture(c);
}

function makeLabelTexture(text: string): { tex: THREE.CanvasTexture; w: number; h: number } {
  const scale = 2;
  const font = `500 9px ${SANS}`;
  const measure = document.createElement("canvas").getContext("2d")!;
  measure.font = font;
  const tw = Math.ceil(measure.measureText(text).width);
  const w = tw + 2;
  const h = 14;
  const c = document.createElement("canvas");
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(10,13,18,0.92)";
  ctx.strokeText(text, w / 2, h / 2 + 0.5);
  ctx.fillStyle = "#9a968e";
  ctx.fillText(text, w / 2, h / 2 + 0.5);
  return { tex: makeCanvasTexture(c), w, h };
}

function anchorOf(
  node: ArchNode,
  side: ArchSide,
  at?: [number, number]
): THREE.Vector3 {
  if (at) return new THREE.Vector3(wx(at[0]), wy(at[1]), 0);
  switch (side) {
    case "left":
      return new THREE.Vector3(wx(node.x), wy(node.y + node.h / 2), 0);
    case "right":
      return new THREE.Vector3(wx(node.x + node.w), wy(node.y + node.h / 2), 0);
    case "top":
      return new THREE.Vector3(wx(node.x + node.w / 2), wy(node.y), 0);
    default:
      return new THREE.Vector3(wx(node.x + node.w / 2), wy(node.y + node.h), 0);
  }
}

function sideDir(side: ArchSide): THREE.Vector3 {
  switch (side) {
    case "left":
      return new THREE.Vector3(-1, 0, 0);
    case "right":
      return new THREE.Vector3(1, 0, 0);
    case "top":
      return new THREE.Vector3(0, 1, 0);
    default:
      return new THREE.Vector3(0, -1, 0);
  }
}

function defaultSides(a: ArchNode, b: ArchNode): [ArchSide, ArchSide] {
  const ax = a.x + a.w / 2;
  const ay = a.y + a.h / 2;
  const bx = b.x + b.w / 2;
  const by = b.y + b.h / 2;
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) >= Math.abs(dy) * 0.9) {
    return dx >= 0 ? ["right", "left"] : ["left", "right"];
  }
  return dy >= 0 ? ["bottom", "top"] : ["top", "bottom"];
}

function buildCurve(
  fromNode: ArchNode,
  toNode: ArchNode,
  link: ArchLink
): THREE.CubicBezierCurve3 {
  const [defFrom, defTo] = defaultSides(fromNode, toNode);
  const fromSide = link.fromSide ?? defFrom;
  const toSide = link.toSide ?? defTo;
  const p0 = anchorOf(fromNode, fromSide, link.fromAt);
  const p1 = anchorOf(toNode, toSide, link.toAt);
  const dist = p0.distanceTo(p1);
  const sameSide = fromSide === toSide;
  const bend = sameSide
    ? Math.min(0.9, Math.max(0.35, dist * 0.18))
    : Math.min(0.9, Math.max(0.28, dist * 0.45));
  const c1 = p0.clone().addScaledVector(sideDir(fromSide), bend);
  const c2 = p1.clone().addScaledVector(sideDir(toSide), bend);
  return new THREE.CubicBezierCurve3(p0, c1, c2, p1);
}

function buildRibbonGeometry(
  points: THREE.Vector3[],
  width: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  let vi = 0;
  const half = width / 2;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * half;
    const ny = (dx / len) * half;
    positions.push(
      a.x - nx, a.y - ny, 0,
      a.x + nx, a.y + ny, 0,
      b.x - nx, b.y - ny, 0,
      b.x + nx, b.y + ny, 0
    );
    indices.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2);
    vi += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

type NodeRuntime = {
  node: ArchNode;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  glowMat: THREE.MeshBasicMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  hl: number;
};

type LinkRuntime = {
  link: ArchLink;
  coreMat: THREE.MeshBasicMaterial;
  glowMat: THREE.MeshBasicMaterial;
  pointsMat: THREE.PointsMaterial;
  pointsGeo: THREE.BufferGeometry;
  samples: THREE.Vector3[];
  particles: { t: number; speed: number; dir: number }[];
  labelMat: THREE.SpriteMaterial | null;
  mix: number;
};

export function mountArchitecture(
  stage: HTMLElement,
  hud: HTMLElement | null,
  sceneData: ArchScene
): ArchHandle {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const defaultHud = "";

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    renderFallback(stage, sceneData);
    return { dispose() {} };
  }

  stage.innerHTML = "";
  const canvas = renderer.domElement;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", `${sceneData.caption} 方向键切换节点，Enter 固定，Esc 取消。`);
  canvas.tabIndex = 0;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  stage.appendChild(canvas);

  const small = window.matchMedia("(max-width: 720px)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 100);
  camera.position.set(0, 0, 17.6);
  camera.lookAt(0, 0, 0);

  const board = new THREE.Group();
  scene.add(board);

  const dotTex = makeDotTexture();
  const glowTex = makeGlowTexture();

  /* ---------- 背景尘埃 ---------- */
  const DUST = small ? 46 : 90;
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 17.4;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 9.2;
    dustPos[i * 3 + 2] = -2.4 - Math.random() * 2.4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: dotTex,
    color: 0x9c968b,
    size: 0.09,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.renderOrder = 0;
  scene.add(dust);

  /* ---------- 节点 ---------- */
  const nodeById = new Map<string, ArchNode>();
  const nodeRuntimes: NodeRuntime[] = [];
  const nodeMeshes: THREE.Mesh[] = [];

  sceneData.nodes.forEach((node, i) => {
    nodeById.set(node.id, node);

    const tex = makeCanvasTexture(drawNodeCanvas(node));
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
    });

    const geo = new THREE.PlaneGeometry(node.w * S, node.h * S);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.nodeId = node.id;
    const baseX = wx(node.x + node.w / 2);
    const baseY = wy(node.y + node.h / 2);
    const baseZ = node.tone === "accent" ? 0.06 : 0;
    mesh.position.set(baseX, baseY, baseZ);
    mesh.renderOrder = 4;
    board.add(mesh);
    nodeMeshes.push(mesh);

    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(node.w * S + 1.1, node.h * S + 1.1),
      glowMat
    );
    glow.position.set(baseX, baseY, baseZ - 0.05);
    glow.renderOrder = 3;
    board.add(glow);

    nodeRuntimes.push({
      node,
      mesh,
      mat,
      glowMat,
      baseX,
      baseY,
      baseZ,
      phase: i * 0.9 + Math.random() * 0.6,
      hl: 0,
    });
  });

  /* ---------- 连线 ---------- */
  const linkRuntimes: LinkRuntime[] = [];

  for (const link of sceneData.links) {
    const fromNode = nodeById.get(link.from);
    const toNode = nodeById.get(link.to);
    if (!fromNode || !toNode) continue;

    const curve = buildCurve(fromNode, toNode, link);
    const pts = curve.getPoints(96);

    // 细带 + 柔光带：WebGL 的 lineWidth 在多数平台恒为 1px，用网格带保证线宽可控
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x9a7a4a,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const glowMesh = new THREE.Mesh(buildRibbonGeometry(pts, 0.085), glowMat);
    glowMesh.renderOrder = 1;
    board.add(glowMesh);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x6f7e92,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const coreMesh = new THREE.Mesh(buildRibbonGeometry(pts, 0.026), coreMat);
    coreMesh.renderOrder = 2;
    board.add(coreMesh);

    // 采样点用于粒子插值
    const samples = curve.getSpacedPoints(128);

    const count = link.bi ? 5 : 4;
    const pPos = new Float32Array(count * 3);
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pointsMat = new THREE.PointsMaterial({
      map: dotTex,
      color: 0xe0ad6b,
      size: 0.32,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(pointsGeo, pointsMat);
    points.renderOrder = 3;
    points.frustumCulled = false;
    board.add(points);

    const particles = Array.from({ length: count }, (_, i) => ({
      t: (i / count + Math.random() * 0.12) % 1,
      speed: 0.14 + Math.random() * 0.06,
      dir: link.bi && i % 2 === 1 ? -1 : 1,
    }));

    // 连线标签
    let labelMat: THREE.SpriteMaterial | null = null;
    if (link.label) {
      const { tex, w, h } = makeLabelTexture(link.label);
      labelMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(labelMat);
      const mid = curve.getPoint(0.5);
      const off = link.labelOffset ?? [0, 0];
      sprite.position.set(
        mid.x + off[0] * S,
        mid.y - off[1] * S,
        0.45
      );
      sprite.scale.set(w * S, h * S, 1);
      sprite.renderOrder = 5;
      board.add(sprite);
    }

    linkRuntimes.push({
      link,
      coreMat,
      glowMat,
      pointsMat,
      pointsGeo,
      samples,
      particles,
      labelMat,
      mix: 0,
    });
  }

  /* ---------- 指针与悬停 ---------- */
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(0, 0);
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false };
  let hoverId: string | null = null;
  let pinnedId: string | null = null;
  let kbdId: string | null = null;
  let focusId: string | null = null;

  const applyFocus = () => {
    const id = hoverId ?? kbdId ?? pinnedId;
    if (id === focusId) return;
    focusId = id;
    stage.style.cursor = hoverId ? "pointer" : "";
    const node = id ? nodeById.get(id) : null;
    if (hud) {
      hud.textContent = node
        ? `${node.title}${node.tip ? " — " + node.tip : ""}`
        : defaultHud;
      hud.classList.toggle("active", !!node);
    }
    if (reduced) renderStatic();
  };

  const pickNode = (): string | null => {
    board.updateMatrixWorld();
    raycaster.setFromCamera(pointerNdc, camera);
    const hit = raycaster.intersectObjects(nodeMeshes, false)[0];
    return hit ? ((hit.object.userData.nodeId as string) ?? null) : null;
  };

  const updatePointer = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointerNdc.set(nx, ny);
    pointer.tx = Math.max(-1, Math.min(1, nx));
    pointer.ty = Math.max(-1, Math.min(1, ny));
    pointer.inside = true;
  };

  const onPointerMove = (e: PointerEvent) => {
    updatePointer(e);
    kbdId = null;
    if (reduced) {
      hoverId = pickNode();
      applyFocus();
    }
  };
  const onPointerLeave = () => {
    pointer.inside = false;
    pointer.tx = 0;
    pointer.ty = 0;
    pointerNdc.set(0, 0);
    hoverId = null;
    applyFocus();
  };
  const onPointerDown = (e: PointerEvent) => {
    updatePointer(e);
    const id = pickNode();
    if (id) pinnedId = pinnedId === id ? null : id;
    else pinnedId = null;
    hoverId = id;
    kbdId = null;
    applyFocus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const nodes = sceneData.nodes;
    if (!nodes.length) return;
    const prevKeys = e.key === "ArrowLeft" || e.key === "ArrowUp";
    const nextKeys = e.key === "ArrowRight" || e.key === "ArrowDown";
    if (prevKeys || nextKeys) {
      e.preventDefault();
      let idx = nodes.findIndex((n) => n.id === (kbdId ?? focusId));
      if (idx < 0) idx = prevKeys ? 0 : -1;
      idx = (idx + (nextKeys ? 1 : -1) + nodes.length) % nodes.length;
      kbdId = nodes[idx].id;
      hoverId = null;
      pointer.inside = false;
      applyFocus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const target = kbdId ?? focusId;
      if (target) pinnedId = pinnedId === target ? null : target;
      applyFocus();
    } else if (e.key === "Escape") {
      kbdId = null;
      pinnedId = null;
      applyFocus();
    }
  };

  canvas.addEventListener("pointermove", onPointerMove, { passive: true });
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
  canvas.addEventListener("keydown", onKeyDown);

  /* ---------- 尺寸与可见性 ---------- */
  let viewW = 0;
  let viewH = 0;
  const resize = () => {
    const w = stage.clientWidth || 960;
    const h = stage.clientHeight || 540;
    if (!w || !h) return;
    viewW = w;
    viewH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reduced) renderStatic();
  };

  let inView = true;
  let syncLoop = () => {};
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      inView = entries.some((en) => en.isIntersecting);
      syncLoop();
    },
    { rootMargin: "80px" }
  );
  intersectionObserver.observe(stage);

  /* ---------- 静态渲染（reduced-motion） ---------- */
  function applyStatic() {
    const anyFocus = focusId !== null;
    for (const r of nodeRuntimes) {
      const active = focusId === r.node.id;
      const dim = anyFocus ? (active ? 1 : 0.58) : 1;
      r.mat.opacity = dim;
      r.mesh.position.set(r.baseX, r.baseY, r.baseZ + (active ? 0.28 : 0));
      r.mesh.scale.setScalar(active ? 1.045 : 1);
      r.glowMat.opacity = active ? 0.34 : r.node.tone === "accent" ? 0.18 : 0;
    }
    for (const l of linkRuntimes) {
      const connected =
        focusId !== null && (l.link.from === focusId || l.link.to === focusId);
      const mix = anyFocus ? (connected ? 1 : 0.22) : 1;
      l.coreMat.opacity = 0.68 * mix;
      l.coreMat.color.setHex(connected ? 0xd8a15f : 0x6f7e92);
      l.glowMat.opacity = (connected ? 0.2 : 0.11) * mix;
      l.pointsMat.opacity = 0.95 * mix;
      l.pointsMat.size = 0.32 + (connected ? 0.1 : 0);
      if (l.labelMat) l.labelMat.opacity = 0.9 * mix;
      updateParticles(l, 0);
    }
    board.rotation.set(0, 0, 0);
  }

  function renderStatic() {
    applyStatic();
    renderer.render(scene, camera);
  }

  function updateParticles(l: LinkRuntime, time: number) {
    const arr = l.pointsGeo.getAttribute("position") as THREE.BufferAttribute;
    const N = l.samples.length - 1;
    for (let i = 0; i < l.particles.length; i++) {
      const p = l.particles[i];
      let t = p.t + time * p.speed * p.dir;
      t = ((t % 1) + 1) % 1;
      const f = t * N;
      const i0 = Math.min(N, Math.floor(f));
      const i1 = Math.min(N, i0 + 1);
      const frac = f - i0;
      const a = l.samples[i0];
      const b = l.samples[i1];
      arr.setXYZ(
        i,
        a.x + (b.x - a.x) * frac,
        a.y + (b.y - a.y) * frac,
        0.3
      );
    }
    arr.needsUpdate = true;
  }

  /* ---------- 动画循环 ---------- */
  let time = 0;
  let last = performance.now();
  let focusMix = 0;

  const tick = () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!inView || document.hidden) return;
    time += dt;

    // 指针平滑与板面倾斜
    const k = Math.min(1, dt * 6);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    const rotY = pointer.x * 0.055 + Math.sin(time * 0.25) * 0.008;
    const rotX = -pointer.y * 0.04 + Math.cos(time * 0.2) * 0.006;
    board.rotation.y += (rotY - board.rotation.y) * k;
    board.rotation.x += (rotX - board.rotation.x) * k;

    hoverId = pointer.inside ? pickNode() : null;
    applyFocus();

    const anyHover = focusId !== null;
    focusMix += ((anyHover ? 1 : 0) - focusMix) * Math.min(1, dt * 8);

    // 节点
    for (let i = 0; i < nodeRuntimes.length; i++) {
      const r = nodeRuntimes[i];
      const intro = Math.min(1, Math.max(0, (time - i * 0.055) / 0.55));
      const ease = 1 - Math.pow(1 - intro, 3);

      const targetHl = focusId === r.node.id ? 1 : 0;
      r.hl += (targetHl - r.hl) * Math.min(1, dt * 12);

      const float = Math.sin(time * 0.55 + r.phase) * 0.025;
      const z = r.baseZ + float + r.hl * 0.3;
      const scale = (0.95 + 0.05 * ease) * (1 + 0.045 * r.hl);

      r.mesh.position.x = r.baseX;
      r.mesh.position.y = r.baseY + float * 0.5 - (1 - ease) * 0.25;
      r.mesh.position.z = z;
      r.mesh.scale.setScalar(scale);

      const dim = 1 - focusMix * 0.42 * (1 - r.hl);
      r.mat.opacity = ease * dim;

      const baseGlow =
        r.node.tone === "accent" ? 0.15 + 0.05 * Math.sin(time * 1.5 + r.phase) : 0;
      r.glowMat.opacity = ease * (baseGlow + r.hl * 0.32);
      r.glowMat.color.setHex(r.node.tone === "accent" ? 0xd8a15f : 0x9c968b);
    }

    // 连线
    for (let i = 0; i < linkRuntimes.length; i++) {
      const l = linkRuntimes[i];
      const intro = Math.min(1, Math.max(0, (time - 0.28 - i * 0.025) / 0.6));
      const connected =
        focusId !== null && (l.link.from === focusId || l.link.to === focusId);
      const target = anyHover ? (connected ? 1 : 0.22) : 1;
      l.mix += (target - l.mix) * Math.min(1, dt * 10);

      l.coreMat.opacity = intro * 0.68 * l.mix;
      l.coreMat.color.setHex(connected ? 0xd8a15f : 0x6f7e92);
      l.glowMat.opacity = intro * (connected ? 0.2 : 0.11) * l.mix;
      l.pointsMat.opacity = intro * 0.95 * l.mix;
      l.pointsMat.size = 0.32 + (connected ? 0.1 : 0);
      if (l.labelMat) l.labelMat.opacity = intro * 0.9 * l.mix;

      updateParticles(l, time);
    }

    // 尘埃缓慢漂移
    const pos = dustGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < DUST; i++) {
      let y = pos.getY(i) + dt * 0.035;
      if (y > 4.7) y = -4.7;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    dust.rotation.z = Math.sin(time * 0.08) * 0.02;

    renderer.render(scene, camera);
  };

  let running = false;
  syncLoop = () => {
    if (reduced) return;
    const shouldRun = inView && !document.hidden;
    if (shouldRun && !running) {
      running = true;
      last = performance.now();
      renderer.setAnimationLoop(tick);
    } else if (!shouldRun && running) {
      running = false;
      renderer.setAnimationLoop(null);
    }
  };
  const onVisibility = () => syncLoop();
  document.addEventListener("visibilitychange", onVisibility);

  resize();

  if (reduced) {
    renderStatic();
  } else {
    syncLoop();
  }

  return {
    dispose() {
      renderer.setAnimationLoop(null);
      document.removeEventListener("visibilitychange", onVisibility);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("keydown", onKeyDown);

      const textures = new Set<THREE.Texture>();
      const disposeMat = (m: THREE.Material) => {
        const map = (m as THREE.MeshBasicMaterial).map;
        if (map) textures.add(map);
        m.dispose();
      };
      scene.traverse((obj) => {
        const anyObj = obj as THREE.Mesh;
        anyObj.geometry?.dispose?.();
        const mat = anyObj.material;
        if (Array.isArray(mat)) mat.forEach(disposeMat);
        else if (mat) disposeMat(mat);
      });
      textures.add(dotTex);
      textures.add(glowTex);
      textures.forEach((t) => t.dispose());

      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      if (hud) {
        hud.textContent = defaultHud;
        hud.classList.remove("active");
      }
    },
  };
}

function renderFallback(stage: HTMLElement, sceneData: ArchScene) {
  stage.innerHTML = `<div class="arch-fallback">${sceneData.nodes
    .map(
      (n) => `<div class="arch-fallback-node">
        <strong>${n.title}</strong>
        ${(n.rows ?? []).map((r) => `<span>${r.t}</span>`).join("")}
      </div>`
    )
    .join("")}</div>`;
}
