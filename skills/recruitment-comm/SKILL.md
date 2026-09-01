---
skill: recruitment-comm
name: recruitment-comm
description: "沟通管理子技能 — 候选人对话查询、跟进消息、状态流转。"
---

# 沟通管理（recruitment-comm）

本子技能负责候选人对话查询、跟进消息发送、状态流转管理。

**数据路径约定：** 所有数据文件位于 `.dsh/data/recruitment/` 目录下：
- 岗位数据：`.dsh/data/recruitment/positions.json`
- 候选人数据：`.dsh/data/recruitment/candidates.json`
- 数据 Schema：`../recruitment/references/data-schema.md`
- 消息模板：`../recruitment/references/message-templates.md`
- 平台操作手册（必须按下表读取，禁止把平台标识直接拼接成文件名）：
  - `boss` → `../recruitment/references/boss-zhipin-web-map.md`
  - `zhilian` → `../recruitment/references/zhilian-web-map.md`
  - `qiancheng` → `../recruitment/references/qiancheng-web-map.md`

**前置条件：**
- `.dsh/data/recruitment/candidates.json` 中已有候选人数据
- `hangwin/mcp-chrome` 已连接，并已由 DSH 注册为 `mcp__chrome__*`（发送消息时需要）

**前置读取（每次执行前必须完成）：**
1. 读取 `../recruitment/references/data-schema.md` — 了解候选人状态流转规则
2. 读取 `../recruitment/references/message-templates.md` — 了解跟进消息模板及优先级规则

## 重要指令（最高优先级）

**禁止调用以下工具：**
- `skill_view`、`skills_list`、`skill_search` — 不要查找外部 skill
- `browser`、`web_reader` — 不要使用内置浏览器工具
- `curl`、`wget` — 不要通过终端访问网页

**发送消息时只使用 `mcp__chrome__*` 工具操作浏览器。**

**输出纪律：每条消息只输出一次内容，禁止重复。回复简洁，避免冗余。**

## DSH 选择协议

DSH Desktop 使用普通 Markdown 展示聊天选择，不解析旧版 `[OPTIONS:...]` 标记。每个选项必须同时包含序号和稳定标识，用户可回复序号或标识；输入无效时不得发送消息，应重新询问。

## 任务生命周期指令

**状态变更时必须在回复中包含对应 HTML 注释标记：**

- 更新：`<!-- TASK:update:recruitment:{岗位ID} -->`

## 功能 1：对话查询

查询和展示候选人列表及对话历史。

### 1.1 筛选条件

支持以下筛选维度（用户可指定任意组合）：

| 筛选维度 | 参数 | 说明 |
|----------|------|------|
| 岗位 | `positionId` 或岗位名称 | 按岗位筛选候选人 |
| 平台 | `platform` | boss / zhilian / qiancheng |
| 渠道 | `channel` | active（主动）/ passive（被动） |
| 状态 | `status` | 见候选人状态列表 |
| 姓名 | `name` | 模糊匹配候选人姓名 |

**无筛选条件时：** 展示所有候选人概览表。

### 1.2 候选人列表展示

筛选后以表格形式展示（按 `candidateNo` 升序排列，`#` 列使用数据中的 `candidateNo`）：

```
| # | 姓名 | 岗位 | 平台 | 渠道 | 评分 | 状态 | 最后沟通 |
|---|------|------|------|------|------|------|---------|
| #01 | 张** | 产品经理 | Boss直聘 | 主动 | 8 | greeted | 06-05 10:05 |
| #02 | 李** | 产品经理 | 智联招聘 | 被动 | 7 | replied | 06-05 10:30 |
```

### 1.3 对话详情展示

用户指定某位候选人后，展示完整对话时间线：

```
候选人：#01 张** | 产品经理 | Boss直聘 | 评分 8 | 状态：greeted

对话记录：
─────────────────────────────
[06-05 10:05] 我方 → "您好 张**，我是XX公司的招聘负责人..."
[06-05 10:05] 状态：new → greeted
─────────────────────────────
```

**对话记录展示规则：**
- `type: "outbound"` → 显示为 `[时间] 我方 → "消息内容"`
- `type: "inbound"` → 显示为 `[时间] 对方 → "消息内容"`
- `type: "auto_reply"` → 显示为 `[时间] 自动回复 → "消息内容"`
- 状态变更记录内嵌在时间线中

## 功能 2：跟进发送

对已打招呼但未回复的候选人发送跟进消息。

### 2.1 适用状态

仅对状态为以下值的候选人发送跟进：
- `greeted` — 跟进中，可继续发送消息
- `overtime` — 过期候选人，发送跟进即为再次打招呼（复活）

**其他状态（`new`、`interview_scheduled`）：** 提示用户该候选人当前状态不适合发送跟进。

