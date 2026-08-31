# dsh-recruitment

一个可直接安装的招聘 Skill 包，包含招聘流程、references、Skill UI 描述和招聘工作台 View。

本仓库不是 DSH Plugin。`dsh-skillui` 是已经安装在 DSH 中的通用 UI Runtime；本仓库只提供 Skill 内容和 Skill UI 资源。

## 安装

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
```

安装完成后，DSH 应该能够发现 `recruitment` 及其子 Skill；打开 `dsh-skillui` 的 `Skill UI` Tab 时，由 Skill 的 `skillui/manifest.json` 指定招聘工作台页面。

前提是 `npx skills` 的全局安装目录位于 DSH 会扫描的 Skill 根目录中。若本机使用了自定义 Agent 目录，需要在 DSH 配置中加入该目录，或使用 DSH 支持的 Skill 根目录。

## 运行模型

```text
npx skills add
    ↓
安装 recruitment Skill 文件
    ↓
DSH Skill Provider 发现 SKILL.md
    ↓
dsh-skillui 读取 skillui/manifest.json
    ↓
Skill UI Tab 加载 views/index.html
    ↓
View 通过会话事件/结构化命令与招聘 Skill 交互
```

招聘 Skill 不需要额外注册 DSH Plugin；`dsh-skillui` 属于已经安装的一次性基础运行时。

## 目录结构

```text
dsh-recruitment/
├── skills/
│   ├── recruitment/
│   │   ├── SKILL.md
│   │   ├── skillui/manifest.json
│   │   ├── views/index.html
│   │   ├── references/
│   │   └── data-template/
│   ├── recruitment-active/SKILL.md
│   ├── recruitment-passive/SKILL.md
│   └── recruitment-comm/SKILL.md
├── docs/
├── tests/
└── package.json
```

## 数据安全边界

职位、候选人、聊天记录和简历图片属于运行时数据，不提交到 Git，也不随 Skill 更新覆盖。仓库只提供 schema 和空数据模板。当前默认数据目录为工作区下的 `.dsh/data/recruitment/`，正式接入前需要在 `dsh-skillui` 的运行时协议中确认数据投影和资源访问方式。

## 当前状态

- [x] 迁移四个招聘 Skill。
- [x] 迁移五份招聘 references。
- [x] 迁移招聘 View。
- [x] 增加 `skillui/manifest.json` 初版协议。
- [x] 增加安装结构契约测试。
- [ ] 让 `dsh-skillui` 自动发现已安装 Skill 的 UI manifest。
- [ ] 接入会话状态投影和结构化 UI 命令。
- [ ] 在 DSH Desktop 中完成端到端测试。

## 参考

- [DSH Skills](https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/skills)
- [DSH Client Modules](https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/client-modules)
- [skills CLI](https://github.com/vercel-labs/skills/blob/main/README.md)
