---
website: zhilian
name: 智联招聘
lastVerified: 2026-06-11
---

# 智联招聘操作手册

本文档是 AI agent 在智联招聘上执行招聘操作的完整步骤指南。严格按照各节步骤执行，不要跳过任何步骤。

## 1. 入口

| 项目 | URL |
|------|-----|
| **企业端登录** | `https://passport.zhaopin.com/org/login` |
| **企业端首页** | `https://rd5.zhaopin.com/` |
| **应用页面（推荐/搜索/IM）** | `https://rd6.zhaopin.com/` |
| 求职者首页 | `https://www.zhaopin.com/` |

**侧边导航菜单项：**

| 菜单 | URL | 说明 |
|------|-----|------|
| 职位 | `/app/job` | 管理招聘职位 |
| 推荐 | `/app/recommend` | 系统推荐候选人 |
| 搜索 | `/app/search` | 主动搜索候选人 |
| 聊天 | `/app/im` | IM即时沟通 |
| 互动 | `/app/potential` | 潜力人才 |
| 人才管理 | `/app/candidate` | 候选人管理 |
| 道具 | `/app/commercial` | 付费道具 |
| 企业管理 | `javascript:void(0)` | 企业设置 |
| 更多 | `javascript:void(0)` | 更多功能 |
| 个人中心 | `/app/personal` | 个人设置 |

**说明：** 招聘任务统一从企业端登录页进入。登录成功后跳转到企业端首页 `rd5.zhaopin.com`，招聘操作主要在 `rd6.zhaopin.com` 上进行。未登录时停留在登录页。

## 2. 登录检测

**操作步骤：**

1. 导航到 `https://rd6.zhaopin.com/app/search`
2. 等待页面加载（最多 5 秒）
3. 检查 URL 和页面标题

**判断规则：**

| 状态 | URL | 页面标题 |
|------|-----|----------|
| **已登录** | `rd6.zhaopin.com/app/search` | `智联招聘网-搜索人才` |
| **未登录** | 跳转到 `passport.zhaopin.com` | 非智联招聘页面 |

**登录后的页面特征：**

- 左侧有 `.app-menu-item` 侧边导航栏
- 顶部有职位选择器 `.app-job-selector` 和搜索框
- 页面底部有 "资质公示" "法律协议" 等链接
- 底部有专属顾问信息（如 "吴豆豆 您的专属顾问"）
- 侧边导航的聊天菜单有未读数显示：`.app-im-unread`

## 3. 搜索候选人

### 搜索页面结构

搜索页面 URL：`https://rd6.zhaopin.com/app/search`

**关键选择器：**

| 元素 | 选择器 | 说明 |
|------|--------|------|
| 城市选择 | `.keyword-panel-city__label-text` | 显示当前城市，如 "佛山" |
| 职位选择器 | `.keyword-panel-job-selector` | 下拉选择要招聘的职位 |
| 搜索输入框 | `.keyword-input-tag-item-input__input` | 输入关键词 |
| 搜索按钮 | `.keyword-input-tag__btn` | 按钮，文本为 "搜 索" |
| 高级搜索 | `.advanced-search-button` | 链接，文本为 "使用高级搜索" |

### 搜索操作步骤

1. **选择城市**：点击 `.keyword-panel-city__label-text` 修改搜索城市
2. **选择职位**：点击 `.keyword-panel-job-selector` 下拉选择要招聘的职位（重要：需先选择职位才能精确匹配）
3. **输入关键词**：在 `.keyword-input-tag-item-input__input` 中输入搜索关键词（如 "前端工程师"）
4. **设置筛选条件**（可选）
5. **点击搜索**：点击 `.keyword-input-tag__btn` 按钮

**注意：** 搜索输入框的值需要通过 React 兼容方式设置：
```javascript
const input = document.querySelector('.keyword-input-tag-item-input__input');
const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
nativeInputValueSetter.call(input, '搜索关键词');
input.dispatchEvent(new Event('input', { bubbles: true }));
input.dispatchEvent(new Event('change', { bubbles: true }));
```

### 筛选条件

**学历要求** (`.search-education-new`)：
- 选项：不限 / 大专及以上 / 本科及以上 / 硕士及以上 / 自定义

**年龄要求** (`.search-filter-age` 或相关区域)：
- 选项：20-25 / 25-30 / 30-35 / 35-40 / 40以上 / 自定义

**经验要求**：
- 选项：无经验 / 在校应届生 / 26年毕业 / 27年毕业 / 1-3年 / 3-5年 / 5-10年 / 自定义

**院校要求**：
- 选项：不限 / 统招 / 985 / 211 / 双一流 / 海外院校

**其他筛选** (在 `.search-filter__other` 区域)：
- 活跃时间（默认"近6个月"）
- 性别要求
- 求职状态
- 现居住地
- 期望月薪
- 期望职位
- 从事职位
- 从事行业
- 期望行业
- 更多筛选

**排序选项** (顶部工具栏)：
- 综合排序 / 活跃优先 / 匹配优先 / 距离优先
- 勾选：未看过 / 未聊过 / 近一段工作相关 / 其他过滤条件

**聊天限额显示**：
- `.search-result__chat-limit` 区域：显示 "今日畅聊剩：聊天200次 电话沟通5次"

### 推荐方式

推荐页面 URL：`https://rd6.zhaopin.com/app/recommend?jobNumber={jobNumber}&tab=recommend#sortType=recommend`

推荐页面结构与搜索页面类似，候选人卡片使用 `.recommend-item` / `.recommend-resume-item` 类名。

**推荐页标签：**
- 推荐 (`.talent-fresh-tabs__item--active`)
- 最新
- 附近人才

### 搜索结果验证

- 搜索后 URL 会变为含参数的 URL（关键词等参数在 hash 中）
- 结果区域出现 `.search-resume-item-wrap` 卡片列表
- 如果没有结果，显示空状态提示

## 4. 提取候选人数据

### 从列表页提取基本信息

候选人卡片选择器：`.search-resume-item-wrap`（搜索页）或 `.recommend-item`（推荐页）

每个卡片内部结构 `.search-resume-item`：

| 字段 | 选择器/类名 | 示例值 | 说明 |
|------|------------|--------|------|
| 姓名 | `.talent-basic-info__name--inner` | "盘先生" | 可能是 "X先生"/"X女士" |
| 活跃状态 | `.global-active-tag` | "2小时前浏览过职位" | 或 "新注册" |
| 年龄 | `.age-label` | "33岁" | |
| 经验年限 | `.work-years-label` | "11年" | |
| 学历 | `.education-label` | "大专" | 大专/本科/硕士/博士等 |
| 求职状态 | `.career-status-label` | "离职-正在找工作" | |
| 期望城市 | `.desired-city` | "深圳" | |
| 期望职位 | `.desired-job-type` | "前端开发" | 推荐页可见 |
| 期望薪资 | `.desired-salary` | "1万-1.5万" | |
| 技能标签 | `.km-tag--outlined` | 多个标签 | 如 Vue, JavaScript 等 |
| 当前/最近公司 | `.talent-experience__name` (第一个) | "创动科技" | 工作经历中的公司名 |
| 最近职位 | `.new-highlight__normal` (第一个) | "开发工程师" | |
| 院校 | `.is-card-edu-exp` 或教育区 `.mutil-line-ellipsis` | "桂林航天工业学院" | |
| 专业 | `.major-name-exp` | "电子信息工程" | |