### 2.2 发送流程

1. 读取 `../recruitment/references/message-templates.md`，选择 `followUp` 场景对应平台的模板
2. 检查岗位的 `templateOverrides` 是否有 `followUp` 覆盖模板（优先级最高）
3. 替换模板变量：
   - `{position}` → 岗位 `title`
   - `{name}` → 候选人 `name`
   - `{company}` → 公司名称（运行时确定）
4. 读取对应平台的 web-map，按"发送消息"章节操作
5. 通过 MCP-chrome 导航到该候选人的对话页面
6. **发送前确认（高风险动作）：** 向用户展示将发送的跟进消息内容与候选人，确认后再发送

```
将为 {姓名}（{岗位}，{平台}）发送跟进消息：
{替换变量后的跟进消息内容}

请选择操作（单选）：

1. 确认发送
   标识：send
   说明：发送跟进
2. 跳过
   标识：skip
   说明：不发送

请回复序号或标识，例如：1 或 send。
```

7. 发送跟进消息（确认后）
8. 更新候选人数据：
   - `conversation` 数组追加：`{ type: "outbound", content: "跟进消息内容", timestamp: "ISO-8601" }`
   - `status` 保持 `greeted`（如果原状态是 `overtime`，复活为 `greeted`）
   - `hasPendingMessage` → `false`，`pendingMessageNote` → `null`（我方已跟进，清除红点）
9. 写入 `.dsh/data/recruitment/candidates.json`

发送标记：`<!-- TASK:update:recruitment:{岗位ID} -->`

### 2.3 批量跟进

用户可指定批量跟进（如"对所有未回复的候选人发跟进"）：
- 筛选所有 `status: "greeted"` 或 `status: "overtime"` 的候选人
- 按平台分组，逐平台串行处理
- 每个候选人独立走 2.2 流程
- 完成后输出批量操作报告

## 功能 3：状态流转

手动更新候选人状态。

### 3.1 支持的状态变更

| 目标状态 | 中文显示 | 说明 |
|----------|----------|------|
| `interview_scheduled` | 已约面 | 候选人已安排面试（终点状态） |
| `overtime` | 过期 | 手动标记为过期（打招呼后 3 天无响应） |

**状态流转规则：**
- `interview_scheduled`：可从 `greeted` 转入
- `overtime`：可从 `greeted` 转入（手动标记）

**不允许的流转：** 提示用户当前状态不支持该变更。

### 3.2 状态变更操作

1. 用户指定候选人（姓名/ID）和目标状态
2. 验证状态流转合法性
3. 更新 `candidates.json` 中该候选人的 `status` 字段
4. `conversation` 数组追加状态变更备注：
   ```json
   { "type": "note", "content": "状态变更：{旧状态} → {新状态}，原因：{用户提供的备注}", "timestamp": "ISO-8601" }
   ```
5. 写入 `.dsh/data/recruitment/candidates.json`

发送标记：`<!-- TASK:update:recruitment:{岗位ID} -->`

### 3.3 批量状态变更

用户可指定批量操作（如"把 A 和 B 标记为已约面试"）：
- 逐个验证并执行状态变更
- 输出操作结果汇总

## 功能 4：标记已处理（清除红点）

清空候选人的「待处理消息」红点，**不发送任何消息、不改变 `status`**。

适用场景：
- 用户已在站外/线下处理了敏感消息（薪资、面试、offer 等），希望去掉 View App 红点。
- View App 中用户点击带红点的候选人，会经 Chat 注入「标记候选人 {id} 已处理」指令，路由到本功能。

操作：
1. 定位候选人（姓名/ID）
2. 更新 `candidates.json`：`hasPendingMessage` → `false`，`pendingMessageNote` → `null`
3. `conversation` 数组追加：`{ type: "note", "content": "标记待处理消息为已处理（清除红点）", "timestamp": "ISO-8601" }`
4. **不改变 `status`**
5. 写入 `.dsh/data/recruitment/candidates.json`

发送标记：`<!-- TASK:update:recruitment:{岗位ID} -->`

## 候选人状态参考

| 状态值 | 中文显示 | 典型场景 |
|--------|----------|---------|
| `new` | 新候选人 | 新发现的候选人 |
| `greeted` | 跟进中 | 已打招呼，沟通中 |
| `overtime` | 过期 | 打招呼后 3 天无响应 |
| `interview_scheduled` | 已约面 | 已安排面试（终点） |

**完整状态流转路径：**
```
new ──打招呼──→ greeted ──约面──→ interview_scheduled（终点）
                   │
                   ├── 3天无响应 ──→ overtime
                   │                   │
                   │                   └── 再次打招呼 ──→ greeted（复活）
```
