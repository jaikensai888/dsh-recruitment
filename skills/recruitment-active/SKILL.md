---
skill: recruitment-active
name: recruitment-active
description: "主动招聘子技能 — 多平台候选人搜索、评分、简历截图、自动打招呼。"
---

# 主动招聘（recruitment-active）

本子技能负责在多个招聘平台上主动搜索候选人、评分筛选、简历截图保存、自动打招呼。

**数据路径约定：** 所有数据文件位于 `.dsh/data/recruitment/` 目录下：
- 岗位数据：`.dsh/data/recruitment/positions.json`
- 候选人数据：`.dsh/data/recruitment/candidates.json`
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
- **选择上下文：** 若由 Phase 0 工作台「继续找人」进入，已有用户选中的岗位子集与搜索规模；若直接由路由进入（无选择），按「全部 active 岗位 + 标准补充规模 10」处理（见 Step 1.0）

**前置读取（每次执行前必须完成）：**
1. 读取 `../recruitment/references/data-schema.md` — 了解 positions.json / candidates.json 的 schema、字段、去重规则
2. 读取 `../recruitment/references/message-templates.md` — 了解打招呼模板及优先级规则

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
（选岗位 + 选规模）→ 读取岗位数据 → 遍历平台 → 搜索候选人 → 评分筛选 → 预登记候选人（立即同步 Skill UI）→ 截图补全 → 打招呼（发送前确认）→ 更新同一条记录
```

## DSH 选择协议

DSH Desktop 使用普通 Markdown 展示聊天选择，不解析旧版 `[OPTIONS:...]` 标记。每个选项必须同时包含序号和稳定标识；用户可回复序号或标识，多选时用逗号分隔。先将序号转换为稳定标识，再执行后续流程；输入无效时重新展示有效选项并询问。

## Step 1：选择岗位/规模 + 加载去重集合

### Step 1.0：选择岗位与规模（无选择上下文时）

若未从 Phase 0 带入选中的岗位与规模，先让用户选择：

1. 选择一个或多个岗位（仅 `status: "active"`）：

```
请选择本轮要继续找人的岗位（可多选）：

1. {岗位名1}
   标识：{岗位ID1}
   平台：{平台}
2. {岗位名2}
   标识：{岗位ID2}
   平台：{平台}

请回复序号或标识，可用逗号分隔，例如：1,2 或 {岗位ID1},{岗位ID2}。
```

2. 选择本轮搜索规模：

```
请选择本轮搜索规模（单选）：

1. 标准补充
   标识：10
   说明：默认，每岗位每平台 10 人（推荐）
2. 精简
   标识：5
   说明：快速补充，每岗位每平台 5 人
3. 扩展
   标识：15
   说明：扩大范围，每岗位每平台 15 人

