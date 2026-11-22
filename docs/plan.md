# Transformer 交互式白盒全景演进平台 (Transformer Visualizer & Step-by-Step Inspector)
## 项目架构与实施规划方案 (plan.md)

---

## 1. 项目愿景与设计理念 (Project Vision & Philosophy)

### 1.1 项目定位
本项目旨在打造一个**深度白盒化（White-Box）、强交互性、单步可控（Step-by-Step）的 Transformer 架构全景可视化与教学演示应用**。
用户不仅可以在输入层自由输入任意文本语句，更能如同调试代码（Debug）一般，通过**“下一步（Next Step）”**与**“上一步（Previous Step）”**控制器，实时透视文本在 Transformer 的每一个内部节点、每一层矩阵变换中的**张量维度流转、数学公式代入、中间计算数值演变**。

### 1.2 核心价值主张
1. **彻底拒绝黑盒（Zero Black-Box）**：完全暴露从输入表示、编码器多头注意力、残差归一化、前馈网络，到解码器因果掩码自注意力、交叉注意力以及词表生成的每一个关键节点。
2. **极细粒度的单步演进推导（Step-by-Step Numerical Walkthrough）**：结合 Google 文档中的高精度数学推演，把冷冰冰的矩阵相乘拆解为直观的算术过程（如 $QK^T$ 点积、缩放除法、Softmax 归一化比例、加权求和等）。
3. **宏观历史与范式革命（History & Paradigm Shift）**：完整回溯从 RNN 循环递推的无法并行与信息遗忘瓶颈、CNN 局部感受野的距离局限，到 2017 年《Attention Is All You Need》实现 $O(1)$ 全局交互的划时代飞跃，再到现代大模型（BERT、GPT、LLaMA、Pre-LN、RMSNorm、ViT）的完整技术演进树。
4. **双尺度实验模式（Dual Simulation Modes）**：
   - **教学微型模式（Toy Model）**：$d_{model}=4, h=2, d_k=2, d_{ff}=8$，全矩阵数值小巧直观，支持用户心算验证，完全复现参考文档中的“我 喜欢 猫”及“AI”等典型算例。
   - **标准工程模式（Base Model）**：$d_{model}=512, h=8, d_k=64, d_{ff}=2048$，展示真实工业级模型张量 Shape 流转与高维表示特性。

---

## 2. 知识库提取与核心依据 (Google Docs Knowledge Base Synthesis)

依据已读取并分析的 4 份 Google 核心技术文档，系统规划将严格对齐以下权威内容：

| 模块文档 | 核心知识点与实现映射 | 系统对应模块 |
| :--- | :--- | :--- |
| **《Transformer 演进史》** | RNN $h_t=f(W_x x_t + W_h h_{t-1})$ 时序依赖与无并行瓶颈；LSTM 门控与 $O(n)$ 衰减路径；CNN $O(n/k)$ 感受野限制；2014 Seq2seq + Attention；2017 Vaswani 等 8 位作者与《Attention Is All You Need》；Encoder-only (BERT)、Decoder-only (GPT/LLaMA)、Encoder-Decoder (T5)；Post-LN $\to$ Pre-LN $\to$ RMSNorm $\to$ Mix-LN；Vision Transformer 与多模态扩散模型。 | **模块一：历史与演进专区 (History & Comparison)** |
| **《Transformer 原理》** | 编码器-解码器宏观拓扑 ASCII 数据流；词嵌入缩放 $\sqrt{d_{model}}$；正余弦绝对位置编码几何级数；Q/K/V 解耦；缩放因子 $\sqrt{d_k}$ 方差拉回；Padding Mask 与因果掩码；FFN 4 倍维度扩张 ($512 \to 2048 \to 512$)；解码器交叉注意力输入解耦；全流程张量维度流转速查表。 | **模块二：全景架构拓扑图 (Topology Canvas)** |
| **《Transformer 数学公式》** | **5 大核心公式及手把手数值演练**：<br>1. PE 计算（"喜欢" $pos=1, d_{model}=4$ 得到 $[0.84, 0.54, 0.01, 1.00]$）<br>2. Scaled Dot-Product（"我","喜欢" 点积 $\to$ 缩放 $\to$ Softmax 67%/33% 与 20%/80% $\to$ 加权输出）<br>3. MHA 多头拆分与拼接 Concat $\times W^O$<br>4. LayerNorm 均值方差归一化与 $\gamma, \beta$ 仿射<br>5. FFN $xW_1+b_1 \to \text{ReLU} \to W_2+b_2$ 变换。 | **模块三：单步推导与张量演变引擎 (Step Engine)** |
| **《Transformer 框架解析》** | 思维导图多级层级结构；Embedding 查表与缩放（"AI" 词向量演变）；解码器因果掩码 $3 \times 3$ 负无穷相加与 Softmax 截断；中英跨塔交叉注意力源端语义抽取；输出分类头 $W_{vocab}$ 投影与英文译词 Softmax 概率决策（Logits $[2.0, 1.0, 0.1] \to 65.8\%$ 贪婪搜索逐词译出 `"I" -> "like" -> "cats"`）。 | **模块四：公式与参数检视器 (Formula Inspector)** |

