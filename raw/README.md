# raw/ · 原始截图素材

这里放**未经压缩的原始截图**，属于中间文件，内容不进 git（见仓库根的 `.gitignore`），也不会被 Vite 部署。

```
raw/
├─ yui/               # 截图：目录名 = projects.ts 里的 project id
│  ├─ overview.png
│  ├─ models.png
│  └─ permissions.png
├─ imgtag/
│  └─ dashboard.png
└─ wan/
   └─ overview.png
```

规则：

1. 目录名用项目 id（`yui` / `wan` / `imgtag`），一个项目一个目录；
2. 文件名用语义名，全小写连字符（`daily-still`、`permissions`），不要带项目前缀；
3. 文件名决定输出名：`raw/imgtag/dashboard.png` → `public/shots/imgtag/dashboard.jpg`；
4. 跑 `npm run shots:build` 统一压到宽 1600、JPEG q82；加 `--only imgtag` 只处理一个项目，`--force` 强制重做；
5. 成品由脚本产出，**不要手工往 `public/shots/` 里塞文件**——`npm run shots:check` 会把没被数据引用的图报成孤儿；
6. 原始视频放 `raw/videos/<project-id>/<name>.mp4`，跑 `npm run videos:build` 生成 `public/videos/<project-id>/<name>.mp4` 与同名 `.jpg` 封面，同样由 `shots:check` 校验引用与孤儿文件。
