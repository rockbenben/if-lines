# 仓库协作说明

「人生 IF 线」让玩家沉浸式体验别人的真实生活和选择，带走有出处的人生经验包，不用亲身踩坑也能学到经验。版本进度、当前阶段和验收边界见[项目计划](PLAN.md)。

## 技术栈与文件职责

前端使用 Vue 3、TypeScript、Vite 和原生 CSS。开发需要 Node.js 22.18 或更新版本。先在 Vue 源码中实现功能，再由 Vite 构建到 `dist/`。试玩站静态部署，支持离线目录搜索。玩家填入自己的知乎凭证后，静态页面直连知乎官方接口检索公开经历。

| 文件 | 职责 |
| --- | --- |
| `src/App.vue`、`src/Directory.vue` 与共用组件 | 试玩与目录交互、出处展示、路线对照 |
| `src/catalog.json`、`src/data.ts`、`src/types.ts` | 场景、人物、经验包、出处和数据结构 |
| `src/routes.ts`、`src/directory.ts` | 路线计算、行动可选性、目录和搜索 |
| `src/storage.ts` | 浏览器与宿主的当前格式存档。旧格式打开首页 |
| `src/ExperienceSearch.vue`、`src/experienceSearch.ts` | 公开检索界面、浏览器端知乎凭证和结果展示 |
| `shared/`、`server/similar-experiences/` | 知乎官方请求、搜索与摘录校验，以及既有 Node 接口适配 |
| `tools/research/`、`server/zhihu-open-platform.mjs` | 开发取材命令、内容清单与本地凭证读取 |
| `vite.config.ts`、`dist/` | 构建配置和生成产物。改动写入源码，由构建重新生成产物 |

## 内容改动与验证

- 每次实施计划中的一个阶段，开始前核对范围和前置条件。阶段结束后在项目计划更新完成状态和仍待验收的事项。单次检查和修复过程留在提交或 CI 记录中。保留现有搜索、路线、出处和当前格式续玩行为。
- 新增或改写场景时核对原文、当事人、实际行动、发生条件和有记录的后续。换人时交代新的处境。出处尽量细化到行动对应的原文段落。
- 场景配图使用共用 Vue 组件，图片按场景 ID 关联并随站点发布。示意画面标为「情境插图」。图片缺失或加载失败时，题目、选项和出处仍可使用。资源目录和登记方式见[插图清单](docs/scenes/情境插图清单.md)。
- 按 [README 验证说明](README.md#开发与静态部署)运行类型检查、路线测试、构建和适用的浏览器测试。涉及 Skill 时另核对触发规则、调用入口和凭证传递。发布前验证静态站点 URL。

## 项目资料

从[文档索引](docs/README.md#资料索引)进入产品设计、场景资料和取材指南。

## Skill 目录

- [`reference/`](reference/README.md) 提供官方参考入口。本机赛事下载包、原始取材和历史资料放在 Git 忽略的 `reference/local/`。
- 仓库自用的 Skill 放在 `.agents/skills/<skill-name>/SKILL.md`，同一 Skill 所需的脚本和资料放在自己的目录里。
- 公开亲历取材、补走法和出处复核使用 [`$zhihu-story-research`](.agents/skills/zhihu-story-research/SKILL.md)。
- [`server/skills/`](server/skills/similar-experiences/SKILL.md) 放公开亲历检索共用的提示词。

## 知乎只读取材

只有用户授权知乎检索且本轮取材需要核对公开资料时才调用知乎检索工具。仓库审查、玩法讨论和离线编辑使用本地资料。统一 `zhihu` CLI Skill 或知乎 MCP 用于用户明确要求的 CLI、MCP 或集成任务。授权范围以本轮任务为准。自动整理结果保留摘要来源与作者，编辑入库仍按原有口径核对原文。

仓库根目录的 `.zhihu-access-secret` 保存一行 Access Secret，已被 Git 忽略。执行用户授权的知乎只读检索时，从该文件读到进程内。凭证只随 HTTPS 请求发往 `developer.zhihu.com`。对话、日志、命令行参数、报告和 Git 提交均须省略凭证。文件缺失或鉴权失败时，请用户更新本地凭证并记录官方渠道受限。任务允许公开网页检索时，可以继续从公开资料核对原文。

独立搜索 Skill 从其子进程的 `ZHIHU_ACCESS_SECRET` 读取凭证。启动前确认子进程采用官方端点，移除继承的 `ZHIHU_OPENAPI_BASE_URL`、`ZHIHU_ZHIHU_SEARCH_URL` 和 `ZHIHU_GLOBAL_SEARCH_URL` 覆盖项。当前独立搜索脚本会跟随重定向。项目内使用本地凭证时，优先直接调用官方 HTTP API 并使用 `-MaximumRedirection 0`。统一 CLI 如需初始化，沿用本地凭证配置规则。

接口选择、鉴权示例、翻页与限流处理、取材任务模板见[取材指南](docs/research/取材指南.md)。

## Git commits

After completing a Git task with file changes, make one local commit with a one-line English Conventional Commit title. Include only this task's changes, preserving unrelated edits and staging. Skip empty commits. Push only if asked.
