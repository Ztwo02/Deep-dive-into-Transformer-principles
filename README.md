<div align="center">

# Deep-dive into Transformer Principles

### Transformer 白盒全景演进工作台 · 现代 LLM 全链路 3D 空间透视

<p>
  <strong>一套纯前端、零构建依赖、支持完全离线运行的交互式 Transformer 与现代大语言模型（LLM）原理学习与 3D 可视化实验平台</strong>
</p>

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Dependencies-Zero%20(Vanilla%20JS%20%2F%20Canvas)-10b981.svg" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Math%20Engine-Built--in%20Offline%20TeX-8b5cf6.svg" alt="Offline Math Engine" />
  <a href="https://github.com/Ztwo02/Deep-dive-into-Transformer-principles/stargazers"><img src="https://img.shields.io/github/stars/Ztwo02/Deep-dive-into-Transformer-principles?style=social" alt="GitHub Stars" /></a>
  <a href="https://github.com/Ztwo02/Deep-dive-into-Transformer-principles/commits/main"><img src="https://img.shields.io/github/last-commit/Ztwo02/Deep-dive-into-Transformer-principles" alt="GitHub Last Commit" /></a>
</p>

<p>
  <a href="#-效果预览">效果预览</a> ·
  <a href="#-核心功能模块">核心功能</a> ·
  <a href="#-llm-全景-3d-空间结构与训练推理演进图">LLM 全景 3D</a> ·
  <a href="#-快速开始">快速开始</a> ·
  <a href="#-目录结构">目录结构</a> ·
  <a href="#-参与贡献">参与贡献</a>
</p>

</div>

---

## 📖 项目简介

**Deep-dive-into-Transformer-principles** 致力于将大语言模型从「黑盒公式」变成「可拆解、可旋转、可单步推演的白盒空间」。项目采用**双轨互补设计**：

1. **经典 Transformer 白盒推演工作台（[index.html](index.html) / [transformer_3d.html](transformer_3d.html) / [transformer_video.html](transformer_video.html)）**  
   以中译英算例（如「`我 喜欢 猫` → `I like cats`」）贯穿 14 个核心步骤，打通分词嵌入、位置编码、`Q/K/V` 矩阵演算、多头注意力、残差归一化（`Post-LN` / `Pre-LN`）、前馈网络与自回归生成的完整数学链路。
2. **现代 LLM 全生命周期 3D 空间全景图（[LLM全景3D空间结构与训练推理演进图.html](LLM%E5%85%A8%E6%99%AF3D%E7%A9%BA%E9%97%B4%E7%BB%93%E6%9E%84%E4%B8%8E%E8%AE%AD%E7%BB%83%E6%8E%A8%E7%90%86%E6%BC%94%E8%BF%9B%E5%9B%BE.html)）**  
   在三维立体空间中串联 **2017 双塔 vs 现代 Decoder-Only 单塔**、**预训练（Pre-training）**、**SFT 指令微调**、**LoRA / QLoRA 低秩旁路**、**PPO 四模型对齐**、**DPO / GRPO 与 Agentic-RL 沙箱闭环** 以及 **Prefill / Decode 与 KV Cache 推理加速** 8 大视图。

### ✨ 核心亮点

- **⚡ 零构建、完全离线可用**：纯原生 HTML5 / CSS3 / ES6+ 与 Canvas 2D 软光栅 3D 渲染，无需 Node.js、打包工具或后端服务，双击 HTML 文件即可运行，亦可直接托管至 GitHub Pages。
- **🧮 内置零依赖离线 TeX 公式引擎**：3D 全景视图自带离线 TeX-to-HTML 数学公式渲染器，不依赖外部 CDN（即使断网环境公式也清晰完整）；主工作台亦具备 KaTeX 本地降级方案。
- **🏷️ 3D 外置空间标注 + 折线引线防遮挡**：支持「外置标注 / 精简名称 / 仅编号」三档切换，通过外置空间排布与肘形折线引线避免文字遮挡 3D 模型结构。
- **🌊 时序流向脉冲可视化（`① → ② → ③ → ④ → ⑤`）**：内置「顺序流动」动画按数据与梯度真实传递顺序依次点亮链路节点，直观呈现训练前向/反向传播与推理 KV 复用路径。
- **🖥️ 沉浸全屏与 URL Hash 深链分享**：支持 `F` 键一键沉浸模式、层间爆炸展开滑块、视角预设（等轴/正视/侧视/俯视）以及通过 URL Hash 参数直接定位特定模式与模块。

