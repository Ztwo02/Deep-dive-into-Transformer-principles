# Transformer 架构底层原理与全套数学公式推导分析

在深度学习与自然语言处理的发展史上，Transformer 架构的诞生标志着序列建模范式从“时序递推”向“全局关系图谱映射”的根本转变。通过彻底摒弃循环神经网络的时间步依赖与卷积神经网络的局部感受野限制，Transformer 利用纯自注意力机制实现了全序列 $O(1)$ 路径的直接交互与训练期的高度并行化。本文系统梳理 Transformer 的底层设计哲学，对从输入嵌入、正余弦与旋转位置编码（RoPE）、缩放点积注意力、多头投影机制，到深度网络的梯度动力学（残差连接与 LayerNorm 演进）、通道特征重组（FFN / SwiGLU）、自回归解码与推理加速（KV Cache / GQA）以及训练调度机制进行严格的数学推导与参数解析，并给出全流程张量维度流转表、微型数值演算与参数/算力估算公式。

---

## 1. 序列建模的范式演变与第一性原理

序列建模的核心目标是将离散可变长的符号表征序列 $(x_1, \dots, x_n)$ 映射为同等长度或不同长度的连续语义隐层表征序列 $(z_1, \dots, z_n)$。在 Transformer 出现前，主流架构为循环神经网络（包括 LSTM 与 GRU）及卷积序列网络（如 ByteNet、ConvS2S），然而两者在理论复杂度与硬件加速上面临无法调和的固有瓶颈。

### 1.1 传统时序模型的结构瓶颈

循环神经网络沿计算时间步分解序列隐状态，其状态转移方程为：

$$h_t = f(W_x x_t + W_h h_{t-1} + b)$$

式中 $x_t \in \mathbb{R}^{d}$ 为当前时间步输入，$h_{t-1} \in \mathbb{R}^{d}$ 为上一时刻记忆隐状态，$W_x, W_h$ 为可学习变换矩阵。这种强烈的串行递归特性带来了两大缺陷：

1. **序列无法并行计算**：时间步 $t$ 的状态计算必须等待 $t-1$ 步彻底执行完毕，导致 GPU 吞吐量受到严格限制，批处理在长序列场景下受制于显存与时序同步等待。
2. **长距离依赖路径衰减**：任意两个相距为 $n$ 的 Token 之间的交互信号必须经历 $O(n)$ 步非线性复合映射。即使 LSTM 引入门控机制，随着序列步长增加，累乘效应仍会导致长程上下文信息的严重衰减与梯度弥散。

卷积神经网络通过滑动窗口进行局部特征提取，虽然在时间步维度实现了前向与反向传播的并行化，但两个距离为 $n$ 的 Token 之间的感受野扩张依赖于网络深度的堆叠：

$$\text{Path Length}_{\text{Conv}} = O(n/k) \quad \text{或} \quad O(\log_k n)$$

式中 $k$ 为卷积核宽度。为了让序列两端的词汇产生交互，CNN 必须堆叠多层空洞卷积或深度卷积，这显著增加了模型的参数量与超参数调整成本。

### 1.2 自注意力机制的第一性原理

为了让序列中任意两个词汇在常数步长内完成信息交换，并实现最大化的硬件计算并行度，序列建模的第一性原理要求建立全对全（All-to-All）的动态权值路由图。下表展示了不同层类型在单层计算复杂度、顺序操作数与最长信号传输路径上的理论对比：

| 神经网络图层类型 | 单层计算复杂度 | 序列并行操作步数 | 最长信号传输路径 |
| ------ | ------ | ------ | ------ |
| **Self-Attention（自注意力层）** | $O(n^2 \cdot d)$ | $O(1)$ | $O(1)$ |
| **Recurrent（循环层 RNN）** | $O(n \cdot d^2)$ | $O(n)$ | $O(n)$ |
| **Convolutional（卷积层 CNN）** | $O(k \cdot n \cdot d^2)$ | $O(1)$ | $O(\log_k n)$ 或 $O(n/k)$ |
| **Restricted Self-Attention（限制局部自注意力）** | $O(r \cdot n \cdot d)$ | $O(1)$ | $O(n/r)$ |

自注意力机制将最长信息交互路径压缩为绝对的常数 $O(1)$。在机器翻译与常规语言建模场景中，序列长度 $n$ 通常小于特征维度 $d$（例如 $n=512, d=512$），自注意力层的计算开销不仅在渐进复杂度上具备优势，更将矩阵乘法完全转变为高度优化的密集矩阵乘算子，奠定了现代大模型规模化扩展的基础。

---

## 2. 输入表征几何学：嵌入与位置编码

机器无法直接处理离散的文本符号，必须将 Token ID 映射至连续稠密的向量几何空间中。然而，纯自注意力操作具备天然的置换不变性，因此输入层必须由语义嵌入与显式位置编码共同构成。

### 2.1 词嵌入与尺度缩放

给定输入离散序列对应的索引矩阵 $X_{idx} \in \mathbb{N}^{B \times L}$（$B$ 为批量大小，$L$ 为序列长度），词嵌入层通过可学习查找表矩阵 $W_E \in \mathbb{R}^{V \times d_{model}}$（$V$ 为词表大小，$d_{model}$ 为模型隐层维度）提取向量表示，并施加尺度缩放：

