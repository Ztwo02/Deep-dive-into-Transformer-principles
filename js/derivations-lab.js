/**
 * Transformer White-Box Studio - Dedicated Mathematical Formula & Step-by-Step Derivations Lab (📐 公式推导)
 * Normative textbook-style math rendering, zero obscure symbols (no ⊙), complete term dictionaries,
 * detailed zero-jump algebraic derivations, and on-demand collapsible "💡 简单场景解析" drawers.
 */

window.TransformerStudio = window.TransformerStudio || {};

(function (ns) {
  'use strict';

  const STORAGE_KEY = 'tf_derivations_done_v1';

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtLarge(n) {
    if (n >= 1e24) return (n / 1e24).toFixed(2) + ' Y (10²⁴)';
    if (n >= 1e21) return (n / 1e21).toFixed(2) + ' Z (10²¹)';
    if (n >= 1e18) return (n / 1e18).toFixed(2) + ' E (10¹⁸)';
    if (n >= 1e15) return (n / 1e15).toFixed(2) + ' P (10¹⁵)';
    if (n >= 1e12) return (n / 1e12).toFixed(2) + ' T (万亿)';
    if (n >= 1e9) return (n / 1e9).toFixed(2) + ' B (十亿)';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + ' M (百万)';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + ' K';
    return String(Math.round(n));
  }

  // Normative math formatting helpers (italic variables, upright operators, crisp fractions/matrices)
  function mv(html) { return `<i class="m-var">${html}</i>`; }
  function op(txt) { return `<span class="m-op">${txt}</span>`; }
  function symBtn(fid, key, html) {
    return `<button type="button" class="f-sym" data-fid="${esc(fid)}" data-term="${esc(key)}" title="点击查看此符号的定义与意义">${html}</button>`;
  }
  function frac(numHtml, denHtml) {
    return `<span class="m-frac"><span class="m-num">${numHtml}</span><span class="m-den">${denHtml}</span></span>`;
  }
  function mat(rows) {
    return `<span class="m-mat"><span class="m-mat-l"></span><span class="m-mat-body">${rows
      .map(r => {
        const cells = Array.isArray(r) ? r : [r];
        return `<span class="m-mat-row">${cells.map(c => `<span class="m-mat-cell">${c}</span>`).join('')}</span>`;
      })
      .join('')}</span><span class="m-mat-r"></span></span>`;
  }
  function bigOp(topHtml, botHtml, glyph = '∑') {
    return `<span class="m-op-lim"><span class="m-lim-top">${topHtml}</span><span class="m-lim-sym">${glyph}</span><span class="m-lim-bot">${botHtml}</span></span>`;
  }

  // =========================================================================
  // NORMATIVE FORMULAS + COMPLETE SYMBOL DICTIONARIES (ZERO ⊙)
  // =========================================================================
  const FORMULAS = {
    embed_pe: {
      title: '公式 1：词嵌入尺度缩放与正余弦绝对位置编码',
      defaultTerm: 'sqrt_d',
      eqHtml: () => `
        <div class="eq-lines">
          <div class="eq-line">
            ${symBtn('embed_pe', 'E', mv('E'))} = ${symBtn('embed_pe', 'lookup', op('Lookup'))}(${symBtn('embed_pe', 'Xidx', `${mv('X')}<sub>idx</sub>`)}, ${symBtn('embed_pe', 'WE', `${mv('W')}<sub>E</sub>`)}) · ${symBtn('embed_pe', 'sqrt_d', `√${mv('d')}<sub>model</sub>`)}, &nbsp;&nbsp; ${mv('X')}<sub>0</sub> = ${mv('E')} + ${mv('PE')}
          </div>
          <div class="eq-line">
            ${symBtn('embed_pe', 'pe_even', `${op('PE')}<sub>(pos, 2i)</sub>`)} = ${op('sin')}<span class="m-paren">(</span>${frac(symBtn('embed_pe', 'pos', mv('pos')), symBtn('embed_pe', 'base', `10000<sup>2${mv('i')} / ${mv('d')}<sub>model</sub></sup>`))}<span class="m-paren">)</span>, &nbsp;&nbsp;
            ${symBtn('embed_pe', 'pe_odd', `${op('PE')}<sub>(pos, 2i+1)</sub>`)} = ${op('cos')}<span class="m-paren">(</span>${frac(symBtn('embed_pe', 'pos', mv('pos')), symBtn('embed_pe', 'base', `10000<sup>2${mv('i')} / ${mv('d')}<sub>model</sub></sup>`))}<span class="m-paren">)</span>
          </div>
        </div>`,
      terms: {
        E: { sym: 'E', read: '嵌入张量 E', shape: 'ℝ^(B × L × d_model)', plain: '每个词查表并放大音量后得到的连续向量矩阵。', without: '没有连续向量，文字无法进入矩阵乘法与反向求导。' },
        lookup: { sym: 'Lookup(·)', read: '索引查表', shape: '整数 ID → 浮点行向量', plain: '按词的编号去字典 W_E 里直接取出对应那一行数字，而非矩阵相乘。', without: '离散词号（如 101、102）缺乏语义远近概念。' },
        Xidx: { sym: 'X_idx', read: '词元索引矩阵', shape: 'ℕ^(B × L)', plain: 'B 句话、每句 L 个词各自对应的词表编号。', without: '无法定位词典行号。' },
        WE: { sym: 'W_E', read: '词表嵌入矩阵', shape: 'ℝ^(V × d_model)', plain: '共收录 V 个词，每个词配 d_model 个可学习实数坐标。', without: '无法学习词义相似性。' },
        sqrt_d: { sym: '√d_model', read: '根号下 d_model', shape: '标量 (d=512 时 ≈ 22.63)', plain: '将初始化数值偏小的词嵌入能量放大，与后续幅值在 [−1, +1] 的位置编码 PE 达成能量平衡。', without: '不放大词义，位置编码 PE 会直接淹没词向量本身。' },
        pe_even: { sym: 'PE_(pos, 2i)', read: '第 pos 词第 2i 维（偶数位）位置编码', shape: '标量 ∈ [−1, 1]', plain: '正弦分量，与紧邻的奇数位余弦分量构成一对二维旋转坐标。', without: '缺少成对三角函数，无法写出相对偏移线性旋转矩阵。' },
        pe_odd: { sym: 'PE_(pos, 2i+1)', read: '第 pos 词第 2i+1 维（奇数位）位置编码', shape: '标量 ∈ [−1, 1]', plain: '余弦分量，和偶数位配合标定该维度频率上的相位角。', without: '二维旋转不变性失效。' },
        pos: { sym: 'pos', read: '绝对位置下标', shape: '整数 0, 1, …, L−1', plain: '词在句子中排第几位。', without: '去掉 pos 后所有位置完全相同，无法区分“我爱猫”与“猫爱我”。' },
        base: { sym: '10000^(2i/d_model)', read: '几何级数波长分母', shape: '随通道 i 从 1 增至 10000', plain: '构造多频率时钟：i=0 高频分辨相邻词，i 较大时低频分辨远距离段落。', without: '全部维度同频率会导致短距离内编码重复撞车。' }
      }
    },

    rope_core: {
      title: '公式 2：旋转位置编码 (RoPE) 相对位移内积公式',
      defaultTerm: 'Rnm',
      eqHtml: () => `
        <div class="eq-lines">
          <div class="eq-line">
            ${symBtn('rope_core', 'qt', `${mv('q̃')}<sub>m</sub>`)} = ${symBtn('rope_core', 'Rm', `${mv('R')}<sub>m</sub>`)} ${symBtn('rope_core', 'qm', `${mv('q')}<sub>m</sub>`)}, &nbsp;&nbsp;
            ${symBtn('rope_core', 'kt', `${mv('k̃')}<sub>n</sub>`)} = ${symBtn('rope_core', 'Rn', `${mv('R')}<sub>n</sub>`)} ${symBtn('rope_core', 'kn', `${mv('k')}<sub>n</sub>`)}
          </div>
          <div class="eq-line">
            ${symBtn('rope_core', 'qt', `${mv('q̃')}<sub>m</sub><sup>⊤</sup>`)} ${symBtn('rope_core', 'kt', `${mv('k̃')}<sub>n</sub>`)} = (${mv('R')}<sub>m</sub> ${mv('q')}<sub>m</sub>)<sup>⊤</sup> (${mv('R')}<sub>n</sub> ${mv('k')}<sub>n</sub>) = ${mv('q')}<sub>m</sub><sup>⊤</sup> ${symBtn('rope_core', 'Rnm', `${mv('R')}<sub>n−m</sub>`)} ${mv('k')}<sub>n</sub>
          </div>
        </div>`,
      terms: {
        qt: { sym: 'q̃_m', read: '旋转后的查询向量 q-tilde-m', shape: 'ℝ^(d_k)', plain: '给第 m 个词的 Query 向量在各个二维平面上原地旋转 m 步角度。', without: '不旋转则点积不含位置信息。' },
        kt: { sym: 'k̃_n', read: '旋转后的键向量 k-tilde-n', shape: 'ℝ^(d_k)', plain: '给第 n 个词的 Key 向量旋转 n 步角度。', without: '无法与 q̃_m 形成相对角度差。' },
        Rm: { sym: 'R_m', read: '位置 m 的分块对角正交旋转矩阵', shape: 'ℝ^(d_k × d_k)', plain: '由 d_k/2 个 2×2 旋转小矩阵沿对角线拼成，只改变方向、不改变向量模长。', without: '非正交矩阵会拉伸/压缩模长破坏梯度。' },
        Rn: { sym: 'R_n', read: '位置 n 的旋转矩阵', shape: 'ℝ^(d_k × d_k)', plain: '第 n 位置对应的正交旋转矩阵。', without: '无法与 R_m 构成群乘积。' },
        qm: { sym: 'q_m, k_n', read: '旋转前纯语义 Q/K 向量', shape: 'ℝ^(d_k)', plain: '仅包含词义特征的原始查询/键向量。', without: '丧失词义匹配基础。' },
        kn: { sym: 'k_n', read: '第 n 位置纯语义 Key', shape: 'ℝ^(d_k)', plain: '等待被查询匹配的内容键向量。', without: '无匹配目标。' },
        Rnm: { sym: 'R_{n−m} = R_m^⊤ R_n', read: '相对位移旋转矩阵', shape: '仅取决于相对距离 (n − m)', plain: '核心结论：绝对位置 m 和 n 在点积相乘中完美抵消，注意力打分只看两词相对间隔 (n − m)！', without: '失去 RoPE 相对位置不变性与优异的长上下文外推能力。' }
      }
    },

    attn_full: {
      title: '公式 3：缩放点积注意力与多头投影公式',
      defaultTerm: 'sqrt_dk',
      eqHtml: () => `
        <div class="eq-lines">
          <div class="eq-line">
            ${op('Attention')}(${symBtn('attn_full', 'Q', mv('Q'))}, ${symBtn('attn_full', 'K', mv('K'))}, ${symBtn('attn_full', 'V', mv('V'))}) = ${symBtn('attn_full', 'sm', op('Softmax'))}<span class="m-paren">(</span>${frac(`${symBtn('attn_full', 'Q', mv('Q'))} ${symBtn('attn_full', 'KT', `${mv('K')}<sup>⊤</sup>`)}`, symBtn('attn_full', 'sqrt_dk', `√${mv('d')}<sub>k</sub>`))} + ${symBtn('attn_full', 'M', mv('M'))}<span class="m-paren">)</span> ${symBtn('attn_full', 'V', mv('V'))}
          </div>
          <div class="eq-line" style="font-size:0.92em;">
            ${op('MultiHead')}(${mv('Q')}, ${mv('K')}, ${mv('V')}) = ${symBtn('attn_full', 'concat', op('Concat'))}(${symBtn('attn_full', 'head', `${op('head')}<sub>1</sub>, …, ${op('head')}<sub>h</sub>`)}) ${symBtn('attn_full', 'WO', `${mv('W')}<sup>O</sup>`)}
          </div>
        </div>`,
      terms: {
        Q: { sym: 'Q = X W^Q', read: '查询矩阵 Query', shape: 'ℝ^(L × d_k)', plain: '每个词发出的“主动提问特征”。', without: '无法决定想在句子中检索哪类关联信息。' },
        K: { sym: 'K = X W^K', read: '键矩阵 Key', shape: 'ℝ^(L × d_k)', plain: '每个词挂在身上的“检索标签特征”。', without: '无匹配索引基准。' },
        KT: { sym: 'K^⊤', read: 'K 的转置矩阵 (K-transpose)', shape: 'ℝ^(d_k × L)', plain: '把 K 行列互换，使 (L×d_k) 与 (d_k×L) 相乘恰好得到 L×L 的全句两两相似度得分表。', without: '矩阵内维不匹配，无法完成两两点积运算。' },
        sqrt_dk: { sym: '√d_k', read: '根号下 d_k（方差缩放因子）', shape: '标量 (d_k=64 时为 8)', plain: '把随维度膨胀为 d_k 倍的点积方差精准压回 1，避免 Softmax 饱和梯度归零。', without: '高维点积落入极端值区，Softmax 导数趋近 0，模型直接训死。' },
        M: { sym: 'M', read: '掩码矩阵 Mask', shape: '0 或 −∞，ℝ^(L × L)', plain: '屏蔽位置填 −∞（经 Softmax 后变 0%），允许位置填 0。', without: 'Decoder 训练会偷看未来词，Padding 空白符也会污染权重。' },
        sm: { sym: 'Softmax(·)', read: '逐行指数归一化函数', shape: '实数行 → 概率分布行 (和为 1)', plain: '先取 e^z 变正并放大优胜者，再除同行总和化为百分比权重。', without: '无法构成合法的概率加权平均。' },
        V: { sym: 'V = X W^V', read: '值矩阵 Value', shape: 'ℝ^(L × d_v)', plain: '真正携带上下文语义干货的实体特征矩阵，按 Softmax 权重加权聚合输出。', without: '只剩空洞的概率表，拿不到语义特征。' },
        head: { sym: 'head_j', read: '第 j 个注意力头', shape: 'ℝ^(L × d_v)，d_v = d_model / h', plain: 'h 个并行子空间分别捕捉主谓语法、指代、修饰等不同视角。', without: '单头只能用一套权重平均所有关系，语义互相稀释。' },
        concat: { sym: 'Concat(·)', read: '特征维拼接', shape: 'h × (L, d_v) → (L, d_model)', plain: '把 h 个头的输出并排拼接还原为总维度 d_model。', without: '输出维度残缺，无法和残差 +x 对齐相加。' },
        WO: { sym: 'W^O', read: '多头输出混合矩阵', shape: 'ℝ^(d_model × d_model)', plain: '对拼接后的多头特征做跨头线性融合，让不同头的结论互相整合。', without: '各头结果孤立排列，缺乏本层跨头交互。' }
      }
    },

    ln_res_full: {
      title: '公式 4：LayerNorm、RMSNorm 与残差梯度方程（已用清晰“×逐位乘”替代生僻符号）',
      defaultTerm: 'elem_mul',
      eqHtml: () => `
        <div class="eq-lines">
          <div class="eq-line">
            ${op('LN')}(${mv('u')}) = ${symBtn('ln_res_full', 'gamma', mv('γ'))} ${symBtn('ln_res_full', 'elem_mul', '<span class="m-elem-mul">×</span>')} ${frac(`${mv('u')} − ${symBtn('ln_res_full', 'mu', mv('μ'))}`, `√(${symBtn('ln_res_full', 'sig2', `${mv('σ')}<sup>2</sup>`)} + ${symBtn('ln_res_full', 'eps', mv('ε'))})`)} + ${symBtn('ln_res_full', 'beta', mv('β'))}
          </div>
          <div class="eq-line">
            ${op('RMSNorm')}(${mv('u')}) = ${frac(mv('u'), symBtn('ln_res_full', 'rms', `${op('RMS')}(${mv('u')})`))} ${symBtn('ln_res_full', 'elem_mul', '<span class="m-elem-mul">×</span>')} ${symBtn('ln_res_full', 'gamma', mv('γ'))}, &nbsp;&nbsp;
            ${op('RMS')}(${mv('u')}) = √<span class="m-paren">(</span>${frac('1', mv('d'))} ${bigOp(mv('d'), `${mv('j')}=1`)} ${mv('u')}<sub>j</sub><sup>2</sup> + ${mv('ε')}<span class="m-paren">)</span>
          </div>
          <div class="eq-line" style="font-size:0.94em;">
            ${frac(`∂${mv('ℒ')}`, `∂${mv('x')}`)} = ${frac(`∂${mv('ℒ')}`, `∂${mv('y')}`)} <span class="m-paren">(</span>${symBtn('ln_res_full', 'I', mv('I'))} + ${frac(`∂${mv('ℱ')}(${mv('x')})`, `∂${mv('x')}`)}<span class="m-paren">)</span>
          </div>
        </div>`,
      terms: {
        elem_mul: { sym: '×（对应位置逐位相乘）', read: '逐元素对应相乘（替代晦涩的 ⊙ 符号）', shape: '两个等长向量 → 等长向量', plain: '非常简单：把左边向量和右边向量“第 1 个数乘第 1 个数、第 2 个数乘第 2 个数……”，绝不是复杂的矩阵乘法！就像两张购物清单的“数量 × 单价”逐项核对。', without: '若误用矩阵乘法会导致维度不匹配；逐位乘才能让每个通道独立缩放。' },
        mu: { sym: 'μ (miu)', read: '读作“缪”，单向量均值', shape: '标量 = (1/d) ∑ u_j', plain: '把单个词的 d 个数字求平均，减掉 μ 让数据中心回到 0。', without: 'RMSNorm 证明省掉 μ 几乎不降精度，还大幅节省 GPU 访存耗时。' },
        sig2: { sym: 'σ² (sigma²)', read: '读作“西格玛平方”，方差', shape: '标量 = (1/d) ∑ (u_j − μ)²', plain: '衡量这组特征数字的离散起伏大小；除以标准差 σ 可把幅度拉稳。', without: '深层激活值会越来越大导致数值上溢（NaN）。' },
        eps: { sym: 'ε (epsilon)', read: '读作“艾普西龙”，防除零极小值', shape: '常数 10⁻⁵ 或 10⁻⁶', plain: '安全保险垫：防止万一 σ² = 0 时触发除以 0 的程序崩溃。', without: '极端常数向量会导致计算报错 NaN。' },
        gamma: { sym: 'γ (gamma)', read: '读作“伽马”，可学习缩放增益', shape: 'ℝ^(d_model)，初值全 1', plain: '给每个通道一把“音量调节旋钮”，让网络自行恢复重要维度的幅值。', without: '所有特征通道被迫永久等方差，削弱表达灵活性。' },
        beta: { sym: 'β (beta)', read: '读作“贝塔”，可学习平移偏置', shape: 'ℝ^(d_model)，初值全 0', plain: '允许网络学习每个通道标准化后的最佳中心偏移量。', without: '均值强制锁定在 0；现代 RMSNorm 直接省略 β。' },
        rms: { sym: 'RMS(u)', read: '均方根尺度', shape: '标量', plain: '平方求平均再开根号，一步完成幅值统一缩放，跳过求均值 μ 与两次全向量减法。', without: '退回传统 LayerNorm，推理归一层耗时增加。' },
        I: { sym: 'I (单位矩阵)', read: '恒等映射单位阵', shape: '对角全 1 方阵', plain: '残差 y = x + ℱ(x) 求导自然产生的 “+1 恒等项”，让顶层梯度无损穿透几十层直抵底层。', without: '深层网络梯度被迫连乘小于 1 的权重矩阵，迅速消失归零。' }
      }
    },

    ffn_decode_full: {
      title: '公式 5：FFN / SwiGLU 门控、因果掩码与 Noam 学习率调度',
      defaultTerm: 'elem_mul',
      eqHtml: () => `
        <div class="eq-lines">
          <div class="eq-line">
            ${op('FFN')}(${mv('x')}) = ${op('max')}(0, ${mv('x')}${symBtn('ffn_decode_full', 'W1', `${mv('W')}<sub>1</sub>`)} + ${mv('b')}<sub>1</sub>)${symBtn('ffn_decode_full', 'W2', `${mv('W')}<sub>2</sub>`)} + ${mv('b')}<sub>2</sub>
          </div>
          <div class="eq-line">
            ${op('SwiGLU')}(${mv('x')}) = <span class="m-paren">(</span>${symBtn('ffn_decode_full', 'swish', `${op('Swish')}(${mv('x')}${mv('W')}<sub>gate</sub>)`)} ${symBtn('ffn_decode_full', 'elem_mul', '<span class="m-elem-mul">×</span>')} (${mv('x')}${mv('W')}<sub>1</sub>)<span class="m-paren">)</span> ${mv('W')}<sub>2</sub>
          </div>
          <div class="eq-line" style="font-size:0.90em;">
            ${symBtn('ffn_decode_full', 'noam', op('lr'))} = ${mv('d')}<sub>model</sub><sup>−0.5</sup> · ${op('min')}<span class="m-paren">(</span>${op('step')}<sup>−0.5</sup>, &nbsp;${op('step')} · ${symBtn('ffn_decode_full', 'warmup', op('warmup'))}<sup>−1.5</sup><span class="m-paren">)</span>
          </div>
        </div>`,
      terms: {
        W1: { sym: 'W_1', read: '升维线性矩阵', shape: 'ℝ^(d_model × d_ff)', plain: '将词特征投射到高维隐空间（标准 4× 宽度，SwiGLU 为 8/3× 宽度）。', without: '缺乏高维通道非线性重组能力。' },
        W2: { sym: 'W_2', read: '降维压缩矩阵', shape: 'ℝ^(d_ff × d_model)', plain: '将筛选完的高维特征重新压缩回标准通道宽度 d_model。', without: '维度与下一层不兼容。' },
        swish: { sym: 'Swish(z) = z · Sigmoid(z)', read: '平滑门控激活函数 (SiLU)', shape: '光滑非线性映射', plain: '取代硬折角 ReLU，负半轴平缓过渡、处处光滑可导，作为动态“门控水龙头”。', without: '退回 ReLU 易出现负区神经元永久失活。' },
        elem_mul: { sym: '×（对应位置逐位相乘）', read: '门控逐位对应相乘（替代 ⊙）', shape: '两路 d_ff 向量逐项相乘', plain: '把门控支路算出的开关系数（如 [0.9, 0.05, 0.8]）逐个位置乘到内容支路上，决定哪些通道放行、哪些关闭！', without: '没有逐位门控相乘，门控支路就无法动态过滤信息通道。' },
        noam: { sym: 'lr (Noam 调度)', read: '动态学习率', shape: '先线性攀升、后平方根倒数缓降', plain: '训练前 warmup 步内从小到大热身防梯爆，过峰值后平缓降温精细寻优。', without: '初期极大方差梯度配满额学习率会直接炸毁参数。' },
        warmup: { sym: 'warmup_steps', read: '预热总步数（原论文取 4000）', shape: '正整数超参数', plain: '分段函数的精准拐点：step = warmup 时两边表达式数值严格相等、平滑衔接。', without: '设得过小初期容易发散，过大则前期学习太慢。' }
      }
    },

    scale_full: {
      title: '公式 6：大模型参数量律 (12 L d² + V d) 与训练算力律 (6 N)',
      defaultTerm: 'd12',
      eqHtml: () => `
        <div class="eq-lines">
          <div class="eq-line">
            ${symBtn('scale_full', 'N', mv('N'))} ≈ ${symBtn('scale_full', 'd12', `12 · ${mv('L')} · ${mv('d')}<sub>model</sub><sup>2</sup>`)} + ${symBtn('scale_full', 'Vd', `${mv('V')} · ${mv('d')}<sub>model</sub>`)} &nbsp;&nbsp;|&nbsp;&nbsp;
            ${symBtn('scale_full', 'flops', `${op('FLOPs')} / ${op('token')}`)} ≈ ${symBtn('scale_full', 'sixN', `6 · ${mv('N')}`)}
          </div>
        </div>`,
      terms: {
        N: { sym: 'N', read: '模型总可学习参数量', shape: '如 LLaMA-7B ≈ 6.7B', plain: '衡量模型容量与推理显存占用的核心指标（FP16 权重约占 2N 字节）。', without: '无法在训练前规划 GPU 集群显存与并行切分。' },
        d12: { sym: '12 L d_model²', read: '主干 L 层总参数', shape: '每层 = 注意力 4d² + FFN 8d²', plain: '注意力 4 张方阵占 1/3，FFN 升降维矩阵占 2/3；且每层参数与输入句子长度无关！', without: '忽略 12d² 规律就看不出调大 d_model 会让参数按平方爆炸。' },
        Vd: { sym: 'V · d_model', read: '词表嵌入参数（权重共享记 1 份）', shape: '词表大小 × 隐藏维', plain: '词表极大（如 15 万多语种词表）时该项不可忽略。', without: '小模型或大词表场景估算误差大。' },
        sixN: { sym: '6 N', read: '训练单 Token 浮点运算量', shape: '前向 2N + 反向传播 4N', plain: '每次乘加计 2 次浮点运算：前向 2N，反向求数据梯度 2N + 求权重梯度 2N，共 6N！', without: '无法准确预算训练千亿 Token 所需集群算力天数。' },
        flops: { sym: 'FLOPs', read: '浮点运算次数', shape: '总训练算力 ≈ 6 · N · D_tokens', plain: 'Chinchilla 算力 Scaling Law 预算基石公式。', without: '算力成本无法量化评估。' }
      }
    }
  };

  // =========================================================================
  // 7 DETAILED DERIVATION TOPICS (With On-Demand Collapsible "💡 简单场景解析")
  // =========================================================================
  const TOPICS = [
    {
      id: 'd1',
      num: '01',
      shortTitle: '正余弦 PE 线性旋转推导',
      title: '专题 1：词嵌入缩放与正余弦位置编码相对位置旋转不变性推导',
      principleId: 'p2',
      studioStep: 3,
      formulaId: 'embed_pe',
      intro: '严格证明为什么选用 sin / cos 交替编码后，任意向后偏移 k 步的位置向量 PE(pos+k)，都能通过一个与绝对位置 pos 完全无关的 2×2 旋转矩阵从 PE(pos) 线性算出来。',
      steps: [
        {
          title: '步骤 1 · 定义各维度角频率 ω_i 与偏移后状态',
          tool: '符号换元（简化记号）',
          explain: '为了书写清晰，把第 i 组二维通道（第 2i 维配 sin，第 2i+1 维配 cos）的分频系数简记为角频率 ω_i。接着把绝对位置 pos 替换成向后移动 k 步的新位置 pos + k：',
          eq: `${mv('ω')}<sub>i</sub> = ${frac('1', `10000<sup>2${mv('i')}/${mv('d')}<sub>model</sub></sup>`)} &nbsp; ⇒ &nbsp; ${mat([`${op('PE')}<sub>(pos+k, 2i)</sub>`, `${op('PE')}<sub>(pos+k, 2i+1)</sub>`])} = ${mat([`${op('sin')}((${mv('pos')} + ${mv('k')})${mv('ω')}<sub>i</sub>)`, `${op('cos')}((${mv('pos')} + ${mv('k')})${mv('ω')}<sub>i</sub>)`])}`,
          scenario: '把句子想象成一排等间距的电线杆，pos 是你站在第 3 根杆子，k = 4 是往前数 4 根到第 7 根杆子。ω_i 就像你每走 1 根杆子手表指针转过的固定角度（比如每步转 30°）。'
        },
        {
          title: '步骤 2 · 用三角两角和公式拆开 (pos + k)',
          tool: '高中三角函数和角公式',
          explain: '目前 pos 和 k 粘在同一个括号里，我们需要把它们拆开。直接套用两角和恒等式 sin(α+β) = sin α cos β + cos α sin β 与 cos(α+β) = cos α cos β − sin α sin β（令 α = pos·ω_i，β = k·ω_i）：',
          eq: `<div class="eq-lines">
            <div class="eq-line">${op('sin')}(${mv('pos')}·${mv('ω')}<sub>i</sub> + ${mv('k')}·${mv('ω')}<sub>i</sub>) = <b>${op('sin')}(${mv('pos')}·${mv('ω')}<sub>i</sub>)</b>·${op('cos')}(${mv('k')}${mv('ω')}<sub>i</sub>) + <b>${op('cos')}(${mv('pos')}·${mv('ω')}<sub>i</sub>)</b>·${op('sin')}(${mv('k')}${mv('ω')}<sub>i</sub>)</div>
            <div class="eq-line">${op('cos')}(${mv('pos')}·${mv('ω')}<sub>i</sub> + ${mv('k')}·${mv('ω')}<sub>i</sub>) = <b>${op('cos')}(${mv('pos')}·${mv('ω')}<sub>i</sub>)</b>·${op('cos')}(${mv('k')}${mv('ω')}<sub>i</sub>) − <b>${op('sin')}(${mv('pos')}·${mv('ω')}<sub>i</sub>)</b>·${op('sin')}(${mv('k')}${mv('ω')}<sub>i</sub>)</div>
          </div>`,
          scenario: '这一步的精髓就像把“先转 α 度、再转 β 度的最终坐标”，拆写成“原来角度 α 的坐标”乘上“只跟新转角 β 有关的系数”。加粗部分恰好就是原位置 pos 的两个编码数！'
        },
        {
          title: '步骤 3 · 调整第二行顺序，对齐 sin 与 cos 两列',
          tool: '加法交换律（为写矩阵做准备）',
          explain: '注意第二行中 cos(pos·ω_i) 写在前面、−sin(pos·ω_i) 写在后面。为了和第一行完全对齐（左列全是 sin(pos·ω_i)，右列全是 cos(pos·ω_i)），交换第二行两项顺序：',
          eq: `<div class="eq-lines">
            <div class="eq-line">${op('PE')}<sub>(pos+k, 2i)</sub> = ${op('cos')}(${mv('k')}${mv('ω')}<sub>i</sub>) · <b>${op('PE')}<sub>(pos, 2i)</sub></b> + ${op('sin')}(${mv('k')}${mv('ω')}<sub>i</sub>) · <b>${op('PE')}<sub>(pos, 2i+1)</sub></b></div>
            <div class="eq-line">${op('PE')}<sub>(pos+k, 2i+1)</sub> = −${op('sin')}(${mv('k')}${mv('ω')}<sub>i</sub>) · <b>${op('PE')}<sub>(pos, 2i)</sub></b> + ${op('cos')}(${mv('k')}${mv('ω')}<sub>i</sub>) · <b>${op('PE')}<sub>(pos, 2i+1)</sub></b></div>
          </div>`,
          scenario: '好比整理二元一次方程组：y₁ = a·x₁ + b·x₂，y₂ = c·x₁ + d·x₂，把 x₁ 统一放左边、x₂ 统一放右边，下一步就能立刻打包成矩阵乘法。'
        },
        {
          title: '步骤 4 · 打包为标准 2×2 正交旋转矩阵乘法',
          tool: '2×2 矩阵乘列向量法则（行乘列再相加）',
          explain: '把步骤 3 的四个系数直接抽出来放进 2×2 矩阵，把加粗的旧编码放进右侧列向量，得到极其优雅的线性矩阵等式：',
          eq: `${mat([`${op('PE')}<sub>(pos+k, 2i)</sub>`, `${op('PE')}<sub>(pos+k, 2i+1)</sub>`])} = ${mat([[`${op('cos')}(${mv('k')}${mv('ω')}<sub>i</sub>)`, `${op('sin')}(${mv('k')}${mv('ω')}<sub>i</sub>)`], [`−${op('sin')}(${mv('k')}${mv('ω')}<sub>i</sub>)`, `${op('cos')}(${mv('k')}${mv('ω')}<sub>i</sub>)`]])} ${mat([`${op('PE')}<sub>(pos, 2i)</sub>`, `${op('PE')}<sub>(pos, 2i+1)</sub>`])}`,
          scenario: '验证矩阵乘法：第 1 行 [cos, sin] 乘列向量 [PE_2i, PE_2i+1] = cos·PE_2i + sin·PE_2i+1，正好完全还原步骤 3 的第一行！'
        },
        {
          title: '步骤 5 · 验证旋转矩阵的正交保长性质与解耦结论',
          tool: '三角恒等式 cos²θ + sin²θ = 1',
          explain: '记中间矩阵为 R_k^(i)。计算它的模长缩放因子（行列式 det = cos²(kω_i) + sin²(kω_i) = 1），说明它是严格保长的纯旋转矩阵；而且 R_k^(i) 中完全不出现绝对位置 pos！',
          eq: `${op('PE')}<sub>pos+k</sub><sup>(i)</sup> = ${mv('R')}<sub>k</sub><sup>(i)</sup> · ${op('PE')}<sub>pos</sub><sup>(i)</sup>, &nbsp;&nbsp; ${op('det')}(${mv('R')}<sub>k</sub><sup>(i)</sup>) = ${op('cos')}<sup>2</sup>(${mv('k')}${mv('ω')}<sub>i</sub>) + ${op('sin')}<sup>2</sup>(${mv('k')}${mv('ω')}<sub>i</sub>) = <b>1</b>`,
          scenario: '无论你在第 2 个词往后找第 5 个词（k=3），还是在第 100 个词往后找第 103 个词（k=3），连接两者的线性变换矩阵一模一样！这让模型即使遇到比训练集更长的句子也能外推识别相对间距。'
        }
      ],
      labId: 'dlab_pe'
    },

    {
      id: 'd2',
      num: '02',
      shortTitle: 'RoPE 旋转群内积推导',
      title: '专题 2：现代大模型旋转位置编码 (RoPE) 相对位置内积推导',
      principleId: 'p2',
      studioStep: 3,
      formulaId: 'rope_core',
      intro: '推导 LLaMA / Qwen / DeepSeek 等现代大模型为何抛弃加法 X + PE，改用旋转矩阵直接作用于 Q 和 K，并证明其内积严格只取决于相对位移 (n − m)。',
      steps: [
        {
          title: '步骤 1 · 审视传统加性位置编码 (X + PE) 的深层缺陷',
          tool: '线性分配律展开',
          explain: '传统方法先把位置加到输入上（x_m + p_m），再乘投影矩阵算 Q 和 K。求内积展开会出现 4 项混合交叉项（词×词 + 词×位 + 位×词 + 位×位），经过几层非线性变换后相对位置关系容易畸变：',
          eq: `((${mv('x')}<sub>m</sub> + ${mv('p')}<sub>m</sub>)${mv('W')}<sup>Q</sup>)<sup>⊤</sup> ((${mv('x')}<sub>n</sub> + ${mv('p')}<sub>n</sub>)${mv('W')}<sup>K</sup>) = 词义项 + 交叉噪声项 + 位置项`,
          scenario: '好比把“书名”和“书架编号”磨成粉混在一杯水里喝下去，过几道消化程序后，你就很难再精准还原两本书最初隔着几个书架了。'
        },
        {
          title: '步骤 2 · 在二维子空间构造位置 m 的旋转矩阵 R_m',
          tool: '二维平面逆时针旋转矩阵',
          explain: 'RoPE 不做加法，而是在算注意力之前，把 d_k 维的 Query 和 Key 两两分组，对第 i 组二维坐标旋转角度 θ_m = m·ω_i：',
          eq: `${mv('R')}<sub>m</sub><sup>(i)</sup> = ${mat([[`${op('cos')}(${mv('m')}${mv('ω')}<sub>i</sub>)`, `−${op('sin')}(${mv('m')}${mv('ω')}<sub>i</sub>)`], [`${op('sin')}(${mv('m')}${mv('ω')}<sub>i</sub>)`, `${op('cos')}(${mv('m')}${mv('ω')}<sub>i</sub>)`]])}, &nbsp;&nbsp; ${mv('q̃')}<sub>m</sub> = ${mv('R')}<sub>m</sub> ${mv('q')}<sub>m</sub>, &nbsp; ${mv('k̃')}<sub>n</sub> = ${mv('R')}<sub>n</sub> ${mv('k')}<sub>n</sub>`,
          scenario: '就像第 m 个词把自己的箭头原地拧转 m×30°，第 n 个词把自己的箭头原地拧转 n×30°。箭头长短（语义能量）丝毫不变，只多了一个方向角。'
        },
        {
          title: '步骤 3 · 写出旋转后的注意力内积并用转置法则拆括号',
          tool: '矩阵乘积转置公式：(A · B)ᵀ = Bᵀ · Aᵀ（顺序颠倒！）',
          explain: '计算位置 m 的查询 q̃_m 与位置 n 的键 k̃_n 的点积相似度，将左边括号按转置法则展开：',
          eq: `${mv('q̃')}<sub>m</sub><sup>⊤</sup> ${mv('k̃')}<sub>n</sub> = (${mv('R')}<sub>m</sub> ${mv('q')}<sub>m</sub>)<sup>⊤</sup> (${mv('R')}<sub>n</sub> ${mv('k')}<sub>n</sub>) = ${mv('q')}<sub>m</sub><sup>⊤</sup> (<b>${mv('R')}<sub>m</sub><sup>⊤</sup> ${mv('R')}<sub>n</sub></b>) ${mv('k')}<sub>n</sub>`,
          scenario: '把 (R_m q_m)ᵀ 翻过来变成 q_mᵀ R_mᵀ 后，两座旋转矩阵 R_mᵀ 和 R_n 恰好在算式正中央肩并肩碰头了！'
        },
        {
          title: '步骤 4 · 验证正交矩阵转置即逆旋转：R_mᵀ = R_{−m}',
          tool: '奇偶函数性质：cos(−α) = cos(α)，sin(−α) = −sin(α)',
          explain: '把步骤 2 的 R_m 行列互换求转置，对比发现把右上角和左下角负号互换，恰好等同于把角度 m 换成 −m（往回倒转 m 步）：',
          eq: `(${mv('R')}<sub>m</sub><sup>(i)</sup>)<sup>⊤</sup> = ${mat([[`${op('cos')}(${mv('m')}${mv('ω')}<sub>i</sub>)`, `${op('sin')}(${mv('m')}${mv('ω')}<sub>i</sub>)`], [`−${op('sin')}(${mv('m')}${mv('ω')}<sub>i</sub>)`, `${op('cos')}(${mv('m')}${mv('ω')}<sub>i</sub>)`]])} = ${mv('R')}<sub>−m</sub><sup>(i)</sup>`,
          scenario: '正转 60° 的反动作就是倒转 60°（即 −60°），在线性代数里旋转矩阵的“转置”刚好就是“倒转”！'
        },
        {
          title: '步骤 5 · 合并角度差，得证内积仅依赖相对位移 (n − m)',
          tool: '二维旋转群加法性质：先转 α 再转 β 等于一次转 (α + β)',
          explain: '用步骤 4 代入正中央的 R_mᵀ R_n = R_{−m} R_n = R_{n−m}，绝对位置 m 与 n 单独项完全消去！',
          eq: `${mv('q̃')}<sub>m</sub><sup>⊤</sup> ${mv('k̃')}<sub>n</sub> = ${mv('q')}<sub>m</sub><sup>⊤</sup> <b>${mv('R')}<sub>n−m</sub></b> ${mv('k')}<sub>n</sub> &nbsp; ⇒ &nbsp; <b>用绝对位置编码的写法，严格算出了相对位置的结果！</b>`,
          scenario: '好比你顺时针转了 20°、朋友顺时针转了 50°，想知道咱俩面对面的夹角，等价于先往回扣掉你的 20° 再加上朋友的 50°——净差值恒等于 50°−20° = 30°，跟钟表当前指几点毫无关系！'
        }
      ],
      labId: null
    },

    {
      id: 'd3',
      num: '03',
      shortTitle: '√d_k 方差与 Softmax 梯灭证明',
      title: '专题 3：缩放点积注意力——÷√d_k 严格统计学证明与 Softmax 导数推导',
      principleId: 'p3',
      studioStep: 5,
      formulaId: 'attn_full',
      intro: '从零基础概率论出发，完整走完 7 步推导：为什么高维点积方差等于 d_k？Softmax 偏导为什么会在大数值区归零？为什么唯一正确的除数是 √d_k 而不是 d_k？',
      steps: [
        {
          title: '步骤 1 · 设定独立同分布 (i.i.d.) 标准初始化前提',
          tool: '概率论期望 𝔼[·] 与方差 Var(·) 基本概念',
          explain: '考察任意一个查询向量 q ∈ ℝ^{d_k} 和键向量 k ∈ ℝ^{d_k}。合理初始化下，假设它们的每个分量 q_i、k_i 相互独立，且均值为 0、方差为 1：',
          eq: `${op('𝔼')}[${mv('q')}<sub>i</sub>] = ${op('𝔼')}[${mv('k')}<sub>i</sub>] = 0, &nbsp;&nbsp; ${op('Var')}(${mv('q')}<sub>i</sub>) = ${op('Var')}(${mv('k')}<sub>i</sub>) = 1 &nbsp;&nbsp; (${mv('i')} = 1, 2, …, ${mv('d')}<sub>k</sub>)`,
          scenario: '可以想象每个人（每个维度 i）手里都随机抛一枚硬币决定写 +1 还是 −1：平均来看正负抵消均值是 0，离 0 的波动幅度平方平均（方差）刚好是 1。'
        },
        {
          title: '步骤 2 · 求点积总和 s = q·k 的数学期望（平均值）',
          tool: '期望线性性 + 独立变量乘积期望 𝔼[AB] = 𝔼[A]·𝔼[B]',
          explain: '把点积展开为 d_k 个乘积之和，分别求期望：',
          eq: `${mv('s')} = ${bigOp(`${mv('d')}<sub>k</sub>`, `${mv('i')}=1`)} ${mv('q')}<sub>i</sub>${mv('k')}<sub>i</sub> &nbsp; ⇒ &nbsp; ${op('𝔼')}[${mv('s')}] = ${bigOp(`${mv('d')}<sub>k</sub>`, `${mv('i')}=1`)} ${op('𝔼')}[${mv('q')}<sub>i</sub>] · ${op('𝔼')}[${mv('k')}<sub>i</sub>] = ${bigOp(`${mv('d')}<sub>k</sub>`, `${mv('i')}=1`)} (0 × 0) = <b>0</b>`,
          scenario: '64 个人各自抛硬币相乘再加总，从长期平均来看依然正负抵消 centered 在 0 左右，均值并没有跑偏——真正闯祸的是下一部的“方差”。'
        },
        {
          title: '步骤 3 · 推导单个乘积项 q_i · k_i 的方差等于 1',
          tool: '方差展开公式 Var(Z) = 𝔼[Z²] − (𝔼[Z])²',
          explain: '因为 Var(q_i) = 𝔼[q_i²] − 0² = 1，所以 𝔼[q_i²] = 1（同理 𝔼[k_i²] = 1）。代入单个乘积项的方差公式：',
          eq: `${op('Var')}(${mv('q')}<sub>i</sub>${mv('k')}<sub>i</sub>) = ${op('𝔼')}[${mv('q')}<sub>i</sub><sup>2</sup>${mv('k')}<sub>i</sub><sup>2</sup>] − (${op('𝔼')}[${mv('q')}<sub>i</sub>${mv('k')}<sub>i</sub>])<sup>2</sup> = ${op('𝔼')}[${mv('q')}<sub>i</sub><sup>2</sup>]·${op('𝔼')}[${mv('k')}<sub>i</sub><sup>2</sup>] − 0 = 1 × 1 = <b>1</b>`,
          scenario: '两人各自随机出 +1 或 −1 再相乘，结果依然只可能是 +1 或 −1，平方永远是 1，所以单次乘积的波动方差稳稳等于 1。'
        },
        {
          title: '步骤 4 · 累加 d_k 项：点积总方差线性暴涨为 d_k 倍！',
          tool: '独立随机变量之和的方差等于各方差直接相加',
          explain: '把 d_k 个互相独立、方差均为 1 的乘积项加起来，总方差直接变成 d_k（标准差变成 √d_k）：',
          eq: `${op('Var')}(${mv('s')}) = ${bigOp(`${mv('d')}<sub>k</sub>`, `${mv('i')}=1`)} ${op('Var')}(${mv('q')}<sub>i</sub>${mv('k')}<sub>i</sub>) = ${bigOp(`${mv('d')}<sub>k</sub>`, `${mv('i')}=1`)} 1 = <b>${mv('d')}<sub>k</sub></b> &nbsp;&nbsp; (如 ${mv('d')}<sub>k</sub>=64 时标差 = 8)`,
          scenario: '1 个人随机走 ±1 步离起点最远只差 1 步；但 64 个人随机走 ±1 步叠加在一起，很容易走出 ±10 到 ±20 步！维度越大，点积算出来的数字就越容易极端。'
        },
        {
          title: '步骤 5 · 推导 Softmax 函数的偏导数公式（找梯度消失元凶）',
          tool: '分式求导商法则：(f/g)′ = (f′g − fg′) / g²',
          explain: '记 S_i = Softmax(z)_i = e^{z_i} / ∑_m e^{z_m}。对任意输入 z_j 求偏导，按 i=j（求自身）与 i≠j（求他人）两种情况合并（δ_{ij} 在 i=j 时为 1，否则为 0）：',
          eq: `<div class="eq-lines">
            <div class="eq-line">当 ${mv('i')} = ${mv('j')}：${frac(`∂${mv('S')}<sub>i</sub>`, `∂${mv('z')}<sub>i</sub>`)} = ${frac(`${mv('e')}<sup>${mv('z')}<sub>i</sub></sup>(∑) − ${mv('e')}<sup>${mv('z')}<sub>i</sub></sup>·${mv('e')}<sup>${mv('z')}<sub>i</sub></sup>`, `(∑)<sup>2</sup>`)} = ${mv('S')}<sub>i</sub>(1 − ${mv('S')}<sub>i</sub>)</div>
            <div class="eq-line">合并写出：${frac(`∂${mv('S')}<sub>i</sub>`, `∂${mv('z')}<sub>j</sub>`)} = <b>${mv('S')}<sub>i</sub>(${mv('δ')}<sub>ij</sub> − ${mv('S')}<sub>j</sub>)</b></div>
          </div>`,
          scenario: '不需要背 δ 符号！记住最关键的自身导数 S_i × (1 − S_i)：它是开口向下的抛物线——当概率 S_i = 0.5 时导数最大（0.25）；一旦 S_i 靠近 1 或 0，乘积瞬间摔成 0！'
        },
        {
          title: '步骤 6 · 代入大方差得分，见证 Softmax 饱和区梯度归零',
          tool: '具体数字代入验算',
          explain: '当 d_k=64 未缩放时，某词得分 z_1=10、其他 z_2=0，e^{10} ≈ 22026 而 e^0 = 1，导致 S_1 ≈ 0.99995、S_2 ≈ 0.00005。代入步骤 5 导数公式：',
          eq: `${frac(`∂${mv('S')}<sub>1</sub>`, `∂${mv('z')}<sub>1</sub>`)} = 0.99995 × (1 − 0.99995) ≈ <b>0.00005 → 0</b> &nbsp;（反向传播梯度彻底哑火！）`,
          scenario: '好比考试打分：如果 1 号得 10 分、2 号得 0 分，经指数放大后 1 号拿走 99.995% 的选票。哪怕老师大喊“你选错了！”，因为导数只有 0.00005，模型几乎听不到任何纠错信号。'
        },
        {
          title: '步骤 7 · 为何除 √d_k（而不是除 d_k）？方差平方律定乾坤！',
          tool: '常数除法的方差缩放性质：Var(s / c) = Var(s) / c²',
          explain: '注意常数从方差括号里提出来时必须平方！我们要找一个除数 c 让缩放后方差精确等于 1，解方程 d_k / c² = 1，得唯一正解 c = √d_k：',
          eq: `${op('Var')}<span class="m-paren">(</span>${frac(`${mv('q')} · ${mv('k')}`, `√${mv('d')}<sub>k</sub>`)}<span class="m-paren">)</span> = ${frac(`${op('Var')}(${mv('q')} · ${mv('k')})`, `(√${mv('d')}<sub>k</sub>)<sup>2</sup>`)} = ${frac(`${mv('d')}<sub>k</sub>`, `${mv('d')}<sub>k</sub>`)} = <b>1</b>`,
          scenario: '如果误除 d_k（比如除 64），方差会缩成 64 / 64² = 1/64 ≈ 0.015，所有得分被压成一团几乎相等的 0，注意力又会失去分辨力；唯有除以 √d_k 恰好把方差锁死在黄金标准 1！'
        }
      ],
      labId: 'dlab_sqrt_dk'
    },

    {
      id: 'd4',
      num: '04',
      shortTitle: '残差梯度与 LN 雅可比推导',
      title: '专题 4：残差高速路证明、Post-LN 雅可比连乘衰塌 vs Pre-LN 与 RMSNorm',
      principleId: 'p4',
      studioStep: 8,
      formulaId: 'ln_res_full',
      intro: '严格运用链式法则与高维雅可比谱范数，从数学上讲清为什么原版 Post-LN 训不动深层大模型，以及 Pre-LN 与 RMSNorm 的化简原理。',
      steps: [
        {
          title: '步骤 1 · 拆解 LayerNorm 的 3 步标准化方程',
          tool: '样本内均值、方差与逐位对应相乘（×）',
          explain: '对于单个词的 d 维向量 u，先算该词内部均值 μ 与方差 σ²，再标准化并按通道逐位对应相乘增益 γ（替代 ⊙，即每个位置单独乘自己的 γ_j）加上偏置 β：',
          eq: `${mv('μ')} = ${frac('1', mv('d'))}${bigOp(mv('d'), `${mv('j')}=1`)}${mv('u')}<sub>j</sub>, &nbsp; ${mv('σ')}<sup>2</sup> = ${frac('1', mv('d'))}${bigOp(mv('d'), `${mv('j')}=1`)}(${mv('u')}<sub>j</sub>−${mv('μ')})<sup>2</sup>, &nbsp; ${op('LN')}(${mv('u')}) = ${mv('γ')} × ${frac(`${mv('u')} − ${mv('μ')}`, `√(${mv('σ')}<sup>2</sup>+${mv('ε')})`)} + ${mv('β')}`,
          scenario: '把一个班 4 位同学的身高 [2, 6, 4, 12] 换算成“比全班平均高出几个标准差”，再按每个科目需求单独乘一个权重系数 γ_j。'
        },
        {
          title: '步骤 2 · 残差连接反向传播梯度证明（恒等项 I 的诞生）',
          tool: '微积分复合函数链式法则 + 和的导数等于导数之和',
          explain: '设某子层前向公式为 y = x + ℱ(x)。求总损失 ℒ 对输入 x 的梯度时，因为 ∂x/∂x = I（单位矩阵），梯度自然分裂成两条通路相加：',
          eq: `${frac(`∂${mv('ℒ')}`, `∂${mv('x')}`)} = ${frac(`∂${mv('ℒ')}`, `∂${mv('y')}`)} · ${frac(`∂(${mv('x')} + ${mv('ℱ')}(${mv('x')}))`, `∂${mv('x')}`)} = <b>${frac(`∂${mv('ℒ')}`, `∂${mv('y')}`)}</b> + ${frac(`∂${mv('ℒ')}`, `∂${mv('y')}`)} · ${frac(`∂${mv('ℱ')}(${mv('x')})`, `∂${mv('x')}`)}`,
          scenario: '好比山顶往山下运快递有两条路：右边小路（子层 ℱ）可能堵车或修路（导数接近 0），但左边直达高速（单位阵 I）永远畅通无阻，确保快递 100% 准时送达山脚！'
        },
        {
          title: '步骤 3 · Post-LN 反向展开：为什么雅可比矩阵 J_LN 会让梯度缩水？',
          tool: '多变量向量求导（雅可比矩阵）与高维极限近似',
          explain: 'Post-LN 写成 x_{l+1} = LN(y_l)，其中 y_l = x_l + ℱ_l(x_l)。反向求导时必须先乘上 LayerNorm 自身的导数矩阵 J_LN(y_l)。由于标准化过程把向量除以了标准差 σ_{y_l}，在高维极限下其雅可比矩阵近似缩放 1/σ_{y_l} 倍：',
          eq: `${frac(`∂${mv('x')}<sub>l+1</sub>`, `∂${mv('x')}<sub>l</sub>`)} = ${mv('J')}<sub>LN</sub>(${mv('y')}<sub>l</sub>) · (${mv('I')} + ${frac(`∂${mv('ℱ')}<sub>l</sub>`, `∂${mv('x')}<sub>l</sub>`)}) , &nbsp;&nbsp; ${mv('J')}<sub>LN</sub>(${mv('y')}<sub>l</sub>) ≈ ${frac('1', `${mv('σ')}<sub>y<sub>l</sub></sub>`)} ${mv('I')}`,
          scenario: '在 Post-LN 里，每次把 x_l 和 ℱ_l(x_l) 相加后方差变大（比如 σ ≈ 1.2 > 1），LN 就像在高速路上设了收费站——每次反向经过都要把梯度除以 1.2（只剩 83%）。'
        },
        {
          title: '步骤 4 · Post-LN 跨 L 层连乘：浅层梯度呈指数断崖衰减！',
          tool: '链式法则连乘积 ∏',
          explain: '从顶层 L 一路反传回第 1 层，需要把 L 个小于 1 的缩放因子 1/σ_{y_l} 连续相乘，导致越靠近输入端的浅层梯度越接近 0：',
          eq: `${bigOp(mv('L'), `${mv('l')}=1`, '∏')} ${mv('J')}<sub>LN</sub>(${mv('y')}<sub>l</sub>) ≈ <span class="m-paren">(</span>${bigOp(mv('L'), `${mv('l')}=1`, '∏')} ${frac('1', `${mv('σ')}<sub>y<sub>l</sub></sub>`)}<span class="m-paren">)</span> · ${mv('I')} &nbsp; → &nbsp; <b>指数衰减至 0！</b>`,
          scenario: '拿一张清晰的图纸去复印机按 85% 比例连续复印 40 次：0.85⁴⁰ ≈ 0.0015（只剩千分之一大小），传到第 1 层早已模糊成看不清的黑点！这就是 Post-LN 必须小心配极长 Warmup 的数学根因。'
        },
        {
          title: '步骤 5 · Pre-LN 跨层梯度展开：把 LN 挪进括号里，救活整条高速公路！',
          tool: '递归累加展开：x_L = x_l + ∑ ℱ_j(LN(x_j))',
          explain: '将前向方程改为 x_{l+1} = x_l + ℱ_l(LN(x_l))，从第 l 层一直累加到顶层 L，两边直接对 x_l 求偏导——恒等项 I 完全站在 LN 雅可比矩阵之外，再也不用连乘缩水！',
          eq: `${frac(`∂${mv('ℒ')}`, `∂${mv('x')}<sub>l</sub>`)} = ${frac(`∂${mv('ℒ')}`, `∂${mv('x')}<sub>L</sub>`)} · <span class="m-paren">(</span><b>${mv('I')}</b> + ${bigOp(`${mv('L')}−1`, `${mv('j')}=${mv('l')}`)} ${frac(`∂${mv('ℱ')}<sub>j</sub>`, `∂${op('LN')}`)} · ${frac(`∂${op('LN')}`, `∂${mv('x')}<sub>j</sub>`)}<span class="m-paren">)</span>`,
          scenario: '把收费站从主干高速搬到旁边的支路入口里后，不管叠 32 层还是 100 层，主干道永远是干干净净的 “+ I”，顶层纠错指令直通底层，彻底告别浅层梯度崩塌！'
        },
        {
          title: '步骤 6 · RMSNorm 数学化简：省略均值平移 μ 与偏置 β',
          tool: '代数等价简化（均值归零假设）',
          explain: '设 μ ≈ 0、β = 0，原 LayerNorm 分母 √((1/d)∑(u_j−0)² + ε) 直接退化为均方根 RMS(u)，省掉计算 μ 和全向量减 μ 的两次遍历：',
          eq: `${op('RMSNorm')}(${mv('u')}) = ${frac(mv('u'), `√(${frac('1', mv('d'))}∑${mv('u')}<sub>j</sub><sup>2</sup> + ${mv('ε')})`)} × ${mv('γ')} &nbsp; （GPU 归一化提速 7%~64%）`,
          scenario: '就像调音台发现“平移音量中心”几乎听不出区别，只要“统一压缩最高响度”就行——省掉一半繁琐工序，声音照样稳、速度快了一大截！'
        }
      ],
      labId: 'dlab_ln_rms'
    },

    {
      id: 'd5',
      num: '05',
      shortTitle: 'SwiGLU 配平、掩码与 Noam 推导',
      title: '专题 5：FFN / SwiGLU 参数守恒 (d_ff = 8d/3)、因果掩码与 Noam 分段推导',
      principleId: 'p5',
      studioStep: 9,
      formulaId: 'ffn_decode_full',
      intro: '详细推导 LLaMA 等现代架构如何配平 SwiGLU 隐层维度、因果掩码如何令 Softmax 权重精确清零、以及 Noam 学习率曲线两段式为何在 warmup 步精确衔接。',
      steps: [
        {
          title: '步骤 1 · 展开标准两层 FFN 参数量与 SwiGLU 三矩阵结构',
          tool: '矩阵参数计数（行数 × 列数）',
          explain: '标准 ReLU FFN 包含升维 W₁ (d×4d) 与降维 W₂ (4d×d)，参数量 = 4d² + 4d² = 8d²。SwiGLU 引入门控支路 W_gate，共 3 个形状为 (d, d_ff) 或 (d_ff, d) 的矩阵：',
          eq: `${op('Params')}(${op('FFN')}) = 2 · ${mv('d')} · (4${mv('d')}) = 8${mv('d')}<sup>2</sup>, &nbsp;&nbsp; ${op('Params')}(${op('SwiGLU')}) = 3 · ${mv('d')} · ${mv('d')}<sub>ff</sub>`,
          scenario: '原本 FFN 请了 2 个宽 4 米的工人干活（总面积 8）；SwiGLU 改成 3 个工人协同配合（内容+门控+汇总），如果每个还给 4 米宽总开销就会涨到 12，必须重新分配每人宽度。'
        },
        {
          title: '步骤 2 · 解等参数配平方程，推出黄金比例 d_ff = (8/3) d_model',
          tool: '一元一次方程求解',
          explain: '令 SwiGLU 参数总量严格等于经典 FFN 的 8d²，两边同除以 3d：',
          eq: `3 · ${mv('d')} · ${mv('d')}<sub>ff</sub> = 8 · ${mv('d')}<sup>2</sup> &nbsp; ⇒ &nbsp; <b>${mv('d')}<sub>ff</sub> = ${frac('8', '3')} ${mv('d')}<sub>model</sub> ≈ 2.67 ${mv('d')}<sub>model</sub></b>`,
          scenario: '这就是为什么你看 LLaMA-7B 参数表时，d_model = 4096，但隐层不是 4×4096 = 16384，而是 4096 × 8/3 ≈ 10923（再对齐成 256 的倍数 11008）！'
        },
        {
          title: '步骤 3 · 验证 Swish(z) = z · Sigmoid(z) 的光滑导数',
          tool: '乘积求导法则 (u·v)′ = u′v + uv′ 与 σ′(z) = σ(z)(1−σ(z))',
          explain: '对 Swish 求导可见它在 z=0 附近连续光滑（不像 ReLU 出现折角，且负半轴仍有非零梯度不致“死神经元”）：',
          eq: `${op('Swish')}′(${mv('z')}) = ${mv('σ')}(${mv('z')}) + ${mv('z')}·${mv('σ')}(${mv('z')})(1 − ${mv('σ')}(${mv('z')})) = ${op('Swish')}(${mv('z')}) + ${mv('σ')}(${mv('z')})(1 − ${op('Swish')}(${mv('z')}))`,
          scenario: 'ReLU 像断崖开关（0.01 放行、−0.01 直接一刀砍死梯度变 0）；Swish 像平滑旋转调光灯，轻微负值依然留有温和梯度，让网络更容易微调。'
        },
        {
          title: '步骤 4 · 因果掩码 M_causal 阻断未来词的精确数学证明',
          tool: '指数极限性质：lim_{x → −∞} e^x = 0',
          explain: '对所有满足 j > i（未来位置）的得分先加 M_{ij} = −∞，再代入 Softmax 分子：',
          eq: `${mv('A')}<sub>ij</sub> = ${frac(`${mv('e')}<sup>${mv('s')}<sub>ij</sub> + (−∞)</sup>`, `∑ ${mv('e')}<sup>${mv('s')}<sub>im</sub> + ${mv('M')}<sub>im</sub></sup>`)} = ${frac(`${mv('e')}<sup>−∞</sup>`, '分母')} = ${frac('0', '分母')} = <b>0</b> &nbsp;&nbsp; (∀ ${mv('j')} &gt; ${mv('i')})`,
          scenario: '注意不能直接把原始分数设为 0！因为 e⁰ = 1，算完 Softmax 依然会分走不少百分比！必须加 −∞ 才能让指数 e^(−∞) 变成绝对的 0%。'
        },
        {
          title: '步骤 5 · 验证 Noam 学习率在 step = warmup 处的连续拐点',
          tool: '幂函数乘法指数相加：a^p · a^q = a^(p+q)',
          explain: '令 step = w（即达到 warmup_steps），分别计算 min(·) 括号里的两项数值：',
          eq: `左项 = ${mv('w')}<sup>−0.5</sup> , &nbsp;&nbsp; 右项 = ${mv('w')}<sup>1</sup> · ${mv('w')}<sup>−1.5</sup> = ${mv('w')}<sup>1−1.5</sup> = <b>${mv('w')}<sup>−0.5</sup></b> &nbsp; ⇒ &nbsp; <b>两段精准交汇无跳变！</b>`,
          scenario: 'step < w 时右项更小（随 step 直线上升，热身阶段）；step > w 后左项更小（随 1/√step 缓缓下降，精细收敛阶段），正好在 step = w 处无缝接棒达到最高峰值学习率！'
        }
      ],
      labId: 'dlab_noam'
    },

    {
      id: 'd6',
      num: '06',
      shortTitle: '端到端 2×2 数值手算工坊',
      title: '专题 6：§7.2 端到端微型数值推导演练（L=2, d_k=2 逐项手算）',
      principleId: 'p7',
      studioStep: 6,
      formulaId: null,
      intro: '把抽象公式落到具体数字：完整还原文档 7.2 节的 2×2 矩阵五步手算推导，每一行乘加、缩放、e 指数与加权汇聚全部展开；你可以随时改动 Q、K、V 中任意一个数字实时验算！',
      steps: [],
      labId: 'dlab_ch7'
    },

    {
      id: 'd7',
      num: '07',
      shortTitle: '12d² 参数律与 6N 算力律推导',
      title: '专题 7：§7.3 单层参数量 (12 d²) 与训练算力 (6 N FLOPs) 严格推导',
      principleId: 'p7',
      studioStep: 14,
      formulaId: 'scale_full',
      intro: '一步步清点每个矩阵的参数个数与乘加浮点运算次数，彻底搞懂为什么单层恒为 12 d_model²、且训练每个 Token 的算力恒约为 6N。',
      steps: [
        {
          title: '步骤 1 · 清点多头自注意力层 4 大投影矩阵 = 4 d_model²',
          tool: '矩阵元素数 = 行 × 列（忽略微量偏置项与 LN 参数）',
          explain: '虽然多头把维度拆成了 h 个 d_k = d_model/h，但 h 个头对应的 W_j^Q 拼在一起恰好是一张 d_model × d_model 方阵！W^Q, W^K, W^V 再加输出融合矩阵 W^O 共 4 张方阵：',
          eq: `${op('Params')}(${op('MHA')}) = |${mv('W')}<sup>Q</sup>| + |${mv('W')}<sup>K</sup>| + |${mv('W')}<sup>V</sup>| + |${mv('W')}<sup>O</sup>| = 4 × (${mv('d')}<sub>model</sub> × ${mv('d')}<sub>model</sub>) = <b>4 ${mv('d')}<sub>model</sub><sup>2</sup></b>`,
          scenario: '好比把一块 512×512 的蛋糕竖着切 8 条分给 8 个头，切完总面积还是 512×512 一点没少！Q、K、V、O 四块蛋糕合起来就是 4 d²。'
        },
        {
          title: '步骤 2 · 清点前馈网络 FFN = 8 d_model²，单层合计 12 d_model²',
          tool: '4× 宽维展开与加法汇总',
          explain: '标准 FFN 升维矩阵 W₁ 形状 (d, 4d) 占 4d²，降维矩阵 W₂ 形状 (4d, d) 占 4d²，相加为 8d²（SwiGLU 配平后同样是 8d²）。与 MHA 相加即得著名单层参数公式：',
          eq: `${op('Params')}(${op('Block')}) = 4${mv('d')}<sub>model</sub><sup>2</sup> + 8${mv('d')}<sub>model</sub><sup>2</sup> = <b>12 ${mv('d')}<sub>model</sub><sup>2</sup></b> &nbsp;（FFN 独占 2/3！）`,
          scenario: '很多人以为大模型参数全在“注意力”里，手算一遍才恍然大悟：FFN 的参数量是注意力的整整两倍（8d² vs 4d²），是大模型真正的知识仓库！'
        },
        {
          title: '步骤 3 · 堆叠 L 层 + 词表共享 Embedding 得出总参数 N',
          tool: '乘法汇总与权重共享 (Weight Tying)',
          explain: '堆叠 L 个相同的 Decoder-Only Block 贡献 12 L d²；输入端词嵌入矩阵 W_E (V × d) 与输出词表头共享权重只计 1 份，于是总参数量近似为：',
          eq: `${mv('N')} ≈ <b>12 · ${mv('L')} · ${mv('d')}<sub>model</sub><sup>2</sup> + ${mv('V')} · ${mv('d')}<sub>model</sub></b>`,
          scenario: '套进 LLaMA-7B（L=32, d=4096, V=32000）：12×32×4096² ≈ 64.4 亿，加上词表 32000×4096 ≈ 1.3 亿，合计约 65.7 亿（即 7B 级别），一眼心算极准！'
        },
        {
          title: '步骤 4 · 推导前向传播单个 Token 算力 ≈ 2 N FLOPs',
          tool: '一次矩阵乘加 (MAC: a×b + c) = 2 次浮点运算',
          explain: '对 1 个 Token 的向量 x 乘一个参数矩阵 W（含 P 个权重），每个权重都要和对应输入做 1 次乘法 + 1 次累加，共 2P 次浮点运算。遍历全部 N 个权重即消耗 2N FLOPs：',
          eq: `${op('FLOPs')}<sub>forward</sub> ≈ <b>2 · ${mv('N')}</b> &nbsp; (每个权重参与 1 乘 + 1 加)`,
          scenario: '算 [a, b] 点乘 [w₁, w₂] = a×w₁ + b×w₂：2 个权重一共做了 2 次乘法和约 2 次累加（含累加器），正好是 2×2 = 4 次浮点运算（2N）。'
        },
        {
          title: '步骤 5 · 反向传播 = 前向的 2 倍 (4N)，总训练算力 = 6 N FLOPs/token',
          tool: '反向传播双梯度定律（数据梯度 + 权重梯度）',
          explain: '反向传播经过每个线性层 Y = X·W 时必须算两次同等规模的矩阵乘法：① 算 ∂ℒ/∂X 传给前一层（消耗 2N）；② 算 ∂ℒ/∂W 用来更新本层权重（再消耗 2N）。两者与前向相加：',
          eq: `${op('FLOPs')}<sub>train</sub> = 2${mv('N')} (前向) + 2${mv('N')} (∂ℒ/∂X) + 2${mv('N')} (∂ℒ/∂W) = <b>6 · ${mv('N')}</b> / token`,
          scenario: '推理（聊天回答）只做前向，每吐 1 个字花 2N 算力；而训练既要算前向（2N），又要倒推“错在哪（2N）”和“怎么改参数（2N）”，所以训练 1 个字要花足足 6N 算力！'
        }
      ],
      labId: 'dlab_ch8'
    }
  ];

  // =========================================================================
  // RENDERERS FOR FORMULA BOX, STEPPER & INTERACTIVE VERIFIERS
  // =========================================================================
  function renderFormulaBlock(fid, selectedKey) {
    const f = FORMULAS[fid];
    if (!f) return '';
    const activeKey = f.terms[selectedKey] ? selectedKey : f.defaultTerm;
    const t = f.terms[activeKey];

    return `
      <section class="deriv-formula-card" data-fcard="${esc(fid)}">
        <div class="fac-head">
          <div>
            <h3 class="fac-title">📜 ${esc(f.title)}</h3>
            <p class="fac-sub">规范数学排版 · 点击公式中任意带虚线下划线的符号，查看它的读法、维度与物理意义</p>
          </div>
        </div>

        <div class="math-textbook-eq" data-fbox="${esc(fid)}">
          ${f.eqHtml()}
        </div>

        <div class="term-inspector-panel">
          <div class="tip-top-row">
            <span class="tip-label">公式各项速查：</span>
            <div class="term-chips-row">
              ${Object.keys(f.terms)
                .map(k => `<button type="button" class="term-dict-pill ${k === activeKey ? 'active' : ''}" data-fid="${esc(fid)}" data-term="${esc(k)}">${esc(f.terms[k].sym)}</button>`)
                .join('')}
            </div>
          </div>
          <div class="term-spotlight-box">
            <div class="tsb-header">
              <span class="tsb-symbol">${esc(t.sym)}</span>
              <strong class="tsb-name">${esc(t.read)}</strong>
              <span class="tsb-shape">${esc(t.shape)}</span>
            </div>
            <div class="tsb-grid">
              <div class="tsb-cell plain">
                <span class="tsb-tag">💡 大白话解释</span>
                <p>${esc(t.plain)}</p>
              </div>
              <div class="tsb-cell without">
                <span class="tsb-tag">⚠️ 如果没有它 / 改错了会怎样？</span>
                <p>${esc(t.without)}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderStepsSection(topic, visibleCount, openScenarioMap) {
    if (!topic.steps || !topic.steps.length) return '';
    const total = topic.steps.length;
    const shown = Math.max(1, Math.min(total, visibleCount || total));

    return `
      <section class="proof-stepper-card">
        <div class="psc-head">
          <div>
            <h3 class="psc-title">🪜 详细逐步数学推导（共 ${total} 步 · 每步含可折叠简单场景解析）</h3>
            <p class="psc-sub">每一步都标注了用到的基础数学工具；遇到卡壳处点击右侧「💡 简单场景解析」按需展开，不占平时阅读空间</p>
          </div>
          <div class="psc-controls">
            <span class="psc-progress">已展开 ${shown} / ${total} 步</span>
            <button type="button" class="btn-secondary-action btn-sm" data-step-ctrl="prev" ${shown <= 1 ? 'disabled' : ''}>◀ 收回一步</button>
            <button type="button" class="btn-primary-glow btn-sm" data-step-ctrl="next" ${shown >= total ? 'disabled' : ''}>下一步推导 ▶</button>
            <button type="button" class="btn-ghost-action btn-sm" data-step-ctrl="toggle">${shown >= total ? '↺ 只看第 1 步' : '📖 展开全部步骤'}</button>
          </div>
        </div>

        <div class="proof-steps-list">
          ${topic.steps
            .map((st, idx) => {
              const unlocked = idx < shown;
              const isLatest = idx === shown - 1;
              const scKey = `${topic.id}_s${idx}`;
              const scOpen = Boolean(openScenarioMap[scKey]);
              return `
                <div class="deriv-step-card ${isLatest ? 'is-current' : ''} ${unlocked ? '' : 'is-locked'}">
                  <div class="dsc-head">
                    <div class="dsc-head-left">
                      <span class="psi-badge">${esc(st.title)}</span>
                      <span class="proof-tool-pill">🛠️ 工具：${esc(st.tool)}</span>
                    </div>
                    ${
                      unlocked && st.scenario
                        ? `<button type="button" class="scenario-toggle-btn ${scOpen ? 'is-open' : ''}" data-sc-key="${esc(scKey)}" aria-expanded="${scOpen}">
                             ${scOpen ? '🔼 收起简单场景' : '💡 简单场景解析'}
                           </button>`
                        : ''
                    }
                  </div>
                  ${
                    unlocked
                      ? `
                        <p class="dsc-explain">${esc(st.explain)}</p>
                        <div class="math-step-eq">${st.eq}</div>
                        ${
                          scOpen && st.scenario
                            ? `<div class="scenario-collapse-drawer">
                                 <span class="scd-badge">🎬 简单生活场景解析（点上方按钮可随时收起）</span>
                                 <p>${esc(st.scenario)}</p>
                               </div>`
                            : ''
                        }
                      `
                      : `<p class="psi-locked-note">点击上方「下一步推导 ▶」或「📖 展开全部步骤」查看本步演算</p>`
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `;
  }

  // Interactive numerical verification widgets inside Derivations Lab
  function buildDerivLab(labId, st) {
    if (labId === 'dlab_pe') {
      const { pe_pos: pos, pe_k: k, pe_i: i } = st;
      const omega = 1 / Math.pow(10000, (2 * i) / 64);
      const p0 = Math.sin(pos * omega), p1 = Math.cos(pos * omega);
      const n0 = Math.sin((pos + k) * omega), n1 = Math.cos((pos + k) * omega);
      const c = Math.cos(k * omega), s = Math.sin(k * omega);
      const r0 = c * p0 + s * p1, r1 = -s * p0 + c * p1;
      const err = Math.hypot(r0 - n0, r1 - n1);
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div><h4>🧪 实时数值验算器：验证 R_k · PE(pos) ≡ PE(pos+k)</h4><p>随意改变 pos、k、i，检验矩阵乘法结果与直接查表误差是否为 0</p></div>
          </div>
          <div class="lab-sliders-grid cols-3">
            <label class="lab-slider-item"><span>pos = <b>${pos}</b></span><input type="range" min="0" max="40" value="${pos}" data-dlab="pe_pos" /></label>
            <label class="lab-slider-item"><span>偏移 k = <b>${k}</b></span><input type="range" min="1" max="20" value="${k}" data-dlab="pe_k" /></label>
            <label class="lab-slider-item"><span>通道 i = <b>${i}</b> (ω=${omega.toFixed(4)})</span><input type="range" min="0" max="31" value="${i}" data-dlab="pe_i" /></label>
          </div>
          <div class="pe-nums-cards">
            <div class="pe-num-box"><span class="pnb-k">原向量 PE(${pos})</span><code>[${p0.toFixed(5)}, ${p1.toFixed(5)}]</code></div>
            <div class="pe-num-box"><span class="pnb-k">旋转矩阵 R_${k}</span><code>[[${c.toFixed(4)}, ${s.toFixed(4)}], [${(-s).toFixed(4)}, ${c.toFixed(4)}]]</code></div>
            <div class="pe-num-box"><span class="pnb-k">直接代入 pos+k=${pos + k}</span><code>[${n0.toFixed(5)}, ${n1.toFixed(5)}]</code></div>
            <div class="pe-num-box match"><span class="pnb-k">矩阵乘 R_${k} · PE(${pos})</span><code>[${r0.toFixed(5)}, ${r1.toFixed(5)}]</code><span class="tag-good">✓ 误差 ${err.toExponential(1)}</span></div>
          </div>
        </div>
      `;
    }

    if (labId === 'dlab_sqrt_dk') {
      const dk = st.dk_val;
      const scaled = st.dk_scaled;
      const rawZ = [0.62 * Math.sqrt(dk), 0.15 * Math.sqrt(dk), -0.22 * Math.sqrt(dk), -0.45 * Math.sqrt(dk)];
      const z = rawZ.map(v => v / (scaled ? Math.sqrt(dk) : 1));
      const m = Math.max(...z);
      const exps = z.map(v => Math.exp(v - m));
      const sumE = exps.reduce((a, b) => a + b, 0);
      const probs = exps.map(e => e / sumE);
      const maxGrad = Math.max(...probs.map(p => p * (1 - p)));
      const dead = maxGrad < 0.03;
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div><h4>🧪 方差与 Softmax 导数实时验算器</h4><p>亲手验证步骤 4–7：关闭缩放后，观察方差 Var 与偏导数 S_i(1−S_i) 如何瞬间失控</p></div>
            <button type="button" class="btn-secondary-action btn-sm ${scaled ? 'is-active-ok' : 'is-danger'}" data-dtoggle="dk_scaled">
              ${scaled ? '✅ 已启用 ÷√d_k 缩放' : '🚨 未除以 √d_k（原样送入）'}
            </button>
          </div>
          <div class="lab-sliders-grid cols-2">
            <label class="lab-slider-item"><span>特征维度 <b>d_k = ${dk}</b>（√d_k = ${Math.sqrt(dk).toFixed(2)}）</span><input type="range" min="2" max="512" step="2" value="${dk}" data-dlab="dk_val" /></label>
            <div class="lab-kpi-strip">
              <div class="kpi-mini"><span>点积方差 Var</span><strong>${scaled ? '1.00 (受控)' : dk + ' (未控)'}</strong></div>
              <div class="kpi-mini"><span>最大偏导 S_i(1−S_i)</span><strong class="${dead ? 'txt-danger' : 'txt-ok'}">${maxGrad.toFixed(4)} ${dead ? '⚠️ 梯度接近归零!' : '✓ 正常'}</strong></div>
              <div class="kpi-mini"><span>最高权重</span><strong>${(Math.max(...probs) * 100).toFixed(2)}%</strong></div>
            </div>
          </div>
          <div class="sm-sim-list">
            ${probs.map((p, idx) => `<div class="sm-sim-row"><span>Token ${idx + 1} (z=${z[idx].toFixed(2)})</span><div class="sm-bar-track"><div class="sm-bar-fill ${dead && idx === 0 ? 'saturated' : ''}" style="width:${(p * 100).toFixed(1)}%"></div></div><span class="sm-pct">${(p * 100).toFixed(1)}%</span></div>`).join('')}
          </div>
        </div>
      `;
    }

    if (labId === 'dlab_ln_rms') {
      const vec = [st.v0, st.v1, st.v2, st.v3];
      const eps = 1e-5;
      const mu = vec.reduce((a, b) => a + b, 0) / 4;
      const variance = vec.reduce((a, b) => a + (b - mu) * (b - mu), 0) / 4;
      const std = Math.sqrt(variance + eps);
      const lnOut = vec.map(v => (v - mu) / std);
      const rms = Math.sqrt(vec.reduce((a, b) => a + b * b, 0) / 4 + eps);
      const rmsOut = vec.map(v => v / rms);
      return `
        <div class="theory-lab-box">
          <div class="tlb-head"><div><h4>🧪 LayerNorm vs RMSNorm 逐项数字实算器</h4><p>调节 4 个分量，对照步骤 1 与步骤 6 公式观察两组标准化数值的异同</p></div></div>
          <div class="lab-sliders-grid cols-4">
            ${[0, 1, 2, 3].map(idx => `<label class="lab-slider-item"><span>u_${idx} = <b>${vec[idx].toFixed(1)}</b></span><input type="range" min="-6" max="12" step="0.5" value="${vec[idx]}" data-dlab="v${idx}" /></label>`).join('')}
          </div>
          <div class="norm-compare-grid">
            <div class="nc-card"><div class="nc-head"><strong>LayerNorm</strong>（μ=${mu.toFixed(2)}, σ=${std.toFixed(2)}）</div><code>[${lnOut.map(v => v.toFixed(3)).join(', ')}]</code><span class="nc-note">均值归 0 · 方差归 1</span></div>
            <div class="nc-card rms"><div class="nc-head"><strong>RMSNorm</strong>（省略 μ，仅算 RMS=${rms.toFixed(2)}）</div><code>[${rmsOut.map(v => v.toFixed(3)).join(', ')}]</code><span class="nc-note">均方根归 1 · 少算均值与减法</span></div>
          </div>
        </div>
      `;
    }

    if (labId === 'dlab_noam') {
      const dMod = st.noam_d;
      const warmup = st.noam_w;
      const maxStep = 16000;
      const lrAt = s => (s <= 0 ? 0 : Math.pow(dMod, -0.5) * Math.min(Math.pow(s, -0.5), s * Math.pow(warmup, -1.5)));
      const peak = lrAt(warmup);
      const pts = [];
      for (let s = 0; s <= maxStep; s += 250) {
        const px = 26 + (s / maxStep) * 440;
        const py = 112 - (lrAt(s) / (peak || 1)) * 84;
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      const peakX = 26 + (Math.min(maxStep, warmup) / maxStep) * 440;
      return `
        <div class="theory-lab-box">
          <div class="tlb-head"><div><h4>🧪 Noam 学习率分段函数实时曲线</h4><p>验证步骤 5：拖动 warmup 观察线性预热段与退火段如何始终在拐点无缝衔接</p></div></div>
          <div class="lab-sliders-grid cols-2">
            <label class="lab-slider-item"><span>warmup_steps = <b>${warmup}</b></span><input type="range" min="1000" max="8000" step="500" value="${warmup}" data-dlab="noam_w" /></label>
            <label class="lab-slider-item"><span>d_model = <b>${dMod}</b>（峰值 lr = ${(peak * 1000).toFixed(3)}×10⁻³）</span><input type="range" min="128" max="1024" step="128" value="${dMod}" data-dlab="noam_d" /></label>
          </div>
          <div class="pe-svg-card" style="max-width:520px;">
            <svg viewBox="0 0 490 132" class="pe-unit-svg" aria-label="Noam学习率曲线">
              <line x1="26" y1="112" x2="468" y2="112" stroke="var(--border-strong)" />
              <line x1="26" y1="16" x2="26" y2="112" stroke="var(--border-strong)" />
              <line x1="${peakX.toFixed(1)}" y1="22" x2="${peakX.toFixed(1)}" y2="112" stroke="#b45309" stroke-dasharray="4 3" />
              <polyline fill="none" stroke="#1e40af" stroke-width="2.6" points="${pts.join(' ')}" />
              <text x="${Math.min(340, peakX + 6).toFixed(1)}" y="24" font-size="11" fill="#b45309" font-weight="700">拐点 step=${warmup}, 峰值=${(peak * 1000).toFixed(2)}e-3</text>
              <text x="245" y="126" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">训练步数 step (0 → 16,000)</text>
            </svg>
          </div>
        </div>
      `;
    }

    if (labId === 'dlab_ch7') {
      const Q = st.ch7_Q, K = st.ch7_K, V = st.ch7_V;
      const S = [
        [Q[0][0] * K[0][0] + Q[0][1] * K[0][1], Q[0][0] * K[1][0] + Q[0][1] * K[1][1]],
        [Q[1][0] * K[0][0] + Q[1][1] * K[0][1], Q[1][0] * K[1][0] + Q[1][1] * K[1][1]]
      ];
      const Sc = S.map(r => r.map(v => v / Math.SQRT2));
      const A2 = [], Aex = [], eInfo = [];
      Sc.forEach((r, idx) => {
        const mx = Math.max(r[0], r[1]);
        const e0d = Math.exp(r[0]), e1d = Math.exp(r[1]);
        const em0 = Math.exp(r[0] - mx), em1 = Math.exp(r[1] - mx);
        const p0 = em0 / (em0 + em1), p1 = em1 / (em0 + em1);
        Aex[idx] = [p0, p1];
        const a0r = Math.round(p0 * 100) / 100;
        const a1r = Math.round((1 - a0r) * 100) / 100;
        A2[idx] = [a0r, a1r];
        eInfo[idx] = { e0: Number.isFinite(e0d) ? e0d : em0, e1: Number.isFinite(e1d) ? e1d : em1, sum: Number.isFinite(e0d + e1d) ? e0d + e1d : em0 + em1 };
      });
      const Out = [
        [A2[0][0] * V[0][0] + A2[0][1] * V[1][0], A2[0][0] * V[0][1] + A2[0][1] * V[1][1]],
        [A2[1][0] * V[0][0] + A2[1][1] * V[1][0], A2[1][0] * V[0][1] + A2[1][1] * V[1][1]]
      ];
      const OutEx = [
        [Aex[0][0] * V[0][0] + Aex[0][1] * V[1][0], Aex[0][0] * V[0][1] + Aex[0][1] * V[1][1]],
        [Aex[1][0] * V[0][0] + Aex[1][1] * V[1][0], Aex[1][0] * V[0][1] + Aex[1][1] * V[1][1]]
      ];
      const editBox = (name, label, m) => `
        <div class="mat-edit-box">
          <span class="meb-title">${label}</span>
          <div class="meb-grid">
            ${[0, 1].map(r => [0, 1].map(c => `<input type="number" step="0.5" class="editable-mat-input" data-dmat="${name}" data-mr="${r}" data-mc="${c}" value="${m[r][c]}" aria-label="${name}[${r}][${c}]" />`).join('')).join('')}
          </div>
        </div>`;

      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div>
              <h4>🧮 交互式 2×2 全流程手算验算台（修改上方任意输入数字，下 5 步展开算式全部实时刷新）</h4>
              <p>设定单头极简场景：序列长 L=2，特征维度 d_k=2，缩放因子 √d_k = √2 ≈ 1.414</p>
            </div>
            <button type="button" class="btn-secondary-action btn-sm" id="btn-dch7-reset">↺ 重置文档原题</button>
          </div>
          <div class="ch7-inputs-row">
            ${editBox('Q', '1. 查询矩阵 Q (2×2)', Q)}
            ${editBox('K', '1. 键矩阵 K (2×2)', K)}
            ${editBox('V', '1. 值矩阵 V (2×2)', V)}
          </div>
          <div class="ch7-steps-grid">
            <div class="ch7-step-card">
              <span class="c7-badge">步骤 ② 点积得分 S = Q · Kᵀ</span>
              <div class="c7-math"><code>[[${S[0][0].toFixed(2)}, ${S[0][1].toFixed(2)}], [${S[1][0].toFixed(2)}, ${S[1][1].toFixed(2)}]]</code></div>
              <p class="c7-exp">
                S₁₁ = ${Q[0][0]}×${K[0][0]} + ${Q[0][1]}×${K[0][1]} = ${S[0][0].toFixed(1)}，S₁₂ = ${Q[0][0]}×${K[1][0]} + ${Q[0][1]}×${K[1][1]} = ${S[0][1].toFixed(1)}<br/>
                S₂₁ = ${Q[1][0]}×${K[0][0]} + ${Q[1][1]}×${K[0][1]} = ${S[1][0].toFixed(1)}，S₂₂ = ${Q[1][0]}×${K[1][0]} + ${Q[1][1]}×${K[1][1]} = ${S[1][1].toFixed(1)}
              </p>
            </div>
            <div class="ch7-step-card">
              <span class="c7-badge">步骤 ③ 除以 √2 ≈ 1.414 缩放</span>
              <div class="c7-math"><code>[[${Sc[0][0].toFixed(3)}, ${Sc[0][1].toFixed(3)}], [${Sc[1][0].toFixed(3)}, ${Sc[1][1].toFixed(3)}]]</code></div>
              <p class="c7-exp">每一格同时除以 1.414，拉稳数值方差</p>
            </div>
            <div class="ch7-step-card">
              <span class="c7-badge">步骤 ④ Softmax 行归一化概率矩阵 A</span>
              <div class="c7-math"><code>[[${A2[0][0].toFixed(2)}, ${A2[0][1].toFixed(2)}], [${A2[1][0].toFixed(2)}, ${A2[1][1].toFixed(2)}]]</code></div>
              <p class="c7-exp">
                第1行：e<sup>${Sc[0][0].toFixed(3)}</sup>≈${eInfo[0].e0.toFixed(3)}, e<sup>${Sc[0][1].toFixed(3)}</sup>≈${eInfo[0].e1.toFixed(3)}，和=${eInfo[0].sum.toFixed(3)} → [${A2[0][0].toFixed(2)}, ${A2[0][1].toFixed(2)}]<br/>
                第2行：e<sup>${Sc[1][0].toFixed(3)}</sup>≈${eInfo[1].e0.toFixed(3)}, e<sup>${Sc[1][1].toFixed(3)}</sup>≈${eInfo[1].e1.toFixed(3)}，和=${eInfo[1].sum.toFixed(3)} → [${A2[1][0].toFixed(2)}, ${A2[1][1].toFixed(2)}]
              </p>
            </div>
            <div class="ch7-step-card is-result">
              <span class="c7-badge">步骤 ⑤ 加权汇聚值矩阵 Output = A × V</span>
              <div class="c7-math big" id="dch7-final-out"><code>[[${Out[0][0].toFixed(2)}, ${Out[0][1].toFixed(2)}], [${Out[1][0].toFixed(2)}, ${Out[1][1].toFixed(2)}]]</code></div>
              <p class="c7-exp">
                第1行 = ${A2[0][0].toFixed(2)}×[${V[0][0]},${V[0][1]}] + ${A2[0][1].toFixed(2)}×[${V[1][0]},${V[1][1]}] = <b>[${Out[0][0].toFixed(2)}, ${Out[0][1].toFixed(2)}]</b><br/>
                第2行 = ${A2[1][0].toFixed(2)}×[${V[0][0]},${V[0][1]}] + ${A2[1][1].toFixed(2)}×[${V[1][0]},${V[1][1]}] = <b>[${Out[1][0].toFixed(2)}, ${Out[1][1].toFixed(2)}]</b><br/>
                <span style="color:var(--text-muted);">(高精度未舍入 ≈ [[${OutEx[0][0].toFixed(2)}, ${OutEx[0][1].toFixed(2)}], [${OutEx[1][0].toFixed(2)}, ${OutEx[1][1].toFixed(2)}]])</span>
              </p>
            </div>
          </div>
        </div>
      `;
    }

    if (labId === 'dlab_ch8') {
      const { sc_L: L, sc_d: d, sc_V: V, sc_tokB: tokB } = st;
      const mha = 4 * L * d * d;
      const ffn = 8 * L * d * d;
      const emb = V * d;
      const tot = mha + ffn + emb;
      const fpt = 6 * tot;
      const fAll = fpt * tokB * 1e9;
      return `
        <div class="theory-lab-box">
          <div class="tlb-head">
            <div><h4>🧪 大模型参数与算力实时套算器</h4><p>验证 12 L d² + V d 与 6 N：一键切经典模型规格或拖动滑块</p></div>
            <div class="preset-pills-row">
              <button type="button" class="btn-ghost-action btn-sm" data-dpreset="base">Transformer-Base</button>
              <button type="button" class="btn-ghost-action btn-sm" data-dpreset="gpt2">GPT-2 (124M)</button>
              <button type="button" class="btn-ghost-action btn-sm" data-dpreset="llama7">LLaMA-7B</button>
              <button type="button" class="btn-ghost-action btn-sm" data-dpreset="llama70">LLaMA-70B</button>
            </div>
          </div>
          <div class="lab-sliders-grid cols-4">
            <label class="lab-slider-item"><span>层数 L = <b>${L}</b></span><input type="range" min="2" max="96" step="2" value="${L}" data-dlab="sc_L" /></label>
            <label class="lab-slider-item"><span>d_model = <b>${d}</b></span><input type="range" min="256" max="8192" step="256" value="${d}" data-dlab="sc_d" /></label>
            <label class="lab-slider-item"><span>词表 V = <b>${V}</b></span><input type="range" min="10000" max="150000" step="2000" value="${V}" data-dlab="sc_V" /></label>
            <label class="lab-slider-item"><span>训练量 <b>${tokB} B</b> tokens</span><input type="range" min="10" max="3000" step="10" value="${tokB}" data-dlab="sc_tokB" /></label>
          </div>
          <div class="ch8-kpi-grid">
            <div class="ch8-kpi"><span>MHA (4 L d²)</span><strong>${fmtLarge(mha)}</strong><small>占主干 1/3</small></div>
            <div class="ch8-kpi"><span>FFN (8 L d²)</span><strong>${fmtLarge(ffn)}</strong><small>占主干 2/3</small></div>
            <div class="ch8-kpi"><span>词表 (V · d)</span><strong>${fmtLarge(emb)}</strong><small>权重共享 1 份</small></div>
            <div class="ch8-kpi accent"><span>总参数 N</span><strong id="dch8-total-params">${fmtLarge(tot)}</strong><small>单层 12d²=${fmtLarge(12 * d * d)}</small></div>
            <div class="ch8-kpi accent2"><span>训练总算力 6·N·T</span><strong>${fmtLarge(fAll)}</strong><small>单词 ≈ ${fmtLarge(fpt)}</small></div>
          </div>
        </div>
      `;
    }
    return '';
  }

  // =========================================================================
  // MAIN DERIVATIONS CONTROLLER
  // =========================================================================
  function renderDerivationsView(containerEl) {
    if (!containerEl) return;

    let doneSet = new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) doneSet = new Set(saved);
    } catch (e) {}

    const state = {
      activeId: 'd1',
      selectedTerms: {},
      visibleSteps: { d1: 2, d2: 2, d3: 2, d4: 2, d5: 2, d7: 2 },
      openScenarios: {},
      lab: {
        pe_pos: 3, pe_k: 4, pe_i: 0,
        dk_val: 64, dk_scaled: true,
        v0: 2.0, v1: 6.0, v2: 4.0, v3: 12.0,
        noam_d: 512, noam_w: 4000,
        ch7_Q: [[1, 0], [0, 2]], ch7_K: [[1, 0], [0, 1]], ch7_V: [[10, 2], [4, 8]],
        sc_L: 32, sc_d: 4096, sc_V: 32000, sc_tokB: 1000
      }
    };

    function saveDone() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...doneSet])); } catch (e) {}
    }

    function paint() {
      const idx = Math.max(0, TOPICS.findIndex(t => t.id === state.activeId));
      const tp = TOPICS[idx];
      const pct = Math.round((doneSet.size / TOPICS.length) * 100);
      const isDone = doneSet.has(tp.id);

      containerEl.innerHTML = `
        <div class="editorial-shell">
          <aside class="editorial-sidebar">
            <div class="ts-progress-card">
              <div class="ts-prog-top">
                <strong>📐 数学公式推导</strong>
                <span class="ts-prog-val">已掌握 ${doneSet.size} / ${TOPICS.length}</span>
              </div>
              <div class="ts-prog-bar"><div class="ts-prog-fill" style="width:${pct}%"></div></div>
              <p class="es-desc">规范教科书级公式排版，零跳步详推；难懂处按需点开「💡 简单场景解析」。</p>
            </div>
            <nav class="theory-nav-list" aria-label="数学公式推导专题目录">
              ${TOPICS.map(t => `
                <button type="button" class="theory-nav-item ${t.id === tp.id ? 'active' : ''} ${doneSet.has(t.id) ? 'is-done' : ''}" data-dch="${t.id}">
                  <span class="tni-num">${doneSet.has(t.id) ? '✓' : t.num}</span>
                  <span class="tni-label">${esc(t.shortTitle)}</span>
                </button>`).join('')}
            </nav>
            <button type="button" class="btn-cross-companion" id="btn-go-principles-side" data-prin="${tp.principleId}">
              🧠 返回「底层原理解析」板块 →
            </button>
          </aside>

          <article class="editorial-main">
            <header class="theory-hero-card">
              <div class="thc-top">
                <span class="phase-pill">推导专题 ${tp.num} / 0${TOPICS.length}</span>
                <div class="thc-actions">
                  <button type="button" class="btn-secondary-action btn-sm ${isDone ? 'is-active-ok' : ''}" id="btn-d-done">
                    ${isDone ? '✅ 本推导已掌握' : '☑ 标记已掌握'}
                  </button>
                  <button type="button" class="btn-secondary-action btn-sm" id="btn-d-to-prin" data-prin="${tp.principleId}">
                    🧠 回到对应原理解析
                  </button>
                  <button type="button" class="btn-ghost-action btn-sm" id="btn-d-to-studio" data-step="${tp.studioStep}">
                    🔬 单步推演实操 (Step ${tp.studioStep})
                  </button>
                </div>
              </div>
              <h2 class="thc-title">${esc(tp.title)}</h2>
              <p class="thc-lead">${esc(tp.intro)}</p>
            </header>

            ${tp.formulaId ? renderFormulaBlock(tp.formulaId, state.selectedTerms[tp.formulaId]) : ''}
            <div id="deriv-steps-host">${renderStepsSection(tp, state.visibleSteps[tp.id], state.openScenarios)}</div>
            ${tp.labId ? `<div id="d-lab-host">${buildDerivLab(tp.labId, state.lab)}</div>` : ''}

            <footer class="theory-bottom-pager">
              <button type="button" class="btn-secondary-action btn-sm" id="btn-d-prev" ${idx <= 0 ? 'disabled' : ''}>◀ 上一专题</button>
              <span class="tbp-indicator">公式推导 · 专题 ${idx + 1} / ${TOPICS.length}</span>
              <button type="button" class="btn-primary-glow btn-sm" id="btn-d-next" ${idx >= TOPICS.length - 1 ? 'disabled' : ''}>下一专题 ▶</button>
            </footer>
          </article>
        </div>
      `;

      bindAll(idx, tp);
    }

    function bindFormulaCard(scopeEl) {
      scopeEl.querySelectorAll('[data-fcard]').forEach(card => {
        const fid = card.getAttribute('data-fcard');
        const curKey = state.selectedTerms[fid] || FORMULAS[fid].defaultTerm;
        card.querySelectorAll('.f-sym').forEach(el => {
          el.classList.toggle('active', el.getAttribute('data-term') === curKey);
        });
      });
      scopeEl.querySelectorAll('.f-sym, .term-dict-pill').forEach(btn => {
        btn.addEventListener('click', () => {
          const fid = btn.getAttribute('data-fid');
          const key = btn.getAttribute('data-term');
          state.selectedTerms[fid] = key;
          const oldCard = containerEl.querySelector(`[data-fcard="${fid}"]`);
          if (oldCard) {
            const tmp = document.createElement('div');
            tmp.innerHTML = renderFormulaBlock(fid, key);
            const fresh = tmp.firstElementChild;
            oldCard.replaceWith(fresh);
            bindFormulaCard(fresh.parentElement ? fresh.parentElement : containerEl);
          }
        });
      });
    }

    function bindSteps(tp) {
      const host = containerEl.querySelector('#deriv-steps-host');
      if (!host) return;
      host.querySelectorAll('[data-step-ctrl]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-step-ctrl');
          const total = tp.steps.length;
          const cur = state.visibleSteps[tp.id] || 2;
          if (act === 'next') state.visibleSteps[tp.id] = Math.min(total, cur + 1);
          else if (act === 'prev') state.visibleSteps[tp.id] = Math.max(1, cur - 1);
          else if (act === 'toggle') state.visibleSteps[tp.id] = cur >= total ? 1 : total;
          host.innerHTML = renderStepsSection(tp, state.visibleSteps[tp.id], state.openScenarios);
          bindSteps(tp);
        });
      });
      host.querySelectorAll('[data-sc-key]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-sc-key');
          state.openScenarios[k] = !state.openScenarios[k];
          host.innerHTML = renderStepsSection(tp, state.visibleSteps[tp.id], state.openScenarios);
          bindSteps(tp);
        });
      });
    }

    function bindLab(tp) {
      const host = containerEl.querySelector('#d-lab-host');
      if (!host || !tp.labId) return;
      host.querySelectorAll('input[data-dlab]').forEach(inp => {
        inp.addEventListener('input', () => {
          const k = inp.getAttribute('data-dlab');
          state.lab[k] = parseFloat(inp.value);
          host.innerHTML = buildDerivLab(tp.labId, state.lab);
          bindLab(tp);
          const f = host.querySelector(`input[data-dlab="${k}"]`);
          if (f) f.focus();
        });
      });
      host.querySelectorAll('[data-dtoggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-dtoggle');
          state.lab[k] = !state.lab[k];
          host.innerHTML = buildDerivLab(tp.labId, state.lab);
          bindLab(tp);
        });
      });
      host.querySelectorAll('.editable-mat-input').forEach(inp => {
        inp.addEventListener('change', () => {
          const m = inp.getAttribute('data-dmat');
          const r = parseInt(inp.getAttribute('data-mr'), 10);
          const c = parseInt(inp.getAttribute('data-mc'), 10);
          const val = parseFloat(inp.value);
          state.lab['ch7_' + m][r][c] = Number.isNaN(val) ? 0 : val;
          host.innerHTML = buildDerivLab(tp.labId, state.lab);
          bindLab(tp);
        });
      });
      const resetBtn = host.querySelector('#btn-dch7-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.lab.ch7_Q = [[1, 0], [0, 2]];
          state.lab.ch7_K = [[1, 0], [0, 1]];
          state.lab.ch7_V = [[10, 2], [4, 8]];
          host.innerHTML = buildDerivLab(tp.labId, state.lab);
          bindLab(tp);
        });
      }
      host.querySelectorAll('[data-dpreset]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = btn.getAttribute('data-dpreset');
          const map = {
            base: { sc_L: 6, sc_d: 512, sc_V: 37000, sc_tokB: 10 },
            gpt2: { sc_L: 12, sc_d: 768, sc_V: 50257, sc_tokB: 40 },
            llama7: { sc_L: 32, sc_d: 4096, sc_V: 32000, sc_tokB: 1000 },
            llama70: { sc_L: 80, sc_d: 8192, sc_V: 32000, sc_tokB: 2000 }
          };
          Object.assign(state.lab, map[p] || {});
          host.innerHTML = buildDerivLab(tp.labId, state.lab);
          bindLab(tp);
        });
      });
    }

    function bindAll(idx, tp) {
      containerEl.querySelectorAll('[data-dch]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.activeId = btn.getAttribute('data-dch');
          paint();
          containerEl.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      const btnDone = containerEl.querySelector('#btn-d-done');
      if (btnDone) {
        btnDone.addEventListener('click', () => {
          if (doneSet.has(tp.id)) doneSet.delete(tp.id);
          else doneSet.add(tp.id);
          saveDone();
          paint();
        });
      }

      const goPrin = btn => {
        if (!btn) return;
        btn.addEventListener('click', () => {
          const pId = btn.getAttribute('data-prin') || 'p1';
          if (typeof ns.openPrincipleChapter === 'function') ns.openPrincipleChapter(pId);
        });
      };
      goPrin(containerEl.querySelector('#btn-d-to-prin'));
      goPrin(containerEl.querySelector('#btn-go-principles-side'));

      const btnStudio = containerEl.querySelector('#btn-d-to-studio');
      if (btnStudio && typeof ns.jumpToStudioStep === 'function') {
        btnStudio.addEventListener('click', () => {
          ns.jumpToStudioStep(parseInt(btnStudio.getAttribute('data-step') || '1', 10));
        });
      }

      const btnPrev = containerEl.querySelector('#btn-d-prev');
      const btnNext = containerEl.querySelector('#btn-d-next');
      if (btnPrev && idx > 0) {
        btnPrev.addEventListener('click', () => { state.activeId = TOPICS[idx - 1].id; paint(); containerEl.scrollTo({ top: 0, behavior: 'smooth' }); });
      }
      if (btnNext && idx < TOPICS.length - 1) {
        btnNext.addEventListener('click', () => { state.activeId = TOPICS[idx + 1].id; paint(); containerEl.scrollTo({ top: 0, behavior: 'smooth' }); });
      }

      bindFormulaCard(containerEl);
      bindSteps(tp);
      bindLab(tp);
    }

    ns.DerivationsLab.selectTopic = topicId => {
      if (TOPICS.some(t => t.id === topicId)) {
        state.activeId = topicId;
        paint();
        containerEl.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    paint();
  }

  ns.DerivationsLab = {
    renderDerivationsView
  };
})(window.TransformerStudio);