**提取全部候选人数据的 JavaScript 代码：**
```javascript
const cards = document.querySelectorAll('.search-resume-item-wrap');
const candidates = Array.from(cards).map(card => ({
  name: card.querySelector('.talent-basic-info__name--inner')?.textContent?.trim(),
  activity: card.querySelector('.global-active-tag')?.textContent?.trim(),
  age: card.querySelector('.age-label')?.textContent?.trim(),
  experience: card.querySelector('.work-years-label')?.textContent?.trim(),
  education: card.querySelector('.education-label')?.textContent?.trim(),
  careerStatus: card.querySelector('.career-status-label')?.textContent?.trim(),
  desiredCity: card.querySelector('.desired-city')?.textContent?.trim(),
  desiredSalary: card.querySelector('.desired-salary')?.textContent?.trim(),
  skills: Array.from(card.querySelectorAll('.km-tag--outlined')).map(t => t.textContent?.trim()),
  companies: Array.from(card.querySelectorAll('.talent-experience__name')).map(c => c.textContent?.trim()),
  titles: Array.from(card.querySelectorAll('.new-highlight__normal')).map(t => t.textContent?.trim()),
}));
```

### 操作按钮（每张卡片）

| 按钮 | 选择器 | 说明 |
|------|--------|------|
| 打电话 | `.resume-btn-small__text` (包含"打电话") | 需要消耗电话额度 |
| 打招呼 | `.resume-btn-small__text` (包含"打招呼") | 大屏幕显示为 `.large-screen-btn` |

### 打开候选人详情

1. **点击候选人姓名** `.talent-basic-info__name--inner` 打开详情面板
2. 详情以**右侧弹出面板**形式展示（非新标签页）
3. URL 变为 `/app/search?resumeNumber={resumeNumber}`
4. 详情面板结构：
   - 容器：`.new-shortcut-resume--wrapper` > `.resume-detail-wrap`
   - 详情内容：`.resume-detail.new-resume-detail`
   - 侧边栏：`.new-resume-sidebar`
   - 关闭按钮：`.new-shortcut-resume__close`

5. 详情面板内的操作按钮：
   - 打电话：`button` (包含"打电话"文本)
   - 打招呼：`button` (包含"打招呼"文本)
   - 收藏：`.resume-button` (文本"收藏")
   - 转给同事：`.operate-btn-item` (文本"转给同事")
   - 不合适：`.negative-feedback-wrapper` (文本"不合适")

### 关闭候选人详情

- 点击关闭按钮：`.new-shortcut-resume__close`
- URL 参数 `resumeNumber` 会被移除，回到搜索结果列表

## 5. 加载更多

**分页方式：按钮分页**

分页组件选择器：`.search-result__pagination.km-pagination`

**分页结构：**
- 每页大小选择器：`.km-pagination__size-changer`（下拉选择每页显示数量）
- 页码按钮：`.km-pagination__pager`
  - 当前页：`.km-pagination__pager--current`
  - 上一页箭头：`.km-pagination__pager--arrow` (含 `sati-angle-left` 图标)
  - 下一页：普通 `.km-pagination__pager` (含 `sati-angle-right` 图标)
- 跳转到指定页：`.km-pagination__jumper`（"前往页"输入框）

**每页默认显示 20 条候选人记录。**

**翻页操作：**
```javascript
// 点击下一页
const nextBtn = document.querySelector('.km-pagination__pager--arrow:not([disabled])');
// 或点击特定页码
const pageBtn = document.querySelectorAll('.km-pagination__pager')[2]; // 第3页
```

## 6. 标签页管理

智联招聘导航过程中可能产生多个标签页。每次开始新搜索前：

1. 使用 `get_windows_and_tabs` 获取所有标签页列表
2. 识别智联招聘相关的多余标签页（URL 包含 `rd6.zhaopin.com` 或 `rd5.zhaopin.com`）
3. 关闭不需要的标签页，只保留 1 个智联招聘标签页

**建议：**
- 点击候选人详情**不会**打开新标签页（内联面板展示）
- 但推荐页可能被打开为新标签页
- 操作候选人详情时注意检查是否打开了新标签页，及时关闭

## 7. 已知陷阱

1. **搜索输入框** 是 React 受控组件，直接设置 `.value` 不会触发搜索。必须使用 `nativeInputValueSetter` + `dispatchEvent` 方式。
2. **新手指引弹窗**：首次访问搜索页可能出现 "搜索功能使用介绍" 新手引导弹窗，点击 "全部跳过" 按钮关闭。
3. **S-dialog 弹窗**：页面上可能存在 `.s-dialog` 弹窗（如确认对话框），注意区分这是系统弹窗还是候选人详情面板。
4. **聊天额度限制**：每日聊天 200 次，电话 5 次。额度用尽后无法继续操作。
5. **推荐页 URL 含 jobNumber 参数**：需要指定具体的职位编号才能查看推荐候选人。
6. **候选人姓名脱敏**：列表页只显示 "X先生"/"X女士"，不显示全名。
7. **侧边栏聊天未读数**：菜单中的 "聊天44" 表示有 44 条未读消息，数字会变化。
8. **IM 页面的 s-dialog**：IM 页面上可能存在关闭通知确认弹窗 `.im-close-notification-confirm-modal`，需注意处理。

## 8. 沟通页面 (IM/聊天)

### 页面结构

IM 页面 URL：`https://rd6.zhaopin.com/app/im`

页面标题：`智联招聘网-互动`

页面采用三栏布局：
1. **左侧栏**：职位选择器 + 对话列表
2. **中间栏**：聊天消息区
3. **右侧栏**：候选人详情（可选）

### 标签筛选栏

顶部标签栏用于过滤对话类型：

| 标签 | 说明 |
|------|------|
| 全部 | 所有对话 |
| 新招呼 | 候选人主动打招呼（重要） |
| 我发起对方未回复 | HR 发起但候选人未回复 |
| 沟通中 | 正在沟通 |
| 已约面 | 已安排面试 |
| 不合适 | 标记为不合适 |
| 收藏 | 已收藏候选人 |
| 已获取电话 | 已获取联系方式 |
| 已获取微信 | 已获取微信号 |

**其他操作：**
- 排序管理：`.im-custom-filter` 中有排序管理按钮
- 职位筛选：`.app-job-selector` 可按职位过滤对话

### 对话列表

对话列表容器：`.im-session-list`

每个对话项：`.im-session-item.km-list__item`

**对话项数据字段：**

| 字段 | 选择器 | 说明 |
|------|--------|------|
| 候选人姓名 | `.im-session-item` 内的第一个文本节点 | "潘女士" |
| 职位名称 | 对话项内的职位文本 | "数据处理专员（Excel 方向）" |
| 最新消息 | 对话项内的消息文本 | 最新一条消息内容 |
| 时间 | 对话项内的时间文本 | "10:16" |
| 未读数 | `.im-session-item__unread` | 数字，如 "1"、"3" |
| 在线状态 | `.im-online-badge` | 在线标记 |
| 头像 | `.km-image` (img 标签) | 候选人头像 |

**新招呼入口：** `.greeting-new-entry` — 快速处理新招呼

### 打开对话

点击 `.im-session-item` 即可打开与该候选人的聊天窗口。

打开后 URL 变为：`/app/im?sessionId={sessionId}`

### 聊天窗口结构

聊天区域：`.im-session-detail`

**头部信息：**
- 头部：`.im-session-detail__header.km-header`
- 显示候选人姓名、备注设置、已选计数

**消息区域：**
- 消息列表在 `.im-session-detail__main-inner` 内
- 每条消息：`.im-message`
- 消息内容框：`.im-message__custom--box`

**底部操作栏（发送区）：**
- 发送区容器：`.im-sender.im-sender--in-three`
- 文本输入框：`textarea.km-input__original.is-textarea`
  - placeholder: "从这里开启对话..."
