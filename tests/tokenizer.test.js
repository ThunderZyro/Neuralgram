import test from "node:test";
import assert from "node:assert/strict";
import {
  tokenizeText,
  DEFAULT_TOKENIZER_TEXT,
  DEFAULT_TOKEN_VOCABULARY,
} from "../src/utils/tokenizer.js";

test("word mode splits words, whitespace, and punctuation while preserving text", () => {
  const result = tokenizeText("Hello, world!", { mode: "word" });
  assert.deepEqual(result.tokens.map((piece) => piece.token), ["Hello", ",", " ", "world", "!"]);
  assert.equal(result.decodedText, "Hello, world!");
});

test("character mode tokenizes Unicode characters", () => {
  const result = tokenizeText("Hi🙂", { mode: "character" });
  assert.deepEqual(result.tokens.map((piece) => piece.token), ["H", "i", "🙂"]);
  assert.equal(result.tokens.length, 3);
});

test("custom subword mode uses longest vocabulary matches", () => {
  const result = tokenizeText("Neural networks are cool!", {
    mode: "subword",
    vocabulary: DEFAULT_TOKEN_VOCABULARY,
  });

  assert.deepEqual(
    result.tokens.map((piece) => piece.token),
    ["Neural", " networks", " are", " cool", "!"]
  );
  assert.equal(result.decodedText, DEFAULT_TOKENIZER_TEXT);
});


test("subword matching prefers the longest token but preserves vocabulary ID order", () => {
  const result = tokenizeText("neural", {
    mode: "subword",
    vocabulary: ["ne", "neural"],
    startId: 20,
  });

  assert.equal(result.tokens.length, 1);
  assert.equal(result.tokens[0].token, "neural");
  assert.equal(result.tokens[0].id, 21);
});

test("custom vocabulary fallback can emit a configurable unknown token", () => {
  const result = tokenizeText("hello?", {
    mode: "subword",
    vocabulary: ["hello"],
    unknownFallback: "unknown",
    unknownToken: "<UNK>",
  });

  assert.deepEqual(result.tokens.map((piece) => piece.token), ["hello", "<UNK>"]);
  assert.equal(result.tokens[1].kind, "unknown");
  assert.equal(result.decodedText, "hello?");
});

test("beginning and ending markers receive reserved IDs", () => {
  const result = tokenizeText("ok", {
    mode: "word",
    startId: 10,
    addBos: true,
    addEos: true,
    bosToken: "<START>",
    eosToken: "<END>",
  });

  assert.equal(result.tokens[0].token, "<START>");
  assert.equal(result.tokens.at(-1).token, "<END>");
  assert.equal(result.tokens[0].id, 11);
  assert.equal(result.tokens.at(-1).id, 12);
});

test("custom token ID offsets are applied", () => {
  const result = tokenizeText("a b", { mode: "word", startId: 42 });
  assert.deepEqual(result.tokens.map((piece) => piece.id), [42, 43, 44]);
});

test("empty input creates no content tokens unless special markers are enabled", () => {
  const empty = tokenizeText("", { mode: "subword" });
  assert.equal(empty.tokenCount, 0);

  const withMarkers = tokenizeText("", { mode: "subword", addBos: true, addEos: true });
  assert.deepEqual(withMarkers.tokens.map((piece) => piece.kind), ["special", "special"]);
});

test("character mode keeps joined emoji and combining marks in one grapheme token", () => {
  const source = "A👩🏽‍💻e\u0301";
  const result = tokenizeText(source, { mode: "character" });

  assert.deepEqual(result.tokens.map((piece) => piece.token), ["A", "👩🏽‍💻", "e\u0301"]);
  assert.equal(result.characterCount, 3);
  assert.equal(result.decodedText, source);
});

test("character fallback preserves complete grapheme clusters", () => {
  const source = "👩🏽‍💻!";
  const result = tokenizeText(source, {
    mode: "subword",
    vocabulary: ["!"],
    unknownFallback: "character",
  });

  assert.deepEqual(result.tokens.map((piece) => piece.token), ["👩🏽‍💻", "!"]);
  assert.equal(result.decodedText, source);
});

test("unknown-token fallback preserves a complete unmatched grapheme sequence", () => {
  const source = "👩🏽‍💻?";
  const result = tokenizeText(source, {
    mode: "subword",
    vocabulary: [],
    unknownFallback: "unknown",
  });

  assert.equal(result.tokens.length, 1);
  assert.equal(result.tokens[0].kind, "unknown");
  assert.equal(result.decodedText, source);
});