---

## 🖼️ 效果预览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/llm-panorama-all.png" alt="LLM 全景总图 3D 预览" width="100%" />
      <br />
      <sub><strong>视图 0 · 全景总图 (<code>#all</code>)</strong>：架构演进 × 训练对齐 × 推理加速全局空间定位</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/llm-panorama-dpo-grpo.png" alt="DPO GRPO 与 Agentic-RL 3D 预览" width="100%" />
      <br />
      <sub><strong>视图 6 · DPO / GRPO &amp; Agentic-RL (<code>#dpo_grpo</code>)</strong>：外置标注与 ①→⑤ 顺序流动闭环</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/llm-panorama-lora.png" alt="LoRA 与 QLoRA 3D 预览" width="100%" />
      <br />
      <sub><strong>视图 4 · LoRA / QLoRA 旁路 (<code>#lora</code>)</strong>：冻结主干权重 + 低秩 <code>ΔW = B·A</code> 热更新</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/llm-panorama-infer.png" alt="推理与 KV Cache 3D 预览" width="100%" />
      <br />
      <sub><strong>视图 7 · 推理 &amp; KV Cache (<code>#infer</code>)</strong>：Prefill 并行建缓存与 Decode 逐 Token 复用对比</sub>
    </td>
  </tr>
</table>

> 🎬 仓库同时附带预渲染的 1080p 数据流动演示视频：[transformer_flow_demo.mp4](transformer_flow_demo.mp4)（可在浏览器内通过 [transformer_video.html](transformer_video.html) 交互控制倍速播放）。

---

## 🧩 核心功能模块

| 模块 | 入口文件 / 视图 | 核心能力 |
| :--- | :--- | :--- |
| **🌌 LLM 全景 3D 演进图** | [LLM全景3D空间结构与训练推理演进图.html](LLM%E5%85%A8%E6%99%AF3D%E7%A9%BA%E9%97%B4%E7%BB%93%E6%9E%84%E4%B8%8E%E8%AE%AD%E7%BB%83%E6%8E%A8%E7%90%86%E6%BC%94%E8%BF%9B%E5%9B%BE.html) | 8 大 3D 交互场景串联现代 LLM 架构、预训练/SFT/LoRA/PPO/DPO/GRPO/Agentic-RL 与 KV Cache 推理全链路；内置离线 TeX 公式解析与顺序流动演示 |
| **🔬 单步推演工作台** | [index.html](index.html) (`单步推演`) | 以「`我 喜欢 猫` → `I like cats`」等中译英算例，14 步透视分词、词嵌入缩放、正余弦 PE、`Q/K/V` 投影、缩放点积注意力、多头融合、`Post-LN / Pre-LN`、FFN 与因果自回归生成 |
| **🧠 底层原理解析** | [index.html](index.html) (`原理解析`) | 7 节独立原理精讲（从 RNN/CNN 瓶颈、位置编码与 RoPE、`Q/K/V` 分工与多头并行、残差高速路与 RMSNorm、FFN/SwiGLU 到 KV Cache/GQA），配直观交互实验 |
| **📐 数学公式推导** | [index.html](index.html) (`公式推导`) | 7 个规范数学推导专题，所有符号可点击查看物理意义（使用直观 `×` 逐位乘），内置可编辑 2×2 矩阵手算台与 `12d² / 6N` 算力预算器 |
| **🧊 3D 双塔空间透视** | [transformer_3d.html](transformer_3d.html) | 参考 *Attention Is All You Need* (2017) 原论文 Fig. 1 构建的独立 3D 双塔交互空间，支持 `N=1/3/6` 堆叠、立体爆炸展开与多头 Z 轴张开 |
| **🎬 60s 动态数据流演示** | [transformer_video.html](transformer_video.html) | 12 个架构节点 60 秒公式与数值演变播放器，支持拖拽进度条、`0.25x–1.5x` 变速播放、缩放追踪与视频导出 |
| **🏛️ 演进史 & 维度沙盘** | [index.html](index.html) (`演进史` / `维度沙盘`) | 对比 Bahdanau Seq2seq、BERT、GPT / LLaMA 演进路线，以及批量全流程张量维度（Shape）实时计算沙盘 |
| **📖 交互式使用说明** | [User.html](User.html) | 面向初学者的界面操作指南、学习路径建议与核心公式速查手册 |

---

## 🌌 LLM 全景 3D 空间结构与训练推理演进图

该模块专为从零构建 LLM 全景空间心智模型而设计，支持 8 个主题视图的一键切换与逐层下钻：

### 8 大交互式 3D 视图

| 快捷键 | Hash 模式 | 视图名称 | 重点透视内容 |
| :---: | :--- | :--- | :--- |
| `0` | `#all` | **全景总图** | 双塔 vs 单塔、预训练、SFT/LoRA、RLHF/GRPO、推理 KV Cache 一图串联 |
| `1` | `#compare` | **双塔 vs 单塔** | 2017 Encoder-Decoder 双塔 vs 现代 Decoder-Only 单塔（`Pre-LN / RMSNorm`、`RoPE`、`GQA`、`SwiGLU / MoE`） |
| `2` | `#pretrain` | **预训练** | Next-Token Prediction、下三角 Causal Mask、全序列交叉熵损失与全参数梯度更新 |
| `3` | `#sft` | **SFT 微调** | 指令微调格式与 Prompt Loss Mask（仅对 Assistant 回复 Token 计算梯度） |
| `4` | `#lora` | **LoRA 旁路** | 冻结主干预训练权重（支持 4-bit NF4 QLoRA），旁路注入低秩矩阵 `ΔW = B·A` |
| `5` | `#ppo` | **PPO 四楼** | Actor / Critic / Reference / Reward 四模型协同工作流、GAE 优势估计与 KL 散度惩罚 |
| `6` | `#dpo_grpo` | **DPO / GRPO** | 无 Critic 偏好优化（DPO）、组内相对优势采样（GRPO）以及 Agentic-RL 沙箱工具调用与 Observation Mask 回填 |
| `7` | `#infer` | **推理 & KV** | Prefill 并行建表 vs Decode 自回归逐 Token 复用、显存带宽瓶颈与 GQA / PagedAttention 压缩机制 |

### 鼠标与键盘快捷键

| 操作 / 按键 | 功能说明 |
| :--- | :--- |
| **左键拖拽** | 360° 旋转 3D 观察视角 |
| **右键拖拽 / `Shift` + 左键** | 在 2D 屏幕空间平移模型中心 |
| **鼠标滚轮** | 缩放观察距离（`0.5x – 3.0x`） |
| **双击画布** | 平滑复原默认等轴视角 |
| **单击层级或标签** | 选中对应模块并自动展开底部详细原理、数据流步骤与数学公式 |
| **`0` – `7`** | 快速切换对应编号的 8 大演进视图 |
| **`←` / `↑` 与 `→` / `↓`** | 按当前视图流程顺序高亮上一步 / 下一步模块 |
| **`Space`** | 开启 / 暂停当前视图的自动顺序导览 |
| **`D`** | 展开 / 收起底部公式与详情面板 |
| **`F`** | 切换沉浸全屏模式（隐藏周边工具栏，专注 3D 空间观察） |
| **`R`** | 重置相机视角与缩放比例 |
| **`Esc`** | 退出沉浸全屏，或取消当前模块选中与导览 |

### URL Hash 深链定位（Deep Linking）

支持通过 URL Hash 直接分享或书签保存精确的观察状态，格式为：

```text
#<mode>&sel=<item-id>&view=<iso|front|side|top>&explode=<0.9..2.0>&zen=1
```

示例链接：
- 全局总览（等轴视角）：`LLM全景3D空间结构与训练推理演进图.html#all&view=iso`
- LoRA 旁路展开 1.4 倍：`LLM全景3D空间结构与训练推理演进图.html#lora&explode=1.4`
- DPO / GRPO 与 Agentic-RL 视图：`LLM全景3D空间结构与训练推理演进图.html#dpo_grpo&view=iso`
- 推理 KV Cache 沉浸正视图：`LLM全景3D空间结构与训练推理演进图.html#infer&view=front&zen=1`

---

## 🗺️ 推荐学习路径

1. **第 1 步 · 建立单步直觉**：打开 [index.html](index.html)，用默认算例「`我 喜欢 猫` → `I like cats`」完整走一遍 14 步推演，观察每一步张量形状如何变化。
2. **第 2 步 · 掌握经典双塔与数学推导**：切换至 [transformer_3d.html](transformer_3d.html) 与 `index.html` 的「原理解析 / 公式推导」标签页，弄清残差高速路、缩放因子 $\sqrt{d_k}$ 与 `Post-LN / Pre-LN` 差异。
3. **第 3 步 · 打通现代 LLM 训练与推理全链路**：打开 [LLM全景3D空间结构与训练推理演进图.html](LLM%E5%85%A8%E6%99%AF3D%E7%A9%BA%E9%97%B4%E7%BB%93%E6%9E%84%E4%B8%8E%E8%AE%AD%E7%BB%83%E6%8E%A8%E7%90%86%E6%BC%94%E8%BF%9B%E5%9B%BE.html)，按 `1 → 2 → 3 → 4 → 5 → 6 → 7` 顺序结合「顺序流动」动画理解从预训练到 Agentic-RL 与 KV Cache 的演进脉络。
4. **第 4 步 · 深度文档复盘**：阅读 [docs/Transformer架构底层原理与全套数学公式推导分析.md](docs/Transformer%E6%9E%B6%E6%9E%84%E5%BA%95%E5%B1%82%E5%8E%9F%E7%90%86%E4%B8%8E%E5%85%A8%E5%A5%97%E6%95%B0%E5%AD%A6%E5%85%AC%E5%BC%8F%E6%8E%A8%E5%AF%BC%E5%88%86%E6%9E%90.md) 与 [docs/USER_GUIDE.md](docs/USER_GUIDE.md) 巩固细节。

---

## 🚀 快速开始

本项目为**纯静态前端工程**，无需 `npm install` 或任何构建步骤：

### 方式一：本地直接打开（推荐离线学习）

```bash
git clone https://github.com/Ztwo02/Deep-dive-into-Transformer-principles.git
cd Deep-dive-into-Transformer-principles
```

克隆后，直接使用浏览器（Chrome / Edge / Firefox）双击打开：
- [index.html](index.html) —— Transformer 白盒推演主工作台
- [LLM全景3D空间结构与训练推理演进图.html](LLM%E5%85%A8%E6%99%AF3D%E7%A9%BA%E9%97%B4%E7%BB%93%E6%9E%84%E4%B8%8E%E8%AE%AD%E7%BB%83%E6%8E%A8%E7%90%86%E6%BC%94%E8%BF%9B%E5%9B%BE.html) —— LLM 全景 3D 空间结构与训练推理演进图

### 方式二：启动本地 HTTP 服务

```bash
# Node.js
npx serve .

# 或使用 Python 3
python -m http.server 8080
```

随后在浏览器访问 `http://localhost:8080`（点击顶栏「🌌 LLM全景3D」即可进入 3D 全景图）。

### 方式三：部署至 GitHub Pages

1. Fork 本仓库或在仓库中进入 **Settings → Pages**。
2. Source 选择 **Deploy from a branch**，分支选择 `main`，目录选择 `/ (root)` 并保存。
3. 数十秒后即可通过 `https://<你的用户名>.github.io/Deep-dive-into-Transformer-principles/` 在线访问。

---

## 📁 目录结构

```text
Deep-dive-into-Transformer-principles/
├── index.html                                    # 主应用入口（单步推演 / 原理解析 / 公式推导 / 演进史 / 维度沙盘）
├── LLM全景3D空间结构与训练推理演进图.html         # 现代 LLM 全生命周期 3D 空间结构与训练/推理演进图（8 视图 + 离线公式引擎）
├── transformer_3d.html                           # 经典 2017 Transformer 双塔架构 3D 透视空间
├── transformer_video.html                        # 60s 动态数据流与公式演变播放器
├── transformer_flow_demo.mp4                     # 预渲染 1080p 架构数据流演示视频
├── User.html                                     # 交互式新手操作与核心公式说明书
├── css/
│   └── styles.css                                # 暖白极简 & 深灰学术双主题样式表
├── js/
│   ├── math-engine.js                            # 14 步中译英矩阵数值演算引擎
│   ├── topology-renderer.js                      # 双塔架构 SVG 拓扑图渲染器
│   ├── principles-lab.js                         # 「原理解析」7 节交互实验模块
│   ├── derivations-lab.js                        # 「公式推导」7 专题分步推导与数值验算模块
│   ├── history-arena.js                          # 演进史与张量维度沙盘模块
│   └── app.js                                    # 主控调度与视图状态管理
├── docs/
│   ├── images/                                   # README 预览截图资源
│   │   ├── llm-panorama-all.png
│   │   ├── llm-panorama-dpo-grpo.png
│   │   ├── llm-panorama-lora.png
│   │   └── llm-panorama-infer.png
│   ├── Transformer架构底层原理与全套数学公式推导分析.md
│   ├── USER_GUIDE.md
│   └── plan.md
├── .github/
│   └── pull_request_template.md                  # PR 描述规范模板
├── .gitattributes
├── .gitignore
├── .gitmessage                                   # Git Commit 提交规范模板
├── CONTRIBUTING.md                               # 贡献者指南
├── LICENSE                                       # MIT 开源许可证
└── README.md
```

---

## 🛠️ 技术栈与架构设计

- **核心渲染**：HTML5 + CSS3 + 原生 ES6 JavaScript（无任何框架或运行时打包依赖）
- **3D 空间引擎**：基于 Canvas 2D 构建的轻量级软件 3D 投影与深度排序管线（Painter's Algorithm + 视角插值 + 肘形折线外置标签布局避让算法）
- **数学公式排版**：
  - `LLM全景3D空间结构与训练推理演进图.html`：内置零外部依赖 TeX-to-HTML 解析引擎，支持分数、上下标、矩阵、希腊字母与高亮变量完全离线渲染
  - `index.html`：默认采用 KaTeX 排版，并在断网或加载受限时自动降级为本地公式格式渲染

---

## 🤝 参与贡献

欢迎通过 Issue 或 Pull Request 共同完善模型结构可视化、补充公式推导算例或优化交互体验！

本项目遵循 **Conventional Commits** 规范化提交约定，详细说明请参阅 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [PR 模板](.github/pull_request_template.md)。  
建议在本地克隆后启用仓库内置的 Commit 模板：

```bash
git config commit.template .gitmessage
```

提交格式示例：

```text
feat(3d): add sliding window attention flow animation
fix(derivations): correct softmax temperature scaling hint
docs(readme): refine keyboard shortcuts description
```

---

## 📄 开源协议与致谢

- 本项目基于 [MIT License](LICENSE) 开源（Copyright © 2026 zzzztwo）。
- 架构设计与数学推演参考自：
  - *Attention Is All You Need* (Vaswani et al., 2017)
  - 现代开源大语言模型架构实践（LLaMA、Qwen、DeepSeek 系列模型中的 `RMSNorm`、`RoPE`、`GQA`、`SwiGLU`、`MoE`、`DPO`、`GRPO` 与 `KV Cache` 优化范式）

<div align="center">
  <sub>如果这个可视化工具帮助你看懂了 Transformer 与 LLM 的内部世界，欢迎点亮右上角 ⭐ Star 支持项目！</sub>
</div>
