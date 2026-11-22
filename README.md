# Deep-dive-into-Transformer-principles

> **Transformer 白盒全景演进工作台 · 原理深度解析 · 零基础数学推导 · 3D 双塔空间透视**  
> 一套纯前端、零构建依赖（支持离线 `file://` 直接打开或 GitHub Pages 部署）的交互式 Transformer 学习与可视化实验平台。

---

## 核心功能模块

| 模块 | 入口文件 / 视图 | 核心能力 |
| :--- | :--- | :--- |
| **🔬 单步推演工作台** | [index.html](index.html) (`单步推演`) | 以「`我 喜欢 猫` → `I like cats`」等中译英算例，14 步交互式透视分词、词嵌入缩放、正余弦 PE、Q/K/V 投影、缩放点积注意力、多头融合、残差 + LayerNorm（支持 Post-LN / Pre-LN 切换）、FFN、因果掩码、交叉对齐与 Softmax 自回归生成 |
| **🧠 底层原理解析** | [index.html](index.html) (`原理解析`) | 7 节独立原理精讲（从 RNN/CNN 瓶颈、位置编码与 RoPE、Q/K/V 分工与多头并行、残差高速路与 Pre-LN/RMSNorm、FFN/SwiGLU 到 KV Cache/GQA），每节配零公式直观实验沙盘 |
| **📐 数学公式推导** | [index.html](index.html) (`公式推导`) | 7 个规范教科书级数学推导专题，所有符号可点击查看读法与物理意义（使用直观 `×` 逐位乘替代晦涩 `⊙`），提供分步推演、按需展开的「💡 简单场景解析」抽屉，以及可编辑 2×2 矩阵手算台与 `12d² / 6N` 预算器 |
| **🧊 3D 双塔空间透视** | [transformer_3d.html](transformer_3d.html) | 参考 *Attention Is All You Need* (2017) 原论文 Fig. 1 构建的独立 3D 交互空间，支持 360° 环绕缩放、`N=1/3/6` 堆叠、层间立体爆炸展开、多头 Z 轴张开与 14 阶段自动跟拍 |
| **🎬 60s 动态数据流演示** | [transformer_video.html](transformer_video.html) | 12 架构节点 60 秒公式值演变播放器，支持拖拽进度条、`0.25x–1.5x` 慢放、架构流缩放追踪与 MP4 导出（附预渲染 [transformer_flow_demo.mp4](transformer_flow_demo.mp4)） |
| **🏛️ 演进史 & 维度沙盘** | [index.html](index.html) (`演进史` / `维度沙盘`) | 对比 Bahdanau Seq2seq、BERT、GPT/LLaMA 演进路线，以及批量全流程张量维度计算沙盘 |
| **📖 交互式使用说明** | [User.html](User.html) | 面向初学者的界面操作指南与核心公式速查手册 |

---

## 目录结构

```text
Deep-dive-into-Transformer-principles/
├── index.html                  # 主应用入口（单步推演 / 原理解析 / 公式推导 / 演进史 / 维度沙盘）
├── transformer_3d.html         # 独立 3D Transformer 双塔架构透视空间
├── transformer_video.html      # 60s 动态数据流与公式演变播放器
├── transformer_flow_demo.mp4   # 预渲染 1080p 架构数据流演示视频
├── User.html                   # 交互式使用说明书
├── css/
│   └── styles.css              # 暖白极简 & 深灰学术双主题样式表
├── js/
│   ├── math-engine.js          # 14 步中译英矩阵数值演算引擎
│   ├── topology-renderer.js    # 双塔架构 SVG 拓扑图渲染器
│   ├── principles-lab.js       # 「原理解析」7 节交互模块
│   ├── derivations-lab.js      # 「公式推导」7 专题分步推导与数值验算模块
│   ├── history-arena.js        # 演进史与张量维度沙盘模块
│   └── app.js                  # 主控调度与视图状态管理
├── docs/
│   ├── Transformer架构底层原理与全套数学公式推导分析.md
│   ├── USER_GUIDE.md
│   └── plan.md
├── .github/
│   └── pull_request_template.md
├── .gitmessage                 # Git Commit 规范模板
├── CONTRIBUTING.md             # 规范化 GitHub 提交与协作指南
├── LICENSE
└── README.md
```

---

## 快速开始

本项目为纯静态前端工程，无需 `npm install` 或打包构建：

1. **直接本地打开**：克隆仓库后，双击打开根目录下的 `index.html` 即可在 Chrome / Edge / Firefox 中使用全部功能（离线可用，公式与 3D 引擎均内置本地渲染）。
2. **本地 HTTP 服务（推荐）**：
   ```bash
   npx serve .
   # 或使用 Python
   python -m http.server 8080
   ```
   随后访问 `http://localhost:8080`。

---

## 代码提交规范

本项目遵循 **Conventional Commits** 规范化提交约定，详见 [CONTRIBUTING.md](CONTRIBUTING.md)。  
建议在本地克隆后启用仓库内置的 Commit 模板：

```bash
git config commit.template .gitmessage
```
