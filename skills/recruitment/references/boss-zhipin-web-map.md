---
website: boss-zhipin
name: Boss 直聘
lastVerified: 2026-06-12
---

# Boss 直聘操作手册

本文档是 AI agent 在 Boss 直聘上执行招聘操作的完整步骤指南。严格按照各节步骤执行，不要跳过任何步骤。

## 1. 入口

| 项目 | URL |
|------|-----|
| **企业端入口（首选）** | `https://sao.zhipin.com/` |
| 求职者首页 | `https://www.zhipin.com/` |
| 搜索直链（推荐） | `https://www.zhipin.com/web/chat/search?keyword={URLEncoded关键词}` |

**说明：** 招聘任务统一从企业端入口 `sao.zhipin.com` 进入，直接进入招聘方界面，无需身份切换。未登录时会被重定向到登录页。

## 2. 登录检测

**操作步骤：**

1. 使用 `mcp__chrome__chrome_navigate` 导航到企业端入口 `https://sao.zhipin.com/`
2. 使用 `mcp__chrome__chrome_get_web_content` 获取页面文本内容
3. 检查页面中是否包含以下特征：
   - 登录表单、登录按钮
   - "请登录"关键词
   - 密码输入框

**判断规则：**

- **包含登录元素** → 未登录。向用户报告："检测到 Boss 直聘需要登录，请在浏览器中手动登录。登录完成后告诉我。" 等待用户确认后重新检测。
- **包含招聘方导航菜单（"推荐牛人"、"深度搜索"、"沟通"、"职位管理"）** → 已登录，继续执行。
- **包含候选人列表或搜索结果** → 已登录，继续执行搜索。

**登录后的页面特征：**
- 右上角显示用户名或头像
- 左侧有导航菜单（"推荐牛人"、"深度搜索"等）
- 页面顶部有搜索框或搜索结果

## 3. 搜索候选人

### 推荐方式：关键词直链

```
mcp__chrome__chrome_navigate → https://www.zhipin.com/web/chat/search?keyword={关键词}
```

示例：搜索产品经理
```
mcp__chrome__chrome_navigate → https://www.zhipin.com/web/chat/search?keyword=产品经理
```

**为什么优先用直链：** 深度搜索页面的搜索输入框和筛选条件嵌入在 iframe 中。`mcp__chrome__chrome_get_web_content` 无法获取 iframe 内部内容，手动输入关键词不可靠。带关键词参数的 URL 跳过了 iframe 操作。

### 备选方式：从企业端导航

仅在直链方式失败时使用：

1. 导航到 `https://sao.zhipin.com/`
2. 使用 `mcp__chrome__chrome_read_page` 查找左侧菜单中的"深度搜索"链接
3. 使用 `mcp__chrome__chrome_click_element` 点击
4. 等待页面加载，URL 应变为 `/web/chat/search`

### 搜索结果验证

搜索成功后，页面应显示：
- 候选人卡片列表（每页约 10-15 位）
- 候选人姓名（脱敏格式如"关**"、"丁**"）
- 每张卡片包含基本信息

如果没有看到候选人列表，可能的原因：
- 关键词太冷门，无搜索结果
- 页面加载未完成，等待几秒后重新获取内容
- 需要登录（回到第 2 节重新检测）

## 4. 提取候选人数据

### 4.1 从列表页提取基本信息

使用 `mcp__chrome__chrome_get_web_content` 获取搜索结果页面的文本内容。

**每位候选人的信息格式：**

```
姓名 活跃状态 年龄 经验年限 学历 薪资期望
自我介绍/工作亮点（多行）
期望城市 职位 当前公司 院校
```

**字段解析规则：**

| 字段 | 说明 | 示例 |
|------|------|------|
| 姓名 | 脱敏显示，无法获取完整姓名 | "关**"、"丁**" |
| 活跃状态 | 紧跟姓名后 | "刚刚活跃"、"今日活跃"、"3日内活跃" |
| 年龄/经验/学历/薪资 | 连续字段，紧跟活跃状态 | "32岁·8年经验·本科·期望25K" |
| 自我介绍 | 多行文本块 | 工作亮点和技能描述 |
| 底部行 | 期望城市、职位、当前公司、院校 | 不一定每项都有 |

**数据注意：**
- MCP Chrome 会自动 redact cookie 和 query string 数据，显示为 `[BLOCKED: Cookie/query string data]`。这是正常行为，不影响候选人信息提取。
- 姓名始终脱敏，无法获取完整姓名和联系方式。

### 4.2 打开候选人简历详情弹窗（Vue 方法调用）

**重要：候选人卡片在 iframe 内（见 7.1 节），`mcp__chrome__chrome_click_element`、坐标点击、`mcp__chrome__chrome_computer` 均无法穿透 iframe 触发卡片点击事件。唯一可靠的方式是通过 `mcp__chrome__chrome_javascript` 调用卡片 Vue 组件的 `showResumeV2()` 方法。**

#### 前置条件

