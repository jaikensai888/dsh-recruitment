# dsh-recruitment 纯 Skill 架构

状态：正式方案

日期：2026-08-31

## 1. 核心决定

`dsh-recruitment` 是一个标准 Skill 包，不是 DSH Plugin。

用户安装招聘能力时只执行：

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
```

`dsh-skillui` 是已经安装在 DSH 中的通用 UI Runtime。它只安装一次，之后负责发现已安装 Skill 的 UI 描述、加载 View、连接当前会话并转发 UI 交互。

```mermaid
flowchart LR
    INSTALL[npx skills add] --> ROOT[全局 Skill 根目录]
    ROOT --> DISCOVER[DSH Skill Provider]
    DISCOVER --> SKILL[recruitment Skill]
    DISCOVER --> MANIFEST[skillui/manifest.json]
    MANIFEST --> RUNTIME[dsh-skillui Runtime]
    RUNTIME --> TAB[Skill UI Tab]
    TAB --> VIEW[招聘工作台 View]
    VIEW --> BRIDGE[会话事件/结构化命令]
    BRIDGE --> SKILL
```

## 2. 三个组件的职责

### `dsh-recruitment`

负责招聘业务内容：

- 招聘入口 Skill。
- 主动招聘、被动巡检、候选人沟通子 Skill。
- 平台操作手册、数据 schema 和消息模板。
- 招聘工作台 HTML View。
- Skill UI manifest。
- 数据目录和简历资源的使用约定。

不负责：

- DSH Profile 注册。
- Sidebar Tab 注册。
- DSH Web Server 路由注册。
- 独立的 Host/Client 插件入口。

### `dsh-skillui`

负责所有 Skill 共用的运行时：

- 扫描已安装 Skill 的 `skillui/manifest.json`。
- 校验 Skill UI 入口和资源路径。
- 在共享 Skill UI Tab 中加载 View。
- 注入 `sessionId`、`skillId`、`workflowId`。
- 将 View 命令转换为当前会话的结构化输入。
- 向 View 提供状态投影、资源访问和会话事件。

### `dsh-better-sidebar`

只负责 Sidebar 布局和 Tab 生命周期。它不理解招聘，也不扫描 Skill 文件。

## 3. 已实现的 `dsh-skillui` Runtime 边界

`dsh-skillui` 作为一次性基础插件提供以下通用能力：

1. 扫描 `npx skills add` 产生的用户 Skill 根目录。
2. 校验 `skillui/manifest.json`，只允许声明的 `views/` 文件被访问。
3. 注册 `skillui_open` 工具；它绑定调用它的 DSH 会话并排队打开请求。
4. 客户端轮询当前会话的打开队列，再通过 `dsh-better-sidebar.openTab(seed, scope)` 打开同级 Skill UI Tab。
5. 给 View 注入 `sessionId`、`skillId`、`workflowId`，提供 workspace JSON 投影和资源白名单接口。
6. 校验 View 命令和 manifest 命令白名单，并把命令转成当前会话的队列输入。

招聘业务仍由 `dsh-recruitment` 自己处理；这些能力不应为招聘单独复制一套 DSH Plugin。

## 4. Skill 包目录

```text
dsh-recruitment/
├── skills/
│   ├── recruitment/
│   │   ├── SKILL.md
│   │   ├── skillui/
│   │   │   └── manifest.json
│   │   ├── views/
│   │   │   └── index.html
│   │   ├── references/
│   │   └── data-template/
│   ├── recruitment-active/SKILL.md
│   ├── recruitment-passive/SKILL.md
│   └── recruitment-comm/SKILL.md
├── docs/
├── tests/
└── package.json
```

`recruitment` 是拥有 UI 的主 Skill；三个子 Skill 共享主 Skill 的 references。使用 `--all` 安装时，四个 Skill 一起进入全局 Skill 根目录。

## 5. Skill UI manifest

当前 manifest：

```json
{
  "schemaVersion": 1,
  "skillId": "recruitment",
  "title": "招聘工作台",
  "entry": "views/index.html",
  "state": {
    "mode": "workspace-json",
    "root": ".dsh/data/recruitment",
    "files": {
      "positions": "positions.json",
      "candidates": "candidates.json",
      "passiveState": "passive-state.json"
    },
    "pollIntervalMs": 5000
  },
  "resources": {
    "root": ".dsh/data/recruitment",
    "allow": ["resumes/**"]
  },
  "commands": [
    "position.pause",
    "position.resume",
    "position.restart",
    "position.stop",
    "candidate.markHandled"
  ]
}
```

其中 `entry` 相对于 `skills/recruitment/`，不允许指向 Skill 目录之外的文件。

## 6. 运行时交互（已实现）

```mermaid
sequenceDiagram
    participant User as 用户
    participant Session as DSH 会话
    participant Skill as recruitment Skill
    participant Host as dsh-skillui Host
    participant Queue as Skill UI 打开队列
    participant Client as dsh-skillui Client
    participant Sidebar as dsh-better-sidebar
    participant View as 招聘 View
    participant Data as 工作区数据

    User->>Session: 输入招聘请求
    Session->>Skill: 发现并加载 SKILL.md
    Skill->>Host: 调用 skillui_open(skillId, workflowId)
    Host->>Host: 校验 manifest 并绑定调用会话
    Host->>Queue: 排队当前 sessionId 的打开请求
    Client->>Queue: 轮询当前 sessionId
    Queue-->>Client: 返回一次性打开请求
    Client->>Sidebar: openTab(seed, {sessionId})
    Sidebar->>View: 加载 manifest entry HTML
    View-->>User: 展示招聘工作台
    Skill->>Data: 读取或更新招聘数据
    View->>Host: 请求 JSON 投影/简历资源
    Host-->>View: 返回当前 session 的数据
    User->>View: 点击暂停/恢复/标记已处理
    View->>Client: 发送带身份的命令 envelope
    Client->>Client: 校验身份和命令白名单
    Client->>Session: queue prompt（Skill UI command）
    Session->>Skill: 执行并校验命令
    Skill->>Data: 更新状态
    View->>Host: 下一轮轮询读取投影
    Host-->>View: 返回更新后的数据
