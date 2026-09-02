# dsh-recruitment

一个可直接安装的招聘 Skill 包，包含招聘流程、references、Skill UI 描述、招聘工作台 View，以及用于接入 DSH MCP 配置的 `dsh-recruitment setup` 命令。

本仓库不是 DSH Plugin。`dsh-skillui` 是已经安装在 DSH 中的通用 UI Runtime；本仓库只提供 Skill 内容和 Skill UI 资源。

## 安装

`dsh-skillui` 是 DSH 中一次性安装的通用运行时；它负责提供同级的「Skill UI」Tab。招聘包本身仍然只按普通 Skill 安装，不需要为招聘重复执行 `dsh plugin`。

如果当前 DSH 还没有安装 `dsh-skillui`，先按该插件仓库的发布方式安装一次；已经可以看到「Skill UI」Tab 时跳过这一步。

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
npx dsh-recruitment setup --ensure-mcp-chrome
```

两条命令的职责不同：

- `npx skills add ...` 安装 `recruitment` 及其子 Skill、references 和 Skill UI 文件。
- `npx dsh-recruitment setup --ensure-mcp-chrome` 先检测 `mcp-chrome-bridge`；缺少时执行全局 npm 安装和 Native Messaging 注册，然后为 DSH Desktop 的 `desktop` Profile 写入 `mcp-chrome` 配置。

`setup` 默认操作 `~/.dsh/profiles/desktop/cordis.patch.yml`，会保留其他顶层配置，并在修改已有文件前创建 `.bak` 备份。普通 `setup` 不安装外部依赖；只有显式传入 `--ensure-mcp-chrome` 才会在缺少 bridge 时执行 `npm install -g mcp-chrome-bridge` 和 `mcp-chrome-bridge register`。它不会自动加载 Chrome 扩展或点击 Connect，也不需要执行 `dsh plugin`。

如果使用其他 Profile：

```bash
npx dsh-recruitment setup --profile web
```

`npx dsh-recruitment setup` 从 npm 包解析；仅把代码 push 到 GitHub 并不会自动发布 npm 包。首次公开使用前，需要由维护者单独发布 `dsh-recruitment`，本仓库不在安装命令中自动执行 `npm publish`。

安装完成后，DSH 会发现 `recruitment` 及其子 Skill。用户触发招聘流程后，入口 Skill 调用 `skillui_open`，`dsh-skillui` 才会为当前会话打开招聘工作台页面。

前提是 `npx skills` 的全局安装目录位于 DSH 会扫描的 Skill 根目录中。若本机使用了自定义 Agent 目录，需要在 DSH 配置中加入该目录，或使用 DSH 支持的 Skill 根目录。

## 接入现有 hangwin/mcp-chrome

招聘 Skill 可以继续使用原来的 `hangwin/mcp-chrome`，不需要改用独立浏览器插件。先确保 Chrome 扩展已 Connect，并确认本地 MCP 地址为 `http://127.0.0.1:12306/mcp`。

如果 bridge 尚未安装：

```bash
npm install -g mcp-chrome-bridge
mcp-chrome-bridge register
```

然后将 `@deepseek-ai/dsh-mcp-client` 的 Streamable HTTP 配置追加到 DSH Desktop 的 `desktop` Profile，并重启 DSH Desktop。推荐直接运行上面的 `npx dsh-recruitment setup --ensure-mcp-chrome`；完整配置、手动配置、版本检查和验证命令见 [`docs/dsh-mcp-chrome-setup.md`](docs/dsh-mcp-chrome-setup.md)。

DSH 接入后，招聘 Skill 使用 `mcp__chrome__*` 工具名；`npx skills add` 仍然只负责安装招聘 Skill，不负责安装 DSH Profile 能力。

### 手动配置

如果不使用 `setup` 命令，可以编辑 DSH Desktop 的 Profile 补丁文件：

```text
C:\Users\<用户名>\.dsh\profiles\desktop\cordis.patch.yml
```

如果设置了 `DSH_HOME`，将路径中的 `C:\Users\<用户名>\.dsh` 替换为该目录。保留原有内容，只在顶层 YAML 数组末尾追加以下条目；文件为空或内容为 `[]` 时也可以直接使用下面的内容：

```yaml
- insert:
    - id: mcp-chrome-hangwin
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: chrome
        transport: streamable-http
        url: http://127.0.0.1:12306/mcp
        toolCallTimeoutMs: 120000
        failOnStartupError: false
```

保存后重启 DSH Desktop，并新建会话验证 `mcp__chrome__*` 工具。若需要配置 Web Profile，将路径中的 `desktop` 改为 `web`，或运行 `npx dsh-recruitment setup --profile web`。

## DSH 中的选择交互

聊天中的选择使用普通 Markdown，不使用旧版 `[OPTIONS:...]` 标记。单选会显示序号、稳定标识和说明；多选时用逗号分隔多个序号或标识，例如 `1,2` 或 `boss,zhilian`。DSH 会话可以直接回复序号或稳定标识，Skill 会先完成转换和校验，再执行招聘流程。

招聘工作台中的岗位状态、候选人和简历交互仍由 `dsh-skillui` 的 HTML View 提供；聊天选择用于平台同步、流程分支和高风险发送确认。

## 运行模型

```text
npx skills add
    ↓
安装 recruitment Skill 文件
    ↓
npx dsh-recruitment setup
    ↓
配置 DSH Desktop 的 mcp-chrome Client
    ↓
DSH Skill Provider 发现 SKILL.md
    ↓
招聘 Skill 调用 skillui_open
    ↓
dsh-skillui 校验并读取 skillui/manifest.json
    ↓
当前会话的 Skill UI Tab 加载 views/index.html
    ↓
View 通过会话命令与招聘 Skill 交互
```

招聘 Skill 不需要额外注册 DSH Plugin；`dsh-skillui` 属于已经安装的一次性基础运行时。View 的每次打开都会绑定 `sessionId`、`skillId` 和 `workflowId`，不会把内容打开到其他会话。

## 目录结构

```text
dsh-recruitment/
├── bin/
│   └── dsh-recruitment.mjs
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

职位、候选人、聊天记录和简历图片属于运行时数据，不提交到 Git，也不随 Skill 更新覆盖。仓库只提供 schema 和空数据模板。当前默认数据目录为工作区下的 `.dsh/data/recruitment/`；View 只能通过 `dsh-skillui` 声明的 JSON 投影和 `resumes/**` 资源接口访问，不能直接读取本地文件系统。

## 当前状态

- [x] 迁移四个招聘 Skill。
- [x] 迁移五份招聘 references。
- [x] 迁移招聘 View。
- [x] 增加 `skillui/manifest.json`（workspace JSON 投影、命令和简历资源白名单）。
- [x] 增加安装结构契约测试。
- [x] 提供 `npx dsh-recruitment setup` 配置命令。
- [x] 让 `dsh-skillui` 自动发现已安装 Skill 的 UI manifest。
- [x] 接入工作区状态投影、简历资源和会话命令桥。
- [ ] 在 DSH Desktop 中完成端到端测试。

## 参考

- [DSH Skills](https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/skills)
- [DSH Client Modules](https://deepseek-harness.github.io/deepseek-harness/en/reference/subsystems/client-modules)
- [skills CLI](https://github.com/vercel-labs/skills/blob/main/README.md)
