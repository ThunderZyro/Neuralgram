export const DEFAULT_TOKENIZER_TEXT = "Neural networks are cool!";

export const DEFAULT_TOKEN_VOCABULARY = [
  "Neural",
  " networks",
  " network",
  "s",
  " are",
  " cool",
  "!",
  "token",
  "izer",
  "ization",
  " model",
  " text",
  " learning",
  "AI",
];

const graphemeSegmenter = typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

function splitCharacters(text) {
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text), (item) => item.segment);
  }
  return Array.from(text);
}

function firstCharacterAt(text, cursor) {
  if (graphemeSegmenter) {
    const iterator = graphemeSegmenter.segment(text.slice(cursor))[Symbol.iterator]();
    return iterator.next().value?.segment ?? "";
  }
  return Array.from(text.slice(cursor))[0] ?? "";
}

function unique(values) {
  return [...new Set(values)];
}

function normalizeVocabulary(input) {
  const entries = Array.isArray(input)
    ? input
    : String(input ?? "").split(/\r?\n/);
  return unique(entries.filter((entry) => typeof entry === "string" && entry.length > 0));
}

function splitWords(text) {
  return text.match(/[\p{L}\p{M}\p{N}_]+|\s+|[^\s\p{L}\p{M}\p{N}_]/gu) ?? [];
}

function splitSubwords(text, vocabulary, fallback, unknownToken) {
  const pieces = [];
  let cursor = 0;

  while (cursor < text.length) {
    const match = vocabulary.find((entry) => text.startsWith(entry, cursor));
    if (match) {
      pieces.push({ token: match, kind: "vocabulary" });
      cursor += match.length;
      continue;
    }

    const currentCharacter = firstCharacterAt(text, cursor);
    if (fallback === "unknown") {
      let end = cursor + currentCharacter.length;
      while (end < text.length && !vocabulary.some((entry) => text.startsWith(entry, end))) {
        const nextCharacter = firstCharacterAt(text, end);
        end += nextCharacter.length || 1;
      }
      pieces.push({
        token: unknownToken,
        kind: "unknown",
        original: text.slice(cursor, end),
      });
      cursor = end;
    } else {
      pieces.push({ token: currentCharacter, kind: "fallback" });
      cursor += currentCharacter.length || 1;
    }
  }

  return pieces;
}

export function tokenizeText(text, options = {}) {
  const source = String(text ?? "");
  const characters = splitCharacters(source);
  const mode = ["word", "character", "subword"].includes(options.mode)
    ? options.mode
    : "word";
  const vocabulary = normalizeVocabulary(options.vocabulary ?? DEFAULT_TOKEN_VOCABULARY);
  const startIdValue = Number(options.startId);
  const startId = Number.isFinite(startIdValue)
    ? Math.min(999999, Math.max(0, Math.floor(startIdValue)))
    : 0;
  const bosToken = String(options.bosToken || "[BOS]");
  const eosToken = String(options.eosToken || "[EOS]");
  const unknownToken = String(options.unknownToken || "[UNK]");

  let pieces;
  if (mode === "character") {
    // Segment grapheme clusters so joined emoji and combining marks stay intact.
    pieces = characters.map((token) => ({ token, kind: "character" }));
  } else if (mode === "subword") {
    const matchingVocabulary = [...vocabulary].sort(
      (a, b) => splitCharacters(b).length - splitCharacters(a).length || b.length - a.length
    );
    pieces = splitSubwords(source, matchingVocabulary, options.unknownFallback, unknownToken);
  } else {
    pieces = splitWords(source).map((token) => ({ token, kind: "word" }));
  }

  // Word/character modes create a small example vocabulary from the current text.
  // Custom-vocabulary mode uses the user's fixed ordered vocabulary instead.
  const activeVocabulary = mode === "subword"
    ? vocabulary
    : unique(pieces.map((piece) => piece.token));
  const ids = new Map(activeVocabulary.map((token, index) => [token, startId + index]));
  const specialIds = {
    bos: startId + activeVocabulary.length,
    eos: startId + activeVocabulary.length + 1,
    unknown: startId + activeVocabulary.length + 2,
  };
  let nextDynamicId = specialIds.unknown + 1;

  const output = [];
  if (options.addBos) {
    output.push({ token: bosToken, id: specialIds.bos, kind: "special" });
  }

  pieces.forEach((piece) => {
    let id;
    if (piece.kind === "unknown") {
      id = specialIds.unknown;
    } else {
      if (!ids.has(piece.token)) {
        ids.set(piece.token, nextDynamicId);
        nextDynamicId += 1;
      }
      id = ids.get(piece.token);
    }
    output.push({
      token: piece.token,
      id,
      kind: piece.kind,
      original: piece.original,
    });
  });

  if (options.addEos) {
    output.push({ token: eosToken, id: specialIds.eos, kind: "special" });
  }

  const decodedText = output
    .filter((piece) => piece.kind !== "special")
    .map((piece) => piece.original ?? piece.token)
    .join("");

  return {
    mode,
    tokens: output,
    vocabulary: activeVocabulary,
    characterCount: characters.length,
    tokenCount: output.length,
    uniqueTokenCount: new Set(output.map((piece) => piece.token)).size,
    vocabularySize: ids.size + 3,
    decodedText,
    specialIds,
  };
}