- 发送按钮：包含 "发送" 文本的 `.km-button--primary` 按钮
- 常用语按钮：`.im-module-send-changyongyu` — 快速发送常用语
- 操作栏按钮：
  - 打电话：`.session-new-action` (文本 "打电话")
  - 换微信：操作栏内
  - 要附件简历：操作栏内
  - 约面试：操作栏内
  - 不合适：`.session-new-action--right` (文本 "不合适")



### 获取电话号码

**入口：** 聊天页面右侧面板或底部操作栏中有"打电话"/"查看电话"按钮。

**操作步骤：**

1. 点击"打电话"或"查看电话"按钮
2. 等待弹窗或号码展示
3. 提取手机号（正则匹配 1[3-9] 开头的 11 位数字）

**JavaScript 提取：**
```javascript
// 点击打电话按钮
const callBtn = Array.from(document.querySelectorAll('button, a'))
  .find(el => /打电话|查看电话/.test(el.textContent));
if (callBtn) callBtn.click();
// 等待后从页面提取手机号
setTimeout(() => {
  const match = document.body.innerText.match(/1[3-9][0-9]{9}/);
  return match ? match[0] : null;
}, 1000);
```

**注意事项：**
- 每日电话查看有 5 次限制
- 号码可能先脱敏展示，需点击后查看完整号码
- 额度用尽时跳过电话采集

## 9. 发送消息

发送消息有两种场景：(A) 从搜索页面第一次打招呼，(B) 从IM页面回复已有对话。

---

### 场景A：从搜索页第一次打招呼（首次联系候选人）

**用途：** 新候选人首次联系（greeting）。智联招聘的"打招呼"按钮发送的是平台默认招呼语，无需自定义模板。

#### 操作步骤

1. **搜索候选人**：在搜索页面（`/app/search`）搜索关键词找到候选人
2. **点击"打招呼"按钮**：在每个候选人卡片底部找到"打招呼"按钮并点击
3. **选择沟通职位**：弹出"选择沟通职位"对话框，选择对应的岗位
4. **点击"确定"**：平台自动发送默认招呼语，候选人出现在IM聊天列表

#### 完整 JavaScript 代码

```javascript
// ===== 第一步：在搜索结果中找到目标候选人并点击"打招呼" =====

// 候选人卡片选择器：.search-resume-item-wrap
// "打招呼"按钮：button.large-screen-btn.km-button--primary.km-button--filled（文本="打招呼"）

const cards = document.querySelectorAll('.search-resume-item-wrap');
const targetCard = Array.from(cards).find(card =>
  card.textContent.includes('候选人姓名关键词')
);

// 点击"打招呼"按钮
const greetBtn = Array.from(targetCard.querySelectorAll('button'))
  .find(b => b.textContent?.trim() === '打招呼');
greetBtn.click();

// 等待弹窗出现（约 500ms）
await new Promise(r => setTimeout(r, 1000));


// ===== 第二步：在"选择沟通职位"对话框中选择岗位 =====

// 打开岗位下拉选择器
const select = document.querySelector('.jsn-job-selector__input');
const vk = Object.keys(select).find(k => k.startsWith('__vue'));
select[vk].handleControlClick();
await new Promise(r => setTimeout(r, 500));

// 从下拉列表中选择匹配的岗位
// 下拉选项：a.jsn-job-selector__option.km-option
const options = document.querySelectorAll('.jsn-job-selector__option.km-option');
const targetOption = Array.from(options).find(opt =>
  opt.textContent.includes('岗位名称')
);
targetOption.click();
await new Promise(r => setTimeout(r, 500));


// ===== 第三步：点击"确定"按钮发送打招呼消息 =====

const modal = document.querySelector('.resume-buttons-chat');
const confirmBtn = Array.from(modal.querySelectorAll('button'))
  .find(b => b.textContent?.trim() === '确定');
confirmBtn.click();

// 发送完成后弹窗关闭，系统自动发送默认招呼语
```

#### 注意事项
- 点击"确定"后平台自动发送默认招呼语，**无法自定义消息内容**（如需发送自定义内容，在消息发送后到IM页面补充）
- 打招呼后候选人会出现在 IM 的沟通列表中
- 每次打招呼消耗 1 次聊天额度（每日 200 次）
- 无需先从message-templates.md读取模板（平台自动发送）

---

### 场景B：从IM页面发送消息（已有对话后）

**用途：** 跟进消息（followUp）、自动回复（autoReply）、自定义消息。

#### 操作步骤

1. **导航到 IM 页面**：`https://rd6.zhaopin.com/app/im`
2. **选择对话**：点击左侧 `.im-session-item` 中的目标候选人
3. **输入消息**：在 `textarea.km-input__original.is-textarea` 中输入消息内容
4. **发送**：点击"发送"按钮

#### JavaScript 代码

```javascript
// 输入消息
const textarea = document.querySelector('.im-sender--in-three textarea.km-input__original');
if (textarea) {
  textarea.focus();
  const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
  nativeSetter.call(textarea, '您的消息内容');
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
}

// 点击发送（2026-06-11 已验证选择器有效）
const sendBtn = Array.from(document.querySelectorAll('.im-sender--in-three .km-button'))
  .find(b => b.textContent?.trim() === '发送');
sendBtn?.click();
```

#### 选择器参考（2026-06-11 实测确认）

| 元素 | 选择器 | 说明 |
|------|--------|------|
| 聊天输入框 | `.im-sender--in-three textarea.km-input__original` | placeholder="从这里开启对话..." |
| 发送按钮 | `.im-sender--in-three .km-button` 文本"发送" | `button.km-button--primary.km-button--filled` |
| 常用语按钮 | `.im-module-send-changyongyu` | 快速选择常用语 |
| chat footer | `.im-session-detail__footer.km-footer` | 底部操作栏容器 |

### 使用常用语

1. 点击常用语按钮：`.im-module-send-changyongyu`
2. 从弹出的常用语列表中选择一条
3. 常用语会自动填入输入框并发送

### 注意事项

- 发送消息会消耗每日聊天额度（200次/天）
- 发送前确认当前聊天窗口是目标候选人（检查对话头部信息）
- 发送后验证消息是否出现在聊天历史中

## 10. 职位管理页面

### 入口

| 项目 | URL |
|------|-----|
| 职位管理 | `https://rd6.zhaopin.com/app/job` |

左侧导航栏中"职位"对应此页面。需要招聘方身份登录。

### 页面标题

`智联招聘网-职位中心`

### 状态筛选标签

顶部有状态筛选标签，通过 `<span>` 文本内容区分：

| 标签文本 | 说明 | 父元素 class |
|----------|------|-------------|
| 在线中 · {N} | 当前在招岗位 | `.is-active` |
| 未上线 · {N} | 已暂停岗位 | （无特殊 class） |
| 审核中 | 审核中的岗位 | |
| 未过审 | 审核未通过的岗位 | |

**筛选标签的父元素** 是 `<span>` 标签，点击其父元素可切换标签。

### 岗位列表提取

**方式一：`mcp__chrome__chrome_get_web_content` 获取文本内容**

直接获取页面 textContent 即可拿到所有岗位信息。

每位岗位信息格式（文本）：
```
{岗位名称} [热门职位] {薪资范围} {经验要求} {城市-区域} {新招呼数} 新招呼 {发布者} {发布时间} ({下线倒计时}) 协作 分享 修改 下线 复制
```

**方式二：`mcp__chrome__chrome_javascript` 结构化提取（推荐）**

岗位卡片使用 Vue 组件，数据存储在父组件的 `$data.displayList` 数组中。

