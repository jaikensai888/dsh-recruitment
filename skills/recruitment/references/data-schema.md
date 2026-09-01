---
name: data-schema
description: 招聘数据存储方案 — 多平台 positions.json 和 candidates.json 的格式定义、字段说明、去重规则、读写方法。
lastVerified: 2026-06-23
---

# 招聘数据存储方案

本文档定义 recruitment skill 的数据存储格式。Agent 在执行招聘任务前必须先读取本文档。

## 存储路径

| 文件 | 路径 |
|------|------|
| positions.json | `.dsh/data/recruitment/positions.json` |
| candidates.json | `.dsh/data/recruitment/candidates.json` |
| passive-state.json | `.dsh/data/recruitment/passive-state.json` |

## 支持平台

| 平台标识 | 名称 | 说明 |
|----------|------|------|
| `boss` | Boss直聘 | 主要招聘平台 |
| `zhilian` | 智联招聘 | 补充招聘平台 |
| `qiancheng` | 前程无忧 | 补充招聘平台 |

## positions.json

```json
[
  {
    "id": "pos-a3k9",
    "title": "产品经理",
    "status": "active",
    "requirements": ["3年以上产品经验", "本科及以上学历", "熟悉B端产品设计", "数据分析能力"],
    "platforms": ["boss", "zhilian"],
    "candidateCount": 0,
    "createdAt": "2026-06-05T10:00:00.000Z",
    "updatedAt": "2026-06-05T10:00:00.000Z",
    "templateOverrides": {},
    "source": "manual",
    "platformJobIds": {},
    "syncedAt": null,
    "city": null,
    "salary": null,
    "experience": null,
    "education": null,
    "jobType": null,
    "rawPlatformData": {}
  }
]
```

### 字段说明

| 字段 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `id` | string | 是 | — | 岗位唯一标识，格式 `pos-{4位随机字符串}` |
| `title` | string | 是 | — | 岗位名称 |
| `status` | string | 是 | — | `"active"` \| `"paused"` \| `"completed"` |
| `requirements` | string[] | 是 | `[]` | 招聘要求数组。同步岗位初始为空，匹配后由用户决定填入内容 |
| `platforms` | string[] | 是 | — | 目标招聘平台，值为 `"boss"` \| `"zhilian"` \| `"qiancheng"` |
| `candidateCount` | number | 是 | `0` | 候选人数量 |
| `createdAt` | string | 是 | — | 创建时间，ISO 8601 格式 |
| `updatedAt` | string | 是 | — | 最后更新时间，ISO 8601 格式 |
| `templateOverrides` | object | 否 | `{}` | 消息模板覆盖，键为场景名（`greeting` / `autoReply` / `followUp`），值为自定义模板字符串 |
| `source` | string | 否 | `"manual"` | 岗位来源：`"manual"` = 用户手动创建，`"sync"` = 从招聘网站同步 |
| `platformJobIds` | object | 否 | `{}` | 各平台岗位ID映射，键为平台标识，值为平台岗位ID。如 `{"boss": "81a16ca...", "zhilian": 1559799709}` |
| `syncedAt` | string \| null | 否 | `null` | 最近一次同步时间，ISO 8601 格式。仅同步岗位有值 |
| `city` | string \| null | 否 | `null` | 从平台提取的城市，如 `"佛山"` |
| `salary` | string \| null | 否 | `null` | 从平台提取的薪资范围，如 `"5千-7千"` |
| `experience` | string \| null | 否 | `null` | 从平台提取的经验要求，如 `"1-3年"` |
| `education` | string \| null | 否 | `null` | 从平台提取的学历要求，如 `"本科"` |
| `jobType` | string \| null | 否 | `null` | 从平台提取的工作类型，如 `"全职"` |
| `rawPlatformData` | object | 否 | `{}` | 各平台原始提取数据，键为平台标识。如 `{"boss": {"rawText": "..."}, "zhilian": {"jobTypeName": "数据运营"}}` |

### 同步岗位示例