---

## 3. 系统核心功能架构 (System Architecture & Feature Modules)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        Transformer 白盒交互演进平台 Web 应用架构                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
                                            │
    ┌───────────────────────┬───────────────┴───────────────┬────────────────────────┐
    ▼                       ▼                               ▼                        ▼
【1. 历史演化与范式对比】  【2. 交互拓扑全景图】        【3. 单步推进推导引擎】   【4. 深度公式与数值检视】
 · RNN/CNN/Transformer  · 经典双塔 SVG 拓扑      · 输入文本 Tokenizer       · KaTeX 动态公式渲染
   动态机制对比动画        · 节点高亮与数据流飞线    · 状态机单步步进控制       · 参数定义与物理含义
 · 复杂度与信息距离表    · 节点悬浮卡片           · 张量变化热力图矩阵       · 真实代入算例数值推导
 · 现代大模型演进树      · 模块快速跳跃追踪       · 矩阵乘法点对点连线       · 中英文词表与自回归演示
```

### 3.1 模块一：序列建模历史与演进专区 (History & Evolution)
该模块旨在以可视化对比与历史叙事的方式，帮助用户深刻理解 **“为什么是 Transformer？”** 以及 **“它如何开启了大模型时代？”**。
1. **三维范式交互式对比演示**：
   - **RNN (循环神经网络)**：展示时间步 $t$ 对 $t-1$ 的严格串行依赖，以流水线动画展现为何 GPU 无法并行，并演示当序列拉长时早期记忆在多重非线性映射中的渐进衰减。
   - **CNN (卷积神经网络)**：展示滑动窗口卷积核与多层膨胀卷积（Dilated Conv），直观演示感受野覆盖长距离时所需的树状层级开销 $O(n/k)$ 或 $O(\log_k n)$。
   - **Transformer (自注意力)**：展示全图直接交互，任意两词之间路径恒为 $O(1)$，矩阵乘法在 GPU 上瞬时全序列并行。
2. **核心指标对比雷达/速查表**：
   - 比较每层计算复杂度、顺序操作最少步数、两点间最大路径长度、GPU 并行度。
3. **大模型演化全景族谱（Interactive LLM Tree）**：
   - **2014**：Bahdanau Seq2seq + Attention（注意力作为 RNN 的辅助检索件）。
   - **2017**：Vaswani 等 8 位作者发表《Attention Is All You Need》，模型诞生，彻底革新结构。
   - **三大主流分化路线**：
     - **Encoder-only**：BERT（双向掩码，精于语义理解、分类与检索）。
     - **Decoder-only**：GPT-1/2/3/4、LLaMA、Mistral（因果自回归，统一生成式大模型基座）。
     - **Encoder-Decoder**：T5、BART（兼顾双向编码与单向生成，用于机器翻译与摘要）。
   - **工程与稳定性演进路线**：
     - 归一化位置：Post-LN $\to$ Pre-LN（打造无损梯度高速通道）$\to$ Mix-LN。
     - 归一化算子：LayerNorm $\to$ RMSNorm（剔除中心化平移，降低开销）。
     - 跨模态扩展：Vision Transformer (ViT)、DALL-E、Stable Diffusion 3、Sora。

---

### 3.2 模块二：全景拓扑图与交互中枢 (Architecture Topology Canvas)
全景展示 Transformer 标准 Encoder-Decoder 结构，每个节点均支持状态交互与视觉反馈。
1. **可交互的 SVG 架构流图**：
   - 左塔（Encoder）：Input Embedding $\to$ Positional Encoding $\to$ Multi-Head Attention $\to$ Add & LayerNorm $\to$ Feed-Forward $\to$ Add & LayerNorm $\to$ 输出编码特征矩阵 $H_{enc}$。
   - 右塔（Decoder）：Output Embedding (Shifted Right) $\to$ Positional Encoding $\to$ Masked Multi-Head Attention $\to$ Add & LayerNorm $\to$ Cross-Attention (接收 $H_{enc}$) $\to$ Add & LayerNorm $\to$ Feed-Forward $\to$ Add & LayerNorm $\to$ Linear $\to$ Softmax $\to$ 概率输出。
2. **数据流动态高亮**：
   - 当单步推演进行到某个具体子层时，拓扑图中的对应节点触发**发光呼吸动效**，连接线展现动态流动粒子，明确标识当前处于架构的哪一部分。
3. **点击任意节点直达（Jump-to-Node）**：
   - 允许用户跳过连续步进，直接点击拓扑图中的任意节点（如“交叉注意力”或“FFN”），工作台将直接同步至该节点的输入与输出张量。

---

### 3.3 模块三：单步推进推导引擎 (Step-by-Step Evolution Engine)
这是整个应用的核心交互引擎，由**有限状态机（Finite State Machine, FSM）**驱动，按次序分解为 **14 个离散推导步骤**。

```mermaid
flowchart TD
    S1[Step 1: 文本分词与词表查找] --> S2[Step 2: 词嵌入向量与根号d缩放]
    S2 --> S3[Step 3: 正余弦位置编码与叠加]
    S3 --> S4[Step 4: Q/K/V 线性投影与分头]
    S4 --> S5[Step 5: 缩放点积 QK^T / sqrt_dk 打分]
    S5 --> S6[Step 6: Softmax 归一化注意力热力图]
    S6 --> S7[Step 7: 值的加权聚合与多头 Concat 融合]
    S7 --> S8[Step 8: 残差相加与层归一化 Add & LN]
    S8 --> S9[Step 9: FFN 前馈网络升维-ReLU-降维]
    S9 --> S10[Step 10: 编码器顶层上下文矩阵产出]
    S10 --> S11[Step 11: 解码端输入与因果掩码遮蔽]
    S11 --> S12[Step 12: 跨层交叉注意力 Cross-Attention]
    S12 --> S13[Step 13: 线性投影头投影至词表 Logits]
    S13 --> S14[Step 14: Softmax 概率归一化与自回归生成]