```javascript
// 通过第一个 .job-item 的 Vue 实例访问父组件数据
const jobItems = document.querySelectorAll('.job-item');
const vueKey = Object.keys(jobItems[0]).find(k => k.startsWith('__vue'));
const vm = jobItems[0][vueKey];
const displayList = vm.$parent.$data.displayList;

const jobs = displayList.map(job => ({
  compoundJobId: job.compoundJobId,     // 岗位唯一ID（数字）
  jobTitle: job.jobTitle,               // 岗位名称
  salaryRangeShort: job.salaryRangeShort, // 简短薪资（如"5千-7千"）
  salaryRange: job.salaryRange,          // 完整薪资（如"5001-7000元"）
  minSalary: job.minSalary,              // 最低月薪（数字）
  maxSalary: job.maxSalary,              // 最高月薪（数字）
  minWorkTime: job.minWorkTime,          // 经验要求（如"1-3年"）
  educationLevel: job.educationLevel,    // 学历要求（如"大专"）
  employmentType: job.employmentType,    // 工作类型（如"全职"）
  city: job.citiesStr,                   // 城市（如"佛山"）
  district: job.districtLabel,           // 区域（如"顺德区"）
  state: job.state,                      // 状态码（"RELEASED"=已上线）
  stateLabel: job.stateLabel,            // 状态标签（如"已上线"）
  jobTypeName: job.jobTypeName,          // 职位类别（如"数据运营"）
  quantity: job.quantity,                 // 招聘人数
  isHotJob: job.isHotJob,                // 是否热门职位
  remainingOnlineTime: job.remainingOnlineTimeContent, // 下线倒计时
  jobDescription: job.jobDescription,    // 岗位描述HTML
  endDays: job.endDays,                  // 剩余天数
}));
```

**关键字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| `compoundJobId` | number | 岗位唯一标识，用于 `platformJobIds.zhilian` |
| `state` | string | `"RELEASED"` = 已上线/在线中，其他值待确认 |
| `stateLabel` | string | 中文状态，如 "已上线" |
| `jobDescription` | string | 岗位描述的 HTML 格式内容 |
| `jobNumber` | string | 平台岗位编号（可能被安全过滤，建议用 `compoundJobId`） |

### 岗位卡片 DOM 结构

```
.job-item
├── .job-item__main
│   ├── .job-item__main--left
│   │   ├── .job-item__title
│   │   │   └── a.job-item__title--jobname  → 岗位名称
│   │   └── div                              → 薪资 经验 城市
│   └── .job-item__main--right               → 操作按钮（群发邀约等）
├── .job-item__action（或同级元素）
│   ├── 头像 + 发布者名称
│   ├── 发布时间 + 下线倒计时
│   └── 操作链接：协作 | 分享 | 修改 | 下线 | 复制
└── .job-item--right（辅助区域）
```

### 岗位操作链接

每个岗位卡片底部有操作链接（`<a>` 标签，无 href，Vue 路由点击事件）：

| 操作 | 文本 | 说明 |
|------|------|------|
| 协作 | "协作" | 协作编辑 |
| 分享 | "分享" | 分享岗位链接 |
| 修改 | "修改" | 编辑岗位信息 |
| 下线 | "下线" | 暂停岗位 |
| 复制 | "复制" | 复制发布新岗位 |

**修改岗位**：点击"修改"链接后跳转到岗位编辑页面（Vue 路由），URL 变为 `/app/job/modify?jobNumber={jobNumber}` 或类似路径。

### 分页

分页组件选择器：`.job-pagination`

**分页结构（`km-pagination` 组件）：**

| 元素 | 选择器 | 说明 |
|------|--------|------|
| 总数 | `.km-pagination__total` | 显示 "共 {N} 条" |
| 每页数量 | `.km-pagination__size-changer` | 下拉选择 |
| 页码 | `.km-pagination__pager` | 页码按钮 |
| 当前页 | `.km-pagination__pager--current` | 高亮当前页 |
| 上一页 | `.km-pagination__pager--arrow` (含 `sati-angle-left`) | 可能有 `disabled` 属性 |
| 下一页 | `.km-pagination__pager--arrow` (含 `sati-angle-right`) | 可能有 `disabled` 属性 |
| 跳转 | `.km-pagination__jumper` | "前往页" 输入框 |

**翻页操作：**
```javascript
// 点击下一页（确保不是 disabled 状态）
const nextArrows = document.querySelectorAll('.km-pagination__pager--arrow');
const nextBtn = Array.from(nextArrows).find(a => a.querySelector('.sati-angle-right') && !a.disabled);
nextBtn?.click();
```

### 筛选与搜索

| 元素 | 选择器 | 说明 |
|------|--------|------|
| 职位类型筛选 | `.job-type-select` | "全部职位" 下拉 |
| 搜索框 | `input[placeholder="输入职位名称/工作城市"]` | 文字搜索 |
| 可上线数 | `.job-quota-info` 或含"可上线职位数"文本 | 显示剩余可发布数 |

### 筛选状态说明

| 状态码 (`state`) | 中文标签 (`stateLabel`) | 说明 |
|------------------|------------------------|------|
| `"RELEASED"` | "已上线" | 岗位在线，正在招聘 |
| 其他值 | 待确认 | 需实际探索补充 |

### 同步注意事项

1. **只同步 `state === "RELEASED"` 的岗位**：点击"在线中"标签查看在线岗位，从 Vue 数据过滤 `state === "RELEASED"`。
2. **使用 `compoundJobId` 作为岗位唯一标识**：存入 `platformJobIds.zhilian`。
3. **岗位描述**：`jobDescription` 字段含 HTML 格式的完整岗位职责和任职要求，可用于生成 `requirements`。
4. **岗位编辑**：点击"修改"链接可进入编辑页面，用于"更新网站岗位信息"场景。

## 11. 发布新岗位

### 入口

| 项目 | URL / 操作 |
|------|------------|
| **直接导航**（推荐） | `https://rd6.zhaopin.com/job/publish?from=jobmanage_jobpublish&entrance_name=JOB_MANAGE_CENTER_JOB_PUBLISH` |
| **发布按钮** | 职位管理页面（`/app/job`）顶部 `.job-status-bar__publish` 按钮（⚠️ 程序点击无法触发跳转，需用户手动点击或用直接导航） |
| **复制发布** | 点击已有岗位的"复制"操作链接，基于现有岗位创建新岗位 |

### 页面标题

`智联招聘网-职位发布`

### 页面结构

页面分为两个主要区域：
1. **左侧导航**：职位管理链接（`/app/job?from=publish`）
2. **右侧表单**：岗位信息填写区域

### 表单字段

#### 1. 工作性质（必填）

4 个单选按钮：

| 选项 | class |
|------|-------|
| 社招全职 | 默认选中 |
| 应届校园招聘 | |
| 实习生招聘 | |
| 兼职招聘 | |

#### 2. 职位名称（必填）

| 属性 | 值 |
|------|-----|
| 选择器 | `input.s-input__inner`（第一个） |
| placeholder | "请输入" |
| 说明 | 最多 60 字符 |

#### 3. 职位描述（必填）

| 属性 | 值 |
|------|-----|
| 选择器 | `.jqte_editor` |
| 类型 | `contenteditable` 富文本编辑器（jQuery TE） |
| 最大长度 | 10000 字符 |

**填入方式：**
```javascript
const editor = document.querySelector('.jqte_editor');
editor.innerHTML = '<p>岗位职责：...</p><p>任职要求：...</p>';
editor.dispatchEvent(new Event('input', { bubbles: true }));
editor.dispatchEvent(new Event('change', { bubbles: true }));
```