- 页面已加载搜索结果（见第 3 节）
- `mcp__chrome__chrome_javascript` 工具中的代码**必须使用 `return` 关键字**返回结果（否则返回 `undefined`）

#### 操作步骤

**步骤 1：通过 JS 定位目标候选人卡片**

```
mcp__chrome__chrome_javascript → {
  code: "const iframe = document.querySelectorAll('iframe')[0];
         const doc = iframe.contentDocument;
         const cards = doc.querySelector('.card-list').children;
         // 遍历找到目标候选人（按姓名匹配）
         const target = Array.from(cards).find(card =>
           card.textContent.includes('目标姓名如 关**')
         );
         return target ? 'found' : 'not found'"
}
```

**步骤 2：调用 Vue 组件打开简历弹窗**

```
mcp__chrome__chrome_javascript → {
  code: "const iframe = document.querySelectorAll('iframe')[0];
         const doc = iframe.contentDocument;
         const cards = doc.querySelector('.card-list').children;
         const target = Array.from(cards).find(card =>
           card.textContent.includes('目标姓名')
         );
         const vm = target.__vue__;
         vm.handleShowResume();
         return 'resume opened'"
}
```

说明：`handleShowResume()` 内部会根据 `toolkitResumeGray` 标志自动调用 `showResume()` 或 `showResumeV2()`，无需手动判断。

**步骤 3：等待弹窗加载（约 2-3 秒）**

弹窗打开后，简历详情渲染在主页面（非 iframe 内）的 `.dialog-wrap.active` 对话框中。简历内容通过 WASM + Canvas 渲染（见 7.9 节），**无法通过 DOM 提取文字**。

滚动简历截图时，必须滚动 `.resume-detail-wrap` 元素：
```
mcp__chrome__chrome_javascript → {
  code: "const wrap = document.querySelector('.dialog-wrap.active .resume-detail-wrap');
         wrap.scrollTo({ top: 1000, behavior: 'instant' });
         return 'scrolled to ' + wrap.scrollTop;"
}
```

关闭弹窗：
```
mcp__chrome__chrome_javascript → {
  code: "const dialog = document.querySelector('.dialog-wrap.active');
         if (dialog) { dialog.querySelector('.boss-popup__close')?.click(); }
         return dialog ? 'closed' : 'no dialog'"
}
```

#### 简历弹窗的 DOM 结构

```
主页面
└── .dialog-wrap.active              ← 弹窗容器
    └── .boss-dialog__body
        └── .lib-standard-resume     ← 简历组件
            ├── .resume-middle-wrap
            │   ├── .resume-center-side
            │   │   └── .resume-detail-wrap
            │   │       └── <iframe>   ← 简历内容 iframe（WASM+Canvas 渲染）
            │   │           └── <body>
            │   │               ├── <div>
            │   │               ├── <canvas>  ← 简历文字以 Canvas 图像渲染
            │   │               └── <script>
            │   └── .resume-right-side
            │       └── .resume-simple-box    ← 右侧操作按钮（收藏、转发等）
            └── .resume-layout-wrap
```

#### 候选人卡片的 DOM 结构与数据属性

```
iframe（搜索结果）
└── .geek-list-wrap
    ├── .left-container
    │   └── .geek-content
    │       └── .card-list
    │           └── <li class="geek-info-card">  ← 每位候选人（共15张）
    │               └── <a>                       ← 带 Vue 组件（__vue__）
    │                   ├── data-expect="1527209141"     ← 候选人唯一 ID
    │                   ├── data-jid="81a16ca..."        ← 职位 ID（所有候选人相同）
    │                   ├── data-contact="1"             ← 是否可联系
    │                   ├── data-elitegeek="1"           ← 是否精英牛人
    │                   └── ka="search_click_open_resume" ← 点击追踪标识
    └── .query-prop.query-box                        ← 右侧筛选面板
```

#### 为什么截图+坐标点击不可用

- `mcp__chrome__chrome_computer` 的 `left_click` 坐标点击落在 `<iframe>` 元素上，不穿透到 iframe 内部
- `mcp__chrome__chrome_read_page` 只能看到主页面侧边栏元素，看不到 iframe 内的候选人卡片
- 直接用 `element.click()` 或 `dispatchEvent` 在 iframe 内的 `<a>` 元素上也无效（Vue 的事件处理不响应合成事件）

#### 实际建议

简历详情是 Canvas 渲染，无法通过 DOM 提取文字。通过截图保存简历图片：

1. **主要依赖列表页数据**（4.1 节）进行评分——列表页的信息已足够做评分
2. **合格候选人**（评分 >= 5）打开简历弹窗截图保存到 `.dsh/data/recruitment/resumes/{candidateId}/` 目录
3. HR 通过候选人面板的"查看简历"按钮查看截图

### 4.3 返回搜索结果列表

如果之前打开了简历弹窗，先关闭弹窗（见 4.2 节步骤 3）。

如果页面已导航离开，重新导航回搜索页：

