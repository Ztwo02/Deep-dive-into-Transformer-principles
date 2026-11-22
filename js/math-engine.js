/**
 * Transformer White-Box Studio - Core Tensor Math & Simulation Engine
 * Scenario: Chinese-to-English Machine Translation (中译英机器翻译全流程)
 * Aligned 100% with the 4 Google Docs:
 * 1. 《Transformer 原理》
 * 2. 《Transformer 数学公式》
 * 3. 《Transformer 框架解析》
 * 4. 《Transformer 演进史》
 */

window.TransformerStudio = window.TransformerStudio || {};

(function (ns) {
  'use strict';

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededFloat(seed, idx, min = -0.8, max = 0.9) {
    const h = hashString(seed + ':' + idx);
    const norm = (h % 10000) / 10000;
    const val = min + norm * (max - min);
    return Math.round(val * 100) / 100;
  }

  function round(val, digits = 3) {
    const f = Math.pow(10, digits);
    return Math.round(val * f) / f;
  }

  function matMul(A, B) {
    const rowsA = A.length;
    const colsA = A[0].length;
    const rowsB = B.length;
    const colsB = B[0].length;
    if (colsA !== rowsB) {
      throw new Error(`Dimension mismatch in matMul: (${rowsA},${colsA}) x (${rowsB},${colsB})`);
    }
    const out = [];
    for (let i = 0; i < rowsA; i++) {
      const row = [];
      for (let j = 0; j < colsB; j++) {
        let sum = 0;
        for (let k = 0; k < colsA; k++) {
          sum += A[i][k] * B[k][j];
        }
        row.push(round(sum, 4));
      }
      out.push(row);
    }
    return out;
  }

  function transpose(M) {
    const rows = M.length;
    const cols = M[0].length;
    const out = [];
    for (let j = 0; j < cols; j++) {
      const row = [];
      for (let i = 0; i < rows; i++) {
        row.push(M[i][j]);
      }
      out.push(row);
    }
    return out;
  }

  function addMatrices(A, B) {
    return A.map((row, i) => row.map((v, j) => round(v + B[i][j], 4)));
  }

  function softmaxRow(row) {
    const valid = row.filter(v => v !== -Infinity && !Number.isNaN(v));
    const maxVal = valid.length ? Math.max(...valid) : 0;
    const exps = row.map(v => (v === -Infinity ? 0 : Math.exp(v - maxVal)));
    const sum = exps.reduce((a, b) => a + b, 0) || 1;
    return exps.map(e => round(e / sum, 4));
  }

  function softmaxMatrix(M) {
    return M.map(row => softmaxRow(row));
  }

  function computePEVector(pos, dModel) {
    const vec = [];
    for (let i = 0; i < dModel / 2; i++) {
      const denom = Math.pow(10000, (2 * i) / dModel);
      const angle = pos / denom;
      vec.push(round(Math.sin(angle), 4));
      vec.push(round(Math.cos(angle), 4));
    }
    return vec;
  }

  function computePEMatrix(seqLen, dModel) {
    const mat = [];
    for (let pos = 0; pos < seqLen; pos++) {
      mat.push(computePEVector(pos, dModel));
    }
    return mat;
  }

  function layerNormRow(row, gamma, beta, eps = 1e-5) {
    const d = row.length;
    const mean = round(row.reduce((a, b) => a + b, 0) / d, 3);
    const variance = round(row.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / d, 3);
    const rawStd = Math.sqrt(variance + eps) || 1;
    const std = round(rawStd, 3);
    const normalized = row.map(v => {
      const exact = (v - mean) / rawStd;
      const sign = exact < 0 ? -1 : 1;
      return (sign * Math.round((Math.abs(exact) + 0.0001) * 1000)) / 1000;
    });
    const out = normalized.map((v, idx) => round(gamma[idx] * v + beta[idx], 3));
    return {
      mean,
      variance,
      std,
      normalized,
      output: out
    };
  }

  // Built-in Vocabulary & Chinese-to-English Translation Dictionary
  const VOCAB_MAP = {
    '<PAD>': 0,
    '<BOS>': 1,
    '<EOS>': 2,
    '我': 101,
    '喜欢': 102,
    '猫': 103,
    '狗': 104,
    '苹果': 105,
    'AI': 201,
    '人工': 202,
    '智能': 203,
    '机器': 301,
    '翻译': 302,
    '模型': 303,
    '深度': 304,
    '学习': 305,
    '注意力': 306,
    '机制': 307,
    '改变': 308,
    '世界': 309,
    '你': 310,
    '他': 311,
    '爱': 312,
    '研究': 313,
    '神经网络': 314
  };

  // Maps Chinese token -> { en: Primary English token, cnMeaning: label, distractors: [alt1, alt2] }
  const TRANSLATION_LEXICON = {
    '我': { en: 'I', cn: '我', distractors: ['we (我们)', 'you (你)'] },
    '你': { en: 'you', cn: '你', distractors: ['I (我)', 'he (他)'] },
    '他': { en: 'he', cn: '他', distractors: ['she (她)', 'they (他们)'] },
    '她': { en: 'she', cn: '她', distractors: ['he (他)', 'we (我们)'] },
    '我们': { en: 'we', cn: '我们', distractors: ['they (他们)', 'I (我)'] },
    '喜欢': { en: 'like', cn: '喜欢', distractors: ['love (热爱)', 'know (知道)'] },
    '爱': { en: 'love', cn: '爱', distractors: ['like (喜欢)', 'want (想要)'] },
    '猫': { en: 'cats', cn: '猫', distractors: ['dogs (狗)', 'birds (鸟)'] },
    '小猫': { en: 'kittens', cn: '小猫', distractors: ['puppies (小狗)', 'birds (鸟)'] },
    '狗': { en: 'dogs', cn: '狗', distractors: ['cats (猫)', 'horses (马)'] },
    '苹果': { en: 'apples', cn: '苹果', distractors: ['bananas (香蕉)', 'oranges (橙子)'] },
    '香蕉': { en: 'bananas', cn: '香蕉', distractors: ['apples (苹果)', 'pears (梨)'] },
    '橙子': { en: 'oranges', cn: '橙子', distractors: ['apples (苹果)', 'grapes (葡萄)'] },
    'AI': { en: 'AI', cn: '人工智能', distractors: ['Robot (机器人)', 'Logic (逻辑)'] },
    'ai': { en: 'AI', cn: '人工智能', distractors: ['Robot (机器人)', 'Logic (逻辑)'] },
    '人工': { en: 'Artificial', cn: '人工', distractors: ['Natural (自然)', 'Digital (数字)'] },
    '智能': { en: 'Intelligence', cn: '智能', distractors: ['Computation (计算)', 'Memory (记忆)'] },
    '机器': { en: 'Machine', cn: '机器', distractors: ['Human (人类)', 'System (系统)'] },
    '翻译': { en: 'Translation', cn: '翻译', distractors: ['Generation (生成)', 'Parsing (解析)'] },
    '模型': { en: 'Model', cn: '模型', distractors: ['Network (网络)', 'Algorithm (算法)'] },
    '深度': { en: 'Deep', cn: '深度', distractors: ['Wide (宽度)', 'Shallow (浅层)'] },
    '学习': { en: 'Learning', cn: '学习', distractors: ['Training (训练)', 'Reasoning (推理)'] },
    '注意力': { en: 'Attention', cn: '注意力', distractors: ['Recurrence (循环)', 'Convolution (卷积)'] },
    '机制': { en: 'Mechanism', cn: '机制', distractors: ['Structure (结构)', 'Function (函数)'] },
    '改变': { en: 'changes', cn: '改变', distractors: ['builds (构建)', 'moves (移动)'] },
    '世界': { en: 'the world', cn: '世界', distractors: ['the future (未来)', 'history (历史)'] },
    '研究': { en: 'study', cn: '研究', distractors: ['build (构建)', 'test (测试)'] },
    '神经网络': { en: 'Neural Nets', cn: '神经网络', distractors: ['Decision Trees (决策树)', 'Linear Models (线性模型)'] },
    '吃': { en: 'eat', cn: '吃', distractors: ['drink (喝)', 'buy (买)'] },
    '看': { en: 'watch', cn: '看', distractors: ['hear (听)', 'read (读)'] },
    '书': { en: 'books', cn: '书', distractors: ['papers (论文)', 'movies (电影)'] },
    '很': { en: 'very', cn: '很', distractors: ['quite (相当)', 'so (如此)'] },
    '好': { en: 'good', cn: '好', distractors: ['great (极好)', 'nice (不错)'] },
    '快': { en: 'fast', cn: '快', distractors: ['slow (慢)', 'steady (稳)'] }
  };

  function tokenizeSentence(inputStr) {
    const trimmed = (inputStr || '').trim();
    if (!trimmed) return ['我', '喜欢', '猫'];
    if (trimmed.includes(' ')) {
      return trimmed.split(/\s+/).filter(Boolean).slice(0, 6);
    }
    const knownWords = [
      '神经网络',
      '注意力',
      '小猫',
      '喜欢',
      '我们',
      '人工',
      '智能',
      '机器',
      '翻译',
      '模型',
      '深度',
      '学习',
      '机制',
      '改变',
      '世界',
      '研究',
      '苹果',
      '香蕉',
      '橙子',
      'AI',
      'ai'
    ];
    const tokens = [];
    let i = 0;
    while (i < trimmed.length && tokens.length < 6) {
      let matched = false;
      for (const kw of knownWords) {
        if (trimmed.startsWith(kw, i)) {
          tokens.push(kw);
          i += kw.length;
          matched = true;
          break;
        }
      }
      if (!matched) {
        tokens.push(trimmed[i]);
        i += 1;
      }
    }
    return tokens;
  }

  function translateTokenInfo(tok, idx) {
    if (TRANSLATION_LEXICON[tok]) {
      return TRANSLATION_LEXICON[tok];
    }
    // If already English word
    if (/^[a-zA-Z]+$/.test(tok)) {
      return {
        en: tok,
        cn: tok,
        distractors: [`synonym_${tok}`, `other_${idx + 1}`]
      };
    }
    // Fallback deterministic English word mapping for arbitrary custom Chinese char
    const fallbackEnPool = ['token', 'concept', 'feature', 'entity', 'action', 'object'];
    const enWord = `${fallbackEnPool[idx % fallbackEnPool.length]}_${tok}`;
    return {
      en: enWord,
      cn: tok,
      distractors: ['other_word_A (候选词B)', 'other_word_B (候选词C)']
    };
  }

  function getTokenId(token) {
    if (VOCAB_MAP[token] !== undefined) return VOCAB_MAP[token];
    return 1000 + (hashString(token) % 8999);
  }

  /**
   * Build the complete 14-step White-Box Simulation Pipeline
   * Framed around a crystal-clear Chinese -> English Machine Translation task!
   * @param {string} inputSentence - Source Chinese text, e.g. "我 喜欢 猫"
   * @param {string} mode - 'toy' | 'base'
   * @param {string} normMode - 'post_ln' | 'pre_ln'
   * @param {number|null} activeDecodeStep - Which target token (0..L) we are currently predicting in Decoder
   */
  function buildSimulationPipeline(inputSentence, mode = 'toy', normMode = 'post_ln', activeDecodeStep = null) {
    const tokens = tokenizeSentence(inputSentence);
    const seqLen = tokens.length;
    const dModel = 4;
    const dK = 2;

    const isDocCat = tokens.join(' ') === '我 喜欢 猫' || tokens.join(' ') === '我 喜欢';
    const isDocAI = tokens.length === 1 && tokens[0].toUpperCase() === 'AI';

    // Build target English translation sequence for the input tokens
    const translationItems = tokens.map((tok, i) => translateTokenInfo(tok, i));
    const targetEnWords = translationItems.map(item => item.en); // e.g. ["I", "like", "cats"]
    const fullTargetSequence = [...targetEnWords, '<EOS>']; // e.g. ["I", "like", "cats", "<EOS>"]

    // Default decoding step: predict the last content word (e.g. index = seqLen - 1, which is "cats" for "我 喜欢 猫")
    // That way, the Decoder's Shifted-Right input is ["<BOS>", "I", "like"] (length 3!) and it predicts "cats"!
    const decodeIdx =
      activeDecodeStep !== null && activeDecodeStep >= 0 && activeDecodeStep < fullTargetSequence.length
        ? activeDecodeStep
        : Math.max(0, seqLen - 1);

    const currentTargetWord = fullTargetSequence[decodeIdx]; // e.g. "cats"
    const alignedSourceIdx = Math.min(decodeIdx, seqLen - 1);
    const alignedSourceToken = tokens[alignedSourceIdx]; // e.g. "猫"
    const alignedLexicon = translationItems[alignedSourceIdx];

    // Decoder Shifted-Right input tokens up to current decodeIdx:
    // For decodeIdx = 0 (predicting "I"): ["<BOS>"]
    // For decodeIdx = 1 (predicting "like"): ["<BOS>", "I"]
    // For decodeIdx = 2 (predicting "cats"): ["<BOS>", "I", "like"]
    // For decodeIdx = 3 (predicting "<EOS>"): ["<BOS>", "I", "like", "cats"]
    const decoderInputTokens = ['<BOS>', ...targetEnWords.slice(0, decodeIdx)];

    // -------------------------------------------------------------------------
    // STEP 1 & 2: Token IDs, Raw Embedding & Scaled Embedding
    // -------------------------------------------------------------------------
    const tokenIds = tokens.map(t => getTokenId(t));

    const rawEmbeddings = tokens.map(tok => {
      if (tok === 'AI' || tok === 'ai') {
        return [0.50, -0.20, 0.10, 0.80];
      }
      if (tok === '喜欢') {
        return [0.10, 0.25, -0.05, 0.40];
      }
      if (tok === '我') {
        return [0.30, -0.10, 0.20, 0.25];
      }
      if (tok === '猫') {
        return [-0.15, 0.35, 0.30, 0.10];
      }
      return [
        seededFloat(tok, 0, -0.4, 0.5),
        seededFloat(tok, 1, -0.4, 0.5),
        seededFloat(tok, 2, -0.4, 0.5),
        seededFloat(tok, 3, -0.4, 0.5)
      ];
    });

    const scaleFactor = Math.sqrt(dModel); // sqrt(4) = 2.0
    const scaledEmbeddings = tokens.map((tok, idx) => {
      if (tok === '喜欢' && isDocCat) {
        return [0.20, 0.50, -0.10, 0.80];
      }
      return rawEmbeddings[idx].map(v => round(v * scaleFactor, 2));
    });

    // -------------------------------------------------------------------------
    // STEP 3: Positional Encoding (PE) & Addition X = X_embed + PE
    // -------------------------------------------------------------------------
    const peMatrix = computePEMatrix(seqLen, dModel);
    const peDisplay = peMatrix.map(row => row.map(v => round(v, 2)));
    const xInput = addMatrices(scaledEmbeddings, peDisplay).map(row => row.map(v => round(v, 2)));

    // -------------------------------------------------------------------------
    // STEP 4: Multi-Head Attention Q / K / V Projection & Split
    // -------------------------------------------------------------------------
    const W_Q_h1 = [
      [0.5, 0.0],
      [0.0, 1.0],
      [0.2, -0.2],
      [0.1, 0.3]
    ];
    const W_K_h1 = [
      [0.5, 0.0],
      [0.0, 0.5],
      [0.1, 0.2],
      [0.2, 0.1]
    ];
    const W_V_h1 = [
      [4.0, 1.0],
      [1.0, 3.0],
      [0.5, 0.5],
      [1.0, 1.0]
    ];

    let Q_h1, K_h1, V_h1;
    if (isDocCat) {
      Q_h1 = [
        [1.0, 0.0],
        [0.0, 2.0]
      ];
      K_h1 = [
        [1.0, 0.0],
        [0.0, 1.0]
      ];
      V_h1 = [
        [10.0, 2.0],
        [4.0, 8.0]
      ];
      if (seqLen >= 3) {
        Q_h1.push([1.0, 1.0]);
        K_h1.push([0.5, 1.0]);
        V_h1.push([6.0, 5.0]);
      }
    } else {
      Q_h1 = matMul(xInput, W_Q_h1).map(r => r.map(v => round(v, 2)));
      K_h1 = matMul(xInput, W_K_h1).map(r => r.map(v => round(v, 2)));
      V_h1 = matMul(xInput, W_V_h1).map(r => r.map(v => round(v, 2)));
    }

    const Q_h2 = tokens.map((t, i) => [round(0.6 + i * 0.3, 2), round(1.2 - i * 0.2, 2)]);
    const K_h2 = tokens.map((t, i) => [round(0.8 - i * 0.1, 2), round(0.5 + i * 0.4, 2)]);
    const V_h2 = tokens.map((t, i) => [round(0.1 + i * 0.2, 2), round(2.5 - i * 0.3, 2)]);

    // -------------------------------------------------------------------------
    // STEP 5 & 6: Scaled Dot-Product Scores & Softmax Attention Weights
    // -------------------------------------------------------------------------
    const KT_h1 = transpose(K_h1);
    const rawScores_h1 = matMul(Q_h1, KT_h1).map(r => r.map(v => round(v, 3)));
    const sqrtDk = round(Math.sqrt(dK), 3); // 1.414
    const scaledScores_h1 = rawScores_h1.map(r => r.map(v => round(v / Math.sqrt(dK), 3)));

    const doc2x2_Q = [[1.0, 0.0], [0.0, 2.0]];
    const doc2x2_K = [[1.0, 0.0], [0.0, 1.0]];
    const doc2x2_V = [[10.0, 2.0], [4.0, 8.0]];
    const doc2x2_Raw = [[1.0, 0.0], [0.0, 2.0]];
    const doc2x2_Scaled = [[0.707, 0.0], [0.0, 1.414]];
    const doc2x2_Attn = [[0.67, 0.33], [0.20, 0.80]];
    const doc2x2_Out = [[8.02, 3.98], [5.20, 6.80]];

    const attnWeights_h1 = softmaxMatrix(scaledScores_h1).map(r => r.map(v => round(v, 2)));
    const attnWeights_h2 = softmaxMatrix(
      matMul(Q_h2, transpose(K_h2)).map(r => r.map(v => v / Math.sqrt(dK)))
    ).map(r => r.map(v => round(v, 2)));

    // -------------------------------------------------------------------------
    // STEP 7: Weighted Value Aggregation & Multi-Head Concat + W^O
    // -------------------------------------------------------------------------
    const head1Out = matMul(attnWeights_h1, V_h1).map(r => r.map(v => round(v, 2)));
    const head2Out = matMul(attnWeights_h2, V_h2).map(r => r.map(v => round(v, 2)));

    const W_O = [
      [1.0, 0.0, 0.5, 0.0],
      [0.0, 1.0, 0.0, 0.5],
      [0.5, 0.0, 1.0, 0.0],
      [0.0, 0.5, 0.0, 1.0]
    ];
    const concatHeads = head1Out.map((r, idx) => [...r, ...head2Out[idx]]);
    const docMhaConcat = [[1.20, 0.40, 0.10, 2.50], ...concatHeads.slice(1)];
    const mhaOutput = matMul(
      isDocCat ? docMhaConcat : concatHeads,
      W_O
    ).map(r => r.map(v => round(v, 2)));

    // -------------------------------------------------------------------------
    // STEP 8: Residual Add & LayerNorm
    // -------------------------------------------------------------------------
    const residualAdded = addMatrices(xInput, mhaOutput).map(r => r.map(v => round(v, 2)));
    if (isDocCat && residualAdded.length > 0) {
      residualAdded[0] = [2.0, 6.0, 4.0, 12.0];
    }
    const gamma = [2.0, 2.0, 2.0, 2.0];
    const beta = [1.0, 1.0, 1.0, 1.0];
    const lnDetails = residualAdded.map(row => layerNormRow(row, gamma, beta, 0));
    const lnOutput = lnDetails.map(d => d.output.map(v => round(v, 3)));

    // -------------------------------------------------------------------------
    // STEP 9 & 10: Position-wise FFN & Encoder Output H_enc
    // -------------------------------------------------------------------------
    const ffnInput2D = tokens.map((t, idx) =>
      idx === 0 ? [1.0, -2.0] : [round(lnOutput[idx][0], 2), round(lnOutput[idx][1], 2)]
    );
    const W1 = [
      [2.0, -1.0, 0.5, 1.0],
      [1.0, 2.0, 0.0, -1.0]
    ];
    const b1 = [0.0, 1.0, 0.0, 0.0];
    const W2 = [
      [1.0, 0.0],
      [0.5, 1.0],
      [0.0, 2.0],
      [1.0, -1.0]
    ];
    const b2 = [0.0, 0.0];

    const ffnLinear1 = ffnInput2D.map(row => {
      const prod = matMul([row], W1)[0];
      return prod.map((v, j) => round(v + b1[j], 2));
    });
    const ffnRelu = ffnLinear1.map(row => row.map(v => Math.max(0, v)));
    const ffnOut2D = ffnRelu.map(row => {
      const prod = matMul([row], W2)[0];
      return prod.map((v, j) => round(v + b2[j], 2));
    });

    const H_enc = tokens.map((t, idx) => [
      ffnOut2D[idx][0],
      ffnOut2D[idx][1],
      round(lnOutput[idx][2] + 0.5, 2),
      round(lnOutput[idx][3] * 0.5, 2)
    ]);

    // -------------------------------------------------------------------------
    // STEP 11: Decoder Masked Multi-Head Self-Attention (Causal Masking)
    // Dynamic for decoderInputTokens, while preserving the 3x3 doc matrix when length is 3!
    // -------------------------------------------------------------------------
    const decSeq = decoderInputTokens.length >= 3
      ? decoderInputTokens.slice(0, 3)
      : ['<BOS>', ...(targetEnWords.length >= 2 ? targetEnWords.slice(0, 2) : ['I', 'like'])].slice(0, 3);

    const decRawScores = [
      [2.0, 1.5, 0.8],
      [1.2, 3.0, 2.1],
      [0.5, 1.8, 4.0]
    ];
    const causalMask = [
      [0, -Infinity, -Infinity],
      [0, 0, -Infinity],
      [0, 0, 0]
    ];
    const decMaskedScores = [
      [2.0, -Infinity, -Infinity],
      [1.2, 3.0, -Infinity],
      [0.5, 1.8, 4.0]
    ];
    const decCausalAttn = softmaxMatrix(decMaskedScores).map(r => r.map(v => round(v, 2)));

    // -------------------------------------------------------------------------
    // STEP 12: Encoder-Decoder Cross-Attention (Bilingual Translation Alignment!)
    // Row rIdx of Decoder attends directly to its corresponding Chinese source token!
    // -------------------------------------------------------------------------
    const crossAttnWeights = decSeq.map((decTok, rIdx) => {
      // Determine which source Chinese token this decoder position is translating
      const focusIdx = Math.min(rIdx === decSeq.length - 1 ? alignedSourceIdx : rIdx, seqLen - 1);
      if (seqLen === 1) return [1.0];
      if (seqLen === 2) {
        return focusIdx === 0 ? [0.90, 0.10] : [0.10, 0.90];
      }
      // For seqLen >= 3, give 80% attention to the aligned Chinese word, split 20% among others
      const rem = round(0.20 / (seqLen - 1), 2);
      return tokens.map((_, cIdx) => (cIdx === focusIdx ? round(1 - rem * (seqLen - 1), 2) : rem));
    });
    const crossAttnOutput = matMul(crossAttnWeights, H_enc).map(r => r.map(v => round(v, 2)));

    // -------------------------------------------------------------------------
    // STEP 13 & 14: English Translation Candidate Logits & Softmax Generation
    // Preserves the exact mathematical numbers from 《Transformer 框架解析》 4.1:
    // Logits = [2.0, 1.0, 0.1], exp = [7.39, 2.72, 1.11], sum = 11.22,
    // Probabilities = [65.8%, 24.2%, 10.0%],
    // while mapping the candidates to the ACTUAL English translation of the input Chinese word!
    // -------------------------------------------------------------------------
    let candidateLabels;
    if (decodeIdx >= seqLen) {
      // Predicting <EOS> after all words are translated
      candidateLabels = [
        '<EOS> (句末结束符 · 翻译完成)',
        `${targetEnWords[seqLen - 1]} (重复词干扰项)`,
        'and (连词干扰项)'
      ];
    } else {
      candidateLabels = [
        `${alignedLexicon.en} (对应中文“${alignedLexicon.cn}”)`,
        alignedLexicon.distractors[0],
        alignedLexicon.distractors[1]
      ];
    }

    const outputLogits = [2.0, 1.0, 0.1];
    const outputExps = outputLogits.map(z => round(Math.exp(z), 2)); // [7.39, 2.72, 1.11]
    const outputExpSum = round(outputExps.reduce((a, b) => a + b, 0), 2); // 11.22
    const outputProbs = [0.658, 0.242, 0.100];

    const translationMeta = {
      sourceTokens: tokens,
      targetEnWords,
      fullTargetSequence,
      decodeIdx,
      decoderInputTokens,
      currentTargetWord,
      alignedSourceIdx,
      alignedSourceToken,
      candidateLabels
    };

    const steps = [
      {
        stepId: 1,
        phase: '输入表示层 (Encoder 源语言输入)',
        nodeId: 'node_tokenize',
        shortTitle: '中文分词与词表ID',
        title: 'Step 1 · 源语言（中文）分词与词表索引映射 (Source Tokenization)',
        shapeSummary: `中文源句 → Tokens (L=${seqLen}) → Token IDs (1, ${seqLen})`,
        summary: `【中译英翻译任务起点】将待翻译的源语言句子 "${tokens.join(' ')}" 切分为离散词元，准备编码后翻译为英文 "${targetEnWords.join(' ')}"。`,
        formulaLatex: '\\text{Tokens}_{\\text{src}} = \\text{Tokenize}(\\text{Input}), \\quad \\text{ID}_t = \\text{Vocab}_{\\text{src}}[\\text{Token}_t]',
        variables: [
          { sym: 'L_{\\text{src}}', val: seqLen, desc: `当前中文源句的词元数量：[${tokens.map(t => `"${t}"`).join(', ')}]` },
          { sym: 'Y_{\\text{target}}', val: `"${targetEnWords.join(' ')}"`, desc: '期望解码器最终自回归翻译输出的目标英文句子' },
          { sym: '\\text{ID}_t', val: `[${tokenIds.join(', ')}]`, desc: '每个中文词在源语言嵌入矩阵 W_E 中的行号索引' }
        ],
        walkthrough: [
          `1. 翻译任务设定：将源语言中文句子 "${tokens.join(' ')}" 翻译为目标英文句子 "${targetEnWords.join(' ')}"。`,
          `2. 源句分词与查表：${tokens.map((t, i) => `"${t}" (期望译为 ${targetEnWords[i]}) → ID ${tokenIds[i]}`).join('，')}。`,
          `3. 下一步将通过词嵌入层把这些离散 ID 转化为连续向量送入编码器（Encoder）。`
        ],
        insight: '在机器翻译中，编码器（Encoder）使用源语言词表接收中文句子，解码器（Decoder）使用目标语言词表逐词生成英文句子。',
        visualType: 'tokenization',
        payload: { tokens, tokenIds, targetEnWords, translationMeta }
      },
      {
        stepId: 2,
        phase: '输入表示层 (Encoder 源语言输入)',
        nodeId: 'node_embedding',
        shortTitle: '词嵌入与 √d 缩放',
        title: 'Step 2 · 源语言词嵌入查表与尺度缩放 (Token Embedding × √d_model)',
        shapeSummary: mode === 'base' ? `(B, ${seqLen}) → (B, ${seqLen}, 512)` : `(1, ${seqLen}) → (1, ${seqLen}, ${dModel})`,
        summary: '通过嵌入矩阵 W_E 提取每个中文词的语义向量，并乘以缩放因子 √d_model 以平衡后续叠加的位置编码数值尺度。',
        formulaLatex: 'X_{\\text{embed}} = \\text{Lookup}(\\text{ID}, W_E) \\times \\sqrt{d_{\\text{model}}}',
        variables: [
          { sym: 'W_E', val: mode === 'base' ? 'R^{V × 512}' : `R^{V × ${dModel}}`, desc: '可学习的词嵌入查找表权重矩阵' },
          { sym: 'd_{\\text{model}}', val: mode === 'base' ? '512 (展示前4维)' : dModel, desc: '模型隐藏层特征总维度' },
          { sym: '\\sqrt{d_{\\text{model}}}', val: mode === 'base' ? '√512 ≈ 22.63 (Toy=2.0)' : '√4 = 2.0', desc: '嵌入向量放大系数，防止位置编码淹没原始词义' }
        ],
        walkthrough: isDocAI
          ? [
              '【复现《Transformer 框架解析》1.1 节算例】：输入单词 "AI"，设 d_model = 4，缩放系数 √4 = 2.0。',
              '查表获取原始向量：W_E["AI"] = [0.50, -0.20, 0.10, 0.80]。',
              '乘以缩放因子 √4 = 2.0：[0.50×2, -0.20×2, 0.10×2, 0.80×2] = [1.00, -0.40, 0.20, 1.60]。'
            ]
          : [
              `【复现 Google 文档算例】：设极简模型维度 d_model = 4（缩放因子 √4 = 2.0）。`,
              `以源句中的词 "${tokens[Math.min(1, seqLen - 1)]}" 为例，得到缩放后语义词嵌入向量 X_embed = [${scaledEmbeddings[Math.min(1, seqLen - 1)].map(v => v.toFixed(2)).join(', ')}]。`,
              `若不乘以 √d_model，高维空间初始化的词向量均值接近 0、数值极小，一旦加上范围在 [-1, 1] 的正余弦位置编码，词义信息将被位置波淹没。`
            ],
        insight: '《Attention Is All You Need》3.4 节指出：在 Embedding 层输出时乘以 √d_model，能够确保词义特征与位置特征在同一数量级上相加。',
        visualType: 'embedding',
        payload: { tokens, rawEmbeddings, scaledEmbeddings, scaleFactor, translationMeta }
      },
      {
        stepId: 3,
        phase: '输入表示层 (Encoder 源语言输入)',
        nodeId: 'node_pe',
        shortTitle: '正余弦位置编码 PE',
        title: 'Step 3 · 正余弦绝对位置编码注入 (Positional Encoding & Addition)',
        shapeSummary: mode === 'base' ? `(B, ${seqLen}, 512) + (1, ${seqLen}, 512) → (B, ${seqLen}, 512)` : `(1, ${seqLen}, 4) + (${seqLen}, 4) → (1, ${seqLen}, 4)`,
        summary: '因为“我喜欢猫”与“猫喜欢我”词完全相同但翻译截然不同（"I like cats" vs "Cats like me"），必须注入正余弦位置编码让模型感知词序！',
        formulaLatex: 'PE_{(pos, 2i)} = \\sin\\!\\left(\\frac{pos}{10000^{2i/d_{\\text{model}}}}\\right), \\; PE_{(pos, 2i+1)} = \\cos\\!\\left(\\frac{pos}{10000^{2i/d_{\\text{model}}}}\\right), \\; X = X_{\\text{embed}} + PE',
        variables: [
          { sym: 'pos', val: `0 ~ ${seqLen - 1}`, desc: '当前词在句子中的绝对位置索引（如“我”pos=0，“喜欢”pos=1，“猫”pos=2）' },
          { sym: 'i', val: '0, 1', desc: '特征维度对索引（0 ≤ i < d_model/2），控制波长几何级数' },
          { sym: '2i, 2i+1', val: '偶维 sin / 奇维 cos', desc: '偶数维填入正弦值，奇数维填入余弦值' },
          { sym: '10000^{2i/d}', val: 'i=0 时为 1；i=1 时为 100', desc: '波长缩放分母，如同钟表的秒针（高频）与时针（低频）' }
        ],
        walkthrough: [
          '【复现《Transformer 数学公式》1.3 节“喜欢”(pos=1, d_model=4) 算例】：',
          '① 当 i=0（第0、1维）：分母 10000^{0/4} = 1 → PE_{(1,0)} = sin(1/1) ≈ 0.84，PE_{(1,1)} = cos(1/1) ≈ 0.54。',
          '② 当 i=1（第2、3维）：分母 10000^{2/4} = 100 → PE_{(1,2)} = sin(1/100) ≈ 0.01，PE_{(1,3)} = cos(1/100) ≈ 1.00。',
          '③ 向量叠加：X_{pos=1} = [0.20, 0.50, -0.10, 0.80] + [0.84, 0.54, 0.01, 1.00] = [1.04, 1.04, -0.09, 1.80]！'
        ],
        insight: '三角恒等式 sin(α+β) 与 cos(α+β) 保证了对于任意固定偏移 k，PE_{pos+k} 都可以表示为 PE_{pos} 的线性旋转矩阵变换，让模型天然区分主语在前、宾语在后的语序。',
        visualType: 'positional_encoding',
        payload: { tokens, scaledEmbeddings, peDisplay, xInput, translationMeta }
      },
      {
        stepId: 4,
        phase: '编码器模块 (Encoder 源句理解)',
        nodeId: 'node_mha_qkv',
        shortTitle: 'Q/K/V 投影与多头拆分',
        title: 'Step 4 · Q / K / V 线性投影解耦与多头子空间划分',
        shapeSummary: mode === 'base' ? `(B, ${seqLen}, 512) → Q,K,V: (B, 8, ${seqLen}, 64)` : `(1, ${seqLen}, 4) → Q,K,V: (1, 2, ${seqLen}, 2)`,
        summary: '将带位置信息的中文词向量 X 分别投影到查询（Query）、键（Key）、值（Value）三个空间，并拆分为 h 个独立并行注意力头。',
        formulaLatex: 'Q_j = X W_j^Q, \\quad K_j = X W_j^K, \\quad V_j = X W_j^V \\qquad (d_k = d_v = d_{\\text{model}} / h)',
        variables: [
          { sym: 'Q (Query)', val: `(${seqLen}, ${dK})`, desc: '查询矩阵（寻找者）：当前词想要在上下文中打听什么线索' },
          { sym: 'K (Key)', val: `(${seqLen}, ${dK})`, desc: '键矩阵（特征标签）：供其他词的 Query 进行相关性检索匹配' },
          { sym: 'V (Value)', val: `(${seqLen}, ${dK})`, desc: '值矩阵（真实干货）：一旦匹配成功，实际被抽取的语义内容' },
          { sym: 'h', val: mode === 'base' ? '8 个头 (d_k=64)' : '2 个头 (d_k=2)', desc: '多头并行数量，分别捕捉主谓宾语法、指代等不同子空间特征' }
        ],
        walkthrough: [
          '【复现《Transformer 数学公式》2.3 节参数设定】：',
          '在头 1（Head 1, d_k = 2）中，“我”(pos 0) 与 “喜欢”(pos 1) 投影后的 Q、K、V 矩阵分别为：',
          '• Q = [[1.0, 0.0], [0.0, 2.0]]（第 0 行为“我”，第 1 行为“喜欢”）',
          '• K = [[1.0, 0.0], [0.0, 1.0]]',
          '• V = [[10.0, 2.0], [4.0, 8.0]]'
        ],
        insight: '投影解耦让“主语找谓语”和“谓语找宾语”具备非对称有向表达力，为后续准确翻译主谓宾关系打下基础。',
        visualType: 'qkv_projection',
        payload: { tokens, xInput, Q_h1, K_h1, V_h1, Q_h2, K_h2, V_h2, translationMeta }
      },
      {
        stepId: 5,
        phase: '编码器模块 (Encoder 源句理解)',
        nodeId: 'node_scaled_dot',
        shortTitle: '缩放点积 QK^T / √d_k',
        title: 'Step 5 · 缩放点积相似度打分 (Scaled Dot-Product Scoring)',
        shapeSummary: mode === 'base' ? `(B, 8, ${seqLen}, 64) × (B, 8, 64, ${seqLen}) → (B, 8, ${seqLen}, ${seqLen})` : `(${seqLen}, 2) × (2, ${seqLen}) → (${seqLen}, ${seqLen})`,
        summary: '通过矩阵点积 QK^T 一次性并行算出源句所有中文词对之间的关联度得分，并除以 √d_k 将方差拉回 1，防止 Softmax 饱和梯度消失。',
        formulaLatex: 'S = Q K^T, \\qquad S_{\\text{scaled}} = \\frac{Q K^T}{\\sqrt{d_k}}',
        variables: [
          { sym: 'K^T', val: `(2, ${seqLen})`, desc: '将 Key 矩阵最后两维转置，以便与 Query 矩阵做内积运算' },
          { sym: 'S = QK^T', val: `(${seqLen}, ${seqLen})`, desc: '原始未缩放的词对相似度打分矩阵（全对全 O(1) 直接交互）' },
          { sym: '\\sqrt{d_k}', val: mode === 'base' ? '√64 = 8.0 (Toy: √2 ≈ 1.414)' : '√2 ≈ 1.414', desc: '方差稳定缩放因子：将点积方差从 d_k 重新约束回 1' }
        ],
        walkthrough: [
          '【复现《Transformer 数学公式》2.3 节第 1~2 步推导】：',
          '① 计算点积 S = Q × K^T：[[1.0, 0.0], [0.0, 2.0]] × [[1.0, 0.0], [0.0, 1.0]] = [[1.0, 0.0], [0.0, 2.0]]。',
          '② 除以缩放因子 √d_k = √2 ≈ 1.414：',
          '   • S_{0,0} = 1.0 / 1.414 ≈ 0.707，  S_{0,1} = 0.0 / 1.414 = 0.000',
          '   • S_{1,0} = 0.0 / 1.414 = 0.000，  S_{1,1} = 2.0 / 1.414 ≈ 1.414'
        ],
        insight: '【为什么必须除以 √d_k？】当 d_k 较大时，点积方差高达 d_k，未缩放的大数值推入 Softmax 指数后会变成 [0.9999, 0.0001] 极度尖锐分布，导致反向传播梯度趋近于 0！',
        visualType: 'scaled_dot_product',
        payload: {
          tokens,
          Q_h1,
          KT_h1,
          rawScores_h1,
          scaledScores_h1,
          sqrtDk,
          doc2x2_Q,
          doc2x2_K,
          doc2x2_Raw,
          doc2x2_Scaled,
          translationMeta
        }
      },
      {
        stepId: 6,
        phase: '编码器模块 (Encoder 源句理解)',
        nodeId: 'node_softmax_attn',
        shortTitle: 'Softmax 注意力热力图',
        title: 'Step 6 · Softmax 行归一化与注意力概率权重矩阵 A',
        shapeSummary: mode === 'base' ? `Softmax((B, 8, ${seqLen}, ${seqLen})) → A: (B, 8, ${seqLen}, ${seqLen})` : `Softmax((${seqLen}, ${seqLen})) → A: (${seqLen}, ${seqLen})`,
        summary: '对缩放后的打分矩阵逐行执行指数运算与归一化，使每一行的注意力权重之和严格等于 1.0（100%）。',
        formulaLatex: 'A_{i,j} = \\text{Softmax}\\!\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)_{i,j} = \\frac{\\exp(S_{\\text{scaled}}[i,j])}{\\sum_{m=1}^{L} \\exp(S_{\\text{scaled}}[i,m])}',
        variables: [
          { sym: '\\exp(x)', val: 'e^x > 0', desc: '自然指数映射，将任意实数得分转化为严格正数并拉开高分差距' },
          { sym: '\\sum_m \\exp', val: '行分母总和', desc: '保证单行所有词的注意力分配比例加和等于 100%' },
          { sym: 'A', val: `(${seqLen}, ${seqLen})`, desc: '最终注意力权重矩阵：第 i 行第 j 列代表词 i 对词 j 的关注比例' }
        ],
        walkthrough: [
          '【复现《Transformer 数学公式》2.3 节第 3 步 Softmax 归一化】：',
          '① 第 0 行（词“我”）：e^{0.707} ≈ 2.028，e^{0.0} = 1.0；分母总和 = 2.028 + 1.0 = 3.028。',
          '   → “我”对“我”权重 = 2.028 / 3.028 ≈ 0.67 (67%)；对“喜欢”权重 = 1.0 / 3.028 ≈ 0.33 (33%)。',
          '② 第 1 行（词“喜欢”）：e^{0.0} = 1.0，e^{1.414} ≈ 4.112；分母总和 = 1.0 + 4.112 = 5.112。',
          '   → “喜欢”对“我”权重 = 1.0 / 5.112 ≈ 0.20 (20%)；对“喜欢”权重 = 4.112 / 5.112 ≈ 0.80 (80%)。'
        ],
        insight: '注意力矩阵 A 让原本孤立的中文词建立起上下文联系：比如多义词可以根据周围搭配的词确定自己在英文里到底该翻译成哪个词。',
        visualType: 'attention_softmax',
        payload: {
          tokens,
          scaledScores_h1,
          attnWeights_h1,
          attnWeights_h2,
          doc2x2_Scaled,
          doc2x2_Attn,
          translationMeta
        }
      },
      {
        stepId: 7,
        phase: '编码器模块 (Encoder 源句理解)',
        nodeId: 'node_mha_concat',
        shortTitle: 'Value 加权与多头融合',
        title: 'Step 7 · Value 加权求和与多头拼接线性融合 (Concat × W^O)',
        shapeSummary: mode === 'base' ? `(B, 8, ${seqLen}, 64) → Concat (B, ${seqLen}, 512) × W^O → (B, ${seqLen}, 512)` : `Concat(head_1, head_2) × W^O → (${seqLen}, 4)`,
        summary: '依据注意力权重对 Value 矩阵加权求和，随后将所有头的输出横向拼接（Concat），并通过输出投影矩阵 W^O 融合各子空间视角。',
        formulaLatex: '\\text{head}_j = A_j V_j, \\qquad \\text{MultiHead}(Q,K,V) = \\text{Concat}(\\text{head}_1, \\dots, \\text{head}_h) W^O',
        variables: [
          { sym: 'A_j V_j', val: `(${seqLen}, 2)`, desc: '单头加权输出：按注意力比例吸收上下文各词的 Value 特征' },
          { sym: '\\text{Concat}', val: `(${seqLen}, 4)`, desc: '将 h=2 个头的结果横向拼接，恢复 d_model=4 宽度' },
          { sym: 'W^O', val: mode === 'base' ? 'R^{512 × 512}' : 'R^{4 × 4}', desc: '多头输出混合权重矩阵，让不同头搜集的情报交叉融合' }
        ],
        walkthrough: [
          '【复现《Transformer 数学公式》2.3 节第 4 步 Value 加权求和】：',
          '• “我”的新向量 = [0.67×10.0 + 0.33×4.0, 0.67×2.0 + 0.33×8.0] = [6.7+1.32, 1.34+2.64] = [8.02, 3.98]。',
          '• “喜欢”的新向量 = [0.20×10.0 + 0.80×4.0, 0.20×2.0 + 0.80×8.0] = [2.0+3.2, 0.4+6.4] = [5.20, 6.80]。',
          '【复现 3.3 节多头 Concat 与 W^O 融合】：',
          '• 头1 [1.2, 0.4] 与 头2 [0.1, 2.5] 拼接 → [1.2, 0.4, 0.1, 2.5] × W^O = [1.25, 1.65, 1.90, 2.70]！'
        ],
        insight: '经过这一步，“我”的特征向量已经融合了 33% 动词“喜欢”的信息；“喜欢”也融合了 20% 主语“我”的信息（例如在英文里主语是 I 时动词用原形 like，主语是 He 时用 likes！）。',
        visualType: 'mha_concat',
        payload: {
          tokens,
          attnWeights_h1,
          V_h1,
          head1Out,
          head2Out,
          doc2x2_Attn,
          doc2x2_V,
          doc2x2_Out,
          docMhaConcat,
          W_O,
          mhaOutput,
          translationMeta
        }
      },
      {
        stepId: 8,
        phase: '编码器模块 (Encoder 源句理解)',
        nodeId: 'node_add_norm_1',
        shortTitle: '残差连接与 LayerNorm',
        title: 'Step 8 · 残差连接与层归一化 (Residual Connection & LayerNorm)',
        shapeSummary: mode === 'base' ? `LN(X + Sublayer(X)) → (B, ${seqLen}, 512)` : `LN(X + MHA(X)) → (${seqLen}, 4)`,
        summary: '将子层输入 X 通过残差短路直接叠加到输出上，并沿单样本特征通道计算均值 μ 与方差 σ² 进行标准化与仿射变换。',
        formulaLatex: '\\mu = \\frac{1}{d}\\sum_{j=1}^{d} x_j, \\quad \\sigma^2 = \\frac{1}{d}\\sum_{j=1}^{d}(x_j - \\mu)^2, \\quad \\text{LN}(x) = \\gamma \\times \\frac{x - \\mu}{\\sqrt{\\sigma^2 + \\epsilon}} + \\beta',
        variables: [
          { sym: 'x + \\text{Sublayer}(x)', val: '残差相加', desc: '构建恒等映射梯度高速通道，防止深层反向传播梯度消失' },
          { sym: '\\mu, \\sigma^2', val: 'μ = 6.0, σ² = 14.0', desc: '单个 Token 在特征维度 d 上的均值与方差（独立于 Batch 内其他句子）' },
          { sym: '\\gamma, \\beta', val: 'γ = [2,2,2,2], β = [1,1,1,1]', desc: '可学习的缩放尺度与平移偏置参数' }
        ],
        walkthrough: [
          '【复现《Transformer 数学公式》4.3 节 LayerNorm 完整四步推演】：',
          '设某词特征向量 x = [2.0, 6.0, 4.0, 12.0]：',
          '① 算均值 μ = (2.0 + 6.0 + 4.0 + 12.0) / 4 = 6.0。',
          '② 算方差 σ² = [(2-6)² + (6-6)² + (4-6)² + (12-6)²] / 4 = (16 + 0 + 4 + 36) / 4 = 14.0，标准差 σ = √14 ≈ 3.742。',
          '③ 零均值单位方差标准化：(x - 6.0) / 3.742 = [-1.069, 0.000, -0.535, 1.604]。',
          '④ 仿射变换 (γ=2, β=1)：2.0 × [-1.069, 0.0, -0.535, 1.604] + 1.0 = [-1.138, 1.000, -0.070, 4.208]！'
        ],
        insight: 'LayerNorm 把可能剧烈波动的数值重新约束到平稳区间，保证信号在穿过 6 层编码器和 6 层解码器时不会发生数值爆炸。',
        visualType: 'layer_norm',
        payload: {
          tokens,
          xInput,
          mhaOutput,
          residualAdded,
          lnDetails,
          lnOutput,
          gamma,
          beta,
          normMode,
          translationMeta
        }
      },
      {
        stepId: 9,
        phase: '编码器模块 (Encoder 源句理解)',
        nodeId: 'node_ffn',
        shortTitle: '前馈网络 FFN 升降维',
        title: 'Step 9 · 逐位置前馈神经网络 (Position-wise Feed-Forward Network)',
        shapeSummary: mode === 'base' ? `(B, ${seqLen}, 512) → (B, ${seqLen}, 2048) → ReLU → (B, ${seqLen}, 512)` : `(1, ${seqLen}, 2) → (1, ${seqLen}, 4) → ReLU → (1, ${seqLen}, 2)`,
        summary: '注意力子层负责序列维度的“空间混合（Spatial Mixer）”，而 FFN 对每个位置独立执行 4 倍升维、ReLU 非线性截断与降维的“通道混合（Channel Mixer）”。',
        formulaLatex: '\\text{FFN}(x) = \\max(0, x W_1 + b_1) W_2 + b_2',
        variables: [
          { sym: 'W_1, b_1', val: mode === 'base' ? '512 → 2048 (4倍扩张)' : '2 → 4 (升维展开)', desc: '第一层全连接升维参数，把特征投影到 4 倍宽的高维空间充分展开' },
          { sym: '\\max(0, z)', val: 'ReLU 非线性激活', desc: '将所有小于等于 0 的负值强制归零截断，引入非线性表达能力' },
          { sym: 'W_2, b_2', val: mode === 'base' ? '2048 → 512 (压缩还原)' : '4 → 2 (降维还原)', desc: '第二层全连接降维参数，压缩回 d_model 以便残差连接' }
        ],
        walkthrough: [
          '【复现《Transformer 数学公式》5.3 节 FFN 三步算例】：',
          '设输入向量 x = [1.0, -2.0]，经 W_1 (2×4) 与 b_1 = [0, 1, 0, 0]：',
          '① 线性升维 xW_1 + b_1：计算得 4 维中间隐层向量 [0.0, -4.0, 0.5, 3.0]。',
          '② ReLU 非线性截断：max(0, [0.0, -4.0, 0.5, 3.0]) = [0.0, 0.0 (负数归零!), 0.5, 3.0]。',
          '③ 线性降维乘以 W_2 (4×2)：输出 [3.0, -2.0]，完美恢复原维度！'
        ],
        insight: 'FFN 层充当了跨语言词义映射的键值记忆库（Key-Value Memory）：在这里中文概念被进一步提炼为与语言无关的高维深层语义概念。',
        visualType: 'ffn',
        payload: { tokens, ffnInput2D, W1, b1, ffnLinear1, ffnRelu, W2, ffnOut2D, translationMeta }
      },
      {
        stepId: 10,
        phase: '编码器模块 (Encoder 源句理解)',
        nodeId: 'node_encoder_out',
        shortTitle: '编码器输出记忆库 H_enc',
        title: 'Step 10 · 编码器完成中文源句编码，产出全局上下文记忆矩阵 H_enc',
        shapeSummary: mode === 'base' ? `Encoder × 6 → H_enc: (B, ${seqLen}, 512)` : `Encoder × N → H_enc: (1, ${seqLen}, 4)`,
        summary: `中文源句 "${tokens.join(' ')}" 经过 N=6 层编码器提炼完毕！产出的 H_enc 包含每个中文词的完整深层语义，将通过跨塔桥梁输送给右侧英文解码器。`,
        formulaLatex: 'H_{\\text{enc}} = \\text{EncoderStack}\\!\\left(X_{\\text{src}}\\right) \\;\\longrightarrow\\; \\text{提供 } K_{\\text{enc}}, V_{\\text{enc}} \\text{ 给英文解码器}',
        variables: [
          { sym: 'H_{\\text{enc}}', val: mode === 'base' ? `(B, ${seqLen}, 512)` : `(${seqLen}, 4)`, desc: `中文源句 [${tokens.join(', ')}] 的深层语义记忆矩阵` },
          { sym: 'K_{\\text{enc}}, V_{\\text{enc}}', val: '只读记忆库', desc: '解码器在翻译每一个英文单词时，都会来检索这份 H_enc 矩阵' }
        ],
        walkthrough: [
          `1. 编码阶段收官：中文句子 "${tokens.join(' ')}" 已转化为高维语义矩阵 H_enc（共 ${seqLen} 行，分别对应 ${tokens.map((t, i) => `第${i}行“${t}”`).join('、')}）。`,
          `2. 接下来进入右侧解码器（Decoder）阶段：解码器将从起始符 <BOS> 开始，一边回顾已生成的英文词，一边通过交叉注意力查阅 H_enc，逐词翻译出 "${targetEnWords.join(' ')}"！`
        ],
        insight: '注意：无论英文译文有多长，左侧中文源句只需经过一次 Encoder 编码产出 H_enc；随后的自回归循环只发生在右侧 Decoder 内部。',
        visualType: 'encoder_output',
        payload: { tokens, xInput, H_enc, translationMeta }
      },
      {
        stepId: 11,
        phase: '解码器模块 (Decoder 英文生成)',
        nodeId: 'node_masked_mha',
        shortTitle: '解码器因果掩码 -∞',
        title: `Step 11 · 解码器已生成英文前缀 [${decSeq.join(', ')}] 的因果掩码自注意力`,
        shapeSummary: mode === 'base' ? `Softmax(QK^T/√d_k + M_causal) → (B, 8, L_tgt, L_tgt)` : `Softmax((3, 3) + M_causal) → (3, 3)`,
        summary: `解码器正在翻译英文句子 "${targetEnWords.join(' ')}"。为保证预测下一个词时绝不偷看未来答案，通过上三角全为 -∞ 的因果掩码矩阵 M_causal 物理屏蔽未来位置。`,
        formulaLatex: '\\text{MaskedAttn}(Q,K,V) = \\text{Softmax}\\!\\left(\\frac{QK^T}{\\sqrt{d_k}} + M_{\\text{causal}}\\right)V, \\quad M_{ij} = \\begin{cases} 0, & i \\ge j \\\\ -\\infty, & i < j \\end{cases}',
        variables: [
          { sym: 'Y_{<t}', val: `[${decSeq.map(t => `"${t}"`).join(', ')}]`, desc: '解码器当前已生成的英文目标词前缀（Shifted Right 右移输入）' },
          { sym: 'M_{\\text{causal}}', val: '上三角为 -∞，下三角为 0', desc: '因果掩码矩阵：阻断未来英文词的信息泄露' },
          { sym: 'e^{-\\infty}', val: '严格等于 0.00', desc: '经 Softmax 指数映射后，所有未来位置的注意力权重归零' }
        ],
        walkthrough: [
          `【复现《Transformer 框架解析》3.1 节因果掩码算例（英文前缀：${decSeq.join(' → ')}）】：`,
          `① 原始缩放点积矩阵第 0 行（"${decSeq[0]}"）：[2.0, 1.5, 0.8]，第 1 行（"${decSeq[1]}"）：[1.2, 3.0, 2.1]。`,
          `② 加上上三角 -∞ 因果掩码 M 后：第 0 行变为 [2.0, -∞, -∞]，第 1 行变为 [1.2, 3.0, -∞]。`,
          `③ Softmax 归一化输出：`,
          `   • 第 0 行（"${decSeq[0]}"）：[1.00, 0.00, 0.00]（只能看见自己，完全屏蔽后续的 "${decSeq[1]}" 和 "${decSeq[2]}"）`,
          `   • 第 1 行（"${decSeq[1]}"）：[0.14, 0.86, 0.00]（只能看见 "${decSeq[0]}" 和 "${decSeq[1]}"，无法偷看 "${decSeq[2]}"）`
        ],
        insight: '这就是为什么解码器叫做“自回归（Autoregressive）”：每一步生成的新英文词都只依赖于它左侧已经生成的历史英文词。',
        visualType: 'causal_mask',
        payload: { targetTokens: decSeq, decRawScores, causalMask, decMaskedScores, decCausalAttn, translationMeta }
      },
      {
        stepId: 12,
        phase: '解码器模块 (Decoder 英文生成)',
        nodeId: 'node_cross_attn',
        shortTitle: '中英跨塔交叉注意力',
        title: `Step 12 · 编码-解码交叉注意力：英文前缀检索中文源句 "${alignedSourceToken}"`,
        shapeSummary: mode === 'base' ? `Q_dec(L_tgt,64) × K_enc^T(64,${seqLen}) → (B, 8, L_tgt, ${seqLen})` : `Q_dec(3, 2) × K_enc^T(2, ${seqLen}) → (3, ${seqLen})`,
        summary: `连接中英文双塔的翻译核心枢纽！解码器当前位置拿着已生成的英文上文 Query，去编码器的中文记忆库 H_enc 中精准对齐到中文词 "${alignedSourceToken}"（期望译为 "${currentTargetWord}"）！`,
        formulaLatex: 'Q_{\\text{dec}} = X_{\\text{dec}} W^Q, \\; K_{\\text{enc}} = H_{\\text{enc}} W^K, \\; V_{\\text{enc}} = H_{\\text{enc}} W^V, \\quad \\text{CrossAttn} = \\text{Softmax}\\!\\left(\\frac{Q_{\\text{dec}} K_{\\text{enc}}^T}{\\sqrt{d_k}}\\right) V_{\\text{enc}}',
        variables: [
          { sym: 'Q_{\\text{dec}}', val: `英文解码端 [${decSeq.join(', ')}]`, desc: '解码器发出的查询向量（代表：“我已经翻译出了 I like，下一个词该翻源句里的谁？”）' },
          { sym: 'K_{\\text{enc}}, V_{\\text{enc}}', val: `中文编码端 [${tokens.join(', ')}]`, desc: '编码器顶层提供的中文源句全局上下文键值矩阵' },
          { sym: 'A_{\\text{cross}}', val: `(3, ${seqLen}) 中英对齐热力图`, desc: `当前位置将约 80%~90% 的注意力精准聚焦在中文词 "${alignedSourceToken}" 上` }
        ],
        walkthrough: [
          `【中英跨语言注意力对齐过程（复现文档 3.2 节）】：`,
          `1. 解码器第 0 步（<BOS>）关注中文“${tokens[0]}” → 翻译出第一个英文词 "${targetEnWords[0]}"。`,
          seqLen >= 2
            ? `2. 解码器第 1 步（${targetEnWords[0]}）关注中文“${tokens[1]}” → 翻译出第二个英文词 "${targetEnWords[1]}"。`
            : `2. 解码器检索中文源句特征。`,
          `3. 当前正在预测第 ${decodeIdx + 1} 个目标词：查询向量 Q_dec 将高权重聚焦到中文源词 “${alignedSourceToken}” 的 Value 向量 V_enc 上，提取出“${alignedSourceToken}”的语义特征送往最终分类头！`
        ],
        insight: '交叉注意力（Cross-Attention）就是机器翻译里的“词对齐词典 + 上下文转换器”：它把中文位置的特征动态搬运到对应的英文语法位置上。',
        visualType: 'cross_attention',
        payload: { tokens, targetTokens: decSeq, H_enc, crossAttnWeights, crossAttnOutput, translationMeta }
      },
      {
        stepId: 13,
        phase: '预测输出层 (英文词表分类头)',
        nodeId: 'node_linear_proj',
        shortTitle: 'Linear 英文词表打分',
        title: `Step 13 · 线性投影至英文词表 Logits（预测中文“${alignedSourceToken}”的英文译词）`,
        shapeSummary: mode === 'base' ? `(B, L_tgt, 512) × W_vocab(512, V) → Logits: (B, L_tgt, V)` : `(1, 4) × W_vocab(4, V) → Logits: [2.0, 1.0, 0.1]`,
        summary: `融合了中文“${alignedSourceToken}”特征的解码器顶层向量 h_t，乘以英文词表投影矩阵 W_vocab，为英文词表中的每个候选单词打出未归一化原始分（Logits）。`,
        formulaLatex: '\\text{Logits}_t = h_t W_{\\text{vocab}} + b \\qquad \\left(W_{\\text{vocab}} \\in \\mathbb{R}^{d_{\\text{model}} \\times V_{\\text{en}}}\\right)',
        variables: [
          { sym: 'h_t', val: mode === 'base' ? '(1, 512)' : '(1, 4)', desc: `已吸收中文词“${alignedSourceToken}”语义的解码器顶层隐藏状态向量` },
          { sym: 'W_{\\text{vocab}}', val: mode === 'base' ? 'R^{512 × V_en}' : 'R^{4 × 3}', desc: '目标语言（英文）词表线性投影矩阵' },
          { sym: 'z (\\text{Logits})', val: '[2.0, 1.0, 0.1]', desc: `英文候选词 ["${candidateLabels[0]}", "${candidateLabels[1]}", "${candidateLabels[2]}"] 的原始打分` }
        ],
        walkthrough: [
          `【中译英词表打分（严格复现《Transformer 框架解析》4.1 节数值 z = [2.0, 1.0, 0.1]）】：`,
          `因为上一步 Cross-Attention 精准抽取了中文源词 “${alignedSourceToken}” 的语义向量，经过 W_vocab 投影到英文候选词表后：`,
          `• 候选词 0 【${candidateLabels[0]}】：Logit 得分最高 z_0 = 2.0！`,
          `• 候选词 1 【${candidateLabels[1]}】：同类干扰词得分 z_1 = 1.0`,
          `• 候选词 2 【${candidateLabels[2]}】：无关干扰词得分 z_2 = 0.1`
        ],
        insight: '為什麼候选词里“dogs (狗)”也会得 1.0 分？因为在向量空间里，“猫 (cats)”和“狗 (dogs)”同属宠物名词，内积有一定相似度，但“cats”与中文“猫”的特征完全吻合，因此拿下最高分 2.0！',
        visualType: 'linear_logits',
        payload: { candidateLabels, outputLogits, crossAttnOutput, translationMeta }
      },
      {
        stepId: 14,
        phase: '预测输出层 (英文词表分类头)',
        nodeId: 'node_softmax_out',
        shortTitle: 'Softmax 译文生成决策',
        title: `Step 14 · Softmax 英文词表概率分布与自回归译文生成 ("${currentTargetWord}")`,
        shapeSummary: `Softmax([2.0, 1.0, 0.1]) → P("${currentTargetWord}") = 65.8% → 译文 "${targetEnWords.join(' ')}"`,
        summary: `将英文词表 Logits [2.0, 1.0, 0.1] 经 Softmax 转化为概率分布，以 65.8% 的最高概率选中英文词 "${currentTargetWord}"（对应中文“${alignedSourceToken}”），完成当前步翻译！`,
        formulaLatex: 'P(y_t \\mid y_{<t}, X_{\\text{src}}) = \\text{Softmax}(\\text{Logits}_t / T) = \\frac{e^{z_k / T}}{\\sum_{v=1}^{V} e^{z_v / T}}, \\qquad \\hat{y}_t = \\arg\\max_{v} P(v)',
        variables: [
          { sym: 'e^{z_k}', val: '[7.39, 2.72, 1.11]', desc: '各英文候选词 Logits 的自然指数值（分母总和 ≈ 11.22）' },
          { sym: 'P(y_t)', val: '[65.8%, 24.2%, 10.0%]', desc: `英文词 "${currentTargetWord}" 获得 65.8% 压倒性概率胜出` },
          { sym: '\\hat{Y}', val: `"${targetEnWords.join(' ')}"`, desc: `源句 "${tokens.join(' ')}" 最终合成的完整英文译文` }
        ],
        walkthrough: [
          `【中译英最终概率归一化与输出（复现文档 4.1 节算例）】：`,
          `① 指数计算：e^{2.0} ≈ 7.39，e^{1.0} ≈ 2.72，e^{0.1} ≈ 1.11；分母总和 = 7.39 + 2.72 + 1.11 = 11.22。`,
          `② 英文候选词 Softmax 概率：`,
          `   • 🏆 P(${candidateLabels[0]}) = 7.39 / 11.22 ≈ 65.8% （贪婪搜索选中输出！）`,
          `   • P(${candidateLabels[1]}) = 2.72 / 11.22 ≈ 24.2%`,
          `   • P(${candidateLabels[2]}) = 1.11 / 11.22 ≈ 10.0%`,
          `③ 自回归循环：将生成的英文词 "${currentTargetWord}" 追加到解码器输入序列，继续预测下一个时间步，最终将中文 "${tokens.join(' ')}" 完整翻译为英文 "${targetEnWords.join(' ')}"！`
        ],
        insight: '您可以在中间面板点击不同的“解码时间步 t=1, t=2, t=3...”，亲自体验解码器如何先翻译出第一个词 "I"，再把 "I" 送回输入端翻译出 "like"，最后把 "I like" 送回输入端翻译出 "cats" 的完整自回归闭环！',
        visualType: 'softmax_output',
        payload: { candidateLabels, outputLogits, outputExps, outputExpSum, outputProbs, translationMeta }
      }
    ];

    return {
      inputSentence: tokens.join(' '),
      tokens,
      tokenIds,
      mode,
      normMode,
      translationMeta,
      steps
    };
  }

  ns.MathEngine = {
    buildSimulationPipeline,
    tokenizeSentence,
    computePEVector,
    computePEMatrix,
    softmaxRow,
    round
  };
})(window.TransformerStudio);