// -----------------------------------------------------------------------------
// Educational BPE and WordPiece workbench
// -----------------------------------------------------------------------------

const wordSegmenter = typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, { granularity: "word" })
  : null;

function splitModelPretokens(text) {
  if (wordSegmenter) {
    return Array.from(wordSegmenter.segment(text), (item) => item.segment);
  }
  return splitWords(text);
}

function isWhitespaceToken(token) {
  return /^\s+$/u.test(token);
}

function symbolsForPretoken(token) {
  return isWhitespaceToken(token) ? [token] : splitCharacters(token);
}

function uniqueInOrder(values) {
  return [...new Set(values)];
}

function countAdjacentPairs(sequences) {
  const counts = new Map();
  for (const sequence of sequences) {
    for (let index = 0; index < sequence.length - 1; index += 1) {
      const left = sequence[index];
      const right = sequence[index + 1];
      const key = JSON.stringify([left, right]);
      const current = counts.get(key);
      if (current) current.frequency += 1;
      else counts.set(key, { left, right, frequency: 1 });
    }
  }
  return [...counts.values()];
}

function mergePairInSequences(sequences, left, right) {
  return sequences.map((sequence) => {
    const merged = [];
    for (let index = 0; index < sequence.length; index += 1) {
      if (sequence[index] === left && sequence[index + 1] === right) {
        merged.push(left + right);
        index += 1;
      } else {
        merged.push(sequence[index]);
      }
    }
    return merged;
  });
}

function normalizeLimit(value, fallback, maximum) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(maximum, Math.max(0, Math.floor(number)));
}

/**
 * Train a deterministic, character-level BPE merge table.
 * Pair-frequency ties are resolved by first occurrence in corpus order.
 */
export function trainBPE(corpus, options = {}) {
  const source = String(corpus ?? "");
  const preTokens = splitModelPretokens(source);
  let sequences = preTokens.map(symbolsForPretoken);
  const initialVocabulary = uniqueInOrder(sequences.flat());
  const maxMerges = normalizeLimit(options.maxMerges, 24, 256);
  const mergeRules = [];
  const steps = [];

  for (let iteration = 0; iteration < maxMerges; iteration += 1) {
    const pairs = countAdjacentPairs(sequences);
    let bestPair = null;
    for (const pair of pairs) {
      if (!bestPair || pair.frequency > bestPair.frequency) bestPair = pair;
    }
    if (!bestPair || bestPair.frequency < 2) break;

    sequences = mergePairInSequences(sequences, bestPair.left, bestPair.right);
    const rule = {
      rank: mergeRules.length + 1,
      left: bestPair.left,
      right: bestPair.right,
      token: bestPair.left + bestPair.right,
      frequency: bestPair.frequency,
    };
    mergeRules.push(rule);
    steps.push({
      ...rule,
      sequencePreview: sequences.slice(0, 6).map((sequence) => sequence.join("")),
    });
  }

  return {
    algorithm: "bpe",
    corpus: source,
    preTokens,
    initialVocabulary,
    vocabulary: uniqueInOrder([...initialVocabulary, ...mergeRules.map((rule) => rule.token)]),
    mergeRules,
    steps,
    mergeCount: mergeRules.length,
  };
}

/**
 * Train a compact WordPiece vocabulary using a corpus-frequency score.
 * Inference uses WordPiece's greedy longest-match rule and ## continuation
 * markers. This educational vocabulary trainer is not a drop-in reproduction
 * of any external model's pretraining pipeline.
 */
