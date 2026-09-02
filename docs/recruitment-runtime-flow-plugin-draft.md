# 历史草案：招聘插件运行流程（已废弃）

> 本文仅保留迁移记录；当前正式方案请阅读 `docs/recruitment-runtime-flow.md`。

## 1. 总体流程

```mermaid
sequenceDiagram
    autonumber
    participant User as 用户
    participant Session as DSH 会话
    participant Skill as recruitment Skill
    participant Host as dsh-recruitment Host
    participant Browser as MCP Chrome
    participant Store as 数据存储
    participant UI as Skill UI Tab

    User->>Session: 输入“招聘”或招聘相关请求
    Session->>Skill: 加载 recruitment Skill
    Skill->>Host: 创建/恢复招聘工作流
    Host->>Store: 读取职位、候选人和任务状态
    Host->>Browser: 同步招聘平台数据
    Browser-->>Host: 返回职位、候选人、未读消息
    Host->>Store: 写入规范化数据和任务状态
    Host-->>Skill: 返回同步摘要和下一步选项
    Skill-->>Session: 向用户呈现流程结果
    Host-->>UI: 推送或提供状态投影
    UI->>Host: 请求打开/刷新对应 Skill UI
    UI-->>User: 展示职位、候选人、简历和沟通状态
```

## 2. 用户从 UI 操作的流程

```mermaid
sequenceDiagram
    participant User as 用户
    participant UI as 招聘 Skill UI
    participant Host as dsh-recruitment Host
    participant Store as 数据存储
    participant Session as DSH 会话

    User->>UI: 点击暂停/恢复/重启/标记已处理
    UI->>Host: 发送结构化 command
    Host->>Host: 校验 session、workflow、资源和当前状态
    alt 命令合法
        Host->>Store: 更新任务或候选人状态
        Host-->>UI: 返回成功和最新 projection
        Host-->>Session: 生成可追踪的会话事件
    else 命令非法或状态冲突
        Host-->>UI: 返回错误和可恢复提示
    end
    UI-->>User: 更新界面
```

## 3. 招聘流程分支

```mermaid
flowchart TD
    START[招聘请求] --> SYNC[Phase 0 平台同步]
    SYNC --> SUMMARY[汇总职位/候选人/未读消息]
    SUMMARY --> CHOICE{用户选择}
    CHOICE --> ACTIVE[主动搜索]
    CHOICE --> PASSIVE[被动消息处理]
    CHOICE --> COMM[候选人沟通]
    CHOICE --> NEW[新职位招聘]
    ACTIVE --> REVIEW[候选人筛选与评分]
    PASSIVE --> INBOX[读取未读消息]
    COMM --> MESSAGE[生成并确认消息]
    NEW --> POSITION[创建或更新职位]
    REVIEW --> STATE[写入状态投影]
    INBOX --> STATE
    MESSAGE --> STATE
    POSITION --> STATE
    STATE --> UI[Skill UI 展示]
    UI --> FOLLOWUP[用户继续操作或回到会话]
```

## 4. UI 状态投影

第一版可以继续使用短轮询作为降级方案，但数据来源必须是 Host 的投影接口，而不是 UI 直接读取本地文件：

```text
Host storage
    -> normalized recruitment state
    -> session/workflow projection
    -> Skill UI state endpoint
    -> positions / candidates / messages / resumes
```

UI 的刷新策略：

1. Tab 打开时加载一次完整投影。
2. 用户切换职位或候选人时请求局部投影。
3. Host 命令成功后立即返回最新状态。
4. 没有事件订阅时，每 5 秒轮询一次。
5. 轮询失败时显示连接状态，不清空最近一次有效数据。

## 5. 迁移注意事项

- 原 Hermes View 中的自然语言聊天注入先保留为兼容路径。
- 暂停、恢复、重启和标记已处理必须优先转换为结构化 Host 命令。
- View 不应直接依赖 Next.js API 路由。
- 简历图片通过 Host 的安全资源路由读取。
- 浏览器登录态继续由浏览器/MCP Chrome 管理，不进入 Skill 包。
