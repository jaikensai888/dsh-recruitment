---
skill: recruitment-passive
name: recruitment-passive
description: "被动招聘子技能 — 用户手动触发多平台未读消息巡检，先匹配岗位，再执行消息去重、候选人筛选与安全回复。"
---

# 被动招聘（recruitment-passive）

本子技能负责在多个招聘平台上巡检未读消息。所有消息必须先唯一匹配本地岗位，再执行消息幂等检查、候选人筛选和回复。

> **与工作台的关系：** Phase 0 工作台的未读数量预检（Step 6f）只对各平台未读消息**计数**，不调用本技能；只有用户在工作台选择「处理未读消息」（或直接发巡检指令）后，才进入本完整巡检流程。本技能同时是候选人「待处理消息红点」（`hasPendingMessage`）的主要写入方——详见 Step 3.7。

## 触发方式

本技能只由用户在 Chat 中主动触发，不使用后台定时任务。

建议触发语：
- `巡检招聘消息`
- `检查招聘未读`
- `执行被动招聘巡检`

以下操作不触发本技能：
- View App 的“刷新”只重新读取本地数据，不访问招聘平台、不向 Chat 注入消息
- 用户仅查看岗位或候选人时，不执行巡检

**数据路径约定：** 所有数据文件位于 `.dsh/data/recruitment/` 目录下：
- 岗位数据：`.dsh/data/recruitment/positions.json`
- 候选人数据：`.dsh/data/recruitment/candidates.json`
- 巡检状态：`.dsh/data/recruitment/passive-state.json`
- 简历截图：`.dsh/data/recruitment/resumes/{candidateId}/`
- 数据 Schema：`../recruitment/references/data-schema.md`
- 消息模板：`../recruitment/references/message-templates.md`
- 平台操作手册（必须按下表读取，禁止把平台标识直接拼接成文件名）：
  - `boss` → `../recruitment/references/boss-zhipin-web-map.md`
  - `zhilian` → `../recruitment/references/zhilian-web-map.md`
  - `qiancheng` → `../recruitment/references/qiancheng-web-map.md`

**前置条件：**
- `positions.json` 中存在 `status: "active"` 的岗位
- 岗位的 `platforms` 字段已填充（至少选了一个平台）
- `hangwin/mcp-chrome` 已连接，并已由 DSH 注册为 `mcp__chrome__*`（父技能已完成预检）

**前置读取（每次执行前必须完成）：**
1. 读取 `../recruitment/references/data-schema.md` — 了解 positions.json / candidates.json 的 schema、字段、去重规则
2. 读取 `../recruitment/references/message-templates.md` — 了解自动回复模板及优先级规则

## 重要指令（最高优先级）

**禁止调用以下工具：**
- `skill_view`、`skills_list`、`skill_search` — 不要查找外部 skill
- `browser`、`web_reader` — 不要使用内置浏览器工具
- `curl`、`wget` — 不要通过终端访问网页

**只使用 `mcp__chrome__*` 工具操作浏览器。**

**输出纪律：每条消息只输出一次内容，禁止重复。回复简洁，避免冗余。**

## 任务生命周期指令

**状态变更时必须在回复中包含对应 HTML 注释标记：**

- 更新：`<!-- TASK:update:recruitment:{岗位ID} -->`

## 执行流程总览

```
用户手动触发
  → 读取岗位、候选人与巡检状态
  → 遍历平台并提取未读消息
  → 唯一匹配消息所属岗位
  → 消息幂等检查
  → 匹配已有候选人或筛选新候选人
  → 按回复安全规则发送消息
  → 写入数据并输出巡检摘要
```

## Step 1：构建岗位索引、去重集合与平台列表

1. 读取 `.dsh/data/recruitment/positions.json`，筛选所有 `status: "active"` 的岗位
2. 读取 `.dsh/data/recruitment/candidates.json`
3. 读取 `.dsh/data/recruitment/passive-state.json`；文件不存在时按空状态初始化
4. 构建岗位索引：
   - 精确索引：`{platform}:{platformJobId}` → `position`
   - 辅助索引：标准化后的 `{platform}:{title}` → `position[]`
5. 构建候选人去重集合：
   - 遍历所有候选人记录
   - 键：`{positionId}:{platform}:{platformUserId}`
   - 目的：已记录的候选人不再重复保存（但可能是新消息需要处理）
6. 构建已处理消息集合：
   - 首选键：`{platform}:{platformMessageId}`
   - 平台无消息 ID 时的降级键：`{platform}:{conversationId}:{messageTime}:{contentHash}`
7. 获取平台列表：取所有 active 岗位的 `platforms` 字段的并集