```

#### 步进运行控制台 (Step Controller)
- **控制按钮组**：
  - `[上一步 (Previous)]`：回滚到上一状态，保留所有中间张量。
  - `[下一步 (Next Step)]`：核心推进功能，执行下一个节点的运算，播放张量演变过渡动画。
  - `[自动播放 / 暂停 (Auto-Play / Pause)]`：自动以可调节间隔（0.5s ~ 3s）依次推演全流程。
  - `[重置 (Reset)]`：清空推导状态，回到文本输入层。
  - `[模式切换 (Mode Switch)]`：切换“教学微型模式 (Toy)”与“工业标准模式 (Base)”。
- **步骤时间轴指示器 (Step Stepper Timeline)**：
  - 顶部或侧边显示当前步数（例如 `Step 5 / 14：缩放点积注意力评分计算`），带进度百分比与快速跳转锚点。

#### 14 个离散推导步骤详细规约：
1. **Step 1：文本分词与 Token 映射**
   - 输入文本（例："我 喜欢 猫" 或用户自定义短句），切分为离散词元序列 $[x_0, x_1, \dots]$。
   - 映射到词表索引 ID（如：$[102, 354, 88]$）。
2. **Step 2：词嵌入（Token Embedding）与 $\sqrt{d_{model}}$ 尺度缩放**
   - 查表提取嵌入向量 $W_E[ID]$。
   - 乘以缩放系数 $\sqrt{d_{model}}$（在 Toy 模式中 $\sqrt{4}=2$，如参考文档中 $[0.5, -0.2, 0.1, 0.8] \times 2 = [1.0, -0.4, 0.2, 1.6]$）。
   - 解析为何缩放：抵消后续位置编码在数值尺度上的主导干扰。
3. **Step 3：正余弦绝对位置编码（Positional Encoding）注入**
   - 按三角函数公式为每个位置 $pos$ 计算偶数维 $\sin$ 与奇数维 $\cos$。
   - 展示波长几何级数递增的物理含义（时钟指针效应）。
   - 执行矩阵加法：$X = X_{embed} + PE$。
4. **Step 4：Q/K/V 投影矩阵解耦与多头划分**
   - 输入矩阵 $X$ 与权重矩阵 $W^Q, W^K, W^V$ 相乘。
   - 将特征维度划分为 $h$ 个子空间（例如 Toy 模式中 $d_{model}=4 \to h=2, d_k=2$）。
5. **Step 5：缩放点积注意力相似度计算**
   - 矩阵点积：$S = Q \times K^T$，形成词与词两两关联的得分矩阵。
   - 缩放除法：$S / \sqrt{d_k}$。
   - 视觉演示点积绝对值随维度增大的方差扩散，以及除以 $\sqrt{d_k}$ 将方差重新校准为 1 的数值稳定过程。
6. **Step 6：Softmax 归一化注意力权重生成**
   - 逐行执行指数计算 $\exp(s_{ij})$ 与概率归一化，形成和为 100% 的注意力权重矩阵 $A$。
   - 以高亮色阶热力图（Attention Heatmap）展现各个词之间的相互关注强度。
7. **Step 7：值向量（Value）加权汇聚与多头融合**
   - 矩阵相乘：$A \times V$，得到融合了上下文的各头特征矩阵。
   - 多头横向拼接：$\text{Concat}(head_1, head_2, \dots)$。
   - 经过输出投影矩阵 $W^O$ 混合，恢复 $d_{model}$ 维度。
8. **Step 8：残差相加与层归一化（Add & LayerNorm）**
   - 残差相加：$X_{attn} + X_{in}$。
   - 沿特征通道计算均值 $\mu$ 与方差 $\sigma^2$。
   - 执行标准化并应用可学习仿射参数 $\gamma$ 和 $\beta$。
   - 对比展示 Post-LN 与 Pre-LN 的数据流向差异。
9. **Step 9：逐位置前馈网络（Position-wise FFN）通道混合**
   - 第一层全连接升维（$d_{model} \to d_{ff}=4d_{model}$）。
   - 激活函数截断（ReLU：$\max(0, z)$，负数归零）。
   - 第二层全连接降维（$d_{ff} \to d_{model}$）并准备进入残差归一化。
10. **Step 10：编码器堆叠完毕，输出全局上下文矩阵 $H_{enc}$**
    - 总结编码器输出张量，准备向解码器传递 $K$ 与 $V$。
11. **Step 11：解码器输入与因果掩码遮蔽（Masked MHA）**
    - 引入已生成的目标序列（Shifted Right）。
    - 注入下三角因果掩码（Causal Mask），将右上三角（未来位置）赋为 $-\infty$。
    - 演示经过 Softmax 后未来位置权重物理切断为严格的 $0.00$。
12. **Step 12：编码器-解码器交叉注意力（Cross-Attention）**
    - $Q$ 来自解码器当前层，$K$ 与 $V$ 来自编码器顶层 $H_{enc}$。
    - 展示跨序列注意力热力图（解码词如何精确检索源句中的关键词）。
13. **Step 13：线性投影头与 Logits 预测**
    - 解码器顶层向量通过全连接矩阵 $W_{vocab}$ 投影到整个词表大小 $V$ 上，产出每个候选词的未归一化打分。
14. **Step 14：Softmax 概率分布与自回归生成决策**
    - 计算全词表概率分布柱状图。
    - 模拟贪婪搜索（Greedy Search）选中概率最高词，并追加到目标序列，闭环自回归生命周期。

---

### 3.4 模块四：三联式视窗交互工作台 (Three-Pane Workbench UI/UX)
为了让用户在推进“下一步”时能够一目了然，界面采用专业级 IDE 式的三联分屏布局：

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│  Top Navigation: [模型全景演进] | [历史范式对比] | [样例预设: "我 喜欢 猫" / "AI"] | [模式: Toy / Base]      │
├───────────────────┬────────────────────────────────────────────────────┬───────────────────────────────┤
│   LEFT PANE       │                   CENTER PANE                      │          RIGHT PANE           │
│ 【架构拓扑与进度】 │            【数值演变与张量热力图画布】            │     【公式深度解析与推导演练】  │
│                   │                                                    │                               │
│ · 步骤控制器:     │ · 输入/输出张量卡片 (Tensor Cards)                 │ · LaTeX 核心公式 (KaTeX)      │
│   [上一步]        │ · 矩阵网格 (Matrix Grid with Values)               │   Attention(Q,K,V) = ...      │
│   [下一步]        │ · 交互热力图 (Attention Heatmap)                   │ · 变量物理意义与当前取值:     │
│   [自动播放]      │ · 单元格悬浮检视 (Tooltip Showing Calculation):    │   - d_k = 2 (缩放因子 1.414)  │
│                   │   "第 0 行第 1 列 = 1.0 × 0.0 + 0.0 × 1.0 = 0.0"   │   - 均值 μ = 6.0              │
│ · 编码器/解码器   │ · 动态高亮演变:                                    │   - 方差 σ² = 14.0            │
│   双塔拓扑缩略图   │   [前一状态张量] ───变换动效───► [当前状态张量]    │ · 真实代入推导演练步骤展示:   │
│   (实时高亮当前   │                                                    │   ① 点积计算                  │
│    激活节点)      │ · 张量 Shape 标注:                                 │   ② 缩放归一化                │
│                   │   (B, L, d_model) -> (B, h, L, d_k)                │   ③ Softmax 比例推导          │
└───────────────────┴────────────────────────────────────────────────────┴───────────────────────────────┘
```