```
mcp__chrome__chrome_navigate → https://www.zhipin.com/web/chat/search?keyword={关键词}
```

## 5. 加载更多候选人

如果当前页面的候选人数量不够（每个岗位每个网站最多筛选 10 位）：

1. 使用 `mcp__chrome__chrome_get_interactive_elements` 查找页面上的"加载更多"或"查看更多"按钮
2. 使用 `mcp__chrome__chrome_click_element` 点击该按钮
3. 等待页面加载新内容
4. 重新使用 `mcp__chrome__chrome_get_web_content` 获取更新后的候选人列表

**注意：** 不需要无限制加载。每个岗位每个网站最多筛选 10 位候选人。

## 6. 标签页管理

Boss 直聘导航过程中容易产生大量标签页。每次开始新搜索前：

1. 使用 `mcp__chrome__get_windows_and_tabs` 获取所有标签页列表
2. 识别 Boss 直聘相关的多余标签页
3. 关闭不需要的标签页，只保留 1 个 Boss 直聘标签页

**建议：** 点击候选人详情可能会打开新标签页。在返回列表前检查是否需要关闭详情标签页。

## 7. 已知陷阱

### 7.1 搜索页面的 iframe 问题（重要）

深度搜索页面（`/web/chat/search`）的关键 UI 元素嵌入在 iframe 中，包括：搜索输入框、筛选条件、**以及候选人卡片列表**。

**现象：**
- `mcp__chrome__chrome_get_web_content` 能获取页面完整文本内容（包括 iframe 内的候选人信息）
- `mcp__chrome__chrome_read_page` / `mcp__chrome__chrome_get_interactive_elements` 找不到 iframe 内的输入框和候选人卡片
- `mcp__chrome__chrome_javascript` 通过 `iframe.contentDocument` 可以访问 iframe 内部 DOM（2026-05-23 实测确认可用）
- `mcp__chrome__chrome_javascript` 读取 iframe 元素的 `innerHTML`、`src` 等属性时会被 MCP redaction 阻止（返回 `[BLOCKED: Cookie/query string data]`）
- `mcp__chrome__chrome_javascript` 读取元素属性名、类名、`textContent` 长度等非敏感信息不被阻止
- `mcp__chrome__chrome_javascript` 的代码**必须使用 `return` 关键字**，否则结果始终为 `undefined`

**实际影响：**
- 无法通过 `mcp__chrome__chrome_click_element` + CSS 选择器直接点击候选人卡片
- 无法通过坐标点击（`mcp__chrome__chrome_computer` left_click）穿透 iframe
- 无法在搜索页面修改筛选条件
- `mcp__chrome__chrome_get_web_content` 获取的列表页文本内容正常可用
- 可以通过 `mcp__chrome__chrome_javascript` + Vue 组件方法打开简历弹窗（见 4.2 节）

**推荐工作流（2026-05-23 验证更新）：**
1. 使用带关键词参数的 URL 直链搜索（见第 3 节）
2. 用 `mcp__chrome__chrome_get_web_content` 获取列表页文本（候选人摘要信息可以正常获取）
3. 用 `mcp__chrome__chrome_javascript` 访问 iframe 内 DOM 定位候选人卡片（需 `return` 关键字）
4. 通过卡片 Vue 组件的 `handleShowResume()` 方法打开简历弹窗（见 4.2 节）
5. 简历内容为 WASM+Canvas 渲染，无法提取文字（见 7.9 节），主要依赖列表页数据做筛选
6. 保存候选人数据时，用 `write_file` 工具比 heredoc 写 JSON 更可靠，避免中文转义问题

### 7.2 数据脱敏和遮蔽

- 关键词搜索页面：候选人姓名显示为脱敏格式（如"关**"），无法获取完整姓名
- AI 深度搜索页面（7.5 节）：候选人姓名显示完整（非脱敏），信息更丰富
- MCP Chrome 会 redact 包含 cookie/query string 的数据，显示 `[BLOCKED: Cookie/query string data]`
- 搜索结果页面的候选人信息通常在主页面文本内容中可直接获取，不受 iframe 和 redact 影响

### 7.3 推荐牛人 vs 深度搜索

- **推荐牛人**（`/web/chat/index`）：基于已发布职位的推荐，关键词固定不可自定义
- **深度搜索**（`/web/chat/search`）：可自定义搜索关键词，更灵活
- 按岗位要求搜索时，优先使用深度搜索

### 7.4 多标签页堆积

每次导航和点击都可能打开新标签页。如果不及时清理，会导致：
- 浏览器资源占用过高
- 后续操作变慢
- 难以定位正确的标签页

每次开始新的搜索任务前，清理多余的 Boss 直聘标签页（见第 6 节）。

### 7.5 AI 深度搜索（推荐优先使用）

Boss 直聘的 AI 深度搜索功能（`/web/chat/aiform`）会根据已发布的职位自动推荐候选人，并附带"推荐理由"。这比手动关键词搜索更高效。