$$E = \text{Lookup}(X_{idx}, W_E) \cdot \sqrt{d_{model}} \in \mathbb{R}^{B \times L \times d_{model}}$$

#### 缩放因子 $\sqrt{d_{model}}$ 的作用

在神经网络初始化时，嵌入向量各维度的数值方差通常初始化在比较小的区间。随后的绝对位置编码由于采用正弦与余弦函数构造，其分量平方和具有确定的物理幅度。若不对嵌入向量乘以 $\sqrt{d_{model}}$ 进行增益放大，位置编码信号将在幅度上显著压制语义嵌入特征，导致初始层过度关注位置而忽略词义本身。乘以此缩放因子能够平衡语义特征与位置信号的能量尺度。

### 2.2 正余弦绝对位置编码（Sinusoidal Positional Encoding）

自注意力矩阵的权重仅取决于两个词向量之间的内积大小。对于任意置换矩阵 $P \in \mathbb{R}^{L \times L}$，若对输入施加行置换 $P X$，注意力计算结果将产生相同的行置换 $P \text{Attn}(X)$。为了打破置换不变性，模型必须注入依赖于时序顺序的确定性偏置。

在经典 Transformer 架构中，设计了由不同频率正弦和余弦函数构成的无参数固定位置编码矩阵 $PE \in \mathbb{R}^{L \times d_{model}}$。对于序列中的绝对位置 $pos \in [0, L-1]$ 与特征维度索引 $i \in [0, d_{model}/2 - 1]$，其具体公式定义为：

$$PE_{(pos, 2i)} = \sin\left(\frac{pos}{10000^{\frac{2i}{d_{model}}}}\right)$$

$$PE_{(pos, 2i+1)} = \cos\left(\frac{pos}{10000^{\frac{2i}{d_{model}}}}\right)$$

#### 波长几何级数与物理意义

定义各维度的角频率为：

$$\omega_i = \frac{1}{10000^{\frac{2i}{d_{model}}}}$$

当维度索引 $i=0$ 时，频率最高，角频率 $\omega_0 = 1$，对应波长 $\lambda_0 = 2\pi$；当维度索引达到最高维 $i = d_{model}/2 - 1$ 时，角频率 $\omega \approx 1/10000$，对应波长 $\lambda \approx 10000 \cdot 2\pi$。各维度波长按几何级数递增，形成类似多进制计数器的刻度分布，低维快速振荡表征局部微小位移，高维平缓变化表征全局宏观区间。

#### 相对位置线性旋转不变性推导

选用三角函数对的关键数学性质在于：**任意固定相对偏移量 $k$ 的位置编码向量 $PE_{pos+k}$，均可以通过一个与绝对位置 $pos$ 无关的固定线性变换矩阵从 $PE_{pos}$ 计算得到。**

针对特征子空间 $(2i, 2i+1)$ 组成的二维向量平面，考察偏移 $k$ 后的编码状态：

$$\begin{bmatrix} PE_{(pos+k, 2i)} \\ PE_{(pos+k, 2i+1)} \end{bmatrix} = \begin{bmatrix} \sin((pos+k)\omega_i) \\ \cos((pos+k)\omega_i) \end{bmatrix}$$

根据三角函数和角公式展开：

$$\sin((pos+k)\omega_i) = \sin(pos \cdot \omega_i)\cos(k \cdot \omega_i) + \cos(pos \cdot \omega_i)\sin(k \cdot \omega_i)$$

$$\cos((pos+k)\omega_i) = \cos(pos \cdot \omega_i)\cos(k \cdot \omega_i) - \sin(pos \cdot \omega_i)\sin(k \cdot \omega_i)$$

将其整理为标准的二维正交旋转矩阵形式：

$$\begin{bmatrix} PE_{(pos+k, 2i)} \\ PE_{(pos+k, 2i+1)} \end{bmatrix} = \begin{bmatrix} \cos(k \cdot \omega_i) & \sin(k \cdot \omega_i) \\ -\sin(k \cdot \omega_i) & \cos(k \cdot \omega_i) \end{bmatrix} \begin{bmatrix} PE_{(pos, 2i)} \\ PE_{(pos, 2i+1)} \end{bmatrix}$$

记旋转矩阵为 $R_k^{(i)} \in \mathbb{R}^{2 \times 2}$。由于 $R_k^{(i)}$ 仅与相对位移 $k$ 和维度频率 $\omega_i$ 有关，与绝对位移 $pos$ 完全解耦，这保证了自注意力机制在后续进行线性内积投影时，能够天然捕获词对之间的相对时序距离，并赋予模型外推到长于训练集序列的潜力。

最终进入编码器第一层的张量为嵌入与位置编码的逐元素求和：

$$X_0 = E + PE \in \mathbb{R}^{B \times L \times d_{model}}$$

### 2.3 现代主流位置编码：旋转位置编码（RoPE）

传统绝对位置编码通过 $X + PE$ 注入位置信息，但在经过多层线性投影与非线性变换后，相对位置关系容易在点积中发生畸变。现代大模型（如 LLaMA、Qwen、DeepSeek 等）普遍采用**旋转位置编码（Rotary Position Embedding, RoPE）**，不再将位置编码加在输入 $X$ 上，而是直接将二维旋转矩阵 $R$ 作用于注意力层的 Query 和 Key 向量：

$$\tilde{q}_m = R_m q_m, \quad \tilde{k}_n = R_n k_n$$