---

## 4. 纯前端无后端张量仿真引擎设计 (Simulation Engine Specs)

为了保证网站无任何外部服务依赖、能够秒级交互、开箱即用，系统将内置一套**轻量级 JavaScript/TypeScript 张量运算与跟踪器（Lightweight Tensor Simulation Tracer）**。

### 4.1 数据结构接口契约 (TypeScript Interfaces)

```typescript
// 1. 张量结构
export interface TensorSnapshot {
  name: string;               // 张量名称，如 "Q_matrix", "Attention_Weights"
  shape: number[];            // 张量维度，如 [2, 2] 或 [1, 3, 4]
  data: number[][] | number[];// 具体数值（支持多维展开）
  labelsX?: string[];         // X 轴标签（词元名称），如 ["我", "喜欢"]
  labelsY?: string[];         // Y 轴标签
  description: string;        // 当前张量在模型中的语义解释
}

// 2. 算式推演明细
export interface CalculationDetail {
  formulaLatex: string;       // 标准 KaTeX 渲染公式
  variables: { [key: string]: { value: string | number; meaning: string } };
  arithmeticSteps: string[];  // 具体数值逐步代入文本，如 ["1.0 / 1.414 = 0.707", "e^0.707 = 2.028"]
  note?: string;              // 核心注意要点（如除以根号dk的目的、负无穷掩码的效果）
}

// 3. 单步状态机节点
export interface StepState {
  stepId: number;             // 步骤编号 (1 ~ 14)
  stepTitle: string;          // 步骤标题，如 "缩放点积注意力打分"
  blockType: 'input' | 'encoder' | 'decoder' | 'output';
  nodeId: string;             // 对应拓扑图中的节点 ID，如 "node_encoder_mha"
  inputs: TensorSnapshot[];   // 当前步骤的输入张量集
  outputs: TensorSnapshot[];  // 当前步骤的输出张量集
  calculation: CalculationDetail; // 详细计算推导
  insightMarkdown: string;    // 该步骤背后的设计哲学（如为什么做 Pre-LN，为什么做因果掩码）
}
```

