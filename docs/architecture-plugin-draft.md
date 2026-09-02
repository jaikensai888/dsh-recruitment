# 历史草案：dsh-recruitment 插件化架构（已废弃）

> 本文仅保留迁移记录；当前正式方案请阅读 `docs/architecture.md`。

状态：设计基线

日期：2026-08-31

## 1. 结论

`dsh-recruitment` 是独立的招聘业务插件；`dsh-skillui` 继续保持通用，只提供 Skill UI Tab 和通信容器。

同一个 `dsh-recruitment` 仓库提供两种消费面：

1. `skills/`、`references/` 和资源文件可以作为常规 Skill 包安装。
2. 仓库根目录的 DSH 包配置和 `src/` 可以作为 DSH 插件安装。

这两个入口共享版本，但职责不同：Skill 文件描述流程，DSH 插件负责运行时能力，Skill UI 负责展示状态和提交结构化命令。

## 2. 系统边界

```mermaid
flowchart TB
    U[用户] --> CHAT[DSH 会话]
    CHAT --> SKILL[招聘 Skill]
    SKILL --> HOST[dsh-recruitment Host]
    HOST --> BROWSER[MCP Chrome / 招聘平台]
    HOST --> STORE[招聘数据与任务状态]
    HOST --> PROJECTION[状态投影]
    PROJECTION --> UI[dsh-skillui Skill UI Tab]
    UI --> SIDEBAR[dsh-better-sidebar]
    UI --> CMD[结构化 UI 命令]
    CMD --> HOST
```

### `dsh-skillui` 负责

- 提供共享的 Skill UI Tab。
- 校验 Skill UI 身份和入口路径。
- 承载 iframe 或后续可替换的 UI 容器。
- 转发可验证的 Host/Client UI 协议。

### `dsh-recruitment` 负责

- 招聘根 Skill 和 active/passive/comm 子 Skill。
- 招聘流程、平台同步和浏览器工具约束。
- 职位、候选人、沟通记录、简历资源的读取和持久化。
- 招聘任务生命周期和状态投影。
- 招聘 UI 的命令处理。
- 向 `dsh-skillui` 提供招聘 View 和数据接口。

### `dsh-better-sidebar` 负责

- 提供 Sidebar 布局。
- 管理 Tab 生命周期、激活和停靠行为。
- 承载共享的 Skill UI Tab，而不理解招聘业务。

## 3. 推荐目录结构

```text
dsh-recruitment/
├── skills/
│   ├── recruitment/SKILL.md
│   ├── recruitment-active/SKILL.md
│   ├── recruitment-passive/SKILL.md
│   └── recruitment-comm/SKILL.md
├── references/
│   ├── data-schema.md
│   ├── message-templates.md
│   ├── boss-zhipin-web-map.md
│   ├── zhilian-web-map.md
│   └── qiancheng-web-map.md
├── views/
│   └── recruitment/index.html
├── data-template/
│   ├── positions.example.json
│   ├── candidates.example.json
│   └── passive-state.example.json
├── src/
│   ├── host/
│   │   ├── index.ts
│   │   ├── routes.ts
│   │   ├── storage.ts
│   │   ├── commands.ts
│   │   └── projection.ts
│   ├── client/
│   │   └── index.tsx
│   └── shared/
│       └── protocol.ts
├── docs/
├── dsh.plugin.json
└── package.json
```

## 4. Skill 与 UI 的关系

Skill 是流程编排层，不是 UI 控制器。

- Skill 决定何时同步平台、筛选候选人、发送沟通内容和更新任务。
- Host 提供数据、命令和事件能力。
- UI 展示 Host 的状态投影，并发出暂停、恢复、重启和标记已处理等命令。
- UI 不直接调用招聘平台，也不绕过 Skill 的确认规则。

## 5. 身份模型

每个 Skill UI 请求至少携带：

```text
sessionId   当前 DSH 会话
skillId     recruitment
workflowId  当前招聘流程或任务流
entryPath   允许的 View 入口
```

涉及职位或候选人时，再由 Host 根据会话和工作流解析 `positionId`、`candidateId`。不信任 UI 自己提交的用户权限和数据根路径。

## 6. UI 命令协议

第一版保留现有 HTML 的 `postMessage` 兼容层，但 Host 内部统一转换为结构化命令：

```text
recruitment.position.pause
recruitment.position.resume
recruitment.position.restart
recruitment.position.stop
recruitment.candidate.markHandled
```

每条命令需要包含：

- `sessionId`
- `workflowId`
- `skillId`
- `commandId`
- 业务参数，例如 `positionId` 或 `candidateId`

Host 必须校验命令来源、当前任务状态和目标资源，再修改数据并生成新的状态投影。

## 7. 数据与安全

### 包内数据

只允许提交：

- schema
- 空数据模板
- 示例数据
- 迁移脚本

