---
name: git-commit-plugin
description: 为当前仓库拟写或创建符合 VS Code Git Commit Plugin 格式的 Git 提交，并在用户要求时推送提交。
---

# 按 Git Commit Plugin 格式提交

## 提交信息

遵循 [redjue.git-commit-plugin](https://github.com/RedJue/git-commit-plugin) 的默认 Angular 模板和类型映射。用户指定模板或工作区有明确的 `GitCommitPlugin` 设置时，按其模板、类型、Emoji 和标题长度设置生成。

- 默认首行写成 `<emoji> <type>(<scope>): <subject>`。省略 scope 时一并去掉括号。关闭 Emoji 时去掉图标及其分隔空格。选择 `git-cz` 模板时，把 Emoji 放在冒号和 subject 之间。
- 插件的内置类型与 Emoji 对应为 `🎉 init`、`✨ feat`、`🐞 fix`、`📃 docs`、`🌈 style`、`🦄 refactor`、`🎈 perf`、`🧪 test`、`🔧 build`、`🐎 ci`、`🐳 chore`、`↩ revert`。根据实际改动选择类型，用模块名作为 scope。
- 本仓库的 subject 默认用简洁中文，说明改了什么。插件默认限制 subject 为 20 个字符，按 JavaScript 字符串长度计算，仅计算 subject 字段。按需添加 body 和 footer，各段之间空一行。Footer 可写真实关联的 issue 或破坏性变更说明。

示例 `🐞 fix(nuxt): 修复书架搜索结果渲染`

## 提交和推送

1. 先用 `git status --short --branch`、`git diff` 和 `git diff --cached` 检查分支与改动，并查看拟纳入的未跟踪文件。按用户指定的范围暂存，保留已有暂存内容，按独立改动分组。执行与改动相符的验证。
2. 用 `git diff --cached` 和 `git diff --cached --check` 核对本次提交的内容，再用格式化后的消息提交。PowerShell 中可用 UTF-8 无 BOM 的临时消息文件配合 `git commit -F`，便于保留中文、Emoji 和段落。
3. 提交后核对最近的提交与工作树状态。用户要求推送时，核对远端和目标分支，优先使用当前分支已有的上游。新分支没有上游时，在目标远端明确的情况下设置上游。使用普通推送，成功后核对远端分支的提交哈希。若远端有新提交或服务器拒绝推送，保留本地提交并查明原因。