### 4.2 内置预设算例（直接复现 Google Docs 经典推演）

1. **预设 1："我 喜欢 猫" (Toy Model)**
   - 词表：`{"<PAD>": 0, "我": 1, "喜欢": 2, "猫": 3, "很": 4}`
   - 超参数：$d_{model}=4, h=2, d_k=2, d_{ff}=8$
   - 核心参数初始化矩阵：内置预设权重（包含文档中第 19 页的 $PE$ 矩阵、$Q/K/V$ 投影矩阵、LayerNorm 的 $\gamma=[2,2,2,2], \beta=[1,1,1,1]$、FFN 的 $W_1, W_2$ 等）。
   - 用户推进每一步，所产生的数值与《Transformer 数学公式》文档的演算结果**100% 严密吻合**。
2. **预设 2："AI" (极简双维推演)**
   - 演示单个词元在词嵌入乘以 $\sqrt{d_{model}}$ 后的尺度变换、加上绝对位置编码后的数值演变，方便初学者建立第一直觉。
3. **用户自定义输入模式**：
   - 用户可输入任意中文或英文短句，系统通过内置轻量 Character/BPE Tokenizer 分词，并自动通过基于种子确定的线性变换生成自洽的数值推演，每一步数值均可点击回溯。

---

## 5. 项目分阶段落地实施路线图 (Phased Implementation Plan)