其中 $R_m \in \mathbb{R}^{d_k \times d_k}$ 是由各个二维特征子空间的旋转块 $R_m^{(i)}$ 拼接而成的分块对角正交矩阵。利用正交旋转矩阵的群性质 $R_m^T R_n = R_{n-m}$，计算位置 $m$ 与位置 $n$ 的注意力内积时：

$$\tilde{q}_m^T \tilde{k}_n = (R_m q_m)^T (R_n k_n) = q_m^T (R_m^T R_n) k_n = q_m^T R_{n-m} k_n$$

结果表明，内积结果**仅依赖于相对位移 $n-m$**，以乘法旋转的形式实现了绝对位置编码与相对位置感知的统一，同时保留了远程衰减特性与良好的上下文长度外推能力。

---

## 3. 核心注意力引擎：数学机理与多头分解

注意力机制本质上是一种基于可变寻址的软寻址数据检索系统。每一个输入向量被映射到查询空间（Query）、键空间（Key）与值空间（Value），在隐空间内完成相似度动态匹配与内容聚合。

### 3.1 线性投影与 Q/K/V 几何角色

对于输入矩阵 $X \in \mathbb{R}^{L \times d_{model}}$，模型通过三组独立的可学习参数矩阵进行空间映射：

$$Q = X W^Q, \quad K = X W^K, \quad V = X W^V$$

式中 $W^Q \in \mathbb{R}^{d_{model} \times d_k}$，$W^K \in \mathbb{R}^{d_{model} \times d_k}$，$W^V \in \mathbb{R}^{d_{model} \times d_v}$。

- **$Q$（Query，查询矩阵）**：充当主动寻址角色，表征当前 Token 渴望在整句中寻找哪些语义特征。
- **$K$（Key，键矩阵）**：充当被动索引标签，表征当前 Token 能够向外部查询提供的匹配特征。
- **$V$（Value，值矩阵）**：充当实体信息载体，表征当前 Token 真实包含并向外部传递的语义干货。

### 3.2 缩放点积注意力（Scaled Dot-Product Attention）

两两 Token 之间的相关性通过点积相似度度量，标准计算公式定义为：

$$\text{Attention}(Q, K, V) = \text{Softmax}\left(\frac{Q K^T}{\sqrt{d_k}} + M\right) V$$

式中 $Q K^T \in \mathbb{R}^{L \times L}$ 为注意力得分矩阵，$M$ 为可选的掩码矩阵（如 Padding Mask 或 Causal Mask）。

#### 缩放因子 $\sqrt{d_k}$ 的严格统计学推导

为什么点积之后必须除以 $\sqrt{d_k}$？假设 Query 向量 $q$ 与 Key 向量 $k$ 的各个分量 $q_i, k_i$ 是独立同分布的随机变量，且均满足零均值与单位方差：

$$\mathbb{E}[q_i] = \mathbb{E}[k_i] = 0, \quad \text{Var}(q_i) = \text{Var}(k_i) = 1$$

考察单个词对的点积 $s = q \cdot k = \sum_{i=1}^{d_k} q_i k_i$ 的期望与方差：

$$\mathbb{E}[s] = \sum_{i=1}^{d_k} \mathbb{E}[q_i k_i] = \sum_{i=1}^{d_k} \mathbb{E}[q_i]\mathbb{E}[k_i] = 0$$

利用独立随机变量方差的性质：

$$\text{Var}(q_i k_i) = \mathbb{E}[q_i^2 k_i^2] - (\mathbb{E}[q_i k_i])^2 = \mathbb{E}[q_i^2]\mathbb{E}[k_i^2] - 0 = 1 \times 1 = 1$$

$$\text{Var}(s) = \sum_{i=1}^{d_k} \text{Var}(q_i k_i) = \sum_{i=1}^{d_k} 1 = d_k$$

由此可见，点积内积的方差与特征维度 $d_k$ 呈线性正比关系。当 $d_k$ 较大时（如 $d_k=64$），内积的取值范围将急剧发散（标准差为 $\sqrt{64}=8$）。点积中绝对值过大的数值在送入 Softmax 函数后，会导致极大值对应的概率接近 $1$，其余值趋近于 $0$。

考察 Softmax 函数在第 $i$ 项的导数公式：

$$\frac{\partial \text{Softmax}(z)_i}{\partial z_j} = \text{Softmax}(z)_i (\delta_{ij} - \text{Softmax}(z)_j)$$

当输入的某个分量远大于其余分量时，$\text{Softmax}(z)_i \approx 1$，此时导数接近于零；而对于其他接近 $0$ 的分量，其导数亦趋向于 $0$。这使得 Softmax 函数陷入严重的饱和区，反向传播梯度极其微弱，引发梯度消失问题。

通过显式引入除以 $\sqrt{d_k}$ 缩放：

$$\text{Var}\left(\frac{q \cdot k}{\sqrt{d_k}}\right) = \frac{\text{Var}(q \cdot k)}{d_k} = \frac{d_k}{d_k} = 1$$

缩放操作将点积后的方差稳定恢复至 $1$，确保 Softmax 输入处于梯度最活跃的灵敏响应区间。

### 3.3 多头注意力机制（Multi-Head Attention）

如果仅使用单一的全局自注意力，加权平均操作会对所有的特征关联进行无差别的平滑，抑制模型同时关注多种不同语义关系的能力。例如在代词指代解析中，某个代词需要同时与修饰动词、指代主体以及句子边界产生不同强度的关联。