export function trainWordPiece(corpus, options = {}) {
  const source = String(corpus ?? "");
  const preTokens = splitModelPretokens(source);
  const words = preTokens.filter((token) => !isWhitespaceToken(token));
  const wordFrequencies = new Map();
  for (const word of words) {
    wordFrequencies.set(word, (wordFrequencies.get(word) ?? 0) + 1);
  }

  const baseVocabulary = [];
  const characterFrequencies = new Map();
  const candidates = new Map();

  for (const [word, wordFrequency] of wordFrequencies) {
    const characters = splitCharacters(word);
    if (!characters.length) continue;

    baseVocabulary.push(characters[0]);
    for (let index = 1; index < characters.length; index += 1) {
      baseVocabulary.push("##" + characters[index]);
    }

    for (const character of characters) {
      characterFrequencies.set(
        character,
        (characterFrequencies.get(character) ?? 0) + wordFrequency
      );
    }

    for (let start = 0; start < characters.length; start += 1) {
      const candidateEnd = Math.min(characters.length, start + 16);
      for (let end = start + 2; end <= candidateEnd; end += 1) {
        const raw = characters.slice(start, end).join("");
        const token = start === 0 ? raw : "##" + raw;
        const previous = candidates.get(token);
        if (previous) previous.frequency += wordFrequency;
        else candidates.set(token, { token, frequency: wordFrequency, raw });
      }
    }
  }

  // Keep whitespace and standalone punctuation lossless and addressable.
  for (const token of preTokens) {
    if (isWhitespaceToken(token) || splitCharacters(token).length === 1) {
      baseVocabulary.push(token);
    }
  }

  const base = uniqueInOrder(baseVocabulary);
  const rankedCandidates = [...candidates.values()]
    .filter((candidate) => !base.includes(candidate.token))
    .map((candidate) => {
      const characters = splitCharacters(candidate.raw);
      const firstFrequency = characterFrequencies.get(characters[0]) ?? 1;
      const lastFrequency = characterFrequencies.get(characters.at(-1)) ?? 1;
      const score = candidate.frequency / (firstFrequency * lastFrequency);
      return { ...candidate, score };
    })
    .sort((left, right) =>
      right.score - left.score ||
      right.frequency - left.frequency ||
      splitCharacters(right.raw).length - splitCharacters(left.raw).length ||
      (left.token < right.token ? -1 : left.token > right.token ? 1 : 0)
    );

  const requestedSize = Math.max(
    base.length,
    normalizeLimit(options.vocabSize, 48, 512)
  );
  const selectedCandidates = rankedCandidates.slice(0, Math.max(0, requestedSize - base.length));
  const vocabulary = uniqueInOrder([...base, ...selectedCandidates.map((candidate) => candidate.token)]);
  const trainingSteps = selectedCandidates.slice(0, 32).map((candidate, index) => ({
    rank: index + 1,
    token: candidate.token,
    frequency: candidate.frequency,
    score: Number(candidate.score.toFixed(6)),
  }));

  return {
    algorithm: "wordpiece",
    corpus: source,
    preTokens,
    baseVocabulary: base,
    vocabulary,
    candidates: rankedCandidates,
    trainingSteps,
    requestedVocabSize: requestedSize,
  };
}

function applyBpeRules(symbols, mergeRules) {
  let output = [...symbols];
  for (const rule of mergeRules) {
    const merged = [];
    for (let index = 0; index < output.length; index += 1) {
      if (output[index] === rule.left && output[index + 1] === rule.right) {
        merged.push(rule.token);
        index += 1;
      } else {
        merged.push(output[index]);
      }
    }
    output = merged;
  }
  return output;
}

function encodeBpePieces(source, model, options) {
  const initialVocabulary = new Set(model.initialVocabulary ?? []);
  const finalVocabulary = new Set(model.vocabulary ?? []);
  const unknownToken = String(options.unknownToken || "[UNK]");
  const fallback = options.unknownFallback === "unknown" ? "unknown" : "character";
  const pieces = [];

  for (const preToken of splitModelPretokens(source)) {
    const symbols = symbolsForPretoken(preToken);
    const missing = symbols.filter((symbol) => !initialVocabulary.has(symbol));
    if (missing.length) {
      for (const symbol of symbols) {
        if (initialVocabulary.has(symbol)) {
          pieces.push({
            token: symbol,
            kind: isWhitespaceToken(symbol) ? "separator" : "bpe",
          });
        } else if (fallback === "unknown") {
          pieces.push({ token: unknownToken, kind: "unknown", original: symbol });
        } else {
          pieces.push({ token: symbol, kind: "fallback" });
        }
      }
      continue;
    }

    for (const token of applyBpeRules(symbols, model.mergeRules ?? [])) {
      pieces.push({
        token,
        kind: isWhitespaceToken(token) ? "separator" : "bpe",
      });
    }
  }

  // If a manually edited vocabulary removes a learned token, the encoder still
  // returns it; the ID allocator marks it as a dynamic entry below.
  return pieces.map((piece) => (
    piece.kind === "bpe" && !finalVocabulary.has(piece.token)
      ? { ...piece, kind: "fallback" }
      : piece
  ));
}