**入口路径：**
1. 从企业端入口 `sao.zhipin.com` 进入招聘方界面
2. 左侧导航栏点击"深度搜索"
3. 页面 URL 变为 `/web/chat/aiform`
4. AI 会自动展示与已发布职位匹配的候选人列表

**优势：**
- 自动匹配已发布职位要求，无需手动输入关键词
- 每位候选人附带 AI 生成的推荐理由，便于快速评估
- 候选人姓名显示完整（非脱敏），信息更丰富

**适用场景：**
- 已在 Boss 直聘发布了招聘职位
- 搜索结果来自已发布职位的自动匹配

**数据提取：**
- 使用 `mcp__chrome__chrome_get_web_content` 获取 `textContent=true` 即可拿到全部候选人信息
- 每位候选人信息格式：`姓名 年龄 经验年限 学历 薪资期望 当前公司·职位 院校·专业 推荐理由`

### 7.6 招聘方入口

招聘任务统一从企业端入口进入，无需从求职者首页切换身份：
1. 使用 `mcp__chrome__chrome_navigate` 导航到 `https://sao.zhipin.com/`
2. 如果已登录，直接进入招聘方界面（左侧导航栏显示"推荐牛人"、"深度搜索"等）
3. 如果未登录，页面会重定向到登录页（见第 2 节）

**注意：** 不要从求职者首页 `www.zhipin.com` 点击"我要招聘"——该方式不稳定，且需要额外的身份检测步骤。

### 7.7 搜索结果页面刷新

使用 URL 直链搜索后，如果需要重新搜索不同的关键词：
- 直接导航到新的搜索 URL（`?keyword=新关键词`）
- 不需要在当前页面手动修改搜索词（iframe 问题会阻碍操作）

### 7.8 终端写入中文 JSON 的安全扫描误报

使用 `cat > file << 'HERMES_EOF'` 写入包含中文的 JSON 文件时，可能触发 "Confusable Unicode characters" 安全扫描误报（中文字符被误判为可混淆 Unicode）。

**解决方案：** 使用 `write_file` 工具替代 heredoc 写入含中文内容的文件。

### 7.9 简历详情的 WASM+Canvas 渲染（重要）

Boss 直聘的简历详情弹窗内容通过 WASM（WebAssembly）渲染到 `<canvas>` 元素上，不是常规的 DOM 文本。

**现象：**
- 简历弹窗内的 `<iframe>` body 中只有 `<div>`、`<canvas>`、`<script>` 三个标签
- `textContent` 返回几乎为空（仅有工具栏按钮文字）
- `mcp__chrome__chrome_get_web_content` 无法捕获弹窗内的简历文字内容
- `mcp__chrome__chrome_javascript` 访问简历 iframe 的 `body.textContent` 被 MCP redaction 阻止

**实际影响：**
- 无法通过程序化方式提取简历详情文字
- 无法获取工作经历详情、教育背景详情等完整信息
- 截图可以看到简历内容，但需要 OCR 或 AI 视觉识别才能提取文字

**简历截图保存方案（2026-05-26 更新）：**

截图直接保存为 PNG 文件，不再使用 AI 视觉提取文字。由 HR 通过候选人面板查看简历截图。

1. **正确的滚动元素**：必须滚动 `.resume-detail-wrap`（弹窗内 `.dialog-wrap.active .resume-detail-wrap`），而不是 iframe 的 contentWindow
   - 该元素：`scrollHeight ≈ 5594px`，`clientHeight ≈ 905px`
   - 最大 scrollTop = scrollHeight - clientHeight ≈ 4689

2. **完整捕获所需截图数**：约 5-7 张（视简历长度）
   - 推荐滚动位置：0、1000、2000、3000、4000、4689

3. **截图保存路径**：`.dsh/data/recruitment/resumes/{candidateId}/{序号}.png`
   - 序号从 1 开始，按滚动顺序递增
   - 保存前先创建目录：`mkdir -p .dsh/data/recruitment/resumes/{candidateId}`

4. **Turn 成本**：每张截图只需 2 个 MCP 调用（scroll + screenshot），6 张截图约 12 个 turn
   - 每个候选人总计约 10 turn（打开弹窗 + 截图 + 保存 + 关闭弹窗）
   - 150 turn 预算下可截图 ~6 位候选人

**推荐策略：**
- **批量筛选**：依赖列表页数据（4.1 节），信息已足够做初步评分
- **重点候选人**：对合格候选人（评分 >= 5）截图保存简历详情（每个候选人需 ~10 turn）
- **HR 确认**：通过候选人面板的"查看简历"按钮查看截图

## 8. 职位管理页面

### 入口

| 项目 | URL |
|------|-----|
| 职位管理 | `https://www.zhipin.com/web/chat/job/list` |

左侧导航栏中"职位管理"对应此页面。需要招聘方身份登录。

### 页面结构

职位管理页面内容在 iframe 中：
- iframe src: `/web/frame/job/list-new?jobversion=10024`
- 可通过 `iframe.contentDocument` 访问（2026-05-26 实测确认）