多头注意力机制通过将 $d_{model}$ 维空间分解为 $h$ 个子空间，每个头独立进行投影、缩放点积并聚合，其数学表达为：

$$\text{MultiHead}(Q, K, V) = \text{Concat}(\text{head}_1, \text{head}_2, \dots, \text{head}_h) W^O$$

$$\text{其中} \quad \text{head}_j = \text{Attention}(Q W_j^Q, K W_j^K, V W_j^V)$$

各参数矩阵维度定义如下：

- 头部投影参数：$W_j^Q \in \mathbb{R}^{d_{model} \times d_k}$，$W_j^K \in \mathbb{R}^{d_{model} \times d_k}$，$W_j^V \in \mathbb{R}^{d_{model} \times d_v}$。
- 通常设定子空间维度满足对称分割：$d_k = d_v = d_{model} / h$（在原版 Base 模型中，$d_{model}=512, h=8 \implies d_k=d_v=64$）。
- 融合输出参数：$W^O \in \mathbb{R}^{h d_v \times d_{model}} = \mathbb{R}^{d_{model} \times d_{model}}$。

由于每个子空间的维度缩减到了 $1/h$，多头计算的总浮点运算量与全维度单头计算完全持平，但在高维空间中获得了多正交视角的特征表示能力。

---

## 4. 深度网络的梯度动力学：残差与层归一化

将 Transformer 块堆叠到深层需要精密的结构控制。若没有合理的残差路由与特征分布约束，深层网络会迅速面临前向激活溢出或反向梯度消失的问题。

### 4.1 层归一化（Layer Normalization）数学定义

与卷积神经网络常采用的批归一化不同，Layer Normalization 独立处理单个样本，沿通道特征维度计算统计量，因此天然适配变长序列输入与小批量训练。

对于某个 Token 的隐层向量 $u \in \mathbb{R}^{d_{model}}$：

1. **计算均值与方差**：

$$\mu = \frac{1}{d_{model}}\sum_{j=1}^{d_{model}} u_j, \quad \sigma^2 = \frac{1}{d_{model}}\sum_{j=1}^{d_{model}} (u_j - \mu)^2$$

2. **标准化与仿射调整**：

$$\text{LN}(u) = \gamma \odot \frac{u - \mu}{\sqrt{\sigma^2 + \epsilon}} + \beta$$

式中 $\epsilon$ 为极小常数（通常取 $10^{-5}$ 或 $10^{-6}$），防止除以零；$\gamma, \beta \in \mathbb{R}^{d_{model}}$ 为可学习的增益和偏置向量，初始化通常为 $\gamma = \mathbf{1}, \beta = \mathbf{0}$。

### 4.2 残差连接反向传播梯度证明

设子层变换为 $\mathcal{F}(x)$，残差相加形式为：

$$y = x + \mathcal{F}(x)$$

在反向传播过程中，根据微积分链式法则，损失函数 $\mathcal{L}$ 对输入 $x$ 的偏导数为：

$$\frac{\partial \mathcal{L}}{\partial x} = \frac{\partial \mathcal{L}}{\partial y} \frac{\partial y}{\partial x} = \frac{\partial \mathcal{L}}{\partial y} \left( I + \frac{\partial \mathcal{F}(x)}{\partial x} \right) = \frac{\partial \mathcal{L}}{\partial y} + \frac{\partial \mathcal{L}}{\partial y}\frac{\partial \mathcal{F}(x)}{\partial x}$$

式中的单位矩阵 $I$ 构造了一条无任何矩阵衰减因子的梯度高速公路。即使网络子层权重初期的局部雅可比矩阵 $\frac{\partial \mathcal{F}(x)}{\partial x}$ 数值极小，梯度信号仍能无损地向前一层回传。

### 4.3 归一化拓扑流派演进与雅可比分析

LayerNorm 的安放位置决定了残差高速公路是否畅通，直接主导了深层模型的训练稳定性。

#### 1. Post-LayerNorm 机制与梯度衰减推导

原版 Transformer 采用 Post-LN 布局，将归一化置于残差相加之后：

$$x_{l+1} = \text{LN}(x_l + \mathcal{F}_l(x_l))$$

令中间变量 $y_l = x_l + \mathcal{F}_l(x_l)$。对其反向传播求导：

$$\frac{\partial x_{l+1}}{\partial x_l} = \frac{\partial \text{LN}(y_l)}{\partial y_l} \left( I + \frac{\partial \mathcal{F}_l(x_l)}{\partial x_l} \right)$$

根据理论推导，LayerNorm 的雅可比矩阵 $\mathbf{J}_{\text{LN}}(y_l) = \frac{\partial \text{LN}(y_l)}{\partial y_l}$ 在高维极限（$d \gg 1$）下的谱范数与其输入向量的模长成反比：

$$\mathbf{J}_{\text{LN}}(y_l) \approx \frac{1}{\sigma_{y_l}} I$$

在 Post-LN 中，由于每一层的输出都被归一化到单位方差，前向传播中每经过一个 Block，残差项相加会导致实际激活向量未归一化前的方差 $\sigma_{y_l}$ 随着深度 $l$ 逐渐增大（$\sigma_{y_l} > 1$）。跨越 $L$ 层反向传播时，雅可比矩阵的乘积呈连乘收缩：

