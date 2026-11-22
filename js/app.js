/**
 * Transformer White-Box Studio - Main Interactive Application Controller
 * Scenario: Chinese-to-English Machine Translation (中译英机器翻译全流程)
 */

window.TransformerStudio = window.TransformerStudio || {};

(function (ns) {
  'use strict';

  const state = {
    activeTab: 'studio',
    inputSentence: '我 喜欢 猫',
    mode: 'toy',
    normMode: 'post_ln',
    currentStepId: 1,
    activeDecodeStep: null,
    autoPlayTimer: null,
    autoPlaySpeedMs: 2200,
    temperature: 1.0,
    topologyCollapsed: false,
    pipeline: null
  };

  function renderLatexInElement(rootEl) {
    if (!rootEl) return;
    const targets = rootEl.querySelectorAll('[data-latex]');
    targets.forEach(el => {
      const tex = el.getAttribute('data-latex') || '';
      if (window.katex && typeof window.katex.render === 'function') {
        try {
          window.katex.render(tex, el, {
            displayMode: true,
            throwOnError: false
          });
          return;
        } catch (err) {
          // fallback below
        }
      }
      el.innerHTML = `<code class="latex-fallback">${escapeHtml(tex)}</code>`;
    });
  }
  ns.renderLatexInElement = renderLatexInElement;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtVal(v, digits = 2) {
    if (v === -Infinity || v === '-∞') return '-∞';
    if (typeof v !== 'number' || Number.isNaN(v)) return String(v);
    return Number.isInteger(v) ? v.toFixed(1) : v.toFixed(digits);
  }

  function getCellColorStyle(v, palette = 'cyan', min = -1.5, max = 2.5) {
    if (v === -Infinity || v === '-∞') {
      return 'background: rgba(185, 28, 28, 0.11); color: var(--accent-rose); border-color: rgba(185, 28, 28, 0.35);';
    }
    const num = typeof v === 'number' ? v : parseFloat(v) || 0;
    const clamped = Math.max(0, Math.min(1, (num - min) / (max - min || 1)));
    const alpha = (0.04 + clamped * 0.20).toFixed(2);

    const palettes = {
      cyan: `rgba(30, 64, 175, ${alpha})`,
      amber: `rgba(180, 83, 9, ${alpha})`,
      emerald: `rgba(21, 128, 61, ${alpha})`,
      purple: `rgba(91, 75, 138, ${alpha})`,
      rose: `rgba(185, 28, 28, ${alpha})`
    };
    const bg = palettes[palette] || palettes.cyan;
    return `background: ${bg};`;
  }

  function renderMatrixHTML({
    title,
    subtitle,
    shapeText,
    matrix,
    rowLabels = [],
    colLabels = [],
    palette = 'cyan',
    digits = 2,
    minVal = -1,
    maxVal = 2,
    cellExplainFn = null
  }) {
    const rowsHtml = matrix
      .map((row, rIdx) => {
        const rLabel = rowLabels[rIdx] !== undefined ? rowLabels[rIdx] : `r${rIdx}`;
        const cells = row
          .map((val, cIdx) => {
            const explain = cellExplainFn
              ? cellExplainFn(rIdx, cIdx, val)
              : `位置 [${rIdx}, ${cIdx}] = ${fmtVal(val, digits)}`;
            const style = getCellColorStyle(val, palette, minVal, maxVal);
            return `
              <td class="matrix-cell" style="${style}"
                  data-r="${rIdx}" data-c="${cIdx}"
                  data-explain="${escapeHtml(explain)}">
                <span class="cell-num">${fmtVal(val, digits)}</span>
              </td>
            `;
          })
          .join('');
        return `
          <tr>
            <th class="matrix-row-label">${escapeHtml(rLabel)}</th>
            ${cells}
          </tr>
        `;
      })
      .join('');

    const headerCols = colLabels.length
      ? `<tr><th class="matrix-corner"></th>${colLabels.map(c => `<th class="matrix-col-label">${escapeHtml(c)}</th>`).join('')}</tr>`
      : '';

    return `
      <div class="tensor-matrix-card palette-${palette}">
        <div class="tensor-card-top">
          <div>
            <h4 class="tensor-card-title">${escapeHtml(title)}</h4>
            ${subtitle ? `<p class="tensor-card-sub">${escapeHtml(subtitle)}</p>` : ''}
          </div>
          ${shapeText ? `<span class="tensor-shape-pill">${escapeHtml(shapeText)}</span>` : ''}
        </div>
        <div class="matrix-scroll-box">
          <table class="matrix-grid-table">
            ${headerCols ? `<thead>${headerCols}</thead>` : ''}
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  /**
   * Compact Inline Bilingual Translation Pipeline Bar
   */
  function renderTranslationBanner(tm, currentStepId) {
    const bannerEl = document.getElementById('translation-pipeline-banner');
    if (!bannerEl || !tm) return;

    const isDecoderPhase = currentStepId >= 11;

    const srcTokensHtml = tm.sourceTokens
      .map((tok, idx) => {
        const isAligned = isDecoderPhase && idx === tm.alignedSourceIdx && tm.decodeIdx < tm.sourceTokens.length;
        return `<span class="trans-src-chip ${isAligned ? 'is-aligned-src' : ''}" title="${escapeHtml(`中文 pos=${idx} → ${tm.targetEnWords[idx]}`)}">${escapeHtml(tok)}</span>`;
      })
      .join('');

    const tgtButtonsHtml = tm.fullTargetSequence
      .map((enWord, idx) => {
        const isCurrentDecode = idx === tm.decodeIdx;
        const isAlreadyGenerated = idx < tm.decodeIdx;
        const cnHint = idx < tm.sourceTokens.length ? `译自“${tm.sourceTokens[idx]}”` : '句末结束符';
        return `
          <button class="trans-tgt-step-btn ${isCurrentDecode ? 'is-predicting' : isAlreadyGenerated ? 'is-generated' : 'is-future'}"
                  data-decode-idx="${idx}"
                  title="${escapeHtml(`点击切换解码时间步 t=${idx + 1}：查看如何生成 '${enWord}' (${cnHint})`)}">
            ${escapeHtml(enWord)}
          </button>
        `;
      })
      .join('<span class="trans-arrow">→</span>');

    bannerEl.innerHTML = `
      <div class="trans-inline-flow">
        <span class="trans-side-tag">🇨🇳</span>
        <div class="trans-src-group">${srcTokensHtml}</div>
        <span class="trans-bridge-arrow">══►</span>
        <span class="trans-side-tag">🇬🇧</span>
        <div class="trans-tgt-group">${tgtButtonsHtml}</div>
      </div>
    `;

    bannerEl.querySelectorAll('.trans-tgt-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const dIdx = parseInt(btn.getAttribute('data-decode-idx'), 10);
        state.activeDecodeStep = dIdx;
        const targetStep = state.currentStepId >= 11 ? state.currentStepId : 12;
        rebuildPipelineAndRender(state.inputSentence, targetStep);
      });
    });
  }

  function renderDecoderTimeStepBar(tm) {
    if (!tm) return '';
    return `
      <div class="decoder-timestep-bar">
        <div class="dts-info">
          <strong>⏱️ 解码时间步 t=${tm.decodeIdx + 1}/${tm.fullTargetSequence.length}：</strong>
          <span>
            前缀 <code>[${tm.decoderInputTokens.map(escapeHtml).join(', ')}]</code>
            → 对齐中文 <span class="highlight-cn-word">“${escapeHtml(tm.alignedSourceToken)}”</span>
            → 预测 <span class="highlight-en-word">"${escapeHtml(tm.currentTargetWord)}"</span>
          </span>
        </div>
        <div class="dts-btns">
          ${tm.fullTargetSequence
            .map(
              (w, idx) => `
              <button class="dts-pill-btn ${idx === tm.decodeIdx ? 'active' : ''}" data-dts-idx="${idx}">
                t=${idx + 1}: ${escapeHtml(w)}
              </button>
            `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderStepCanvas(step, containerEl) {
    const p = step.payload;
    const tm = p.translationMeta;
    const dimCols = ['d₀(偶)', 'd₁(奇)', 'd₂(偶)', 'd₃(奇)'];
    let html = '';

    const inspectorBanner = `
      <div class="cell-inspector-bar" id="live-cell-inspector">
        <span class="inspector-badge">🔍 算式透视镜</span>
        <span class="inspector-text" id="live-cell-inspector-text">
          鼠标悬停或点击下方任意数字格子，即可实时查看它的精确代数算式与来源。
        </span>
      </div>
    `;

    switch (step.visualType) {
      case 'tokenization': {
        html = `
          ${inspectorBanner}
          <div class="step-visual-grid">
            <div class="tensor-matrix-card">
              <div class="tensor-card-top">
                <div>
                  <h4 class="tensor-card-title">1. 中文源句切分与中英翻译目标映射</h4>
                  <p class="tensor-card-sub">将输入中文切分为离散词元 Token，并建立中英映射期望</p>
                </div>
                <span class="tensor-shape-pill">L = ${p.tokens.length}</span>
              </div>
              <div class="token-cards-flow">
                ${p.tokens
                  .map(
                    (tok, i) => `
                  <div class="token-chip-card" data-explain="${escapeHtml(`第 ${i} 个中文词元 (pos=${i})：'${tok}' → 源词表 ID = ${p.tokenIds[i]}，最终译为 '${p.targetEnWords[i]}'`)}">
                    <span class="token-pos-tag">pos = ${i}</span>
                    <span class="token-main-text">🇨🇳 "${escapeHtml(tok)}"</span>
                    <span class="token-arrow-down">↓ 查表 ID</span>
                    <span class="token-id-badge">ID: ${p.tokenIds[i]}</span>
                    <span class="token-en-target">🇬🇧 译: "${escapeHtml(p.targetEnWords[i])}"</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="tensor-matrix-card">
              <div class="tensor-card-top">
                <div>
                  <h4 class="tensor-card-title">2. 源语言词表行索引映射 (W_E Lookup)</h4>
                  <p class="tensor-card-sub">每个整数 ID 对应嵌入矩阵 W_E ∈ R^{V × d_model} 中的唯一一行</p>
                </div>
                <span class="tensor-shape-pill">IDs: (1, ${p.tokens.length})</span>
              </div>
              <div class="vocab-lookup-preview">
                ${p.tokens
                  .map(
                    (tok, i) => `
                  <div class="vocab-row-item">
                    <code class="vocab-id-code">Row #${p.tokenIds[i]}</code>
                    <span class="vocab-tok-name">中文 "${escapeHtml(tok)}"</span>
                    <span class="vocab-vec-hint">──► 提取连续向量 ──► 最终译为 <strong>"${escapeHtml(p.targetEnWords[i])}"</strong></span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;
        break;
      }

      case 'embedding': {
        const rawMat = renderMatrixHTML({
          title: '① 查表原始词嵌入 Lookup(ID, W_E)',
          subtitle: '直接从嵌入矩阵提取的初始向量',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.rawEmbeddings,
          rowLabels: p.tokens.map((t, i) => `${t}(${i})`),
          colLabels: dimCols,
          palette: 'cyan',
          digits: 2,
          minVal: -0.5,
          maxVal: 1.0,
          cellExplainFn: (r, c, v) => `原始词嵌入 W_E["${p.tokens[r]}"][${c}] = ${v.toFixed(2)}`
        });

        const scaledMat = renderMatrixHTML({
          title: `② 缩放后词嵌入 X_embed (× √d_model = ×2.0)`,
          subtitle: '放大语义幅值，避免被 [-1, 1] 位置编码淹没',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.scaledEmbeddings,
          rowLabels: p.tokens.map((t, i) => `${t}(${i})`),
          colLabels: dimCols,
          palette: 'emerald',
          digits: 2,
          minVal: -0.5,
          maxVal: 1.8,
          cellExplainFn: (r, c, v) =>
            `缩放计算：${p.rawEmbeddings[r][c].toFixed(2)} × √4 (2.0) = ${v.toFixed(2)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow two-col-flow">
            ${rawMat}
            <div class="operator-symbol-pill">× 2.0</div>
            ${scaledMat}
          </div>
        `;
        break;
      }

      case 'positional_encoding': {
        const embMat = renderMatrixHTML({
          title: '① 缩放词嵌入 X_embed',
          subtitle: '纯词义特征',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.scaledEmbeddings,
          rowLabels: p.tokens.map((t, i) => `${t}(${i})`),
          colLabels: dimCols,
          palette: 'cyan',
          digits: 2,
          cellExplainFn: (r, c, v) => `词 "${p.tokens[r]}" 第 ${c} 维语义值 = ${v.toFixed(2)}`
        });

        const peMat = renderMatrixHTML({
          title: '② 正余弦位置编码 PE',
          subtitle: '偶维 sin / 奇维 cos',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.peDisplay,
          rowLabels: p.tokens.map((t, i) => `pos=${i}`),
          colLabels: ['0(sin)', '1(cos)', '2(sin)', '3(cos)'],
          palette: 'amber',
          digits: 2,
          minVal: -1,
          maxVal: 1,
          cellExplainFn: (r, c, v) => {
            const pairIdx = Math.floor(c / 2);
            const denom = Math.pow(10000, (2 * pairIdx) / 4);
            const fnName = c % 2 === 0 ? 'sin' : 'cos';
            return `PE(pos=${r}, dim=${c}) = ${fnName}(${r} / ${denom}) = ${fnName}(${(r / denom).toFixed(2)} rad) ≈ ${v.toFixed(2)}`;
          }
        });

        const sumMat = renderMatrixHTML({
          title: '③ 编码器输入 X = X_embed + PE',
          subtitle: '词义与位置刻度叠加完成',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.xInput,
          rowLabels: p.tokens.map((t, i) => `${t}(${i})`),
          colLabels: dimCols,
          palette: 'emerald',
          digits: 2,
          minVal: -0.5,
          maxVal: 2.5,
          cellExplainFn: (r, c, v) =>
            `叠加推导：${p.scaledEmbeddings[r][c].toFixed(2)} + ${p.peDisplay[r][c].toFixed(2)} = ${v.toFixed(2)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow compact-grid-flow">
            ${embMat}
            ${peMat}
            ${sumMat}
          </div>
          <div class="wave-visualizer-card">
            <div class="wave-card-header">
              <span>🌊 波长几何递增：秒针(i=0, 分母=1) vs 时针(i=1, 分母=100)</span>
              <span class="wave-highlight-note">pos=1("喜欢"): PE = [0.84, 0.54, 0.01, 1.00]</span>
            </div>
            <svg viewBox="0 0 680 82" width="100%" height="82" class="pe-wave-svg">
              <path d="M 30 44 Q 75 8, 120 44 T 210 44 T 300 44 T 390 44 T 480 44 T 570 44 T 650 44"
                    fill="none" stroke="#1E40AF" stroke-width="2" />
              <path d="M 30 18 C 220 18, 420 24, 650 38"
                    fill="none" stroke="#B45309" stroke-width="2.2" stroke-dasharray="5 3" />
              <circle cx="120" cy="18" r="4.5" fill="#B45309" />
              <circle cx="120" cy="26" r="4.5" fill="#1E40AF" />
              <text x="132" y="30" fill="var(--text-primary)" font-size="10" font-family="var(--font-mono)">pos=1 ("喜欢"): sin(1)=0.84, cos(0.01)=1.00</text>
              <text x="470" y="74" fill="#1E40AF" font-size="9.5">─── i=0 高频正弦波</text>
              <text x="230" y="74" fill="#B45309" font-size="9.5">- - - i=1 低频余弦波</text>
            </svg>
          </div>
        `;
        break;
      }

      case 'qkv_projection': {
        const qMat = renderMatrixHTML({
          title: 'Query 查询 Q (Head 1)',
          subtitle: '寻找者：想在句中打听什么线索',
          shapeText: `(${p.tokens.length}, 2)`,
          matrix: p.Q_h1,
          rowLabels: p.tokens,
          colLabels: ['q₀', 'q₁'],
          palette: 'cyan',
          cellExplainFn: (r, c, v) => `词 "${p.tokens[r]}" Query 分量 Q[${r},${c}] = ${v.toFixed(2)}`
        });
        const kMat = renderMatrixHTML({
          title: 'Key 键矩阵 K (Head 1)',
          subtitle: '特征标签：供 Query 做内积匹配',
          shapeText: `(${p.tokens.length}, 2)`,
          matrix: p.K_h1,
          rowLabels: p.tokens,
          colLabels: ['k₀', 'k₁'],
          palette: 'amber',
          cellExplainFn: (r, c, v) => `词 "${p.tokens[r]}" Key 分量 K[${r},${c}] = ${v.toFixed(2)}`
        });
        const vMat = renderMatrixHTML({
          title: 'Value 值矩阵 V (Head 1)',
          subtitle: '真实干货：匹配后被加权抽取',
          shapeText: `(${p.tokens.length}, 2)`,
          matrix: p.V_h1,
          rowLabels: p.tokens,
          colLabels: ['v₀', 'v₁'],
          palette: 'emerald',
          minVal: 0,
          maxVal: 10,
          cellExplainFn: (r, c, v) => `词 "${p.tokens[r]}" Value 分量 V[${r},${c}] = ${v.toFixed(2)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow compact-grid-flow">
            ${qMat}
            ${kMat}
            ${vMat}
          </div>
          <div class="subspace-split-banner">
            <strong>💡 多头子空间拆分：</strong>
            <code>d_model = 4</code> 拆分为 <code>h = 2</code> 个并行头，每头维度 <code>d_k = d_v = 2</code>。
          </div>
        `;
        break;
      }

      case 'scaled_dot_product': {
        const docLabels = p.tokens.slice(0, 2);
        const qMat = renderMatrixHTML({
          title: '① 查询矩阵 Q',
          subtitle: '第0行“我”，第1行“喜欢”',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_Q,
          rowLabels: docLabels,
          colLabels: ['q₀', 'q₁'],
          palette: 'cyan',
          cellExplainFn: (r, c, v) => `Q[${r},${c}] (${docLabels[r]}) = ${v.toFixed(2)}`
        });

        const ktMat = renderMatrixHTML({
          title: '② 转置键矩阵 K^T',
          subtitle: '转置以便点积运算',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_K,
          rowLabels: ['k₀', 'k₁'],
          colLabels: docLabels,
          palette: 'amber',
          cellExplainFn: (r, c, v) => `K^T[${r},${c}] (${docLabels[c]}) = ${v.toFixed(2)}`
        });

        const rawMat = renderMatrixHTML({
          title: '③ 原始点积 S = Q × K^T',
          subtitle: '两两词间内积相似度',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_Raw,
          rowLabels: docLabels,
          colLabels: docLabels,
          palette: 'purple',
          cellExplainFn: (r, c, v) =>
            `点积 S[${r},${c}] = (${p.doc2x2_Q[r][0]}×${p.doc2x2_K[c][0]}) + (${p.doc2x2_Q[r][1]}×${p.doc2x2_K[c][1]}) = ${v.toFixed(2)}`
        });

        const scaledMat = renderMatrixHTML({
          title: `④ 缩放得分 S / √2 (÷1.414)`,
          subtitle: '方差拉回 1，防 Softmax 饱和',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_Scaled,
          rowLabels: docLabels,
          colLabels: docLabels,
          palette: 'emerald',
          digits: 3,
          cellExplainFn: (r, c, v) =>
            `缩放计算：${p.doc2x2_Raw[r][c].toFixed(1)} ÷ √2 (1.414) = ${v.toFixed(3)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow matrix-2x2-grid">
            ${qMat}
            ${ktMat}
            ${rawMat}
            ${scaledMat}
          </div>
          <div class="variance-interactive-box">
            <div class="var-box-header">
              <strong>🧪 为什么必须除以 √d_k？</strong>
              <span class="var-badge">防 Softmax 梯度消失</span>
            </div>
            <p class="var-box-desc">
              正常除以 <code>√2</code> 时，“喜欢”行得分为 <code>[0.0, 1.414]</code>，Softmax 分布为健康的 <strong>[20%, 80%]</strong>；
              若不缩放直接放大 10 倍，Softmax 会瞬间坍缩为 <strong>[0%, 100%]</strong> 的梯度死亡区！
            </p>
          </div>
        `;
        break;
      }

      case 'attention_softmax': {
        const docLabels = p.tokens.slice(0, 2);
        const scaledMat = renderMatrixHTML({
          title: '① 缩放得分 QK^T / √2',
          subtitle: 'Softmax 指数前输入',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_Scaled,
          rowLabels: docLabels,
          colLabels: docLabels,
          palette: 'cyan',
          digits: 3,
          cellExplainFn: (r, c, v) => `得分 ${v.toFixed(3)}，自然指数 e^${v.toFixed(3)} ≈ ${Math.exp(v).toFixed(3)}`
        });

        const attnMat2x2 = renderMatrixHTML({
          title: '② Softmax 注意力权重 A (2×2算例)',
          subtitle: '每行权重加和严格 = 1.00',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_Attn,
          rowLabels: docLabels,
          colLabels: docLabels,
          palette: 'purple',
          digits: 2,
          minVal: 0,
          maxVal: 1,
          cellExplainFn: (r, c, v) => {
            const rowExps = p.doc2x2_Scaled[r].map(x => Math.exp(x));
            const sumExp = rowExps.reduce((a, b) => a + b, 0);
            return `Softmax：${rowExps[c].toFixed(3)} / ${sumExp.toFixed(3)} ≈ ${(v * 100).toFixed(0)}%`;
          }
        });

        const fullAttnMat = renderMatrixHTML({
          title: `③ 全句 ${p.tokens.length}×${p.tokens.length} 自注意力热力图`,
          subtitle: '颜色越亮关注度越高',
          shapeText: `(${p.tokens.length}, ${p.tokens.length})`,
          matrix: p.attnWeights_h1,
          rowLabels: p.tokens,
          colLabels: p.tokens,
          palette: 'emerald',
          digits: 2,
          minVal: 0,
          maxVal: 1,
          cellExplainFn: (r, c, v) => `词 "${p.tokens[r]}" 将 ${(v * 100).toFixed(0)}% 注意力分配给 "${p.tokens[c]}"`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow compact-grid-flow">
            ${scaledMat}
            ${attnMat2x2}
            ${fullAttnMat}
          </div>
        `;
        break;
      }

      case 'mha_concat': {
        const docLabels = p.tokens.slice(0, 2);
        const aMat = renderMatrixHTML({
          title: '① 注意力权重 A',
          subtitle: '67%/33% 与 20%/80%',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_Attn,
          rowLabels: docLabels,
          colLabels: docLabels,
          palette: 'purple',
          minVal: 0,
          maxVal: 1,
          cellExplainFn: (r, c, v) => `权重 A[${r},${c}] = ${(v * 100).toFixed(0)}%`
        });

        const vMat = renderMatrixHTML({
          title: '② 值矩阵 V',
          subtitle: '真实语义干货',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_V,
          rowLabels: docLabels,
          colLabels: ['v₀', 'v₁'],
          palette: 'emerald',
          minVal: 0,
          maxVal: 10,
          cellExplainFn: (r, c, v) => `Value V[${r},${c}] = ${v.toFixed(1)}`
        });

        const avMat = renderMatrixHTML({
          title: '③ 加权聚合 A × V',
          subtitle: '融合上下文新特征',
          shapeText: '(2, 2)',
          matrix: p.doc2x2_Out,
          rowLabels: docLabels,
          colLabels: ['out₀', 'out₁'],
          palette: 'cyan',
          minVal: 0,
          maxVal: 9,
          cellExplainFn: (r, c, v) =>
            `${p.doc2x2_Attn[r][0]}×${p.doc2x2_V[0][c]} + ${p.doc2x2_Attn[r][1]}×${p.doc2x2_V[1][c]} = ${v.toFixed(2)}`
        });

        const mhaFusionMat = renderMatrixHTML({
          title: '④ 多头拼接 Concat(head₁, head₂) × W^O 融合输出',
          subtitle: '复现文档 3.3 节：[1.2, 0.4, 0.1, 2.5] × W^O = [1.25, 1.65, 1.90, 2.70]',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.mhaOutput,
          rowLabels: p.tokens,
          colLabels: dimCols,
          palette: 'amber',
          minVal: 0,
          maxVal: 3,
          cellExplainFn: (r, c, v) =>
            r === 0
              ? `文档 3.3 节：Concat [1.2, 0.4, 0.1, 2.5] × W^O 列${c} = ${v.toFixed(2)}`
              : `多头融合输出 MHA_Out[${r},${c}] = ${v.toFixed(2)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow compact-grid-flow">
            ${aMat}
            ${vMat}
            ${avMat}
          </div>
          <div style="margin-top: 10px;">
            ${mhaFusionMat}
          </div>
        `;
        break;
      }

      case 'layer_norm': {
        const d0 = p.lnDetails[0];
        const inMat = renderMatrixHTML({
          title: '① 残差相加 x = X + Sublayer',
          subtitle: '词0波动剧烈 [2, 6, 4, 12]',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.residualAdded,
          rowLabels: p.tokens,
          colLabels: dimCols,
          palette: 'amber',
          minVal: 0,
          maxVal: 12,
          cellExplainFn: (r, c, v) =>
            `x[${r},${c}] = ${v.toFixed(2)} (均值 μ=${p.lnDetails[r].mean}, 标准差 σ=${p.lnDetails[r].std})`
        });

        const normMat = renderMatrixHTML({
          title: '② 标准化 (x - μ) / σ',
          subtitle: `零均值单位方差 (μ=${d0.mean}, σ=${d0.std})`,
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.lnDetails.map(d => d.normalized),
          rowLabels: p.tokens,
          colLabels: dimCols,
          palette: 'cyan',
          digits: 3,
          minVal: -1.5,
          maxVal: 1.8,
          cellExplainFn: (r, c, v) =>
            `(${p.residualAdded[r][c]} - ${p.lnDetails[r].mean}) / ${p.lnDetails[r].std} = ${v.toFixed(3)}`
        });

        const outMat = renderMatrixHTML({
          title: '③ 仿射变换 γ·x̂ + β (γ=2, β=1)',
          subtitle: '文档 4.3 节：[-1.138, 1.0, -0.070, 4.208]',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.lnOutput,
          rowLabels: p.tokens,
          colLabels: dimCols,
          palette: 'emerald',
          digits: 3,
          minVal: -1.5,
          maxVal: 4.5,
          cellExplainFn: (r, c, v) =>
            `2.0 × (${p.lnDetails[r].normalized[c].toFixed(3)}) + 1.0 = ${v.toFixed(3)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow compact-grid-flow">
            ${inMat}
            ${normMat}
            ${outMat}
          </div>
        `;
        break;
      }

      case 'ffn': {
        const inMat = renderMatrixHTML({
          title: '① FFN 输入 x',
          subtitle: '文档 5.3 节：[1.0, -2.0]',
          shapeText: `(${p.tokens.length}, 2)`,
          matrix: p.ffnInput2D,
          rowLabels: p.tokens,
          colLabels: ['d₀', 'd₁'],
          palette: 'cyan',
          cellExplainFn: (r, c, v) => `FFN 输入 x[${r},${c}] = ${v.toFixed(2)}`
        });

        const lin1Mat = renderMatrixHTML({
          title: '② 升维 z = xW₁ + b₁ (2→4)',
          subtitle: '出现负值 -4.0',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.ffnLinear1,
          rowLabels: p.tokens,
          colLabels: ['h₀', 'h₁(负)', 'h₂', 'h₃'],
          palette: 'amber',
          minVal: -4,
          maxVal: 3.5,
          cellExplainFn: (r, c, v) =>
            `${p.ffnInput2D[r][0]}×${p.W1[0][c]} + (${p.ffnInput2D[r][1]})×${p.W1[1][c]} + ${p.b1[c]} = ${v.toFixed(2)}`
        });

        const reluMat = renderMatrixHTML({
          title: '③ ReLU 截断 max(0, z)',
          subtitle: '负数强行归零过滤噪声！',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.ffnRelu,
          rowLabels: p.tokens,
          colLabels: ['h₀', 'h₁(归零)', 'h₂', 'h₃'],
          palette: 'rose',
          minVal: 0,
          maxVal: 3.5,
          cellExplainFn: (r, c, v) =>
            `max(0, ${p.ffnLinear1[r][c].toFixed(2)}) = ${v.toFixed(2)} ${p.ffnLinear1[r][c] < 0 ? '(负数已归零!)' : ''}`
        });

        const outMat = renderMatrixHTML({
          title: '④ 降维输出 (4→2)',
          subtitle: '文档 5.3 节：[3.0, -2.0]',
          shapeText: `(${p.tokens.length}, 2)`,
          matrix: p.ffnOut2D,
          rowLabels: p.tokens,
          colLabels: ['d₀', 'd₁'],
          palette: 'emerald',
          minVal: -2.5,
          maxVal: 3.5,
          cellExplainFn: (r, c, v) => `ReLU向量 × W₂ 列${c} = ${v.toFixed(2)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow matrix-2x2-grid">
            ${inMat}
            ${lin1Mat}
            ${reluMat}
            ${outMat}
          </div>
        `;
        break;
      }

      case 'encoder_output': {
        const xMat = renderMatrixHTML({
          title: '编码器初始中文输入 X',
          subtitle: '仅含孤立词义与位置编码',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.xInput,
          rowLabels: p.tokens,
          colLabels: dimCols,
          palette: 'cyan'
        });

        const hMat = renderMatrixHTML({
          title: '编码器顶层记忆矩阵 H_enc (N=6)',
          subtitle: '融合全句语法语义，送给右侧解码器',
          shapeText: `(${p.tokens.length}, 4)`,
          matrix: p.H_enc,
          rowLabels: p.tokens.map((t, i) => `${t}→${tm.targetEnWords[i]}`),
          colLabels: dimCols,
          palette: 'emerald',
          cellExplainFn: (r, c, v) => `中文 "${p.tokens[r]}" 编码记忆 H_enc[${r},${c}] = ${v.toFixed(2)}`
        });

        html = `
          ${inspectorBanner}
          <div class="matrix-operator-flow two-col-flow">
            ${xMat}
            <div class="operator-symbol-pill">Enc×6</div>
            ${hMat}
          </div>
        `;
        break;
      }

      case 'causal_mask': {
        const rawMat = renderMatrixHTML({
          title: '① 原始得分 QK^T / √d_k',
          subtitle: '未加掩码前能偷看未来词',
          shapeText: '(3, 3)',
          matrix: p.decRawScores,
          rowLabels: p.targetTokens,
          colLabels: p.targetTokens,
          palette: 'cyan',
          cellExplainFn: (r, c, v) =>
            `[${p.targetTokens[r]} → ${p.targetTokens[c]}] = ${v.toFixed(1)} ${c > r ? '(⚠️ 偷看未来!)' : ''}`
        });

        const maskMat = renderMatrixHTML({
          title: '② 因果掩码 M_causal',
          subtitle: '上三角填入负无穷 -∞',
          shapeText: '(3, 3)',
          matrix: p.causalMask,
          rowLabels: p.targetTokens,
          colLabels: p.targetTokens,
          palette: 'rose',
          cellExplainFn: (r, c) =>
            c > r ? `M[${r},${c}] = -∞ (物理屏蔽未来词 "${p.targetTokens[c]}")` : `M[${r},${c}] = 0 (允许可见)`
        });

        const attnMat = renderMatrixHTML({
          title: '③ Softmax 因果权重',
          subtitle: '未来位置 e^{-∞} 严格归零',
          shapeText: '(3, 3)',
          matrix: p.decCausalAttn,
          rowLabels: p.targetTokens,
          colLabels: p.targetTokens,
          palette: 'emerald',
          minVal: 0,
          maxVal: 1,
          cellExplainFn: (r, c, v) =>
            c > r ? `Softmax(-∞) = 0.00 (未来信息被切断)` : `合法因果权重 ${(v * 100).toFixed(0)}%`
        });

        html = `
          ${renderDecoderTimeStepBar(tm)}
          ${inspectorBanner}
          <div class="matrix-operator-flow compact-grid-flow">
            ${rawMat}
            ${maskMat}
            ${attnMat}
          </div>
        `;
        break;
      }

      case 'cross_attention': {
        const crossMat = renderMatrixHTML({
          title: `① 中英交叉注意力 A_cross`,
          subtitle: `聚焦中文“${tm.alignedSourceToken}”以预测 "${tm.currentTargetWord}"`,
          shapeText: `(3, ${p.tokens.length})`,
          matrix: p.crossAttnWeights,
          rowLabels: p.targetTokens.map((t, idx) => `Dec${idx}:${t}`),
          colLabels: p.tokens.map((t, idx) => `${t}(${tm.targetEnWords[idx]})`),
          palette: 'purple',
          minVal: 0,
          maxVal: 1,
          cellExplainFn: (r, c, v) =>
            `英文 "${p.targetTokens[r]}" 向中文 “${p.tokens[c]}” 分配了 ${(v * 100).toFixed(0)}% 注意力`
        });

        const outMat = renderMatrixHTML({
          title: '② 交叉注意力聚合 A_cross × V_enc',
          subtitle: `已提取中文“${tm.alignedSourceToken}”特征送往输出层`,
          shapeText: '(3, 4)',
          matrix: p.crossAttnOutput,
          rowLabels: p.targetTokens,
          colLabels: dimCols,
          palette: 'emerald',
          cellExplainFn: (r, c, v) => `解码位置 "${p.targetTokens[r]}" 聚合后第 ${c} 维 = ${v.toFixed(2)}`
        });

        html = `
          ${renderDecoderTimeStepBar(tm)}
          ${inspectorBanner}
          <div class="matrix-operator-flow two-col-flow">
            ${crossMat}
            <div class="operator-symbol-pill">× V_enc</div>
            ${outMat}
          </div>
        `;
        break;
      }

      case 'linear_logits': {
        const logitMat = renderMatrixHTML({
          title: `英文词表 Logits (翻译“${tm.alignedSourceToken}” → "${tm.currentTargetWord}")`,
          subtitle: '复现文档 4.1 节数值：z = [2.0, 1.0, 0.1]',
          shapeText: '(1, V=3)',
          matrix: [p.outputLogits],
          rowLabels: [`译“${tm.alignedSourceToken}”`],
          colLabels: p.candidateLabels,
          palette: 'amber',
          minVal: 0,
          maxVal: 2.5,
          cellExplainFn: (r, c, v) => `英文候选 "${p.candidateLabels[c]}" 得分 z_${c} = ${v.toFixed(1)}`
        });

        html = `
          ${renderDecoderTimeStepBar(tm)}
          ${inspectorBanner}
          <div class="step-visual-grid">
            ${logitMat}
            <div class="logits-bars-card">
              <h4>📊 候选英文词原始打分 (Raw Logits) — 目标中文：“${escapeHtml(tm.alignedSourceToken)}”</h4>
              <div class="prob-bars-list">
                ${p.candidateLabels
                  .map(
                    (label, idx) => `
                  <div class="prob-bar-row ${idx === 0 ? 'winner-row' : ''}">
                    <span class="prob-word-label">${idx === 0 ? '🎯 ' : ''}${escapeHtml(label)}</span>
                    <div class="prob-track">
                      <div class="prob-fill ${idx === 0 ? 'fill-emerald' : 'fill-amber'}" style="width: ${(p.outputLogits[idx] / 2.5) * 100}%"></div>
                    </div>
                    <code class="prob-val-code">z = ${p.outputLogits[idx].toFixed(1)}</code>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;
        break;
      }

      case 'softmax_output': {
        const T = state.temperature || 1.0;
        const scaledLogits = p.outputLogits.map(z => z / T);
        const exps = scaledLogits.map(z => Math.exp(z));
        const sumExp = exps.reduce((a, b) => a + b, 0);
        const probs = exps.map(e => e / sumExp);

        const hasNextDecodeStep = tm.decodeIdx < tm.fullTargetSequence.length - 1;
        const nextEnWord = hasNextDecodeStep ? tm.fullTargetSequence[tm.decodeIdx + 1] : null;

        html = `
          ${renderDecoderTimeStepBar(tm)}
          ${inspectorBanner}
          <div class="output-generator-stage">
            <div class="tensor-matrix-card">
              <div class="tensor-card-top">
                <div>
                  <h4 class="tensor-card-title">
                    Softmax 概率分布 — 中文“${escapeHtml(tm.alignedSourceToken)}” ──► 英文 "${escapeHtml(tm.currentTargetWord)}"
                  </h4>
                  <p class="tensor-card-sub">
                    T=1.0 时：e^2.0≈7.39, e^1.0≈2.72, e^0.1≈1.11，总和 11.22 → 65.8% / 24.2% / 10.0%
                  </p>
                </div>
                <span class="tensor-shape-pill">Σ P = 100%</span>
              </div>

              <div class="bilingual-result-showcase">
                <div class="bi-col">
                  <span class="bi-label">🇨🇳 中文源句</span>
                  <div class="bi-words-row">
                    ${tm.sourceTokens
                      .map(
                        (tok, idx) =>
                          `<span class="bi-word-chip ${idx === tm.alignedSourceIdx && tm.decodeIdx < tm.sourceTokens.length ? 'bi-active-src' : ''}">${escapeHtml(tok)}</span>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="bi-mid-arrow">══►</div>
                <div class="bi-col">
                  <span class="bi-label">🇬🇧 英文译文</span>
                  <div class="bi-words-row">
                    ${tm.fullTargetSequence
                      .map((enW, idx) => {
                        const cls =
                          idx === tm.decodeIdx
                            ? 'bi-active-tgt'
                            : idx < tm.decodeIdx
                            ? 'bi-done-tgt'
                            : 'bi-pending-tgt';
                        return `<span class="bi-word-chip ${cls}">${escapeHtml(enW)}</span>`;
                      })
                      .join('')}
                  </div>
                </div>
              </div>

              <div class="temp-control-bar">
                <label for="temp-slider">
                  🔥 <strong>采样温度 T = <span id="temp-val-label">${T.toFixed(1)}</span></strong>
                  <small>（T 越小越确定，T=1.0 为文档标准值）</small>
                </label>
                <input type="range" id="temp-slider" min="0.2" max="2.5" step="0.1" value="${T}" />
              </div>

              <div class="prob-bars-list" id="dynamic-prob-bars">
                ${p.candidateLabels
                  .map((label, idx) => {
                    const pct = (probs[idx] * 100).toFixed(1);
                    const isWinner = idx === 0;
                    return `
                    <div class="prob-bar-row ${isWinner ? 'winner-row' : ''}">
                      <span class="prob-word-label">${isWinner ? '🏆 ' : ''}${escapeHtml(label)}</span>
                      <div class="prob-track">
                        <div class="prob-fill ${isWinner ? 'fill-emerald' : 'fill-purple'}" style="width: ${pct}%"></div>
                      </div>
                      <code class="prob-val-code">
                        e=${exps[idx].toFixed(2)} → <strong>${pct}%</strong>
                      </code>
                    </div>
                  `;
                  })
                  .join('')}
              </div>

              <div class="autoregressive-decision-banner">
                <div class="decision-text">
                  🎯 <strong>当前决策 (t=${tm.decodeIdx + 1})：</strong>
                  以 <strong>${(probs[0] * 100).toFixed(1)}%</strong> 输出
                  <span class="winner-token-pill">"${escapeHtml(tm.currentTargetWord)}"</span>
                  · 完整译文：<strong>"${escapeHtml(tm.sourceTokens.join(' '))}" ──► "${escapeHtml(tm.targetEnWords.join(' '))}"</strong>
                </div>
                <div class="decision-actions">
                  ${
                    hasNextDecodeStep
                      ? `<button id="btn-next-decode-token" class="btn-primary-glow btn-sm">
                           ✨ 自回归下一步 (t=${tm.decodeIdx + 2}): 预测 "${escapeHtml(nextEnWord)}"
                         </button>`
                      : `<button id="btn-first-decode-token" class="btn-primary-glow btn-sm">
                           🔄 回到 t=1 查看首词 "${escapeHtml(tm.fullTargetSequence[0])}"
                         </button>`
                  }
                  <button id="btn-restart-journey" class="btn-secondary-action btn-sm">↺ 回到 Step 1</button>
                </div>
              </div>
            </div>
          </div>
        `;
        break;
      }
    }

    containerEl.innerHTML = html;

    // Bind cell hover / click inspection events
    const inspectorText = containerEl.querySelector('#live-cell-inspector-text');
    const inspectableEls = containerEl.querySelectorAll('[data-explain]');
    inspectableEls.forEach(el => {
      const updateInspector = () => {
        inspectableEls.forEach(c => c.classList.remove('cell-selected'));
        el.classList.add('cell-selected');
        if (inspectorText) {
          inspectorText.textContent = el.getAttribute('data-explain');
        }
      };
      el.addEventListener('mouseenter', updateInspector);
      el.addEventListener('click', updateInspector);
    });

    containerEl.querySelectorAll('[data-dts-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-dts-idx'), 10);
        state.activeDecodeStep = idx;
        rebuildPipelineAndRender(state.inputSentence, state.currentStepId);
      });
    });

    const tempSlider = containerEl.querySelector('#temp-slider');
    if (tempSlider) {
      tempSlider.addEventListener('input', e => {
        state.temperature = parseFloat(e.target.value) || 1.0;
        renderStepCanvas(step, containerEl);
      });
    }

    const btnNextDecode = containerEl.querySelector('#btn-next-decode-token');
    if (btnNextDecode && tm) {
      btnNextDecode.addEventListener('click', () => {
        state.activeDecodeStep = tm.decodeIdx + 1;
        rebuildPipelineAndRender(state.inputSentence, 14);
      });
    }

    const btnFirstDecode = containerEl.querySelector('#btn-first-decode-token');
    if (btnFirstDecode) {
      btnFirstDecode.addEventListener('click', () => {
        state.activeDecodeStep = 0;
        rebuildPipelineAndRender(state.inputSentence, 14);
      });
    }

    const btnRestart = containerEl.querySelector('#btn-restart-journey');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        goToStep(1);
      });
    }
  }

  function renderFormulaInspector(step, containerEl) {
    if (!containerEl || !step) return;

    const varsHtml = step.variables
      .map(
        v => `
        <tr>
          <td class="var-sym-cell"><span data-latex="${escapeHtml(v.sym)}"></span></td>
          <td class="var-val-cell"><code>${escapeHtml(v.val)}</code></td>
          <td class="var-desc-cell">${escapeHtml(v.desc)}</td>
        </tr>
      `
      )
      .join('');

    const walkthroughHtml = step.walkthrough
      .map(
        (line, idx) => `
        <div class="walkthrough-step-item">
          <span class="wt-num">${idx + 1}</span>
          <div class="wt-text">${escapeHtml(line)}</div>
        </div>
      `
      )
      .join('');

    containerEl.innerHTML = `
      <div class="inspector-pane-inner">
        <div class="inspector-section">
          <div class="inspector-sec-header">
            <span class="sec-icon">📐</span>
            <h4>核心数学公式 (Core Formula)</h4>
          </div>
          <div class="formula-display-box">
            <div class="formula-render-target" data-latex="${escapeHtml(step.formulaLatex)}"></div>
          </div>
        </div>

        <div class="inspector-section">
          <div class="inspector-sec-header">
            <span class="sec-icon">🧮</span>
            <h4>数值代入演变推导 (Walkthrough)</h4>
          </div>
          <div class="walkthrough-list">
            ${walkthroughHtml}
          </div>
        </div>

        <div class="inspector-section">
          <div class="inspector-sec-header">
            <span class="sec-icon">📖</span>
            <h4>符号与维度参数字典</h4>
          </div>
          <table class="var-dict-table">
            <thead>
              <tr>
                <th>符号</th>
                <th>当前取值</th>
                <th>物理意义</th>
              </tr>
            </thead>
            <tbody>
              ${varsHtml}
            </tbody>
          </table>
        </div>

        <div class="inspector-insight-box">
          <div class="insight-title">💡 架构师解析 (Why It Works)</div>
          <p class="insight-body">${escapeHtml(step.insight)}</p>
        </div>
      </div>
    `;

    if (window.katex) {
      const katexTargets = containerEl.querySelectorAll('[data-latex]');
      katexTargets.forEach(el => {
        const tex = el.getAttribute('data-latex') || '';
        const isDisplay = el.classList.contains('formula-render-target');
        try {
          window.katex.render(tex, el, {
            displayMode: isDisplay,
            throwOnError: false
          });
        } catch (err) {
          el.textContent = tex;
        }
      });
    } else {
      renderLatexInElement(containerEl);
    }
  }

  function renderStepScrubber(steps, activeStepId) {
    const scrubberEl = document.getElementById('step-scrubber-bar');
    if (!scrubberEl) return;

    scrubberEl.innerHTML = steps
      .map(s => {
        const isCurrent = s.stepId === activeStepId;
        const isPassed = s.stepId < activeStepId;
        const groupClass =
          s.stepId <= 3 ? 'grp-input' : s.stepId <= 10 ? 'grp-encoder' : 'grp-decoder';
        return `
          <button class="scrubber-step-btn ${groupClass} ${isCurrent ? 'active' : isPassed ? 'passed' : ''}"
                  data-step="${s.stepId}"
                  title="${escapeHtml(s.title)}">
            <span class="scrubber-num">${s.stepId}</span>
            <span class="scrubber-label">${escapeHtml(s.shortTitle)}</span>
          </button>
        `;
      })
      .join('');

    scrubberEl.querySelectorAll('.scrubber-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.getAttribute('data-step'), 10);
        goToStep(id);
      });
    });
  }

  function updateStudioStepView() {
    if (!state.pipeline) {
      state.pipeline = ns.MathEngine.buildSimulationPipeline(
        state.inputSentence,
        state.mode,
        state.normMode,
        state.activeDecodeStep
      );
    }
    const steps = state.pipeline.steps;
    const step = steps.find(s => s.stepId === state.currentStepId) || steps[0];

    renderTranslationBanner(state.pipeline.translationMeta, state.currentStepId);
    renderStepScrubber(steps, state.currentStepId);

    const topoHost = document.getElementById('topology-svg-host');
    ns.TopologyRenderer.renderTopologySVG(topoHost, state.currentStepId, state.normMode, targetStepId => {
      goToStep(targetStepId);
    });

    const stepPhaseBadge = document.getElementById('center-phase-badge');
    const stepTitleEl = document.getElementById('center-step-title');
    const stepShapeEl = document.getElementById('center-step-shape');
    const stepSummaryEl = document.getElementById('center-step-summary');
    const stepCounterBadge = document.getElementById('step-counter-badge');

    const prevBtn = document.getElementById('btn-prev-step');
    const nextBtn = document.getElementById('btn-next-step');
    const prevBtnBot = document.getElementById('btn-prev-step-bottom');
    const nextBtnBot = document.getElementById('btn-next-step-bottom');
    const bottomHint = document.getElementById('bottom-next-hint');

    if (stepPhaseBadge) stepPhaseBadge.textContent = step.phase;
    if (stepTitleEl) stepTitleEl.textContent = step.title;
    if (stepShapeEl) stepShapeEl.textContent = step.shapeSummary;
    if (stepSummaryEl) stepSummaryEl.textContent = step.summary;
    if (stepCounterBadge) stepCounterBadge.textContent = `${String(step.stepId).padStart(2, '0')} / 14`;

    const isFirst = state.currentStepId <= 1;
    const isLast = state.currentStepId >= 14;
    const nextStepTitle = isLast ? '回到第 1 步' : `Step ${state.currentStepId + 1}: ${steps[state.currentStepId].shortTitle}`;

    if (prevBtn) prevBtn.disabled = isFirst;
    if (prevBtnBot) prevBtnBot.disabled = isFirst;
    if (nextBtn) {
      nextBtn.textContent = isLast ? '↺ 重置循环' : '下一步 ▶';
      nextBtn.title = nextStepTitle;
    }
    if (nextBtnBot) {
      nextBtnBot.textContent = isLast ? '↺ 回到 Step 1' : `下一步 (${nextStepTitle}) ▶`;
    }
    if (bottomHint) {
      bottomHint.textContent = `当前 ${step.stepId}/14 · 快捷键：← 上一步 · → 下一步 · 空格 自动推演`;
    }

    const canvasHost = document.getElementById('center-matrix-stage');
    renderStepCanvas(step, canvasHost);
    if (canvasHost) canvasHost.scrollTop = 0;

    const inspectorHost = document.getElementById('right-formula-inspector');
    renderFormulaInspector(step, inspectorHost);
    if (inspectorHost) inspectorHost.scrollTop = 0;
  }

  function goToStep(stepId) {
    if (stepId < 1) stepId = 1;
    if (stepId > 14) stepId = 1;
    state.currentStepId = stepId;
    updateStudioStepView();
  }

  function toggleAutoPlay() {
    const autoBtn = document.getElementById('btn-auto-play');
    if (state.autoPlayTimer) {
      clearInterval(state.autoPlayTimer);
      state.autoPlayTimer = null;
      if (autoBtn) {
        autoBtn.classList.remove('is-playing');
        autoBtn.textContent = '⏯ 自动';
      }
    } else {
      if (autoBtn) {
        autoBtn.classList.add('is-playing');
        autoBtn.textContent = '⏸ 暂停';
      }
      state.autoPlayTimer = setInterval(() => {
        const next = state.currentStepId >= 14 ? 1 : state.currentStepId + 1;
        goToStep(next);
      }, state.autoPlaySpeedMs);
    }
  }

  function rebuildPipelineAndRender(newSentence, jumpToStepId = null) {
    if (typeof newSentence === 'string' && newSentence !== state.inputSentence) {
      state.inputSentence = newSentence;
      state.activeDecodeStep = null;
      const inputEl = document.getElementById('sentence-input');
      if (inputEl) inputEl.value = newSentence;
    }
    state.pipeline = ns.MathEngine.buildSimulationPipeline(
      state.inputSentence,
      state.mode,
      state.normMode,
      state.activeDecodeStep
    );
    if (jumpToStepId !== null) {
      state.currentStepId = jumpToStepId;
    }
    updateStudioStepView();
  }

  function switchMainView(viewName) {
    state.activeTab = viewName;
    const viewStudio = document.getElementById('view-studio');
    const viewPrinciples = document.getElementById('view-principles');
    const viewDerivations = document.getElementById('view-derivations');
    const viewHistory = document.getElementById('view-history');
    const viewCodex = document.getElementById('view-codex');

    document.body.classList.toggle('is-studio-active', viewName === 'studio');

    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });

    if (viewStudio) viewStudio.style.display = viewName === 'studio' ? 'flex' : 'none';
    if (viewPrinciples) {
      viewPrinciples.style.display = viewName === 'principles' ? 'block' : 'none';
      if (viewName === 'principles' && !viewPrinciples.hasAttribute('data-rendered') && ns.PrinciplesLab) {
        ns.PrinciplesLab.renderPrinciplesView(viewPrinciples);
        viewPrinciples.setAttribute('data-rendered', 'true');
      }
    }
    if (viewDerivations) {
      viewDerivations.style.display = viewName === 'derivations' ? 'block' : 'none';
      if (viewName === 'derivations' && !viewDerivations.hasAttribute('data-rendered') && ns.DerivationsLab) {
        ns.DerivationsLab.renderDerivationsView(viewDerivations);
        viewDerivations.setAttribute('data-rendered', 'true');
      }
    }
    if (viewHistory) {
      viewHistory.style.display = viewName === 'history' ? 'block' : 'none';
      if (viewName === 'history' && !viewHistory.hasAttribute('data-rendered')) {
        ns.HistoryArena.renderHistoryView(viewHistory);
        viewHistory.setAttribute('data-rendered', 'true');
      }
    }
    if (viewCodex) {
      viewCodex.style.display = viewName === 'codex' ? 'block' : 'none';
      if (viewName === 'codex' && !viewCodex.hasAttribute('data-rendered')) {
        ns.HistoryArena.renderCodexView(viewCodex);
        viewCodex.setAttribute('data-rendered', 'true');
      }
    }
  }
  ns.switchMainView = switchMainView;
  ns.jumpToStudioStep = function (stepId) {
    switchMainView('studio');
    goToStep(stepId || 1);
  };
  ns.openPrincipleChapter = function (chId) {
    switchMainView('principles');
    if (ns.PrinciplesLab && typeof ns.PrinciplesLab.selectChapter === 'function') {
      ns.PrinciplesLab.selectChapter(chId);
    }
  };
  ns.openDerivationTopic = function (topicId) {
    switchMainView('derivations');
    if (ns.DerivationsLab && typeof ns.DerivationsLab.selectTopic === 'function') {
      ns.DerivationsLab.selectTopic(topicId);
    }
  };

  function initApp() {
    document.body.classList.add('is-studio-active');

    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        switchMainView(btn.getAttribute('data-view'));
      });
    });

    const sentenceInput = document.getElementById('sentence-input');
    const btnRunSentence = document.getElementById('btn-run-sentence');
    if (btnRunSentence && sentenceInput) {
      btnRunSentence.addEventListener('click', () => {
        state.activeDecodeStep = null;
        rebuildPipelineAndRender(sentenceInput.value.trim() || '我 喜欢 猫', 1);
      });
      sentenceInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          state.activeDecodeStep = null;
          rebuildPipelineAndRender(sentenceInput.value.trim() || '我 喜欢 猫', 1);
        }
      });
    }

    const presetSelect = document.getElementById('preset-select');
    if (presetSelect) {
      presetSelect.addEventListener('change', e => {
        const [text, stepStr] = (e.target.value || '我 喜欢 猫|1').split('|');
        const targetStep = parseInt(stepStr || '1', 10);
        state.activeDecodeStep = null;
        state.inputSentence = text;
        if (sentenceInput) sentenceInput.value = text;
        rebuildPipelineAndRender(text, targetStep);
      });
    }

    const handlePrev = () => {
      if (state.currentStepId > 1) goToStep(state.currentStepId - 1);
    };
    const handleNext = () => {
      const next = state.currentStepId >= 14 ? 1 : state.currentStepId + 1;
      goToStep(next);
    };

    const btnPrev = document.getElementById('btn-prev-step');
    const btnNext = document.getElementById('btn-next-step');
    const btnPrevBot = document.getElementById('btn-prev-step-bottom');
    const btnNextBot = document.getElementById('btn-next-step-bottom');
    const btnAuto = document.getElementById('btn-auto-play');
    const btnReset = document.getElementById('btn-reset-step');

    if (btnPrev) btnPrev.addEventListener('click', handlePrev);
    if (btnPrevBot) btnPrevBot.addEventListener('click', handlePrev);
    if (btnNext) btnNext.addEventListener('click', handleNext);
    if (btnNextBot) btnNextBot.addEventListener('click', handleNext);
    if (btnAuto) btnAuto.addEventListener('click', toggleAutoPlay);
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        if (state.autoPlayTimer) toggleAutoPlay();
        goToStep(1);
      });
    }

    const btnToggleTopo = document.getElementById('btn-toggle-topology');
    const workbenchGrid = document.getElementById('workbench-grid');
    if (btnToggleTopo && workbenchGrid) {
      btnToggleTopo.addEventListener('click', () => {
        state.topologyCollapsed = !state.topologyCollapsed;
        workbenchGrid.classList.toggle('topology-collapsed', state.topologyCollapsed);
        btnToggleTopo.textContent = state.topologyCollapsed ? '◨ 展开拓扑' : '◧ 收起拓扑';
      });
    }

    const btnModeToggle = document.getElementById('btn-mode-toggle');
    if (btnModeToggle) {
      btnModeToggle.addEventListener('click', () => {
        state.mode = state.mode === 'toy' ? 'base' : 'toy';
        btnModeToggle.textContent =
          state.mode === 'toy' ? '🎯 Toy (d=4)' : '⚙️ Base (d=512)';
        rebuildPipelineAndRender(state.inputSentence, state.currentStepId);
      });
    }

    const btnNormToggle = document.getElementById('btn-norm-toggle');
    if (btnNormToggle) {
      btnNormToggle.addEventListener('click', () => {
        state.normMode = state.normMode === 'post_ln' ? 'pre_ln' : 'post_ln';
        btnNormToggle.textContent =
          state.normMode === 'post_ln' ? 'Post-LN' : 'Pre-LN';
        rebuildPipelineAndRender(state.inputSentence, state.currentStepId);
      });
    }

    const btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (btnThemeToggle) {
      btnThemeToggle.addEventListener('click', () => {
        const isDark = document.body.classList.toggle('theme-dark');
        btnThemeToggle.textContent = isDark ? '☀️ 暖白' : '🌙 深灰';
      });
    }

    window.addEventListener('keydown', e => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        return;
      }
      if (state.activeTab !== 'studio') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleAutoPlay();
      }
    });

    rebuildPipelineAndRender('我 喜欢 猫', 1);
  }

  document.addEventListener('DOMContentLoaded', initApp);
})(window.TransformerStudio);