#### 4. 职位类别（必填）

下拉选择，输入岗位名称后系统会自动推荐匹配的职位类别。

#### 5. 学历 + 经验（必填）

**UI 结构：** 两个 `km-select` 下拉组件并排（`.km-select`），中间用 `.select-division` 分隔符分开。

**⚠️ 下拉组件机制（重要）：**
- 下拉面板是 **teleport 到 body** 的 `.km-popover.km-select__dropdown-wrapper` 元素
- 面板内容复用同一个 DOM 节点，切换下拉时更新内容
- **程序点击 `km-select` 无法可靠触发下拉展开**
- 推荐使用 **Vue 数据直接赋值** 方式设置（见下方）

**学历选项（`eductionList`，共 9 项）：**

| 显示文本 | Vue value（`job.education`） | ⚠️ 注意 |
|----------|------------------------------|-----------|
| 不限 | -1 | |
| 初中及以下 | 9 | |
| 高中 | 7 | |
| 中专/中技 | 12 | |
| 大专 | 5 | **不是4** |
| 本科 | 4 | **不是5** |
| 硕士 | 3 | |
| MBA/EMBA | 10 | |
| 博士 | 1 | |

> ⚠️ **value 不连续**，不能用简单的数字序号推断。必须从 `eductionList` 数组中查找目标 label 对应的 value（`item[0]`），或通过对象格式 `{value, label}` 访问。

**经验选项（`workExperienceList`，共 6 项，对象格式）：**

| 显示文本 | Vue value（`job.workAge`） |
|----------|------------------------------|
| 经验不限 | -1 |
| 1年以下 | 1 |
| 1-3年 | 103 |
| 3-5年 | 305 |
| 5-10年 | 510 |
| 10年以上 | 1099 |

**经验选项（`workExperienceList`，共 6 项）：**

| 显示文本 | Vue value（`job.workAge`） |
|----------|----------------------------|
| 经验不限 | -1 |
| 1年以下 | 1 |
| 1-3年 | 103 |
| 3-5年 | 305 |
| 5-10年 | 510 |
| 10年以上 | 1099 |

#### 6. 薪资范围（必填）

**UI 结构：** 两个 `km-select` 下拉并排（最低月薪 | 最高月薪），共用 teleport 下拉面板。

| 字段 | Vue 属性 | 说明 |
|------|----------|------|
| 最低月薪 | `job.salaryUnitMin` | 数字，如 5000 |
| 最高月薪 | `job.salaryUnitMax` | 数字，如 8000 |
| 薪资月数 | `job.salaryMonths` | 默认 12 |

#### 7. 职位关键词（必填）

**⚠️ 不填写关键词会导致提交失败！** 点击"发布"按钮时会弹出关键词选择弹窗，阻止提交。

**UI 区域：**
- 选择器：`.job-skill` 或 `.modify-job-skill`
- 未填写时显示 `"请选择职位关键词"` 红色校验提示
- 已填写后展示已选关键词标签

**打开关键词弹窗：**

| 方法 | 操作 |
|------|------|
| **方法 1：Vue 方法**（推荐） | `mainVm.openModifySkill()` — 打开关键词选择弹窗 |
| **方法 2：UI 点击** | 点击 `.modify-job-skill button`（"去完善"按钮） |

**弹窗结构：**

弹窗 class：`.s-job-keyword-industry__dialog--theme-azure-gradient`

弹窗有两种变体，根据岗位类别不同展示不同版本：

**变体 A：无限制版（`.s-checkbutton-drilldown-multi`）**
```
.s-checkbutton-drilldown-multi
├── .s-checkbutton-drilldown-multi__list (UL)
│   ├── .s-checkbutton-drilldown-multi__list-item (LI) — 分类标题
│   │   ├── .s-checkbutton-drilldown-multi__list-item-title (P) — 如"工作方向""算法方向"
│   │   └── .s-checkbutton-drilldown-multi__list-item-content (UL)
│   │       ├── .s-checkbutton-drilldown-multi__item (LI) — 可选关键词
│   │       ├── .s-checkbutton-drilldown-multi__item__add (LI) — "自定义"输入
│   │       └── ...
│   ├── (更多分类...)
│   └── 自定义输入区域
└── 底部：已选: N / 11   取消   确定
```

**变体 B：每类限选版（`.s-checkbutton-drilldown-multi-limit`）** — 已验证 2026-06-10

```
.s-checkbutton-drilldown-multi-limit
├── .s-checkbutton-drilldown-multi-limit__list (UL)
│   ├── .s-checkbutton-drilldown-multi-limit__list-item (LI)
│   │   ├── .s-checkbutton-drilldown-multi-limit__list-item-title (P)
│   │   │   └── 含 (0/3) 计数 + "最多选择3个选项" 提示
│   │   └── .s-checkbutton-drilldown-multi-limit__list-item-content (UL)
│   │       ├── .s-checkbutton-drilldown-multi-limit__item (LI)
│   │       └── .s-checkbutton-drilldown-multi-limit__item__add (LI) — "自定义"
│   ├── (更多分类，每类独立计数，每类最多 3 个)
└── 底部：取消   确定 · N
```

**变体 A/B 的主要区别：**
| 维度 | 变体 A (无限制) | 变体 B (每类限制) |
|------|----------------|-------------------|
| 父容器 class | `.s-checkbutton-drilldown-multi` | `.s-checkbutton-drilldown-multi-limit` |
| 关键词 item class | `__item` | `__item`（同上） |
| 每类限制 | 无限制 | 最多 3 个 |
| 总数限制 | 11 个 | 无硬限制 |
| 确定按钮 | 仅显示"确定" | 显示"确定 · N"（N = 已选数） |
| 出现场景 | 通用岗位 | 算法/技术类岗位 |

**弹窗分类列表：**

| 分类 | 可选关键词 |
|------|----------|
| 工作方向 | 课程策划, 课程教授, 助理教师, 项目实训 |
| 算法方向 | 深度学习, 机器学习, 视觉图像算法, 自然语音处理, 运动控制算法, 搜索算法, 推荐算法, 语音算法, 导航算法, 机器人算法, 视频算法, 广告算法, 模式识别, 密码算法 |
| 深度学习框架 | PyTorch, Theano, TensorFlow, Keras, PaddlePaddle, Caffe, MXNet |
| 大数据框架 | Hadoop, Spark, Hive, Storm, MapReduce, Hbase |
| 算法模型 | DNN, CNN, RNN, LSTM, GAN, 朴素贝叶斯, GDBT, Xgboost, Boosting, SVM, 逻辑回归, 协同过滤, 文本挖掘, 矩阵分解 |
| 自定义 | 自由输入关键词 |

**最多选 11 个关键词。**

**选择关键词（JavaScript，兼容两种变体）：**

```javascript
// 选择关键词 — 兼容 multi 和 multi-limit 两种变体
const dialog = document.querySelector('.s-job-keyword-industry__dialog--theme-azure-gradient');
// 变体 A: .s-checkbutton-drilldown-multi__item
// 变体 B: .s-checkbutton-drilldown-multi-limit__item
const items = dialog.querySelectorAll('[class*="drilldown-multi"][class$="__item"]:not([class*="__item__add"])');
const targetKeywords = ['机器学习', '深度学习', '大模型算法'];

items.forEach(item => {
  const text = item.textContent?.trim();
  if (targetKeywords.includes(text)) {
    item.click();  // 点击选中/取消选中
  }
});
```

**确认保存：**

