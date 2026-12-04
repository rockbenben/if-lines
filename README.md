# 人生 IF 线

> 不用亲身踩坑，也能从别人的真实选择里学到人生经验。

[![License: MIT](https://img.shields.io/badge/License-MIT-1d5b56)](LICENSE) [![365 开源计划 #050](https://img.shields.io/badge/365%20%E5%BC%80%E6%BA%90%E8%AE%A1%E5%88%92-%23050-1f6feb)](https://github.com/rockbenben/365opensource)

[在线试玩](https://if.newzone.top/) · [从源码运行](#本地运行) · [参与取材](#参与取材)

<img src="docs/images/demo.webp" width="660" alt="第一次去外地报到的情境界面，家里想送你到学校，眼前有三种走法">

想换工作时，是先辞职，还是边上班边找？代入当事人的处境，体验他们实际做过的选择，看看后来各自遇到了什么。走完一段，可以带走一份记下处境、选择、结果和出处的人生经验包。

## 怎么玩

1. 首页会轮播不同人生阶段里有多种真实走法的开局，选「走进这一幕」开始。也可以向下浏览带封面的经验包，或搜「带娃」「转专业」。
2. 读完处境，选择一个行动查看后续。搜「家里没有电脑」可以试试从人物开始的一幕，跟周花卷去表哥家，或跟肖婷去学校机房，再做出第一个行动。
3. 用方向键切换选项，按 `Enter` 或空格确认。剧情中也可按对应数字键选择行动，只有一个行动时可直接确认。读到结尾，直接按 `Enter` 或空格会接着往前读。有多个后续时，默认进入排在首位的经历。`Backspace` 退回上一幕，`Esc` 开关菜单。

35 个经验包、102 个开局、301 个场景，覆盖升学、求职、跨城通勤、家庭照护和退休等处境。每个场景配有[情境插图](docs/scenes/情境插图清单.md)。

- **接着走。** 同一位当事人有记录的后续可以继续体验。到了宿舍，还可以去拿被褥，或看看第二天怎么跟新同学吃饭。
- **对照走法。** 结果页先列出可以接着读的经历，下方保留刚才那个问题尚未尝试的走法。如果未读走法来自更早一幕，可用下一幕入口右侧的分岔图标展开原问题。已经走过的路线可以在流向画布上回看。
- **查出处和续玩。** 在结果旁查看这一步的出处，再打开原文。普通地址打开目录，点「继续上次的情境」可恢复进度。进入情境后，地址会加上 `?view=story`，刷新会回到这一局。收尾后可以下载本局经历的文本记录。

目录搜索覆盖已收录的经验包、抉择和选项条件。经历与原文见[亲历与可玩走法](docs/scenes/亲历与可玩走法.md)。

## 用知乎查找公开经历

在目录搜索框下展开「找公开经历」，填入自己的知乎开放平台 Access Secret。目录没有匹配时，点「用这句话找公开经历」即可带入当前输入。凭证可仅在本页使用，点「保存到此浏览器」可在刷新后继续使用，点「清除凭证」可移除。[获取知乎凭证](https://developer.zhihu.com/profile)

输入关键词或描述处境，例如「想辞职照顾父母，但家里还需要我的收入」。搜索同时查知乎和全网。输入处境时，知乎直答提炼检索词，并从同一批来源中挑选最多三段能对照摘要的亲历。

有亲历时，先展示当事人的处境、行动和后续，可点「查看搜索来源」展开同一批原始摘要。没有匹配亲历或直答整理失败时，直接显示搜索来源。来源默认预览命中词附近的三行，可展开完整摘要，也可点标题查看原文。

这些能力对应官方 CLI Skill 的 `search zhihu`、`search global` 和 `answer`。静态页面直接请求知乎官方 HTTPS 接口，使用填写凭证的账号额度。普通目录搜索和内置试玩离线可用。 [知乎 CLI 文档](https://developer.zhihu.com/docs?key=zhihu_cli)

当前设计和其他项目资料见[文档索引](docs/README.md#资料索引)。

## 参与取材

在仓库根目录的 `.zhihu-access-secret` 中填入自己的知乎开放平台 Access Secret，再运行仓库自带的取材命令。

```sh
npm run research:zhihu -- zhihu "大学 转专业 补课 亲身经历"
```

结果是待核摘要，入库前请核对原文。授权和核验流程也整理在仓库自带的取材 Skill 中。 [取材指南](docs/research/取材指南.md#仓库取材命令) · [取材 Skill](.agents/skills/zhihu-story-research/SKILL.md)

## 本地运行

本地启动需要 Node.js 22.18 或更新版本。在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开终端显示的地址，选择「第一次去外地报到」，再选一个行动查看后续。

### 修改自己的版本

1. 改场景时，先用 `npm run --silent research:inventory -- campus` 查场景 ID、行动和出处。把 `campus` 换成要改的经验包 ID，省略则列全库。按 `editFile` 找场景定义，按 `relatedEditFiles` 找条件或衔接等补充文案。行动有 `resultEdit` 时，到标出的场景和选项修改共用结果，`pick` 从 0 开始。经验包编排在 [`src/data.ts`](src/data.ts)。「第一次去外地报到」的选项在 `src/catalog.json` 使用具名字段。修改文案或调整顺序时，保留原有行动的 `id` 和 `legacyPick`，供两种存档恢复使用。
2. 改界面时，从 [`src/App.vue`](src/App.vue)、[`src/Directory.vue`](src/Directory.vue) 和 [`src/style.css`](src/style.css) 开始。新增配图使用 1080 × 720 的 WebP，放在 `src/assets/scenes/`，按场景 ID 在 [`src/sceneVisuals.ts`](src/sceneVisuals.ts) 登记文件和替代文字。
3. 用开发服走一遍改动的路线，再执行下方检查。发布用 `npm run build` 重新生成 `dist/`。

更多文件职责见[仓库协作说明](AGENTS.md#技术栈与文件职责)。

### 开发与静态部署

运行类型检查、路线及服务端测试，并构建静态产物。浏览器测试需要 Python Playwright 和 Chrome。

```sh
npm run typecheck
npm test
npm run build
python -X utf8 tests/browser.py
```

GitHub CI 在静态构建后检查全库插图，以及目录搜索、分支和另开一局后的续玩、关闭菜单后的数字键、校园兼职结果页的刘看山引导、经验包下载、三条路线独立续玩、宿主存档恢复、窄屏画布和路线动效。插图测试在 320 px 和 1280 px 视口断网逐项核对题面、结果、续场和对照的图片文件、替代文字及解码。只跑插图回归时，在构建后执行 `python -X utf8 tests/browser.py SceneArtworkTests`。

静态部署使用整个 `dist/`，保留 `assets/`、`scenes/` 的相对路径，以及生成的 `LICENSE` 和 `THIRD-PARTY-NOTICES.txt`。

构建后可运行 `npm run preview` 或 `npm start`，在本机浏览静态产物。

公开搜索随静态产物发布。用户在浏览器填写凭证，联网后即可使用。在站点设置了内容安全策略时，`connect-src` 需允许 `https://developer.zhihu.com`。静态构建不会打包仓库根目录的开发凭证文件。 [授权和凭证规则](AGENTS.md#知乎只读取材)

#### EdgeOne Pages

推送到 `main` 后，CI 的类型检查、测试、构建、插图和核心试玩回归全部通过时，同一工作流会把通过验证的 `dist/` 发布到 `gh-pages` 分支根目录。

在 EdgeOne Pages 导入 `rockbenben/if-lines`，选择 `gh-pages` 为生产分支。框架预设选「其他」，根目录与输出目录填 `./`，安装命令和构建命令留空。生产站点使用 [if.newzone.top](https://if.newzone.top/)。需要变更域名时，在 EdgeOne 控制台的域名管理中绑定并按提示配置 DNS。 [导入仓库](https://pages.edgeone.ai/document/importing-a-git-repository) · [构建配置](https://pages.edgeone.ai/document/build-guide) · [自定义域名](https://pages.edgeone.ai/document/custom-domain)

## 许可证

代码按 [MIT](LICENSE) 授权。引用的采访、报道和回答等第三方素材归原权利人，出处和署名随各步走法保留。

## 关于 365 开源计划

[365 开源计划](https://github.com/rockbenben/365opensource) 的第 **#050** 个项目——一个人 + AI，一年 300+ 个开源项目。

[提交你的需求 →](https://365.aishort.top/) · [Discord](https://discord.gg/PZTQfJ4GjX) · [Telegram](https://t.me/aishort_top)