$$\prod_{l=1}^{L} \mathbf{J}_{\text{LN}}(y_l) \approx \left(\prod_{l=1}^{L} \frac{1}{\sigma_{y_l}}\right) I$$

这表明越靠近输入端的前期层，其梯度范数随着层数加深呈指数级衰减。因此，深层 Post-LN 必须严格依赖长周期的学习率预热以维持数值收敛。

#### 2. Pre-LayerNorm 机制与梯度流

现代大模型普遍转向 Pre-LN 结构：

$$x_{l+1} = x_l + \mathcal{F}_l(\text{LN}(x_l))$$

对其求反向传播导数：

$$\frac{\partial x_{l+1}}{\partial x_l} = I + \frac{\partial \mathcal{F}_l(\text{LN}(x_l))}{\partial \text{LN}(x_l)} \frac{\partial \text{LN}(x_l)}{\partial x_l}$$

将其展开至从顶层 $L$ 到任意底层 $l$ 的整体梯度路径：

$$\frac{\partial \mathcal{L}}{\partial x_l} = \frac{\partial \mathcal{L}}{\partial x_L} \frac{\partial x_L}{\partial x_l} = \frac{\partial \mathcal{L}}{\partial x_L} \left( I + \sum_{j=l}^{L-1} \frac{\partial \mathcal{F}_j}{\partial \text{LN}(x_j)} \frac{\partial \text{LN}(x_j)}{\partial x_j} \right)$$

由于恒等项 $I$ 完全独立于 LayerNorm 的雅可比矩阵之外，顶层梯度信号直接无阻碍地传回底层，消除了指数级梯度衰减。然而，Pre-LN 由于残差项的累加，随着层数增加，主干路径的激活方差逐步增大，可能导致极深层的子层贡献相对主干逐渐被稀释。

#### 3. Mix-LN 混合归一化探索

针对 Pre-LN 在极深层梯度减弱以及 Post-LN 浅层梯度弥散的双向矛盾，学术界提出了 Mix-LN 等混合架构。Mix-LN 在前 $\lfloor \alpha L \rfloor$ 层使用 Post-LN 强化浅层表征更新，在后 $\lceil (1-\alpha) L \rceil$ 层转向 Pre-LN 确保收敛稳定，在超深网络中能有效均衡各层的梯度范数分布。

### 4.4 RMSNorm（均方根层归一化）

在现代大模型实现中（如 LLaMA、Mistral 等），LayerNorm 常被简化为 RMSNorm。研究表明，LayerNorm 的均值平移计算 $\mu$ 对网络稳定性的贡献极小，主要的稳定效果来自于方差缩放。

RMSNorm 直接舍弃了均值计算，其数学形式为：

$$\text{RMS}(u) = \sqrt{\frac{1}{d}\sum_{j=1}^{d} u_j^2 + \epsilon}$$

$$\text{RMSNorm}(u) = \frac{u}{\text{RMS}(u)} \odot \gamma$$

相比标准 LayerNorm，RMSNorm 免去了均值计算与两次全向量遍历减法，能够在 GPU 上减少 7% 到 64% 的归一化计算耗时。

---

## 5. 特征升维与通道重组：逐位置前馈网络 (FFN)

注意力子层本质上是跨位置的“空间特征混合器”，其操作仅在序列维度重新分配加权组合，并不对单个向量的各个通道特征进行充分的交叉非线性重映射。为了完成通道间高阶特征的重组，每个 Transformer 块均包含一个逐位置前馈神经网络。

### 5.1 FFN 数学公式与维度扩张

FFN 包含两层线性映射，并在中间施加非线性激活函数：

$$\text{FFN}(x) = \max(0, x W_1 + b_1) W_2 + b_2$$

式中矩阵参数维度如下：

- 第一层（升维投影）：$W_1 \in \mathbb{R}^{d_{model} \times d_{ff}}$，$b_1 \in \mathbb{R}^{d_{ff}}$。
- 第二层（降维投影）：$W_2 \in \mathbb{R}^{d_{ff} \times d_{model}}$，$b_2 \in \mathbb{R}^{d_{model}}$。

在标准设计中，中间隐藏层维度 $d_{ff}$ 通常经历 4 倍扩张（例如 $d_{model}=512 \to d_{ff}=2048$）。将特征空间投影到高维子空间能够提供更多的超平面来分离复杂的非线性流形，经 ReLU 截断后再压缩回原始维度，其作用等价于在每个位置独立运行核大小为 1 的一维卷积。

### 5.2 现代门控变体：SwiGLU

在现代架构中，无门控的 ReLU 常被门控线性单元系列替代，其中 SwiGLU 表现尤为突出：

$$\text{SwiGLU}(x) = \left( \text{Swish}(x W_{\text{gate}}) \odot x W_1 \right) W_2$$

式中 $\text{Swish}(z) = z \cdot \text{Sigmoid}(z)$。通过引入门控分支的逐元素相乘，网络具备了根据输入动态筛选特征通道流通的能力。

---

## 6. 解码器自回归与跨序列对齐机制

解码器负责以自回归（Auto-Regressive）方式生成目标符号序列。为了兼顾训练期的 GPU 并行计算与推理期的因果时序约束，解码器每个 Block 包含三个核心子层：因果掩码自注意力、交叉注意力以及 FFN（注：在现代 Decoder-Only 大模型中，通常仅保留因果掩码自注意力与 FFN 两部分）。

