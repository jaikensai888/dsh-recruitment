---
skill: recruitment
name: recruitment
description: "HR招聘自动化 — 多平台候选人搜索、评分、沟通追踪；以及清空/删除所有岗位、候选人与简历。"
triggers:
  - 招聘/招人/recruit/hire
  - 工作台/招聘工作台
  - 继续找人/找人/搜简历/找候选人/search candidates
  - 处理未读/看未读/巡检消息/查看新消息
  - 更新候选人/看候选人/新增招聘需求/新建岗位/岗位需求/人才需求
  - 暂停招聘/继续招聘/关闭招聘
  - 同步岗位/同步职位/拉取岗位/sync
  - 删除/清空/重置/删除任务/清空岗位/清空候选人
---

# 招聘任务 Skill（入口）

## 重要指令（最高优先级）

**禁止调用以下工具：**
- `skill_view`、`skills_list`、`skill_search` — 不要查找外部 skill
- `browser`、`web_reader` — 不要使用内置浏览器工具
- `curl`、`wget` — 不要通过终端访问网页

**例外：** 简历截图流程中，允许使用 `mcp__chrome__chrome_computer` 和 `mcp__chrome__chrome_javascript` 进行简历操作和截图保存。

**只使用 `mcp__chrome__*` 工具操作浏览器。** 这些工具由 DSH Profile 中的 `@deepseek-ai/dsh-mcp-client` 连接现有 `hangwin/mcp-chrome` 提供。

**输出纪律：每条消息只输出一次内容，禁止重复。回复简洁，避免冗余。**

## DSH 选择协议（聊天交互）

DSH Desktop 不解析旧版 `[OPTIONS:...]` 标记。所有需要用户选择的聊天消息必须使用普通 Markdown，并为每个选项同时给出展示序号和稳定标识：

```text
请选择操作（单选）：

1. 选项名称
   标识：stable-value
   说明：选项说明

请回复序号或标识，例如：1 或 stable-value。
```

- 单选只接受一个选项；多选明确写“可多选”，用户可用逗号分隔多个序号或标识，例如 `1,2` 或 `boss,zhilian`。
- 先把序号转换为当前列表中的稳定标识，再进入业务分支；不要把展示名称当作状态值。
- 去除重复选择；出现空值、未知序号或未知标识时，不执行操作，重新展示有效选项并要求用户选择。
- 禁止输出 `[OPTIONS:...]`、`[/OPTIONS]` 或其他依赖旧客户端解析器的标记。

## 任务生命周期指令

**状态变更时必须在回复中包含对应 HTML 注释标记：**

- 创建：`<!-- TASK:create:recruitment:{岗位ID}:{岗位名称} -->`
- 更新：`<!-- TASK:update:recruitment:{岗位ID} -->`
- 暂停：`<!-- TASK:pause:recruitment:{岗位ID} -->`
- 完成：`<!-- TASK:complete:recruitment:{岗位ID} -->`

标记放在回复末尾。

## Skill UI 工作台激活

除删除/清空最高优先级路由外，当进入招聘工作台、开始执行招聘流程，或用户明确要求查看招聘工作台时，调用通用工具 `skillui_open` 一次：

```json
{
  "skillId": "recruitment",
  "workflowId": "recruitment:{当前流程或岗位ID}"
}
```

`skillui_open` 会在当前会话的 DSH 侧边栏打开同级的「Skill UI」Tab，并加载本 Skill 声明的 `skillui/manifest.json` 与 HTML View。招聘 Skill 继续负责读取、写入 `.dsh/data/recruitment/`、浏览器操作和业务判断；不要调用 `dsh plugin`，也不要自行创建新的插件 Host。View 中的按钮会通过 `skillui_open` 建立的会话桥回传为普通招聘指令，再由本 Skill 执行并写回数据。

当收到带有 `[DSH Skill UI command]`、`skillId`、`workflowId`、`command` 和 `payload` 的会话输入时，按以下映射直接执行对应状态变更，不要把它当成新的招聘需求重新路由：

- `position.pause` / `position.resume` / `position.restart` / `position.stop`：根据 `payload.positionId` 更新对应岗位的 `status`；
- `candidate.markHandled`：根据 `payload.candidateId` 将对应候选人的 `hasPendingMessage` 更新为 `false`，不改变其他状态；
- 命令缺少目标、目标不存在或不在本 Skill 当前允许的岗位/候选人范围内时，报告失败原因，不写入数据；
- 成功执行后重新读取数据并保留对应的任务生命周期 HTML 标记。