```json
{
  "id": "pos-x7k2",
  "title": "数据处理专员（Excel 方向）",
  "status": "paused",
  "source": "sync",
  "requirements": [],
  "platforms": ["zhilian"],
  "platformJobIds": { "zhilian": 1559799709 },
  "syncedAt": "2026-06-08T10:30:00.000Z",
  "candidateCount": 0,
  "city": "佛山",
  "salary": "5千-7千",
  "experience": "1-3年",
  "education": "大专",
  "jobType": "全职",
  "rawPlatformData": {
    "zhilian": {
      "district": "顺德区",
      "jobTypeName": "数据运营",
      "state": "RELEASED",
      "stateLabel": "已上线",
      "salaryRange": "5001-7000元",
      "remainingOnlineTime": "27天后下线"
    }
  },
  "createdAt": "2026-06-08T10:30:00.000Z",
  "updatedAt": "2026-06-08T10:30:00.000Z",
  "templateOverrides": {}
}
```

### templateOverrides 示例

```json
{
  "templateOverrides": {
    "greeting": "您好 {name}，我是{company}的招聘负责人，我们正在招聘{position}，期待与您交流！",
    "followUp": "{name}您好，之前联系过您关于{position}的岗位，不知道您是否感兴趣？"
  }
}
```

## candidates.json

```json
[
  {
    "id": "cand-a3k9",
    "candidateNo": 1,
    "name": "张**",
    "platform": "boss",
    "platformUserId": "12345678",
    "channel": "active",
    "positionId": "pos-xxxx",
    "status": "new",
    "hasPendingMessage": false,
    "pendingMessageNote": null,
    "score": 8,
    "deepScreened": false,
    "experience": 5,
    "education": "本科",
    "skills": ["产品规划", "数据分析"],
    "resumeImages": [],
    "phone": null,
    "workHistory": [
      {
        "company": "某科技公司",
        "title": "高级产品经理",
        "highlights": ["主导B端产品从0到1", "DAU提升30%"]
      }
    ],
    "matchDetails": {
      "experience": 4,
      "skills": 3,
      "education": 5,
      "stability": 4
    },
    "summary": "5年产品经验，擅长B端产品设计，数据分析能力突出，稳定性一般。",
    "conversation": [
      {
        "type": "outbound",
        "content": "您好，我们正在招聘产品经理，期待与您交流！",
        "timestamp": "2026-06-05T10:05:00.000Z"
      }
    ],
    "createdAt": "2026-06-05T10:00:00.000Z"
  }
]
```

### 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | string | 是 | 候选人唯一标识，格式 `cand-{4位随机字符串}` |
| `candidateNo` | number | 是 | 岗位内顺序编号（从 1 开始递增）。同一 `positionId` 下唯一且连续，不同岗位独立计数。新增候选人时取同岗位已有最大值 +1 |
| `name` | string | 是 | 姓名（可能脱敏，如"张**"） |
| `platform` | string | 是 | 来源平台：`"boss"` \| `"zhilian"` \| `"qiancheng"` |
| `platformUserId` | string | 是 | 平台用户 ID，用于同一平台同一岗位去重 |
| `channel` | string | 是 | 来源渠道：`"active"`（主动招聘：我方主动搜索并联系候选人，对应 recruitment-active） \| `"passive"`（被动招聘：候选人主动来询、我方巡检回复，对应 recruitment-passive） |
| `positionId` | string | 是 | 关联岗位 ID |
| `platformJobId` | string \| number \| null | 否 | 消息或候选人在平台上关联的岗位 ID |
| `positionMatchMethod` | string | 否 | 岗位匹配方式：`platform_job_id` / `existing_candidate` / `normalized_title` |
| `positionMatchConfidence` | number | 否 | 岗位匹配置信度，范围 0-1 |
| `status` | string | 是 | 候选人状态（见下方状态说明） |
| `hasPendingMessage` | boolean | 否 | 是否有待处理消息（未读或待人工回复），默认 `false`。仅由 recruitment-passive 写入 true，由 passive/comm 或 View App 点击清除；**不改变 `status`**，仅用于 View App 红点提示 |
| `pendingMessageNote` | string \| null | 否 | 待处理原因简述（如 `"薪资提问-需人工回复"`、`"岗位待确认"`），与 `hasPendingMessage` 同生灭，默认 `null` |
| `score` | number | 是 | 筛选评分（10分制，整数） |
| `deepScreened` | boolean | 是 | 是否已完成简历截图保存，默认 `false`（用于中断恢复） |
| `experience` | number | 否 | 工作年限 |
| `education` | string | 否 | 学历 |
| `skills` | string[] | 否 | 技能列表 |
| `resumeImages` | string[] | 否 | 简历截图路径数组（相对于 data/ 目录），如 `["resumes/cand-xxx/1.png"]` |
| `phone` | string \| null | 否 | 候选人电话号码。从平台"打电话"/"查看电话"按钮提取，11 位手机号。默认 `null` |
| `workHistory` | object[] | 否 | 工作经历，每项含 `company`、`title`、`highlights` |
| `matchDetails` | object | 否 | 多维度评分（每项 1-5 分）：`experience`、`skills`、`education`、`stability` |
| `summary` | string | 否 | AI 生成的候选人摘要（50-100字） |
| `conversation` | array | 否 | 沟通记录数组（见下方 conversation 说明） |
| `createdAt` | string | 是 | 创建时间，ISO 8601 格式 |

