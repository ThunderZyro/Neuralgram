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

    const currentCharacter = Array.from(text.slice(cursor))[0] ?? "";
    if (fallback === "unknown") {
      let end = cursor + currentCharacter.length;
      while (end < text.length && !vocabulary.some((entry) => text.startsWith(entry, end))) {
        const nextCharacter = Array.from(text.slice(end))[0] ?? "";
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
    pieces = Array.from(source).map((token) => ({ token, kind: "character" }));
  } else if (mode === "subword") {
    const matchingVocabulary = [...vocabulary].sort((a, b) => b.length - a.length);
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
    characterCount: Array.from(source).length,
    tokenCount: output.length,
    uniqueTokenCount: new Set(output.map((piece) => piece.token)).size,
    vocabularySize: ids.size + 3,
    decodedText,
    specialIds,
  };
}
