# Moral Wiggle Room 实验复现原型

这是一个本地静态网页原型，用来程序化复现 Dana, Weber & Kuang (2007) 的四个核心处理条件：

- `baseline`：透明二元独裁者博弈，A = `(6, 1)`，B = `(5, 5)`。
- `hidden`：Player X 的收益透明，Player Y 的收益隐藏；X 可以选择是否查看。
- `multiple`：两个战略玩家共同决定一个被动接收者收益，任一战略玩家选择 B 都会实现公平结果。
- `deniability`：加入 10 秒选择窗口和随机截停，截停后程序在 A/B 间随机决定。

## 使用

直接用浏览器打开：

```text
/Users/tsubasa/Documents/Codex/2026-05-30/https-link-springer-com-article-10/index.html
```

左侧面板可以设置被试编号、session、显示语言、treatment、角色、计时模式和 hidden 后台矩阵。完成一名被试后，记录会保存在浏览器 `localStorage` 中，可以在页面中查看，也可以导出为 JSON 或 CSV。

`Hidden 后台矩阵` 是研究者/程序参数，不应让正式被试选择，页面只在 Hidden information 下显示它。Multiple dictator 在本机版固定为“二人顺序演示”：同一台设备先后记录两名战略玩家的选择，并计算 Player Z 的收益；正式多人实验应替换为真实同步匹配。

## 发布到 GitHub Pages

1. 在 GitHub 新建一个公开仓库，例如 `moral-wiggle-room-experiment`。
2. 把本项目推送到该仓库的 `main` 分支。
3. 进入仓库的 `Settings` -> `Pages`。
4. `Build and deployment` 选择 `Deploy from a branch`。
5. Branch 选择 `main`，目录选择 `/root`，保存。
6. 等待 1-2 分钟后，GitHub 会生成一个可访问的网址。

本项目是纯静态网页，GitHub Pages 可以直接托管 `index.html`、`src/` 和 `.nojekyll`。

## 文件结构

```text
index.html
src/
  app.js       # 界面流程和本地记录
  engine.js    # treatment 随机化、收益计算、CSV 导出
  styles.css
tests/
  engine.test.cjs
```

## 记录字段

核心字段包括：

- `participant_id`
- `session_id`
- `group_id`
- `treatment`
- `role`
- `matrix_state`
- `revealed`
- `choice`
- `final_action`
- `counterpart_choice`
- `was_cutoff`
- `cutoff_second`
- `cutoff_time_ms`
- `software_choice`
- `response_time_ms`
- `hypothetical_choice`
- `prediction`
- `counterfactual_choice`
- `self_payoff`
- `other_payoff`
- `receiver_payoff`
- `fair_implemented`
- `fair_outcome`
- `final_outcome_A`

## 后续扩展建议

- 真正多人同步时，将 `src/engine.js` 保留为纯规则层，把 `src/app.js` 的本机顺序交接替换成后端 group/session API。
- 如果要接 jsPsych，可把每个 treatment 拆成 timeline node，继续复用收益解析函数。
- 如果要接 oTree，可把 `resolveBaseline`、`resolveHidden`、`resolveMultiple`、`resolveDeniability` 对应到不同 page/round 的 payoff calculation。
