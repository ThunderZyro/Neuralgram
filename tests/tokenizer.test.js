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