test("BPE learns deterministic ranked merges and encodes with the learned rules", async () => {
  const { trainBPE, tokenizeWithModel } = await import("../src/utils/tokenizer.js");
  const model = trainBPE("abab abab", { maxMerges: 2 });

  assert.deepEqual(
    model.mergeRules.map(({ left, right, token, frequency }) => ({ left, right, token, frequency })),
    [
      { left: "a", right: "b", token: "ab", frequency: 4 },
      { left: "ab", right: "ab", token: "abab", frequency: 2 },
    ]
  );
  const encoded = tokenizeWithModel("abab abab", "bpe", model);
  assert.deepEqual(encoded.tokens.map((piece) => piece.token), ["abab", " ", "abab"]);
  assert.equal(encoded.decodedText, "abab abab");
});

test("BPE pair-frequency ties resolve by first corpus occurrence", async () => {
  const { trainBPE } = await import("../src/utils/tokenizer.js");
  const model = trainBPE("ab ab cd cd", { maxMerges: 2 });

  assert.deepEqual(
    model.mergeRules.map((rule) => rule.token),
    ["ab", "cd"]
  );
});

test("BPE unknown graphemes use the unknown ID while preserving original text", async () => {
  const { trainBPE, tokenizeWithModel } = await import("../src/utils/tokenizer.js");
  const model = trainBPE("cat cat", { maxMerges: 4 });
  const result = tokenizeWithModel("cab", "bpe", model, { unknownFallback: "unknown" });

  assert.equal(result.tokens.at(-1).kind, "unknown");
  assert.equal(result.tokens.at(-1).token, "[UNK]");
  assert.equal(result.decodedText, "cab");
});

test("BPE reserves stable IDs for BOS, EOS, and unknown tokens", async () => {
  const { trainBPE, tokenizeWithModel } = await import("../src/utils/tokenizer.js");
  const model = trainBPE("abab abab", { maxMerges: 2 });
  const result = tokenizeWithModel("abab", "bpe", model, {
    startId: 20,
    addBos: true,
    addEos: true,
  });

  assert.equal(result.tokens[0].id, 20 + model.vocabulary.length);
  assert.equal(result.tokens.at(-1).id, 21 + model.vocabulary.length);
  assert.equal(result.tokens[1].token, "abab");
  assert.equal(result.decodedText, "abab");
});

test("WordPiece uses greedy longest-match with ## continuation pieces", async () => {
  const { tokenizeWithModel } = await import("../src/utils/tokenizer.js");
  const model = { vocabulary: ["un", "##happy", "u", "##n", "##h", "##a", "##p", "##y"] };
  const result = tokenizeWithModel("unhappy", "wordpiece", model);

  assert.deepEqual(result.tokens.map((piece) => piece.token), ["un", "##happy"]);
  assert.equal(result.decodedText, "unhappy");
});

test("WordPiece maps a word with no complete segmentation to one unknown token", async () => {
  const { tokenizeWithModel } = await import("../src/utils/tokenizer.js");
  const model = { vocabulary: ["un", "##n", "##h"] };
  const result = tokenizeWithModel("unhappy", "wordpiece", model);

  assert.deepEqual(result.tokens.map((piece) => piece.token), ["[UNK]"]);
  assert.equal(result.tokens[0].original, "unhappy");
  assert.equal(result.decodedText, "unhappy");
});

test("WordPiece training is deterministic and always retains its required base pieces", async () => {
  const { trainWordPiece } = await import("../src/utils/tokenizer.js");
  const corpus = "banana banana bandana\nband banana";
  const first = trainWordPiece(corpus, { vocabSize: 20 });
  const second = trainWordPiece(corpus, { vocabSize: 20 });

  assert.deepEqual(first, second);
  assert.ok(first.vocabulary.length >= first.baseVocabulary.length);
  assert.ok(first.trainingSteps.length > 0);
  assert.ok(first.vocabulary.includes("b"));
  assert.ok(first.vocabulary.includes("##a"));
});

test("WordPiece trained from a corpus can encode and decode its training text", async () => {
  const { trainWordPiece, tokenizeWithModel } = await import("../src/utils/tokenizer.js");
  const corpus = "small neural models learn\nsmall models learn";
  const model = trainWordPiece(corpus, { vocabSize: 64 });
  const result = tokenizeWithModel(corpus, "wordpiece", model);

  assert.equal(result.decodedText, corpus);
  assert.equal(result.tokens.some((piece) => piece.kind === "unknown"), false);
});

test("WordPiece preserves Unicode grapheme clusters as vocabulary units", async () => {
  const { trainWordPiece, tokenizeWithModel } = await import("../src/utils/tokenizer.js");
  const source = "👩🏽‍💻👩🏽‍💻";
  const model = trainWordPiece(source, { vocabSize: 8 });
  const result = tokenizeWithModel(source, "wordpiece", model);

  assert.deepEqual(result.tokens.map((piece) => piece.token), ["👩🏽‍💻", "👩🏽‍💻"]);
  assert.equal(result.decodedText, source);
});