### 提取已发布岗位列表

**方式一：`mcp__chrome__chrome_get_web_content` 获取文本内容**

直接获取页面 textContent 即可拿到所有岗位信息，每页20个岗位。

**岗位信息格式（文本）：**
```
{岗位名称} {普|竞} {城市} {经验要求} {学历要求} {薪资} {工作类型} {看过我数} 看过我 {沟通过数} 沟通过 {感兴趣数} 感兴趣 {状态}
```

**状态说明：**
- `开放中`：岗位正在招聘
- `待开放`：岗位暂停招聘

**方式二：`mcp__chrome__chrome_javascript` 结构化提取**

```javascript
const iframe = document.querySelectorAll('iframe')[0];
const doc = iframe.contentDocument;

const allLis = doc.querySelectorAll('li');
const jobCards = Array.from(allLis).filter(li => {
  const t = li.textContent;
  return (t.includes('开放中') || t.includes('待开放')) && !t.includes('VIP');
});

// 每张卡片用正则解析岗位信息
// 普通岗位示例："AI Agent 工程师 普 佛山 1-3年 本科 9-12K 全职"
// 竞招岗位前面可能有"优惠"推广文字，需要跳过
const anchorMatch = text.match(/(?:^|\n)\s*([^\n]*?)\s+(竞|普)\s+(\S+)\s+(\S+)\s+(\S+)\s+([\d-]+K)\s+(全职|兼职)/);
```

### 筛选条件

- **只获取开放中的岗位**：过滤 `status === '开放中'`
- **分页**：共58个岗位，每页20个（可通过底部分页按钮翻页）
- **岗位匹配**：通过岗位名称（`name` 字段）与用户需求对比

### 分页遍历

iframe 内的分页按钮位于 iframe 文档底部。

```javascript
// 在 iframe 内获取分页按钮
const iframe = document.querySelectorAll('iframe')[0];
const doc = iframe.contentDocument;

// 查找分页区域（底部分页按钮）
// 方式一：通过文本查找下一页
const allLinks = doc.querySelectorAll('a');
const nextBtn = Array.from(allLinks).find(a => a.textContent.trim() === '下一页' || a.classList.contains('next'));
nextBtn?.click();

// 方式二：通过 class 查找（需浏览器实测确认具体 class）
// 翻页后等待 iframe 内容刷新（约 1-2 秒），然后重新提取
```

**分页流程：**
1. 提取当前页所有开放中岗位
2. 检查是否有下一页按钮（非 disabled 状态）
3. 点击下一页，等待 iframe 刷新
4. 重复直到无下一页

### 岗位ID提取

每个岗位 `<li>` 卡片可能携带 `data-jid` 或其他 data 属性作为岗位唯一标识。

```javascript
const iframe = document.querySelectorAll('iframe')[0];
const doc = iframe.contentDocument;
const allLis = doc.querySelectorAll('li');
const jobCards = Array.from(allLis).filter(li => {
  const t = li.textContent;
  return (t.includes('开放中') || t.includes('待开放')) && !t.includes('VIP');
});

// 提取岗位 ID（尝试 data 属性）
jobCards.forEach(card => {
  const dataAttrs = {};
  for (const attr of card.attributes) {
    if (attr.name.startsWith('data-')) {
      dataAttrs[attr.name] = attr.value;
    }
  }
  // dataAttrs 可能包含 data-jid 或类似字段
});
```

**注意：** 如果 `<li>` 上没有 data 属性，可通过岗位名称做唯一标识。岗位名称 + 城市 + 薪资 组合可作为去重键。

### 注意事项

- 竞招岗位（"竞"标记）前面有"优惠"推广文字，解析时需跳过
- 使用 `mcp__chrome__chrome_get_web_content` 的 textContent 是最简单可靠的提取方式
- iframe 与搜索页面共享同一访问方式（`iframe.contentDocument`）
- 分页按钮在 iframe 内部操作，需通过 `iframe.contentDocument` 访问
- 岗位ID提取方式需要浏览器实测确认（当前文档基于 2026-05-26 实测，岗位列表结构可能有变化）

### 同步注意事项

1. **只同步"开放中"的岗位**：过滤 `status === '开放中'`，跳过 `待开放`。
2. **岗位唯一标识**：优先使用 `data-jid` 属性，若无则用 `岗位名称 + 城市` 组合去重。
3. **结构化提取**：使用正则 `/(?:^|\n)\s*([^\n]*?)\s+(竞|普)\s+(\S+)\s+(\S+)\s+(\S+)\s+([\d-]+K)\s+(全职|兼职)/` 解析每行。
4. **大岗位量**：若账户有 50+ 岗位，分页遍历消耗 ~3-4 turn/页，需注意 turn 预算。

## 9. 推荐牛人页面

### 入口

| 项目 | URL |
|------|-----|
| 推荐牛人 | `https://www.zhipin.com/web/chat/recommend` |