### 候选人落盘时机与阶段状态

主动招聘中，评分达到 `≥5` 的新候选人必须在截图和发送打招呼确认之前，立即预登记到 `.dsh/data/recruitment/candidates.json`。聊天中的候选人列表不属于持久化数据，不能替代文件写入。

- 预登记记录使用 `status: "new"`、`deepScreened: false`、`resumeImages: []` 和空的 `conversation`；同时保存候选人的平台 ID、岗位 ID、评分、技能、工作经历和匹配明细。
- 预登记成功后，Skill UI 会在下一次轮询中显示候选人；截图完成后更新同一条记录，不得重新追加。
- 发送打招呼前仍必须等待用户确认。确认不会改变预登记状态；发送成功后只更新同一条记录的 `status` 和 `conversation`。
- `positions.json` 的 `candidateCount` 统计已落盘候选人记录，在预登记成功时增加一次；重复、低分候选人和后续状态变化不重复计数。
- `score < 5` 或命中去重键的候选人不创建新记录。

### 候选人状态

| 状态值 | 中文显示 | 说明 |
|--------|----------|------|
| `new` | 新候选人 | 新发现的候选人，尚未打招呼 |
| `greeted` | 跟进中 | 已打招呼，沟通中（含对方已回复、我方跟进） |
| `overtime` | 过期 | 已打招呼但 3 天无响应，可通过再次打招呼复活 |
| `interview_scheduled` | 已约面 | 已安排面试（终点状态） |

**状态流转：**
```
new ──打招呼──→ greeted ──约面──→ interview_scheduled（终点）
                   │
                   ├── 3天无响应 ──→ overtime
                   │                   │
                   │                   └── 再次打招呼 ──→ greeted（复活）
```

> **红点 ≠ status：** `hasPendingMessage` 与候选人 `status` 相互独立。例如 `status: "greeted"` + `hasPendingMessage: true` 表示已打招呼但又有新未读待处理；红点消失不改变 `status`。红点由 recruitment-passive 写入 true，由 recruitment-passive/comm 或用户在 View App 点击候选人清除。

### conversation 数组

每条记录结构：

| 字段 | 类型 | 说明 |
|------|------|------|
| `type` | string | `"inbound"`（候选人发来） \| `"outbound"`（我方发送） \| `"auto_reply"`（Agent 自动回复） \| `"note"`（本地备注） |
| `content` | string | 消息内容 |
| `timestamp` | string | ISO 8601 格式时间戳 |
| `platformMessageId` | string | 可选。平台消息 ID，用于幂等处理 |
| `conversationId` | string | 可选。平台会话 ID |

## passive-state.json

被动招聘巡检状态独立保存，避免将低分消息、岗位待确认和平台游标混入候选人数据。