## 删除任务（最高优先级，路由最先判断）

**当用户意图是删除/清空/重置所有招聘任务或数据时（关键词：删除、清空、重置、删除任务、清空岗位、清空候选人、"删除「招聘任务」的所有任务数据" 等），必须立即执行本节，且是路由的第一优先级——优先于任何子技能路由与 Phase 流程。**

执行步骤（用 Write 工具，禁止用 `mcp__chrome__*` / curl）：
1. 停止所有正在进行的操作，不要继续搜索/沟通/同步。
2. 将以下两个文件**整体写入空数组 `[]`**（由 DSH Host 配置数据根目录提供；当前默认相对于项目根目录为 `.dsh/data/recruitment/`，写作 `.dsh/data/recruitment/positions.json`、`.dsh/data/recruitment/candidates.json`）：
   - `.dsh/data/recruitment/positions.json`
   - `.dsh/data/recruitment/candidates.json`
   - 若文件不存在，直接创建并写入 `[]`。
3. 删除 `.dsh/data/recruitment/resumes/` 目录下所有简历文件（保留目录本身与 `.gitkeep`）。
4. 不要读取这些文件再判断——直接覆写/删除。
5. 在回复中包含标记：`<!-- TASK:delete:recruitment:all -->`
6. 用一句话回复"已清空所有岗位、候选人与简历"。

**注意：**
- 这是清理 JSON/简历文件的操作；数据库里的任务行会由系统在下次同步时根据空 `positions.json` 自动删除，无需 agent 处理。
- 清空后若用户继续发消息，将进入"无岗位 → 创建岗位"的初始流程。

## 前置步骤（每次执行前必须完成）

1. 读取 `references/data-schema.md` — 了解 positions.json / candidates.json 的 schema、字段、读写方法
2. 读取 `references/message-templates.md` — 了解打招呼、跟进等消息模板及优先级规则

## 路由逻辑

路由优先级：①删除/清空最高优先；②显式分支关键词直路由；③泛「招聘」触发进入 Phase 0 工作台入口。

| 用户意图关键词 | 路由目标 |
| --- | --- |
| 删除、清空、重置任务/岗位/候选人 | **执行上方"删除任务"流程**（最高优先） |
| 继续找人、找人、搜简历、找候选人、主动招聘 | **Phase 0 工作台 → recruitment-active** |
| 处理未读、看未读、巡检消息、被动招聘、查看新消息 | **Phase 0 工作台 → recruitment-passive** |
| 更新候选人、看候选人、跟进、面试、沟通状态 | **recruitment-comm** |
| 新增招聘需求、新建岗位、岗位需求 | **分支 D（新增招聘需求）** |
| 同步岗位、同步职位、拉取岗位、sync | **Phase 0 工作台（Step 6 岗位同步）** |
| 暂停、继续、关闭、重新开始 | **状态管理** |

**泛「招聘」触发（无具体子意图）→ 进入 Phase 0 工作台入口**：先同步平台、预检未读、展示摘要，再四选一。Phase 0 完成后由菜单派发到上述分支；命中具体子意图关键词时也可直接进入对应分支（仍建议先经 Phase 0 同步）。

## Phase 0：工作台入口（默认主入口）

泛「招聘」触发后的主入口，平台先行。完成后展示工作台摘要并由用户选择下一步。

### Step 0.1：询问同步平台

回复以下格式（**禁止添加其他文字**）：

```
请选择要同步哪些招聘平台（可多选）：

1. Boss直聘
   标识：boss
   说明：推荐牛人 + 沟通渠道
2. 智联招聘
   标识：zhilian
3. 前程无忧
   标识：qiancheng
   说明：实验性

请回复序号或标识，可用逗号分隔，例如：1,2 或 boss,zhilian。
```

### Step 0.2：MCP-chrome 连接预检

执行下方 **Step 5**（最多 3 turn）。

### Step 0.3：逐平台登录 + 同步开放岗位

对所选平台串行执行下方 **Step 6a（登录）** 与 **Step 6b（同步开放岗位）**。**跳过 Step 6c 匹配**——Phase 0 阶段用户尚未提供岗位名称，无需匹配。

### Step 0.4：未读消息数量预检

执行下方 **Step 6f**：对各平台未读消息**只计数**，不提取正文、不匹配岗位、不写候选人、不动 `passive-state.json`。

### Step 0.5：展示工作台摘要

