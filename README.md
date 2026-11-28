# 人生 IF 线

> 不用亲身踩坑，也能从别人的真实选择里学到人生经验。

[![License: MIT](https://img.shields.io/badge/License-MIT-1d5b56)](LICENSE) [![365 开源计划 #050](https://img.shields.io/badge/365%20%E5%BC%80%E6%BA%90%E8%AE%A1%E5%88%92-%23050-1f6feb)](https://github.com/rockbenben/365opensource)

[在线试玩](https://if.newzone.top/) · [从源码运行](#本地运行)

<img src="docs/images/demo.webp" width="660" alt="第一次去外地报到的情境界面，家里想送你到学校，眼前有三种走法">

想换工作时，是先辞职，还是边上班边找？代入当事人的处境，体验他们实际做过的选择，看看后来各自遇到了什么。走完一段，可以带走一份记下处境、选择、结果和出处的人生经验包。

## 怎么玩

1. 从经验目录选「第一次去外地报到」，也可以搜「带娃」或「转专业」。
2. 等选项出现，或点「直接看选项」。点击一个行动或按数字键 1–3，查看结果。

35 个经验包、102 个开局、301 个场景，覆盖升学、求职、跨城通勤、家庭照护和退休等处境。每个场景配有[情境插图](docs/scenes/情境插图清单.md)。

- **接着走。** 同一位当事人有记录的后续可以继续体验。到了宿舍，还可以去拿被褥，或看看第二天怎么跟新同学吃饭。
- **对照走法。** 在结果页选同一处境的另一种做法，或在流向画布上回看已经走过的路线。
- **查出处和续玩。** 在回看中打开这一步对应的原文。刷新后可以续玩，收尾后可以下载本局经历的文本记录。

目录搜索覆盖已收录的经验包和抉择。经历与原文见[亲历与可玩走法](docs/scenes/亲历与可玩走法.md)。

## 下一步 · 查找相似经历

计划让玩家描述自己遇到的处境和正在考虑的做法，从公开自述和访谈中查找相似经历。结果会展示当事人的处境、行动、已记录的后续和出处。这项在线搜索尚未开发。

当前设计和其他项目资料见[文档索引](docs/README.md#资料索引)。

## 本地运行

本地启动需要 Node.js 22.18 或更新版本。在仓库根目录运行以下命令。

```sh
npm install
npm run dev
```

打开终端显示的地址，选择「第一次去外地报到」，再选一个行动查看后续。

### 开发与静态部署

运行类型检查、路线及服务端测试，并构建静态产物。浏览器测试需要 Python Playwright 和 Chrome。

```sh
npm run typecheck
npm test
npm run build
python -X utf8 tests/browser.py
```

浏览器回归从当前场景和路线数据生成用例。在 320 px 和 1280 px 视口断网逐项核对题面、行动结果、续场和关联对照的图片文件、替代文字及解码。GitHub CI 在静态构建后自动跑这组检查。只跑插图回归时，在构建后执行 `python -X utf8 tests/browser.py SceneArtworkTests`。

静态部署使用整个 `dist/`，保留 `assets/`、`scenes/` 的相对路径，以及生成的 `LICENSE` 和 `THIRD-PARTY-NOTICES.txt`。

#### EdgeOne Pages

推送到 `main` 后，CI 的类型检查、测试、构建和插图回归全部通过时，同一工作流会把通过验证的 `dist/` 发布到 `gh-pages` 分支根目录。

在 EdgeOne Pages 导入 `rockbenben/if-lines`，选择 `gh-pages` 为生产分支。框架预设选「其他」，根目录与输出目录填 `./`，安装命令和构建命令留空。生产站点使用 [if.newzone.top](https://if.newzone.top/)。需要变更域名时，在 EdgeOne 控制台的域名管理中绑定并按提示配置 DNS。 [导入仓库](https://pages.edgeone.ai/document/importing-a-git-repository) · [构建配置](https://pages.edgeone.ai/document/build-guide) · [自定义域名](https://pages.edgeone.ai/document/custom-domain)

## 许可证

代码按 [MIT](LICENSE) 授权。引用的采访、报道和回答等第三方素材归原权利人，出处和署名随各步走法保留。

## 关于 365 开源计划

[365 开源计划](https://github.com/rockbenben/365opensource) 的第 **#050** 个项目——一个人 + AI，一年 300+ 个开源项目。

[提交你的需求 →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