左侧导航栏中"推荐牛人"对应此页面。

### 页面结构

推荐牛人页面内容在 iframe 中，可通过 `iframe.contentDocument` 访问。

**候选人卡片 DOM 结构：**
```
iframe
└── .recommend-wrap
    ├── .candidate-head（筛选区域：职位选择、薪资筛选）
    └── .candidate-recommend
        └── .card-list-wrap（Vue 组件）
            └── .card-list（UL）
                └── li（每位候选人）
                    └── .candidate-card-wrap（Vue 组件，含 geekInfo props）
                        ├── .card-inner（候选人信息）
                        │   ├── .name-wrap > .name（姓名）
                        │   └── .geek-desc（优势/自我介绍）
                        ├── .tooltip-wrap（匹配度标签）
                        └── .operate-side（打招呼按钮）
```

### 提取候选人数据

**使用 `mcp__chrome__chrome_get_web_content` 获取 textContent：**

每位候选人信息格式：
```
{期望薪资} {姓名} {活跃状态} {年龄} {经验年限} {学历} {求职状态} {关注状态} {城市} {期望职位}
优势 {详细自我介绍}
来自相似职位{相似职位名}
{工作经历}
{教育经历}
打招呼
```

**关键特点：**
- 候选人姓名完整显示（不脱敏）
- 自我介绍非常详细（200-500字）
- 包含工作经历和教育经历
- 每页约15位候选人

**使用 `mcp__chrome__chrome_javascript` 结构化提取：**

```javascript
const iframe = document.querySelectorAll('iframe')[0];
const doc = iframe.contentDocument;

const cardList = doc.querySelector('.card-list');
const cards = cardList.querySelectorAll(':scope > li');

// 获取每位候选人的 geekInfo
Array.from(cards).map(card => {
  const cardWrap = card.querySelector('.candidate-card-wrap');
  const vm = cardWrap.__vue__;
  return vm.$props.geekInfo;
});
```

### 打开简历详情

**重要：推荐牛人页面的简历弹窗在 iframe 内部（不是主页面）。**

打开简历的方法是调用 `cardList.__vue__.$parent.$parent.openResume(geekInfo)`：

```javascript
const iframe = document.querySelectorAll('iframe')[0];
const doc = iframe.contentDocument;

const cardList = doc.querySelector('.card-list');
const cards = cardList.querySelectorAll(':scope > li');
const targetCard = Array.from(cards).find(card =>
  card.textContent.includes('目标姓名')
);
const cardWrap = targetCard.querySelector('.candidate-card-wrap');
const cardVm = cardWrap.__vue__;
const geekInfo = cardVm.$props.geekInfo;

// 打开简历
const gparent = cardList.__vue__.$parent.$parent;
gparent.openResume(geekInfo);

// 简历弹窗在 iframe 内部的 .dialog-wrap.active 中
// 弹窗结构与搜索页面一致：.resume-detail-wrap + canvas 渲染
```

**关闭简历弹窗：**

```javascript
const iframe = document.querySelectorAll('iframe')[0];
const doc = iframe.contentDocument;
const closeBtn = doc.querySelector('.resume-custom-close');
closeBtn.click();
```

### 截图保存简历

**注意：推荐牛人渠道的简历是 HTML 渲染（非 Canvas）。但仍必须截图保存，HR 通过截图查看简历详情。**

截图方法：

1. 打开简历后，简历内容在 iframe 内部的 `.resume-item-content` 元素中（HTML 渲染，非 Canvas）
2. 滚动该元素进行截图，每张截图前滚动约 800px
3. 共需 5-7 张截图，覆盖完整简历内容
4. `mcp__chrome__chrome_screenshot` 默认保存到 Downloads 目录，必须用 `mv` 移动到项目目录 `.dsh/data/recruitment/resumes/{candidateId}/{序号}.png`
5. 创建目录：`mkdir -p .dsh/data/recruitment/resumes/{candidateId}`

### 注意事项

- 简历弹窗在 iframe 内部，不是主页面（与搜索页面不同！）
- 推荐牛人渠道的简历是 HTML 渲染（可提取文字），与搜索页面的 Canvas 渲染不同
- 关闭按钮是 `.resume-custom-close`，不是 `.boss-popup__close`
- `openResume` 是 `cardList.__vue__.$parent.$parent` 的方法，不是卡片组件的方法
- 候选人卡片数据比搜索页面丰富很多（完整姓名、详细自我介绍、工作/教育经历）
- 页面顶部有职位筛选下拉框，可按已发布职位筛选推荐结果

### 9.2 发送打招呼（一键招呼）

**用途：** 主动招聘场景下，向候选人发送默认招呼语。此操作在推荐牛人页面进行，是 Boss直聘打招呼的唯一方式。

**通用流程：**