**如果无 active 岗位：** 报告用户，停止执行。

## Step 2：逐平台串行循环

**平台名称 → web-map 文件映射：**

| 平台标识 | web-map 文件 |
|----------|-------------|
| `boss` | `../recruitment/references/boss-zhipin-web-map.md` |
| `zhilian` | `../recruitment/references/zhilian-web-map.md` |
| `qiancheng` | `../recruitment/references/qiancheng-web-map.md` |

**对每个平台串行执行：**

### 2.1 读取 web-map

读取对应平台的 web-map 文件，获取未读消息页面的 URL、操作步骤。

### 2.2 导航与登录检测

1. 按 web-map 指引导航到该平台"沟通"或"消息"页面
2. 检测登录状态（方法见各 web-map 的"登录检测"章节）
3. 未登录 → 提示用户登录，等待确认
4. 已登录 → 继续提取未读消息

### 2.3 提取未读消息列表

从消息页面提取未读消息列表，每条消息至少包含：
- 发送者姓名（`name`）
- 平台用户 ID（`platformUserId`）
- 平台消息 ID（`platformMessageId`，平台可提供时必须提取）
- 会话 ID（`conversationId`，平台可提供时必须提取）
- 消息内容原文
- 消息时间（`messageTime`）
- 平台岗位 ID（`platformJobId`，优先从会话上下文、岗位卡片或链接提取）
- 岗位名称（`jobTitle`，用于岗位 ID 缺失时降级匹配）

**数量限制：每平台最多提取 20 条未读消息。**

**如果无未读消息：** 跳过该平台，报告"无未读消息"。

## Step 3：逐消息处理

**对提取到的每条未读消息（每平台 ≤20），串行执行：**

### 3.1 唯一匹配消息所属岗位

每条消息必须按以下顺序匹配岗位，匹配成功后才允许继续处理：

1. **平台岗位 ID 精确匹配**
   - 使用 `{platform}:{platformJobId}` 查询岗位索引
   - 命中唯一 active 岗位时，匹配成功
2. **已有候选人关系降级匹配**
   - 在同平台按 `platformUserId` 查询已有候选人
   - 仅当候选人只关联一个 active 岗位时，匹配成功
3. **岗位名称降级匹配**
   - 对 `jobTitle` 和本地岗位 `title` 去空格、统一大小写及常见后缀
   - 仅当结果唯一时，匹配成功

匹配结果必须记录：

```json
{
  "positionId": "pos-xxxx",
  "platformJobId": "job-xxxx",
  "positionMatchMethod": "platform_job_id",
  "positionMatchConfidence": 1
}
```

允许的 `positionMatchMethod`：
- `platform_job_id`
- `existing_candidate`
- `normalized_title`

**无法匹配或匹配到多个岗位时：**
- 不评分
- 不保存为候选人
- 不发送自动回复
- 将消息写入 `passive-state.json` 的 `pendingPositionMatches`
- 在最终报告中列出平台、候选人、岗位文本和待确认原因

**禁止遍历所有 active 岗位后选择第一个岗位。**

### 3.2 消息幂等检查与候选人匹配

岗位唯一匹配后，生成消息幂等键：

```
messageKey = {platform}:{platformMessageId}
fallbackMessageKey = {platform}:{conversationId}:{messageTime}:{contentHash}
candidateKey = {positionId}:{platform}:{platformUserId}
```

1. 如果 `messageKey` 已存在于 `passive-state.json.processedMessages`，跳过该消息
2. 如果无平台消息 ID，则使用 `fallbackMessageKey` 检查
3. 只有消息发送、数据写入或明确跳过完成后，才将消息标记为已处理
4. 浏览器操作失败、数据写入失败时，不得标记为已处理

使用 `candidateKey` 检查候选人：

- **已存在**（在去重集合中）：
  - 找到对应候选人记录
  - 如果该消息尚未存在，追加 inbound 消息到 `conversation`
  - 更新状态：如果当前状态为 `greeted` 或 `overtime` → 更新为 `greeted`（overtime 复活）
  - 按 Step 3.7 的回复安全规则判断是否自动回复；**不自动回复时置 `hasPendingMessage: true`**（+ `pendingMessageNote`），自动回复时由 Step 3.7 清为 `false`
  - 写入 `.dsh/data/recruitment/candidates.json`
  - 跳过后续截图和新建流程，处理下一条消息

- **不存在**（新候选人）：
  - 继续打开简历 → 提取信息 → 评分

conversation 的 inbound 记录应尽量包含：

```json
{
  "type": "inbound",
  "content": "原始消息内容",
  "timestamp": "ISO-8601",
  "platformMessageId": "msg-xxxx",
  "conversationId": "conv-xxxx"
}
```