```javascript
// 点击"确定"按钮
const dialog = document.querySelector('.s-job-keyword-industry__dialog--theme-azure-gradient');
const confirmBtn = dialog.querySelector('.s-button--primary');
confirmBtn?.click();
// 弹窗关闭，关键词保存到 job.skillTags（存储为数字 ID 数组）
```

**与岗位的匹配建议：**

| 岗位类型 | 推荐关键词 |
|----------|----------|
| AI/算法类 | 机器学习, 深度学习, 自然语音处理, PyTorch, TensorFlow, DNN, CNN, RNN, LSTM, GAN |
| 数据类 | Hadoop, Spark, Hive, 文本挖掘, Python 相关, 推荐算法 |
| 前端类 | 视觉图像算法（如有可视化）, 自定义添加 Vue/React 等 |

**⚠️ 注意：** 通过 Vue `job.skillTags` 直接赋值的数组（字符串数组）会在保存时被转换为数字 ID。`jobKeyTagsChange()` 方法设置 skillTags 后 DOM 不渲染关键词标签，**后端校验可能不通过**。必须通过 UI 弹窗交互选择才能确保通过校验。

#### 8. 工作地址（必填）

| 属性 | 值 |
|------|-----|
| 选择器 | `input[placeholder="请输入工作地址"]` |
| 说明 | 搜索选择城市+区域地址 |

#### 9. 招聘人数

| 属性 | 值 |
|------|-----|
| 选择器 | `input[placeholder="请输入"]`（人数输入框） |
| 说明 | 数字输入 |

#### 10. 对求职者展示

可设置展示选项（如公司规模、行业等）。

#### 11. 简历同步

可选择同步给同事或自己的邮箱：
- 同事姓名：`input[placeholder="同事姓名"]`
- 手机号：`input[placeholder="手机号"]`
- 邮箱：`input[placeholder="简历接收邮箱"]`

### km-select 组件赋值方法

**⚠️ 核心问题：** km-select 下拉面板 teleport 到 body，多个下拉共享同一个 DOM 节点。使用坐标点击下拉选项时，坐标会错位到错误下拉的选项。

#### 方法 A：km-select 内部 Vue 直接赋值（推荐）

直接设置 km-select 内部 Vue 实例的 `selectedOption` 和 `innerValue`，**必须更新所有层（depth 0 ~ depth 4）**，确保 DOM input 同步。

```javascript
// Helper: 设置 km-select 内部值（必须更新全链路）
function setKmSelectValue(kmIndex, value, label) {
  const kmSelects = document.querySelectorAll('.km-select');
  const km = kmSelects[kmIndex];
  const vk = Object.keys(km).find(k => k.startsWith('__vue'));
  let vm = km[vk];

  // 遍历所有层，设置 innerValue 和 selectedOption
  while (vm && vm.$parent) {
    if (vm.$data) {
      if ('innerValue' in vm.$data) vm.$data.innerValue = label;
      if ('selectedOption' in vm.$data) {
        vm.$data.selectedOption = {value: value, label: label};
      }
      vm.$forceUpdate();
    }
    vm = vm.$parent;
  }
}

// 设置学历（本科 value=4，⚠️不是5）
setKmSelectValue(0, 4, '本科');
// 设置经验（1-3年 value=103）
setKmSelectValue(1, 103, '1-3年');
// 设置最低月薪（5千 value=5000）
setKmSelectValue(2, 5000, '5千');
// 设置最高月薪（8千 value=8000）
setKmSelectValue(3, 8000, '8千');
```

#### 方法 B：下拉点击交互（备选）

通过 `handleControlClick()` 打开下拉 + 坐标点击选项：

```javascript
// 1. 用 mcp__chrome__chrome_click_element 的 ref 点击 km-select input 打开下拉
mcp__chrome__chrome_click_element({ref: 'ref_13'}); // 学历 input
// 2. 等待下拉出现
wait(1 second);
// 3. 通过坐标精确点击选项
mcp__chrome__chrome_click_element({coordinates: {x: 600, y: 728}}); // "本科"的坐标
```

**⚠️ 方法 B 的限制：**
- 一次只能有一个下拉打开，操作下一个前必须关闭当前下拉（按 Escape）
- 多个下拉的选项坐标可能重叠（学历 x≈550，薪资 x≈550），容易点错
- 建议每次操作后验证 DOM 值是否正确

### Vue 数据模型

表单数据存储在 Vue 组件树的 `$data` 中，关键路径：

```javascript
// 1. 获取 Vue 根实例（km-select 组件向上 6 层）
const selects = document.querySelectorAll('.km-select');
const vueKey = Object.keys(selects[0]).find(k => k.startsWith('__vue'));
let vm = selects[0][vueKey];
for (let i = 0; i < 6; i++) vm = vm.$parent;
const data = vm.$data;
const job = data.job;
```

**方法 A 表单字段赋值（推荐）：**

```javascript
// 职位名称 — 需通过 input 的 React 兼容方式设置
const titleInput = document.querySelector('input.s-input__inner');
const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
nativeSetter.call(titleInput, 'AI训练师');
titleInput.dispatchEvent(new Event('input', { bubbles: true }));

// 职位描述 — 直接设置 innerHTML
document.querySelector('.jqte_editor').innerHTML = '<p>岗位职责：...</p>';

// 学历、经验、薪资 — 方法 A：km-select 内部直接赋值
setKmSelectValue(0, 4, '本科');   // ⚠️ 本科 value=4，不是5
setKmSelectValue(1, 103, '1-3年');
setKmSelectValue(2, 5000, '5千');
setKmSelectValue(3, 8000, '8千');

// 同步顶层 Vue job 数据（提交校验需要）
job.education = 4;       // ⚠️ 匹配 eductionList
job.workAge = 103;
job.salaryUnitMin = 5000;
job.salaryUnitMax = 8000;
job.minSalary = 5000;
job.maxSalary = 8000;
data.choosedEducation = true;
data.choosedWorkAge = true;
data.hasMinSalary = true;
vm.$forceUpdate();
```

**方法 B 表单字段赋值（备选）：**

```javascript
// 打开学历下拉
selects[0][Object.keys(selects[0]).find(k => k.startsWith('__vue'))].handleControlClick();
// 等待后点击选项（需要精确坐标）
// 关键：每次只操作一个下拉，操作前按 Escape 关闭其他下拉
```

**设置职位类别：**

```javascript
mainVm.openSubTypeModal();
// 等待弹窗出现后依次点击：技术 → 人工智能/算法 → 算法工程师
```

**设置职位关键词：**

```javascript
mainVm.$data.job.skillTags = ['AI', 'NLP', 'Prompt', '算法', '机器学习'];
mainVm.jobKeyTagsChange(mainVm.$data.job.skillTags);
// ⚠️ 注意：此方法设置 Vue 数据但 DOM 可能不渲染关键词标签，后端行为待验证
```

**设置工作地址：**

```javascript
const addrInput = document.querySelector('input[placeholder="请输入工作地址"]');
const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
nativeSetter.call(addrInput, '佛山顺德区');
addrInput.dispatchEvent(new Event('input', { bubbles: true }));
```

**设置招聘人数：**

```javascript
const allInputs = document.querySelectorAll('.km-input__original');
const qtyInput = allInputs[7]; // 招聘人数 input
nativeSetter.call(qtyInput, '1');
qtyInput.dispatchEvent(new Event('input', { bubbles: true }));
```

**关键 Vue data 字段说明：**