```

## 7. 数据边界

Skill 包只提供模板：

```text
skills/recruitment/data-template/
├── positions.example.json
├── candidates.example.json
└── passive-state.example.json
```

真实数据默认放在：

```text
<workspace>/.dsh/data/recruitment/
```

包括：

- `positions.json`
- `candidates.json`
- `passive-state.json`
- `resumes/{candidateId}/*.png`

UI 不能直接读取本地文件系统；必须通过 `dsh-skillui` 的受保护资源/投影接口访问。

## 8. 安装与发现的前提

`npx skills add -g` 负责把 Skill 安装到用户级 Skill 目录。`dsh-skillui` 默认扫描 `.agents/skills`、`.claude/skills`、`.codex/skills` 和 `.dsh/skills` 的本地与用户级目录；如果 CLI 使用了其他目录，可通过 `DSH_SKILLUI_ROOTS` 配置额外根目录，并重启/重新加载 DSH Profile。

本仓库不提供：

```text
dsh.plugin.json
cordis.patch.yml
DSH Profile 安装脚本
```

DSH Plugin 管理命令只适用于安装或更新 `dsh-skillui` 这样的基础插件，不适用于每个招聘 Skill。

如果希望安装招聘 Skill 后同时准备浏览器 bridge，可以执行：

```bash
npx dsh-recruitment setup --ensure-mcp-chrome
```

该命令只在显式传入选项时检测并安装 `mcp-chrome-bridge`，然后更新 DSH Profile；Chrome 扩展的加载和 Connect 仍由用户完成。

## 9. 迁移阶段

### Phase 1：标准 Skill 包

- [x] 迁移四个 Skill。
- [x] 迁移 references、View 和数据模板。
- [x] 增加 Skill UI manifest。
- [x] 清理 Hermes/Next 专属路径。

### Phase 2：通用 Skill UI Runtime

- [x] 将 `dsh-skillui` 的固定 Demo 路由改为 Skill manifest 注册表。
- [x] 支持从已安装 Skill 目录加载 View。
- [x] 完成会话身份注入和安全路径校验。

### Phase 3：会话和数据桥接

- [x] 定义 workspace JSON 状态投影格式。
- [x] 定义 UI 命令到当前会话输入的转换。
- [x] 支持招聘 JSON 和简历资源的安全访问。
- [x] 支持 5 秒轮询更新，事件推送作为后续优化。

### Phase 4：DSH Desktop 验证

- [ ] 运行 `npx skills add jaikensai888/dsh-recruitment --all -g -y`。
- [ ] DSH 发现招聘 Skill。
- [ ] 招聘 Skill 调用 `skillui_open`，Skill UI Tab 打开招聘工作台。
- [ ] UI 操作回到当前会话并更新状态。