请回复序号或标识，例如：1 或 10。
```

默认规模为「标准补充」（每岗位每平台 10 人）。

### Step 1.1：加载岗位与去重集合

1. 读取 `.dsh/data/recruitment/positions.json`，**仅取选中的岗位**（无选择上下文时取所有 `status: "active"` 岗位）
2. 读取 `.dsh/data/recruitment/candidates.json`
3. 对每个选中岗位，构建已处理候选人去重集合：
   - 键：`{positionId}:{platform}:{platformUserId}`
   - 目的：跳过已处理的候选人，支持中断恢复
4. 确定平台列表：取**选中岗位**的 `platforms` 字段并集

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

读取对应平台的 web-map 文件，获取 URL、操作步骤、页面元素定位信息。

### 2.2 导航与登录检测

1. 按 web-map 指引导航到该平台搜索页面
2. 检测登录状态（方法见各 web-map 的"登录检测"章节）
3. 未登录 → 提示用户登录，等待确认
4. 已登录 → 继续搜索

### 2.3 搜索候选人

按 web-map 的"搜索候选人"章节执行搜索操作：
- 搜索关键词取自岗位的 `title` 字段
- 如果 web-map 支持筛选条件，根据岗位 `requirements` 设置筛选（经验年限、学历等）
- 提取搜索结果列表

### 2.4 提取候选人列表

从搜索结果页面提取候选人列表，每条记录至少包含：
- 姓名（`name`）
- 平台用户 ID（`platformUserId`）
- 工作年限（`experience`）
- 学历（`education`）
- 技能标签（`skills`）
- 工作经历（`workHistory`）

**数量限制：每平台最多提取「所选规模」位候选人（默认 10）。**

## Step 3：逐候选人处理

**对提取到的每位候选人（每平台 ≤ 所选规模），串行执行：**

### 3.1 去重检查

```
去重键 = {positionId}:{platform}:{platformUserId}
```

- 已存在于去重集合 → 跳过，处理下一位
- 不存在 → 继续评分

**中断恢复：** 优先处理 `deepScreened: false` 的已有记录（表示上次中断在截图环节）。

### 3.2 评分（10 分制）

按 4 个维度逐项打分，每项 0-2.5 分（✅2.5分 ⚠️1分 ❌0分），标准化为整数：

| 维度 | 权重 | 评分依据 |
|------|------|---------|
| 经验匹配（experience） | 2.5 | 工作年限与岗位要求匹配度 |
| 技能匹配（skills） | 2.5 | 技能标签与岗位要求重叠度 |
| 学历匹配（education） | 2.5 | 学历水平与岗位要求匹配度 |
| 稳定性（stability） | 2.5 | 工作经历时长、跳槽频率 |

**评分公式：** `score = round(experience + skills + education + stability)`

**评分结果：**
- `score < 5` → **跳过**，不保存，处理下一位候选人
- `score ≥ 5` → 先执行 3.2.1 预登记，再继续截图和打招呼流程

### 3.2.1 候选人预登记（先同步 Skill UI）

**仅对 `score ≥ 5` 且未命中去重键的候选人执行。** 预登记是本地数据写入，不是外发动作，不需要等待用户确认打招呼。

对每位候选人完成评分后，必须立即将候选人预登记到 `.dsh/data/recruitment/candidates.json`，再处理下一位候选人、截图或展示打招呼确认。**不要只把候选人和评分输出到聊天后等待确认；聊天输出不会自动同步到 Skill UI。**

预登记记录至少包含以下字段：

```json
{
  "id": "cand-xxxx",
  "candidateNo": 1,
  "name": "张**",
  "platform": "boss",
  "platformUserId": "12345678",
  "channel": "active",
  "positionId": "pos-xxxx",
  "status": "new",
  "score": 8,
  "deepScreened": false,
  "experience": 5,
  "education": "本科",
  "skills": ["产品规划", "数据分析"],
  "resumeImages": [],
  "workHistory": [],
  "matchDetails": {},
  "summary": "AI 生成的候选人摘要。",
  "conversation": [],
  "createdAt": "2026-06-05T10:00:00.000Z"
}
```

- `candidateNo` 仍按同一 `positionId` 下的最大编号 +1 计算；写入后把该编号加入本轮去重集合。
- 预登记后，Skill UI 会在下一次轮询中显示该候选人；此时 `status` 保持 `new`，`deepScreened` 必须为 `false`，`resumeImages` 必须为空数组。
- 每成功新增一条候选人记录，立即将对应岗位的 `candidateCount` 增加 1；重复候选人、低分候选人不增加，后续发送成功也不再增加。
- 如果一次提取了多位候选人，仍按“每位评分后立即写入”的顺序落盘，不能等整批完成或等用户确认后再统一写入。

### 3.3 简历截图保存（更新预登记记录）

**仅对 score ≥ 5 的候选人执行：**

1. 使用 3.2.1 已创建的 `candidateId`，不要为同一候选人重新生成第二条记录或第二个编号。
2. 创建截图目录：`.dsh/data/recruitment/resumes/{candidateId}/`
   - `candidateId` 格式：`cand-{4位随机字符串}`
3. 点击打开候选人简历详情页/弹窗
4. 等待页面加载完成（等待简历内容元素出现）
5. 滚动截图 5-7 张：
   ```
   `mcp__chrome__chrome_computer` → screenshot → 保存到 `.dsh/data/recruitment/resumes/{candidateId}/1.png`
   滚动页面 → screenshot → 2.png
   ... 重复 5-7 次
   ```
6. 关闭简历详情页/弹窗
7. 验证截图文件：确认 `resumeImages` 数组非空
8. 截图路径格式（相对于 `data/` 目录）：`resumes/{candidateId}/{序号}.png`

**截图要求：** 必须 5-7 张，覆盖简历全部内容。`resumeImages` 非空才可标记 `deepScreened: true`。

截图完成后，立即更新 `candidates.json` 中同一个 `candidateId` 的记录：写入 `resumeImages`，并将 `deepScreened` 改为 `true`。不要追加新的候选人记录。

### 3.4 候选人数据补全与幂等更新

候选人已经在 3.2.1 预登记。此处只补全并更新同一条记录，不得再次追加候选人。

**编号计算：** 预登记时计算 `candidateNo` = 同 `positionId` 下已有候选人的最大 `candidateNo` + 1（无已有候选人则为 1）。从 `candidates.json` 中查询得出，不要自行猜测。

将截图、完整工作经历、匹配明细和摘要更新到 `.dsh/data/recruitment/candidates.json` 中对应的 `candidateId`：

```json
{
  "id": "cand-xxxx",
  "candidateNo": 1,
  "name": "张**",
  "platform": "boss",
  "platformUserId": "12345678",
  "channel": "active",
  "positionId": "pos-xxxx",
  "status": "new",
  "score": 8,
  "deepScreened": true,
  "experience": 5,
  "education": "本科",
  "skills": ["产品规划", "数据分析"],
  "resumeImages": ["resumes/cand-xxxx/1.png", "resumes/cand-xxxx/2.png"],
  "workHistory": [...],
  "matchDetails": {
    "experience": 4,
    "skills": 3,
    "education": 5,
    "stability": 4
  },
  "summary": "AI 生成的候选人摘要，50-100字。",
  "conversation": [],
  "createdAt": "2026-06-05T10:00:00.000Z"
}
```

**⚠️ `channel` 固定为 `"active"`（不可更改）：** 本技能属于「主动招聘」——由我方主动搜索并联系候选人。请勿从 `candidates.json` 已有记录复制该字段，也勿因「候选人是搜索/推荐来的」而写成 `"passive"`。`"passive"` 仅用于 recruitment-passive（候选人主动发来消息）。

### 3.4.5 打招呼发送前确认（高风险动作）

打招呼属于外发动作，**发送前必须确认**。向用户展示候选人摘要与将发送的平台默认招呼语：

此时待确认候选人已经存在于 `candidates.json`，状态通常为 `new`；本步骤只等待用户选择，不得因为等待确认而延迟或撤销预登记。

```
将为以下候选人发送平台默认招呼语：
- {姓名}（{平台}，{岗位}，评分 {score}）：{一句话匹配亮点}
招呼语：平台默认招呼语（Boss/智联为平台默认，不可自定义）

