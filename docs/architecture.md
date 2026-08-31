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

## 3. 当前 `dsh-skillui` 需要补齐的能力

当前版本还是 Demo 实现，只能加载固定 Demo 页面。要支持本仓库，需要把它扩展为通用 Runtime：

1. Skill UI manifest 注册表。
2. 根据 `skillId` 解析安全的 `entry` 路径。
3. 根据当前 DSH 会话创建 Tab 元数据。
4. 通用状态投影接口。
5. 通用资源接口，尤其是招聘简历图片。
6. UI 命令到会话输入或 Skill action 的转换。
7. 会话事件到 View 的更新通知。

这些能力属于 `dsh-skillui`，不应为招聘单独复制一套 DSH Plugin。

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

当前初版 manifest：

```json
{
  "schemaVersion": 1,
  "skillId": "recruitment",
  "title": "招聘工作台",
  "entry": "views/index.html",
  "state": {
    "mode": "session-projection",
    "pollIntervalMs": 5000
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

## 6. 运行时交互

```mermaid
sequenceDiagram
    participant User as 用户
    participant Session as DSH 会话
    participant Skill as recruitment Skill
    participant Runtime as dsh-skillui
    participant View as 招聘 View
    participant Data as 工作区数据

    User->>Session: 输入招聘请求
    Session->>Skill: 发现并加载 SKILL.md
    Skill->>Data: 读取或更新招聘数据
    Skill-->>Session: 输出阶段结果/状态事件
    Runtime->>Runtime: 读取 recruitment manifest
    Runtime->>View: 打开 Skill UI Tab
    Runtime-->>View: 注入会话身份和状态投影
    View-->>User: 展示职位、候选人、简历和消息
    User->>View: 点击暂停/恢复/标记已处理
    View->>Runtime: 发送结构化命令
    Runtime->>Session: 转换为 Skill action 或会话输入
    Session->>Skill: 执行并校验命令
    Skill->>Data: 更新状态
    Skill-->>Runtime: 返回新投影/事件
    Runtime-->>View: 更新界面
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

`npx skills add -g` 负责把 Skill 安装到用户级 Skill 目录。DSH 必须扫描该目录，或者该目录需要配置为 DSH 的 Skill 根目录。DSH 的本地 Skill Provider 支持用户级 Agent Skill 根目录；实际联调时必须检查本机 `npx skills` 的真实目标路径。

本仓库不提供：

```text
dsh.plugin.json
cordis.patch.yml
DSH Profile 安装脚本
```

DSH Plugin 管理命令只适用于安装或更新 `dsh-skillui` 这样的基础插件，不适用于每个招聘 Skill。

## 9. 迁移阶段

### Phase 1：标准 Skill 包

- [x] 迁移四个 Skill。
- [x] 迁移 references、View 和数据模板。
- [x] 增加 Skill UI manifest。
- [x] 清理 Hermes/Next 专属路径。

### Phase 2：通用 Skill UI Runtime

- [ ] 将 `dsh-skillui` 的固定 Demo 路由改为 Skill manifest 注册表。
- [ ] 支持从已安装 Skill 目录加载 View。
- [ ] 完成会话身份注入和安全路径校验。

### Phase 3：会话和数据桥接

- [ ] 定义状态投影格式。
- [ ] 定义 UI 命令到 Skill action 的转换。
- [ ] 支持招聘 JSON 和简历资源的安全访问。
- [ ] 支持事件更新，轮询作为降级方案。

### Phase 4：DSH Desktop 验证

- [ ] 运行 `npx skills add jaikensai888/dsh-recruitment --all -g -y`。
- [ ] DSH 发现招聘 Skill。
- [ ] Skill UI Tab 打开招聘工作台。
- [ ] UI 操作可以回到会话并更新状态。