| 字段 | 类型 | 说明 |
|------|------|------|
| `job.education` | number | 学历值（见上方学历对照表，⚠️ value 不连续） |
| `job.workAge` | number | 经验值（见上方经验对照表），null 表示未选 |
| `job.salaryUnitMin` | number | 最低月薪，null 表示未填 |
| `job.salaryUnitMax` | number | 最高月薪，null 表示未填 |
| `job.salaryMonths` | number | 薪资月数，默认 12 |
| `job.salaryMode` | string | "RATION"（固定薪资） |
| `job.salaryType` | string | "MONTHLY_SALARY" |
| `job.skillTags` | string[] | 职位关键词标签数组 |
| `choosedEducation` | boolean | 是否已选择学历，设为 true 触发 UI 更新 |
| `choosedWorkAge` | boolean | 是否已选择经验 |
| `choosedJobType` | boolean | 是否已选择职位类别 |
| `submitDisabled` | boolean | 提交按钮是否禁用 |
| `companyInfo` | object | 公司信息（自动填充） |

### 提交发布

**方法 1：点击发布按钮（点击可能无反应，推荐用方法 2）**

```javascript
const publishBtn = Array.from(document.querySelectorAll('button')).find(
  b => b.textContent?.trim() === '发布' && b.offsetHeight > 0
);
publishBtn?.click();
```

**方法 2：调用 Vue submitForm 方法（推荐，异步）**

```javascript
// submitForm 返回 Promise，需要 await
const result = await mainVm.submitForm();
// Promise resolved 不代表发布成功，需导航到职位管理页验证
```

> ⚠️ **submitForm resolved 后页面无跳转**，需手动导航到 `/app/job` 确认是否创建了新岗位。发布后需审核，审核通过后才会变为"在线中"（`state: "RELEASED"`）状态。

### 常见弹窗及处理

| 弹窗文本 | 类型 | 处理方式 |
|----------|------|----------|
| 职位描述规范 | 指引 | 点击关闭按钮或"暂不考虑" |
| 请修改以下职位内容 | 校验 | 点击"修改"或"忽略" |
| 职位类别不正确 | 校验 | 点击"我知道了"后重新选择 |
| 去开通购买「职位发布」 | 付费 | 点击关闭，通过"上线"已有岗位代替 |
| 请选择职位关键词 | 校验 | **必须通过 UI 弹窗交互选择**（Vue `skillTags` 赋值无法通过后端校验）。详见第 7 节关键词操作指引 |
| 所选职位类别与职位描述不匹配 | 校验 | 点击"我知道了" → 修改描述以匹配类别，或更换更匹配的类别。描述中需包含类别相关关键词 |
| 职位爆点长度超出范围，请修改 | 校验 | 点击"我知道了" → 缩短 `jobHighlights` 至 15 字符以内（用简短标签，不要复制描述全文） |

### 已知陷阱（补充）

7. **km-select teleport 坐标错位**：多个 km-select 下拉（学历/经验/薪资/薪资月数）共享 teleport DOM 节点，坐标区间重叠（x 均在 540-800）。**方法 A（Vue 直接赋值）可完全避免此问题。**
8. **educationList value 不连续**：学历 value 不是简单递增序号。大专=5，本科=4，硕士=3，博士=1。**必须从 `eductionList` 数组中查找目标 label 对应的 value。**
9. **submitForm 静默成功**：`submitForm()` 返回 Promise 且 resolved（无报错），但后端可能未实际创建岗位。需导航到职位管理页验证。
10. **关键词必须通过 UI 弹窗选择（已验证 2026-06-10）**：通过 Vue `skillTags` 直接赋值（字符串数组）会在保存时被转为数字 ID，但 DOM 不渲染关键词标签。**后端校验不通过**，导致 `submitForm()` 返回 `{}` 但岗位未实际创建。必须通过 `.s-checkbutton-drilldown-multi__item` 点击交互选择。详见第 7 节完整操作指引。
11. **职位类别与描述不匹配**：智联招聘后端/前端会校验职位类别（`jobTypeName`）与职位描述的匹配度。不匹配时点击"发布"会弹出"所选职位类别与职位描述不匹配，请重新选择职位类别"错误并阻止提交。**应对策略：**
    - 优先在 `openSubTypeModal()` 弹窗的搜索框中搜索岗位名称关键词，查找系统预设的匹配类别
    - 如果搜索无结果，尝试多个相关类别（如"AI训练师"可尝试「算法工程师」或「自然语言处理」）
    - **将职位描述调整为与所选类别匹配的风格**（如选「算法工程师」则强调算法研发内容）
    - 最佳实践：从已有在线岗位（`state: "RELEASED"`）的 `jobTypeName` 反向查找可用的职位类别
12. **关键词弹窗（s-checkbutton-drilldown-multi）**：点击"发布"或调用 `submitForm()` 前必须先通过 UI 弹窗选择关键词。弹窗结构：分类标题 + 关键词 item（`s-checkbutton-drilldown-multi__item`），每个 item 点击即可选中。最多选 11 个。**打开方式：** `mainVm.openModifySkill()`。确认后关键词保存为数字 ID 数组到 `job.skillTags`。如果弹窗"确定"按钮为 `is-disabled`，说明未选中任何关键词。
13. **submitForm() 静默失败（已验证）**：`submitForm()` 无反应/无跳转/无错误提示，但岗位实际上未创建。**三类原因导致：UI 校验错误（表单红色提示）、弹窗错误（模态对话框）、Console 错误（类型不匹配）。** 必须逐一排查，只有三类错误全部消除才会触发 API 调用和页面跳转。成功标志：页面跳转到 `/app/recommend?jobNumber=...&source=publish_success`。
14. **级联选择器搜索框不工作**：`openSubTypeModal()` 弹窗中的搜索框（`input[placeholder="搜索职位类别"]`）输入文本后不会过滤结果。需手动导航三级级联菜单：一级分类 → 二级分类 → 三级 `s-checkbutton__item`。
15. **表单导航重置**：离开发布页（导航到 `/app/job` 或其他页面）后返回，表单所有字段被清空。**必须重新填全所有字段**。建议在提交前一次性完成所有操作，不要中途离开发布页。
16. **数值字段类型必须是 number（已验证 2026-06-10）**：通过 Vue 直接赋值 `job.education`、`job.workAge`、`job.minSalary`、`job.maxSalary` 等字段时，**值必须是 JavaScript number 类型，不能是字符串**。字符串会触发后台 GraphQL 错误 `"Int cannot represent non-integer value"`（控制台可见），导致 `submitForm()` 静默失败。`minAge`、`maxAge`、`gender` 等可选字段应设为 `null` 而非字符串 `"0"`。
17. **职位爆点长度限制（已验证 2026-06-10）**：`job.jobHighlights` 字段有长度限制（约 15 字符）。超出会弹出 "职位爆点长度超出范围，请修改" 错误。不要将职位描述填入 highlights，应使用简短标签（如 `"AI算法研发，深度学习"`）。
18. **类别-描述匹配校验（已验证 2026-06-10）**：后端校验职位类别与描述匹配度。不匹配时弹出提示。解决：确保职位名称和描述与所选类别语义相关。如果类别名称与岗位名称差异大，考虑换更匹配的类别或调整描述内容。

### 提交发布

**⚠️ 成功标志：页面自动跳转到 `/app/recommend?jobNumber=CC200073620J{数字}&source=publish_success`。如果没有跳转 = 提交失败，按错误类型排查。**

#### 错误类型与排查顺序

提交失败时按以下顺序检查三类错误：

