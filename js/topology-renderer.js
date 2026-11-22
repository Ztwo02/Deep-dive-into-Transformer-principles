/**
 * Transformer White-Box Studio - Interactive Dual-Tower SVG Topology Renderer
 * Optimized compact proportions so the entire 14-step dual-tower architecture
 * fits cleanly inside a single viewport height without vertical scrolling.
 */

window.TransformerStudio = window.TransformerStudio || {};

(function (ns) {
  'use strict';

  const TOPOLOGY_NODES = [
    // Encoder Tower (x = 92)
    { id: 'node_tokenize', stepId: 1, x: 92, y: 500, w: 148, h: 32, label: '1. 中文分词 Tokenize', sub: 'Tokens → IDs', tower: 'input', color: '#1E40AF' },
    { id: 'node_embedding', stepId: 2, x: 92, y: 452, w: 148, h: 32, label: '2. 词嵌入 × √d', sub: 'Input Embedding', tower: 'input', color: '#1E40AF' },
    { id: 'node_pe', stepId: 3, x: 92, y: 404, w: 148, h: 32, label: '3. 位置编码 + PE', sub: 'sin / cos 波形', tower: 'input', color: '#0F766E' },

    // Encoder Block N=6
    { id: 'node_mha_qkv', stepId: 4, x: 92, y: 342, w: 148, h: 32, label: '4. Q/K/V 投影分头', sub: 'Linear & Split', tower: 'encoder', color: '#1E40AF' },
    { id: 'node_scaled_dot', stepId: 5, x: 92, y: 296, w: 148, h: 32, label: '5. 缩放点积 QK^T/√d_k', sub: 'Dot-Product Score', tower: 'encoder', color: '#1E40AF' },
    { id: 'node_softmax_attn', stepId: 6, x: 92, y: 250, w: 148, h: 32, label: '6. Softmax 注意力 A', sub: 'Row Probability', tower: 'encoder', color: '#5B4B8A' },
    { id: 'node_mha_concat', stepId: 7, x: 92, y: 204, w: 148, h: 32, label: '7. 加权 V 与多头融合', sub: 'A·V → Concat·W^O', tower: 'encoder', color: '#15803D' },
    { id: 'node_add_norm_1', stepId: 8, x: 92, y: 158, w: 148, h: 32, label: '8. 残差与层归一化', sub: 'Add & LayerNorm', tower: 'encoder', color: '#B45309' },
    { id: 'node_ffn', stepId: 9, x: 92, y: 112, w: 148, h: 32, label: '9. 前馈网络 FFN', sub: 'W1 → ReLU → W2', tower: 'encoder', color: '#B91C1C' },
    { id: 'node_encoder_out', stepId: 10, x: 92, y: 58, w: 148, h: 34, label: '10. 中文上下文 H_enc', sub: 'Encoder 输出 (N=6)', tower: 'encoder', color: '#15803D' },

    // Decoder Tower (x = 278)
    { id: 'node_masked_mha', stepId: 11, x: 278, y: 312, w: 152, h: 40, label: '11. 因果掩码自注意', sub: 'Masked MHA (-∞)', tower: 'decoder', color: '#B91C1C' },
    { id: 'node_cross_attn', stepId: 12, x: 278, y: 222, w: 152, h: 42, label: '12. 中英交叉注意力', sub: 'Q_dec × K_enc, V_enc', tower: 'decoder', color: '#5B4B8A' },
    { id: 'node_linear_proj', stepId: 13, x: 278, y: 136, w: 152, h: 38, label: '13. Linear 词表打分', sub: 'Hidden → Logits', tower: 'output', color: '#B45309' },
    { id: 'node_softmax_out', stepId: 14, x: 278, y: 58, w: 152, h: 40, label: '14. Softmax 译文生成', sub: 'Argmax 自回归输出', tower: 'output', color: '#15803D' }
  ];

  const TOPOLOGY_EDGES = [
    { from: 'node_tokenize', to: 'node_embedding', activeAt: [1, 2] },
    { from: 'node_embedding', to: 'node_pe', activeAt: [2, 3] },
    { from: 'node_pe', to: 'node_mha_qkv', activeAt: [3, 4] },
    { from: 'node_mha_qkv', to: 'node_scaled_dot', activeAt: [4, 5] },
    { from: 'node_scaled_dot', to: 'node_softmax_attn', activeAt: [5, 6] },
    { from: 'node_softmax_attn', to: 'node_mha_concat', activeAt: [6, 7] },
    { from: 'node_mha_concat', to: 'node_add_norm_1', activeAt: [7, 8] },
    { from: 'node_add_norm_1', to: 'node_ffn', activeAt: [8, 9] },
    { from: 'node_ffn', to: 'node_encoder_out', activeAt: [9, 10] },
    { from: 'node_masked_mha', to: 'node_cross_attn', activeAt: [11, 12] },
    { from: 'node_cross_attn', to: 'node_linear_proj', activeAt: [12, 13] },
    { from: 'node_linear_proj', to: 'node_softmax_out', activeAt: [13, 14] }
  ];

  function getNodeById(id) {
    return TOPOLOGY_NODES.find(n => n.id === id);
  }

  function renderTopologySVG(containerEl, activeStepId, normMode, onSelectStep) {
    if (!containerEl) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    let edgesSvg = '';

    TOPOLOGY_EDGES.forEach(edge => {
      const n1 = getNodeById(edge.from);
      const n2 = getNodeById(edge.to);
      if (!n1 || !n2) return;
      const x1 = n1.x;
      const y1 = n1.y - n1.h / 2;
      const x2 = n2.x;
      const y2 = n2.y + n2.h / 2;
      const isCurrent = edge.activeAt.includes(activeStepId);
      const isPassed = Math.max(...edge.activeAt) < activeStepId;
      const stroke = isCurrent ? '#1E40AF' : isPassed ? '#15803D' : 'var(--border-strong)';
      const width = isCurrent ? 2.2 : 1.3;
      const dash = isCurrent ? '4 3' : 'none';
      const animClass = isCurrent ? 'topo-edge-flow' : '';

      edgesSvg += `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
              stroke="${stroke}" stroke-width="${width}"
              stroke-dasharray="${dash}" class="${animClass}"
              marker-end="url(#${isCurrent ? 'arrow-active' : 'arrow-muted'})" />
      `;
    });

    // Residual Bypass Curve
    const res1Active = activeStepId === 8;
    const res1Color = res1Active ? '#B45309' : activeStepId > 8 ? '#15803D' : 'var(--border-strong)';
    edgesSvg += `
      <path d="M 92 384 L 11 384 L 11 158 L 18 158"
            fill="none" stroke="${res1Color}" stroke-width="${res1Active ? 2.2 : 1.2}"
            stroke-dasharray="${res1Active ? '5 3' : '3 3'}"
            class="${res1Active ? 'topo-edge-flow' : ''}" />
      <text x="15" y="275" fill="${res1Color}" font-size="8.5" font-family="var(--font-mono)"
            transform="rotate(-90, 15, 275)" text-anchor="middle">
        ${normMode === 'pre_ln' ? 'Pre-LN 恒等残差高速路' : '残差短路跳跃 (+x)'}
      </text>
    `;

    // Cross-Attention Bridge: H_enc -> Cross-Attention
    const bridgeActive = activeStepId === 10 || activeStepId === 12;
    const bridgePassed = activeStepId > 12;
    const bridgeColor = bridgeActive ? '#5B4B8A' : bridgePassed ? '#15803D' : 'var(--border-strong)';
    edgesSvg += `
      <path d="M 166 58 C 190 58, 182 222, 202 222"
            fill="none" stroke="${bridgeColor}" stroke-width="${bridgeActive ? 2.5 : 1.5}"
            stroke-dasharray="${bridgeActive ? '6 3' : '4 3'}"
            class="${bridgeActive ? 'topo-edge-flow' : ''}"
            marker-end="url(#${bridgeActive ? 'arrow-purple' : 'arrow-muted'})" />
      <rect x="163" y="128" width="52" height="24" rx="4" fill="var(--bg-elevated)" stroke="${bridgeColor}" stroke-width="1" />
      <text x="189" y="139" fill="${bridgeColor}" font-size="8" font-weight="700" text-anchor="middle" font-family="var(--font-mono)">K, V</text>
      <text x="189" y="148" fill="var(--text-muted)" font-size="7" text-anchor="middle">记忆注入</text>
    `;

    // Autoregressive loop from Step 14 down to Decoder bottom
    const loopActive = activeStepId === 14 || activeStepId === 11;
    const loopColor = loopActive ? '#15803D' : 'var(--border-strong)';
    edgesSvg += `
      <path d="M 354 58 L 364 58 L 364 396 L 278 396 L 278 332"
            fill="none" stroke="${loopColor}" stroke-width="${loopActive ? 2.0 : 1.1}"
            stroke-dasharray="4 3"
            class="${loopActive ? 'topo-edge-flow' : ''}" />
      <text x="360" y="232" fill="${loopColor}" font-size="8" font-family="var(--font-mono)"
            transform="rotate(90, 360, 232)" text-anchor="middle">
        自回归循环 (Shifted Right)
      </text>
    `;

    // Target input label box at bottom of Decoder
    edgesSvg += `
      <rect x="210" y="396" width="136" height="32" rx="6" fill="var(--bg-surface)" stroke="var(--border-subtle)" stroke-dasharray="3 2" />
      <text x="278" y="410" fill="var(--text-secondary)" font-size="9" font-weight="600" text-anchor="middle">目标英文前缀 (右移)</text>
      <text x="278" y="422" fill="var(--text-muted)" font-size="8" font-family="var(--font-mono)" text-anchor="middle">&lt;BOS&gt; I like ...</text>
    `;

    const encoderFrameActive = activeStepId >= 4 && activeStepId <= 10;
    const decoderFrameActive = activeStepId >= 11 && activeStepId <= 12;

    const framesSvg = `
      <rect x="6" y="34" width="168" height="334" rx="9"
            fill="${encoderFrameActive ? 'rgba(30, 64, 175, 0.03)' : 'rgba(24, 24, 27, 0.015)'}"
            stroke="${encoderFrameActive ? 'rgba(30, 64, 175, 0.42)' : 'var(--border-subtle)'}"
            stroke-width="1.2" stroke-dasharray="5 3" />
      <text x="16" y="26" fill="#1E40AF" font-size="9" font-weight="700" font-family="var(--font-mono)">
        ENCODER × 6 (中文编码)
      </text>

      <rect x="194" y="182" width="166" height="174" rx="9"
            fill="${decoderFrameActive ? 'rgba(91, 75, 138, 0.03)' : 'rgba(24, 24, 27, 0.015)'}"
            stroke="${decoderFrameActive ? 'rgba(91, 75, 138, 0.42)' : 'var(--border-subtle)'}"
            stroke-width="1.2" stroke-dasharray="5 3" />
      <text x="202" y="175" fill="#5B4B8A" font-size="9" font-weight="700" font-family="var(--font-mono)">
        DECODER × 6 (英文生成)
      </text>
    `;

    let nodesSvg = '';
    TOPOLOGY_NODES.forEach(node => {
      const isCurrent = node.stepId === activeStepId;
      const isPassed = node.stepId < activeStepId;
      const rx = node.x - node.w / 2;
      const ry = node.y - node.h / 2;

      const fill = isCurrent
        ? 'var(--node-active-bg)'
        : isPassed
        ? 'var(--node-passed-bg)'
        : 'var(--bg-elevated)';
      const stroke = isCurrent
        ? node.color
        : isPassed
        ? 'rgba(21, 128, 61, 0.45)'
        : 'var(--border-strong)';
      const strokeWidth = isCurrent ? 2.0 : 1.1;

      nodesSvg += `
        <g class="topo-node-group ${isCurrent ? 'is-active' : ''}"
           data-step-id="${node.stepId}"
           style="cursor: pointer;">
          ${
            isCurrent
              ? `<rect x="${rx - 3}" y="${ry - 3}" width="${node.w + 6}" height="${node.h + 6}" rx="9"
                       fill="none" stroke="${node.color}" stroke-width="1.3" opacity="0.45" class="topo-pulse-ring" />`
              : ''
          }
          <rect x="${rx}" y="${ry}" width="${node.w}" height="${node.h}" rx="6"
                fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />
          <circle cx="${rx + 10}" cy="${node.y}" r="3.8"
                  fill="${isCurrent ? node.color : isPassed ? '#15803D' : 'var(--text-muted)'}" />
          <text x="${rx + 19}" y="${node.y - 2}"
                fill="${isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)'}"
                font-size="9.6" font-weight="${isCurrent ? '700' : '600'}">
            ${node.label}
          </text>
          <text x="${rx + 19}" y="${node.y + 9}"
                fill="var(--text-muted)" font-size="7.8" font-family="var(--font-mono)">
            ${node.sub}
          </text>
        </g>
      `;
    });

    containerEl.innerHTML = `
      <svg viewBox="0 0 374 528" preserveAspectRatio="xMidYMid meet" class="topology-svg" xmlns="${svgNS}">
        <defs>
          <marker id="arrow-active" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1E40AF" />
          </marker>
          <marker id="arrow-purple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#5B4B8A" />
          </marker>
          <marker id="arrow-muted" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#78716C" />
          </marker>
        </defs>
        ${framesSvg}
        ${edgesSvg}
        ${nodesSvg}
      </svg>
    `;

    containerEl.querySelectorAll('.topo-node-group').forEach(g => {
      g.addEventListener('click', () => {
        const sId = parseInt(g.getAttribute('data-step-id'), 10);
        if (sId && typeof onSelectStep === 'function') {
          onSelectStep(sId);
        }
      });
    });
  }

  ns.TopologyRenderer = {
    TOPOLOGY_NODES,
    renderTopologySVG
  };
})(window.TransformerStudio);