请选择操作（单选）：

1. 确认发送
   标识：send
   说明：发送并标记 greeted
2. 接下来 5 人全部确认
   标识：batch5
   说明：后续 5 人免再次确认
3. 跳过此人
   标识：skip
   说明：不发送，保持 new

请回复序号或标识，例如：1 或 send。
```

| 选择 | 行为 |
| --- | --- |
| **确认发送** | 继续下方 Step 3.5 发送 |
| **接下来5人全部确认** | 本人与后续 4 人免再次确认，直接进入 Step 3.5 发送 |
| **跳过此人** | **不发送**，候选人保持 `status: "new"`，`conversation` 追加一条 `note`（如 `"用户跳过打招呼"`），不进入 greeted，**不再次更新岗位计数** |

### 3.5 发送打招呼消息

**仅在 Step 3.4.5 确认（或批量确认）后执行；跳过者不进入本步。**

1. 读取 `../recruitment/references/message-templates.md`，选择 `greeting` 场景对应平台的模板
2. 检查岗位的 `templateOverrides` 是否有 `greeting` 覆盖模板（优先级最高）
3. 替换模板变量：
   - `{position}` → 岗位 `title`
   - `{name}` → 候选人 `name`
   - `{company}` → 公司名称（运行时确定）
4. 按 web-map 的"发送消息"章节，通过 MCP-chrome 发送打招呼消息

**⚠️ 平台差异注意：**
- **智联招聘**：从搜索页点击"打招呼"按钮后，平台会自动发送默认招呼语（**不是自定义模板**）。打招呼完成后，如有需要可再到IM页面补充自定义消息。
- **Boss直聘**：在推荐牛人页面点击候选人的"打招呼"按钮一键发送默认招呼语（**不是自定义模板**）。具体操作步骤见 `boss-zhipin-web-map.md` 的 9.2 节。发送后候选人的对话会出现在沟通页面。
- **前程无忧**：待完善，请参考 web-map。
- 具体操作方式以每个平台的 web-map 为准。
- **对于使用平台默认招呼语的平台（Boss直聘、智联招聘）**：`message-templates.md` 中定义的 greeting 模板仅用于本地记录，不实际发送到平台。平台使用自己的默认招呼语。

5. 更新候选人状态：
   - `status` → `"greeted"`
   - `conversation` 数组追加一条 outbound 记录：
     - **智联招聘/前程无忧**：使用 message-templates.md 中对应平台的 greeting 模板（替换变量后的内容）
     - **Boss直聘**：使用平台默认招呼语 `"你好，我们最近有在招{position}，你可以看一下职位信息，如果有兴趣，期待你的回复"`（替换 `{position}` 为岗位标题）
6. 将上述状态和沟通记录更新同一条候选人记录（同一个 `candidateId`）；候选人已经预登记，**不再追加新的候选人记录**。

### 3.6 岗位计数与一致性

`candidateCount` 统计该岗位已经落盘的候选人记录，包含 `new`、`greeted` 等状态。新增候选人在 3.2.1 预登记成功后立即增加 1；截图、确认、发送和状态变化都不再次增加。

每个平台处理完成后重新读取 `candidates.json`，按 `positionId` 统计候选人数量；如 `positions.json` 中的 `candidateCount` 不一致，将其修正为统计结果。

发送标记：`<!-- TASK:update:recruitment:{岗位ID} -->`

## Step 4：完成报告

**所有平台处理完成后，输出汇总报告：**

```
主动招聘完成：