### 6.1 因果掩码机制（Causal Mask）

在训练阶段，目标序列被一次性输入解码器以实现并行前向传播。但自回归的物理定义要求：**预测位置 $i$ 的输出时，只能依赖历史位置 $j \le i$ 的信息，严禁偷看未来位置 $j > i$ 的 Token**。

为此，在 Softmax 归一化之前，需对注意力得分矩阵叠加一个上三角因果掩码矩阵 $M_{\text{causal}} \in \mathbb{R}^{L_{tgt} \times L_{tgt}}$：

$$M_{\text{causal}}(i, j) = \begin{cases} 0, & \text{if } j \le i \\ -\infty, & \text{if } j > i \end{cases}$$

经过 $\text{Softmax}\left(\frac{Q K^T}{\sqrt{d_k}} + M_{\text{causal}}\right)$ 计算后，所有 $j > i$ 位置的权重均变为 $e^{-\infty} = 0$，从而在数学上严格切断了未来信息向当前位置的泄露路径。

### 6.2 跨序列交叉注意力（Cross-Attention）

在 Encoder-Decoder 架构中，解码器通过交叉注意力子层将目标序列的生成状态与源序列的语义编码进行动态对齐。其核心特征在于 **$Q$ 与 $K, V$ 的异源性**：

- **查询矩阵 $Q_{\text{dec}}$**：来自解码器上一子层的输出隐状态 $H_{\text{dec}} \in \mathbb{R}^{L_{tgt} \times d_{model}}$，代表“当前正在生成的目标词需要从源句中寻找什么上下文”。
- **键与值矩阵 $K_{\text{enc}}, V_{\text{enc}}$**：均来自编码器顶层的最终输出记忆 $H_{\text{enc}} \in \mathbb{R}^{L \times d_{model}}$，代表源句的完整语义特征库。

其投影与计算公式为：

$$Q_{\text{dec}} = H_{\text{dec}} W^Q, \quad K_{\text{enc}} = H_{\text{enc}} W^K, \quad V_{\text{enc}} = H_{\text{enc}} W^V$$

$$\text{CrossAttn}(H_{\text{dec}}, H_{\text{enc}}) = \text{Softmax}\left(\frac{Q_{\text{dec}} K_{\text{enc}}^T}{\sqrt{d_k}}\right) V_{\text{enc}}$$

此时生成的注意力得分矩阵维度为 $(L_{tgt}, L)$，实现了任意长度目标序列与任意长度源序列之间的全对全软对齐（Soft Alignment）。

### 6.3 输出层线性映射与权重共享（Weight Tying）

经过 $N$ 层解码器堆叠后，顶层输出隐状态 $Z \in \mathbb{R}^{B \times L_{tgt} \times d_{model}}$ 通过线性投影层映射至词表空间，并经 Softmax 转换为下一个 Token 的条件概率分布：

$$P(y_t \mid y_{<t}, X) = \text{Softmax}(Z_t W_{\text{vocab}} + b_{\text{vocab}})$$

其中 $W_{\text{vocab}} \in \mathbb{R}^{d_{model} \times V}$。在工程实现中，为了大幅减少词表投影带来的巨额参数量，通常采用权重共享（Weight Tying）策略，即直接复用输入端词嵌入矩阵的转置：$W_{\text{vocab}} = W_E^T$。

### 6.4 自回归推理加速：KV Cache 与分组查询注意力（GQA）

在推理生成阶段，模型逐个 Token 生成序列。每生成一个新 Token $x_t$ 时，历史 Token $x_{1 \dots t-1}$ 的 Key 和 Value 向量不会发生改变。**KV Cache** 通过在显存中缓存历史计算得到的 $K_{\text{cache}}, V_{\text{cache}} \in \mathbb{R}^{B \times h \times (t-1) \times d_k}$，使当前步只需计算新 Token 的投影：

- 当前查询向量：$q_t \in \mathbb{R}^{B \times h \times 1 \times d_k}$
- 拼接缓存后的键值矩阵：$K_t = \text{Concat}(K_{\text{cache}}, k_t) \in \mathbb{R}^{B \times h \times t \times d_k}$，$V_t = \text{Concat}(V_{\text{cache}}, v_t) \in \mathbb{R}^{B \times h \times t \times d_v}$

这将单步解码的计算复杂度从 $O(t^2 \cdot d)$ 降至 $O(t \cdot d)$。为进一步压缩长上下文下的 KV Cache 显存占用，现代架构采用**分组查询注意力（Grouped-Query Attention, GQA）**，将 $h$ 个 Query 头划分为 $g$ 组（$g < h$），组内多个 Query 头共享同一组 $K, V$ 头，使 KV Cache 显存直接缩减为原来的 $g / h$。

### 6.5 训练目标、正则化与学习率预热

1. **自回归交叉熵损失函数**：训练阶段采用 Teacher Forcing 机制，将标准答案序列右移一位作为解码器输入，最大化所有时间步的对数似然：

   $$\mathcal{L}_{\text{CE}} = -\frac{1}{L_{tgt}} \sum_{t=1}^{L_{tgt}} \log P(y_t^* \mid y_{<t}^*, X)$$