function encodeWordPiecePieces(source, model, options) {
  const vocabulary = new Set(model.vocabulary ?? []);
  const unknownToken = String(options.unknownToken || "[UNK]");
  const pieces = [];

  for (const preToken of splitModelPretokens(source)) {
    if (isWhitespaceToken(preToken)) {
      pieces.push({ token: preToken, kind: "separator" });
      continue;
    }

    const characters = splitCharacters(preToken);
    const wordPieces = [];
    let cursor = 0;
    let failed = false;

    while (cursor < characters.length) {
      let match = null;
      for (let end = characters.length; end > cursor; end -= 1) {
        const raw = characters.slice(cursor, end).join("");
        const candidate = cursor === 0 ? raw : "##" + raw;
        if (vocabulary.has(candidate)) {
          match = candidate;
          cursor = end;
          break;
        }
      }

      if (!match) {
        failed = true;
        break;
      }
      wordPieces.push({ token: match, kind: "wordpiece" });
    }

    if (failed) {
      pieces.push({ token: unknownToken, kind: "unknown", original: preToken });
    } else {
      pieces.push(...wordPieces);
    }
  }

  return pieces;
}

/**
 * Encode text with a trained BPE or WordPiece model and assign vocabulary IDs.
 */
export function tokenizeWithModel(text, algorithm, model, options = {}) {
  if (!model || !Array.isArray(model.vocabulary)) {
    throw new TypeError("A trained tokenizer model with a vocabulary is required.");
  }
  if (algorithm !== "bpe" && algorithm !== "wordpiece") {
    throw new RangeError("Algorithm must be 'bpe' or 'wordpiece'.");
  }

  const source = String(text ?? "");
  const vocabulary = uniqueInOrder(model.vocabulary.filter((token) => typeof token === "string" && token.length));
  const startIdValue = Number(options.startId);
  const startId = Number.isFinite(startIdValue)
    ? Math.min(999999, Math.max(0, Math.floor(startIdValue)))
    : 0;
  const bosToken = String(options.bosToken || "[BOS]");
  const eosToken = String(options.eosToken || "[EOS]");
  const unknownToken = String(options.unknownToken || "[UNK]");
  const ids = new Map(vocabulary.map((token, index) => [token, startId + index]));
  const specialIds = {
    bos: startId + vocabulary.length,
    eos: startId + vocabulary.length + 1,
    unknown: startId + vocabulary.length + 2,
  };
  let nextDynamicId = specialIds.unknown + 1;

  const pieces = algorithm === "bpe"
    ? encodeBpePieces(source, { ...model, vocabulary }, options)
    : encodeWordPiecePieces(source, { ...model, vocabulary }, options);
  const output = [];

  if (options.addBos) {
    output.push({ token: bosToken, id: specialIds.bos, kind: "special" });
  }

  for (const piece of pieces) {
    let id;
    if (piece.kind === "unknown") {
      id = specialIds.unknown;
    } else if (ids.has(piece.token)) {
      id = ids.get(piece.token);
    } else {
      id = nextDynamicId;
      ids.set(piece.token, id);
      nextDynamicId += 1;
    }
    output.push({ ...piece, id });
  }

  if (options.addEos) {
    output.push({ token: eosToken, id: specialIds.eos, kind: "special" });
  }

  const decodedText = output
    .filter((piece) => piece.kind !== "special")
    .map((piece) => {
      if (piece.original !== undefined) return piece.original;
      if (algorithm === "wordpiece" && piece.token.startsWith("##")) return piece.token.slice(2);
      return piece.token;
    })
    .join("");

  return {
    mode: algorithm,
    tokens: output,
    vocabulary,
    characterCount: splitCharacters(source).length,
    tokenCount: output.length,
    uniqueTokenCount: new Set(output.map((piece) => piece.token)).size,
    vocabularySize: ids.size + 3,
    decodedText,
    specialIds,
  };
}