```json
{
  "version": 1,
  "platforms": {
    "boss": {
      "lastRunAt": "2026-06-15T10:00:00.000Z",
      "cursor": null
    }
  },
  "processedMessages": {
    "boss:msg-123": {
      "processedAt": "2026-06-15T10:01:00.000Z",
      "outcome": "candidate_replied",
      "positionId": "pos-a3k9",
      "candidateId": "cand-b7m2"
    }
  },
  "pendingPositionMatches": [
    {
      "messageKey": "boss:msg-456",
      "platform": "boss",
      "platformUserId": "87654321",
      "candidateName": "李**",
      "jobTitle": "产品经理",
      "platformJobId": null,
      "reason": "multiple_title_matches",
      "createdAt": "2026-06-15T10:02:00.000Z"
    }
  ]
}
```

### 巡检状态规则

- `processedMessages` 的键优先使用 `{platform}:{platformMessageId}`
- 平台无消息 ID 时，使用 `{platform}:{conversationId}:{messageTime}:{contentHash}`
- 只有平台操作与本地数据写入都成功后，才能写入已处理结果
- 低于评分阈值的消息记录 `outcome: "below_threshold"`，避免重复筛选
- 岗位无法唯一匹配的消息写入 `pendingPositionMatches`，不得自动回复
- 人工确认岗位后，应移除对应 pending 记录，再重新执行该消息

## 去重规则

- **去重键：** 同一 `positionId` + 同一 `platform` 下的 `platformUserId` 唯一
- **不跨平台去重：** 同一人在 Boss直聘和智联招聘上是两条独立记录
- **去重时机：** 写入候选人数据前，必须先查询 `candidates.json` 中是否已存在相同 `positionId` + `platform` + `platformUserId` 的记录
- **存在则更新：** 如果已存在，更新该记录的字段而非新增

## 读写方法

**读取：** 先用 Read 工具或 `cat` 命令读取现有数据。

**写入：** 优先使用 `Write` 工具写入 JSON 文件。终端 heredoc（`cat > ... << 'HERMES_EOF'`）写入含中文内容可能触发安全扫描误报。

**格式：** JSON 必须是合法格式。

**空文件处理：** 如果文件不存在或为空，创建只包含新记录的数组。

**简历截图存储：** 截图保存到 `.dsh/data/recruitment/resumes/{candidateId}/` 目录下，文件名按滚动顺序编号（`1.png`, `2.png`, ...）。`resumeImages` 字段存储相对路径数组（相对于 `data/` 目录），如 `["resumes/cand-xxx/1.png", "resumes/cand-xxx/2.png"]`。

## 向后兼容

从旧版数据迁移时需处理以下变更：

| 旧字段 | 新字段 | 转换规则 |
|--------|--------|----------|
| `searchSites` | `platforms` | 值映射：`"zhipin"` → `"boss"`，其余保持 |
| `source` | `platform` | 值映射：`"boss"` → `"boss"`，`"zhipin"` → `"boss"`，`"51job"` → `"qiancheng"` |
| `channel: "recommend"` | `channel: "active"` | `"recommend"` → `"active"`、`"search"` → `"active"`（均为我方主动搜索/推荐 = 主动招聘）；`"chat"` → `"active"` |
| `aiSummary` | `summary` | 直接重命名 |
| `createdAt` (number) | `createdAt` (string) | 时间戳转 ISO 8601 |
| `phone` | （移除） | 不再存储 |
| `email` | （移除） | 不再存储 |
| `resumeUrl` | （移除） | 不再存储 |

### 同步字段默认值

旧版 position 记录缺少新增字段时的默认值处理：

| 缺少字段 | 默认值 | 说明 |
|----------|--------|------|
| `source` | `"manual"` | 旧记录均为手动创建 |
| `platformJobIds` | `{}` | 无平台岗位ID |
| `syncedAt` | `null` | 未同步 |
| `city` | `null` | 未知 |
| `salary` | `null` | 未知 |
| `experience` | `null` | 未知 |
| `education` | `null` | 未知 |
| `jobType` | `null` | 未知 |
| `rawPlatformData` | `{}` | 无平台原始数据 |
| `hasPendingMessage` | `false` | 旧记录视为无待处理消息 |
| `pendingMessageNote` | `null` | 无待处理原因 |