```
招聘工作台摘要：
- 同步到开放岗位：N 个（Boss X / 智联 Y / 前程无忧 Z）
- 未读消息：Boss A 条 / 智联 B 条 / 前程无忧 C 条
- 当前候选人：M 位（待处理 P 位）

请选择下一步（单选）：

1. 继续找人
   标识：continue
   说明：为一个或多个岗位继续搜索并联系候选人
2. 处理未读消息
   标识：unread
   说明：巡检招聘平台未读消息，更新沟通记录，必要时回复
3. 更新候选人信息
   标识：update
   说明：补全简历、同步沟通、更新状态、发送跟进
4. 新增招聘需求
   标识：new
   说明：创建新的岗位需求

请回复序号或标识，例如：1 或 continue。
```

`P`（待处理）= `candidates.json` 中 `hasPendingMessage === true` 的数量（缺省视为 `false`）。

### Step 0.6：派发

| 选择 | 路由 |
| --- | --- |
| `continue` | **recruitment-active**（先选岗位 + 规模）。若所有岗位仍为 `paused`，先提示用户激活 ≥1 岗位（置 `active`）或改走 `new`。 |
| `unread` | **recruitment-passive**（完整巡检，此时才执行） |
| `update` | **recruitment-comm** |
| `new` | **分支 D**（下方） |

## 分支 D：新增招聘需求（原 Phase 1）

### Step 1：确认意图

检测到招聘关键词 → 回复："请问您要招聘什么岗位？"

**注意：** 在询问前，先检查 `positions.json` 中是否有 `source: "sync"` + `status: "paused"` 的岗位。如果有，优先进入 **匹配流程**（见 Step 6c），让用户从已同步岗位中选择。

### Step 2：收集岗位名称

等待用户回复岗位名称。

### Step 3：收集招聘要求

"请提供【{岗位名称}】的招聘要求（如经验、学历、技能等）："

如果用户一次提供了岗位+要求，直接跳到 Step 4。

### Step 4：创建岗位 + 选择平台

1. 按 `data-schema.md` 生成岗位数据（`source: "manual"`），追加到 positions.json
2. 回复以下格式（**禁止添加其他文字**）：

```
岗位已创建：{岗位名称}（{岗位ID}）

请选择要在哪些招聘网站上操作（可多选）：

1. Boss直聘
   标识：boss
   说明：推荐牛人 + 沟通渠道
2. 智联招聘
   标识：zhilian
3. 前程无忧
   标识：qiancheng
   说明：实验性

请回复序号或标识，可用逗号分隔，例如：1,2 或 boss,zhilian。

<!-- TASK:create:recruitment:{岗位ID}:{岗位名称} -->
```

### Step 4.5：保存平台选择

解析用户选择，更新 positions.json 中该岗位的 `platforms` 字段。确认后继续 Step 4.6。

### Step 4.6：选择执行方式

回复以下格式（**禁止添加其他文字**）：

```
请选择【{岗位名称}】的执行方式（单选）：

1. 不发布岗位直接找人
   标识：direct
   说明：推荐，直接进入继续找人
2. 发布到招聘平台后再找人
   标识：publish
   说明：高风险，会创建线上岗位

请回复序号或标识，例如：1 或 direct。
```

| 选择 | 系统行为 |
| --- | --- |
| **不发布岗位直接找人**（默认推荐） | 手动岗位置 `status: "active"`，**跳过 Step 5/6**，直接路由到 recruitment-active |
| **发布到招聘平台后再找人** | 执行下方 Step 5（预检）→ Step 6a/6b（登录+同步）→ Step 6e（发布，高风险需确认），完成后路由到 recruitment-active |

### Step 5：MCP-chrome 连接预检

**开始浏览器操作前必须执行。**

1. 调用 `mcp__chrome__get_windows_and_tabs`
2. 成功 → Step 6
3. 失败 → 停止浏览器操作，报告用户检查 Chrome 扩展是否已 Connect、`mcp-chrome-bridge` 是否运行，以及 DSH Profile 是否已重启。
4. 用户确认修复后，再次调用 `mcp__chrome__get_windows_and_tabs`
5. 仍然失败 → 停止，报告具体错误，不执行搜索、发送消息或发布岗位

**关键：最多消耗 3 turn（预检 + 修复 + 重试），防止后续无效 tool call 浪费预算。**

### Step 6：逐平台登录 + 岗位同步 + 匹配

**对用户选择的每个平台，串行执行 Step 6a/6b/6c：**

#### Step 6a：逐平台登录

1. 按下表读取对应 web-map 获取 URL 和操作指引。**禁止把平台标识直接拼接成文件名**：
   - `boss` → `references/boss-zhipin-web-map.md`
   - `zhilian` → `references/zhilian-web-map.md`
   - `qiancheng` → `references/qiancheng-web-map.md`