### 3.3 打开简历并提取信息

**仅对新候选人（不在去重集合中）执行：**

1. 点击打开该候选人的简历详情页/弹窗
2. 等待简历内容加载完成
3. 提取工作年限、技能、学历、工作经历等评分所需信息
4. 暂不截图，先执行评分；只有 `score ≥ 5` 才保存截图

### 3.4 评分与截图（10 分制）

按 4 个维度逐项打分（与 recruitment-active 相同标准）：

| 维度 | 权重 | 评分依据 |
|------|------|---------|
| 经验匹配（experience） | 2.5 | 工作年限与岗位要求匹配度 |
| 技能匹配（skills） | 2.5 | 技能标签与岗位要求重叠度 |
| 学历匹配（education） | 2.5 | 学历水平与岗位要求匹配度 |
| 稳定性（stability） | 2.5 | 工作经历时长、跳槽频率 |

**评分结果：**
- `score < 5`：
  - 关闭简历弹窗
  - 不保存候选人、不回复
  - 在 `processedMessages` 中记录 `outcome: "below_threshold"`，避免下次重复筛选
- `score ≥ 5`：
  - 创建截图目录：`.dsh/data/recruitment/resumes/{candidateId}/`
  - 滚动截图 5-7 张，保存到 `.dsh/data/recruitment/resumes/{candidateId}/{序号}.png`
  - 只有 `resumeImages` 非空时，`deepScreened` 才能设为 `true`
  - 继续保存和回复

### 3.5 获取电话号码

**仅对 `score ≥ 7` 的候选人执行：**

1. 在聊天页面右侧面板或底部操作栏找到"打电话"或"查看电话"按钮
2. 点击按钮，等待弹窗或号码展示
3. 提取手机号（正则匹配 `1[3-9]\d{9}`）
4. 将号码存入候选人的 `phone` 字段

**JavaScript 提取示例：**
```javascript
// 点击打电话按钮
const callBtn = Array.from(document.querySelectorAll('button, a'))
  .find(el => /打电话|查看电话/.test(el.textContent));
if (callBtn) callBtn.click();
// 提取号码
setTimeout(() => {
  const match = document.body.innerText.match(/1[3-9]\d{9}/);
  return match ? match[0] : null;
}, 1500);
```

**注意事项：**
- 每日电话查看有 5 次限制（见平台 web-map 注意事项）
- 号码可能先脱敏展示（138****1234），需确认完整号码已加载
- 额度用尽或按钮不可用时跳过，`phone` 保持 `null`
- `score < 7` 的候选人跳过电话采集，`phone` 设为 `null`

### 3.6 保存候选人数据

**编号计算：** `candidateNo` = 同 `positionId` 下已有候选人的最大 `candidateNo` + 1（无已有候选人则为 1）。从 `candidates.json` 中查询得出，不要自行猜测。

将新候选人数据追加到 `.dsh/data/recruitment/candidates.json`：

```json
{
  "id": "cand-xxxx",
  "candidateNo": 1,
  "name": "李**",
  "platform": "boss",
  "platformUserId": "87654321",
  "channel": "passive",
  "positionId": "pos-xxxx",
  "platformJobId": "job-xxxx",
  "positionMatchMethod": "platform_job_id",
  "positionMatchConfidence": 1,
  "status": "new",
  "hasPendingMessage": false,
  "pendingMessageNote": null,
  "score": 7,
  "deepScreened": true,
  "experience": 3,
  "education": "硕士",
  "skills": ["UI设计", "Figma"],
  "resumeImages": ["resumes/cand-xxxx/1.png", "resumes/cand-xxxx/2.png"],
  "phone": "13812345678",
  "workHistory": [...],
  "matchDetails": {
    "experience": 3,
    "skills": 4,
    "education": 5,
    "stability": 3
  },
  "summary": "AI 生成的候选人摘要，50-100字。",
  "conversation": [],
  "createdAt": "2026-06-05T10:30:00.000Z"
}
```

**⚠️ `channel` 固定为 `"passive"`（不可更改）：** 本技能属于「被动招聘」——候选人主动来询、我方巡检回复。我方主动搜索来的候选人用 recruitment-active，其 `channel` 为 `"active"`。

### 3.7 回复安全规则与自动回复

自动回复不是每条未读消息都必须发送。发送前必须满足：

1. 岗位已唯一匹配
2. 当前消息未处理，且该消息后没有我方更新的回复
3. 消息不是平台系统通知、表情、撤回提示或无实际内容
4. 消息不涉及需要人工决策的事项，例如：
   - 薪资谈判或超出岗位范围的承诺
   - 面试时间确认或改期
   - offer、入职、劳动合同
   - 投诉、争议、敏感个人信息
   - Agent 无法从岗位资料可靠回答的具体问题