| 优先级 | 错误类型 | 检查位置 | 表现形式 |
|--------|---------|---------|---------|
| 1 | **UI 校验错误** | 表单字段下方 | 红色文字提示（如"请选择职位类别"、"请选择职位关键词"、"请输入职位描述"） |
| 2 | **弹窗错误** | 页面蒙层弹窗 | 模态对话框 + 提示文字（如"类别与描述不匹配"、"职位爆点长度超出范围"） |
| 3 | **Console 错误** | 浏览器控制台 | `console.error` 日志（如 `Variable "$workAge" got invalid value "103"; Int cannot represent non-integer value`） |

**注意：** 只有 **三类错误全部消除后**，`submitForm()` 才会真正调用发布 API 并触发页面跳转。任何一类错误都会导致静默失败（按钮无反应/无跳转/无错误提示）。

#### submitForm 内部流程

点击"发布"或调用 `submitForm()` 后，系统依次执行：

```
表单校验 → check/jobTitle → check/jobDescribe → check/jobHighlights
→ getJobSalaryRange → POST /api/job/publish → 跳转到 /app/recommend
```

如果前置校验（UI 校验 / 弹窗校验 / Console 校验）失败，流程不会执行到 API 调用步骤。

#### 数值类型要求（重要！已验证 2026-06-10）

通过 Vue 直接赋值时，以下字段**必须是 number 类型**，不能是字符串（否则后台 GraphQL 返回 `Int cannot represent non-integer value` 错误，控制台可见）：

| 字段 | 正确类型 | 错误示例 | 正确示例 |
|------|---------|---------|---------|
| `job.education` | `number` | `"4"` (string) | `4` |
| `job.workAge` | `number` | `"103"` (string) | `103` |
| `job.minSalary` | `number` | `"5000"` (string) | `5000` |
| `job.maxSalary` | `number` | `"8000"` (string) | `8000` |
| `job.minAge` | `number` 或 `null` | `"0"` (string) | `null`（不限） |
| `job.maxAge` | `number` 或 `null` | `"0"` (string) | `null`（不限） |
| `job.gender` | `number` 或 `null` | `"0"` (string) | `null`（不限） |

#### 职位爆点（jobHighlights）长度限制

- `job.jobHighlights` 和请求体中的 `criticalPoint` 字段有**长度限制**（约 15 字符以内）
- 过长会弹出 "职位爆点长度超出范围，请修改" 错误
- **建议：** 设置为简短标签，如 `"AI算法研发，深度学习"`（11 字符）
- 不要将完整职位描述填入 highlights 字段

#### 类别-描述匹配

- 后端会校验职位类别与描述的匹配度
- 不匹配时弹出 "所选职位类别与职位描述不匹配，请重新选择职位类别"
- **解决策略：**
  - 将职位名称和描述调整为与所选类别高度相关的内容
  - 例如：「算法工程师」类别 → 描述中强调算法研发、模型训练、Python/框架
  - 如果类别与岗位不匹配，考虑选择更接近的类别而非强行使用不匹配类别

#### 推荐流程（经验证，2026-06-10）

1. 填写所有表单字段（类别和关键词通过 UI 选择，其他字段通过 Vue 赋值 + input event）
2. 确保所有数值字段为 **number 类型**（见上方表格）
3. **先通过 UI 弹窗填写关键词**（`mainVm.openModifySkill()`），点击关键词 item 选中，再点"确定"保存
4. **确保 `jobHighlights` 长度不超过 15 字符**
5. 调用 `vm.submitForm()` 或点击"发布"按钮
6. **检查是否页面跳转**到 `/app/recommend?jobNumber=...&source=publish_success`
7. 如果无跳转，按错误类型排查（见上方表格）
8. 修复错误后重试

**方法 1：Vue submitForm（推荐）**
```javascript
const form = document.querySelector('.publish-form__inner');
const vm = form.parentElement.parentElement.parentElement.__vue__;
vm.submitForm();
// 成功后页面自动跳转到 /app/recommend?jobNumber=...&source=publish_success
```

**方法 2：按钮点击**
```javascript
const publishBtn = Array.from(document.querySelectorAll('button')).find(
  b => b.textContent?.trim() === '发布' && b.offsetHeight > 0
);
publishBtn?.click();
```

### 复制发布（快捷方式，推荐）

**当直接发布遇到类别匹配等问题时，优先使用此方式：**

如果已有类似岗位，可以点击该岗位的"复制"链接快速创建：
1. 切到目标岗位所在的状态标签（在线中 / 未上线）
2. 找到相似岗位，点击"复制"链接
3. 页面在新标签页打开发布表单，字段已预填（包括职位类别、关键词等）
4. 修改岗位名称、描述等字段
5. 提交发布

**优势：**
- 职位类别已预填且与岗位匹配，绕过类别匹配校验
- 关键词标签已预选，减少弹窗交互
- 只需修改名称和描述即可，大幅降低失败率

**注意：** 复制后会在新标签页打开，需用 `get_windows_and_tabs` 检测并切换到新标签页。

### 左侧导航锚点

表单左侧有快速导航链接列表（`<a>` 标签），可跳转到对应表单区域。

### 注意事项

1. **发布按钮无法程序触发**：`/app/job` 页面的"发布职位"按钮（`.job-status-bar__publish`）通过 Vue router 跳转，程序化点击（`.click()` / dispatchEvent / mcp__chrome__chrome_click_element）均无法触发跳转。**必须使用直接导航 URL 或让用户手动点击。**
2. **下拉组件无法程序展开**：`km-select` 组件的下拉面板通过 teleport 渲染到 body，程序点击无法可靠触发。**推荐通过 Vue 数据模型直接赋值**（见上方"Vue 数据模型"章节）。
3. **发布后需审核**：岗位发布后需要审核，审核通过后才会变为"在线中"（`state: "RELEASED"`）状态。
4. **可上线职位数限制**：发布前检查 `.job-quota-info` 中的可上线数。
5. **敏感词检测**：岗位名称和描述中禁止出现邮箱、电话、性别歧视词、违反劳动法等内容。
6. **新标签页**：点击"发布职位"按钮会打开新标签页，需用 `get_windows_and_tabs` 检测并切换到新标签页。
7. **职位类别匹配是最大阻塞点**：智联招聘对职位类别与描述的匹配有严格校验。新岗位（如"AI训练师"）可能无直接匹配类别。建议先用搜索框搜索、或参考已有在线岗位的 `jobTypeName`。必要时将岗位名称和描述内容调整为与所选类别匹配的风格。
8. **关键词弹窗有多版本**：`s-checkbutton-drilldown-multi`（无限制版，总数上限 11）和 `s-checkbutton-drilldown-multi-limit`（每类限 3 个）。根据岗位类别自动选择版本。选择器需兼容两者。
9. **提交后必须验证页面跳转**：发布成功的**唯一可靠标志**是页面跳转到 `/app/recommend?jobNumber=...&source=publish_success`。如果未跳转，按 UI 校验 → 弹窗 → 控制台顺序排查错误（不能仅靠 `submitForm()` 返回值判断）。
10. **优先使用复制发布**：如果已有相似岗位（包括已下线的），使用"复制"功能在新标签页打开预填表单，修改名称和描述后提交，成功率高得多。
8. **关键词弹窗（s-checkbutton-drilldown-multi-limit）** 是提交后的必经弹窗，7+ 个子分类需要逐个选择。`确定` 按钮点击可能无反应。建议遇到弹窗循环时：取消弹窗 → 关闭错误提示 → 改用 `submitForm()` 重试。
9. **submitForm() 不可靠**：返回 `{}` 但岗位未实际创建。必须导航到职位管理页验证，不要仅凭返回值判断成功。
10. **优先使用复制发布**：如果已有相似岗位在线，使用"复制"功能会在新标签页打开预填好的发布表单，修改名称和描述后提交，成功率高得多。