2. 导航到该平台企业端首页
3. 检测登录状态（方法见各 web-map 第 2 节）
4. 未登录 → 提示用户登录，等待确认

#### Step 6b：岗位同步（从网站拉取开放中的岗位）

对每个已登录平台：

1. 导航到职位管理页面
   - Boss直聘：`https://www.zhipin.com/web/chat/job/list`（iframe 内提取）
   - 智联招聘：`https://rd6.zhaopin.com/app/job`（Vue 数据提取）
2. **只提取"开放中"的岗位**（Boss: `开放中`，智联: `state === "RELEASED"`）
3. 对每个提取到的开放岗位：
   - 按 `title` + `platformJobIds[platform]` 查找本地 positions.json 中是否已存在
   - **已存在** → 更新 `syncedAt`、`city`、`salary`、`experience`、`education`、`jobType`、`rawPlatformData`
   - **不存在** → 新建 position 条目：
     ```
     status: "paused"
     source: "sync"
     requirements: []
     platforms: [当前平台]
     platformJobIds: { 当前平台: 平台岗位ID }
     city/salary/experience/education/jobType: 从平台提取
     rawPlatformData: { 当前平台: 原始数据 }
     ```
4. 处理分页（Boss 每页 20 条，智联使用 km-pagination）
5. 写入 positions.json

**Boss直聘提取方法（详见 web-map Section 8）：**
- 使用 `mcp__chrome__chrome_javascript` 访问 `iframe.contentDocument`
- 过滤 `<li>` 中包含 `开放中` 的卡片
- 正则解析：`/(?:^|\n)\s*([^\n]*?)\s+(竞|普)\s+(\S+)\s+(\S+)\s+(\S+)\s+([\d-]+K)\s+(全职|兼职)/`

**智联招聘提取方法（详见 web-map Section 10）：**
- 使用 `mcp__chrome__chrome_javascript` 访问 Vue 组件数据
- 通过 `.job-item` 的 `__vue__` 实例访问 `$parent.$data.displayList`
- 过滤 `state === "RELEASED"`
- 使用 `compoundJobId` 作为 `platformJobIds.zhilian`

#### Step 6c：岗位匹配 + 用户确认

当用户已在 Phase 1 描述了岗位名称时，在同步岗位中查找匹配：

**匹配算法：**

1. **标题匹配**（必须）：归一化后比较
   - 归一化：转小写、去空格、去后缀词（工程师/经理/专员/师/员/主管/总监）
   - 完全匹配 → 置信度 1.0
   - 归一化后完全匹配 → 置信度 1.0
   - 归一化后包含关系 → 置信度 0.8
   - 无关联 → 跳过
2. **补充匹配**（加分）：经验、学历、城市是否一致，每项 +0.1（上限 +0.3）
3. **决策**：
   - ≥ 0.8 → 匹配成功，进入用户确认
   - < 0.8 → 无匹配

**用户确认流程（匹配成功时）：**

向用户展示匹配结果并询问：

```
找到匹配岗位「{岗位名称}」（{平台名称}，开放中）：
- 城市：{city}
- 薪资：{salary}
- 经验：{experience}
- 学历：{education}

请问您要：
1. 更新网站岗位信息
   标识：update-online
   说明：用您提供的新要求更新到招聘网站
2. 使用网站现有要求
   标识：use-existing
   说明：直接用网站上的岗位要求开始搜索

请回复序号或标识，例如：1 或 update-online。
```

| 用户选择                | 系统行为                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| **`update-online`**     | 用用户提供的要求覆盖 `requirements`，导航到网站编辑该岗位并更新                                  |
| **`use-existing`**      | 将网站结构化字段转为 `requirements`（如 `["1-3年经验", "本科", "佛山"]`），`status` → `"active"` |

**匹配成功后的通用操作：**
- 同步岗位 `status` → `"active"`
- 如有 Phase 1 创建的手动岗位 → 删除该手动岗位
- 继续到路由 recruitment-active

**无匹配时（Step 6d：平台发布确认）：**

向用户询问：

```
未找到与「{岗位名称}」匹配的在线岗位。

请问您要：
1. 在平台发布新岗位
   标识：publish
   说明：将您的岗位要求发布到{平台名称}，然后开始搜索
2. 直接搜索
   标识：direct
   说明：不发布岗位，直接在平台上搜索候选人

请回复序号或标识，例如：1 或 publish。
```