2. **Dropout 安放拓扑**：残差 Dropout 施加在每个子层的输出之后、残差相加与归一化之前（即 $x + \text{Dropout}(\mathcal{F}(x))$）；同时在 Attention 机制内部，对 Softmax 归一化后的注意力权重矩阵施加 Dropout，防止模型过度依赖单个特定 Token。

3. **Noam 学习率预热调度**：原版 Transformer 采用线性预热后按步数平方根倒数衰减的策略，以防止训练初期因方差剧烈波动导致的梯度震荡：

   $$\text{lr} = d_{model}^{-0.5} \cdot \min\left(\text{step}^{-0.5},\ \text{step} \cdot \text{warmup\_steps}^{-1.5}\right)$$

---

## 7. 全流程张量流转与端到端数值推导演练

为了建立精确的工程张量认知与物理直觉，以下系统梳理张量维度演变，并给出一组微型数值的端到端传参演算，最后推导参数量与计算量估算公式。

### 7.1 全流程张量形状变换速查表

设定批大小为 $B$，输入源序列长 $L$，目标序列长 $L_{tgt}$，词表大小 $V$，模型维度 $d_{model}=512$，多头数 $h=8$，单头维度 $d_k=d_v=64$，前馈网络中间层维度 $d_{ff}=2048$：

| 处理阶段 / 算子 | 输入张量维度 | 核心变换或投影参数 | 输出张量维度 | 结构变换与说明 |
| ------ | ------ | ------ | ------ | ------ |
| **Token Embedding** | $(B, L)$ | $W_E \in \mathbb{R}^{V \times 512}$ | $(B, L, 512)$ | 查找表变换并乘 $\sqrt{512}$ |
| **Positional Encoding** | $(B, L, 512)$ | $PE \in \mathbb{R}^{L \times 512}$ (广播) | $(B, L, 512)$ | 逐元素相加注入时序信息 |
| **Q/K/V 投影与分头** | $(B, L, 512)$ | $W^{Q,K,V} \in \mathbb{R}^{512 \times 512}$ | $Q_h, K_h, V_h: (B, 8, L, 64)$ | 映射后 Reshape 并交换维度 |
| **Dot-Product Attention** | $Q_h, K_h: (B, 8, L, 64)$ | $\text{Softmax}(Q_h K_h^T / \sqrt{64})$ | $A: (B, 8, L, L)$ | 计算全对全双向注意力得分 |
| **Value 加权聚合** | $A, V_h$ | 矩阵乘法 $A \times V_h$ | $(B, 8, L, 64)$ | 聚合上下文语义特征 |
| **Concat & Output Proj** | $(B, 8, L, 64)$ | $W^O \in \mathbb{R}^{512 \times 512}$ | $(B, L, 512)$ | 多头拼接并经线性投影融合 |
| **Encoder Add & Norm** | $(B, L, 512)$ | $\gamma, \beta \in \mathbb{R}^{512}$ | $(B, L, 512)$ | 残差相加并执行层归一化 |
| **Encoder FFN 升降维** | $(B, L, 512)$ | $W_1: 512 \to 2048,\ W_2: 2048 \to 512$ | $(B, L, 512)$ | 逐位置两层全连接与 ReLU |
| **Decoder Masked MHA** | $(B, L_{tgt}, 512)$ | 引入下三角掩码 $M_{\text{causal}}$ | $(B, L_{tgt}, 512)$ | 单向因果自注意力 |
| **Cross-Attention** | $Q_{\text{dec}}: (B, 8, L_{tgt}, 64)$<br>$K_{\text{enc}}, V_{\text{enc}}: (B, 8, L, 64)$ | $\text{Softmax}(Q_{\text{dec}} K_{\text{enc}}^T / \sqrt{64})$ | $(B, L_{tgt}, 512)$ | 交叉对齐矩阵大小为 $(B, 8, L_{tgt}, L)$ |
| **Linear Generator** | $(B, L_{tgt}, 512)$ | $W_{\text{vocab}} \in \mathbb{R}^{512 \times V}$ | $(B, L_{tgt}, V)$ | 投影至全词表生成条件概率 |

### 7.2 微型场景数值推导演练

设定单头极简场景：序列长 $L=2$，特征维度 $d_k=2$，缩放因子 $\sqrt{d_k} = \sqrt{2} \approx 1.414$。

#### 1. 输入矩阵设定

设查询、键、值矩阵分别为：

$$Q = \begin{bmatrix} 1.0 & 0.0 \\ 0.0 & 2.0 \end{bmatrix}, \quad K = \begin{bmatrix} 1.0 & 0.0 \\ 0.0 & 1.0 \end{bmatrix}, \quad V = \begin{bmatrix} 10.0 & 2.0 \\ 4.0 & 8.0 \end{bmatrix}$$

#### 2. 点积相关性得分 $Q K^T$

计算未缩放的内积相似度矩阵：

$$K^T = \begin{bmatrix} 1.0 & 0.0 \\ 0.0 & 1.0 \end{bmatrix}$$

$$S = Q K^T = \begin{bmatrix} 1.0 \times 1.0 + 0 & 0 \\ 0 & 2.0 \times 1.0 \end{bmatrix} = \begin{bmatrix} 1.0 & 0.0 \\ 0.0 & 2.0 \end{bmatrix}$$

#### 3. 除以 $\sqrt{d_k}$ 缩放