| 步骤 | 操作 | 说明 |
|------|------|------|
| 1 | 导航到推荐牛人页面 | `mcp__chrome__chrome_navigate` → `https://www.zhipin.com/web/chat/recommend` |
| 2 | 等待 iframe 加载完成 | 页面内容在 iframe 中 |
| 3 | 通过 JS 定位候选人卡片 | 访问 `iframe.contentDocument`，搜索 `.candidate-card-wrap` |
| 4 | 点击"打招呼"按钮 | 选择器：`BUTTON.btn.btn-greet`，文本="打招呼" |
| 5 | 验证招呼已发送 | 按钮文本变为"继续沟通" |

**操作步骤详解：**

#### 步骤 1：导航到推荐牛人页面

```javascript
mcp__chrome__chrome_navigate → https://www.zhipin.com/web/chat/recommend
```

#### 步骤 2：访问 iframe 内容

推荐牛人页面候选人和打招呼按钮在 iframe 内部，通过 `contentDocument` 访问：

```javascript
const iframe = document.querySelector('iframe');
const doc = iframe.contentDocument;
```

#### 步骤 3：查找候选人卡片

候选人卡片 DOM 结构：
```
iframe
└── .recommend-wrap
    └── .candidate-recommend
        └── .card-list-wrap
            └── .card-list（UL，每位候选人一个 <li>）
                └── li
                    └── .candidate-card-wrap（Vue 组件）
```

查找目标候选人：

```javascript
const cards = doc.querySelectorAll('.candidate-card-wrap');
const target = Array.from(cards).find(card =>
  card.textContent.includes('候选人姓名')
);
```

#### 步骤 4：点击"打招呼"按钮

**打招呼按钮的 DOM 结构（从外到内）：**

```
.candidate-card-wrap
└── .operate-side（操作区域）
    └── .button-chat-wrap.button-chat
        └── .btn-doc（SPAN）
            └── .button-list（DIV）
                └── BUTTON.btn.btn-greet（文本="打招呼"）
```

**操作方式（通过 JS）：**

```javascript
const greetBtn = target.querySelector('.btn.btn-greet');
if (greetBtn) {
  greetBtn.click();
  // 按钮点击后，平台通过 API 发送默认招呼语
}
```

**执行结果：** 点击后按钮文本从"打招呼"变为"继续沟通"，表示招呼发送成功。

#### 步骤 5：验证发送结果

通过 `.btn.btn-greet` 是否还存在来判断：

```javascript
const btn = target.querySelector('.btn.btn-greet');
const isSent = btn === null; // null 表示已发送（按钮变成"继续沟通"）
```

#### 注意事项

- **不支持自定义招呼语：** 点击"打招呼"按钮后，Boss直聘发送的是平台默认招呼语（非自定义模板），与 recruits skill 的 `message-templates.md` 中定义的模板无关。
- **招呼发送后状态：** 已打招呼的候选人会出现在沟通页面（`/web/chat/index`）的对话列表中，消息状态为"[送达]"。
- **每人仅一次：** 同一候选人只能发送一次招呼，之后按钮变为"继续沟通"。
- **每日限额：** Boss直聘每日打招呼次数有限（企业 VIP 一般为 200 次/天），超出后按钮不可用。
- **iframe 访问限制：** 访问 `iframe` 的 `src` 等属性会被 MCP redaction 阻止（返回 `[BLOCKED: Cookie/query string data]`），但不影响 `contentDocument` 的 DOM 操作。
- **已沟通的候选人：** 已在沟通中的候选人卡片不显示"打招呼"按钮，显示的是"继续沟通"或"沟通中"文字。写代码时需注意区分，不要尝试点击不存在的按钮。
- **与 message-templates.md 的关系：** `recruitment-active` 子技能发送招呼后，应**在本地数据中将招呼消息内容记录为平台默认招呼语**（`"你好，我们最近有在招{position}，你可以看一下职位信息，如果有兴趣，期待你的回复"`），而非 message-templates.md 中的自定义模板。

#### 批量打招呼

需要对多名候选人打招呼时，串行执行步骤 3-5：

```javascript
const cards = doc.querySelectorAll('.candidate-card-wrap');
for (const card of cards) {
  const greetBtn = card.querySelector('.btn.btn-greet');
  if (!greetBtn) continue; // 跳过已打招呼的
  greetBtn.click();
  // 等待 1-2 秒让平台处理
  await new Promise(r => setTimeout(r, 1500));
}
```

## 10. 沟通页面

### 入口

| 项目 | URL |
|------|-----|
| 沟通页面 | `https://www.zhipin.com/web/chat/index` |

左侧导航栏中"沟通"对应此页面。未读消息数量显示在导航文字旁。

### 页面结构

**沟通页面不在 iframe 中**，所有 DOM 直接在主页面。这是与搜索/推荐页面最大的区别。