不满足自动回复条件时：
- 保存 inbound 消息
- 在巡检报告中标记为“待人工回复”
- 不发送模板消息
- **置 `hasPendingMessage: true`**，并写 `pendingMessageNote`（如 `"薪资提问-需人工回复"`、`"岗位待确认"`、`"无法可靠回答"`），用于 View App 红点提示（不改变 `status`）

满足条件时：

1. 读取 `../recruitment/references/message-templates.md`，选择 `autoReply` 场景对应平台的模板
2. 检查岗位的 `templateOverrides` 是否有 `autoReply` 覆盖模板（优先级最高）
3. 替换模板变量：
   - `{position}` → 岗位 `title`
   - `{name}` → 候选人 `name`
   - `{company}` → 公司名称（运行时确定）
4. 按 web-map 的"发送消息"章节，通过 MCP-chrome 发送自动回复消息
5. 更新候选人数据：
   - `status` → `"greeted"`（已自动回复，归为跟进中）
   - `hasPendingMessage` → `false`，`pendingMessageNote` → `null`（已自动回复，清除红点）
   - `conversation` 数组追加两条记录：
     ```json
     { "type": "inbound", "content": "候选人的原始消息内容", "timestamp": "ISO-8601" },
     { "type": "auto_reply", "content": "自动回复消息内容", "timestamp": "ISO-8601" }
     ```
6. 写入 `.dsh/data/recruitment/candidates.json`
7. 确认平台发送成功后，再记录 `auto_reply` 并将消息标记为已处理

**禁止先写入“已回复”状态，再执行平台发送。**

### 3.8 更新巡检状态与岗位计数

1. 将本条消息结果写入 `.dsh/data/recruitment/passive-state.json.processedMessages`
2. 更新平台的 `lastRunAt`
3. `candidateCount` 不使用简单 `+1`，而是按 `candidates.json` 中对应 `positionId` 的记录数重新计算
4. 更新岗位 `updatedAt`

发送标记：`<!-- TASK:update:recruitment:{岗位ID} -->`

## Step 4：完成报告

**所有平台处理完成后，输出汇总报告：**

```
被动招聘巡检完成：

平台 Boss直聘：
  未读消息：15 条
  新候选人（≥5分）：4 位，已自动回复
  已有候选人：3 位，已追加消息并回复
  跳过（<5分）：2 位
  重复消息：3 条
  岗位待确认：2 条
  待人工回复：1 条

平台 智联招聘：
  未读消息：8 条
  新候选人（≥5分）：2 位，已自动回复
  已有候选人：1 位，已追加消息并回复
  跳过（<5分）：3 条
  去重跳过：2 条

总计：新增 6 位，自动回复 8 条，岗位待确认 2 条，待人工回复 1 条
```

发送标记：`<!-- TASK:update:recruitment:{岗位ID} -->`

## 中断恢复机制

如果执行过程中被中断（用户暂停、turn 预算不足等），恢复时：

1. 读取 `.dsh/data/recruitment/candidates.json`，识别已处理的候选人
2. 读取 `.dsh/data/recruitment/passive-state.json`，按消息幂等键识别已完成的消息
3. 已有候选人的新消息仍需处理，不能仅因 `platformUserId` 已存在而跳过
4. 优先补全已保存但 `deepScreened: false` 的达标候选人
5. 重新处理上次浏览器失败或数据写入失败、且未标记完成的消息

**Turn 预算：** 总预算 ~100 turn。如估计剩余 <15 turn，立即保存数据并报告进度。

## 执行边界

- **每平台未读消息上限：** 20 条
- **评分阈值：** ≥5 分保存并回复，<5 分跳过（不保存、不回复）
- **岗位匹配：** 必须唯一匹配；无法唯一匹配时不评分、不回复
- **消息幂等键：** 优先 `platform + platformMessageId`，缺失时使用降级键
- **去重键：** `positionId` + `platform` + `platformUserId`
- **简历截图：** 5-7 张，`resumeImages` 非空才可标记 `deepScreened: true`
- **已有候选人处理：** 新消息追加记录，按安全规则决定是否回复，不重复创建候选人
- **写入顺序：** 平台操作成功 → 数据写入成功 → 标记消息已处理
- **待处理红点：** 不自动回复（敏感/待人工/岗位待确认）时置 `hasPendingMessage: true` + `pendingMessageNote`；成功自动回复置 `false`；**不改变 `status`**
