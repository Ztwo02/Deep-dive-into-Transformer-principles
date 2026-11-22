/**
 * Transformer White-Box Studio - Dedicated Architectural Principles Module (🧠 原理解析)
 * Deep, intuitive, layer-by-layer explanation of Transformer & modern LLM mechanisms,
 * cleanly separated from formal mathematical derivations (js/derivations-lab.js).
 */

window.TransformerStudio = window.TransformerStudio || {};

(function (ns) {
  'use strict';

  const STORAGE_KEY = 'tf_principles_done_v1';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtLarge(n) {
    if (n >= 1e12) return (n / 1e12).toFixed(2) + ' T';
    if (n >= 1e9) return (n / 1e9).toFixed(2) + ' B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + ' M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + ' K';
    return String(Math.round(n));
  }

  const CHAPTERS = [
    {
      id: 'p1',
      num: '01',
      badge: '全局视角 · 范式革命',
      shortTitle: '为什么是 Transformer？',
      title: '1. 序列建模的第一性原理：从 RNN / CNN 到纯自注意力',
      lead: '为什么现代所有大模型（GPT / LLaMA / DeepSeek / Claude）都不约而同放弃循环与卷积，选择 Transformer 作为唯一底层骨架？',
      analogy: '读一篇长文章时，RNN 像戴着单字遮眼罩从第 1 字逐字默读到第 1000 字，读到结尾早忘开头；CNN 像拿小放大镜分段扫读，头尾相认要叠很多层；Transformer 则把整篇文章直接平铺在桌上，让任意两个字一步直连对话。',
      studioStep: 1,
      derivationId: 'd1',
      cards: [
        {
          icon: '🐢',
          title: '传统 RNN / LSTM 的两大结构性死结',
          points: [
            '<strong>必须串行排队，GPU 算力闲置：</strong>计算第 t 个词的隐状态 h<sub>t</sub>，必须苦等第 t−1 个词完全算完交接记忆棒 h<sub>t−1</sub>，无法在序列维度并行。',
            '<strong>长距离信息衰减（路径长度 O(n)）：</strong>句子第 1 个词想影响第 500 个词，信号必须穿过 500 次非线性变换，即使引入门控（LSTM/GRU），信息与梯度依然在漫长传递中严重稀释。'
          ]
        },
        {
          icon: '🔎',
          title: '卷积神经网络 (CNN) 的折中与天花板',
          points: [
            '<strong>训练可并行，但视野受限于卷积核宽 k：</strong>相邻词可以一次看清，但相距 n 的两个词想互通消息，必须堆叠 O(n/k) 或 O(log<sub>k</sub> n) 层卷积。',
            '<strong>超参数与深度成本高：</strong>为了扩大感受野不得不堆深空洞卷积，难以像全局注意力那样动态聚焦远方关键实体。'
          ]
        },
        {
          icon: '⚡',
          title: 'Transformer 的第一性原理破局：全对全动态路由图',
          points: [
            '<strong>O(1) 常数直达路径：</strong>任意两个词只需一次相似度匹配就能直接交换信息，彻底抹平距离障碍。',
            '<strong>100% 转化为 GPU 最擅长的密集矩阵乘法：</strong>整句 L 个词一次性同步计算，奠定了千亿参数大模型规模化训练的硬件基础。'
          ]
        }
      ],
      labId: 'lab_p1'
    },
    {
      id: 'p2',
      num: '02',
      badge: '输入表示层 · 几何空间',
      shortTitle: '词嵌入、PE 与 RoPE 原理',
      title: '2. 输入层原理：词如何变成向量？为什么必须注入位置编码？',
      lead: '拆解离散文字进入模型的第一道门：词嵌入查表、×√d 能量平衡、置换不变性问题，以及从正余弦 PE 到现代 RoPE 的演进。',
      analogy: '纯自注意力像一个不看座次表的圆桌会议——“我 喜欢 猫”和“猫 喜欢 我”如果不发门牌号，模型看来完全一模一样！先用词嵌入把词变成语义坐标并放大“音量”，再给每个座位挂上精密的多频时钟刻度（PE）或旋转角度（RoPE）。',
      studioStep: 3,
      derivationId: 'd1',
      cards: [
        {
          icon: '📖',
          title: '词嵌入查表与 ×√d_model 平衡能量',
          points: [
            '<strong>查表映射：</strong>离散编号（如 101=“我”、102=“喜欢”）没有几何距离，通过词表矩阵 W<sub>E</sub> 取出每个词专属的 d 维浮点向量。',
            '<strong>为什么乘以 √d_model？</strong>初始化时嵌入向量数值很小，而正余弦位置编码幅值在 [−1, +1] 之间；放大 √d_model 可防止位置信号“喧宾夺主”把词义本身淹没。'
          ]
        },
        {
          icon: '🌊',
          title: '正余弦绝对位置编码 (Sinusoidal PE)：多进制时钟',
          points: [
            '<strong>打破置换不变性：</strong>不同维度被赋予按几何级数递增的波长——低维像“秒针”飞快振荡区分相邻词，高维像“时针”平缓移动标记长段落位置。',
            '<strong>为什么用 sin/cos 成对出现？</strong>它们不仅数值温和有界，还能通过线性旋转把任意固定距离 k 的两个词联系起来（详细数学证明见「📐 公式推导 → 专题 1」）。'
          ]
        },
        {
          icon: '🧭',
          title: '现代大模型标配：旋转位置编码 (RoPE)',
          points: [
            '<strong>从“加法贴标签”进化到“乘法转角度”：</strong>传统相加式 X + PE 穿过几层矩阵投影后，位置和语义会混杂畸变。',
            '<strong>RoPE 的巧妙思路：</strong>LLaMA / Qwen / DeepSeek 不在输入层加 PE，而是直接在注意力算内积前，把第 m 个词的 Q 旋转 m 步、第 n 个词的 K 旋转 n 步——点积夹角天然只取决于相对距离 (n − m)，长文本外推极其稳健！'
          ]
        }
      ],
      labId: 'lab_p2'
    },
    {
      id: 'p3',
      num: '03',
      badge: '核心注意力层 · 语义互联',
      shortTitle: 'Q/K/V 机制与多头注意力',
      title: '3. 注意力层原理：Q / K / V 角色分工、缩放保护与多头并行',
      lead: '彻底理解注意力机制“软检索系统”的运作逻辑，明白为什么不能直接用 X 乘 X，以及多头注意力怎样并发捕获多重关系。',
      analogy: '就像去图书馆找资料：Q 是你手里写的“检索提问单”，K 是每本书脊上的“分类索引条”，算出匹配百分比后，把最对口的书里真正的正文干货 V 按权重搬回来。雇 8 个头等于派 8 位分别懂语法、指代、情感、时态的专家同时查阅，最后交给总编辑 W^O 汇总成终稿。',
      studioStep: 5,
      derivationId: 'd3',
      cards: [
        {
          icon: '🔍',
          title: '为什么一份输入 X 要拆成 Q、K、V 三个“分身”？',
          points: [
            '<strong>Query (查询)：</strong>主动提问——“以我当前这个词为中心，我想在句中寻找哪类关联词？”',
            '<strong>Key (索引键)：</strong>被动挂牌——“我身上有哪些可供别人匹配检索的标签属性？”',
            '<strong>Value (信息值)：</strong>实体载荷——“一旦匹配成功，我真正要传给你的核心语义干货。”三者分离让检索标准与传输内容互不掣肘，也打破了 X·Xᵀ 必须对称的死板限制。'
          ]
        },
        {
          icon: '⚖️',
          title: '为什么点积完一定要除以 √d_k？（直观机制）',
          points: [
            '<strong>维度越高，点积数字越容易极端：</strong>把 64 对甚至 128 对数字相乘再累加，结果很容易窜到 ±20 以上。',
            '<strong>防 Softmax 僵死：</strong>极端得分送进 Softmax 会瞬间变成 [99.99%, 0.01%] 的“赢家通吃”，反向传播梯度直接归零导致模型学不动；除以 √d_k 就是稳压器（详细概率证明见「📐 公式推导 → 专题 3」）。'
          ]
        },
        {
          icon: '🧩',
          title: '多头并行 (Multi-Head) 与总编辑融合 (W^O)',
          points: [
            '<strong>单头的局限：</strong>单头只有一套 Softmax 权重，被迫把主谓语法、代词指代、形容修饰全揉进同一张百分比表里互相冲淡。',
            '<strong>总算力不变，表达力翻倍：</strong>把 512 维拆成 8 个 64 维子空间并行算完再拼接（Concat），最后乘融合矩阵 W^O 让 8 个专家的发现彼此交叉对话！'
          ]
        }
      ],
      labId: 'lab_p3'
    },
    {
      id: 'p4',
      num: '04',
      badge: '深度稳定层 · 梯度保障',
      shortTitle: '残差连接与归一化演进',
      title: '4. 深度网络生命线：残差高速路、Post-LN → Pre-LN 与 RMSNorm',
      lead: '搞懂几十上百层的 Transformer 为什么不会在训练中“数值爆炸”或“梯度消失”，以及现代大模型为何改用 Pre-LN + RMSNorm。',
      analogy: '传 100 棒的口头传话游戏必然失真。残差连接 (+x) 就是把“原始文件原件”装在密封袋里直接一路顺手传到顶层；LayerNorm 相当于每层配一名“音量均衡师”，防止声音越传越刺耳或微不可闻；而 Pre-LN 则把均衡师请到旁路房间里，确保主干高速路畅通无阻。',
      studioStep: 8,
      derivationId: 'd4',
      cards: [
        {
          icon: '🛣️',
          title: '残差连接 (+x)：直通底层的无损梯度高速公路',
          points: [
            '<strong>只学“增量微调”：</strong>每一层不需要从零重写词向量，只需学习在原向量 x 上做哪些增量修补 ℱ(x)。',
            '<strong>反向纠错直达底层：</strong>训练反向传播时，损失误差可以沿着恒等旁路 100% 原样冲回第 1 层，彻底解决深层网络梯度衰减断链问题。'
          ]
        },
        {
          icon: '🏗️',
          title: '归一化拓扑大演进：Post-LN → Pre-LN → Mix-LN',
          points: [
            '<strong>原版 Post-LN：</strong>先残差相加再归一化 LN(x + ℱ(x))。浅层梯度每跨一层就被 LN 压小一点，深了极难训，必须极度小心设置 Warmup。',
            '<strong>现代 Pre-LN：</strong>先归一化进子层再残差相加 x + ℱ(LN(x))。主干高速路完全干净无阻拦，百层大模型直接稳稳收敛！',
            '<strong>前沿 Mix-LN：</strong>浅层用 Post-LN 保持表征更新活力、深层切 Pre-LN 保全局稳定，兼顾两者之长。'
          ]
        },
        {
          icon: '🚀',
          title: 'LayerNorm → RMSNorm：省掉减均值，速度飙升',
          points: [
            '<strong>为何不用 BatchNorm？</strong>句子有长有短、批次可能极小，LayerNorm 独立对单个词内部 d 个通道归一化，天然适配变长文本。',
            '<strong>RMSNorm 的发现：</strong>研究发现“减去均值 μ”对训练稳定几乎无贡献，真正起作用的是“统一缩放幅度”。LLaMA / Mistral 砍掉 μ 只算均方根（RMS），GPU 归一化耗时锐减 7%~64%！'
          ]
        }
      ],
      labId: 'lab_p4'
    },
    {
      id: 'p5',
      num: '05',
      badge: '通道重组层 · 知识记忆',
      shortTitle: '前馈网络 FFN 与 SwiGLU',
      title: '5. 前馈网络原理：为什么每个词还要先 4 倍升维、非线性筛选再降维？',
      lead: '厘清 Attention 与 FFN 的本质分工——一个管“词与词横向沟通”，一个管“单词内部纵向思考与事实记忆存储”。',
      analogy: '注意力层像所有词坐在一起开圆桌讨论会，互相交换上下文信息；散会后每个词回到各自独立工位（Position-wise），把手里 512 维的会议笔记摊开在 2048 维的大写字台上（4× 升维），划重点、删废话（ReLU / SwiGLU），再折回 512 维带往下一层。',
      studioStep: 9,
      derivationId: 'd5',
      cards: [
        {
          icon: '🔀',
          title: '为什么光有注意力层不够，必须配 FFN？',
          points: [
            '<strong>注意力本质是跨词的加权平均：</strong>它负责在序列（空间）维度重新分配权重，但几乎不对单个词内部不同通道特征做复杂的非线性重组。',
            '<strong>大模型的“知识键值记忆库”：</strong>大量可解释性研究表明，大模型记住的世界常识（如“巴黎在法国”）主要就储存在每层 FFN 宽阔的 4× 隐层神经元权重里！'
          ]
        },
        {
          icon: '📐',
          title: '三步结构：4× 扩张 → 非线性激活 → 压缩还原',
          points: [
            '<strong>先扩张（512 → 2048）：</strong>高维空间有更充裕的超平面，能轻松拆开在低维纠缠不清的复杂语义特征。',
            '<strong>逐位置独立运行：</strong>同一层 FFN 权重对句子中每个词完全共享、互不串门，等价于卷积核大小为 1 的一维卷积。'
          ]
        },
        {
          icon: '🎛️',
          title: '从 ReLU 硬截断到现代 SwiGLU 动态门控',
          points: [
            '<strong>传统 ReLU：</strong>负数一刀切归零，容易出现神经元长期停摆（Dead ReLU）。',
            '<strong>现代 SwiGLU：</strong>拆出一路专门的“门控阀门”与内容分支对应位置逐位相乘（不使用生僻符号，就是两个等长向量的同位置元素两两相乘），实现按输入上下文动态开关特征通道，且把宽维设为 8/3 倍即可严格保持总参数量不变！'
          ]
        }
      ],
      labId: 'lab_p5'
    },
    {
      id: 'p6',
      num: '06',
      badge: '解码与推理工程 · 闭环',
      shortTitle: '掩码、跨塔、KV Cache 与训练',
      title: '6. 解码器与现代推理加速：因果掩码、Cross-Attn、KV Cache 与 GQA',
      lead: '贯通训练与推理两大核心工程：怎么既让训练并发又防作弊？怎么跨塔翻译对齐？线上推理如何靠 KV Cache 和 GQA 提速省显存？',
      analogy: '训练写作文要整篇一口气批改才快，所以用上三角黑板（Causal Mask）遮住后面的标准答案防偷看；真正上场逐字生成回答时，用 KV Cache 把前面读过的历史索引锁进记事柜免得每次从头重算，GQA 更是让几个查询助手合用同一个档案柜大幅省显存！',
      studioStep: 11,
      derivationId: 'd5',
      cards: [
        {
          icon: '🛡️',
          title: '因果掩码 (Causal Mask)：并发训练与因果律的完美兼得',
          points: [
            '<strong>训练期 Teacher Forcing：</strong>把完整标准答案右移一位一次性喂进解码器，所有位置同步并行算损失。',
            '<strong>上三角贴上 −∞：</strong>在 Softmax 之前，所有“看未来词”的位置加上负无穷大，经指数运算变成精确 0%，物理切断泄题路径。'
          ]
        },
        {
          icon: '🌉',
          title: '跨塔交叉注意力 (Cross-Attention) 与权重共享',
          points: [
            '<strong>异源 Q 与 K/V 对齐：</strong>查询 Q 来自解码器自身（代表“我刚译出 I like，下一个找啥？”），键 K 与值 V 来自编码器顶层记忆库（中文原文），实现任意长度中英软对齐。（注：GPT/LLaMA 等 Decoder-Only 模型省略此子层）。',
            '<strong>Weight Tying 省参妙招：</strong>输出层打分矩阵直接复用输入端词嵌入矩阵的转置，直接省下上亿词表参数。'
          ]
        },
        {
          icon: '⚡',
          title: '推理加速双璧：KV Cache 与分组查询注意力 (GQA)',
          points: [
            '<strong>KV Cache：</strong>每多吐 1 个新词，历史已生成词的 K、V 绝不会变！缓存下来后，单步计算复杂度从 O(t²·d) 骤降至 O(t·d)。',
            '<strong>GQA（分组共享）：</strong>把 h 个 Query 头分成 g 组，同组共享 1 份 KV 头（如 LLaMA-3 32个Q头共用8组KV），直接把长文本 KV Cache 显存砍掉 75%！',
            '<strong>训练稳定器：</strong>子层输出与注意力权重施加 Dropout 防过拟合，配合“先热身升温、再开方缓降”的 Noam 学习率调度。'
          ]
        }
      ],
      labId: 'lab_p6'
    },
    {
      id: 'p7',
      num: '07',
      badge: '全局速查 · 五大支柱',
      shortTitle: '全流程张量表与五大支柱',
      title: '7. 全链路张量维度流转图谱与 Transformer 五大底层支柱',
      lead: '把前面每一层串联成完整的工程蓝图：看清一个批次张量如何在 11 个算子中变形穿梭，最后浓缩掌握 5 条核心设计哲学。',
      analogy: '如果说每一层是工厂里的一道精密机床，这张 11 步流转表就是整条流水线的“工件尺寸验收单”——只要尺寸对得上，你就真正摸透了整个大模型前向传播的血脉。',
      studioStep: 14,
      derivationId: 'd7',
      cards: [],
      labId: 'lab_p7'
    }
  ];

  // Interactive Intuition Labs for Principles View
  function buildPrinciplesLab(labId, st) {
    if (labId === 'lab_p1') {
      const { p1_n: n, p1_d: d, p1_k: k } = st;
      const r = Math.min(n, 32);
      const saOps = n * n * d;
      const rnnOps = n * d * d;
      const cnnOps = k * n * d * d;
      const resOps = r * n * d;
      const cnnPath = Math.max(1, Math.ceil(Math.log(n) / Math.log(k)));
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>🧪 直观体验：拖动句子长度 n 与维度 d，对比四大架构的并行度与传话步数</h4>
              <p>亲眼看懂当常规序列长度 n &lt; d（如 n=512, d=512）时，自注意力如何在算力和路径上全面领先</p>
            </div>
          </div>
          <div class="lab-sliders-grid cols-3">
            <label class="lab-slider-item"><span>序列长度 <b>n = ${n}</b></span><input type="range" min="16" max="2048" step="16" value="${n}" data-plab="p1_n" /></label>
            <label class="lab-slider-item"><span>模型维度 <b>d = ${d}</b></span><input type="range" min="64" max="2048" step="64" value="${d}" data-plab="p1_d" /></label>
            <label class="lab-slider-item"><span>卷积核宽 <b>k = ${k}</b></span><input type="range" min="2" max="9" step="1" value="${k}" data-plab="p1_k" /></label>
          </div>
          <div class="matrix-scroll-box">
            <table class="theory-ref-table">
              <thead><tr><th>神经网络层类型</th><th>复杂度级别</th><th>当前单层计算量</th><th>GPU 串行等待步</th><th>最远两词交互路径</th></tr></thead>
              <tbody>
                <tr class="row-highlight"><td><strong>Self-Attention（自注意力）</strong></td><td><code>O(n² · d)</code></td><td><strong>${fmtLarge(saOps)}</strong></td><td><span class="tag-good">1 步全并发</span></td><td><span class="tag-good">1 步直连</span></td></tr>
                <tr><td><strong>RNN / LSTM（循环网络）</strong></td><td><code>O(n · d²)</code></td><td>${fmtLarge(rnnOps)}</td><td><span class="tag-bad">${n} 步串行排队</span></td><td><span class="tag-bad">${n} 步衰减</span></td></tr>
                <tr><td><strong>CNN（卷积网络）</strong></td><td><code>O(k · n · d²)</code></td><td>${fmtLarge(cnnOps)}</td><td><span class="tag-good">1 步可并发</span></td><td><span class="tag-warn">约 ${cnnPath} 层堆叠</span></td></tr>
                <tr><td><strong>局部限制注意力 (r=${r})</strong></td><td><code>O(r · n · d)</code></td><td>${fmtLarge(resOps)}</td><td><span class="tag-good">1 步全并发</span></td><td><span class="tag-warn">约 ${Math.ceil(n / r)} 步</span></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (labId === 'lab_p2') {
      const { p2_pos: pos, p2_k: k, p2_i: i } = st;
      const omega = 1 / Math.pow(10000, (2 * i) / 64);
      const x1 = 105 + Math.sin(pos * omega) * 68;
      const y1 = 95 - Math.cos(pos * omega) * 68;
      const x2 = 105 + Math.sin((pos + k) * omega) * 68;
      const y2 = 95 - Math.cos((pos + k) * omega) * 68;
      const angleDeg = (((k * omega) * 180) / Math.PI) % 360;
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>🧪 位置编码“多频时钟表盘”直觉图：看看词往后移 k 步时指针怎么转</h4>
              <p>低维通道（i 接近 0）像秒针转得快、高维通道（i 较大）像时针转得慢；固定步距 k 永远对应同一个旋转角度！</p>
            </div>
          </div>
          <div class="lab-sliders-grid cols-3">
            <label class="lab-slider-item"><span>词所在位置 <b>pos = ${pos}</b></span><input type="range" min="0" max="40" step="1" value="${pos}" data-plab="p2_pos" /></label>
            <label class="lab-slider-item"><span>两词相距 <b>k = ${k} 步</b></span><input type="range" min="1" max="20" step="1" value="${k}" data-plab="p2_k" /></label>
            <label class="lab-slider-item"><span>时钟刻度通道 <b>i = ${i}</b> (越低越快)</span><input type="range" min="0" max="31" step="1" value="${i}" data-plab="p2_i" /></label>
          </div>
          <div class="pe-verifier-grid">
            <div class="pe-svg-card">
              <svg viewBox="0 0 210 190" class="pe-unit-svg" aria-label="位置编码时钟指针图">
                <circle cx="105" cy="95" r="68" fill="none" stroke="var(--border-strong)" stroke-dasharray="4 3" />
                <line x1="25" y1="95" x2="185" y2="95" stroke="var(--border-subtle)" />
                <line x1="105" y1="15" x2="105" y2="175" stroke="var(--border-subtle)" />
                <line x1="105" y1="95" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#1e40af" stroke-width="2.6" />
                <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="5" fill="#1e40af" />
                <line x1="105" y1="95" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#15803d" stroke-width="2.6" />
                <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="5" fill="#15803d" />
                <text x="10" y="16" font-size="11" fill="#1e40af" font-weight="700">● 蓝针 pos=${pos}</text>
                <text x="112" y="16" font-size="11" fill="#15803d" font-weight="700">● 绿针 pos+k=${pos + k}</text>
                <text x="105" y="182" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">相对夹角恒为 ${angleDeg.toFixed(1)}°（不随 pos 变）</text>
              </svg>
            </div>
            <div class="theory-mini-info" style="margin:0;">
              <h5>🧭 观察要点（零公式也能懂）</h5>
              <ul>
                <li><strong>试着只拖动「词所在位置 pos」：</strong>你会发现蓝针和绿针同步绕圈，但<strong>两根针之间的夹角死死锁定在 ${angleDeg.toFixed(1)}° 一丝不变</strong>！</li>
                <li><strong>这就是相对位置感应的秘密：</strong>不管是第 3 个词对第 7 个词，还是第 30 个词对第 34 个词，它们在几何表盘上的相对夹角完全相同。</li>
                <li><strong>试着调大通道 i：</strong>指针立刻变慢（波长拉长），用来区分相距几百上千词的远距离段落关系。</li>
              </ul>
            </div>
          </div>
        </div>
      `;
    }

    if (labId === 'lab_p3') {
      const dk = st.p3_dk;
      const scaled = st.p3_scaled;
      const rawZ = [0.62 * Math.sqrt(dk), 0.15 * Math.sqrt(dk), -0.22 * Math.sqrt(dk), -0.45 * Math.sqrt(dk)];
      const z = rawZ.map(v => v / (scaled ? Math.sqrt(dk) : 1));
      const maxZ = Math.max(...z);
      const exps = z.map(v => Math.exp(v - maxZ));
      const sumE = exps.reduce((a, b) => a + b, 0);
      const probs = exps.map(e => e / sumE);
      const maxGrad = Math.max(...probs.map(p => p * (1 - p)));
      const collapsed = maxGrad < 0.03;

      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>🧪 直观演示：不除以 √d_k 时，注意力为什么会“一词独大、其他全死”？</h4>
              <p>把维度拉大到 64 或 256，切换右侧开关观察 Softmax 权重分布的变化</p>
            </div>
            <button type="button" class="btn-secondary-action btn-sm ${scaled ? 'is-active-ok' : 'is-danger'}" data-ptoggle="p3_scaled">
              ${scaled ? '✅ 已开启 ÷√d_k 稳压缩放' : '🚨 未缩放（直出高维点积）'}
            </button>
          </div>
          <label class="lab-slider-item" style="margin-bottom:8px;">
            <span>单个注意力头维度 <b>d_k = ${dk}</b>（缩放稳压因子 √d_k = ${Math.sqrt(dk).toFixed(2)}）</span>
            <input type="range" min="2" max="512" step="2" value="${dk}" data-plab="p3_dk" />
          </label>
          <div class="sm-sim-list">
            ${probs
              .map((p, idx) => {
                const pct = (p * 100).toFixed(1);
                return `<div class="sm-sim-row">
                  <span>候选词 Token ${idx + 1} (分数 ${z[idx].toFixed(2)})</span>
                  <div class="sm-bar-track"><div class="sm-bar-fill ${collapsed && idx === 0 ? 'saturated' : ''}" style="width:${pct}%"></div></div>
                  <span class="sm-pct">${pct}%</span>
                </div>`;
              })
              .join('')}
          </div>
          <div class="lab-callout-bar">
            ${collapsed ? '⚠️ 注意看：Token 1 垄断了几乎全部权重，Softmax 梯度骤降到 ' + maxGrad.toFixed(4) + '，反向传播无法纠正参数！开启 ÷√d_k 即可瞬间恢复平滑健康分布。' : '✓ 分布合理平滑：多个相关词都能分配到合适注意力权重，反向学习梯度处于健康灵敏区间（max ∂S/∂z = ' + maxGrad.toFixed(3) + '）。'}
          </div>
        </div>
      `;
    }

    if (labId === 'lab_p4') {
      const L = st.p4_L;
      const retention = Math.pow(1 / 1.18, L) * 100;
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>🧪 深层大模型稳定性直观测试：拖动层数 L 对比 Post-LN 与 Pre-LN</h4>
              <p>现代大模型动辄 32 层（LLaMA-7B）甚至 80+ 层（LLaMA-70B），看看纠错信号传回第 1 层还剩多少</p>
            </div>
          </div>
          <label class="lab-slider-item" style="margin-bottom:10px;">
            <span>网络堆叠总层数 <b>L = ${L} 层</b></span>
            <input type="range" min="4" max="96" step="4" value="${L}" data-plab="p4_L" />
          </label>
          <div class="norm-surv-bars">
            <div class="nsb-row">
              <span><strong>原版 Post-LN</strong>（LN 挡在残差干道上）传回底层信号</span>
              <div class="sm-bar-track"><div class="sm-bar-fill ${retention < 5 ? 'saturated' : ''}" style="width:${Math.max(1.5, Math.min(100, retention)).toFixed(1)}%"></div></div>
              <span class="nsb-val">${retention < 0.01 ? retention.toExponential(1) + '%' : retention.toFixed(1) + '%'}</span>
            </div>
            <div class="nsb-row">
              <span><strong>现代 Pre-LN</strong>（干道全程无阻直通）传回底层信号</span>
              <div class="sm-bar-track"><div class="sm-bar-fill ok" style="width:100%"></div></div>
              <span class="nsb-val txt-ok">≥ 100% 畅通</span>
            </div>
          </div>
        </div>
      `;
    }

    if (labId === 'lab_p5') {
      const z = st.p5_z;
      const g = st.p5_gate;
      const relu = Math.max(0, z);
      const swishG = g / (1 + Math.exp(-g));
      const swiglu = swishG * z;
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>🧪 FFN 通道筛选直觉体验：ReLU 硬切 vs SwiGLU 智能门控</h4>
              <p>观察当输入信息通道为负或正时，门控分支如何像“水龙头”一样平滑控制信息放行强度</p>
            </div>
          </div>
          <div class="lab-sliders-grid cols-2">
            <label class="lab-slider-item"><span>内容信号值 x·W₁ = <b>${z.toFixed(2)}</b></span><input type="range" min="-3.5" max="3.5" step="0.1" value="${z}" data-plab="p5_z" /></label>
            <label class="lab-slider-item"><span>门控水龙头 x·W_gate = <b>${g.toFixed(2)}</b></span><input type="range" min="-3.5" max="3.5" step="0.1" value="${g}" data-plab="p5_gate" /></label>
          </div>
          <div class="norm-compare-grid">
            <div class="nc-card">
              <div class="nc-head"><strong>传统 ReLU 激活输出</strong></div>
              <code>max(0, ${z.toFixed(2)}) = <strong>${relu.toFixed(2)}</strong></code>
              <span class="nc-note">只要小于 0 一律冷酷清零，没有中间商量余地</span>
            </div>
            <div class="nc-card rms">
              <div class="nc-head"><strong>现代 SwiGLU 门控输出（两路同位置逐位相乘）</strong></div>
              <code>Swish(${g.toFixed(2)}) × ${z.toFixed(2)} = <strong>${swiglu.toFixed(2)}</strong></code>
              <span class="nc-note">门控信号平滑开合，可按上下文精准决定放行或抑制该知识通道</span>
            </div>
          </div>
        </div>
      `;
    }

    if (labId === 'lab_p6') {
      const tStep = st.p6_t;
      const h = st.p6_h;
      const g = Math.min(h, st.p6_g);
      const toks = ['<BOS>', 'I', 'like', 'cats'];
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>🧪 解码防作弊掩码矩阵 + KV Cache / GQA 显存提速直观面板</h4>
              <p>左看解码器怎么屏蔽未来词，右算 KV Cache 与 GQA 为大模型省下了多少算力和显存</p>
            </div>
          </div>
          <div class="theory-two-col">
            <div class="ch6-panel">
              <h5>🛡️ 因果掩码可见性表（绿色可见，红色遮挡）</h5>
              <table class="cm-grid-table">
                <thead><tr><th>当前词 \\ 历史词</th>${toks.map(t => `<th>${esc(t)}</th>`).join('')}</tr></thead>
                <tbody>
                  ${toks
                    .map((rt, r) => `<tr><th>${esc(rt)}</th>${toks.map((_, c) => `<td class="cm-cell ${c > r ? 'is-mask' : 'is-open'}">${c > r ? '🚫 未来遮挡' : '✓ 可参考'}</td>`).join('')}</tr>`)
                    .join('')}
                </tbody>
              </table>
            </div>
            <div class="ch6-panel">
              <h5>⚡ KV Cache + GQA 工程省算器</h5>
              <label class="lab-slider-item"><span>对话已生成长度 <b>t = ${tStep} 词</b></span><input type="range" min="16" max="2048" step="16" value="${tStep}" data-plab="p6_t" /></label>
              <label class="lab-slider-item"><span>Query 头 <b>h = ${h}</b> · KV 共享组 <b>g = ${g}</b></span>
                <div style="display:flex;gap:6px;">
                  <input type="range" min="4" max="32" step="4" value="${h}" data-plab="p6_h" />
                  <input type="range" min="1" max="${h}" step="1" value="${g}" data-plab="p6_g" />
                </div>
              </label>
              <div class="ch6-kpi-list">
                <div>• 开启 KV Cache：本步计算提速 <strong>${tStep}×</strong>（不再重复算前面 ${tStep - 1} 个词的 K、V）</div>
                <div>• 开启 GQA (${g}/${h})：KV 显存直降至 <strong>${((g / h) * 100).toFixed(0)}%</strong>（节省 ${(100 - (g / h) * 100).toFixed(0)}% 显存）</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (labId === 'lab_p7') {
      const shapeRows = [
        ['1. 词嵌入 (Embedding)', '(B, L)', '词表 W_E (V×512) 查表并 ×√512', '(B, L, 512)', '离散文字变为连续语义向量'],
        ['2. 位置编码 (+PE)', '(B, L, 512)', '正余弦 PE (L×512) 广播相加', '(B, L, 512)', '注入词序信息打破置换不变性'],
        ['3. Q/K/V 投影与分头', '(B, L, 512)', '3 张 512×512 矩阵映射并拆 8 头', '(B, 8, L, 64)', '8 个独立子空间并行准备'],
        ['4. 缩放点积打分', '(B, 8, L, 64)', 'Q·Kᵀ 除以 √64 再做 Softmax', '(B, 8, L, L)', '得到全句两两相关度百分比'],
        ['5. Value 加权聚合', 'A × V_h', '按相关度百分比加权混合 V', '(B, 8, L, 64)', '每个词吸收上下文语义'],
        ['6. 多头拼接与融合', '(B, 8, L, 64)', 'Concat 拼回 512 维再乘 W^O', '(B, L, 512)', '8 位专家结论交叉汇总'],
        ['7. 残差 Add & Norm', '(B, L, 512)', '原向量 +x 并经 LayerNorm 稳压', '(B, L, 512)', '保护梯度高速路并稳住数值分布'],
        ['8. 编码 FFN 升降维', '(B, L, 512)', '512 → 2048 (ReLU) → 512', '(B, L, 512)', '逐词高维知识提纯与通道重组'],
        ['9. 解码掩码自注意力', '(B, L_tgt, 512)', '上三角施加 −∞ 因果掩码', '(B, L_tgt, 512)', '单向聚合已生成目标前缀'],
        ['10. 跨塔交叉注意力', 'Q_dec 与 K_enc,V_enc', '得分矩阵维度 (B, 8, L_tgt, L)', '(B, L_tgt, 512)', '中英异源跨序列软对齐'],
        ['11. 线性词表预测头', '(B, L_tgt, 512)', '乘 W_vocab (512×V) + Softmax', '(B, L_tgt, V)', '输出下一词全词表概率分布']
      ];
      const pillars = [
        ['① 拓扑重构', '纯注意力替代循环，最远词通信路径压为 O(1)，释放 GPU 全并行算力。'],
        ['② 尺度守恒', '嵌入 ×√d 平衡位置波，注意力 ÷√d_k 稳定方差防 Softmax 梯灭。'],
        ['③ 几何外推', '从加性正余弦时钟演进到 RoPE 旋转内积，原生捕获相对距离并外推长文。'],
        ['④ 梯度高速路', '残差 +x 配 Pre-LN 与 RMSNorm，建起直达第 1 层的无损纠错通道。'],
        ['⑤ 工程扩展闭环', 'Causal Mask 保并发训练，KV Cache + GQA 提速推理，12d² / 6N 指导预算。']
      ];
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>📋 全流程 11 步张量形状验收表（原论文 Base: d_model=512, h=8, d_ff=2048）</h4>
              <p>清晰追踪数据在每一层的尺寸变化</p>
            </div>
          </div>
          <div class="matrix-scroll-box">
            <table class="theory-ref-table">
              <thead><tr><th>算子 / 网络层</th><th>输入维度</th><th>核心操作</th><th>输出维度</th><th>这一步干了什么</th></tr></thead>
              <tbody>
                ${shapeRows.map(r => `<tr><td><strong>${esc(r[0])}</strong></td><td><code>${esc(r[1])}</code></td><td>${esc(r[2])}</td><td><code class="shape-highlight">${esc(r[3])}</code></td><td>${esc(r[4])}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="theory-lab-box">
          <div class="tlb-head"><div><h4>🏛️ Transformer 五大底层架构支柱总结</h4></div></div>
          <div class="summary-pillars-grid">
            ${pillars.map(p => `<div class="pillar-card"><h5>${esc(p[0])}</h5><p>${esc(p[1])}</p></div>`).join('')}
          </div>
        </div>
      `;
    }
    return '';
  }

  function renderPrinciplesView(containerEl) {
    if (!containerEl) return;

    let doneSet = new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) doneSet = new Set(saved);
    } catch (e) {}

    const state = {
      activeId: 'p1',
      lab: { p1_n: 512, p1_d: 512, p1_k: 3, p2_pos: 3, p2_k: 4, p2_i: 0, p3_dk: 64, p3_scaled: true, p4_L: 32, p5_z: -0.8, p5_gate: 1.2, p6_t: 512, p6_h: 32, p6_g: 8 }
    };

    function saveDone() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...doneSet])); } catch (e) {}
    }

    function paint() {
      const idx = Math.max(0, CHAPTERS.findIndex(c => c.id === state.activeId));
      const ch = CHAPTERS[idx];
      const pct = Math.round((doneSet.size / CHAPTERS.length) * 100);
      const isDone = doneSet.has(ch.id);

      containerEl.innerHTML = `
        <div class="editorial-shell">
          <aside class="editorial-sidebar">
            <div class="ts-progress-card">
              <div class="ts-prog-top">
                <strong>🧠 底层原理解析</strong>
                <span class="ts-prog-val">已读 ${doneSet.size} / ${CHAPTERS.length}</span>
              </div>
              <div class="ts-prog-bar"><div class="ts-prog-fill" style="width:${pct}%"></div></div>
              <p class="es-desc">专注吃透架构原理与各层分工，无公式压力；随时可跳转看完整推导。</p>
            </div>
            <nav class="theory-nav-list" aria-label="底层原理解析目录">
              ${CHAPTERS.map(c => `
                <button type="button" class="theory-nav-item ${c.id === ch.id ? 'active' : ''} ${doneSet.has(c.id) ? 'is-done' : ''}" data-pch="${c.id}">
                  <span class="tni-num">${doneSet.has(c.id) ? '✓' : c.num}</span>
                  <span class="tni-label">${esc(c.shortTitle)}</span>
                </button>`).join('')}
            </nav>
            <button type="button" class="btn-cross-companion" id="btn-go-derivations-side" data-deriv="${ch.derivationId}">
              📐 前往「数学公式推导」板块 →
            </button>
          </aside>

          <article class="editorial-main">
            <header class="theory-hero-card">
              <div class="thc-top">
                <span class="phase-pill">${esc(ch.badge)}</span>
                <div class="thc-actions">
                  <button type="button" class="btn-secondary-action btn-sm ${isDone ? 'is-active-ok' : ''}" id="btn-p-done">
                    ${isDone ? '✅ 本章已掌握' : '☑ 标记已掌握'}
                  </button>
                  <button type="button" class="btn-secondary-action btn-sm" id="btn-p-to-deriv" data-deriv="${ch.derivationId}">
                    📐 看本层数学推导 →
                  </button>
                  <button type="button" class="btn-ghost-action btn-sm" id="btn-p-to-studio" data-step="${ch.studioStep}">
                    🔬 去单步推演 (Step ${ch.studioStep})
                  </button>
                  <a href="transformer_3d.html" target="_blank" class="btn-ghost-action btn-sm" style="text-decoration:none;">
                    🧊 3D 双塔空间
                  </a>
                </div>
              </div>
              <h2 class="thc-title">${esc(ch.title)}</h2>
              <p class="thc-lead">${esc(ch.lead)}</p>
              <div class="beginner-analogy-banner">
                <strong>🌱 一句话直观类比：</strong>${esc(ch.analogy)}
              </div>
            </header>

            ${ch.cards.length ? `
              <div class="principle-cards-stack">
                ${ch.cards.map(card => `
                  <section class="principle-detail-card">
                    <h3 class="pdc-title"><span>${card.icon}</span> ${esc(card.title)}</h3>
                    <ul class="pdc-list">
                      ${card.points.map(pt => `<li>${pt}</li>`).join('')}
                    </ul>
                  </section>`).join('')}
              </div>` : ''}

            <div id="p-lab-host">${buildPrinciplesLab(ch.labId, state.lab)}</div>

            <footer class="theory-bottom-pager">
              <button type="button" class="btn-secondary-action btn-sm" id="btn-p-prev" ${idx <= 0 ? 'disabled' : ''}>◀ 上一节</button>
              <span class="tbp-indicator">原理解析 · 第 ${idx + 1} / ${CHAPTERS.length} 节</span>
              <button type="button" class="btn-primary-glow btn-sm" id="btn-p-next" ${idx >= CHAPTERS.length - 1 ? 'disabled' : ''}>下一节 ▶</button>
            </footer>
          </article>
        </div>
      `;

      bindAll(idx, ch);
    }

    function bindLab(ch) {
      const host = containerEl.querySelector('#p-lab-host');
      if (!host) return;
      host.querySelectorAll('input[data-plab]').forEach(inp => {
        inp.addEventListener('input', () => {
          const k = inp.getAttribute('data-plab');
          state.lab[k] = parseFloat(inp.value);
          if (k === 'p6_h' && state.lab.p6_g > state.lab.p6_h) state.lab.p6_g = state.lab.p6_h;
          host.innerHTML = buildPrinciplesLab(ch.labId, state.lab);
          bindLab(ch);
          const f = host.querySelector(`input[data-plab="${k}"]`);
          if (f) f.focus();
        });
      });
      host.querySelectorAll('[data-ptoggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-ptoggle');
          state.lab[k] = !state.lab[k];
          host.innerHTML = buildPrinciplesLab(ch.labId, state.lab);
          bindLab(ch);
        });
      });
    }

    function bindAll(idx, ch) {
      containerEl.querySelectorAll('[data-pch]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.activeId = btn.getAttribute('data-pch');
          paint();
          containerEl.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      const btnDone = containerEl.querySelector('#btn-p-done');
      if (btnDone) {
        btnDone.addEventListener('click', () => {
          if (doneSet.has(ch.id)) doneSet.delete(ch.id);
          else doneSet.add(ch.id);
          saveDone();
          paint();
        });
      }

      const goDeriv = btn => {
        if (!btn) return;
        btn.addEventListener('click', () => {
          const dId = btn.getAttribute('data-deriv') || 'd1';
          if (typeof ns.openDerivationTopic === 'function') ns.openDerivationTopic(dId);
        });
      };
      goDeriv(containerEl.querySelector('#btn-p-to-deriv'));
      goDeriv(containerEl.querySelector('#btn-go-derivations-side'));

      const btnStudio = containerEl.querySelector('#btn-p-to-studio');
      if (btnStudio && typeof ns.jumpToStudioStep === 'function') {
        btnStudio.addEventListener('click', () => {
          ns.jumpToStudioStep(parseInt(btnStudio.getAttribute('data-step') || '1', 10));
        });
      }

      const btnPrev = containerEl.querySelector('#btn-p-prev');
      const btnNext = containerEl.querySelector('#btn-p-next');
      if (btnPrev && idx > 0) {
        btnPrev.addEventListener('click', () => { state.activeId = CHAPTERS[idx - 1].id; paint(); containerEl.scrollTo({ top: 0, behavior: 'smooth' }); });
      }
      if (btnNext && idx < CHAPTERS.length - 1) {
        btnNext.addEventListener('click', () => { state.activeId = CHAPTERS[idx + 1].id; paint(); containerEl.scrollTo({ top: 0, behavior: 'smooth' }); });
      }

      bindLab(ch);
    }

    ns.PrinciplesLab.selectChapter = chId => {
      if (CHAPTERS.some(c => c.id === chId)) {
        state.activeId = chId;
        paint();
        containerEl.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    paint();
  }

  ns.PrinciplesLab = {
    renderPrinciplesView
  };
})(window.TransformerStudio);
