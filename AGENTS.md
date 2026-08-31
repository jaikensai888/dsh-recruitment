# dsh-recruitment 工作约定

## 项目定位

这是一个标准 Skill 包，不是 DSH Plugin。`dsh-skillui` 负责通用 UI Runtime；本仓库只负责招聘 Skill 内容、references、View 和 Skill UI manifest。

## 目录职责

- `skills/recruitment/`：招聘入口 Skill、View、references、UI manifest 和数据模板。
- `skills/recruitment-active/`：主动招聘子 Skill。
- `skills/recruitment-passive/`：被动消息巡检子 Skill。
- `skills/recruitment-comm/`：候选人沟通子 Skill。
- `docs/`：架构、迁移和运行流程文档。
- `tests/`：Skill 包结构和资源契约测试。

## 安装方式

```bash
npx skills add jaikensai888/dsh-recruitment --all -g -y
```

不要把 DSH 的插件管理命令作为招聘 Skill 的安装步骤；招聘 Skill 通过上面的 `npx skills` 命令安装。

## 验证命令

```bash
npm test
```

## 约束

- 每个可发现 Skill 目录必须包含 `SKILL.md`。
- Skill UI 入口由 `skills/recruitment/skillui/manifest.json` 声明。
- View 不直接读取本地文件系统；状态和命令通过 `dsh-skillui` 的统一协议完成。
- 不提交职位、候选人、简历图片、真实聊天记录或浏览器凭据。
- 不在本仓库加入 `dsh.plugin.json`、Host 插件入口或 DSH Profile 安装逻辑。