### 阶段一：项目工程初始化与轻量张量数学引擎 (Phase 1: Foundation & Math Engine)
- [x] 初始化现代单页 Web 项目（HTML5 / CSS3 / JavaScript 模块化架构，支持直接双击 `index.html` 离线运行或静态服务部署）。
- [x] 封装轻量张量运算内核（`js/math-engine.js`）：矩阵乘法（Matmul）、转置（Transpose）、Softmax、LayerNorm、ReLU、正余弦位置编码发生器。
- [x] 实现张量跟踪器（Tensor Tracer）：在计算过程中自动捕获每个中间状态的 Shape、数值数组及算术推导日志。

### 阶段二：单步状态机与核心管线开发 (Phase 2: Pipeline FSM & Step Controller)
- [x] 构建包含 14 个离散推导步骤的有限状态机调度器（`js/math-engine.js` & `js/app.js`）。
- [x] 接入并严格校对 4 份 Google 文档中的真实算例数据（Embedding 缩放、PE、点积缩放除法、Softmax 分布、多头拼接、LayerNorm、FFN、因果掩码、分类头）。
- [x] 完成控制器逻辑：`NextStep()`、`PrevStep()`、`AutoPlay(interval)`、`JumpToStep(stepId)`、`Reset()`。

### 阶段三：三联式交互工作台与张量热力图组件 (Phase 3: Visualizer Studio UI)
- [x] **左侧拓扑面板**（`js/topology-renderer.js`）：绘制高保真 SVG Transformer 双塔架构图，接入当前活跃节点的动态高亮呼吸灯与粒子流动特效。
- [x] **中间张量看板**（`js/app.js`）：开发动态网格（Matrix Grid）与注意力热力图（Attention Heatmap），支持单元格数值鼠标悬停（Hover Tooltip）查看具体的点积相乘相加过程。
- [x] **右侧公式检视面板**（`js/app.js`）：引入 KaTeX 渲染高质量数学公式，动态展示参数定义表与每一步的真实数值代入过程。

### 阶段四：序列模型历史演化与范式革命专区 (Phase 4: History & Evolution Arena)
- [x] 开发 RNN vs CNN vs Transformer 的动态演练对比器（`js/history-arena.js`）：
  - RNN 串行递推与并行障碍动画（含早期记忆衰减进度条）。
  - CNN 局部感受野与长距离覆盖动画。
  - Transformer $O(1)$ 常数路径与全局直连动画。
- [x] 构建技术演进树（BERT / GPT 系列 / LLaMA / Post-LN vs Pre-LN / RMSNorm / ViT）及全流程动态张量维度沙盘。

### 阶段五：整体测试、体验微调与用户文档交付 (Phase 5: Polish & Deliver)
- [x] 跨设备自适应响应式布局微调与暗色实验室 / 学术白皮书双主题一键切换（`css/styles.css`）。
- [x] 预置快速上手提示与键盘方向键（`←` / `→`）单步快捷键支持。
- [x] 完成全部数值校验与项目交付。

---

## 6. 验证与验收标准 (Verification & Acceptance Criteria)

1. **功能完整性**：
   - 用户能在输入框键入文本，点击“开始推导”后进入单步推进模式。
   - 连续点击“下一步”，能够依次完整穿透 14 个节点直至自回归概率输出。
   - 每一节点均清晰展示：**节点名称、张量 Shape 变换、矩阵数值分布、KaTeX 数学公式、具体数值代入过程**。
2. **数学严谨性**：
   - 针对预设的“我 喜欢 猫”与“AI”算例，系统中每一步计算出来的浮点数与 Google 上传文档中的推演数据保持一致。
3. **教学与科普深度**：
   - 历史专区能准确说清 RNN 无法并行的原因（$h_t$ 依赖 $h_{t-1}$）以及 CNN 感受野随距离增长的痛点，深刻展现自注意力机制 $O(1)$ 交互的革命性意义。
4. **易用性与流畅度**：
   - 前端页面无需任何后端服务部署，流畅运行，单步切换过渡时间小于 100ms。

---
*本计划文档基于用户上传至 Google 文档的《Transformer 原理》、《Transformer 数学公式》、《Transformer 框架解析》、《Transformer 演进史》进行深度梳理设计，作为后续开发实现的基准指导文档。*