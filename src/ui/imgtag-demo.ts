type Query = { q: string; results: { title: string; tags: string; score: number; hue: number }[] };

const QUERIES: Query[] = [
  {
    q: "海边日落",
    results: [
      { title: "海平面上的暖色天空", tags: "日落 · 海面 · 逆光", score: 0.93, hue: 24 },
      { title: "沙滩与退潮的纹理", tags: "沙滩 · 纹理 · 俯拍", score: 0.86, hue: 40 },
      { title: "黄昏时分的城市天际线", tags: "城市 · 黄昏 · 远景", score: 0.78, hue: 8 },
    ],
  },
  {
    q: "赛博朋克街道",
    results: [
      { title: "雨夜霓虹招牌的窄巷", tags: "霓虹 · 雨夜 · 街道", score: 0.95, hue: 280 },
      { title: "便利店冷光下的路人", tags: "夜景 · 冷光 · 人物", score: 0.87, hue: 210 },
      { title: "高架桥下的车流光轨", tags: "长曝光 · 车流 · 城市", score: 0.81, hue: 320 },
    ],
  },
  {
    q: "白色小猫",
    results: [
      { title: "窗台上的白色长毛猫", tags: "猫 · 室内 · 柔光", score: 0.94, hue: 44 },
      { title: "毛毯上蜷缩的幼猫", tags: "幼猫 · 毛毯 · 特写", score: 0.85, hue: 30 },
      { title: "雪地里的小型犬", tags: "犬 · 雪地 · 户外", score: 0.62, hue: 200 },
    ],
  },
];

export function mountImgtagDemo(root: HTMLElement): () => void {
  root.innerHTML = `
    <div class="demo">
      <div class="demo-head">
        <span class="dot"></span>语义检索 · 召回排序
        <span class="demo-note">输入一句话，看文本向量如何召回图片</span>
      </div>
      <div class="demo-body">
        <div class="query-demo">
          <div class="query-row">
            <span class="mono dim" style="align-self:center;margin-right:4px">语义检索</span>
            ${QUERIES.map(
              (q, i) =>
                `<button class="chip ghost ${i === 0 ? "active" : ""}" data-q="${i}">${q.q}</button>`
            ).join("")}
          </div>
          <div class="results" id="imgtag-results"></div>
          <p class="mono dim" style="font-size:10px">示意数据 · 相似度为余弦分数，缩略图为占位色块</p>
        </div>
      </div>
    </div>`;

  const results = root.querySelector<HTMLElement>("#imgtag-results")!;
  let timers: number[] = [];

  const clearTimers = () => {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  };

  const renderQuery = (idx: number) => {
    clearTimers();
    const q = QUERIES[idx];
    results.innerHTML = q.results
      .map(
        (r) => `
        <div class="result">
          <div class="thumb" style="background:
            radial-gradient(120% 120% at 20% 15%, hsl(${r.hue} 85% 62% / .95), hsl(${
          (r.hue + 40) % 360
        } 70% 34% / .9) 45%, #0b0f18 100%)"></div>
          <div>
            <div class="rt">${r.title}</div>
            <div class="rtags">${r.tags}</div>
          </div>
          <div class="score">${r.score.toFixed(2)}</div>
          <div class="bar"><i></i></div>
        </div>`
      )
      .join("");

    const rows = Array.from(results.querySelectorAll<HTMLElement>(".result"));
    rows.forEach((row, i) => {
      timers.push(
        window.setTimeout(() => {
          row.classList.add("show");
          const bar = row.querySelector<HTMLElement>(".bar i")!;
          bar.style.width = `${q.results[i].score * 100}%`;
        }, 80 + i * 110)
      );
    });
  };

  root.querySelectorAll<HTMLButtonElement>("[data-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      root.querySelectorAll<HTMLButtonElement>("[data-q]").forEach((b) =>
        b.classList.toggle("active", b === btn)
      );
      renderQuery(Number(btn.dataset.q));
    });
  });

  renderQuery(0);

  return clearTimers;
}
