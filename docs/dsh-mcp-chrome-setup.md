# 在 DSH Desktop 中接入现有 `hangwin/mcp-chrome`

本 Skill 包继续使用现有的 `hangwin/mcp-chrome`。它负责连接当前 Chrome、保留招聘平台登录状态并提供浏览器工具；DSH Desktop 只负责通过 `@deepseek-ai/dsh-mcp-client` 将这些工具注册到当前 Profile。默认使用 `desktop` Profile。

## 1. 准备 `mcp-chrome`

如果本机还没有安装 bridge：

```bash
npm install -g mcp-chrome-bridge
mcp-chrome-bridge register
```

然后在 Chrome 中加载 `hangwin/mcp-chrome` 扩展，点击扩展里的 Connect。默认 MCP 地址为：

```text
http://127.0.0.1:12306/mcp
```

`hangwin/mcp-chrome` 当前推荐使用 Streamable HTTP，并且直接操作现有 Chrome 的标签页和登录状态。详见[上游项目文档](https://github.com/hangwin/mcp-chrome)。

测试 DSH 时，先停止会占用同一个 MCP 连接的 Hermes Gateway 或其他 MCP 客户端，避免旧 bridge 的单连接锁定问题。

## 2. 确认 DSH MCP Client

先查看 DSH 版本：

```bash
dsh --version
```

DSH 通常已经携带 `@deepseek-ai/dsh-mcp-client`。如果启动时提示无法解析该包，再安装与 DSH 完全相同的版本：

```bash
dsh plugin --profile desktop add @deepseek-ai/dsh-mcp-client@<与 dsh --version 相同的版本>
```

上面的命令只在 DSH Profile 没有携带 `@deepseek-ai/dsh-mcp-client` 时使用。它负责安装 Profile 依赖，不是招聘 Skill 的安装命令。

不要直接安装不匹配的 `latest`，避免 Profile 依赖版本冲突。

## 3. 配置 DSH Desktop Profile

### 推荐：使用 setup 命令

安装招聘 Skill 后，可以让包内 CLI 自动创建或更新配置：

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
npx dsh-recruitment setup --ensure-mcp-chrome
```

传入 `--ensure-mcp-chrome` 后，命令会先执行 `mcp-chrome-bridge --version` 检测：

- 已安装：跳过 npm 安装，继续写入 DSH Profile 配置。
- 未安装：执行 `npm install --global mcp-chrome-bridge`，再执行 `mcp-chrome-bridge register`。
- 安装完成后：重新检查 bridge 版本；如果 Chrome 扩展尚未加载或未 Connect，命令会提示继续完成浏览器端操作。

该选项是显式 opt-in，不会被普通 `setup` 默认触发。Chrome 扩展仍需按上游文档在 `chrome://extensions/` 中加载并点击 Connect。

命令默认写入：

```text
$DSH_HOME/profiles/desktop/cordis.patch.yml
```

Windows 下如果没有设置 `DSH_HOME`，通常对应：

```text
C:\Users\<用户名>\.dsh\profiles\desktop\cordis.patch.yml
```

`setup` 会保留其他顶层 patch，更新已有的 `mcp-chrome-hangwin` 条目，并在修改前创建 `cordis.patch.yml.bak`。不传 `--ensure-mcp-chrome` 时它只配置 DSH；传入该选项后才会检测并安装 bridge。它仍不会自动安装 Chrome 扩展或 `dsh-skillui`。

如果要配置 Web Profile，显式指定：

```bash
npx dsh-recruitment setup --profile web
```

### 手动配置

编辑当前 DSH Desktop 的 Profile 配置文件：

```text
$DSH_HOME/profiles/desktop/cordis.patch.yml
```

Windows 下如果没有设置 `DSH_HOME`，通常对应：

```text
C:\Users\<用户名>\.dsh\profiles\desktop\cordis.patch.yml
```

不要覆盖原文件，只在现有顶层 YAML 数组末尾追加：

```yaml
- insert:
    - id: mcp-chrome-hangwin
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: chrome
        transport: streamable-http
        url: http://127.0.0.1:12306/mcp
        toolCallTimeoutMs: 120000
        failOnStartupError: false
```

配置生效后，DSH 会把上游工具注册为 `mcp__chrome__*`，例如：

```text
mcp__chrome__get_windows_and_tabs
mcp__chrome__chrome_navigate
mcp__chrome__chrome_get_web_content
mcp__chrome__chrome_read_page
mcp__chrome__chrome_click_element
mcp__chrome__chrome_fill_or_select
mcp__chrome__chrome_computer
mcp__chrome__chrome_screenshot
mcp__chrome__chrome_keyboard
```

## 4. 检查配置并重启 DSH

先检查 Profile 配置树：

```bash
dsh --profile desktop --dump-config
```

确认输出中存在 `mcp-chrome-hangwin` 后，重启 DSH Desktop。新增 MCP 行在宿主重启后最可靠地生效。

新建一个 DSH 会话，先执行只读验证：

```text
列出当前可用的 mcp__chrome__ 浏览器工具，并读取当前 Chrome 的窗口和标签页。
```

招聘 Skill 的安装仍然是：

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
```

`npx skills add` 安装招聘流程；`npx dsh-recruitment setup` 或手动 Profile 配置提供浏览器能力，两者职责不同。`dsh-skillui` 仍然是单独安装的一次性通用运行时。

## 5. 兼容性注意事项

- 招聘 Skill 中必须使用完整的 `mcp__chrome__*` 工具名，不能继续使用 Hermes 的 `mcp_chrome_*` 名称。
- `chrome_get_interactive_elements` 在上游文档中已标记为兼容保留工具，优先使用 `chrome_read_page`。
- Boss 直聘流程依赖 iframe 和页面脚本。`chrome_javascript` 是否存在取决于当前 `mcp-chrome` 版本；在执行搜索、发送消息或发布岗位前，先确认实际工具列表中存在对应脚本能力。
- 简历、Cookie 和聊天内容会经过浏览器 MCP 进入会话上下文。建议使用招聘专用 Chrome 窗口，并避免同时打开无关敏感页面。
- `dsh-skillui` 不直接连接 Chrome；View 的按钮先回传到当前 DSH 会话，再由招聘 Skill 调用 `mcp__chrome__*`。