新增候选人：
| # | 姓名 | 平台 | 评分 | 状态 |
|---|------|------|------|------|
| #01 | 张** | Boss直聘 | 8 | 已打招呼 |
| #02 | 李** | 智联招聘 | 7 | 已打招呼 |

统计：
Boss直聘：搜索 10 / 达标 6 / 已打招呼 6 / 跳过 4
智联招聘：搜索 8 / 达标 5 / 已打招呼 5 / 跳过 3

总计：新增 #01-#11，达标 11 位

跳过打招呼（保持 status: "new"，可后续补打招呼）：{姓名列表}（共 N 位）
```

发送标记：`<!-- TASK:update:recruitment:{岗位ID} -->`

## 中断恢复机制

如果执行过程中被中断（用户暂停、turn 预算不足等），恢复时：

1. 读取 `.dsh/data/recruitment/candidates.json`，识别已处理的候选人
2. **跳过已有 `platformUserId` 的候选人** — 不重复处理
3. **优先处理 `deepScreened: false` 的候选人** — 补全截图
4. 从上次中断的平台/候选人位置继续

**Turn 预算：** 总预算 ~100 turn。如估计剩余 <15 turn，立即把已经完成评分的达标候选人按 3.2.1 预登记并保存，再报告进度；不要等截图、打招呼确认或发送完成后才保存。

## 执行边界

- **每平台候选人上限：** 所选规模（标准补充 10 默认 / 精简 5 / 扩展 15）
- **评分阈值：** ≥5 分在截图和外发动作前先保存预登记记录，<5 分跳过
- **去重键：** `positionId` + `platform` + `platformUserId`
- **简历截图：** 5-7 张，`resumeImages` 非空才可标记 `deepScreened: true`
