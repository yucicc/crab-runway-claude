# 小螃蟹跑道 · Claude Code 插件

一只小螃蟹（Clawd）住在 Claude Code 输入框的上方，会跟着 Claude 的工作换动作：Claude 翻文件时它看书，写东西时它打字，跑命令时它骑小电驴，做完了它得意地说「做完啦」，闲下来就去喝茶。你消息里的一些词（谢谢、抱抱、下雨、海边……）也会让它换上对应的心情。

## 在哪里能看到

- 电脑上的 Claude App，Code 模式（官方说明写明支持）
- VS Code 里的 Claude Code
- 终端里只显示一行字，没有图
- 手机 App：测试时用手机打开云端会话，没有显示出来

## 安装

**电脑上的 Claude App（Code 模式）：** 点输入框旁边的 **+** → **Plugins** → **Add marketplace**，填 `yucicc/crab-runway-claude`，再点 **Add plugin** 装上 `crab-runway`。

**终端里的 Claude Code：** 在输入框里输入

```
/plugin install crab-runway --marketplace yucicc/crab-runway-claude
```

问是否添加 marketplace 时输入 `y`，再按回车选择安装范围。

**注意：这个仓库是私有的。** 只有能看到它的 GitHub 账号才能安装，而且电脑上要先让 git 登录 GitHub（例如在终端运行 `gh auth login`，再运行 `gh auth setup-git`）。安装过程不会弹出登录窗口。

## 指挥小螃蟹

- `/crab`：列出全部 32 个动作
- `/crab love 想你啦` 或 `/crab 想你 想你啦`：让它一直保持一个动作，头顶显示一句短话
- `/crab auto`：让它重新跟着 Claude 的工作自己换动作
- 嫌它占地方，点它旁边的 `[-]` 可以收起来

## 致谢

动画来自 [crab-runway](https://github.com/ningruoruo-commits/crab-runway) 1.4.0，按 MIT 许可证使用（见 LICENSE 和 NOTICE.md）。这是非官方的粉丝作品，与 Anthropic 无关；Clawd 角色及相关标志归其各自所有者。

---

# Crab Runway for Claude Code

A little Clawd crab lives in the band above the Claude Code prompt and changes what it does as Claude works: it reads while Claude reads files, types while Claude edits, rides a scooter while a command runs, looks proud when the turn is done and has a cup of tea when things are quiet. Install it in the Claude desktop app's Code tab with + → Plugins → Add marketplace `yucicc/crab-runway-claude` → Add plugin, or in a terminal with `/plugin install crab-runway --marketplace yucicc/crab-runway-claude`. `/crab` lists the 32 actions, `/crab <action> <words>` keeps one, `/crab auto` lets it follow Claude again. Drawings from crab-runway 1.4.0 (MIT); an unofficial fan project, not affiliated with Anthropic.