$$S_{\text{scaled}} = \frac{S}{1.414} \approx \begin{bmatrix} 0.707 & 0.000 \\ 0.000 & 1.414 \end{bmatrix}$$

#### 4. Softmax 行归一化计算概率矩阵 $A$

- **针对第 1 行（Token 1）**：

$$\exp(0.707) \approx 2.028, \quad \exp(0.0) = 1.000$$

$$\sum = 2.028 + 1.000 = 3.028$$

$$A_{11} = \frac{2.028}{3.028} \approx 0.67, \quad A_{12} = \frac{1.000}{3.028} \approx 0.33$$

- **针对第 2 行（Token 2）**：

$$\exp(0.0) = 1.000, \quad \exp(1.414) \approx 4.112$$

$$\sum = 1.000 + 4.112 = 5.112$$

$$A_{21} = \frac{1.000}{5.112} \approx 0.20, \quad A_{22} = \frac{4.112}{5.112} \approx 0.80$$

得到归一化注意力权重矩阵：

$$A = \begin{bmatrix} 0.67 & 0.33 \\ 0.20 & 0.80 \end{bmatrix}$$

#### 5. 加权汇聚值矩阵 $V$

$$\text{Output} = A \times V = \begin{bmatrix} 0.67 & 0.33 \\ 0.20 & 0.80 \end{bmatrix} \begin{bmatrix} 10.0 & 2.0 \\ 4.0 & 8.0 \end{bmatrix}$$

- 输出向量第 1 行：

$$\begin{bmatrix} 0.67 \times 10.0 + 0.33 \times 4.0 & 0.67 \times 2.0 + 0.33 \times 8.0 \end{bmatrix} = \begin{bmatrix} 6.70 + 1.32 & 1.34 + 2.64 \end{bmatrix} = \begin{bmatrix} 8.02 & 3.98 \end{bmatrix}$$

- 输出向量第 2 行：

$$\begin{bmatrix} 0.20 \times 10.0 + 0.80 \times 4.0 & 0.20 \times 2.0 + 0.80 \times 8.0 \end{bmatrix} = \begin{bmatrix} 2.00 + 3.20 & 0.40 + 6.40 \end{bmatrix} = \begin{bmatrix} 5.20 & 6.80 \end{bmatrix}$$

最终输出矩阵：

$$\text{Output} = \begin{bmatrix} 8.02 & 3.98 \\ 5.20 & 6.80 \end{bmatrix}$$

从数值演化可以清晰看出，Token 1 的表征吸收了 Token 2 33% 的语义特征，Token 2 也融合了 Token 1 20% 的上下文信息，成功实现了动态加权内容聚合。

### 7.3 模型参数量（Params）与计算量（FLOPs）估算

忽略偏置项与归一化层微量参数，单个标准 Transformer Block（设 $d_{ff} = 4 d_{model}$）的参数量由两部分构成：

- **多头自注意力层**：$W^Q, W^K, W^V, W^O$ 共 4 个形状为 $(d_{model}, d_{model})$ 的投影矩阵，参数量为 $4 d_{model}^2$。
- **前馈网络层（标准 FFN）**：升维矩阵 $W_1 \in \mathbb{R}^{d_{model} \times 4d_{model}}$ 与降维矩阵 $W_2 \in \mathbb{R}^{4d_{model} \times d_{model}}$，参数量为 $8 d_{model}^2$。（注：若采用 SwiGLU，包含 3 个矩阵，通常设 $d_{ff} = \frac{8}{3} d_{model}$ 以保持总参数量仍为 $8 d_{model}^2$）。

因此，**单层 Transformer Block 的总参数量恒为 $12 d_{model}^2$**。对于层数为 $L$、词表大小为 $V$ 的 Decoder-Only 模型（采用权重共享时），总参数量约为：

$$N \approx 12 L d_{model}^2 + V d_{model}$$

而在前向与反向传播训练过程中（前向约 $2N$，反向梯度计算与权重更新梯度约 $4N$），每个 Token 的平均计算量约为：

$$\text{FLOPs} \approx 6N$$

---

## 8. 总结

Transformer 架构的理论优越性建立在严密的数学推导、梯度几何控制与高效工程实践之上：

1. **拓扑重构**：用纯注意力点积替代循环时序步，将序列最长连接路径压减为常数 $O(1)$，实现了理论并行度的跃迁。
2. **尺度守恒**：输入端利用 $\sqrt{d_{model}}$ 维持嵌入与位置编码的能量平衡，注意力内部通过 $\frac{1}{\sqrt{d_k}}$ 稳定方差以防止 Softmax 进入梯度饱和区。
3. **几何外推**：从基于正余弦波长级数的绝对位置编码，演进至直接作用于 $Q/K$ 内积的旋转位置编码（RoPE），在代数上实现了相对位移线性正交变换与长上下文外推。
4. **梯度高速路**：从 Post-LN 的乘性衰减演进至 Pre-LN（及 RMSNorm）的加性恒等映射，配合 Dropout 正则化与学习率预热策略，建立了直通底层的无损梯度流，为超大规模参数模型的深度扩展提供了不可或缺的动力学支撑。
5. **生成与扩展闭环**：在自回归解码中通过因果掩码保证训练并行性与因果一致性，并在推理期结合 KV Cache 与 GQA 突破自回归算力与显存瓶颈，辅以 $12 d_{model}^2$ 参数律与 $6N$ 算力律指导大模型规模化扩展。