不提交职位、候选人、简历图片、真实聊天记录或浏览器凭据。

### 运行时数据

当前暂定优先采用工作区隔离：

```text
<workspace>/.dsh/data/recruitment/
```

这样不同项目或不同公司的招聘数据不会意外混用。是否需要用户级共享目录，作为实施前待确认决策。

### 文件访问

- 所有数据和简历资源必须经过 Host 路由。
- 使用解析后的绝对路径和目录前缀校验，禁止路径穿越。
- 简历图片接口限制文件类型、大小和 Range 范围。
- UI 不直接读取本地文件系统。

## 8. 安装模型

### DSH Desktop

目标命令：

```bash
dsh plugin --profile desktop add "github:jaikensai888/dsh-recruitment#v0.1.0"
```

安装结果应包括：

1. DSH Host 插件。
2. 招聘 Skill 注册或可发现的 Skill 目录。
3. 招聘 View 和受保护的数据路由。
4. Client 侧的 Skill UI 打开/更新适配。

### 其他 Agent

兼容命令：

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
```

该入口主要安装 Skill 内容和资源；不能替代 DSH Host 插件的路由、状态和命令能力。

## 9. 迁移映射

| Hermes 当前内容 | DSH 目标位置 | 迁移策略 |
|---|---|---|
| `.claude/skills/recruitment/SKILL.md` | `skills/recruitment/SKILL.md` | 保留流程，替换 Hermes 专属路径和工具描述 |
| `recruitment-active/passive/comm` | 同名 `skills/` 子目录 | 保留子流程和状态约束 |
| `references/` | 仓库级 `references/` | 先原样迁移，再做 DSH 路径审计 |
| `views/index.html` | `views/recruitment/index.html` | 保留交互，改为 Skill UI API 和命令协议 |
| Next API 路由 | DSH Host 路由 | 只迁移数据/命令能力，不迁移整个 Next 应用 |
| Hermes TaskUpdate | DSH workflow/task projection | 建立显式状态映射 |
| 本地 JSON/简历文件 | DSH 运行时数据目录 | 初始化模板与真实数据分离 |
| Hermes chat 注入 | DSH 结构化命令 + 会话 follow-up | 兼容层先保留，最终减少自然语言注入 |

## 10. 实施阶段

### Phase 0：基线冻结

- 记录四个招聘 Skill 的输入、输出和工具约束。
- 固化职位、候选人、任务和简历数据 schema。
- 列出现有 UI 的全部 API、轮询和 `postMessage` 行为。

### Phase 1：Skill 包迁移

- 迁移 `SKILL.md` 和 references。
- 替换 Hermes 专属路径、API 和工具名。
- 建立示例数据和数据目录初始化策略。
- 验证 DSH 能发现并加载招聘 Skill。

### Phase 2：DSH Host 适配器

- 建立 `dsh.plugin.json`、package 构建和 Host 入口。
- 提供状态投影、数据资源和结构化命令路由。
- 建立会话、工作流、职位和候选人的身份映射。

### Phase 3：Skill UI 接入

- 将现有 View 接入 `dsh-skillui` 的动态入口。
- 保留 `postMessage` 作为短期兼容层。
- 增加加载、错误、空状态和权限失败提示。
- 完成 UI 命令到 Host 命令的闭环。

### Phase 4：会话与自动打开

- 招聘流程启动时请求打开 Skill UI Tab。
- UI 激活后加载对应 `sessionId/workflowId` 的投影。
- 用事件或订阅减少固定轮询；保留轮询作为降级方案。

### Phase 5：发布与回归

- 验证 GitHub 源码安装、构建和 `prepare`。
- 验证升级不会覆盖用户数据。
- 发布版本和安装文档。
- 覆盖 Skill、Host、View、命令、数据安全和重启恢复测试。

## 11. 验收标准

- DSH 能发现并执行招聘根 Skill 和三个子 Skill。
- 招聘流程可以创建和更新任务状态。
- Skill UI Tab 能打开招聘 View，并加载正确的会话/工作流数据。
- 职位、候选人、沟通记录和简历资源可以安全读取。
- UI 命令能被 Host 校验、执行并反映到投影。
- 浏览器自动化仍遵守 MCP Chrome 和确认边界。
- 重新安装或升级不会删除真实招聘数据。
- 空仓库通过 GitHub 安装后可以完成构建和启动。

## 12. 待确认决策

1. 招聘数据是否默认按工作区隔离，还是需要用户级共享。
2. `dsh-recruitment` 是否依赖已安装的 `dsh-skillui`，还是提供完整安装器自动检查依赖。
3. Skill UI 自动打开使用 DSH 会话事件、Host 命令，还是先采用手动打开。
4. 第一版继续使用 JSON 存储，还是直接迁移到 DSH 提供的持久化能力。