```
主页面
└── .chat-container-private
    ├── .chat-user（左侧：对话列表）
    │   ├── .chat-top-filter（筛选：职位分类）
    │   └── .user-container
    │       └── .user-list（对话列表容器，滚动加载）
    │           └── .geek-item-wrap（每位对话者）
    │               └── .geek-item（可点击，选中对话）
    │                   └── .geek-item-top（姓名 + 应聘岗位）
    └── .chat-conversation（右侧：对话详情）
        ├── 候选人基本信息（姓名、年龄、经验、学历）
        ├── 在线简历/附件简历按钮
        ├── 职位信息
        └── 对话消息内容
```

### 获取未读消息列表

**使用 `mcp__chrome__chrome_get_web_content` 获取文本内容：**

直接获取 textContent 即可拿到所有可见对话信息。

每位对话者格式：
```
{未读数} {时间} {姓名} {应聘岗位} {消息摘要}
```

**使用 `mcp__chrome__chrome_javascript` 提取对话列表：**

```javascript
const userList = document.querySelector('.user-list');
const items = userList.querySelectorAll('.geek-item');

Array.from(items).map(item => {
  const nameEl = item.querySelector('[class*="name"]');
  const jobTag = item.querySelector('[class*="job"], [class*="label"]');
  const badge = item.querySelector('[class*="badge"], [class*="unread"]');
  return {
    name: nameEl ? nameEl.textContent.trim() : '',
    job: jobTag ? jobTag.textContent.trim() : '',
    unread: badge ? parseInt(badge.textContent.trim()) || 0 : 0,
    text: item.textContent.trim()
  };
});
```

### 选中对话

点击 `.geek-item` 元素即可选中对话，右侧面板显示对话详情：

```javascript
const firstItem = document.querySelector('.geek-item');
firstItem.click();
```

选中后右侧 `.chat-conversation` 面板更新，显示：
- 候选人基本信息：姓名、活跃状态、年龄、经验、学历
- 工作经历摘要
- "在线简历"和"附件简历"按钮
- 对话消息内容

### 查看在线简历

**"在线简历"按钮选择器：`a.btn.resume-btn-online`**

点击后弹出简历详情弹窗（与搜索页面结构一致）：

```javascript
const resumeBtn = document.querySelector('.btn.resume-btn-online');
resumeBtn.click();
```

**简历弹窗在主页面**（`.dialog-wrap.active`），与搜索页面一致：
- DOM 结构：`.dialog-wrap.active > .boss-dialog__body > .lib-standard-resume > .resume-middle-wrap > .resume-center-side > .resume-detail-wrap`
- 简历内容通过 WASM+Canvas 渲染，无法提取文字
- 截图方法完全复用搜索页面的流程（参考 4.2 节和 7.9 节）

**关闭简历弹窗：**

```javascript
const dialog = document.querySelector('.dialog-wrap.active');
dialog.querySelector('.boss-popup__close')?.click();
```

### 注意事项

- 对话列表使用滚动加载（lazy loading），DOM 中只显示部分对话
- 未读消息数量显示在对话者姓名旁边的 badge 中
- `mcp__chrome__chrome_get_web_content` 的 textContent 可一次性获取所有可见对话
- 点击 `.geek-item` 直接在主页面操作（无 iframe 穿透问题）
- 在线简历弹窗也在主页面（不在 iframe 中），截图无额外复杂度
- 对话面板中的候选人信息足够做初步评估（姓名、年龄、经验、学历、工作经历）

### 发送消息（沟通中发送）

**用途：** 跟进消息（followUp）、自动回复（autoReply）等已有对话后的消息发送。

**注意：** 首次打招呼不使用此页面，而是在推荐牛人页面进行操作（见 9.2 节）。

**前提条件：** 已通过推荐牛人页面与候选人发起过对话（打招呼），该候选人的对话出现在左侧列表中。

**操作步骤：**

1. **选中对话**：点击左侧 `.geek-item`，右侧面板显示聊天窗口
2. **定位聊天输入框**：`#boss-chat-editor-input`（contenteditable `<div>`，类名 `boss-chat-editor-input`）
3. **填入消息文本**：
   - 使用 `mcp__chrome__chrome_javascript` 设置输入框内容：
   ```javascript
   const input = document.querySelector('#boss-chat-editor-input');
   input.textContent = '您好，感谢您的回复！我们会尽快给您反馈。';
   // 触发 React/Vue 的 input 事件，使发送按钮可点击
   input.dispatchEvent(new Event('input', { bubbles: true }));
   ```
4. **点击发送按钮**：`div.submit-content > div.submit`（文本="发送"）
   ```javascript
   document.querySelector('.submit-content .submit').click();
   ```
5. **确认发送完成**：消息出现在聊天历史中，输入框被清空

**注意事项：**
- 消息发送前确认当前聊天窗口确实是目标候选人（查看聊天顶部的姓名）
- 发送后验证消息是否出现在聊天历史中
- 输入框是 contenteditable div，不是 textarea，设置内容后必须触发 `input` 事件
- 发送按钮是一个 `<div>` 元素（不是 `<button>`），选择器为 `.submit-content .submit`
- 首次打招呼不要走此流程，请使用推荐牛人页的一键招呼（9.2 节）

