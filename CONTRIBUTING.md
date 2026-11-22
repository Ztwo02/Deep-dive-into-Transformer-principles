# 代码贡献与 GitHub 规范化提交指南 (CONTRIBUTING)

为保证本仓库提交历史清晰、可追溯且易于协作，所有向 `Deep-dive-into-Transformer-principles` 提交的代码与文档变更均需遵守本规范。

---

## 1. Commit Message 规范（基于 Conventional Commits）

### 基本格式

```text
<type>(<scope>): <subject>

[可选 body：说明本次修改的动机、与旧行为的对比]

[可选 footer：关联 Issue 或 Breaking Change，如 Closes #12]
```

- **标题行总长度**建议不超过 **72 个字符**，末尾不加句号。
- `<type>` 与 `<scope>` 必须使用**小写英文**，冒号后保留**一个英文空格**。
- `<subject>` 使用简洁明了的中文或英文祈使句描述本次变更核心。

### 允许的 `<type>` 类型

| Type | 适用场景 |
| :--- | :--- |
| `feat` | 新增功能模块或交互实验（如新增推导专题、3D 视角、交互沙盘） |
| `fix` | 修复 Bug（如数值计算偏差、公式排版错位、事件绑定失效） |
| `docs` | 仅更新文档（`README.md`、`CONTRIBUTING.md`、`docs/` 下的原理/说明文档） |
| `style` | 仅样式、配色、CSS 排版或代码格式化调整（不影响 JS 逻辑） |
| `refactor` | 代码重构（既不新增功能也不修复 Bug 的内部结构优化） |
| `perf` | 性能优化（如 3D 渲染帧率优化、DOM 局部刷新） |
| `test` | 新增或修正自动化测试脚本（如 Playwright 校验用例） |
| `chore` | 工程配置、`.gitignore`、CI/CD 模板、依赖或构建辅助杂项 |

### 推荐的 `<scope>` 作用域

| Scope | 对应模块范围 |
| :--- | :--- |
| `studio` | 主工作台单步推演（`index.html`, `js/app.js`, `js/math-engine.js`, `js/topology-renderer.js`） |
| `principles` | 原理解析板块（`js/principles-lab.js`） |
| `derivations` | 数学公式推导板块（`js/derivations-lab.js`） |
| `3d` | 3D 双塔架构透视空间（`transformer_3d.html`） |
| `video` | 60s 动态数据流演示播放器与导出视频（`transformer_video.html`, `transformer_flow_demo.mp4`） |
| `history` | 演进史与张量维度沙盘（`js/history-arena.js`） |
| `ui` | 全局样式与暖白/深灰主题（`css/styles.css`） |
| `docs` | 文档、使用说明与规范（`README.md`, `CONTRIBUTING.md`, `User.html`, `docs/`） |

### 提交示例

```text
feat(derivations): add interactive 2x2 QKV matrix calculation workshop
fix(3d): auto-frame camera distance when switching to N=6 layers
style(ui): improve dark theme contrast for active formula term pills
docs(repo): add Conventional Commits guide and PR template
```

### 启用本地 Commit 模板

```bash
git config commit.template .gitmessage
```

---

## 2. 分支管理规范

- `main`：主干稳定分支，始终保持可直接打开运行的可用状态，禁止在未验证情况下直接强推（`--force`）。
- 功能开发分支：`feat/<简短描述>`，例如 `feat/rope-3d-visualizer`
- 缺陷修复分支：`fix/<简短描述>`，例如 `fix/softmax-overflow-display`
- 文档完善分支：`docs/<简短描述>`，例如 `docs/update-user-guide`

---

## 3. Pull Request 提交前自检清单

1. **零控制台报错**：在浏览器（含 `file://` 离线环境）打开 `index.html`、`transformer_3d.html`、`transformer_video.html` 与 `User.html`，确认控制台无 `pageerror` 或脚本错误。
2. **双主题与响应式核验**：同时检查「暖白极简」与「深灰学术」两种主题下的文字对比度、公式分式/矩阵对齐及 `1440×900` 与移动端折叠布局。
3. **HTML 安全转义**：所有动态拼接进 DOM 的词元（如 `<BOS>`、`<EOS>`）均须经过转义处理。
4. **提交信息合规**：确保所有 Commit 均符合 `<type>(<scope>): <subject>` 规范。
