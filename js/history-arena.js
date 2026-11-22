/**
 * Transformer White-Box Studio - History & Paradigm Shift Arena + Tensor Shape Codex
 * Directly grounded in 《Transformer 演进史》 and 《Transformer 原理》 Section 3.
 */

window.TransformerStudio = window.TransformerStudio || {};

(function (ns) {
  'use strict';

  const PARADIGM_TOKENS = ['尽管', '清晨', '下着', '倾盆', '大雨', '那只', '橘猫', '依然', '熟睡'];

  const EVOLUTION_BRANCHES = [
    {
      id: '2014_seq2seq',
      year: '2014',
      tag: '前传 · 辅助注意力',
      title: 'Bahdanau Seq2seq + Attention',
      color: '#B45309',
      formula: 'c_i = \\sum_{j=1}^{T_x} \\alpha_{ij} h_j, \\quad h_t = \\text{RNN}(h_{t-1}, y_{t-1}, c_t)',
      summary: '首次在机器翻译中引入注意力机制以打破固定长度上下文向量的信息瓶颈。但此时注意力仅作为 RNN 的附属插件，底层依然受困于 RNN 的顺序递推，无法并行训练。',
      bullets: [
        '解决了长句压缩为单一固定维度向量的信息丢失问题',
        '保留了 RNN 时间步递推，GPU 算力依然无法在序列维度并行释放',
        '启发了 Jakob Uszkoreit 提出假说：能否彻底抛弃循环，仅靠注意力本身建模语言？'
      ]
    },
    {
      id: '2017_transformer',
      year: '2017.06',
      tag: '范式革命 · 里程碑',
      title: 'Transformer 诞生《Attention Is All You Need》',
      color: '#1E40AF',
      formula: '\\text{Attention}(Q,K,V) = \\text{Softmax}\\!\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V',
      summary: 'Google 团队 8 位学者（Ashish Vaswani、Noam Shazeer、Niki Parmar、Jakob Uszkoreit、Llion Jones、Aidan N. Gomez、Łukasz Kaiser、Illia Polosukhin）联合发表。标题致敬披头士乐队名曲《All You Need Is Love》。',
      bullets: [
        '全图直接交互：任意两 Token 交互路径缩短为常数级 O(1)，彻底消除长距离衰减',
        '极致并行化：用矩阵点积替代时间步循环，8 块 P100 GPU 仅训练 3.5 天即达英法翻译 41.8 BLEU',
        'WMT 2014 英德翻译达 28.4 BLEU，超越此前所有单模型与集成模型 2.0+ BLEU'
      ]
    },
    {
      id: '2018_encoder_only',
      year: '2018~',
      tag: '双向理解流派',
      title: 'Encoder-only 路线（BERT / RoBERTa）',
      color: '#15803D',
      formula: 'L_{\\text{MLM}} = -\\sum \\log P(x_{\\text{mask}} \\mid x_{\\text{context}})',
      summary: '仅抽取 Transformer 的编码器（Encoder）堆叠，利用无掩码的全双向自注意力机制同时感知上下文左右两侧信息。',
      bullets: [
        '双向掩码语言建模（MLM）：完形填空式预训练，深度捕获双向上下文表征',
        '主导自然语言理解任务：文本分类、命名实体识别（NER）、语义检索、向量嵌入（Embedding）'
      ]
    },
    {
      id: '2018_decoder_only',
      year: '2018~2026',
      tag: '生成式大模型主流',
      title: 'Decoder-only 路线（GPT 系列 / LLaMA / Mistral）',
      color: '#5B4B8A',
      formula: 'P(X) = \\prod_{t=1}^{L} P(x_t \\mid x_1, x_2, \\dots, x_{t-1})',
      summary: '仅保留带因果掩码（Causal Mask）的解码器自注意力层，移除交叉注意力。通过自回归“预测下一个词（Next-Token Prediction）”统一了所有任务范式。',
      bullets: [
        '因果单向掩码：训练时全序列并行计算 Loss，推理时配合 KV Cache 高效自回归生成',
        '展现惊人的 Scaling Law（尺度定律），催生 ChatGPT、GPT-4、LLaMA、Claude 等现代通用人工智能浪潮'
      ]
    },
    {
      id: 'norm_evolution',
      year: '2019~2025',
      tag: '深层训练稳定性演进',
      title: '归一化演进：Post-LN → Pre-LN → RMSNorm → Mix-LN',
      color: '#B91C1C',
      formula: '\\text{Pre-LN: } y = x + \\text{Sublayer}(\\text{LN}(x)), \\quad \\text{RMSNorm}(x) = \\frac{x}{\\sqrt{\\frac{1}{d}\\sum x_i^2 + \\epsilon}} \\times \\gamma',
      summary: '随着模型从 6 层扩展至上百层，原版 Post-LN 在浅层面临严重梯度消失，引发了归一化架构的三次关键迭代：',
      bullets: [
        'Post-LN → Pre-LN：将 LN 移至子层内部，使主干残差通路成为恒等映射的无损梯度高速公路，摆脱对脆弱 Warmup 的强依赖',
        'LayerNorm → RMSNorm：研究发现均值中心化（减 μ）并非必需，仅保留均方根缩放可节省 7%~64% 归一化运算耗时（LLaMA 标配）',
        'Mix-LN 混合归一化：前期浅层采用 Post-LN 激发梯度活力，后期深层采用 Pre-LN 维持训练稳定，解决极深层特征坍塌'
      ]
    },
    {
      id: 'multimodal_vit',
      year: '2020~2026',
      tag: '全模态大一统',
      title: '跨模态延伸：ViT、DALL-E、Stable Diffusion 3 与 Sora',
      color: '#0F766E',
      formula: 'X_{\\text{patch}} = [x_p^1 E; x_p^2 E; \\dots; x_p^N E] + E_{\\text{pos}}',
      summary: '原论文发表仅 4 天后作者便推出 MultiModel；随后 Vision Transformer (ViT) 将图像切分为 16×16 Patch Token，宣告 Transformer 统一视觉、音频与视频时空生成。',
      bullets: [
        'Vision Transformer (ViT)：打破 CNN 在计算机视觉数十年的垄断，“图像块即 Token”',
        'DiT (Diffusion Transformer)：Stable Diffusion 3 与 Sora 将扩散模型骨干从 U-Net 全面替换为 Transformer，构建全局时空一致性'
      ]
    }
  ];

  function renderHistoryView(containerEl) {
    if (!containerEl) return;

    containerEl.innerHTML = `
      <div class="history-arena-wrap">
        <!-- Section 1: Interactive Paradigm Comparison Simulator -->
        <section class="studio-card history-hero-card">
          <div class="card-header-row">
            <div>
              <span class="phase-pill phase-encoder">历史背景与范式革命 · 交互仿真实验室</span>
              <h2 class="section-main-title">为什么彻底抛弃 RNN 与 CNN？三大序列架构信号传递仿真</h2>
              <p class="section-sub-desc">
                点击下方 <strong>“单步推进时间步 t”</strong> 或 <strong>“自动播放对比”</strong>，直观观察当处理长度为 9 的句子时，
                <strong>RNN 的串行等待与记忆衰减</strong>、<strong>CNN 的多层树状感受野扩张</strong> 与 <strong>Transformer 的 O(1) 全局一步并行</strong> 的本质差距。
              </p>
            </div>
            <div class="sim-controls-group">
              <button id="btn-paradigm-step" class="btn-primary-glow">▶ 推进时间步 (t + 1)</button>
              <button id="btn-paradigm-auto" class="btn-secondary-action">⏯ 自动对比演示</button>
              <button id="btn-paradigm-reset" class="btn-ghost-action">↺ 重置 (t = 1)</button>
            </div>
          </div>

          <!-- Token Distance Selector & Tick Counter -->
          <div class="paradigm-status-bar">
            <div class="status-metric">
              <span class="metric-label">当前仿真时钟步 (Clock Tick):</span>
              <span id="paradigm-tick-badge" class="metric-val-badge">Tick t = 1 / 9</span>
            </div>
            <div class="status-metric">
              <span class="metric-label">追踪长距离依赖词对:</span>
              <span class="metric-pair-tag">源词 #0 "尽管" ──────► 目标词 #8 "熟睡" (跨度距离 n = 8)</span>
            </div>
          </div>

          <div class="paradigm-grid-3">
            <!-- 1. RNN / LSTM Column -->
            <div class="paradigm-col" id="col-rnn">
              <div class="paradigm-col-header rnn-header">
                <div>
                  <h3>1. 循环神经网络 (RNN / LSTM)</h3>
                  <code>h_t = tanh(W_x x_t + W_h h_{t-1} + b)</code>
                </div>
                <span class="complexity-badge badge-danger">顺序步数 O(n) · 无法并行</span>
              </div>
              <p class="paradigm-explain">
                时间步 <code>t</code> 的计算<strong>严格依赖</strong> <code>t-1</code> 的隐状态 <code>h_{t-1}</code>。GPU 即使有上万个核心，也只能排队逐词解锁；且词 #0 的信息需经历 8 次非线性挤压才能传到词 #8。
              </p>
              <div id="rnn-visual-stage" class="paradigm-stage"></div>
              <div class="paradigm-footer-metrics" id="rnn-metrics"></div>
            </div>

            <!-- 2. CNN Column -->
            <div class="paradigm-col" id="col-cnn">
              <div class="paradigm-col-header cnn-header">
                <div>
                  <h3>2. 卷积序列网络 (CNN / ByteNet)</h3>
                  <code>y_i^{(l)} = Conv1D_k(y_{i-1..i+1}^{(l-1)})</code>
                </div>
                <span class="complexity-badge badge-warning">路径深度 O(n/k) 或 O(log_k n)</span>
              </div>
              <p class="paradigm-explain">
                层内可以并行，但单层卷积核（如 <code>k=3</code>）只能看相邻 3 个词。要让词 #0 与词 #8 建立交互，必须像金字塔一样堆叠多层卷积才能扩大感受野（Receptive Field）。
              </p>
              <div id="cnn-visual-stage" class="paradigm-stage"></div>
              <div class="paradigm-footer-metrics" id="cnn-metrics"></div>
            </div>

            <!-- 3. Transformer Column -->
            <div class="paradigm-col" id="col-transformer">
              <div class="paradigm-col-header tf-header">
                <div>
                  <h3>3. Transformer 自注意力 (Self-Attention)</h3>
                  <code>A = Softmax(Q K^T / √d_k)</code>
                </div>
                <span class="complexity-badge badge-success">路径恒为 O(1) · 全序列瞬时并行</span>
              </div>
              <p class="paradigm-explain">
                彻底摒弃循环递推！通过矩阵点积 <code>QK^T</code> 在<strong>第 1 个时钟步</strong>内一次性算出所有词对的关联度。无论两词相距多远，信号直达路径永远是常数 <strong>O(1)</strong>！
              </p>
              <div id="tf-visual-stage" class="paradigm-stage"></div>
              <div class="paradigm-footer-metrics" id="tf-metrics"></div>
            </div>
          </div>

          <!-- Complexity Comparison Table from Vaswani et al. (2017) Table 1 -->
          <div class="complexity-table-wrap">
            <h4 class="sub-table-title">📊 《Attention Is All You Need》原论文核心复杂度定理对比表 (序列长度 n，表示维度 d，卷积核宽 k)</h4>
            <table class="studio-table">
              <thead>
                <tr>
                  <th>架构层级类型 (Layer Type)</th>
                  <th>每层计算复杂度 (Complexity per Layer)</th>
                  <th>顺序串行操作步数 (Sequential Operations)</th>
                  <th>最大信号传递路径长度 (Maximum Path Length)</th>
                  <th>长距离依赖与 GPU 并行评价</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Self-Attention (Transformer)</strong></td>
                  <td><code>O(n² · d)</code></td>
                  <td><span class="pill-good">O(1) 极致并行</span></td>
                  <td><span class="pill-good">O(1) 全局直连无损</span></td>
                  <td>当常见句子长度 n &lt; d (如 n=64, d=512) 时速度最快，且任意两词一步直达</td>
                </tr>
                <tr>
                  <td><strong>Recurrent (RNN / LSTM / GRU)</strong></td>
                  <td><code>O(n · d²)</code></td>
                  <td><span class="pill-bad">O(n) 严格串行阻塞</span></td>
                  <td><span class="pill-bad">O(n) 梯度衰减与遗忘</span></td>
                  <td>时间步锁死 GPU 并行能力，长序列早期信息在多次门控变换中逐渐模糊丢失</td>
                </tr>
                <tr>
                  <td><strong>Convolutional (CNN / ConvS2S)</strong></td>
                  <td><code>O(k · n · d²)</code></td>
                  <td><span class="pill-good">O(1) 层内并行</span></td>
                  <td><span class="pill-warn">O(n / k) 线性堆叠</span></td>
                  <td>受限于局部感受野 k，捕捉远距离依赖需要堆叠深层卷积核</td>
                </tr>
                <tr>
                  <td><strong>Dilated Conv (ByteNet 膨胀卷积)</strong></td>
                  <td><code>O(k · n · d²)</code></td>
                  <td><span class="pill-good">O(1) 层内并行</span></td>
                  <td><span class="pill-warn">O(log_k(n)) 对数级路径</span></td>
                  <td>路径缩短为对数级，但仍不如自注意力的 O(1) 一步直连</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Section 2: Interactive Evolution Tree & Post-LN vs Pre-LN Inspector -->
        <div class="history-bottom-grid">
          <section class="studio-card">
            <span class="phase-pill phase-decoder">大模型家族演进谱系 (2014 ~ 2026)</span>
            <h3 class="section-main-title">从 Attention 萌芽到现代生成式 AI 生态树</h3>
            <p class="section-sub-desc">点击任意历史节点卡片，在右侧检视其核心数学方程与架构演进细节。</p>

            <div class="evolution-timeline-list" id="evo-timeline-list">
              ${EVOLUTION_BRANCHES.map(
                (item, idx) => `
                <div class="evo-node-card ${idx === 1 ? 'active' : ''}" data-evo-id="${item.id}">
                  <div class="evo-year-col">
                    <span class="evo-year-badge" style="border-color:${item.color}; color:${item.color}">${item.year}</span>
                    <div class="evo-connector-line"></div>
                  </div>
                  <div class="evo-content-col">
                    <div class="evo-tag-row">
                      <span class="evo-tag" style="background:${item.color}22; color:${item.color}">${item.tag}</span>
                    </div>
                    <h4 class="evo-title">${item.title}</h4>
                    <p class="evo-brief">${item.summary}</p>
                  </div>
                </div>
              `
              ).join('')}
            </div>
          </section>

          <section class="studio-card" id="evo-detail-panel">
            <!-- Dynamically populated by clicking evolution nodes -->
          </section>
        </div>
      </div>
    `;

    // Interactive simulation state for RNN / CNN / Transformer
    let currentTick = 1;
    let timer = null;

    function updateParadigmStage(tick) {
      currentTick = tick;
      const badge = containerEl.querySelector('#paradigm-tick-badge');
      if (badge) badge.textContent = `Tick t = ${tick} / ${PARADIGM_TOKENS.length}`;

      // 1. Render RNN Stage
      const rnnStage = containerEl.querySelector('#rnn-visual-stage');
      const rnnMetrics = containerEl.querySelector('#rnn-metrics');
      if (rnnStage) {
        const retention = Math.max(12, Math.round(100 * Math.pow(0.76, tick - 1)));
        rnnStage.innerHTML = `
          <div class="token-chain-row">
            ${PARADIGM_TOKENS.map((tok, i) => {
              const stepNum = i + 1;
              const isDone = stepNum < tick;
              const isCurrent = stepNum === tick;
              const isLocked = stepNum > tick;
              return `
                <div class="chain-node-wrap">
                  <div class="chain-token-box ${isCurrent ? 'tok-current-rnn' : isDone ? 'tok-done' : 'tok-locked'}">
                    <span class="tok-idx">t=${stepNum}</span>
                    <span class="tok-char">${tok}</span>
                    <span class="tok-state">${isLocked ? '⏳ 阻塞等待' : isCurrent ? '⚡ 计算 h_' + stepNum : '✓ 已完成'}</span>
                  </div>
                  ${i < PARADIGM_TOKENS.length - 1 ? `<span class="chain-arrow ${stepNum < tick ? 'arrow-lit' : ''}">→</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          <div class="memory-bar-box">
            <div class="memory-bar-label">
              <span>词 #0 "尽管" 在隐状态 h_${tick} 中的残存信号强度:</span>
              <strong style="color:${retention < 35 ? '#B91C1C' : '#B45309'}">${retention}% ${tick === 9 ? '(长距严重衰减!)' : ''}</strong>
            </div>
            <div class="memory-progress-track">
              <div class="memory-progress-fill" style="width:${retention}%; background:${retention < 35 ? '#B91C1C' : '#B45309'}"></div>
            </div>
          </div>
        `;
        rnnMetrics.innerHTML = `
          <span>已完成串行步: <strong>${tick} / 9</strong></span>
          <span>词#0→词#8状态: <strong>${tick < 9 ? '尚未到达 (需等8步)' : '历经8次非线性变换到达'}</strong></span>
        `;
      }

      // 2. Render CNN Stage (k=3, requires 4 layers to span distance 8)
      const cnnStage = containerEl.querySelector('#cnn-visual-stage');
      const cnnMetrics = containerEl.querySelector('#cnn-metrics');
      if (cnnStage) {
        const activeLayer = Math.min(4, tick);
        const receptiveSpan = Math.min(9, 1 + activeLayer * 2);
        cnnStage.innerHTML = `
          <div class="cnn-layers-stack">
            ${[4, 3, 2, 1].map(layer => {
              const unlocked = layer <= activeLayer;
              const spanWidth = Math.min(9, 1 + layer * 2);
              return `
                <div class="cnn-layer-row ${unlocked ? 'cnn-layer-active' : 'cnn-layer-locked'}">
                  <span class="cnn-layer-tag">Conv 层 L${layer} (核 k=3)</span>
                  <div class="cnn-receptive-bar">
                    <div class="cnn-rf-fill" style="width:${(spanWidth / 9) * 100}%">
                      感受野覆盖: ${spanWidth} 个词 (${PARADIGM_TOKENS.slice(0, spanWidth).join('·')})
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
        cnnMetrics.innerHTML = `
          <span>当前激活卷积层深: <strong>第 ${activeLayer} / 4 层</strong></span>
          <span>词#0与词#8连通状态: <strong>${receptiveSpan >= 9 ? '✓ 第4层终于连通' : `✗ 仅覆盖前 ${receptiveSpan} 词`}</strong></span>
        `;
      }

      // 3. Render Transformer Stage (Instant O(1) at Tick 1!)
      const tfStage = containerEl.querySelector('#tf-visual-stage');
      const tfMetrics = containerEl.querySelector('#tf-metrics');
      if (tfStage) {
        tfStage.innerHTML = `
          <div class="tf-instant-box">
            <div class="tf-parallel-banner">
              ✨ <strong>Tick t = 1 即刻全部完成！</strong> 9×9 注意力矩阵 QK^T 在 GPU 上一次性并行产出：
            </div>
            <div class="tf-arc-svg-wrap">
              <svg viewBox="0 0 380 86" width="100%" height="86">
                ${PARADIGM_TOKENS.map((tok, i) => {
                  const x = 22 + i * 42;
                  const x0 = 22;
                  const midX = (x0 + x) / 2;
                  const arcH = Math.max(8, 52 - i * 4);
                  return `
                    ${
                      i > 0
                        ? `<path d="M ${x0} 58 Q ${midX} ${58 - arcH} ${x} 58"
                                 fill="none" stroke="${i === 8 ? '#15803D' : '#1E40AF'}"
                                 stroke-width="${i === 8 ? 2.5 : 1.2}" opacity="${i === 8 ? 1 : 0.45}" />`
                        : ''
                    }
                    <rect x="${x - 17}" y="58" width="34" height="22" rx="4"
                          fill="${i === 0 || i === 8 ? 'rgba(21, 128, 61, 0.14)' : 'var(--bg-elevated)'}"
                          stroke="${i === 0 || i === 8 ? '#15803D' : '#1E40AF'}" stroke-width="1.2" />
                    <text x="${x}" y="73" fill="var(--text-primary)" font-size="9.5" font-weight="600" text-anchor="middle">${tok}</text>
                  `;
                }).join('')}
                <text x="190" y="14" fill="#15803D" font-size="9.5" font-weight="700" text-anchor="middle">
                  O(1) 常数直连通道：词 #0 "尽管" ───► 词 #8 "熟睡" (100% 无损直达)
                </text>
              </svg>
            </div>
          </div>
        `;
        tfMetrics.innerHTML = `
          <span>并行耗时步数: <strong style="color:#15803D">1 步 (O(1))</strong></span>
          <span>词#0→词#8路径长度: <strong style="color:#15803D">1 (零中间衰减)</strong></span>
        `;
      }
    }

    function renderEvoDetail(evoId) {
      const item = EVOLUTION_BRANCHES.find(b => b.id === evoId) || EVOLUTION_BRANCHES[1];
      const detailPanel = containerEl.querySelector('#evo-detail-panel');
      if (!detailPanel) return;

      detailPanel.innerHTML = `
        <div class="evo-detail-inner">
          <div class="evo-detail-header">
            <span class="evo-year-pill" style="background:${item.color}22; color:${item.color}; border:1px solid ${item.color}">${item.year} · ${item.tag}</span>
            <h3>${item.title}</h3>
          </div>

          <div class="formula-display-box">
            <div class="formula-box-label">核心数学表达 / 架构范式方程</div>
            <div class="formula-render-target" data-latex="${item.formula.replace(/"/g, '&quot;')}"></div>
          </div>

          <p class="evo-detail-summary">${item.summary}</p>

          <div class="evo-bullet-section">
            <h4>核心技术突破与历史影响</h4>
            <ul class="evo-bullet-list">
              ${item.bullets.map(b => `<li>${b}</li>`).join('')}
            </ul>
          </div>

          <!-- Interactive Post-LN vs Pre-LN vs RMSNorm comparison box -->
          <div class="norm-comparison-widget">
            <h4>🔬 架构深潜：Post-LN vs Pre-LN 梯度高速公路对比</h4>
            <div class="norm-dual-cards">
              <div class="norm-mini-card">
                <div class="norm-card-title">Post-LN (2017 原版 Transformer)</div>
                <code>x_{l+1} = LN(x_l + Sublayer(x_l))</code>
                <p>LayerNorm 位于主干残差通路之上。反向传播时梯度每次都要穿过 LN 的雅可比矩阵，导致深层网络浅层梯度衰减，必须依赖严苛的 Warmup 预热阶段。</p>
              </div>
              <div class="norm-mini-card highlight-preln">
                <div class="norm-card-title">Pre-LN + RMSNorm (现代 LLaMA / GPT)</div>
                <code>x_{l+1} = x_l + Sublayer(RMSNorm(x_l))</code>
                <p>归一化前置到子层支路，主干残差保持恒等映射 <code>x_l + ...</code>，误差梯度可从顶层无损直达第 1 层，支撑百层千亿参数稳定训练！</p>
              </div>
            </div>
          </div>
        </div>
      `;

      if (ns.renderLatexInElement) {
        ns.renderLatexInElement(detailPanel);
      }
    }

    // Initialize stage & detail
    updateParadigmStage(1);
    renderEvoDetail('2017_transformer');

    // Bind simulation buttons
    const btnStep = containerEl.querySelector('#btn-paradigm-step');
    const btnAuto = containerEl.querySelector('#btn-paradigm-auto');
    const btnReset = containerEl.querySelector('#btn-paradigm-reset');

    if (btnStep) {
      btnStep.addEventListener('click', () => {
        const next = currentTick >= PARADIGM_TOKENS.length ? 1 : currentTick + 1;
        updateParadigmStage(next);
      });
    }
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (timer) {
          clearInterval(timer);
          timer = null;
          if (btnAuto) btnAuto.textContent = '⏯ 自动对比演示';
        }
        updateParadigmStage(1);
      });
    }
    if (btnAuto) {
      btnAuto.addEventListener('click', () => {
        if (timer) {
          clearInterval(timer);
          timer = null;
          btnAuto.textContent = '⏯ 自动对比演示';
        } else {
          btnAuto.textContent = '⏸ 暂停自动演示';
          timer = setInterval(() => {
            const next = currentTick >= PARADIGM_TOKENS.length ? 1 : currentTick + 1;
            updateParadigmStage(next);
          }, 900);
        }
      });
    }

    // Bind evolution timeline cards
    const evoCards = containerEl.querySelectorAll('.evo-node-card');
    evoCards.forEach(card => {
      card.addEventListener('click', () => {
        evoCards.forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        renderEvoDetail(card.getAttribute('data-evo-id'));
      });
    });
  }

  /**
   * Render View 3: Interactive Full-Pipeline Tensor Shape Calculator & Formula Codex
   * Based on 《Transformer 原理》 Section 3 table.
   */
  function renderCodexView(containerEl) {
    if (!containerEl) return;

    containerEl.innerHTML = `
      <div class="codex-view-wrap">
        <section class="studio-card">
          <div class="card-header-row">
            <div>
              <span class="phase-pill phase-output">《Transformer 原理》第三节 · 动态张量维度计算器</span>
              <h2 class="section-main-title">全流程张量维度 (Tensor Shape) 与参数量实时推演沙盘</h2>
              <p class="section-sub-desc">
                拖动下方滑块调整批大小 <code>B</code>、源序列长度 <code>L</code>、目标序列长度 <code>L_tgt</code>、模型维度 <code>d_model</code> 与注意力头数 <code>h</code>，实时观察全网 9 大阶段张量 Shape 的联动变化。
              </p>
            </div>
            <div class="sim-controls-group">
              <button id="btn-preset-base" class="btn-secondary-action">恢复原论文 Base 配置 (d=512, h=8)</button>
              <button id="btn-preset-toy" class="btn-ghost-action">切换文档 Toy 配置 (d=4, h=2)</button>
            </div>
          </div>

          <div class="codex-sliders-grid">
            <label class="slider-control-item">
              <div class="slider-label-top"><span>批大小 Batch (B)</span><strong id="val-b">2</strong></div>
              <input type="range" id="inp-b" min="1" max="64" value="2" />
            </label>
            <label class="slider-control-item">
              <div class="slider-label-top"><span>源序列长度 (L_src)</span><strong id="val-l">10</strong></div>
              <input type="range" id="inp-l" min="2" max="128" value="10" />
            </label>
            <label class="slider-control-item">
              <div class="slider-label-top"><span>目标序列长度 (L_tgt)</span><strong id="val-ltgt">8</strong></div>
              <input type="range" id="inp-ltgt" min="2" max="128" value="8" />
            </label>
            <label class="slider-control-item">
              <div class="slider-label-top"><span>隐藏层维度 (d_model)</span><strong id="val-d">512</strong></div>
              <select id="inp-d" class="codex-select">
                <option value="4">4 (教学微型 Toy)</option>
                <option value="64">64 (轻量实验 Mini)</option>
                <option value="256">256 (Small)</option>
                <option value="512" selected>512 (原论文 Base 标准)</option>
                <option value="1024">1024 (原论文 Big 模型)</option>
                <option value="4096">4096 (LLaMA-7B 尺度)</option>
              </select>
            </label>
            <label class="slider-control-item">
              <div class="slider-label-top"><span>注意力头数 (h)</span><strong id="val-h">8</strong></div>
              <select id="inp-h" class="codex-select">
                <option value="2">2 头</option>
                <option value="4">4 头</option>
                <option value="8" selected>8 头 (Base 标准)</option>
                <option value="16">16 头 (Big 标准)</option>
                <option value="32">32 头 (LLaMA 标准)</option>
              </select>
            </label>
            <label class="slider-control-item">
              <div class="slider-label-top"><span>词表容量 (V)</span><strong id="val-v">37000</strong></div>
              <select id="inp-v" class="codex-select">
                <option value="1000">1,000</option>
                <option value="37000" selected>37,000 (WMT 原论文词表)</option>
                <option value="32000">32,000 (LLaMA 词表)</option>
                <option value="128256">128,256 (LLaMA-3 词表)</option>
              </select>
            </label>
          </div>

          <div id="codex-dynamic-table"></div>
        </section>
      </div>
    `;

    const inpB = containerEl.querySelector('#inp-b');
    const inpL = containerEl.querySelector('#inp-l');
    const inpLtgt = containerEl.querySelector('#inp-ltgt');
    const inpD = containerEl.querySelector('#inp-d');
    const inpH = containerEl.querySelector('#inp-h');
    const inpV = containerEl.querySelector('#inp-v');

    function updateTable() {
      const B = parseInt(inpB.value, 10);
      const L = parseInt(inpL.value, 10);
      const Ltgt = parseInt(inpLtgt.value, 10);
      const dModel = parseInt(inpD.value, 10);
      let h = parseInt(inpH.value, 10);
      if (dModel < h) h = dModel;
      const dk = Math.max(1, Math.floor(dModel / h));
      const dff = dModel * 4;
      const V = parseInt(inpV.value, 10);

      containerEl.querySelector('#val-b').textContent = B;
      containerEl.querySelector('#val-l').textContent = L;
      containerEl.querySelector('#val-ltgt').textContent = Ltgt;
      containerEl.querySelector('#val-d').textContent = dModel;
      containerEl.querySelector('#val-h').textContent = `${h} (d_k=${dk})`;
      containerEl.querySelector('#val-v').textContent = V.toLocaleString();

      const tableHost = containerEl.querySelector('#codex-dynamic-table');
      tableHost.innerHTML = `
        <table class="studio-table codex-shape-table">
          <thead>
            <tr>
              <th>阶段 / 节点名称</th>
              <th>输入张量 Shape</th>
              <th>核心运算 / 投影参数矩阵</th>
              <th>输出张量 Shape</th>
              <th>几何与工程说明</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>1. Token Embedding</strong></td>
              <td><code>(${B}, ${L})</code></td>
              <td><code>W_E ∈ R^{${V.toLocaleString()} × ${dModel}}</code></td>
              <td><code class="shape-highlight">(${B}, ${L}, ${dModel})</code></td>
              <td>查表变换并乘以缩放因子 <code>√${dModel} ≈ ${Math.sqrt(dModel).toFixed(2)}</code></td>
            </tr>
            <tr>
              <td><strong>2. Positional Encoding 相加</strong></td>
              <td><code>(${B}, ${L}, ${dModel})</code></td>
              <td><code>PE ∈ R^{${L} × ${dModel}}</code> (沿 Batch 广播)</td>
              <td><code class="shape-highlight">(${B}, ${L}, ${dModel})</code></td>
              <td><code>X = X_embed + PE</code>，注入正余弦绝对与相对位置刻度</td>
            </tr>
            <tr>
              <td><strong>3. MHA 线性投影与分头</strong></td>
              <td><code>(${B}, ${L}, ${dModel})</code></td>
              <td><code>W^Q, W^K, W^V ∈ R^{${dModel} × ${dModel}}</code></td>
              <td><code class="shape-highlight">Q_h, K_h, V_h: (${B}, ${h}, ${L}, ${dk})</code></td>
              <td>线性映射后 Reshape 并 Transpose 拆分为 ${h} 个独立子空间</td>
            </tr>
            <tr>
              <td><strong>4. Scaled Dot-Product 打分</strong></td>
              <td><code>Q_h, K_h: (${B}, ${h}, ${L}, ${dk})</code></td>
              <td><code>Softmax(Q_h K_h^T / √${dk} + M_pad)</code></td>
              <td><code class="shape-highlight">A: (${B}, ${h}, ${L}, ${L})</code></td>
              <td>计算全对全注意力权重矩阵，每个头产出 <code>${L}×${L}</code> 关联图</td>
            </tr>
            <tr>
              <td><strong>5. 注意力加权与多头合并</strong></td>
              <td><code>A: (${B},${h},${L},${L}), V_h: (${B},${h},${L},${dk})</code></td>
              <td><code>Concat(A·V_h) × W^O (${dModel}×${dModel})</code></td>
              <td><code class="shape-highlight">(${B}, ${L}, ${dModel})</code></td>
              <td>拼接 ${h} 个头并恢复为模型主维度 <code>${dModel}</code></td>
            </tr>
            <tr>
              <td><strong>6. Encoder FFN 前馈变换</strong></td>
              <td><code>(${B}, ${L}, ${dModel})</code></td>
              <td><code>W_1: ${dModel}→${dff}, W_2: ${dff}→${dModel}</code></td>
              <td><code class="shape-highlight">(${B}, ${L}, ${dModel})</code></td>
              <td>通道维度 4 倍扩张 (<code>d_ff=${dff}</code>) + ReLU 非线性激活后再降维</td>
            </tr>
            <tr>
              <td><strong>7. Decoder Masked MHA</strong></td>
              <td><code>(${B}, ${Ltgt}, ${dModel})</code></td>
              <td>加下三角因果掩码 <code>M_causal (${Ltgt}×${Ltgt})</code></td>
              <td><code class="shape-highlight">(${B}, ${Ltgt}, ${dModel})</code></td>
              <td>上三角填入 <code>-∞</code>，确保预测当前位置时看不到未来目标词</td>
            </tr>
            <tr>
              <td><strong>8. Encoder-Decoder 交叉注意力</strong></td>
              <td><code>Q_dec:(${B},${h},${Ltgt},${dk}), K,V:(${B},${h},${L},${dk})</code></td>
              <td><code>Softmax(Q_dec K_enc^T / √${dk}) V_enc</code></td>
              <td><code class="shape-highlight">(${B}, ${Ltgt}, ${dModel})</code></td>
              <td>跨序列注意力矩阵形状为 <code>(${B}, ${h}, ${Ltgt}, ${L})</code>，对齐源句与目标句</td>
            </tr>
            <tr>
              <td><strong>9. 输出预测分类头 (Generator)</strong></td>
              <td><code>(${B}, ${Ltgt}, ${dModel})</code></td>
              <td><code>W_vocab ∈ R^{${dModel} × ${V.toLocaleString()}} + Softmax</code></td>
              <td><code class="shape-highlight">(${B}, ${Ltgt}, ${V.toLocaleString()})</code></td>
              <td>生成每个目标位置在 ${V.toLocaleString()} 词表上的条件概率分布</td>
            </tr>
          </tbody>
        </table>
      `;
    }

    [inpB, inpL, inpLtgt, inpD, inpH, inpV].forEach(el => {
      el.addEventListener('input', updateTable);
      el.addEventListener('change', updateTable);
    });

    containerEl.querySelector('#btn-preset-base').addEventListener('click', () => {
      inpB.value = 2;
      inpL.value = 10;
      inpLtgt.value = 8;
      inpD.value = '512';
      inpH.value = '8';
      inpV.value = '37000';
      updateTable();
    });

    containerEl.querySelector('#btn-preset-toy').addEventListener('click', () => {
      inpB.value = 1;
      inpL.value = 3;
      inpLtgt.value = 3;
      inpD.value = '4';
      inpH.value = '2';
      inpV.value = '1000';
      updateTable();
    });

    updateTable();
  }

  ns.HistoryArena = {
    renderHistoryView,
    renderCodexView
  };
})(window.TransformerStudio);
