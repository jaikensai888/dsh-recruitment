# 招聘 Skill 运行流程

## 1. 安装到使用

```mermaid
sequenceDiagram
    autonumber
    participant User as 用户
    participant CLI as skills CLI
    participant Root as 用户 Skill 根目录
    participant DSH as DSH Skill Provider
    participant UI as dsh-skillui
    participant Tab as Skill UI Tab

    User->>CLI: npx skills add ... --all -g -y
    CLI->>Root: 安装 recruitment 和子 Skill
    DSH->>Root: 扫描 SKILL.md
    DSH->>DSH: 建立 Skill 注册信息
    UI->>Root: 查找 skillui/manifest.json
    UI->>Tab: 创建招聘 Skill UI Tab
    Tab->>Root: 加载 views/index.html
    Tab-->>User: 显示招聘工作台
```

## 2. 招聘流程

```mermaid
flowchart TD
    START[用户输入招聘请求] --> LOAD[加载 recruitment Skill]
    LOAD --> SYNC[Phase 0 平台同步]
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
    DATA --> EVENT[会话状态事件/投影]
    EVENT --> UI[招聘 Skill UI 展示]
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
    participant Runtime as dsh-skillui
    participant Session as DSH 会话
    participant Skill as recruitment Skill
    participant Store as 工作区数据

    User->>View: 点击暂停/恢复/重启/标记已处理
    View->>Runtime: skillui command
    Runtime->>Runtime: 校验 skillId、sessionId 和命令白名单
    Runtime->>Session: 发送结构化 Skill action
    Session->>Skill: 执行招聘规则
    Skill->>Store: 更新 positions/candidates/passive-state
    Skill-->>Session: 返回结果和状态事件
    Session-->>Runtime: 更新投影
    Runtime-->>View: 返回新状态
    View-->>User: 刷新界面
```

## 4. 数据投影

第一版可以使用 5 秒轮询作为降级方案，但 View 不得直接读本地文件：

```text
工作区数据
    ↓
DSH Skill/会话状态
    ↓
dsh-skillui 状态投影
    ↓
招聘 View
```

简历图片也必须经过受保护的资源接口，禁止由 View 拼接任意本地路径。

## 5. 迁移注意事项

- 原 Hermes View 的视觉结构可以保留。
- 原 `/api/skill/data/...` 路径不能保留，改由 dsh-skillui 统一提供。
- 原 Chat 注入动作先作为兼容方案，最终转换为结构化 Skill action。
- 浏览器登录态继续由 MCP Chrome 管理，不进入 Skill 包。
- 真实招聘数据不提交到 Git，也不随 Skill 更新覆盖。
