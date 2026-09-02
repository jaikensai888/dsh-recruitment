# 招聘 Skill 运行流程

## 1. 安装与运行时准备

```mermaid
sequenceDiagram
    autonumber
    participant User as 用户
    participant CLI as skills CLI
    participant Setup as dsh-recruitment CLI
    participant Root as 用户 Skill 根目录
    participant DSH as DSH Skill Provider
    participant Runtime as dsh-skillui Runtime
    participant Sidebar as dsh-better-sidebar

    User->>CLI: npx skills add ... --all -g -y
    CLI->>Root: 安装 recruitment 和子 Skill
    opt 需要自动准备 Chrome MCP
        User->>Setup: npx dsh-recruitment setup --ensure-mcp-chrome
        Setup->>Setup: 检测 mcp-chrome-bridge
        Setup->>Setup: 缺少时 npm install + register
        Setup->>DSH: 写入 desktop Profile 配置
    end
    DSH->>Root: 扫描 SKILL.md
    DSH->>DSH: 建立 Skill 注册信息
    Runtime->>Root: 启动时查找 skillui/manifest.json
    Runtime->>Runtime: 注册 skillui_open 和安全 HTTP 路由
    Runtime->>Sidebar: 注册同级 Skill UI Tab 类型
    Note over Runtime,Sidebar: 此时只是完成能力准备，不会替用户打开招聘工作台
```

## 2. 招聘流程

```mermaid
flowchart TD
    START[用户输入招聘请求] --> LOAD[加载 recruitment Skill]
    LOAD --> OPEN[入口 Skill 调用 skillui_open]
    OPEN --> QUEUE[dsh-skillui 为当前 sessionId 排队打开请求]
    QUEUE --> TAB[客户端轮询后通过 openTab 打开 Skill UI Tab]
    TAB --> VIEW[加载 recruitment/views/index.html]
    VIEW --> SYNC[Phase 0 平台同步]
    SYNC --> SUMMARY[汇总职位、候选人和未读消息]
    SUMMARY --> CHOICE{用户选择}
    CHOICE --> ACTIVE[主动搜索]
    CHOICE --> PASSIVE[被动消息巡检]
    CHOICE --> COMM[候选人沟通]
    CHOICE --> NEW[新增招聘需求]
    ACTIVE --> DATA[更新招聘数据]
    PASSIVE --> DATA
    COMM --> DATA
    NEW --> DATA
    DATA --> EVENT[dsh-skillui 读取 workspace JSON 投影]
    EVENT --> UI[招聘 View 展示职位、候选人和简历]
    UI --> ACTION[用户提交结构化操作]
    ACTION --> SESSION[回到当前 DSH 会话]
    SESSION --> SKILL[Skill 校验并执行]
    SKILL --> DATA
```

## 3. UI 操作闭环

```mermaid
sequenceDiagram
    participant User as 用户
    participant View as 招聘 View
    participant Client as dsh-skillui Client
    participant Host as dsh-skillui Host
    participant Session as DSH 会话
    participant Skill as recruitment Skill
    participant Store as 工作区数据

    User->>View: 点击暂停/恢复/重启/标记已处理
    View->>Client: dsh-skillui:command envelope
    Client->>Client: 校验 skillId、sessionId 和命令白名单
    Client->>Session: queue prompt（带 command + payload）
    Session->>Skill: 执行招聘规则
    Skill->>Store: 更新 positions/candidates/passive-state
    View->>Host: 下一轮请求当前 session 的 JSON 投影
    Host->>Store: 读取 workspace JSON
    Store-->>Host: 返回新状态
    Host-->>View: 刷新界面
    View-->>User: 刷新界面
```

## 4. 数据投影

当前实现使用 5 秒轮询读取工作区 JSON；View 不得直接读本地文件：

```text
工作区数据
    ↓
recruitment Skill 写入工作区数据
    ↓
dsh-skillui 受保护的 JSON/资源接口
    ↓
招聘 View
```

简历图片也必须经过受保护的资源接口，禁止由 View 拼接任意本地路径。

## 5. 迁移注意事项

- 原 Hermes View 的视觉结构可以保留。
- 原 `/api/skill/data/...` 路径不能保留，改由 dsh-skillui 统一提供。
- UI 命令当前转换为带机器可读区块的会话 queue prompt，由 recruitment Skill 校验并执行；后续可替换为原生结构化 Session action。
- 浏览器登录态继续由 MCP Chrome 管理，不进入 Skill 包。
- 真实招聘数据不提交到 Git，也不随 Skill 更新覆盖。