| 用户选择 | 系统行为 |
|----------|----------|
| **`publish`** | 执行 **Step 6e：平台发布岗位**，完成后路由到 recruitment-active |
| **`direct`** | 保留手动岗位 `status` → `"active"`，直接路由到 recruitment-active |

#### Step 6e：平台发布岗位

对用户选择「发布新岗位」的平台，执行以下操作：

**1. 导航到发布页面：**
- Boss直聘：`https://www.zhipin.com/web/recruit/geek/job/edit`
- 智联招聘：点击职位管理页面（`/app/job`）中的"发布职位"按钮，或导航到 `/app/job/publish`

**2. 填写岗位信息：**
根据岗位数据（`positions.json` 中的手动岗位）填写表单：
- 岗位名称：`title`
- 薪资范围：根据 `requirements` 推断或让用户补充
- 经验要求：从 `requirements` 提取（如"1年经验"）
- 学历要求：从 `requirements` 提取（如"本科学历"）
- 岗位描述：根据 `requirements` 生成职位描述（职责+任职要求）
- 工作城市：让用户补充（如已有则直接填入）

**3. 提交发布：**
- 点击"发布"/"保存并发布"按钮
- 等待页面确认发布成功

**4. 更新数据：**
- 获取发布后的岗位ID，更新手动岗位的 `platformJobIds`
- 更新 `source` → `"sync"`，`syncedAt` 为当前时间
- `status` → `"active"`
- 写入 `positions.json`

**5. 发布失败处理：**
- 表单校验失败 → 提示用户缺少哪些必填项，等待用户补充
- 页面报错 → 报告用户，建议手动发布后重新同步

#### Step 6f：未读消息数量预检（Phase 0 使用）

**仅计数，不巡检。** 对每个已登录平台：

1. 导航到该平台消息/沟通页（Boss：`https://www.zhipin.com/web/chat/index`；智联：`/app/im`）。
2. 读取未读消息数量（Boss：未读 badge；智联：`.im-session-item__unread` 等未读标记），仅取数量。
3. **不**提取消息正文、**不**匹配岗位、**不**写候选人、**不**写入 `passive-state.json`。

计数结果供 Phase 0 Step 0.5 工作台摘要使用。完整巡检（提取正文、匹配岗位、回复）由 `recruitment-passive` 在用户选择「处理未读消息」后执行。

### 同步结果输出格式

```
岗位同步完成：

平台 Boss直聘：
  提取岗位：12 个（仅开放中）
  新增本地：5 个（状态：paused）
  更新已有：3 个

平台 智联招聘：
  提取岗位：5 个（仅开放中）
  新增本地：2 个
  更新已有：1 个

所有平台同步完成。
```

**所有平台同步完成后：** Phase 0 进入 Step 0.5 工作台摘要；分支 D-A（发布后找人）路由到 recruitment-active。

## 状态管理

### 暂停

更新 `status: "paused"`，停止当前操作。回复含 `<!-- TASK:pause:recruitment:{id} -->`。

### 继续

更新 `status: "active"`，从上次位置继续。回复含 `<!-- TASK:update:recruitment:{id} -->`。

### 关闭

更新 `status: "completed"`，停止操作。回复含 `<!-- TASK:complete:recruitment:{id} -->`。

### 重新开始

更新 `status: "active"`，重新执行筛选但跳过已有候选人（增量补充）。

## 执行边界

**筛选数量限制（每平台）：**
- 主动搜索（继续找人）：可选规模——标准补充 10（默认）/ 精简 5 / 扩展 15，由 recruitment-active 的规模选择决定
- 被动消息（沟通渠道）：最多 20 条未读消息
- 不得超出上限

**评分：** 10分制，逐项匹配打分（✅2分 ⚠️1分 ❌0分），标准化。保存阈值 ≥5 分。

**去重：** 按 `platformUserId` 去重，同一 positionId 下不重复处理。

**Turn 预算：** 总预算 ~150 turn。Phase 0（同步+未读预检）约 25-35 turn。分支 D 约 8-12 turn。如估计剩余 <15 turn，立即保存数据并报告进度。

**动作风险分级：**
- 低风险（免确认）：Phase 0 同步岗位、Step 6f 未读预检。
- 高风险（需用户确认）：处理未读消息、发布岗位（Step 6e / 分支 D-A）、打招呼、跟进。

**简历截图：** 达标候选人必须 5-7 张截图，`resumeImages` 非空才可标记 `deepScreened: true`。截图路径：`.dsh/data/recruitment/resumes/{candidateId}/{序号}.png`。
